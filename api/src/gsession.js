import { config } from './config.js';

/* Google Map Tiles API session. One token serves every visitor and lasts about two weeks; we renew it a day early.
   Tiles themselves are fetched by the browser straight from Google (their policy forbids storing or relaying them),
   with the key restricted to our domains in Google Cloud. */
let cached = null, pending = null;
const SKEW = 24 * 3600e3;

async function create() {
  const r = await fetch('https://tile.googleapis.com/v1/createSession?key=' + encodeURIComponent(config.googleMapsKey), {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mapType: 'satellite', language: 'en-US', region: 'LK' }),
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) throw new Error('google session ' + r.status);
  const j = await r.json();
  if (!j.session) throw new Error('google session missing');
  const exp = Number(j.expiry) * 1000;
  return { session: j.session, expires: Number.isFinite(exp) && exp > Date.now() ? exp : Date.now() + 6 * 24 * 3600e3 };
}

export async function googleSession() {
  if (!config.googleMapsKey) return null;
  if (cached && cached.expires - SKEW > Date.now()) return cached;
  pending = pending || create().then(s => (cached = s)).finally(() => { pending = null; });
  try { return await pending; } catch (e) { if (cached && cached.expires > Date.now()) return cached; throw e; }
}

export const _reset = () => { cached = null; pending = null; };
