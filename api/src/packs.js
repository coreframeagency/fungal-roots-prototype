// Admin packs: two-step sign-in, custom staff roles, trusted contributors, reviewer assignment,
// projects and forays, scheduled email reports.
import { Router } from 'express';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import QRCode from 'qrcode';
import { q } from './db.js';
import { audit, clearRoleCache, createSession, PERMS, permsFor, requireAuth, requirePerm, requireRole } from './auth.js';
import { hashToken, newToken, verifyPassword } from './security.js';
import { getSettings } from './settings.js';
import { config } from './config.js';
import { DISTRICTS } from './spec.js';

const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n) : '');
export const packsApi = Router();

/* =============== two-step sign-in (TOTP, RFC 6238) =============== */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32encode = buf => { let bits = '', out = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)]; return out; };
const b32decode = s => { let bits = ''; for (const c of s.replace(/=+$/, '').toUpperCase()) { const v = B32.indexOf(c); if (v < 0) throw new Error('bad secret'); bits += v.toString(2).padStart(5, '0'); } const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); };
export function totp(secret, t = Date.now(), step = 30) {
  const ctr = Buffer.alloc(8); ctr.writeBigUInt64BE(BigInt(Math.floor(t / 1000 / step)));
  const h = createHmac('sha1', b32decode(secret)).update(ctr).digest();
  const o = h[h.length - 1] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
}
// One step either side covers a phone clock a little off.
const totpOk = (secret, code) => { code = String(code || '').replace(/\s/g, ''); if (!/^\d{6}$/.test(code)) return false; return [-1, 0, 1].some(d => { const a = Buffer.from(totp(secret, Date.now() + d * 30e3)), b = Buffer.from(code); return timingSafeEqual(a, b); }); };
const recoveryHash = c => hashToken('recovery:' + c.replace(/[\s-]/g, '').toLowerCase());

// After a correct password, a short ticket stands in for the session until the code is entered.
const tickets = new Map();
export function issueTicket(userId) {
  const t = newToken(); tickets.set(hashToken(t), { userId, exp: Date.now() + 5 * 60e3, tries: 0 });
  for (const [k, v] of tickets) if (v.exp < Date.now()) tickets.delete(k);
  return t;
}
packsApi.post('/auth/2fa', wrap(async (req, res) => {
  const k = hashToken(String(req.body?.ticket || '')), t = tickets.get(k);
  if (!t || t.exp < Date.now()) { tickets.delete(k); return res.status(401).json({ error: 'That sign-in took too long. Enter your password again.', code: 'ticket_expired' }); }
  if (++t.tries > 5) { tickets.delete(k); return res.status(429).json({ error: 'Too many wrong codes. Enter your password again.', code: 'ticket_expired' }); }
  const u = (await q('select * from users where id = $1 and active', [t.userId])).rows[0];
  if (!u || !u.totp_enabled) { tickets.delete(k); return res.status(401).json({ error: 'Enter your password again.', code: 'ticket_expired' }); }
  const code = String(req.body?.code || '').trim();
  let ok = totpOk(u.totp_secret, code), usedRecovery = false;
  if (!ok && code.length >= 8) {
    const h = recoveryHash(code);
    if (u.totp_recovery.includes(h)) { ok = usedRecovery = true; await q('update users set totp_recovery = array_remove(totp_recovery, $2) where id = $1', [u.id, h]); }
  }
  if (!ok) return res.status(401).json({ error: 'That code is not right. Check the time on your phone and try again.' });
  tickets.delete(k);
  await q('update users set failed_logins = 0, locked_until = null, last_login_at = now() where id = $1', [u.id]);
  if (usedRecovery) await audit(u.id, 'twofa.recovery_used', u.id);
  const { token } = await createSession(res, u.id, req.headers['user-agent']);
  u.perms = await permsFor(u);
  res.json({ user: userOut(u), token, recoveryLeft: usedRecovery ? u.totp_recovery.length - 1 : undefined });
}));
export const userOut = u => ({ id: u.id, email: u.email, name: u.name, role: u.role, mustChangePassword: u.must_change_password, avatar: u.avatar_at ? new Date(u.avatar_at).getTime() : null,
  perms: u.perms || {}, staffRole: u.staff_role || null, twofa: !!u.totp_enabled, trusted: !!u.trusted });

