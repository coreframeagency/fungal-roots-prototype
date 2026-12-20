import { Router } from 'express';
import express from 'express';
import { q } from './db.js';
import { audit, requireAuth, requireRole, requirePerm } from './auth.js';
import { DISTRICTS, IDENTIFY_SYSTEM, identifyTool, validateIdentify } from './spec.js';
import { AiError, aiConfigured, callTool, checkCaps, logUsage } from './ai.js';
import { config } from './config.js';
import { MAX_PHOTO_BYTES, cleanJpeg } from './photos.js';
import { autoAssign, openProject } from './packs.js';
import { notifyReply, notifyReview } from './notify.js';

const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const aiWrap = fn => wrap(async (req, res) => {
  try { await fn(req, res); } catch (e) { if (e instanceof AiError) return res.status(e.status).json({ error: e.message, code: e.code }); throw e; }
});
export const obsApi = Router();

const STATUSES = ['ai', 'review', 'verified', 'evidence', 'needs_info', 'rejected', 'duplicate'];
const KINDS = ['top', 'underside', 'habitat', 'extra'];
const BOX = { latMin: 5.7, latMax: 10.0, lonMin: 79.4, lonMax: 82.1 };
const round = v => Math.round(v / 0.05) * 0.05;
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');
const short = name => { const p = String(name || '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || ''; };
// Exact points and full names: people who review records or build research reports.
const isStaff = u => !!(u && u.perms && (u.perms.review || u.perms.reports));

// Exact points go to staff and to the person who recorded it. Everyone else gets a point
// rounded to about 5 km, unless the recorder allowed exact and the species is not sensitive.
const shape = (r, me) => {
  const staff = isStaff(me), mine = !!me && me.id === r.user_id;
  const showExact = staff || mine || (r.exact && !r.sensitive);
  return {
    id: r.code, sp: r.species || null, ai: r.ai_alts || [], conf: r.conf || null, status: r.status,
    date: new Date(r.observed_at).toISOString().slice(0, 10), place: r.place || '', district: r.district || '',
    lat: showExact ? r.lat : +round(r.lat).toFixed(2), lon: showExact ? r.lng : +round(r.lng).toFixed(2),
    approx: !showExact, acc: showExact ? r.accuracy_m : null, habitat: r.habitat || '', substrate: r.substrate || '', notes: r.notes || '',
    by: staff || mine ? r.name : (r.prefs && r.prefs.showName === false ? 'Contributor' : short(r.name)), byHandle: r.prefs && r.prefs.showName === false ? null : r.handle || null, standout: !!r.standout, sensitive: r.sensitive, exact: r.exact,
    photos: r.photos || [], mine, project: r.project_id ? { id: r.project_id, title: r.project_title } : null,
    ...(staff || mine ? { note: r.review_note || '', dupOf: r.dup_of || null, aiResult: r.ai_result || null } : {}),
    ...(staff ? { rev: r.reviewer_name || null, trusted: !!r.trusted, assignedTo: r.assigned_to ? { id: r.assigned_to, name: r.assignee_name } : null } : {})
  };
};

const BASE = `select o.*, u.name, u.prefs, u.trusted, u.handle,
  (select name from users where id = o.assigned_to) as assignee_name,
  (select title from projects where id = o.project_id) as project_title,
  (select name from users where id = o.reviewed_by) as reviewer_name,
  (select coalesce(json_agg(json_build_object('n', p.position, 'kind', p.kind) order by p.position), '[]'::json) from photos p where p.observation_id = o.id) as photos
  from observations o join users u on u.id = o.user_id where o.deleted_at is null`;

const event = (obsId, user, text) => q('insert into observation_events (observation_id, actor_id, actor_name, text) values ($1,$2,$3,$4)', [obsId, user ? user.id : null, user ? user.name : 'System', text.slice(0, 300)]);
const load = async (code, me) => { const { rows } = await q(`${BASE} and o.code = $1`, [code]); return rows[0] ? { row: rows[0], obs: shape(rows[0], me) } : null; };
const canSee = (r, me) => r.status !== 'rejected' || isStaff(me) || (me && me.id === r.user_id);

obsApi.get('/observations', wrap(async (req, res) => {
  const me = req.user;
  const { rows } = await q(`${BASE} ${isStaff(me) ? '' : "and o.status <> 'rejected'"} order by o.observed_at desc, o.created_at desc limit 5000`);
  res.json({ observations: rows.map(r => shape(r, me)) });
}));

obsApi.get('/me/observations', requireAuth, wrap(async (req, res) => {
  const { rows } = await q(`${BASE} and o.user_id = $1 order by o.created_at desc limit 500`, [req.user.id]);
  res.json({ observations: rows.map(r => shape(r, req.user)) });
}));

obsApi.get('/observations/:code', wrap(async (req, res) => {
  const me = req.user, hit = await load(req.params.code, me);
  if (!hit || !canSee(hit.row, me)) return res.status(404).json({ error: 'Record not found.' });
  let events;
  if (isStaff(me) || (me && me.id === hit.row.user_id)) {
    events = (await q('select at, actor_name, text from observation_events where observation_id = $1 order by at, id', [hit.row.id])).rows.map(e => ({ t: e.at, by: e.actor_name, a: e.text }));
  }
  res.json({ observation: hit.obs, ...(events ? { events } : {}) });
}));

obsApi.post('/observations', requireAuth, wrap(async (req, res) => {
  const b = req.body || {};
  const lat = Number(b.lat), lon = Number(b.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < BOX.latMin || lat > BOX.latMax || lon < BOX.lonMin || lon > BOX.lonMax)
    return res.status(400).json({ error: 'The pin must be inside Sri Lanka.' });
  const when = new Date(b.date || Date.now());
  if (isNaN(when) || when > new Date(Date.now() + 864e5)) return res.status(400).json({ error: 'The date cannot be in the future.' });
  const clientId = clean(String(b.clientId || ''), 64) || null;
  if (clientId) { // a retry of the same submission returns the record that already exists
    const dup = await q('select code from observations where user_id = $1 and client_id = $2', [req.user.id, clientId]);
    if (dup.rows[0]) return res.status(200).json({ observation: (await load(dup.rows[0].code, req.user)).obs, existing: true });
  }
  const district = DISTRICTS.find(d => d.toLowerCase() === clean(b.district, 40).toLowerCase()) || '';
  const projectId = b.projectId && await openProject(String(b.projectId)) ? String(b.projectId) : null;
  const day = await q(`select count(*)::int n from observations where user_id = $1 and created_at > now() - interval '1 day'`, [req.user.id]);
  if (day.rows[0].n >= 100) return res.status(429).json({ error: 'Daily limit reached. Try again tomorrow.' });
  const { rows } = await q(
    `insert into observations (id, user_id, observed_at, lat, lng, accuracy_m, habitat, substrate, notes, place, district, exact, status, client_id, project_id)
     values (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'review',$12,$13) returning id, code`,
    [req.user.id, when, lat, lon, Number.isFinite(+b.acc) ? Math.min(+b.acc, 5000) : null, clean(b.habitat, 60), clean(b.substrate, 60), clean(b.notes, 600), clean(b.place, 120), district, b.exact === true, clientId, projectId]);
  await event(rows[0].id, req.user, 'Submitted');
  await autoAssign(rows[0].id, district);
  await audit(req.user.id, 'observation.create', null, { code: rows[0].code });
  res.status(201).json({ observation: (await load(rows[0].code, req.user)).obs });
}));

// Photos: JPEG only, metadata removed, up to four per record, only by the person who recorded it.
obsApi.post('/observations/:code/photos', requireAuth, express.json({ limit: '1.2mb' }), wrap(async (req, res) => {
  const { rows } = await q('select id, user_id, status from observations where code = $1 and deleted_at is null', [req.params.code]);
  const o = rows[0];
  if (!o || o.user_id !== req.user.id) return res.status(404).json({ error: 'Record not found.' });
  if (o.status === 'verified') return res.status(409).json({ error: 'Verified records cannot be changed.' });
  const kind = KINDS.includes(req.body?.kind) ? req.body.kind : 'extra';
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body?.image || ''));
  if (!m) return res.status(400).json({ error: 'Send the photo as a JPEG.' });
  const raw = Buffer.from(m[1], 'base64');
  if (raw.length > MAX_PHOTO_BYTES * 1.5) return res.status(413).json({ error: 'That photo is too large. The app shrinks photos before sending.' });
  let img; try { img = cleanJpeg(raw); } catch (e) { return res.status(400).json({ error: e.message }); }
  if (img.data.length > MAX_PHOTO_BYTES) return res.status(413).json({ error: 'That photo is too large. The app shrinks photos before sending.' });
  const n = await q('select count(*)::int n, coalesce(max(position) + 1, 0) next from photos where observation_id = $1', [o.id]);
  if (n.rows[0].n >= 4) return res.status(409).json({ error: 'A record holds up to four photos.' });
  const pos = n.rows[0].next;
  await q('insert into photos (id, observation_id, kind, position, data, content_type, bytes, width, height) values (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8)',
    [o.id, kind, pos, img.data, 'image/jpeg', img.data.length, img.width, img.height]);
  // A photo sent after a reviewer asked for more puts the record back in the review queue.
  const back = ['evidence', 'needs_info'].includes(o.status);
  if (back) await q("update observations set status = 'review' where id = $1", [o.id]);
  await event(o.id, req.user, `Added a ${kind} photo` + (back ? '. Back in the review queue.' : ''));
  res.status(201).json({ n: pos, kind, requeued: back });
}));

