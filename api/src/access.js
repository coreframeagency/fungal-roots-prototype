import { Router } from 'express';
import { q } from './db.js';
import { audit, createSession, requireAuth, requireRole } from './auth.js';
import { checkPasswordStrength, hashPassword, hashToken, isEmail, newToken, tempPassword } from './security.js';

const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
export const accessApi = Router();
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');
const ROLES = ['contributor', 'reviewer'];

/* ---- your own sign-ins ---- */
accessApi.get('/me/sessions', requireAuth, wrap(async (req, res) => {
  const { rows } = await q('select id, created_at, expires_at, user_agent from sessions where user_id = $1 and expires_at > now() order by created_at desc', [req.user.id]);
  res.json({ sessions: rows.map(r => ({ id: r.id, created: r.created_at, expires: r.expires_at, device: r.user_agent || '', current: r.id === req.user.session_id })) });
}));
accessApi.delete('/me/sessions/:id', requireAuth, wrap(async (req, res) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.status(404).json({ error: 'Sign-in not found.' });
  const r = await q('delete from sessions where id = $1 and user_id = $2 returning id', [req.params.id, req.user.id]);
  if (!r.rows[0]) return res.status(404).json({ error: 'Sign-in not found.' });
  res.json({ ok: true });
}));

/* ---- invite links ---- */
accessApi.post('/admin/invites', requireRole('admin'), wrap(async (req, res) => {
  const b = req.body || {}, role = ROLES.includes(b.role) ? b.role : 'contributor';
  const email = clean(b.email, 200).toLowerCase() || null;
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address, or leave it empty.' });
  const days = Math.min(Math.max(parseInt(b.days, 10) || 7, 1), 30);
  const token = newToken();
  const { rows } = await q('insert into invites (token_hash, role, email, note, created_by, expires_at) values ($1,$2,$3,$4,$5, now() + ($6 || \' days\')::interval) returning id, expires_at',
    [hashToken(token), role, email, clean(b.note, 120), req.user.id, String(days)]);
  await audit(req.user.id, 'invite.create', null, { role, email });
  res.status(201).json({ invite: { id: rows[0].id, role, email, expires: rows[0].expires_at }, token }); // the token is shown once
}));
accessApi.get('/admin/invites', requireRole('admin'), wrap(async (req, res) => {
  const { rows } = await q(`select i.id, i.role, i.email, i.note, i.created_at, i.expires_at, i.used_at, i.revoked_at, u.name as used_by, c.name as created_by
    from invites i left join users u on u.id = i.used_by left join users c on c.id = i.created_by order by i.created_at desc limit 200`);
  res.json({ invites: rows.map(r => ({ id: r.id, role: r.role, email: r.email, note: r.note, created: r.created_at, expires: r.expires_at, usedBy: r.used_by, createdBy: r.created_by, status: r.revoked_at ? 'revoked' : r.used_at ? 'used' : new Date(r.expires_at) < new Date() ? 'expired' : 'open' })) });
}));
accessApi.delete('/admin/invites/:id', requireRole('admin'), wrap(async (req, res) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.status(404).json({ error: 'Invite not found.' });
  const r = await q('update invites set revoked_at = now() where id = $1 and used_at is null and revoked_at is null returning id', [req.params.id]);
  if (!r.rows[0]) return res.status(404).json({ error: 'That invite is not open.' });
  await audit(req.user.id, 'invite.revoke', null, {});
  res.json({ ok: true });
}));
const openInvite = async token => (await q('select id, role, email from invites where token_hash = $1 and used_at is null and revoked_at is null and expires_at > now()', [hashToken(String(token || ''))])).rows[0];
const tries = new Map();
const throttle = (req, res) => { const now = Date.now(), h = (tries.get(req.ip) || []).filter(t => now - t < 600e3); if (h.length >= 20) { res.status(429).json({ error: 'Too many tries. Wait a few minutes.' }); return false; } h.push(now); tries.set(req.ip, h); return true; };
accessApi.get('/invites/:token', wrap(async (req, res) => {
  if (!throttle(req, res)) return;
  const i = await openInvite(req.params.token);
  if (!i) return res.status(404).json({ error: 'This invite link is no longer valid. Ask the Fungal Roots team for a new one.' });
  res.json({ role: i.role, email: i.email });
}));
accessApi.post('/invites/:token/accept', wrap(async (req, res) => {
  if (!throttle(req, res)) return;
  const i = await openInvite(req.params.token);
  if (!i) return res.status(404).json({ error: 'This invite link is no longer valid. Ask the Fungal Roots team for a new one.' });
  const name = clean(req.body?.name, 120), email = i.email || clean(req.body?.email, 200), password = String(req.body?.password || '');
  if (name.length < 2) return res.status(400).json({ error: 'Enter your full name.' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  const weak = checkPasswordStrength(password); if (weak) return res.status(400).json({ error: weak });
  // Claim the invite first so two people cannot use one link.
  const claim = await q('update invites set used_at = now() where id = $1 and used_at is null returning id', [i.id]);
  if (!claim.rows[0]) return res.status(404).json({ error: 'This invite link is no longer valid.' });
  try {
    const u = await q('insert into users (email, name, role, password_hash, must_change_password, created_by) values ($1,$2,$3,$4,false,(select created_by from invites where id = $5)) returning id', [email, name, i.role, await hashPassword(password), i.id]);
    await q('update invites set used_by = $2 where id = $1', [i.id, u.rows[0].id]);
    await audit(u.rows[0].id, 'invite.accept', u.rows[0].id, { role: i.role });
    const s = await createSession(res, u.rows[0].id, req.headers['user-agent']);
    res.status(201).json({ ok: true, token: s.token });
  } catch (e) {
    if (e.code === '23505') { await q('update invites set used_at = null where id = $1', [i.id]); return res.status(409).json({ error: 'That email already has a login. Sign in instead.' }); }
    throw e;
  }
}));

/* ---- CSV import of logins (the browser reads the file; the server checks every row) ---- */
accessApi.post('/admin/users/import', requireRole('admin'), wrap(async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 200) : [];
  if (!rows.length) return res.status(400).json({ error: 'The file has no rows.' });
  const created = [], failed = [], seen = new Set();
  for (const [n, r] of rows.entries()) {
    const name = clean(r.name, 120), email = clean(r.email, 200).toLowerCase(), role = ROLES.includes(String(r.role || 'contributor').toLowerCase()) ? String(r.role || 'contributor').toLowerCase() : null;
    const line = n + 2; // line 1 is the header
    if (name.length < 2) { failed.push({ line, email, error: 'Name is missing.' }); continue; }
    if (!isEmail(email)) { failed.push({ line, email, error: 'Email is not valid.' }); continue; }
    if (!role) { failed.push({ line, email, error: 'Role must be contributor or reviewer.' }); continue; }
    if (seen.has(email)) { failed.push({ line, email, error: 'Email appears twice in the file.' }); continue; }
    seen.add(email);
    const pw = tempPassword();
    try {
      await q('insert into users (email, name, role, password_hash, must_change_password, created_by) values ($1,$2,$3,$4,true,$5)', [email, name, role, await hashPassword(pw), req.user.id]);
      created.push({ name, email, role, temporaryPassword: pw });
    } catch (e) { if (e.code === '23505') failed.push({ line, email, error: 'That email already has a login.' }); else throw e; }
  }
  await audit(req.user.id, 'user.import', null, { created: created.length, failed: failed.length });
  res.json({ created, failed });
}));