packsApi.post('/me/2fa/setup', requireAuth, wrap(async (req, res) => {
  const u = (await q('select email, totp_enabled from users where id = $1', [req.user.id])).rows[0];
  if (u.totp_enabled) return res.status(409).json({ error: 'Two-step sign-in is already on.' });
  const secret = b32encode(randomBytes(20));
  await q('update users set totp_secret = $2 where id = $1', [req.user.id, secret]);
  const uri = `otpauth://totp/${encodeURIComponent('Fungal Roots:' + u.email)}?secret=${secret}&issuer=${encodeURIComponent('Fungal Roots')}&algorithm=SHA1&digits=6&period=30`;
  const svg = await QRCode.toString(uri, { type: 'svg', margin: 1, color: { dark: '#132019', light: '#ffffff' } });
  res.json({ secret: secret.match(/.{1,4}/g).join(' '), uri, qr: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') });
}));
packsApi.post('/me/2fa/enable', requireAuth, wrap(async (req, res) => {
  const u = (await q('select totp_secret, totp_enabled from users where id = $1', [req.user.id])).rows[0];
  if (u.totp_enabled) return res.status(409).json({ error: 'Two-step sign-in is already on.' });
  if (!u.totp_secret) return res.status(400).json({ error: 'Start the setup again.' });
  if (!totpOk(u.totp_secret, req.body?.code)) return res.status(400).json({ error: 'That code is not right. Enter the 6 digits the app shows now.' });
  const codes = Array.from({ length: 8 }, () => { const r = randomBytes(5).toString('hex'); return r.slice(0, 5) + '-' + r.slice(5); });
  await q('update users set totp_enabled = true, totp_recovery = $2 where id = $1', [req.user.id, codes.map(recoveryHash)]);
  await audit(req.user.id, 'twofa.enable', req.user.id);
  res.json({ ok: true, recoveryCodes: codes });
}));
packsApi.post('/me/2fa/disable', requireAuth, wrap(async (req, res) => {
  const u = (await q('select password_hash from users where id = $1', [req.user.id])).rows[0];
  if (!(await verifyPassword(String(req.body?.password || ''), u.password_hash))) return res.status(403).json({ error: 'That password is not right.' });
  if (await twofaRequiredFor(req.user)) return res.status(409).json({ error: 'Two-step sign-in is required for staff on this site. An admin can change that in Settings.' });
  await q("update users set totp_enabled = false, totp_secret = null, totp_recovery = '{}' where id = $1", [req.user.id]);
  await audit(req.user.id, 'twofa.disable', req.user.id);
  res.json({ ok: true });
}));
packsApi.post('/admin/users/:id/reset-2fa', requireRole('admin'), wrap(async (req, res) => {
  const { rowCount } = await q("update users set totp_enabled = false, totp_secret = null, totp_recovery = '{}' where id = $1", [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Login not found.' });
  await q('delete from sessions where user_id = $1', [req.params.id]);
  await audit(req.user.id, 'twofa.reset', req.params.id);
  res.json({ ok: true });
}));
export const twofaRequiredFor = async u => u && u.role !== 'contributor' && !!(await getSettings()).require2faStaff;

/* =============== custom staff roles =============== */
packsApi.get('/admin/roles', requireRole('admin'), wrap(async (_req, res) => {
  const { rows } = await q(`select r.key, r.name, r.perms, r.builtin, (select count(*)::int from users u where u.role = 'reviewer' and coalesce(u.staff_role, 'reviewer') = r.key) people from roles r order by r.builtin desc, r.name`);
  res.json({ roles: rows, perms: PERMS });
}));
packsApi.put('/admin/roles/:key', requireRole('admin'), wrap(async (req, res) => {
  const key = String(req.params.key);
  if (!/^[a-z][a-z0-9-]{1,30}$/.test(key)) return res.status(400).json({ error: 'Use lowercase letters, numbers and dashes for the role key.' });
  const name = clean(req.body?.name, 60); if (name.length < 2) return res.status(400).json({ error: 'Name the role.' });
  const perms = Object.fromEntries(PERMS.map(p => [p, req.body?.perms?.[p] === true]));
  if (!Object.values(perms).some(Boolean)) return res.status(400).json({ error: 'Give the role at least one permission.' });
  await q('insert into roles (key, name, perms) values ($1,$2,$3) on conflict (key) do update set name = excluded.name, perms = excluded.perms', [key, name, perms]);
  clearRoleCache(); await audit(req.user.id, 'role.save', null, { key, perms });
  res.json({ role: { key, name, perms } });
}));
packsApi.delete('/admin/roles/:key', requireRole('admin'), wrap(async (req, res) => {
  const r = (await q('select builtin from roles where key = $1', [req.params.key])).rows[0];
  if (!r) return res.status(404).json({ error: 'Role not found.' });
  if (r.builtin) return res.status(409).json({ error: 'The built-in Reviewer role cannot be removed.' });
  await q('update users set staff_role = null where staff_role = $1', [req.params.key]); // people fall back to Reviewer
  await q('delete from roles where key = $1', [req.params.key]);
  clearRoleCache(); await audit(req.user.id, 'role.remove', null, { key: req.params.key });
  res.json({ ok: true });
}));
// Staff settings for one person: custom role, trusted flag, districts they review.
packsApi.patch('/admin/users/:id/staff', requireRole('admin'), wrap(async (req, res) => {
  const u = (await q('select id, role from users where id = $1', [req.params.id])).rows[0];
  if (!u) return res.status(404).json({ error: 'Login not found.' });
  const b = req.body || {};
  if ('staffRole' in b) {
    if (u.role !== 'reviewer') return res.status(400).json({ error: 'Custom roles apply to reviewer logins.' });
    const key = b.staffRole || null;
    if (key && !(await q('select 1 from roles where key = $1', [key])).rows.length) return res.status(400).json({ error: 'Unknown role.' });
    await q('update users set staff_role = $2 where id = $1', [u.id, key === 'reviewer' ? null : key]);
  }
  if ('trusted' in b) await q('update users set trusted = $2 where id = $1', [u.id, b.trusted === true]);
  if ('districts' in b) {
    if (!Array.isArray(b.districts) || b.districts.some(d => !DISTRICTS.includes(d))) return res.status(400).json({ error: 'Unknown district.' });
    await q('delete from reviewer_districts where user_id = $1', [u.id]);
    for (const d of new Set(b.districts)) await q('insert into reviewer_districts (user_id, district) values ($1,$2)', [u.id, d]);
  }
  await audit(req.user.id, 'user.staff', u.id, b);
  res.json({ ok: true });
}));
packsApi.get('/admin/staff', requireRole('admin'), wrap(async (_req, res) => {
  const { rows } = await q(`select u.id, u.name, u.email, u.role, u.staff_role, u.trusted, u.totp_enabled,
      coalesce((select array_agg(district order by district) from reviewer_districts d where d.user_id = u.id), '{}') districts,
      (select count(*)::int from observations o where o.assigned_to = u.id and o.deleted_at is null and o.status in ('ai','review')) open
    from users u where u.active order by u.name`);
  res.json({ staff: rows });
}));

/* =============== reviewer assignment =============== */
// A new record goes to the least busy reviewer who covers its district. Nobody covers it: it stays in the shared queue.
export async function autoAssign(obsId, district) {
  if (!district) return null;
  const { rows } = await q(`select d.user_id, (select count(*) from observations o where o.assigned_to = d.user_id and o.deleted_at is null and o.status in ('ai','review')) n
      from reviewer_districts d join users u on u.id = d.user_id where d.district = $1 and u.active and u.role in ('reviewer','admin') order by n, random() limit 1`, [district]);
  if (!rows[0]) return null;
  await q('update observations set assigned_to = $2 where id = $1', [obsId, rows[0].user_id]);
  return rows[0].user_id;
}
packsApi.post('/observations/:code/assign', requirePerm('review'), wrap(async (req, res) => {
  let to = req.body?.userId === 'me' ? req.user.id : (req.body?.userId || null);
  if (to) { const u = (await q("select name from users where id = $1 and active and role in ('reviewer','admin')", [to])).rows[0]; if (!u) return res.status(400).json({ error: 'That person cannot review.' }); }
  const { rows } = await q('update observations set assigned_to = $2 where code = $1 and deleted_at is null returning id', [req.params.code, to]);
  if (!rows[0]) return res.status(404).json({ error: 'Record not found.' });
  const name = to ? (await q('select name from users where id = $1', [to])).rows[0].name : null;
  await q('insert into observation_events (observation_id, actor_id, actor_name, text) values ($1,$2,$3,$4)', [rows[0].id, req.user.id, req.user.name, name ? `Assigned to ${name}` : 'Returned to the shared queue']);
  res.json({ ok: true, assignedTo: to ? { id: to, name } : null });
}));
packsApi.get('/reviewers', requirePerm('review'), wrap(async (_req, res) => {
  const { rows } = await q("select id, name from users where active and role in ('reviewer','admin') order by name");
  res.json({ reviewers: rows });
}));

/* =============== projects and forays =============== */
const projShape = (r, full) => ({ id: r.id, kind: r.kind, title: r.title, summary: r.summary, place: r.place, district: r.district, startsOn: r.starts_on, endsOn: r.ends_on,
  status: r.status, cover: r.cover, records: r.records ?? 0, verified: r.verified ?? 0, people: r.people ?? 0, ...(full ? { body: r.body } : {}) });
const PSEL = `select p.*, (select count(*)::int from observations o where o.project_id = p.id and o.deleted_at is null and o.status <> 'rejected') records,
  (select count(*)::int from observations o where o.project_id = p.id and o.deleted_at is null and o.status = 'verified') verified,
  (select count(distinct o.user_id)::int from observations o where o.project_id = p.id and o.deleted_at is null) people from projects p`;
const canProjects = u => !!(u && u.perms && u.perms.projects);
packsApi.get('/projects', wrap(async (req, res) => {
  const { rows } = await q(`${PSEL} ${canProjects(req.user) ? '' : "where p.status <> 'draft'"} order by case p.status when 'open' then 0 when 'draft' then 1 else 2 end, coalesce(p.starts_on, p.created_at::date) desc`);
  res.json({ projects: rows.map(r => projShape(r)) });
}));
packsApi.get('/projects/:id', wrap(async (req, res) => {
  const r = (await q(`${PSEL} where p.id = $1`, [req.params.id])).rows[0];
  if (!r || (r.status === 'draft' && !canProjects(req.user))) return res.status(404).json({ error: 'Project not found.' });
  res.json({ project: projShape(r, true) });
}));
packsApi.put('/admin/projects/:id', requirePerm('projects'), wrap(async (req, res) => {
  const id = String(req.params.id), b = req.body || {};
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(id)) return res.status(400).json({ error: 'Use lowercase letters, numbers and dashes for the address.' });
  const title = clean(b.title, 120); if (title.length < 2) return res.status(400).json({ error: 'Add a title.' });
  const d = v => v ? (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v)) ? v : 'bad') : null;
  const s = d(b.startsOn), e = d(b.endsOn);
  if (s === 'bad' || e === 'bad') return res.status(400).json({ error: 'Dates must be real dates.' });
  if (s && e && e < s) return res.status(400).json({ error: 'The end date is before the start date.' });
  if (b.district && !DISTRICTS.includes(b.district)) return res.status(400).json({ error: 'Unknown district.' });
  if (b.cover && !/^img\/[a-z0-9-]+\.(jpg|png|webp)$|^\/api\/media\/[0-9a-f-]{36}$/.test(b.cover)) return res.status(400).json({ error: 'The cover must come from the library or an upload.' });
  const status = ['draft', 'open', 'closed'].includes(b.status) ? b.status : 'open', kind = b.kind === 'foray' ? 'foray' : 'project';
  await q(`insert into projects (id, kind, title, summary, body, place, district, starts_on, ends_on, status, cover, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    on conflict (id) do update set kind = excluded.kind, title = excluded.title, summary = excluded.summary, body = excluded.body, place = excluded.place, district = excluded.district,
      starts_on = excluded.starts_on, ends_on = excluded.ends_on, status = excluded.status, cover = excluded.cover, updated_at = now()`,
    [id, kind, title, clean(b.summary, 300), clean(b.body, 5000), clean(b.place, 120), b.district || '', s, e, status, b.cover || '', req.user.id]);
  await audit(req.user.id, 'project.save', null, { id, status });
  res.json({ project: projShape((await q(`${PSEL} where p.id = $1`, [id])).rows[0], true) });
}));
packsApi.delete('/admin/projects/:id', requirePerm('projects'), wrap(async (req, res) => {
  const { rowCount } = await q('delete from projects where id = $1', [req.params.id]); // records keep existing, without the project
  if (!rowCount) return res.status(404).json({ error: 'Project not found.' });
  await audit(req.user.id, 'project.delete', null, { id: req.params.id });
  res.json({ ok: true });
}));
// Staff move a record into or out of a project.
packsApi.post('/observations/:code/project', requirePerm('review'), wrap(async (req, res) => {
  const pid = req.body?.projectId || null;
  if (pid && !(await q('select 1 from projects where id = $1', [pid])).rows.length) return res.status(400).json({ error: 'Unknown project.' });
  const { rows } = await q('update observations set project_id = $2 where code = $1 and deleted_at is null returning id', [req.params.code, pid]);
  if (!rows[0]) return res.status(404).json({ error: 'Record not found.' });
  res.json({ ok: true });
}));
export async function openProject(id) { return id ? !!(await q("select 1 from projects where id = $1 and status = 'open'", [id])).rows.length : false; }

/* =============== scheduled email reports =============== */
export const emailReady = () => !!config.resendKey && !!config.emailFrom;
export async function sendEmail(to, subject, html, text) {
  if (!emailReady()) throw new Error('Email is not set up. Add RESEND_API_KEY and EMAIL_FROM.');
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + config.resendKey, 'content-type': 'application/json' },
    body: JSON.stringify({ from: config.emailFrom, to, subject, html, text }) });
  if (!r.ok) throw new Error('The email service refused: ' + (await r.text()).slice(0, 200));
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export async function buildReport(sc) {
  const days = sc.cadence === 'monthly' ? 31 : 7, dist = sc.scope?.district || null;
  const where = `o.deleted_at is null and o.created_at > now() - ($1 || ' days')::interval ${dist ? 'and o.district = $2' : ''}`;
  const args = dist ? [days, dist] : [days];
  const tot = (await q(`select count(*)::int n, count(*) filter (where status = 'verified')::int v, count(distinct user_id)::int p, count(distinct district)::int d from observations o where ${where}`, args)).rows[0];
  const queue = (await q(`select count(*)::int n from observations o where o.deleted_at is null and o.status in ('ai','review') ${dist ? 'and o.district = $1' : ''}`, dist ? [dist] : [])).rows[0].n;
  const byDist = (await q(`select district, count(*)::int n from observations o where ${where} group by district order by n desc limit 10`, args)).rows;
  const byGenus = (await q(`select species, count(*)::int n from observations o where ${where} and status = 'verified' group by species order by n desc limit 10`, args)).rows;
  const site = config.publicUrl || '';
  const period = sc.cadence === 'monthly' ? 'the last month' : 'the last 7 days';
  const rows = list => list.map(r => `<tr><td style="padding:4px 12px 4px 0">${esc(r.district || r.species || 'Unknown')}</td><td style="padding:4px 0;text-align:right">${r.n}</td></tr>`).join('');
  const html = `<div style="font-family:system-ui,sans-serif;color:#132019;max-width:560px"><h2 style="margin:0 0 4px">${esc(sc.title)}</h2><p style="color:#4b5a50;margin:0 0 16px">Fungal Roots, ${period}${dist ? ', ' + esc(dist) + ' District' : ''}.</p>
    <p><b>${tot.n}</b> new records · <b>${tot.v}</b> verified · <b>${tot.p}</b> recorders · <b>${tot.d}</b> districts · <b>${queue}</b> waiting for review</p>
    ${byDist.length ? `<h3 style="margin:20px 0 6px">By district</h3><table>${rows(byDist)}</table>` : ''}${byGenus.length ? `<h3 style="margin:20px 0 6px">Verified genera</h3><table>${rows(byGenus)}</table>` : ''}
    ${site ? `<p style="margin-top:20px"><a href="${esc(site)}/#dashboard">Open the research dashboard</a></p>` : ''}<p style="color:#8a948d;font-size:12px;margin-top:24px">AI suggestions are not counted as identifications. You receive this because an admin added you to a scheduled report.</p></div>`;
  const text = `${sc.title}\n${tot.n} new records, ${tot.v} verified, ${tot.p} recorders, ${tot.d} districts, ${queue} waiting for review (${period}).`;
  return { html, text, totals: { ...tot, queue } };
}
const due = (sc, now = new Date()) => {
  if (!sc.active) return false;
  const last = sc.last_sent_at ? new Date(sc.last_sent_at) : null;
  // Sri Lanka time, sent from 07:00. Weekly on the chosen weekday, monthly on the 1st.
  const lk = new Date(now.getTime() + 5.5 * 3600e3);
  if (lk.getUTCHours() < 7) return false;
  if (sc.cadence === 'weekly') return lk.getUTCDay() === sc.weekday && (!last || now - last > 6 * 864e5);
  return lk.getUTCDate() === 1 && (!last || now - last > 20 * 864e5);
};
export async function runSchedules(now = new Date()) {
  if (!emailReady()) return 0;
  let sent = 0;
  for (const sc of (await q('select * from report_schedules where active')).rows) {
    if (!due(sc, now)) continue;
    try { const r = await buildReport(sc); await sendEmail(sc.recipients, sc.title, r.html, r.text); await q('update report_schedules set last_sent_at = now(), last_error = null where id = $1', [sc.id]); sent++; }
    catch (e) { await q('update report_schedules set last_error = $2 where id = $1', [sc.id, String(e.message).slice(0, 300)]); }
  }
  return sent;
}
const schedOut = r => ({ id: r.id, title: r.title, cadence: r.cadence, weekday: r.weekday, scope: r.scope, recipients: r.recipients, active: r.active, lastSent: r.last_sent_at, lastError: r.last_error });
packsApi.get('/admin/schedules', requireRole('admin'), wrap(async (_req, res) => {
  res.json({ schedules: (await q('select * from report_schedules order by created_at')).rows.map(schedOut), email: emailReady() });
}));
const validSched = b => {
  const title = clean(b.title, 120); if (title.length < 2) return 'Name the report.';
  if (!['weekly', 'monthly'].includes(b.cadence)) return 'Choose weekly or monthly.';
  if (!Number.isInteger(+b.weekday) || +b.weekday < 0 || +b.weekday > 6) return 'Choose a weekday.';
  const rec = Array.isArray(b.recipients) ? b.recipients.map(x => String(x).trim()).filter(Boolean) : [];
  if (!rec.length || rec.length > 20 || rec.some(e => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e))) return 'Add up to 20 valid email addresses.';
  if (b.scope?.district && !DISTRICTS.includes(b.scope.district)) return 'Unknown district.';
  return null;
};
packsApi.post('/admin/schedules', requireRole('admin'), wrap(async (req, res) => {
  const b = req.body || {}, err = validSched(b); if (err) return res.status(400).json({ error: err });
  const r = (await q('insert into report_schedules (title, cadence, weekday, scope, recipients, created_by) values ($1,$2,$3,$4,$5,$6) returning *',
    [clean(b.title, 120), b.cadence, +b.weekday, { district: b.scope?.district || null }, b.recipients.map(x => String(x).trim()).filter(Boolean), req.user.id])).rows[0];
  await audit(req.user.id, 'schedule.create', null, { id: r.id });
  res.status(201).json({ schedule: schedOut(r) });
}));
packsApi.patch('/admin/schedules/:id', requireRole('admin'), wrap(async (req, res) => {
  const r = (await q('update report_schedules set active = $2 where id = $1 returning *', [req.params.id, req.body?.active === true])).rows[0];
  if (!r) return res.status(404).json({ error: 'Schedule not found.' });
  res.json({ schedule: schedOut(r) });
}));
packsApi.delete('/admin/schedules/:id', requireRole('admin'), wrap(async (req, res) => {
  const { rowCount } = await q('delete from report_schedules where id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Schedule not found.' });
  await audit(req.user.id, 'schedule.delete', null, { id: req.params.id });
  res.json({ ok: true });
}));
// Preview always works; "send" needs the email service.
packsApi.post('/admin/schedules/:id/run', requireRole('admin'), wrap(async (req, res) => {
  const sc = (await q('select * from report_schedules where id = $1', [req.params.id])).rows[0];
  if (!sc) return res.status(404).json({ error: 'Schedule not found.' });
  const r = await buildReport(sc);
  if (req.body?.send !== true) return res.json({ preview: r.html, totals: r.totals });
  try { await sendEmail(sc.recipients, sc.title, r.html, r.text); } catch (e) { return res.status(503).json({ error: e.message }); }
  await q('update report_schedules set last_sent_at = now(), last_error = null where id = $1', [sc.id]);
  res.json({ ok: true, totals: r.totals });
}));
export { due as scheduleDue };