obsApi.get('/observations/:code/photos/:n', wrap(async (req, res) => {
  const me = req.user;
  const { rows } = await q(
    `select o.user_id, o.status, p.data, p.content_type from observations o join photos p on p.observation_id = o.id
      where o.code = $1 and p.position = $2 and o.deleted_at is null`, [req.params.code, Number(req.params.n)]);
  const r = rows[0];
  if (!r || !canSee(r, me)) return res.status(404).json({ error: 'Photo not found.' });
  res.set({ 'content-type': r.content_type, 'cache-control': r.status === 'verified' ? 'public, max-age=86400' : 'private, max-age=300', 'x-content-type-options': 'nosniff' }).send(r.data);
}));

// Identify from the photos already stored on the record. The server loads them, so the browser never sends a second copy,
// and the result is saved on the record as a suggestion. It is never a verification.
obsApi.post('/observations/:code/identify', requireAuth, aiWrap(async (req, res) => {
  const { rows } = await q('select id, user_id, status, substrate, habitat from observations where code = $1 and deleted_at is null', [req.params.code]);
  const o = rows[0];
  if (!o || o.user_id !== req.user.id) return res.status(404).json({ error: 'Record not found.' });
  if (o.status !== 'review' && o.status !== 'ai') return res.status(409).json({ error: 'This record has already been reviewed.' });
  if (!aiConfigured()) return res.status(503).json({ error: 'Photo suggestions are not switched on yet.', code: 'ai_off' });
  const ph = await q('select kind, data from photos where observation_id = $1 order by position limit 3', [o.id]);
  if (!ph.rows.length) return res.status(400).json({ error: 'Add at least one photo first.' });
  await checkCaps(req.user.id);
  const content = ph.rows.map(p => ({ type: 'image', media_type: 'image/jpeg', data: p.data.toString('base64') }));
  content.push({ type: 'text', text: `Photos of one fungus specimen (${ph.rows.map(p => p.kind).join(', ')}). Substrate: ${o.substrate || 'unknown'}. Habitat: ${o.habitat || 'unknown'}. Suggest likely genera.` });
  const { input, usage } = await callTool({ model: config.aiModelVision, system: IDENTIFY_SYSTEM, content, tool: identifyTool, maxTokens: 700 });
  await logUsage(req.user.id, 'identify', usage);
  const result = validateIdentify(input);
  const alts = result.candidates.map(c => c.genus.toLowerCase());
  const conf = result.candidates[0] ? ({ low: 'low', medium: 'moderate', high: 'high' })[result.candidates[0].confidence] : null;
  await q(`update observations set ai_alts = $2, ai_genus = $3, conf = $4, ai_result = $5, status = case when $6 then 'ai' else status end where id = $1`,
    [o.id, alts, alts[0] || null, conf, result, alts.length > 0]);
  await event(o.id, null, alts.length ? `AI suggested ${result.candidates.map(c => c.genus).join(', ')} (${conf || 'low'} confidence). Not verified.` : 'AI could not suggest a genus.');
  res.json({ result, observation: (await load(req.params.code, req.user)).obs });
}));

