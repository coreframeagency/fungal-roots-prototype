/* Sample data for testing: one button fills the site, one button takes every sample row away again.
   Sample rows all hang off sample logins (users.is_sample), so removal never touches real records. */
import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { q } from './db.js';
import { requireRole, audit } from './auth.js';
import { hashPassword, tempPassword } from './security.js';
import { getSettings, saveSettings } from './settings.js';

export const sampleApi = Router();
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const IMG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/img');
const DOMAIN = 'sample.fungalroots.lk';

const PEOPLE = [['Ishara Wickramasinghe', 'contributor'], ['Nimal Jayawardena', 'contributor'], ['Fathima Rizvi', 'contributor'], ['Kavindu Senanayake', 'contributor'],
  ['Tharushi Gunasekara', 'contributor'], ['Arjun Selvaraj', 'contributor'], ['Dr. Malini Fernando', 'reviewer']];
const PLACES = [
  ['Sinharaja, Kudawa entrance', 'Ratnapura', 6.4186, 80.4211, 'Lowland rainforest'], ['Sinharaja, Deniyaya side', 'Matara', 6.3720, 80.5590, 'Lowland rainforest'],
  ['Kanneliya forest', 'Galle', 6.2520, 80.3570, 'Lowland rainforest'], ['Knuckles, Deanston', 'Matale', 7.4580, 80.7820, 'Montane forest'],
  ['Knuckles, Riverston', 'Matale', 7.5250, 80.7330, 'Montane grassland'], ['Horton Plains', 'Nuwara Eliya', 6.8020, 80.8070, 'Montane grassland'],
  ['Hakgala garden edge', 'Nuwara Eliya', 6.9260, 80.8210, 'Montane forest'], ['Udawattakele', 'Kandy', 7.2990, 80.6420, 'Moist forest'],
  ['Peradeniya garden', 'Kandy', 7.2690, 80.5960, 'Moist forest'], ['Kitulgala forest', 'Kegalle', 6.9900, 80.4180, 'Lowland rainforest'],
  ['Ella Rock trail', 'Badulla', 6.8570, 81.0420, 'Submontane forest'], ['Ritigala', 'Anuradhapura', 8.1150, 80.6550, 'Dry zone forest'],
  ['Wilpattu edge', 'Puttalam', 8.4560, 80.0130, 'Dry zone forest'], ['Gal Oya', 'Ampara', 7.2330, 81.4730, 'Dry zone forest'],
  ['Bodhinagala', 'Kalutara', 6.7160, 80.1340, 'Lowland rainforest'], ['Labugama reserve', 'Colombo', 6.8460, 80.1790, 'Lowland rainforest'],
  ['Kurunegala rock forest', 'Kurunegala', 7.4890, 80.3700, 'Moist forest'], ['Belihuloya', 'Ratnapura', 6.7200, 80.7700, 'Submontane forest'],
  ['Trincomalee scrub', 'Trincomalee', 8.5700, 81.2200, 'Dry zone forest'], ['Kokkilai', 'Mullaitivu', 9.0100, 80.9300, 'Dry zone forest']];
// species, its own photo files (first is the main one), substrate
const SPECIES = [['trametes', ['sp-trametes', 'trunk-brackets'], 'Fallen wood'], ['microporus', ['sp-microporus'], 'Fallen wood'], ['ganoderma', ['sp-ganoderma'], 'Living tree'],
  ['schizophyllum', ['sp-schizophyllum'], 'Fallen wood'], ['auricularia', ['sp-auricularia'], 'Fallen wood'], ['cookeina', ['sp-cookeina'], 'Fallen wood'],
  ['pleurotus', ['sp-pleurotus', 'oyster-macro', 'stack-dark'], 'Fallen wood'], ['lentinus', ['sp-lentinus'], 'Fallen wood'], ['termitomyces', ['sp-termitomyces'], 'Termite mound'],
  ['hygrocybe', ['sp-hygrocybe'], 'Soil'], ['amanita', ['sp-amanita'], 'Soil']];
