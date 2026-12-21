import express from 'express';
import { api } from './routes.js';
import { loadUser } from './auth.js';
import { config } from './config.js';
import { limiter, securityHeaders } from './hardening.js';

export function buildApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeaders());
  // Photos for identification are a few hundred KB; everything else is small.
  app.use('/api/identify', express.json({ limit: '1mb' }));
  app.use(/^\/api\/observations\/[^/]+\/photos$/, express.json({ limit: '1.2mb' }));
  app.use('/api/admin/media', express.json({ limit: '1.4mb' }));
  app.use(/^\/api\/admin\/content\/[^/]+$/, express.json({ limit: '600kb' }));
  app.use(/^\/api\/observations\/[^/]+\/reply$/, express.json({ limit: '20kb' }));
  app.use(express.json({ limit: '100kb' }));

  // The app shell (Capacitor) calls from another origin, so the API allows a short list.
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && config.corsOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    // Cookie-authenticated writes must come from our own origins.
    if (origin && req.method !== 'GET' && !config.corsOrigins.includes(origin) && origin !== `${req.protocol}://${req.headers.host}`) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }
    next();
  });

  // Per-address limits. The tests run from one address, so they get far more room.
  const slack = process.env.NODE_ENV === 'test' ? 100 : 1;
  app.use('/api', limiter({ windowMs: 60e3, max: 1000 * slack }));
  app.use('/api/auth/login', limiter({ windowMs: 10 * 60e3, max: 60 * slack, message: 'Too many sign-in attempts. Wait a few minutes.' }));
  app.use('/api/auth/change-password', limiter({ windowMs: 10 * 60e3, max: 20 * slack }));
  app.use('/api', (req, res, next) => loadUser(req, res, next).catch(next), api);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use((err, _req, res, _next) => {
    if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'That upload is too large.' });
    if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'The request could not be read.' });
    // A malformed id or a stray control character is the caller's mistake, not a server fault.
    if (err && ['22P02', '22021', '22003'].includes(err.code)) return res.status(404).json({ error: 'Not found.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on our side.' });
  });
  return app;
}