// The recorder answers a reviewer's question. The answer is added to the notes and the record goes back to the queue.
obsApi.post('/observations/:code/reply', requireAuth, wrap(async (req, res) => {
  const { rows } = await q('select id, user_id, status, notes from observations where code = $1 and deleted_at is null', [req.params.code]);
  const o = rows[0];
  if (!o || o.user_id !== req.user.id) return res.status(404).json({ error: 'Record not found.' });
  if (!['needs_info', 'evidence'].includes(o.status)) return res.status(409).json({ error: 'This record is not waiting for an answer.' });
  const text = clean(req.body?.text, 600);
  if (text.length < 2) return res.status(400).json({ error: 'Write your answer.' });
  const sub = clean(req.body?.substrate, 60), hab = clean(req.body?.habitat, 60);
  await q(`update observations set status = 'review', notes = left(trim(both from coalesce(notes, '') || E'\n' || $2), 1200),
    substrate = coalesce(nullif($3, ''), substrate), habitat = coalesce(nullif($4, ''), habitat) where id = $1`, [o.id, 'Answer: ' + text, sub, hab]);
  await event(o.id, req.user, `Answered: ${text}`);
  await notifyReply(req.params.code, req.user.id);
  res.json({ observation: (await load(req.params.code, req.user)).obs });
}));

