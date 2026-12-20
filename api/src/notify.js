/* Notices to people about their own records, and the public contact form. */
import { Router } from 'express';
import { q } from './db.js';
import { requireAuth, requireRole } from './auth.js';
import { isEmail } from './security.js';
import { emailReady, sendEmail } from './packs.js';
import { config } from './config.js';

export const notifyApi = Router();
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n) : '');
const genus = k => k ? k[0].toUpperCase() + k.slice(1) : '';

export async function notify(userId, kind, code, title, body = '') {
  if (!userId) return;
  await q('insert into notifications (user_id, kind, obs_code, title, body) values ($1,$2,$3,$4,$5)', [userId, kind, code, title.slice(0, 200), body.slice(0, 600)]);
}

// Called after a review decision. The recorder hears about every outcome except one they made themselves.
export async function notifyReview(code, reviewerId, status, sp, note) {
  const o = (await q('select user_id from observations where code = $1', [code])).rows[0];
  if (!o || o.user_id === reviewerId) return;
  const t = {
    verified: [`${code} is verified as ${genus(sp)}`, 'A reviewer confirmed your find. Its card is now in your collection.'],
    evidence: [`More photos wanted for ${code}`, note],
    needs_info: [`A reviewer has a question about ${code}`, note],
    rejected: [`${code} was marked as not a fungus`, note],
    duplicate: [`${code} was marked as a duplicate`, note || 'It matches another record of the same find.']
  }[status];
  if (t) await notify(o.user_id, status, code, t[0], t[1] || '');
}

// The recorder answered: tell the reviewer who asked, or the one it is assigned to.
export async function notifyReply(code, fromId) {
  const o = (await q('select reviewed_by, assigned_to from observations where code = $1', [code])).rows[0];
  const to = o && (o.assigned_to || o.reviewed_by);
  if (to && to !== fromId) await notify(to, 'reply', code, `The recorder answered on ${code}`, 'The record is back in the review queue.');
}

notifyApi.get('/me/notifications', requireAuth, wrap(async (req, res) => {
  const { rows } = await q('select id, kind, obs_code, link, title, body, created_at, read_at from notifications where user_id = $1 order by created_at desc limit 50', [req.user.id]);
  const unread = (await q('select count(*)::int n from notifications where user_id = $1 and read_at is null', [req.user.id])).rows[0].n;
  res.json({ unread, items: rows.map(r => ({ id: r.id, kind: r.kind, code: r.obs_code, link: r.link, title: r.title, body: r.body, at: r.created_at, read: !!r.read_at })) });
}));

notifyApi.post('/me/notifications/read', requireAuth, wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(x => typeof x === 'string' && /^[0-9a-f-]{36}$/.test(x)).slice(0, 100) : null;
  if (ids && ids.length) await q('update notifications set read_at = now() where user_id = $1 and id = any($2) and read_at is null', [req.user.id, ids]);
  else await q('update notifications set read_at = now() where user_id = $1 and read_at is null', [req.user.id]);
  res.json({ ok: true });
}));

/* ---------- contact form ---------- */
const TOPICS = ['general', 'records', 'account', 'partnership', 'press'];
const hits = new Map();
notifyApi.post('/contact', wrap(async (req, res) => {
  const b = req.body || {};
  const now = Date.now(), h = (hits.get(req.ip) || []).filter(t => now - t < 3600e3);
  if (h.length >= 5) return res.status(429).json({ error: 'Too many messages from this connection. Try again in an hour.' });
  if (clean(b.website, 100)) return res.json({ ok: true }); // filled by bots only
  const name = clean(b.name, 120), email = clean(b.email, 254).toLowerCase(), message = clean(b.message, 3000), topic = TOPICS.includes(b.topic) ? b.topic : 'general';
  if (name.length < 2) return res.status(400).json({ error: 'Enter your name.' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address so we can reply.' });
  if (message.length < 10) return res.status(400).json({ error: 'Write a little more so we can help.' });
  h.push(now); hits.set(req.ip, h);
  await q('insert into contact_messages (name, email, topic, message, user_id) values ($1,$2,$3,$4,$5)', [name, email, topic, message, req.user?.id || null]);
  res.status(201).json({ ok: true });
}));

notifyApi.get('/admin/contact', requireRole('admin'), wrap(async (_req, res) => {
  const { rows } = await q('select id, name, email, topic, message, created_at from contact_messages where handled_at is null order by created_at limit 200');
  res.json({ messages: rows });
}));
notifyApi.post('/admin/contact/:id/done', requireRole('admin'), wrap(async (req, res) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.status(404).json({ error: 'Not found.' });
  const { rowCount } = await q('update contact_messages set handled_at = now(), handled_by = $2 where id = $1 and handled_at is null', [req.params.id, req.user.id]);
  res.json({ ok: rowCount > 0 });
}));

/* ---------- email: one short digest per person, a few minutes after the notices pile up ---------- */
const escH = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export async function sendNoticeEmails() {
  if (!emailReady()) return 0;
  const { rows } = await q(`select n.id, n.user_id, n.title, n.body, n.obs_code, n.link, u.email, u.name, u.prefs from notifications n join users u on u.id = n.user_id
    where n.emailed_at is null and n.read_at is null and n.created_at < now() - interval '5 minutes' and n.created_at > now() - interval '3 days' and u.active order by n.created_at limit 500`);
  const by = new Map();
  for (const r of rows) { if (r.prefs?.emailNotify === false) continue; if (!by.has(r.user_id)) by.set(r.user_id, []); by.get(r.user_id).push(r); }
  let sent = 0;
  const base = (config.publicUrl || 'https://fungalroots.com').replace(/\/$/, '');
  for (const list of by.values()) {
    const u = list[0], first = (u.name || '').split(' ')[0];
    const subject = list.length === 1 ? list[0].title : `${list.length} updates on your Fungal Roots records`;
    const items = list.map(n => `<p style="margin:0 0 16px"><a href="${base}/#${n.link ? encodeURIComponent(n.link) : 'obs-' + encodeURIComponent(n.obs_code || '')}" style="color:#1f4a33;font-weight:600">${escH(n.title)}</a>${n.body ? `<br><span style="color:#555">${escH(n.body)}</span>` : ''}</p>`).join('');
    const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#132019;max-width:520px"><p>Hi ${escH(first)},</p>${items}<p style="color:#777;font-size:13px">You get these emails because you record finds on Fungal Roots. Turn them off in Profile.</p></div>`;
    const text = `Hi ${first},\n\n` + list.map(n => `${n.title}\n${n.body}\n${base}/#${n.link || 'obs-' + (n.obs_code || '')}`).join('\n\n') + '\n\nTurn these emails off in Profile.';
    try { await sendEmail(u.email, subject, html, text); await q('update notifications set emailed_at = now() where id = any($1)', [list.map(n => n.id)]); sent++; }
    catch (e) { console.error('notice email', e.message); }
  }
  return sent;
}
