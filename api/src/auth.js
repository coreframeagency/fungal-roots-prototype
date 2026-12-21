import { q } from './db.js';
import { config } from './config.js';
import { hashToken, newToken } from './security.js';

const COOKIE = 'fr_session';

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function readToken(req) {
  const h = req.headers.authorization;
  if (h && h.startsWith('Bearer ')) return h.slice(7).trim();
  return parseCookies(req.headers.cookie)[COOKIE] || null;
}

export async function createSession(res, userId, userAgent) {
  const token = newToken();
  const expires = new Date(Date.now() + config.sessionDays * 864e5);
  await q('insert into sessions (user_id, token_hash, expires_at, user_agent) values ($1,$2,$3,$4)',
    [userId, hashToken(token), expires, (userAgent || '').slice(0, 300)]);
  const flags = ['HttpOnly', 'Path=/', 'SameSite=Lax', `Expires=${expires.toUTCString()}`];
  if (config.production) flags.push('Secure');
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; ${flags.join('; ')}`);
  return { token, expires };
}

export function clearCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
}

export async function loadUser(req, _res, next) {
  req.user = null;
  const token = readToken(req);
  if (token) {
    const { rows } = await q(
      `select u.id, u.email, u.name, u.role, u.must_change_password, u.active, u.avatar_at, u.staff_role, u.totp_enabled, u.trusted, s.id as session_id
         from sessions s join users u on u.id = s.user_id
        where s.token_hash = $1 and s.expires_at > now()`, [hashToken(token)]);
    if (rows[0] && rows[0].active) { req.user = rows[0]; req.user.perms = await permsFor(req.user); }
  }
  next();
}

/* ---------- permissions ----------
   Admins can do everything. Reviewers get the permissions of their staff role (the built-in "Reviewer" role unless an
   admin gave them a custom one). Contributors have none. */
export const PERMS = ['review', 'stories', 'reports', 'projects'];
let roleCache = null, roleAt = 0;
export const clearRoleCache = () => { roleCache = null; };
async function roleMap() {
  if (roleCache && Date.now() - roleAt < 15000) return roleCache;
  roleCache = Object.fromEntries((await q('select key, name, perms from roles')).rows.map(r => [r.key, r])); roleAt = Date.now();
  return roleCache;
}
export async function permsFor(u) {
  if (!u) return {};
  if (u.role === 'admin') return Object.fromEntries(PERMS.map(p => [p, true]));
  if (u.role !== 'reviewer') return {};
  const roles = await roleMap(), r = roles[u.staff_role] || roles.reviewer;
  return Object.fromEntries(PERMS.map(p => [p, !!(r && r.perms[p])]));
}
// Staff routes may also require two-step sign-in when an admin has switched that on.
let require2fa = async () => false;
export const setRequire2fa = fn => { require2fa = fn; };
export const requirePerm = perm => async (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
  if (req.user.must_change_password) return res.status(403).json({ error: 'Change your temporary password first.', code: 'must_change_password' });
  if (!(req.user.perms || {})[perm]) return res.status(403).json({ error: 'Not allowed for your role.' });
  if (!req.user.totp_enabled && await require2fa()) return res.status(403).json({ error: 'Set up two-step sign-in in your profile first.', code: 'twofa_required' });
  next();
};

export const requireAuth = (req, res, next) =>
  req.user ? next() : res.status(401).json({ error: 'Sign in required.' });

// Admin counts as a reviewer. A forced password change blocks everything else.
export const requireRole = (...roles) => async (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
    if (req.user.must_change_password) return res.status(403).json({ error: 'Change your temporary password first.', code: 'must_change_password' });
    const ok = roles.includes(req.user.role) || (req.user.role === 'admin' && roles.includes('reviewer'));
    if (!ok) return res.status(403).json({ error: 'Not allowed for your role.' });
    // Staff routes honour the "require two-step for staff" setting the same way requirePerm does.
    if (req.user.role !== 'contributor' && !req.user.totp_enabled && await require2fa()) return res.status(403).json({ error: 'Set up two-step sign-in in your profile first.', code: 'twofa_required' });
    next();
  } catch (e) { next(e); }
};

export const audit = (actorId, action, targetId, detail = {}) =>
  q('insert into audit_log (actor_id, action, target_id, detail) values ($1,$2,$3,$4)', [actorId, action, targetId, detail]);
