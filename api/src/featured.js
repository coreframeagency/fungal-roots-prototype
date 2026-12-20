/* Image of the week: an admin picks one photo from a verified find. The home page and the access page show it. */
import { Router } from 'express';
import { q } from './db.js';
import { requireRole, audit } from './auth.js';
import { getSettings, saveSettings } from './settings.js';

export const featuredApi = Router();
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const short = name => { const p = String(name || '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || ''; };

export async function featured() {
  const st = await getSettings(), f = st.imageOfWeek;
  if (!f || !f.code) return null;
  const { rows } = await q(`select o.code, o.species, o.district, o.place, u.name, u.prefs, u.handle from observations o join users u on u.id = o.user_id
    join photos p on p.observation_id = o.id and p.position = $2 where o.code = $1 and o.status = 'verified' and o.deleted_at is null`, [f.code, f.n || 0]);
  const r = rows[0]; if (!r) return null;
  const hidden = r.prefs && r.prefs.showName === false;
  return { code: r.code, n: f.n || 0, src: `/api/observations/${r.code}/photos/${f.n || 0}`, sp: r.species, district: r.district || '',
    by: hidden ? 'Contributor' : short(r.name), handle: hidden ? null : r.handle || null, since: f.at || null };
}

featuredApi.get('/featured', wrap(async (_req, res) => { res.set('cache-control', 'no-cache'); res.json({ featured: await featured() }); }));

featuredApi.put('/admin/featured', requireRole('admin'), wrap(async (req, res) => {
  const b = req.body || {};
  if (b.code === null) { await saveSettings({ imageOfWeek: null }, req.user.id); await audit(req.user.id, 'featured.clear', null, {}); return res.json({ featured: null }); }
  const code = String(b.code || ''), n = Number(b.n) || 0;
  const { rows } = await q(`select 1 from observations o join photos p on p.observation_id = o.id and p.position = $2 where o.code = $1 and o.status = 'verified' and o.deleted_at is null`, [code, n]);
  if (!rows[0]) return res.status(400).json({ error: 'Only a photo from a verified find can be the image of the week.' });
  await saveSettings({ imageOfWeek: { code, n, at: new Date().toISOString() } }, req.user.id);
  await audit(req.user.id, 'featured.set', null, { code, n });
  res.json({ featured: await featured() });
}));
