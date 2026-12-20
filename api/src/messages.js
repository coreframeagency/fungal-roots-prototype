/* Conversations between people and the Fungal Roots team. */
import { Router } from 'express';
import { q } from './db.js';
import { requireAuth, permsFor } from './auth.js';

export const messagesApi = Router();
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n) : '');
const TOPICS = ['general', 'records', 'identification', 'account', 'partnership'];
const isId = s => /^[0-9a-f-]{36}$/.test(s || '');
// Staff who can answer: admins, and reviewers whose role allows reviewing.
const isTeam = async u => !!u && (u.role === 'admin' || (u.role === 'reviewer' && (await permsFor(u)).review));
const short = n => { const p = String(n || '').trim().split(/\s+/); return p[0] + (p[1] ? ' ' + p[1][0] + '.' : ''); };

async function notice(userId, title, body, link) {
  await q("insert into notifications (user_id, kind, title, body, link) values ($1, 'message', $2, $3, $4)", [userId, title.slice(0, 200), body.slice(0, 300), link]);
}
// New messages from people reach the admins' bell.
async function tellTeam(title, body, link, except) {
  const { rows } = await q("select id from users where role = 'admin' and active and id <> coalesce($1, '00000000-0000-0000-0000-000000000000'::uuid)", [except || null]);
  for (const r of rows) await notice(r.id, title, body, link);
}
const shape = (c, team) => ({ id: c.id, subject: c.subject, topic: c.topic, obsCode: c.obs_code, status: c.status, created: c.created_at, updated: c.updated_at,
  unread: team ? c.team_unread : c.user_unread, ...(team ? { person: c.name, email: c.email } : {}), last: c.last ? { text: c.last.slice(0, 140), fromTeam: c.last_team } : null });
const LIST = `select c.*, u.name, u.email, m.body last, m.from_team last_team from conversations c join users u on u.id = c.user_id
  left join lateral (select body, from_team from conversation_messages where conversation_id = c.id order by created_at desc limit 1) m on true`;

messagesApi.get('/me/conversations', requireAuth, wrap(async (req, res) => {
  const { rows } = await q(LIST + ' where c.user_id = $1 order by c.updated_at desc limit 100', [req.user.id]);
  res.json({ conversations: rows.map(c => shape(c, false)) });
}));

messagesApi.post('/me/conversations', requireAuth, wrap(async (req, res) => {
  const b = req.body || {}, subject = clean(b.subject, 140), body = clean(b.body, 4000), topic = TOPICS.includes(b.topic) ? b.topic : 'general';
  if (subject.length < 3) return res.status(400).json({ error: 'Add a short subject.' });
  if (body.length < 2) return res.status(400).json({ error: 'Write your message.' });
  let code = clean(b.obsCode, 20) || null;
  if (code && !(await q('select 1 from observations where code = $1 and user_id = $2 and deleted_at is null', [code, req.user.id])).rows.length) code = null;
  const open = (await q("select count(*)::int n from conversations where user_id = $1 and created_at > now() - interval '1 day'", [req.user.id])).rows[0].n;
  if (open >= 10) return res.status(429).json({ error: 'You have started many conversations today. Reply in an existing one, or try tomorrow.' });
  const c = (await q('insert into conversations (user_id, subject, topic, obs_code) values ($1,$2,$3,$4) returning *', [req.user.id, subject, topic, code])).rows[0];
  await q('insert into conversation_messages (conversation_id, author_id, body) values ($1,$2,$3)', [c.id, req.user.id, body]);
  await tellTeam(`New message from ${short(req.user.name)}: ${subject}`, body, 'conv-' + c.id, req.user.id);
  res.status(201).json({ conversation: shape({ ...c, last: body, last_team: false }, false) });
}));

async function load(req, res) {
  if (!isId(req.params.id)) { res.status(404).json({ error: 'Conversation not found.' }); return null; }
  const c = (await q('select c.*, u.name, u.email from conversations c join users u on u.id = c.user_id where c.id = $1', [req.params.id])).rows[0];
  const team = await isTeam(req.user);
  if (!c || (c.user_id !== req.user.id && !team)) { res.status(404).json({ error: 'Conversation not found.' }); return null; }
  return { c, team: team && c.user_id !== req.user.id };
}

messagesApi.get('/conversations/:id', requireAuth, wrap(async (req, res) => {
  const L = await load(req, res); if (!L) return;
  const { c, team } = L;
  const { rows } = await q('select m.id, m.body, m.from_team, m.created_at, u.name from conversation_messages m left join users u on u.id = m.author_id where m.conversation_id = $1 order by m.created_at', [c.id]);
  await q(`update conversations set ${team ? 'team_unread' : 'user_unread'} = false where id = $1`, [c.id]);
  res.json({ conversation: shape(c, team), messages: rows.map(m => ({ id: m.id, text: m.body, fromTeam: m.from_team, at: m.created_at,
    // people see the team as "Fungal Roots team" plus a first name; the team sees full names
    by: m.from_team ? (team ? m.name : 'Fungal Roots team' + (m.name ? ' · ' + m.name.split(' ')[0] : '')) : (team ? m.name : 'You') })) });
}));

messagesApi.post('/conversations/:id/messages', requireAuth, wrap(async (req, res) => {
  const L = await load(req, res); if (!L) return;
  const { c, team } = L, body = clean(req.body?.text, 4000);
  if (body.length < 1) return res.status(400).json({ error: 'Write your message.' });
  if (c.status === 'closed' && !team) await q("update conversations set status = 'open' where id = $1", [c.id]); // a reply reopens it
  await q('insert into conversation_messages (conversation_id, author_id, from_team, body) values ($1,$2,$3,$4)', [c.id, req.user.id, team, body]);
  await q(`update conversations set updated_at = now(), ${team ? 'user_unread = true' : 'team_unread = true'} where id = $1`, [c.id]);
  if (team) await notice(c.user_id, `The Fungal Roots team replied: ${c.subject}`, body, 'conv-' + c.id);
  else await tellTeam(`${short(c.name)} replied: ${c.subject}`, body, 'conv-' + c.id, req.user.id);
  res.status(201).json({ ok: true });
}));

// The team inbox.
messagesApi.get('/team/conversations', requireAuth, wrap(async (req, res) => {
  if (!(await isTeam(req.user))) return res.status(403).json({ error: 'Staff only.' });
  const status = req.query.status === 'closed' ? 'closed' : 'open';
  const { rows } = await q(LIST + ' where c.status = $1 order by c.team_unread desc, c.updated_at desc limit 200', [status]);
  res.json({ conversations: rows.map(c => shape(c, true)), unread: rows.filter(c => c.team_unread).length });
}));
messagesApi.post('/team/conversations/:id/:act', requireAuth, wrap(async (req, res) => {
  if (!(await isTeam(req.user))) return res.status(403).json({ error: 'Staff only.' });
  if (!isId(req.params.id) || !['close', 'reopen'].includes(req.params.act)) return res.status(404).json({ error: 'Not found.' });
  await q('update conversations set status = $2 where id = $1', [req.params.id, req.params.act === 'close' ? 'closed' : 'open']);
  res.json({ ok: true });
}));
