/* Site settings an admin can change without a deploy. Cached briefly; writes clear the cache. */
import { q } from './db.js';
import { config } from './config.js';

export const DEFAULTS = () => ({ signup: true, banner: '', contactEmail: '', playUrl: '', appStoreUrl: '', require2faStaff: false, aiDailyPerUser: config.aiDailyPerUser, aiMonthlyTotal: config.aiMonthlyTotal });
let cache = null, at = 0;
export async function getSettings() {
  if (cache && Date.now() - at < 15000) return cache;
  const { rows } = await q('select key, value from settings');
  cache = { ...DEFAULTS(), ...Object.fromEntries(rows.map(r => [r.key, r.value])) }; at = Date.now();
  return cache;
}
export const clearSettingsCache = () => { cache = null; };

export function validateSettings(x) {
  x = x && typeof x === 'object' ? x : {};
  const out = {}; const err = [];
  if ('signup' in x) { if (typeof x.signup !== 'boolean') err.push('signup'); else out.signup = x.signup; }
  // Who can join: closed (logins made by admins), approval (requests an admin approves), open (anyone, signed in at once).
  if ('signupMode' in x) { if (!['closed', 'approval', 'open'].includes(x.signupMode)) err.push('signupMode'); else { out.signupMode = x.signupMode; out.signup = x.signupMode !== 'closed'; } }
  if ('require2faStaff' in x) { if (typeof x.require2faStaff !== 'boolean') err.push('require2faStaff'); else out.require2faStaff = x.require2faStaff; }
  if ('banner' in x) { const b = String(x.banner || '').replace(/[\u0000-\u001f]/g, ' ').trim(); if (b.length > 160) err.push('banner'); else out.banner = b; }
  if ('contactEmail' in x) { const e = String(x.contactEmail || '').trim(); if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) || e.length > 200) err.push('contactEmail'); else out.contactEmail = e; }
  // Store links: only the official listing hosts, so the badges can't be pointed anywhere else.
  for (const [k, host] of [['playUrl', 'play.google.com'], ['appStoreUrl', 'apps.apple.com']]) {
    if (k in x) { const u = String(x[k] || '').trim(); let good = !u; try { if (u) { const v = new URL(u); good = v.protocol === 'https:' && v.hostname === host && u.length <= 300; } } catch (e) { good = false; } if (!good) err.push(k); else out[k] = u; }
  }
  for (const [k, max] of [['aiDailyPerUser', 500], ['aiMonthlyTotal', 100000]]) {
    if (k in x) { const n = Number(x[k]); if (!Number.isInteger(n) || n < 0 || n > max) err.push(k); else out[k] = n; }
  }
  return { out, err };
}
export async function saveSettings(patch, userId) {
  for (const [k, v] of Object.entries(patch)) {
    await q('insert into settings (key, value, updated_by) values ($1, $2::jsonb, $3) on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by', [k, JSON.stringify(v), userId]);
  }
  clearSettingsCache();
}