const HABITAT_IMG = { 'Lowland rainforest': 'rainforest', 'Moist forest': 'moss', 'Montane forest': 'stream', 'Montane grassland': 'moss', 'Submontane forest': 'forest-floor', 'Dry zone forest': 'forest-floor' };
const NOTES = ['Growing in a cluster on a rotting log after two days of rain.', 'Single fruiting body beside the trail.', 'Several brackets in tiers on the same trunk.',
  'Found under leaf litter near a stream.', 'Bright colour, easy to spot from the path.', 'Old and partly eaten by insects.', '', '', ''];

// Photos the client sends go in web/img/sample/<species>-*.jpg and are used first.
const fileFor = name => {
  for (const ext of ['.jpg', '.jpeg']) { const f = path.join(IMG, name + ext); if (fs.existsSync(f)) return f; }
  return null;
};
const extraFor = sp => { try { return fs.readdirSync(path.join(IMG, 'sample')).filter(f => f.startsWith(sp + '-') && /\.jpe?g$/i.test(f)).map(f => path.join(IMG, 'sample', f)); } catch { return []; } };
const cache = new Map();
const readJpeg = f => { if (!cache.has(f)) cache.set(f, fs.readFileSync(f)); return cache.get(f); };

const pick = (a, r) => a[Math.floor(r() * a.length)];
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

export async function sampleCounts() {
  const { rows } = await q(`select (select count(*)::int from users where is_sample) users,
    (select count(*)::int from observations o join users u on u.id = o.user_id where u.is_sample and o.deleted_at is null) records,
    (select count(*)::int from photos p join observations o on o.id = p.observation_id join users u on u.id = o.user_id where u.is_sample) photos,
    (select count(*)::int from conversations c join users u on u.id = c.user_id where u.is_sample) conversations`);
  return rows[0];
}

sampleApi.get('/admin/sample', requireRole('admin'), wrap(async (_req, res) => res.json(await sampleCounts())));

