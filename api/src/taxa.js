import { Router } from 'express';
import { q } from './db.js';
import { audit, requireRole } from './auth.js';

const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
export const taxaApi = Router();
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');
const row = r => ({ key: r.key, name: r.name, common: r.common, sinhala: r.sinhala, tamil: r.tamil, group: r.grp, sensitive: r.sensitive, hidden: r.hidden });

// Public: the web app merges these over its built-in species list.
taxaApi.get('/taxa', wrap(async (req, res) => {
  res.json({ taxa: (await q('select * from taxa order by key')).rows.map(row) });
}));

taxaApi.put('/admin/taxa/:key', requireRole('admin'), wrap(async (req, res) => {
  const key = req.params.key.toLowerCase(), b = req.body || {};
  if (!/^[a-z][a-z-]{1,40}$/.test(key)) return res.status(400).json({ error: 'The key is one lowercase word, such as "pleurotus".' });
  const name = clean(b.name, 80); if (!name) return res.status(400).json({ error: 'Give the name to show, such as "Pleurotus sp.".' });
  await q(`insert into taxa (key, name, common, sinhala, tamil, grp, sensitive, hidden, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           on conflict (key) do update set name = $2, common = $3, sinhala = $4, tamil = $5, grp = $6, sensitive = $7, hidden = $8, updated_at = now()`,
    [key, name, clean(b.common, 80), clean(b.sinhala, 80), clean(b.tamil, 80), clean(b.group, 40), b.sensitive === true, b.hidden === true, req.user.id]);
  // Marking a genus sensitive also hides the exact point of its records that are already verified.
  if (b.sensitive === true) await q(`update observations set sensitive = true where species = $1 and not sensitive`, [key]);
  await audit(req.user.id, 'taxon.save', null, { key, sensitive: b.sensitive === true, hidden: b.hidden === true });
  res.json({ taxon: row((await q('select * from taxa where key = $1', [key])).rows[0]) });
}));

taxaApi.delete('/admin/taxa/:key', requireRole('admin'), wrap(async (req, res) => {
  const used = await q(`select count(*)::int n from observations where species = $1 and deleted_at is null`, [req.params.key]);
  if (used.rows[0].n) return res.status(409).json({ error: `${used.rows[0].n} record(s) are verified as this genus. Hide it instead of removing it.` });
  await q('delete from taxa where key = $1', [req.params.key]);
  await audit(req.user.id, 'taxon.remove', null, { key: req.params.key });
  res.json({ ok: true });
}));

// Deleted records can be brought back by an admin.
taxaApi.get('/admin/deleted', requireRole('admin'), wrap(async (req, res) => {
  const { rows } = await q(`select o.code, o.species, o.place, o.district, o.observed_at, o.deleted_at, u.name from observations o join users u on u.id = o.user_id where o.deleted_at is not null order by o.deleted_at desc limit 200`);
  res.json({ deleted: rows.map(r => ({ id: r.code, sp: r.species, place: r.place, district: r.district, date: new Date(r.observed_at).toISOString().slice(0, 10), removed: r.deleted_at, by: r.name })) });
}));
taxaApi.post('/admin/observations/:code/restore', requireRole('admin'), wrap(async (req, res) => {
  const r = await q(`update observations set deleted_at = null where code = $1 and deleted_at is not null returning id`, [req.params.code]);
  if (!r.rows[0]) return res.status(404).json({ error: 'No removed record with that code.' });
  await q('insert into observation_events (observation_id, actor_id, actor_name, text) values ($1,$2,$3,$4)', [r.rows[0].id, req.user.id, req.user.name, 'Restored']);
  await audit(req.user.id, 'observation.restore', null, { code: req.params.code });
  res.json({ ok: true });
}));