// One review decision. Used by the single review route and by bulk review, so the rules are the same in both.
class Refusal extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const applyReview = async (code, user, b) => {
  if (!STATUSES.includes(b.status)) throw new Refusal('Choose a valid status.');
  const sp = clean(b.sp, 60).toLowerCase() || null;
  if (sp && !/^[a-z][a-z-]{1,40}$/.test(sp)) throw new Refusal('That taxon name is not valid.');
  if (b.status === 'verified' && !sp) throw new Refusal('Name the genus to verify a record.');
  const note = clean(b.note, 600);
  if (['needs_info', 'rejected', 'evidence'].includes(b.status) && !note) throw new Refusal('Add a short note so the recorder knows why.');
  let dupOf = null;
  if (b.status === 'duplicate') {
    dupOf = clean(b.dupOf, 20);
    if (!dupOf || dupOf === code) throw new Refusal('Choose the original record.');
    if (!(await q('select 1 from observations where code = $1 and deleted_at is null', [dupOf])).rows.length) throw new Refusal('That original record does not exist.');
  }
  // A record verified as a sensitive genus is hidden from the public map automatically.
  let sens = typeof b.sensitive === 'boolean' ? b.sensitive : null;
  if (b.status === 'verified' && sens === null && (await q('select 1 from taxa where key = $1 and sensitive', [sp])).rows.length) sens = true;
  const { rows } = await q(
    `update observations set status = $2, species = case when $2 = 'verified' then $3 else coalesce($3, species) end, review_note = $4, reviewed_by = $5, reviewed_at = now(),
            sensitive = coalesce($6, sensitive), dup_of = $7, standout = case when $2 = 'verified' then coalesce($8, standout) else standout end where code = $1 and deleted_at is null returning id, code`,
    [code, b.status, sp, note, user.id, sens, dupOf, typeof b.standout === 'boolean' ? b.standout : null]);
  if (!rows[0]) throw new Refusal('Record not found.', 404);
  const label = { verified: `Verified as ${sp}${b.certainty ? ' (' + clean(b.certainty, 20).toLowerCase() + ')' : ''}`, evidence: 'Asked for more photos', needs_info: 'Asked for more information', rejected: 'Marked not a fungus', duplicate: `Flagged as a duplicate of ${dupOf}`, review: 'Returned to the review queue', ai: 'Returned to the review queue' }[b.status];
  await event(rows[0].id, user, label + (note ? `: ${note}` : '') + (sens && b.status === 'verified' ? '. Location hidden (sensitive genus).' : ''));
  await audit(user.id, 'observation.review', null, { code: rows[0].code, status: b.status });
  await notifyReview(rows[0].code, user.id, b.status, sp, note);
  return rows[0].code;
};
const refuse = (res, e) => { if (e instanceof Refusal) return res.status(e.status).json({ error: e.message }); throw e; };

obsApi.patch('/observations/:code/review', requirePerm('review'), wrap(async (req, res) => {
  try { const code = await applyReview(req.params.code, req.user, req.body || {}); res.json({ observation: (await load(code, req.user)).obs }); } catch (e) { refuse(res, e); }
}));

// Bulk review: up to 50 records get the same decision. Each record is checked on its own and the reply lists what failed.
obsApi.post('/observations/bulk-review', requirePerm('review'), wrap(async (req, res) => {
  const b = req.body || {}, codes = Array.isArray(b.codes) ? [...new Set(b.codes.map(String))].slice(0, 50) : [];
  if (!codes.length) return res.status(400).json({ error: 'Select at least one record.' });
  const done = [], failed = [];
  for (const c of codes) { try { await applyReview(c, req.user, { status: b.status, sp: b.sp, note: b.note, certainty: b.certainty }); done.push(c); } catch (e) { if (e instanceof Refusal) failed.push({ code: c, error: e.message }); else throw e; } }
  res.json({ done, failed });
}));

obsApi.delete('/observations/:code', requireAuth, wrap(async (req, res) => {
  const { rows } = await q(`select id, user_id, status from observations where code = $1 and deleted_at is null`, [req.params.code]);
  const r = rows[0]; if (!r) return res.status(404).json({ error: 'Record not found.' });
  const admin = req.user.role === 'admin';
  if (!admin && !(r.user_id === req.user.id && r.status !== 'verified')) return res.status(403).json({ error: 'You can only remove your own records that are not verified yet.' });
  await q(`update observations set deleted_at = now() where code = $1`, [req.params.code]);
  await event(r.id, req.user, 'Removed');
  await audit(req.user.id, 'observation.delete', null, { code: req.params.code });
  res.json({ ok: true });
}));