sampleApi.post('/admin/sample', requireRole('admin'), wrap(async (req, res) => {
  const have = await sampleCounts();
  if (have.users) return res.status(409).json({ error: 'Sample data is already in. Remove it first to fill again.' });
  const password = tempPassword(), hash = await hashPassword(password);
  const ids = {};
  for (const [name, role] of PEOPLE) {
    const email = name.toLowerCase().replace(/^dr\.\s*/, '').replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '') + '@' + DOMAIN;
    const { rows } = await q(`insert into users (email, name, role, password_hash, must_change_password, created_by, is_sample) values ($1,$2,$3,$4,false,$5,true) returning id`,
      [email, name, role, hash, req.user.id]);
    ids[name] = { id: rows[0].id, email, role };
  }
  const recorders = Object.values(ids).filter(u => u.role === 'contributor'), reviewer = Object.values(ids).find(u => u.role === 'reviewer');
  const revName = PEOPLE.find(p => p[1] === 'reviewer')[0];
  const r = rng(20261220), N = 36, now = Date.now();
  let made = 0, photos = 0;
  for (let i = 0; i < N; i++) {
    const [sp, imgs, substrate] = SPECIES[i % SPECIES.length], pl = pick(PLACES, r), who = recorders[i % recorders.length];
    const status = i < 20 ? 'verified' : i < 26 ? 'review' : i < 30 ? 'ai' : i < 33 ? 'evidence' : 'needs_info';
    const when = new Date(now - Math.floor(r() * 540) * 864e5 - Math.floor(r() * 10) * 36e5);
    const lat = pl[2] + (r() - .5) * .04, lng = pl[3] + (r() - .5) * .04;
    const verified = status === 'verified', alts = status === 'ai' || status === 'review' ? [sp, pick(SPECIES, r)[0]].filter((v, k, a) => a.indexOf(v) === k) : [];
    const { rows } = await q(`insert into observations (id, user_id, observed_at, created_at, lat, lng, accuracy_m, habitat, substrate, notes, place, district, exact, status, species, ai_alts, conf, sensitive, standout, reviewed_by, reviewed_at, review_note)
      values (gen_random_uuid(), $1,$2,$2,$3,$4,$5,$6,$7,$8,$9,$10,false,$11,$12,$13,$14,$15,$16,$17,$18,$19) returning id, code`,
      [who.id, when, lat, lng, 8 + Math.round(r() * 30), pl[4], substrate, pick(NOTES, r), pl[0], pl[1], status, verified ? sp : null, alts,
        alts.length ? pick(['High', 'Medium', 'Low'], r) : null, false, verified && i % 5 === 0, verified ? reviewer.id : null, verified ? new Date(when.getTime() + 2 * 864e5) : null,
        status === 'evidence' ? 'Please add a clear photo of the underside.' : status === 'needs_info' ? 'What was it growing on?' : null]);
    const o = rows[0]; made++;
    const own = extraFor(sp).concat(imgs.map(fileFor).filter(Boolean));
    const set = [['top', own[0]], ['underside', own[1] || own[0]], ['habitat', fileFor(HABITAT_IMG[pl[4]] || 'forest-floor')]].filter(x => x[1]).slice(0, status === 'evidence' ? 1 : 3);
    for (let k = 0; k < set.length; k++) {
      const data = readJpeg(set[k][1]);
      await q('insert into photos (id, observation_id, kind, position, data, content_type, bytes) values (gen_random_uuid(), $1,$2,$3,$4,$5,$6)', [o.id, set[k][0], k, data, 'image/jpeg', data.length]);
      photos++;
    }
    await q('insert into observation_events (observation_id, at, actor_id, actor_name, text) values ($1,$2,$3,$4,$5)', [o.id, when, who.id, PEOPLE.find(p => ids[p[0]].id === who.id)[0], 'Submitted']);
    if (verified) await q('insert into observation_events (observation_id, at, actor_id, actor_name, text) values ($1,$2,$3,$4,$5)', [o.id, new Date(when.getTime() + 2 * 864e5), reviewer.id, revName, 'Verified']);
  }
  // Two conversations with the team, one answered and one waiting.
  const c1 = await q(`insert into conversations (user_id, subject, topic, status, team_unread, user_unread) values ($1,$2,'identification','open',false,true) returning id`, [recorders[0].id, 'Is this the same bracket as last month?']);
  await q('insert into conversation_messages (conversation_id, author_id, from_team, body) values ($1,$2,false,$3), ($1,$4,true,$5)', [c1.rows[0].id, recorders[0].id, 'I found a bracket that looks like my earlier Trametes record, a few hundred metres away. Should I record it again?', req.user.id, 'Yes, please record it as its own find. Nearby finds are linked on the map, so both help.']);
  const c2 = await q(`insert into conversations (user_id, subject, topic, status, team_unread, user_unread) values ($1,$2,'partnership','open',true,false) returning id`, [recorders[2].id, 'School walk in March']);
  await q('insert into conversation_messages (conversation_id, author_id, from_team, body) values ($1,$2,false,$3)', [c2.rows[0].id, recorders[2].id, 'Our school nature club would like to run a fungi walk at Labugama in March. Can a reviewer join us?']);
  await audit(req.user.id, 'sample.fill', null, { users: PEOPLE.length, records: made });
  res.status(201).json({ ...(await sampleCounts()), password, logins: Object.entries(ids).map(([name, u]) => ({ name, email: u.email, role: u.role })) });
}));

sampleApi.delete('/admin/sample', requireRole('admin'), wrap(async (req, res) => {
  const before = await sampleCounts();
  const st = await getSettings();
  if (st.imageOfWeek && st.imageOfWeek.code) {
    const hit = await q('select 1 from observations o join users u on u.id = o.user_id where o.code = $1 and u.is_sample', [st.imageOfWeek.code]);
    if (hit.rows[0]) await saveSettings({ imageOfWeek: null }, req.user.id);
  }
  await q(`update observations set reviewed_by = null where reviewed_by in (select id from users where is_sample)`);
  await q(`update observations set assigned_to = null where assigned_to in (select id from users where is_sample)`);
  await q(`update users set created_by = null where created_by in (select id from users where is_sample)`);
  await q(`update observation_events set actor_id = null where actor_id in (select id from users where is_sample)`);
  await q(`update settings set updated_by = null where updated_by in (select id from users where is_sample)`);
  await q(`update audit_log set actor_id = null where actor_id in (select id from users where is_sample)`);
  await q(`delete from observations where user_id in (select id from users where is_sample)`);
  await q(`delete from users where is_sample`);
  await audit(req.user.id, 'sample.remove', null, before);
  res.json({ removed: before, ...(await sampleCounts()) });
}));
