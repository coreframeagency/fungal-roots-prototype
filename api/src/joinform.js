/* "Join the community" form on the public site. Anyone can send it; only admins see the answers. */
import { Router } from 'express';
import { q } from './db.js';
import { requireRole, audit } from './auth.js';
import { isEmail } from './security.js';
import { DISTRICTS } from './spec.js';

export const joinApi = Router();
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n) : '');
export const TAKE = ['recorder', 'reviewer', 'both', 'following'], EXP = ['new', 'some', 'studying', 'professional'],
  PLACES = ['wet', 'hill', 'dry', 'gardens', 'coast'], LANGS = ['en', 'si', 'ta'], PHONES = ['android', 'iphone', 'both'];
const hits = new Map();

joinApi.post('/join-requests', wrap(async (req, res) => {
  const b = req.body || {};
  const now = Date.now(), h = (hits.get(req.ip) || []).filter(t => now - t < 3600e3);
  if (h.length >= 5) return res.status(429).json({ error: 'Too many forms from this connection. Try again in an hour.' });
  if (clean(b.website, 100)) return res.status(201).json({ ok: true }); // filled by bots only
  const name = clean(b.name, 120), email = clean(b.email, 254).toLowerCase(), phone = clean(b.phone, 24);
  if (name.length < 2) return res.status(400).json({ error: 'Enter your full name.', field: 'name' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.', field: 'email' });
  if (!/^[+0-9 ()-]{7,24}$/.test(phone)) return res.status(400).json({ error: 'Enter your WhatsApp number, with numbers only.', field: 'phone' });
  const district = DISTRICTS.includes(b.district) || b.district === 'Outside Sri Lanka' ? b.district : '';
  if (!district) return res.status(400).json({ error: 'Choose your district.', field: 'district' });
  if (!TAKE.includes(b.takePart)) return res.status(400).json({ error: 'Choose how you would like to take part.', field: 'takePart' });
  if (!EXP.includes(b.experience)) return res.status(400).json({ error: 'Choose your experience with fungi.', field: 'experience' });
  if (b.consent !== true) return res.status(400).json({ error: 'Tick the box to agree before sending.', field: 'consent' });
  const places = Array.isArray(b.places) ? [...new Set(b.places.filter(p => PLACES.includes(p)))] : [];
  const other = clean(b.placesOther, 80); if (other) places.push('other: ' + other);
  h.push(now); hits.set(req.ip, h);
  await q(`insert into join_requests (name, email, phone, district, organisation, take_part, experience, places, language, phone_type, show_name, note)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [name, email, phone, district, clean(b.organisation, 160), b.takePart, b.experience, places, LANGS.includes(b.language) ? b.language : 'en',
      PHONES.includes(b.phoneType) ? b.phoneType : '', b.showName !== false, clean(b.note, 1500)]);
  res.status(201).json({ ok: true });
}));

joinApi.get('/admin/join-requests', requireRole('admin'), wrap(async (req, res) => {
  const all = req.query.all === '1';
  const { rows } = await q(`select id, name, email, phone, district, organisation, take_part, experience, places, language, phone_type, show_name, note, status, created_at,
    exists (select 1 from users u where lower(u.email) = join_requests.email) has_login from join_requests ${all ? '' : "where status = 'new'"} order by created_at desc limit 1000`);
  res.json({ requests: rows });
}));

joinApi.patch('/admin/join-requests/:id', requireRole('admin'), wrap(async (req, res) => {
  const st = String(req.body?.status || '');
  if (!['new', 'login_made', 'done'].includes(st)) return res.status(400).json({ error: 'Unknown status.' });
  const { rowCount } = await q('update join_requests set status = $2, handled_by = $3, handled_at = now() where id = $1', [req.params.id, st, req.user.id]);
  if (!rowCount) return res.status(404).json({ error: 'Not found.' });
  await audit(req.user.id, 'join.status', null, { status: st });
  res.json({ ok: true });
}));

// A spreadsheet of every answer, for Google Sheets or Excel.
joinApi.get('/admin/join-requests.csv', requireRole('admin'), wrap(async (req, res) => {
  const { rows } = await q('select * from join_requests order by created_at');
  const L = { recorder: 'Recorder', reviewer: 'Reviewer', both: 'Both', following: 'Following along', new: 'New to fungi', some: 'Some experience', studying: 'Studying or working in mycology', professional: 'Professional mycologist',
    wet: 'Wet zone rainforest', hill: 'Hill country', dry: 'Dry zone forest', gardens: 'Gardens and parks', coast: 'Coastal areas', en: 'English', si: 'Sinhala', ta: 'Tamil', android: 'Android', iphone: 'iPhone' };
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const head = ['Sent', 'Full name', 'Email', 'WhatsApp', 'District', 'Organisation', 'Taking part', 'Experience', 'Where they look', 'Language', 'Phone', 'Show name', 'Notes', 'Status'];
  const out = [head.join(',')].concat(rows.map(r => [new Date(r.created_at).toISOString().slice(0, 16).replace('T', ' '), r.name, r.email, r.phone, r.district, r.organisation, L[r.take_part] || r.take_part, L[r.experience] || r.experience,
    (r.places || []).map(p => L[p] || p).join('; '), L[r.language] || r.language, L[r.phone_type] || r.phone_type, r.show_name ? 'Yes' : 'No', r.note, { new: 'New', login_made: 'Login made', done: 'Done' }[r.status]].map(cell).join(',')));
  res.set({ 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="fungal-roots-join-requests.csv"' }).send('\ufeff' + out.join('\n'));
}));