/* ---- delete your own account (required by the app stores) ---- */
import { verifyPassword } from './security.js';
import { clearCookie } from './auth.js';
accessApi.post('/me/delete', requireAuth, wrap(async (req, res) => {
  const { rows } = await q('select password_hash, role from users where id = $1', [req.user.id]);
  if (!(await verifyPassword(String(req.body?.password || ''), rows[0].password_hash))) return res.status(403).json({ error: 'That password is not right.' });
  if (rows[0].role === 'admin') {
    const others = await q("select count(*)::int n from users where role = 'admin' and active and id <> $1", [req.user.id]);
    if (!others.rows[0].n) return res.status(409).json({ error: 'You are the last admin. Make someone else an admin first.' });
  }
  // Verified records stay (they are part of the scientific record) under an anonymous name. Anything else goes if asked.
  if (req.body?.records === 'remove') {
    // Removed finds lose their photos at once; the empty record stays only so codes are never reused.
    await q("delete from photos where observation_id in (select id from observations where user_id = $1 and status <> 'verified')", [req.user.id]);
    await q("update observations set deleted_at = now(), notes = '', place = '' where user_id = $1 and status <> 'verified' and deleted_at is null", [req.user.id]);
  }
  await q('delete from help_requests where user_id = $1', [req.user.id]);
  await q('delete from sessions where user_id = $1', [req.user.id]);
  await q(`update users set active = false, name = 'Former contributor', email = 'deleted-' || id || '@deleted.invalid', password_hash = $2, avatar = null, avatar_type = null, avatar_at = null, prefs = '{}' where id = $1`, [req.user.id, await hashPassword(newToken())]);
  await audit(req.user.id, 'user.delete_self', req.user.id, { records: req.body?.records === 'remove' ? 'removed' : 'kept' });
  clearCookie(res);
  res.json({ ok: true });
}));

