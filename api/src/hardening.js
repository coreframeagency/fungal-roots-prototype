import { config } from './config.js';

const origin = u => { try { return new URL(u.replace(/\{[^}]+\}/g, '0')).origin; } catch { return ''; } };

// One policy for the whole site. Scripts, styles and fonts come from our own origin only.
// Map tiles come from the hosts set in the environment; MapLibre needs blob: workers.
export function securityHeaders() {
  const tiles = [config.pmtilesUrl, config.terrainUrl, 'https://tiles.maps.eox.at', config.maptilerKey ? 'https://api.maptiler.com' : '', config.googleMapsKey ? 'https://tile.googleapis.com' : ''].map(origin).filter(Boolean);
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${tiles.join(' ')}`.trim(),
    "font-src 'self'",
    `connect-src 'self' ${tiles.join(' ')}`.trim(),
    "worker-src 'self' blob:",
    "media-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; ');
  return (req, res, next) => {
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=(), payment=(), usb=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    if (config.production) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    if (req.path.startsWith('/api')) res.setHeader('Cache-Control', 'no-store');
    next();
  };
}

// Small in-memory limiter, one bucket per key. Fine for a single web service; move to the database if we ever run two.
export function limiter({ windowMs, max, key = req => req.ip, message = 'Too many requests. Try again shortly.' }) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, 60e3).unref();
  return (req, res, next) => {
    const k = key(req), now = Date.now();
    let b = hits.get(k);
    if (!b || b.reset < now) { b = { n: 0, reset: now + windowMs }; hits.set(k, b); }
    if (++b.n > max) { res.setHeader('Retry-After', Math.ceil((b.reset - now) / 1000)); return res.status(429).json({ error: message }); }
    next();
  };
}
