import { Router } from 'express';
import { q } from './db.js';
import { audit, requireAuth, requireRole } from './auth.js';
import { DISTRICTS } from './spec.js';

const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
export const obsApi = Router();

const STATUSES = ['ai', 'review', 'verified', 'evidence', 'needs_info', 'rejected'];
const BOX = { latMin: 5.7, latMax: 10.0, lonMin: 79.4, lonMax: 82.1 };
const round = v => Math.round(v / 0.05) * 0.05;
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');
const short = name => { const p = String(name || '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || ''; };

// Exact points go to staff and to the person who recorded it. Everyone else gets
// a point rounded to about 5 km, unless the recorder allowed exact and the species is not sensitive.
const shape = (r, me) => {
  const staff = me && (me.role === 'reviewer' || me.role === 'admin');
  const mine = me && me.id === r.user_id;
  const showExact = staff || mine || (r.exact && !r.sensitive);
  return {
    id: r.code, sp: r.species || null, ai: r.ai_alts || [], conf: r.conf || null, status: r.status,
    date: new Date(r.observed_at).toISOString().slice(0, 10), place: r.place || '', district: r.district || '',
    lat: showExact ? r.lat : +round(r.lat).toFixed(2), lon: showExact ? r.lng : +round(r.lng).toFixed(2),
    approx: !showExact, acc: showExact ? r.accuracy_m : null, habitat: r.habitat || '', substrate: r.substrate || '', notes: r.notes || '',
    by: staff || mine ? r.name : short(r.name), sensitive: r.sensitive, exact: r.exact,
    ...(staff || mine ? { note: r.review_note || '' } : {}), mine: !!mine
  };
};

const BASE = `select o.*, u.name from observations o join users u on u.id = o.user_id where o.deleted_at is null`;

obsApi.get('/observations', wrap(async (req, res) => {
  const me = req.user;
  const { rows } = await q(`${BASE} and o.status <> 'rejected' order by o.observed_at desc, o.created_at desc limit 2000`);
  res.set('cache-control', 'private, no-store').json({ observations: rows.map(r => shape(r, me)) });
}));

obsApi.get('/me/observations', requireAuth, wrap(async (req, res) => {
  const { rows } = await q(`${BASE} and o.user_id = $1 order by o.created_at desc limit 500`, [req.user.id]);
  res.json({ observations: rows.map(r => shape(r, req.user)) });
}));

obsApi.get('/observations/:code', wrap(async (req, res) => {
  const me = req.user;
  const { rows } = await q(`${BASE} and o.code = $1`, [req.params.code]);
  const r = rows[0];
  if (!r || (r.status === 'rejected' && !(me && (me.role !== 'contributor' || me.id === r.user_id)))) return res.status(404).json({ error: 'Record not found.' });
  res.json({ observation: shape(r, me) });
}));

obsApi.post('/observations', requireAuth, wrap(async (req, res) => {
  const b = req.body || {};
  const lat = Number(b.lat), lon = Number(b.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < BOX.latMin || lat > BOX.latMax || lon < BOX.lonMin || lon > BOX.lonMax)
    return res.status(400).json({ error: 'The pin must be inside Sri Lanka.' });
  const when = new Date(b.date || Date.now());
  if (isNaN(when) || when > new Date(Date.now() + 864e5)) return res.status(400).json({ error: 'The date cannot be in the future.' });
  const district = DISTRICTS.find(d => d.toLowerCase() === clean(b.district, 40).toLowerCase()) || '';
  const day = await q(`select count(*)::int n from observations where user_id = $1 and created_at > now() - interval '1 day'`, [req.user.id]);
  if (day.rows[0].n >= 100) return res.status(429).json({ error: 'Daily limit reached. Try again tomorrow.' });
  const ai = Array.isArray(b.ai) ? b.ai.map(x => clean(String(x), 40).toLowerCase()).filter(Boolean).slice(0, 3) : [];
  const conf = ['low', 'moderate', 'high'].includes(b.conf) ? b.conf : null;
  const { rows } = await q(
    `insert into observations (id, user_id, observed_at, lat, lng, accuracy_m, habitat, substrate, notes, place, district, ai_alts, ai_genus, conf, exact, status)
     values (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning code`,
    [req.user.id, when, lat, lon, Number.isFinite(+b.acc) ? Math.min(+b.acc, 5000) : null, clean(b.habitat, 60), clean(b.substrate, 60), clean(b.notes, 600), clean(b.place, 120), district, ai, ai[0] || null, conf, b.exact === true, ai.length ? 'ai' : 'review']);
  await audit(req.user.id, 'observation.create', null, { code: rows[0].code });
  const full = await q(`${BASE} and o.code = $1`, [rows[0].code]);
  res.status(201).json({ observation: shape(full.rows[0], req.user) });
}));

obsApi.patch('/observations/:code/review', requireRole('reviewer', 'admin'), wrap(async (req, res) => {
  const b = req.body || {};
  if (!STATUSES.includes(b.status)) return res.status(400).json({ error: 'Choose a valid status.' });
  const sp = clean(b.sp, 60).toLowerCase() || null;
  if (b.status === 'verified' && !sp) return res.status(400).json({ error: 'Name the genus to verify a record.' });
  const note = clean(b.note, 600);
  if ((b.status === 'needs_info' || b.status === 'rejected') && !note) return res.status(400).json({ error: 'Add a short note so the recorder knows why.' });
  const { rows } = await q(
    `update observations set status = $2, species = coalesce($3, species), review_note = $4, reviewed_by = $5, reviewed_at = now(), sensitive = coalesce($6, sensitive)
     where code = $1 and deleted_at is null returning code`,
    [req.params.code, b.status, sp, note, req.user.id, typeof b.sensitive === 'boolean' ? b.sensitive : null]);
  if (!rows[0]) return res.status(404).json({ error: 'Record not found.' });
  await audit(req.user.id, 'observation.review', null, { code: rows[0].code, status: b.status });
  const full = await q(`${BASE} and o.code = $1`, [rows[0].code]);
  res.json({ observation: shape(full.rows[0], req.user) });
}));

obsApi.delete('/observations/:code', requireAuth, wrap(async (req, res) => {
  const { rows } = await q(`select user_id, status from observations where code = $1 and deleted_at is null`, [req.params.code]);
  const r = rows[0]; if (!r) return res.status(404).json({ error: 'Record not found.' });
  const admin = req.user.role === 'admin';
  if (!admin && !(r.user_id === req.user.id && r.status !== 'verified')) return res.status(403).json({ error: 'You can only remove your own records that are not verified yet.' });
  await q(`update observations set deleted_at = now() where code = $1`, [req.params.code]);
  await audit(req.user.id, 'observation.delete', null, { code: req.params.code });
  res.json({ ok: true });
}));