/* ---- privacy choices ---- */
export const PREF_DEFAULTS = { hideExact: true, showName: true, contactOk: false, emailNotify: true };
export const prefsOf = u => ({ ...PREF_DEFAULTS, ...((u && u.prefs) || {}) });
accessApi.get('/me/prefs', requireAuth, wrap(async (req, res) => {
  const { rows } = await q('select prefs from users where id = $1', [req.user.id]);
  res.json({ prefs: prefsOf(rows[0]) });
}));
accessApi.put('/me/prefs', requireAuth, wrap(async (req, res) => {
  const b = req.body || {}, patch = {};
  for (const k of Object.keys(PREF_DEFAULTS)) if (k in b) { if (typeof b[k] !== 'boolean') return res.status(400).json({ error: 'Choices must be on or off.' }); patch[k] = b[k]; }
  const { rows } = await q("update users set prefs = prefs || $2::jsonb where id = $1 returning prefs", [req.user.id, JSON.stringify(patch)]);
  await audit(req.user.id, 'user.prefs', req.user.id, patch);
  res.json({ prefs: prefsOf(rows[0]) });
}));

/* ---- a copy of everything you have submitted ---- */
accessApi.get('/me/export', requireAuth, wrap(async (req, res) => {
  const u = (await q('select id, name, email, role, created_at, last_login_at, prefs from users where id = $1', [req.user.id])).rows[0];
  const obs = (await q(`select o.id, o.code, o.observed_at, o.created_at, o.lat, o.lng, o.accuracy_m, o.place, o.district, o.habitat, o.substrate, o.notes, o.exact, o.status, o.species, o.review_note,
      (select json_agg(json_build_object('n', p.position, 'kind', p.kind, 'bytes', p.bytes) order by p.position) from photos p where p.observation_id = o.id) photos,
      (select json_agg(json_build_object('at', e.at, 'by', e.actor_name, 'what', e.text) order by e.at) from observation_events e where e.observation_id = o.id) history
    from observations o where o.user_id = $1 and o.deleted_at is null order by o.created_at`, [req.user.id])).rows;
  const origin = `${req.protocol}://${req.get('host')}`;
  res.set('content-disposition', 'attachment; filename="fungal-roots-my-data.json"');
  res.json({
    exported: new Date().toISOString(),
    account: { name: u.name, email: u.email, role: u.role, joined: u.created_at, lastSignIn: u.last_login_at, privacy: prefsOf(u) },
    records: obs.map(o => ({ code: o.code, observed: o.observed_at, submitted: o.created_at, lat: o.lat, lon: o.lng, accuracyMetres: o.accuracy_m, place: o.place, district: o.district,
      habitat: o.habitat, substrate: o.substrate, notes: o.notes, exactLocationPublic: o.exact, status: o.status, verifiedGenus: o.species, reviewNote: o.review_note,
      photos: (o.photos || []).map(p => ({ ...p, url: `${origin}/api/observations/${o.code}/photos/${p.n}` })), history: o.history || [] }))
  });
}));

/* ---- forgot password: a request an admin handles (no email service yet) ---- */
const helpHits = new Map();
accessApi.post('/auth/password-help', wrap(async (req, res) => {
  const ip = req.ip, now = Date.now(), hits = (helpHits.get(ip) || []).filter(t => now - t < 3600e3);
  if (hits.length >= 5) return res.status(429).json({ error: 'Too many requests from this network. Try again later.' });
  helpHits.set(ip, [...hits, now]);
  const email = clean(req.body?.email, 200);
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter the email address you sign in with.' });
  const u = (await q('select id from users where lower(email) = lower($1) and active', [email])).rows[0];
  // Same answer whether or not the email has a login, so the form cannot be used to find accounts.
  if (u && !(await q('select 1 from help_requests where user_id = $1 and handled_at is null', [u.id])).rows.length)
    await q('insert into help_requests (email, note, user_id) values ($1,$2,$3)', [email, clean(req.body?.note, 300), u.id]);
  res.json({ ok: true });
}));
accessApi.get('/admin/help', requireRole('admin'), wrap(async (_req, res) => {
  const { rows } = await q(`select h.id, h.email, h.note, h.created_at, u.name from help_requests h join users u on u.id = h.user_id where h.handled_at is null order by h.created_at`);
  res.json({ requests: rows.map(r => ({ id: r.id, email: r.email, name: r.name, note: r.note, at: r.created_at })) });
}));
accessApi.post('/admin/help/:id/done', requireRole('admin'), wrap(async (req, res) => {
  const { rowCount } = await q('update help_requests set handled_at = now(), handled_by = $2 where id = $1 and handled_at is null', [req.params.id, req.user.id]);
  if (!rowCount) return res.status(404).json({ error: 'Request not found.' });
  await audit(req.user.id, 'help.done', null, { id: req.params.id });
  res.json({ ok: true });
}));
