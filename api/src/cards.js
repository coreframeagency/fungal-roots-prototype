/* Field cards: every species a person has had verified becomes a collectible card. */
import { Router } from 'express';
import { q } from './db.js';
import { requireAuth } from './auth.js';

export const cardsApi = Router();
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);

// How rare a genus is in Sri Lanka, from all verified records on the platform.
export const tierOf = n => n >= 20 ? 'common' : n >= 6 ? 'uncommon' : n >= 2 ? 'rare' : 'very-rare';
const FINISH = { common: 0, uncommon: 1, rare: 2, 'very-rare': 3 }, NAMES = ['matte', 'foil', 'shimmer', 'prism'];
// Sri Lanka's two monsoons: southwest May to September, northeast December to February.
export function seasonOf(d) {
  const m = d.getUTCMonth() + 1, y = d.getUTCFullYear();
  if (m >= 5 && m <= 9) return `Southwest monsoon ${y}`;
  if (m === 12) return `Northeast monsoon ${y}–${String(y + 1).slice(2)}`;
  if (m <= 2) return `Northeast monsoon ${y - 1}–${String(y).slice(2)}`;
  return null;
}

async function cardsFor(userId) {
  const mine = (await q(`select o.code, o.species, o.observed_at, o.district, o.standout, o.sensitive, p.title project
      from observations o left join projects p on p.id = o.project_id
      where o.user_id = $1 and o.status = 'verified' and o.deleted_at is null and o.species is not null order by o.observed_at`, [userId])).rows;
  if (!mine.length) return [];
  const keys = [...new Set(mine.map(r => r.species))];
  const counts = new Map((await q(`select species, count(*)::int n from observations where status = 'verified' and deleted_at is null and species = any($1) group by species`, [keys])).rows.map(r => [r.species, r.n]));
  const firstSl = new Map((await q(`select distinct on (species) species, code from observations where status = 'verified' and deleted_at is null and species = any($1)
      order by species, observed_at, reviewed_at`, [keys])).rows.map(r => [r.species, r.code]));
  const firstDist = new Set((await q(`select distinct on (species, district) code from observations where status = 'verified' and deleted_at is null and species = any($1) and district is not null
      order by species, district, observed_at, reviewed_at`, [keys])).rows.map(r => r.code));
  const seen = new Set((await q('select species from cards_seen where user_id = $1', [userId])).rows.map(r => r.species));
  return keys.map(k => {
    const rs = mine.filter(r => r.species === k), n = counts.get(k) || rs.length, tier = tierOf(n);
    const stamps = {
      first: rs.some(r => r.code === firstSl.get(k)),
      districtFirsts: [...new Set(rs.filter(r => firstDist.has(r.code) && r.district).map(r => r.district))],
      standout: rs.some(r => r.standout),
      events: [...new Set(rs.map(r => r.project).filter(Boolean))],
      seasons: [...new Set(rs.map(r => seasonOf(new Date(r.observed_at))).filter(Boolean))]
    };
    let f = FINISH[tier];
    if (stamps.standout) f = Math.max(f, 2);
    if (stamps.first) f = 3;
    return { key: k, count: rs.length, national: n, tier, finish: NAMES[f], stamps,
      firstSeen: rs[0].observed_at, lastSeen: rs[rs.length - 1].observed_at,
      districts: [...new Set(rs.map(r => r.district).filter(Boolean))], privateDistricts: [...new Set(rs.filter(r => r.sensitive).map(r => r.district).filter(Boolean))],
      codes: rs.map(r => r.code), isNew: !seen.has(k) };
  });
}

cardsApi.get('/me/cards', requireAuth, wrap(async (req, res) => {
  const u = (await q('select handle, showcase from users where id = $1', [req.user.id])).rows[0];
  const cards = await cardsFor(req.user.id);
  res.json({ cards, handle: u.handle, showcase: u.showcase.filter(k => cards.some(c => c.key === k)) });
}));

cardsApi.post('/me/cards/seen', requireAuth, wrap(async (req, res) => {
  const keys = Array.isArray(req.body?.species) ? req.body.species.filter(k => typeof k === 'string' && /^[a-z][a-z-]{1,40}$/.test(k)).slice(0, 200) : [];
  if (keys.length) await q('insert into cards_seen (user_id, species) select $1, unnest($2::text[]) on conflict do nothing', [req.user.id, keys]);
  res.json({ ok: true });
}));

cardsApi.put('/me/showcase', requireAuth, wrap(async (req, res) => {
  const want = Array.isArray(req.body?.species) ? [...new Set(req.body.species.filter(k => typeof k === 'string'))] : null;
  if (!want) return res.status(400).json({ error: 'Choose the cards to show.' });
  if (want.length > 6) return res.status(400).json({ error: 'Your showcase holds up to 6 cards.' });
  const owned = new Set((await cardsFor(req.user.id)).map(c => c.key));
  if (want.some(k => !owned.has(k))) return res.status(400).json({ error: 'You can only show cards you have collected.' });
  await q('update users set showcase = $2 where id = $1', [req.user.id, want]);
  res.json({ showcase: want });
}));

// A recorder's public page. Only for people who show their name on public records.
cardsApi.get('/recorders/:handle', wrap(async (req, res) => {
  if (!/^[a-z0-9]{6,16}$/.test(req.params.handle)) return res.status(404).json({ error: 'Recorder not found.' });
  const u = (await q("select id, name, prefs, showcase, created_at from users where handle = $1 and active and approval <> 'pending'", [req.params.handle])).rows[0];
  if (!u || u.prefs?.showName === false) return res.status(404).json({ error: 'Recorder not found.' });
  const cards = await cardsFor(u.id);
  const parts = u.name.trim().split(/\s+/), name = parts[0] + (parts[1] ? ' ' + parts[1][0] + '.' : '');
  // Public view: no record codes, and no district for finds whose location is protected.
  const pub = c => ({ key: c.key, count: c.count, tier: c.tier, finish: c.finish, stamps: { ...c.stamps, districtFirsts: c.stamps.districtFirsts.filter(d => !c.privateDistricts.includes(d)) },
    firstSeen: c.firstSeen, districts: c.districts.filter(d => !c.privateDistricts.includes(d)) });
  res.json({ name, since: new Date(u.created_at).getFullYear(), species: cards.length, verified: cards.reduce((a, c) => a + c.count, 0),
    showcase: u.showcase.map(k => cards.find(c => c.key === k)).filter(Boolean).map(pub) });
}));

// The handle of whoever recorded a public sighting, so the page can link to them.
export async function handleOf(userId) { const r = (await q("select handle, prefs from users where id = $1", [userId])).rows[0]; return r && r.prefs?.showName !== false ? r.handle : null; }
