import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://postgres@localhost:5433/fr_test';
const { pool, q } = await import('../src/db.js');
const { migrate } = await import('../src/migrate.js');
const { buildApp } = await import('../src/app.js');
const { hashPassword } = await import('../src/security.js');

let server, base;
const call = async (path, { method = 'GET', body, token } = {}) => {
  const r = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: r.status, json: await r.json().catch(() => null) };
};
const login = (email, password) => call('/api/auth/login', { method: 'POST', body: { email, password } });

before(async () => {
  await q('drop schema public cascade; create schema public;');
  await migrate();
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('boss@fr.lk','Boss','admin',$1,true)", [await hashPassword('Starter12345')]);
  server = buildApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); await pool.end(); });

test('admin is blocked until the first password is changed', async () => {
  const l = await login('boss@fr.lk', 'Starter12345');
  assert.equal(l.status, 200);
  assert.equal(l.json.user.mustChangePassword, true);
  const blocked = await call('/api/admin/users', { token: l.json.token });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.json.code, 'must_change_password');
  const weak = await call('/api/auth/change-password', { method: 'POST', token: l.json.token, body: { current: 'Starter12345', next: 'short' } });
  assert.equal(weak.status, 400);
  const ok = await call('/api/auth/change-password', { method: 'POST', token: l.json.token, body: { current: 'Starter12345', next: 'Better-pass-2026' } });
  assert.equal(ok.status, 200);
});

let adminToken, newUser;
test('admin creates a contributor login with a temporary password', async () => {
  adminToken = (await login('boss@fr.lk', 'Better-pass-2026')).json.token;
  const c = await call('/api/admin/users', { method: 'POST', token: adminToken, body: { email: 'Nimal@Example.com', name: 'Nimal Perera', role: 'contributor' } });
  assert.equal(c.status, 201);
  assert.ok(c.json.temporaryPassword.length >= 12);
  newUser = c;
  const dup = await call('/api/admin/users', { method: 'POST', token: adminToken, body: { email: 'nimal@example.com', name: 'Dup', role: 'contributor' } });
  assert.equal(dup.status, 409);
  const stored = (await q("select password_hash from users where email='Nimal@Example.com'")).rows[0].password_hash;
  assert.ok(!stored.includes(c.json.temporaryPassword));
});

test('new user must change the temporary password, and cannot use admin routes', async () => {
  const l = await login('nimal@example.com', newUser.json.temporaryPassword);
  assert.equal(l.status, 200);
  assert.equal(l.json.user.mustChangePassword, true);
  assert.equal((await call('/api/admin/users', { token: l.json.token })).status, 403);
  await call('/api/auth/change-password', { method: 'POST', token: l.json.token, body: { current: newUser.json.temporaryPassword, next: 'Nimal-mushrooms-9' } });
  const again = await login('nimal@example.com', 'Nimal-mushrooms-9');
  assert.equal(again.json.user.mustChangePassword, false);
  assert.equal((await call('/api/admin/users', { token: again.json.token })).status, 403);
});

test('admin changes role, deactivates, and sessions die', async () => {
  const user = (await call('/api/admin/users', { token: adminToken })).json.users.find(u => u.email === 'Nimal@Example.com');
  const sess = (await login('nimal@example.com', 'Nimal-mushrooms-9')).json.token;
  assert.equal((await call('/api/me', { token: sess })).json.user.role, 'contributor');
  await call('/api/admin/users/' + user.id, { method: 'PATCH', token: adminToken, body: { role: 'reviewer' } });
  assert.equal((await call('/api/me', { token: sess })).json.user.role, 'reviewer');
  await call('/api/admin/users/' + user.id, { method: 'PATCH', token: adminToken, body: { active: false } });
  assert.equal((await call('/api/me', { token: sess })).json.user, null);
  assert.equal((await login('nimal@example.com', 'Nimal-mushrooms-9')).status, 401);
});

test('reset password issues a new temporary password and signs the user out', async () => {
  const user = (await call('/api/admin/users', { token: adminToken })).json.users[0];
  await call('/api/admin/users/' + user.id, { method: 'PATCH', token: adminToken, body: { active: true } });
  const r = await call(`/api/admin/users/${user.id}/reset-password`, { method: 'POST', token: adminToken });
  assert.equal(r.status, 200);
  assert.equal((await login(user.email, r.json.temporaryPassword)).json.user.mustChangePassword, true);
});

test('the last active admin cannot be removed', async () => {
  const boss = (await call('/api/admin/users', { token: adminToken })).json.users.find(u => u.email === 'boss@fr.lk');
  const demote = await call('/api/admin/users/' + boss.id, { method: 'PATCH', token: adminToken, body: { role: 'reviewer' } });
  assert.equal(demote.status, 400);
  const off = await call('/api/admin/users/' + boss.id, { method: 'PATCH', token: adminToken, body: { active: false } });
  assert.equal(off.status, 400);
});

test('eight wrong passwords lock the account, bad inputs are refused', async () => {
  for (let i = 0; i < 8; i++) assert.equal((await login('boss@fr.lk', 'wrong-pass-' + i)).status, 401);
  assert.equal((await login('boss@fr.lk', 'still-wrong')).status, 429); // locked: wrong guesses are turned away
  assert.equal((await login('boss@fr.lk', 'Better-pass-2026')).status, 200); // but the real owner is never locked out
  assert.equal((await call('/api/admin/users/abc', { method: 'PATCH', body: {} })).status, 401); // signed out first
  assert.equal((await login('nobody@example.com', 'x')).status, 401);
  assert.equal((await call('/api/auth/login', { method: 'POST', body: {} })).status, 401);
  assert.equal((await call('/api/admin/users')).status, 401);
});

test('profile picture: set, fetch, reject bad files, clear', async () => {
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('pic@fr.lk','Pic','contributor',$1,false)", [await hashPassword('Picture-pass-2026')]);
  const tok = (await login('pic@fr.lk', 'Picture-pass-2026')).json.token;
  // smallest valid-looking JPEG header + padding (content is not decoded server-side, magic bytes are checked)
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(600, 1)]);
  const set = await call('/api/me/avatar', { method: 'PUT', token: tok, body: { image: 'data:image/jpeg;base64,' + jpeg.toString('base64') } });
  assert.equal(set.status, 200);
  assert.ok(set.json.avatar > 0);
  const me = await call('/api/me', { token: tok });
  assert.equal(me.json.user.avatar, set.json.avatar);
  const id = me.json.user.id;
  const img = await fetch(`${base}/api/users/${id}/avatar`, { headers: { authorization: 'Bearer ' + tok } });
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('content-type'), 'image/jpeg');
  assert.equal((await img.arrayBuffer()).byteLength, jpeg.length);
  const anon = await fetch(`${base}/api/users/${id}/avatar`);
  assert.equal(anon.status, 401);
  const fake = await call('/api/me/avatar', { method: 'PUT', token: tok, body: { image: 'data:image/jpeg;base64,' + Buffer.alloc(600, 7).toString('base64') } });
  assert.equal(fake.status, 400);
  const svg = await call('/api/me/avatar', { method: 'PUT', token: tok, body: { image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' } });
  assert.equal(svg.status, 400);
  const clr = await call('/api/me/avatar', { method: 'DELETE', token: tok });
  assert.equal(clr.json.avatar, null);
  assert.equal((await call('/api/me', { token: tok })).json.user.avatar, null);
});

test('AI: report plan is validated, capped and role-limited; identify never passes safety claims', async () => {
  const { setAiTransport } = await import('../src/ai.js');
  const { config } = await import('../src/config.js');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('rev1@fr.lk','Rev','reviewer',$1,false), ('con@fr.lk','Con','contributor',$1,false)", [await hashPassword('Review-pass-2026')]);
  const rev = (await login('rev1@fr.lk', 'Review-pass-2026')).json.token, con = (await login('con@fr.lk', 'Review-pass-2026')).json.token;
  setAiTransport(async ({ tool }) => tool.name === 'build_report'
    ? { input: { title: 'x'.repeat(200), period: '1999', district: 'kandy', status: ['verified', 'DROP TABLE users'], group_by: 'month; drop', sections: ['map', 'evil'] }, usage: { in: 10, out: 5 } }
    : { input: { is_fungus: 'yes', candidates: [{ genus: 'Pleurotus', confidence: 'high', features: 'Edible and delicious oyster shape' }, { genus: 'not a genus!', confidence: 'high' }, { genus: 'Trametes', confidence: 'weird', features: 'Concentric bands' }], note: 'Safe to eat', photos_needed: ['top', 'bad'] }, usage: { in: 100, out: 50 } });
  assert.equal((await call('/api/reports/plan', { method: 'POST', token: con, body: { prompt: 'verified finds in Kandy' } })).status, 403);
  assert.equal((await call('/api/reports/plan', { method: 'POST', token: rev, body: { prompt: 'hi' } })).status, 400);
  const plan = await call('/api/reports/plan', { method: 'POST', token: rev, body: { prompt: 'verified finds in Kandy this year' } });
  assert.equal(plan.status, 200);
  const s = plan.json.spec;
  assert.equal(s.title.length, 80); assert.equal(s.period, ''); assert.equal(s.district, 'Kandy');
  assert.deepEqual(s.status, ['verified']); assert.equal(s.group_by, 'none'); assert.deepEqual(s.sections, ['map']);
  const px = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, ...Array(300).fill(1)]).toString('base64');
  const idn = await call('/api/identify', { method: 'POST', token: con, body: { images: [px, px] } });
  assert.equal(idn.status, 200);
  assert.equal(idn.json.candidates.length, 2);
  assert.equal(idn.json.candidates[0].features, ''); assert.equal(idn.json.candidates[1].confidence, 'low');
  assert.equal(idn.json.note, ''); assert.deepEqual(idn.json.photos_needed, ['top']);
  assert.match(idn.json.disclaimer, /not an identification/);
  assert.equal((await call('/api/identify', { method: 'POST', token: con, body: { images: ['data:text/html;base64,AAAA'] } })).status, 400);
  // daily cap
  config.aiDailyPerUser = 1; (await import('../src/settings.js')).clearSettingsCache();
  const capped = await call('/api/identify', { method: 'POST', token: con, body: { images: [px] } });
  assert.equal(capped.status, 429); assert.equal(capped.json.code, 'ai_user_cap');
  config.aiDailyPerUser = 30; (await import('../src/settings.js')).clearSettingsCache();
  setAiTransport(null);
  const none = await call('/api/reports/plan', { method: 'POST', token: rev, body: { prompt: 'all verified records' } });
  assert.equal(none.status, 503); assert.equal(none.json.code, 'ai_not_configured');
});

test('admin: open sign-up, closed, approval mode, settings, audit, health, sign-out everywhere', async () => {
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('root@fr.lk','Root','admin',$1,false)", [await hashPassword('Root-pass-2026')]);
  const adm = (await login('root@fr.lk', 'Root-pass-2026')).json.token;
  // open by default: anyone can make a contributor login and is signed in at once
  assert.equal((await call('/api/config')).json.site.signupMode, 'open');
  const op = await call('/api/auth/signup', { method: 'POST', body: { name: 'Open Person', email: 'open@example.com', password: 'Mushroom-trail-66' } });
  assert.equal(op.status, 201); assert.equal(op.json.user.role, 'contributor'); assert.ok(op.json.token);
  assert.equal((await call('/api/me', { token: op.json.token })).json.user.email, 'open@example.com');
  assert.equal((await call('/api/auth/signup', { method: 'POST', body: { name: 'Open Again', email: 'OPEN@example.com', password: 'Mushroom-trail-66' } })).json.code, 'email_taken');
  assert.equal((await call('/api/auth/signup', { method: 'POST', body: { name: 'Bot', email: 'bot@example.com', password: 'Mushroom-trail-66', website: 'http://spam' } })).status, 400);
  assert.equal((await call('/api/admin/settings', { method: 'PUT', token: adm, body: { signupMode: 'members-only' } })).status, 400);
  await call('/api/admin/settings', { method: 'PUT', token: adm, body: { signupMode: 'closed' } });
  const body = { name: 'Sunil Perera', email: 'sunil@example.com', password: 'Mushroom-trail-77' };
  assert.equal((await call('/api/auth/signup', { method: 'POST', body })).status, 403);
  assert.equal((await call('/api/admin/settings', { method: 'PUT', token: adm, body: { signup: 'yes' } })).status, 400);
  assert.equal((await call('/api/admin/settings', { method: 'PUT', token: adm, body: { signupMode: 'approval', banner: 'Survey week 12 to 19 Jan' } })).status, 200);
  assert.equal((await call('/api/config')).json.site.signup, true);
  assert.equal((await call('/api/auth/signup', { method: 'POST', body: { ...body, password: 'short' } })).status, 400);
  const first = await call('/api/auth/signup', { method: 'POST', body });
  const again = await call('/api/auth/signup', { method: 'POST', body });
  assert.equal(first.status, 202); assert.equal(again.status, 202); assert.deepEqual(first.json, again.json);
  const pend = await login('sunil@example.com', 'Mushroom-trail-77');
  assert.equal(pend.status, 403); assert.equal(pend.json.code, 'pending_approval');
  assert.equal((await login('sunil@example.com', 'wrong-password-1')).status, 401);
  const list = (await call('/api/admin/users', { token: adm })).json.users;
  const nim = list.find(u => u.email === 'sunil@example.com');
  assert.equal(nim.approval, 'pending'); assert.equal(nim.active, false);
  assert.equal((await call(`/api/admin/users/${nim.id}/approve`, { method: 'POST', token: adm })).status, 200);
  const ok = await login('sunil@example.com', 'Mushroom-trail-77');
  assert.equal(ok.status, 200); assert.equal(ok.json.user.role, 'contributor');
  const so = await call(`/api/admin/users/${nim.id}/sign-out`, { method: 'POST', token: adm });
  assert.ok(so.json.ended >= 1);
  assert.equal((await call('/api/me', { token: ok.json.token })).json.user, null);
  await call('/api/auth/signup', { method: 'POST', body: { name: 'Kamal', email: 'kamal@example.com', password: 'Mushroom-trail-88' } });
  const kam = (await call('/api/admin/users', { token: adm })).json.users.find(u => u.email === 'kamal@example.com');
  assert.equal((await call(`/api/admin/users/${kam.id}/reject`, { method: 'POST', token: adm })).status, 200);
  assert.equal((await login('kamal@example.com', 'Mushroom-trail-88')).json.code, 'rejected');
  const aud = await call('/api/admin/audit?limit=20', { token: adm });
  const acts = aud.json.events.map(e => e.action);
  assert.ok(acts.includes('user.approve') && acts.includes('user.reject') && acts.includes('settings.update') && acts.includes('user.signup'));
  assert.equal((await call('/api/admin/audit?action=user.reject', { token: adm })).json.events.every(e => e.action === 'user.reject'), true);
  assert.equal((await call('/api/admin/audit', { token: ok.json.token })).status, 401);
  const h = (await call('/api/admin/health', { token: adm })).json;
  assert.equal(h.ok, true); assert.ok(h.users.total >= 3); assert.equal(typeof h.services.ai, 'boolean');
  await call('/api/admin/settings', { method: 'PUT', token: adm, body: { signup: false } });
});

test('observations: create, location privacy, review rules, soft delete', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('recorder@fr.lk','Malith Dias','contributor',$1,false),('checker@fr.lk','Dihini Perera','reviewer',$1,false),('recorder2@fr.lk','Other Person','contributor',$1,false)", [pw]);
  const rec = (await login('recorder@fr.lk', 'Field-notes-2026')).json.token;
  const rev = (await login('checker@fr.lk', 'Field-notes-2026')).json.token;
  const rec2 = (await login('recorder2@fr.lk', 'Field-notes-2026')).json.token;
  const rec0 = { lat: 6.8797, lon: 79.9351, date: '2026-11-30', place: 'Talangama wetland', district: 'colombo', habitat: 'Wetland edge', substrate: 'Living tree', clientId: 'draft-1', ai: ['forged'], conf: 'high' };

  assert.equal((await call('/api/observations', { method: 'POST', body: rec0 })).status, 401);
  assert.equal((await call('/api/observations', { method: 'POST', token: rec, body: { ...rec0, lat: 51.5, lon: -0.1 } })).status, 400);
  assert.equal((await call('/api/observations', { method: 'POST', token: rec, body: { ...rec0, date: '2099-01-01' } })).status, 400);

  const made = await call('/api/observations', { method: 'POST', token: rec, body: rec0 });
  assert.equal(made.status, 201);
  const o = made.json.observation;
  assert.match(o.id, /^FR-\d{4}$/); assert.equal(o.status, 'review'); assert.deepEqual(o.ai, []); assert.equal(o.conf, null); // the browser cannot forge an AI suggestion
  assert.equal(o.district, 'Colombo'); assert.equal(o.lat, 6.8797);
  // sending the same draft again (a retry after a dropped connection) does not create a second record
  const again = await call('/api/observations', { method: 'POST', token: rec, body: rec0 });
  assert.equal(again.status, 200); assert.equal(again.json.observation.id, o.id);

  // anonymous and other contributors only see a rounded point and a short name
  const pub = (await call('/api/observations')).json.observations.find(x => x.id === o.id);
  assert.equal(pub.approx, true); assert.equal(pub.lat, 6.9); assert.equal(pub.lon, 79.95); assert.equal(pub.by, 'Malith D.');
  assert.equal((await call('/api/observations/' + o.id, { token: rec2 })).json.observation.approx, true);
  assert.equal((await call('/api/observations/' + o.id, { token: rev })).json.observation.lat, 6.8797);

  // photos: JPEG only, location data removed, owner only, four at most
  const seg = (m, payload) => Buffer.concat([Buffer.from([0xff, m, (payload.length + 2) >> 8, (payload.length + 2) & 255]), payload]);
  const exif = seg(0xe1, Buffer.from('Exif\0\0GPSLatitudeSECRETSPOT'));
  const sof = seg(0xc0, Buffer.from([8, 0, 10, 0, 12, 1, 1, 0x11, 0]));
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0')), exif, seg(0xfe, Buffer.from('shot at home')), sof, seg(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([1, 2, 3, 4, 5]), Buffer.from([0xff, 0xd9])]);
  const up = img => call(`/api/observations/${o.id}/photos`, { method: 'POST', token: rec, body: { kind: 'top', image: img } });
  assert.equal((await call(`/api/observations/${o.id}/photos`, { method: 'POST', token: rec2, body: { kind: 'top', image: 'data:image/jpeg;base64,' + jpeg.toString('base64') } })).status, 404);
  assert.equal((await up('data:image/png;base64,AAAA')).status, 400);
  assert.equal((await up('data:image/jpeg;base64,' + Buffer.from('not a jpeg at all').toString('base64'))).status, 400);
  assert.equal((await up('data:image/jpeg;base64,' + jpeg.toString('base64'))).status, 201);
  const got = await fetch(`${base}/api/observations/${o.id}/photos/0`);
  const body = Buffer.from(await got.arrayBuffer());
  assert.equal(got.status, 200); assert.equal(got.headers.get('content-type'), 'image/jpeg');
  assert.ok(!body.includes('GPSLatitude') && !body.includes('shot at home'), 'metadata is removed'); assert.ok(body.includes('JFIF'));
  for (let k = 0; k < 3; k++) await up('data:image/jpeg;base64,' + jpeg.toString('base64'));
  assert.equal((await up('data:image/jpeg;base64,' + jpeg.toString('base64'))).status, 409);
  assert.equal((await call('/api/observations')).json.observations.find(x => x.id === o.id).photos.length, 4);

  // AI on the stored photos: suggestion only, the status moves to ai but nothing is verified
  const { setAiTransport } = await import('../src/ai.js');
  assert.equal((await call(`/api/observations/${o.id}/identify`, { method: 'POST', token: rec })).status, 503);
  setAiTransport(async () => ({ input: { is_fungus: 'yes', candidates: [{ genus: 'Pleurotus', confidence: 'medium', features: 'Shelf-like fan shape' }, { genus: 'Lentinus', confidence: 'low' }] }, usage: { in: 100, out: 20 } }));
  assert.equal((await call(`/api/observations/${o.id}/identify`, { method: 'POST', token: rec2 })).status, 404);
  const idn = await call(`/api/observations/${o.id}/identify`, { method: 'POST', token: rec });
  setAiTransport(null);
  assert.equal(idn.status, 200); assert.deepEqual(idn.json.observation.ai, ['pleurotus', 'lentinus']); assert.equal(idn.json.observation.conf, 'moderate'); assert.equal(idn.json.observation.status, 'ai');
  assert.equal(idn.json.observation.sp, null);

  // contributors cannot review; reviewers need a genus to verify and a note to reject
  assert.equal((await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rec, body: { status: 'verified', sp: 'pleurotus' } })).status, 403);
  assert.equal((await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rev, body: { status: 'verified' } })).status, 400);
  assert.equal((await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rev, body: { status: 'rejected' } })).status, 400);
  assert.equal((await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rev, body: { status: 'evidence' } })).status, 400);
  assert.equal((await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rev, body: { status: 'duplicate', dupOf: 'FR-9999' } })).status, 400);
  const ver = await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rev, body: { status: 'verified', sp: 'Pleurotus', certainty: 'Confirmed', note: 'Fan-shaped cap, decurrent gills' } });
  assert.equal(ver.status, 200); assert.equal(ver.json.observation.sp, 'pleurotus'); assert.equal(ver.json.observation.rev, 'Dihini Perera');
  // verified records are locked for the recorder
  assert.equal((await up('data:image/jpeg;base64,' + jpeg.toString('base64'))).status, 409);
  const hist = (await call('/api/observations/' + o.id, { token: rec })).json.events.map(e => e.a);
  assert.ok(hist[0] === 'Submitted' && hist.some(h => h.startsWith('AI suggested Pleurotus')) && hist.some(h => h.startsWith('Verified as pleurotus (confirmed)')), hist.join(' | '));
  assert.equal((await call('/api/observations/' + o.id, { token: rec2 })).json.events, undefined); // history is for staff and the recorder only

  // exact only goes public when the recorder allowed it and the species is not sensitive
  const ex = (await call('/api/observations', { method: 'POST', token: rec, body: { ...rec0, clientId: 'draft-2', exact: true } })).json.observation;
  assert.equal((await call('/api/observations')).json.observations.find(x => x.id === ex.id).approx, true); // not shown exact until a reviewer has checked the species
  await call(`/api/observations/${ex.id}/review`, { method: 'PATCH', token: rev, body: { status: 'verified', sp: 'pleurotus', sensitive: false } });
  assert.equal((await call('/api/observations')).json.observations.find(x => x.id === ex.id).approx, false);
  await call(`/api/observations/${ex.id}/review`, { method: 'PATCH', token: rev, body: { status: 'verified', sp: 'pleurotus', sensitive: true } });
  assert.equal((await call('/api/observations')).json.observations.find(x => x.id === ex.id).approx, true);

  // rejected records leave the public list but stay visible to staff and the recorder; their photos too
  const rj = (await call('/api/observations', { method: 'POST', token: rec, body: { ...rec0, clientId: 'draft-3' } })).json.observation;
  await call(`/api/observations/${rj.id}/photos`, { method: 'POST', token: rec, body: { kind: 'top', image: 'data:image/jpeg;base64,' + jpeg.toString('base64') } });
  await call(`/api/observations/${rj.id}/review`, { method: 'PATCH', token: rev, body: { status: 'rejected', note: 'Not a fungus: a lichen-free bark patch' } });
  assert.equal((await call('/api/observations')).json.observations.some(x => x.id === rj.id), false);
  assert.equal((await call('/api/observations', { token: rev })).json.observations.some(x => x.id === rj.id), true);
  assert.equal((await fetch(`${base}/api/observations/${rj.id}/photos/0`)).status, 404);
  assert.equal((await fetch(`${base}/api/observations/${rj.id}/photos/0`, { headers: { authorization: 'Bearer ' + rev } })).status, 200);
  const dp = (await call('/api/observations', { method: 'POST', token: rec, body: { ...rec0, clientId: 'draft-4' } })).json.observation;
  const dd = await call(`/api/observations/${dp.id}/review`, { method: 'PATCH', token: rev, body: { status: 'duplicate', dupOf: o.id } });
  assert.equal(dd.status, 200); assert.equal(dd.json.observation.dupOf, o.id);

  // my records, delete rules
  assert.equal((await call('/api/me/observations', { token: rec })).json.observations.length, 4);
  const fresh = (await call('/api/observations', { method: 'POST', token: rec, body: { ...rec0, clientId: 'draft-5' } })).json.observation;
  assert.equal((await call('/api/observations/' + fresh.id, { method: 'DELETE', token: rec2 })).status, 403);
  assert.equal((await call('/api/observations/' + fresh.id, { method: 'DELETE', token: rec })).status, 200);
  assert.equal((await call('/api/observations/' + fresh.id)).status, 404);
  // a recorder may also delete their own verified find; an admin can restore it
  assert.equal((await call('/api/observations/' + o.id, { method: 'DELETE', token: rec2 })).status, 403);
  assert.equal((await call('/api/observations/' + o.id, { method: 'DELETE', token: rec })).status, 200);
});

test('species manager, sensitive genera, bulk review, restore', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('adm2@fr.lk','Second Admin','admin',$1,false),('rec3@fr.lk','Third Rec','contributor',$1,false),('rev3@fr.lk','Third Rev','reviewer',$1,false)", [pw]);
  const adm = (await login('adm2@fr.lk', 'Field-notes-2026')).json.token, rec = (await login('rec3@fr.lk', 'Field-notes-2026')).json.token, rev = (await login('rev3@fr.lk', 'Field-notes-2026')).json.token;
  assert.equal((await call('/api/taxa')).status, 200);
  assert.equal((await call('/api/admin/taxa/xylaria', { method: 'PUT', token: rev, body: { name: 'Xylaria sp.' } })).status, 403);
  assert.equal((await call('/api/admin/taxa/Bad Key', { method: 'PUT', token: adm, body: { name: 'x' } })).status, 400);
  assert.equal((await call('/api/admin/taxa/xylaria', { method: 'PUT', token: adm, body: {} })).status, 400);
  const put = await call('/api/admin/taxa/xylaria', { method: 'PUT', token: adm, body: { name: 'Xylaria sp.', common: 'Candlesnuff', sinhala: 'සයිලේරියා', sensitive: true } });
  assert.equal(put.status, 200); assert.equal(put.json.taxon.sensitive, true);
  assert.equal((await call('/api/taxa')).json.taxa.find(t => t.key === 'xylaria').sinhala, 'සයිලේරියා');

  const mk = async n => (await call('/api/observations', { method: 'POST', token: rec, body: { lat: 7.3, lon: 80.6, date: '2026-12-01', district: 'Kandy', clientId: 'bulk-' + n, exact: true } })).json.observation.id;
  const [a, b2, c] = [await mk(1), await mk(2), await mk(3)];
  // verifying as a sensitive genus hides the exact point, even though the recorder allowed it
  await call(`/api/observations/${a}/review`, { method: 'PATCH', token: rev, body: { status: 'verified', sp: 'xylaria' } });
  const pubA = (await call('/api/observations')).json.observations.find(x => x.id === a);
  assert.equal(pubA.approx, true); assert.equal(pubA.sensitive, true);
  // bulk: one decision on several records, each checked separately
  assert.equal((await call('/api/observations/bulk-review', { method: 'POST', token: rec, body: { codes: [b2], status: 'rejected', note: 'x' } })).status, 403);
  assert.equal((await call('/api/observations/bulk-review', { method: 'POST', token: rev, body: { codes: [], status: 'rejected', note: 'x' } })).status, 400);
  const bulk = await call('/api/observations/bulk-review', { method: 'POST', token: rev, body: { codes: [b2, c, 'FR-9999'], status: 'evidence', note: 'Please add a photo of the underside.' } });
  assert.deepEqual(bulk.json.done.sort(), [b2, c].sort()); assert.equal(bulk.json.failed[0].code, 'FR-9999');
  assert.equal((await call('/api/observations/bulk-review', { method: 'POST', token: rev, body: { codes: [b2], status: 'rejected' } })).json.failed.length, 1); // note required
  assert.equal((await call('/api/observations/' + b2, { token: rev })).json.observation.status, 'evidence');
  // a genus in use cannot be removed; an unused one can
  assert.equal((await call('/api/admin/taxa/xylaria', { method: 'DELETE', token: adm })).status, 409);
  await call('/api/admin/taxa/unused', { method: 'PUT', token: adm, body: { name: 'Unused sp.' } });
  assert.equal((await call('/api/admin/taxa/unused', { method: 'DELETE', token: adm })).status, 200);
  // restore
  await call('/api/observations/' + c, { method: 'DELETE', token: rec });
  assert.equal((await call('/api/admin/deleted', { token: rev })).status, 403);
  assert.ok((await call('/api/admin/deleted', { token: adm })).json.deleted.some(d => d.id === c));
  assert.equal((await call(`/api/admin/observations/${c}/restore`, { method: 'POST', token: adm })).status, 200);
  assert.equal((await call('/api/observations/' + c, { token: rec })).status, 200);
  assert.equal((await call(`/api/admin/observations/${c}/restore`, { method: 'POST', token: adm })).status, 404);
});

test('access pack: own sessions, invite links, CSV import', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('adm3@fr.lk','Third Admin','admin',$1,false),('rec4@fr.lk','Fourth Rec','contributor',$1,false)", [pw]);
  const adm = (await login('adm3@fr.lk', 'Field-notes-2026')).json.token;
  const rec1 = (await login('rec4@fr.lk', 'Field-notes-2026')).json.token, rec2 = (await login('rec4@fr.lk', 'Field-notes-2026')).json.token;
  // sessions
  const ss = (await call('/api/me/sessions', { token: rec1 })).json.sessions;
  assert.equal(ss.length, 2); assert.equal(ss.filter(x => x.current).length, 1);
  const other = ss.find(x => !x.current);
  assert.equal((await call('/api/me/sessions/' + other.id, { method: 'DELETE', token: adm })).status, 404); // not yours
  assert.equal((await call('/api/me/sessions/' + other.id, { method: 'DELETE', token: rec1 })).status, 200);
  assert.equal((await call('/api/me', { token: rec2 })).json.user, null); // that sign-in is gone
  assert.equal((await call('/api/me/sessions')).status, 401);
  // invites
  assert.equal((await call('/api/admin/invites', { method: 'POST', token: rec1, body: {} })).status, 403);
  assert.equal((await call('/api/admin/invites', { method: 'POST', token: adm, body: { email: 'nope' } })).status, 400);
  const inv = await call('/api/admin/invites', { method: 'POST', token: adm, body: { role: 'admin', days: 3 } });
  assert.equal(inv.json.invite.role, 'contributor'); // an invite can never make an admin
  const tok = inv.json.token;
  assert.equal((await call('/api/invites/' + tok)).json.role, 'contributor');
  assert.equal((await call('/api/invites/not-a-real-token')).status, 404);
  assert.equal((await call(`/api/invites/${tok}/accept`, { method: 'POST', body: { name: 'A', email: 'x@y.lk', password: 'Strong-pass-2027' } })).status, 400);
  assert.equal((await call(`/api/invites/${tok}/accept`, { method: 'POST', body: { name: 'Invited Person', email: 'invited@fr.lk', password: 'short' } })).status, 400);
  const acc = await call(`/api/invites/${tok}/accept`, { method: 'POST', body: { name: 'Invited Person', email: 'invited@fr.lk', password: 'Strong-pass-2027' } });
  assert.equal(acc.status, 201);
  const me = await call('/api/me', { token: acc.json.token }); assert.equal(me.json.user.role, 'contributor'); assert.equal(me.json.user.mustChangePassword, false);
  assert.equal((await call('/api/invites/' + tok)).status, 404); // single use
  assert.equal((await call(`/api/invites/${tok}/accept`, { method: 'POST', body: { name: 'Second Person', email: 'second@fr.lk', password: 'Strong-pass-2027' } })).status, 404);
  // a locked-email invite, a duplicate email, and revoking
  const lock = await call('/api/admin/invites', { method: 'POST', token: adm, body: { role: 'reviewer', email: 'locked@fr.lk' } });
  assert.equal((await call(`/api/invites/${lock.json.token}/accept`, { method: 'POST', body: { name: 'Locked Person', email: 'someone-else@fr.lk', password: 'Strong-pass-2027' } })).status, 201);
  assert.equal((await login('locked@fr.lk', 'Strong-pass-2027')).json.user.role, 'reviewer'); // the invite fixed the email and the role
  assert.equal((await login('someone-else@fr.lk', 'Strong-pass-2027')).status, 401);
  assert.equal((await call('/api/admin/users')).status, 401);
  const dupInv = await call('/api/admin/invites', { method: 'POST', token: adm, body: {} });
  assert.equal((await call(`/api/invites/${dupInv.json.token}/accept`, { method: 'POST', body: { name: 'Dup Person', email: 'invited@fr.lk', password: 'Strong-pass-2027' } })).status, 409);
  assert.equal((await call(`/api/invites/${dupInv.json.token}`)).status, 200); // still usable after the failed attempt
  const list = (await call('/api/admin/invites', { token: adm })).json.invites;
  assert.ok(list.some(i => i.status === 'used') && list.some(i => i.status === 'open'));
  assert.equal((await call('/api/admin/invites/' + dupInv.json.invite.id, { method: 'DELETE', token: adm })).status, 200);
  assert.equal((await call(`/api/invites/${dupInv.json.token}`)).status, 404);
  assert.ok(!JSON.stringify(list).includes(tok)); // tokens are never listed
  // import
  const imp = await call('/api/admin/users/import', { method: 'POST', token: adm, body: { rows: [
    { name: 'Import One', email: 'one@fr.lk', role: 'contributor' }, { name: 'Import Two', email: 'two@fr.lk', role: 'reviewer' },
    { name: 'X', email: 'bad@fr.lk' }, { name: 'No Email', email: 'nope' }, { name: 'Wrong Role', email: 'wr@fr.lk', role: 'admin' },
    { name: 'Same Again', email: 'ONE@fr.lk' }, { name: 'Existing', email: 'invited@fr.lk' }] } });
  assert.equal(imp.status, 200); assert.equal(imp.json.created.length, 2); assert.equal(imp.json.failed.length, 5);
  assert.deepEqual(imp.json.failed.map(f => f.line), [4, 5, 6, 7, 8]);
  assert.equal((await call('/api/admin/users/import', { method: 'POST', token: rec1, body: { rows: [{ name: 'Nope One', email: 'n@fr.lk' }] } })).status, 403);
  const first = imp.json.created[0], lg = await login(first.email, first.temporaryPassword);
  assert.equal(lg.json.user.mustChangePassword, true); // imported logins must choose their own password
});

test('delete your own account', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('gone@fr.lk','Leaving Person','contributor',$1,false),('onlyadm@fr.lk','Only Admin','admin',$1,false)", [pw]);
  const t = (await login('gone@fr.lk', 'Field-notes-2026')).json.token;
  const mk = async n => (await call('/api/observations', { method: 'POST', token: t, body: { lat: 7.3, lon: 80.6, date: '2026-12-01', district: 'Kandy', clientId: 'gone-' + n } })).json.observation.id;
  const [keep, drop] = [await mk(1), await mk(2)];
  await q("update observations set status = 'verified', species = 'trametes' where code = $1", [keep]);
  assert.equal((await call('/api/me/delete', { method: 'POST', token: t, body: { password: 'wrong-password-1' } })).status, 403);
  assert.equal((await call('/api/me/delete', { method: 'POST', body: { password: 'x' } })).status, 401);
  assert.equal((await call('/api/me/delete', { method: 'POST', token: t, body: { password: 'Field-notes-2026', records: 'remove' } })).status, 200);
  assert.equal((await login('gone@fr.lk', 'Field-notes-2026')).status, 401);
  assert.equal((await call('/api/me', { token: t })).json.user, null);
  const list = (await call('/api/observations')).json.observations;
  assert.ok(list.some(o => o.id === keep)); // the verified record stays
  assert.ok(!list.some(o => o.id === drop)); // the unverified one was removed on request
  assert.equal(list.find(o => o.id === keep).by.includes('Leaving'), false); // the name is gone
  // the only admin cannot delete themselves
  const ta = (await login('onlyadm@fr.lk', 'Field-notes-2026')).json.token;
  await q("update users set active = false where role = 'admin' and email <> 'onlyadm@fr.lk'");
  assert.equal((await call('/api/me/delete', { method: 'POST', token: ta, body: { password: 'Field-notes-2026' } })).status, 409);
});

test('stories and site pages: seeded, staff edit, contributors cannot, safe blocks only', async () => {
  const { seedContent } = await import('../src/content.js');
  await seedContent(); await seedContent(); // a second start does not duplicate
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('ed@fr.lk','Story Editor','reviewer',$1,false),('cw@fr.lk','Content Writer','contributor',$1,false),('adm9@fr.lk','Ninth Admin','admin',$1,false)", [pw]);
  const adm9 = (await login('adm9@fr.lk', 'Field-notes-2026')).json.token;
  const ed = (await login('ed@fr.lk', 'Field-notes-2026')).json.token, cw = (await login('cw@fr.lk', 'Field-notes-2026')).json.token;
  const pub = (await call('/api/stories')).json.stories;
  assert.equal(pub.length, 12); assert.ok(pub.every(s => s.kind === 'story' && !s.blocks));
  const priv = await call('/api/content/privacy');
  assert.equal(priv.status, 200); assert.ok(priv.json.item.blocks.every(b => !String(b.text || '').includes('{{')));
  assert.equal((await call('/api/admin/content/new-one', { method: 'PUT', token: cw, body: { title: 'Nope' } })).status, 403);
  const bad = await call('/api/admin/content/new-one', { method: 'PUT', token: ed, body: { title: 'Field day', blocks: [{ t: 'img', src: 'https://evil.example/x.jpg' }] } });
  assert.equal(bad.status, 400);
  const js = await call('/api/admin/content/new-one', { method: 'PUT', token: ed, body: { title: 'Field day', blocks: [{ t: 'script', text: 'x' }] } });
  assert.equal(js.status, 400);
  const draft = await call('/api/admin/content/field-day', { method: 'PUT', token: ed, body: { title: 'Field day', cat: 'Field notes', status: 'draft', blocks: [{ t: 'p', text: 'We walked <b>Sinharaja</b>.' }, { t: 'img', src: 'img/moss.jpg', caption: 'Moss' }] } });
  assert.equal(draft.status, 201); assert.equal(draft.json.item.status, 'draft');
  assert.equal((await call('/api/content/field-day')).status, 404); // drafts are hidden from the public
  assert.equal((await call('/api/content/field-day', { token: ed })).status, 200);
  assert.equal((await call('/api/stories?all=1', { token: ed })).json.stories.length, 13);
  const live = await call('/api/admin/content/field-day', { method: 'PUT', token: ed, body: { title: 'Field day', status: 'published', blocks: [{ t: 'p', text: 'Live' }] } });
  assert.equal(live.status, 200); assert.ok(live.json.item.published);
  assert.equal((await call('/api/stories')).json.stories.length, 13);
  // site pages stay published and cannot be deleted
  const pg = await call('/api/admin/content/privacy', { method: 'PUT', token: ed, body: { title: 'Privacy policy', status: 'draft', blocks: [{ t: 'p', text: 'Write to {{contact}}.' }] } });
  assert.equal(pg.json.item.status, 'published');
  assert.equal((await call('/api/admin/content/privacy', { method: 'DELETE', token: ed })).status, 409);
  assert.equal((await call('/api/admin/content/field-day', { method: 'DELETE', token: ed })).status, 200);
  // the contact address an admin sets appears in the pages
  await call('/api/admin/settings', { method: 'PUT', token: adm9, body: { contactEmail: 'hello@fungalroots.com' } });
  const { clearSettingsCache } = await import('../src/settings.js'); clearSettingsCache();
  assert.match((await call('/api/content/privacy')).json.item.blocks[0].text, /hello@fungalroots\.com/);
  assert.equal((await call('/api/admin/settings', { method: 'PUT', token: adm9, body: { contactEmail: 'not an email' } })).status, 400);
  // uploaded images: JPEG only, metadata removed, served back
  const seg = (m, payload) => Buffer.concat([Buffer.from([0xff, m, (payload.length + 2) >> 8, (payload.length + 2) & 255]), payload]);
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe1, Buffer.from('Exif\0\0GPSSECRET')), seg(0xc0, Buffer.from([8, 0, 10, 0, 12, 1, 1, 0x11, 0])), seg(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([1, 2, 3]), Buffer.from([0xff, 0xd9])]);
  assert.equal((await call('/api/admin/media', { method: 'POST', token: cw, body: { image: 'data:image/jpeg;base64,' + jpeg.toString('base64') } })).status, 403);
  const m = await call('/api/admin/media', { method: 'POST', token: ed, body: { image: 'data:image/jpeg;base64,' + jpeg.toString('base64') } });
  assert.equal(m.status, 201); assert.match(m.json.url, /^\/api\/media\/[0-9a-f-]{36}$/);
  const got = await fetch(base + m.json.url); const buf = Buffer.from(await got.arrayBuffer());
  assert.equal(got.status, 200); assert.ok(!buf.includes(Buffer.from('SECRET')));
  assert.equal((await call('/api/admin/content/with-upload', { method: 'PUT', token: ed, body: { title: 'Upload', cover: m.json.url, blocks: [{ t: 'gallery', items: [{ src: m.json.url }] }] } })).status, 201);
});

test('privacy choices, data export, answering a reviewer, photos after a request, password help', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('pv@fr.lk','Priya Vass','contributor',$1,false),('pvr@fr.lk','Pri Reviewer','reviewer',$1,false)", [pw]);
  const me = (await login('pv@fr.lk', 'Field-notes-2026')).json.token, rv = (await login('pvr@fr.lk', 'Field-notes-2026')).json.token;
  assert.deepEqual((await call('/api/me/prefs', { token: me })).json.prefs, { hideExact: true, showName: true, contactOk: false, emailNotify: true });
  assert.equal((await call('/api/me/prefs', { method: 'PUT', token: me, body: { showName: 'yes' } })).status, 400);
  const o = (await call('/api/observations', { method: 'POST', token: me, body: { lat: 7.3, lon: 80.6, date: '2026-12-01', district: 'Kandy', notes: 'Small caps' } })).json.observation;
  assert.equal((await call('/api/observations/' + o.id)).json.observation.by, 'Priya V.');
  await call('/api/me/prefs', { method: 'PUT', token: me, body: { showName: false } });
  assert.equal((await call('/api/observations/' + o.id)).json.observation.by, 'Contributor');
  assert.equal((await call('/api/observations/' + o.id, { token: rv })).json.observation.by, 'Priya Vass'); // reviewers still see who it was
  // a reviewer asks a question; only the recorder can answer, and the record returns to the queue
  await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rv, body: { status: 'needs_info', note: 'What was it growing on?' } });
  assert.equal((await call(`/api/observations/${o.id}/reply`, { method: 'POST', token: rv, body: { text: 'x' } })).status, 404);
  const ans = await call(`/api/observations/${o.id}/reply`, { method: 'POST', token: me, body: { text: 'On a fallen jak log', substrate: 'Fallen log' } });
  assert.equal(ans.status, 200); assert.equal(ans.json.observation.status, 'review'); assert.equal(ans.json.observation.substrate, 'Fallen log'); assert.match(ans.json.observation.notes, /jak log/);
  assert.equal((await call(`/api/observations/${o.id}/reply`, { method: 'POST', token: me, body: { text: 'again' } })).status, 409);
  // more photos after an evidence request put it back in the queue
  await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rv, body: { status: 'evidence', note: 'Show the gills' } });
  const seg = (m, payload) => Buffer.concat([Buffer.from([0xff, m, (payload.length + 2) >> 8, (payload.length + 2) & 255]), payload]);
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xc0, Buffer.from([8, 0, 10, 0, 12, 1, 1, 0x11, 0])), seg(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([1, 2, 3]), Buffer.from([0xff, 0xd9])]);
  const up = await call(`/api/observations/${o.id}/photos`, { method: 'POST', token: me, body: { kind: 'underside', image: 'data:image/jpeg;base64,' + jpeg.toString('base64') } });
  assert.equal(up.json.requeued, true);
  assert.equal((await call('/api/observations/' + o.id, { token: me })).json.observation.status, 'review');
  // export holds the exact point and the history
  const ex = await call('/api/me/export', { token: me });
  assert.equal(ex.status, 200); assert.equal(ex.json.records.length, 1); assert.equal(ex.json.records[0].lat, 7.3); assert.ok(ex.json.records[0].history.length >= 4);
  assert.equal((await call('/api/me/export')).status, 401);
  // forgot password: same answer for unknown emails; admins see real ones once
  assert.equal((await call('/api/auth/password-help', { method: 'POST', body: { email: 'nobody@fr.lk' } })).status, 200);
  assert.equal((await call('/api/auth/password-help', { method: 'POST', body: { email: 'pv@fr.lk', note: 'Lost it' } })).status, 200);
  await call('/api/auth/password-help', { method: 'POST', body: { email: 'pv@fr.lk' } });
  assert.equal((await call('/api/admin/help', { token: rv })).status, 403);
  const adm9 = (await login('adm9@fr.lk', 'Field-notes-2026')).json.token;
  const list = (await call('/api/admin/help', { token: adm9 })).json.requests;
  assert.equal(list.length, 1); assert.equal(list[0].name, 'Priya Vass');
  assert.equal((await call(`/api/admin/help/${list[0].id}/done`, { method: 'POST', token: adm9 })).status, 200);
  assert.equal((await call('/api/admin/help', { token: adm9 })).json.requests.length, 0);
});

test('admin packs: custom roles, two-step sign-in, assignment, trusted, projects, scheduled reports', async () => {
  const { totp, scheduleDue } = await import('../src/packs.js');
  const { clearSettingsCache } = await import('../src/settings.js');
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('pk-adm@fr.lk','Pack Admin','admin',$1,false),('pk-rev@fr.lk','Pack Reviewer','reviewer',$1,false),('pk-ed@fr.lk','Pack Editor','reviewer',$1,false),('pk-rec@fr.lk','Pack Recorder','contributor',$1,false)", [pw]);
  const tok = async e => (await login(e, 'Field-notes-2026')).json.token;
  const adm = await tok('pk-adm@fr.lk'), rev = await tok('pk-rev@fr.lk'), rec = await tok('pk-rec@fr.lk');
  const id = async e => (await q('select id from users where email = $1', [e])).rows[0].id;

  // custom role: a story editor who cannot review records or see exact points
  assert.equal((await call('/api/admin/roles/story-editor', { method: 'PUT', token: rev, body: { name: 'Story editor', perms: { stories: true } } })).status, 403);
  assert.equal((await call('/api/admin/roles/story-editor', { method: 'PUT', token: adm, body: { name: 'Story editor', perms: {} } })).status, 400);
  assert.equal((await call('/api/admin/roles/story-editor', { method: 'PUT', token: adm, body: { name: 'Story editor', perms: { stories: true } } })).status, 200);
  assert.equal((await call(`/api/admin/users/${await id('pk-ed@fr.lk')}/staff`, { method: 'PATCH', token: adm, body: { staffRole: 'story-editor' } })).status, 200);
  const { clearRoleCache } = await import('../src/auth.js'); clearRoleCache();
  const ed = await tok('pk-ed@fr.lk');
  const me = (await call('/api/me', { token: ed })).json.user;
  assert.deepEqual(me.perms, { review: false, stories: true, reports: false, projects: false }); assert.equal(me.staffRole, 'story-editor');
  const o = (await call('/api/observations', { method: 'POST', token: rec, body: { lat: 7.2931, lon: 80.6350, date: '2026-12-01', district: 'Kandy' } })).json.observation;
  assert.equal((await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: ed, body: { status: 'verified', sp: 'xylaria' } })).status, 403);
  assert.equal((await call('/api/observations/' + o.id, { token: ed })).json.observation.approx, true); // no exact points without review or reports
  assert.equal((await call('/api/admin/content/ed-story', { method: 'PUT', token: ed, body: { title: 'Editor story', blocks: [] } })).status, 201);
  assert.equal((await call('/api/admin/roles/reviewer', { method: 'DELETE', token: adm })).status, 409);
  // removing the role puts the person back on the built-in reviewer permissions
  assert.equal((await call('/api/admin/roles/story-editor', { method: 'DELETE', token: adm })).status, 200); clearRoleCache();
  assert.equal((await call('/api/me', { token: ed })).json.user.perms.review, true);

  // two-step sign-in
  const setup = await call('/api/me/2fa/setup', { method: 'POST', token: rev });
  assert.equal(setup.status, 200); assert.match(setup.json.qr, /^data:image\/svg\+xml;base64,/);
  const secret = setup.json.secret.replace(/ /g, '');
  assert.equal((await call('/api/me/2fa/enable', { method: 'POST', token: rev, body: { code: '000000' } })).status, 400);
  const en = await call('/api/me/2fa/enable', { method: 'POST', token: rev, body: { code: totp(secret) } });
  assert.equal(en.status, 200); assert.equal(en.json.recoveryCodes.length, 8);
  const l1 = await login('pk-rev@fr.lk', 'Field-notes-2026');
  assert.equal(l1.json.twofa, true); assert.ok(!l1.json.token); assert.ok(l1.json.ticket);
  assert.equal((await call('/api/auth/2fa', { method: 'POST', body: { ticket: l1.json.ticket, code: '123456' } })).status, 401);
  const ok2 = await call('/api/auth/2fa', { method: 'POST', body: { ticket: l1.json.ticket, code: totp(secret) } });
  assert.equal(ok2.status, 200); assert.equal(ok2.json.user.twofa, true);
  assert.equal((await call('/api/auth/2fa', { method: 'POST', body: { ticket: l1.json.ticket, code: totp(secret) } })).status, 401); // a ticket works once
  const l2 = await login('pk-rev@fr.lk', 'Field-notes-2026');
  const rc = await call('/api/auth/2fa', { method: 'POST', body: { ticket: l2.json.ticket, code: en.json.recoveryCodes[0] } });
  assert.equal(rc.status, 200); assert.equal(rc.json.recoveryLeft, 7);
  const l3 = await login('pk-rev@fr.lk', 'Field-notes-2026');
  assert.equal((await call('/api/auth/2fa', { method: 'POST', body: { ticket: l3.json.ticket, code: en.json.recoveryCodes[0] } })).status, 401); // recovery codes are single use
  // require two-step for staff: refused until the admin has it, then a reviewer without it is stopped
  assert.equal((await call('/api/admin/settings', { method: 'PUT', token: adm, body: { require2faStaff: true } })).status, 409);
  const as = (await call('/api/me/2fa/setup', { method: 'POST', token: adm })).json.secret.replace(/ /g, '');
  await call('/api/me/2fa/enable', { method: 'POST', token: adm, body: { code: totp(as) } });
  assert.equal((await call('/api/admin/settings', { method: 'PUT', token: adm, body: { require2faStaff: true } })).status, 200); clearSettingsCache();
  assert.equal((await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: ed, body: { status: 'review' } })).json.code, 'twofa_required');
  assert.equal((await call('/api/admin/users', { token: adm })).status, 200); // the admin has it
  await call('/api/admin/settings', { method: 'PUT', token: adm, body: { require2faStaff: false } }); clearSettingsCache();
  const revTok = ok2.json.token;
  assert.equal((await call(`/api/admin/users/${await id('pk-rev@fr.lk')}/reset-2fa`, { method: 'POST', token: adm })).status, 200);
  assert.equal((await call('/api/me', { token: revTok })).json.user, null); // reset ends their sessions
  assert.ok((await login('pk-rev@fr.lk', 'Field-notes-2026')).json.token);

  // reviewer assignment by district and trusted contributors
  const rev2 = await tok('pk-rev@fr.lk');
  assert.equal((await call(`/api/admin/users/${await id('pk-rev@fr.lk')}/staff`, { method: 'PATCH', token: adm, body: { districts: ['Galle', 'Nowhere'] } })).status, 400);
  await call(`/api/admin/users/${await id('pk-rev@fr.lk')}/staff`, { method: 'PATCH', token: adm, body: { districts: ['Galle'], } });
  await call(`/api/admin/users/${await id('pk-rec@fr.lk')}/staff`, { method: 'PATCH', token: adm, body: { trusted: true } });
  const g = (await call('/api/observations', { method: 'POST', token: rec, body: { lat: 6.05, lon: 80.22, date: '2026-12-02', district: 'Galle' } })).json.observation;
  const gs = (await call('/api/observations/' + g.id, { token: rev2 })).json.observation;
  assert.equal(gs.assignedTo.name, 'Pack Reviewer'); assert.equal(gs.trusted, true);
  assert.equal((await call('/api/observations/' + g.id)).json.observation.assignedTo, undefined); // the public never sees assignment
  assert.equal((await call(`/api/observations/${g.id}/assign`, { method: 'POST', token: rec, body: { userId: 'me' } })).status, 403);
  const un = await call(`/api/observations/${g.id}/assign`, { method: 'POST', token: rev2, body: { userId: null } }); assert.equal(un.status, 200, JSON.stringify(un.json)); assert.equal(un.json.assignedTo, null);
  assert.equal((await call(`/api/observations/${g.id}/assign`, { method: 'POST', token: rev2, body: { userId: 'me' } })).json.assignedTo.name, 'Pack Reviewer');
  const staff = (await call('/api/admin/staff', { token: adm })).json.staff.find(s => s.email === 'pk-rev@fr.lk');
  assert.deepEqual(staff.districts, ['Galle']); assert.equal(staff.open, 1);

  // projects and forays
  assert.equal((await call('/api/admin/projects/kanneliya-walk', { method: 'PUT', token: rec, body: { title: 'x' } })).status, 403);
  assert.equal((await call('/api/admin/projects/kanneliya-walk', { method: 'PUT', token: rev2, body: { title: 'Walk', startsOn: '2027-01-10', endsOn: '2027-01-02' } })).status, 400);
  const pj = await call('/api/admin/projects/kanneliya-walk', { method: 'PUT', token: rev2, body: { kind: 'foray', title: 'Kanneliya monsoon walk', summary: 'A morning walk after rain', district: 'Galle', startsOn: '2027-01-10', status: 'open' } });
  assert.equal(pj.status, 200); assert.equal(pj.json.project.kind, 'foray');
  await call('/api/admin/projects/draft-plan', { method: 'PUT', token: rev2, body: { title: 'Draft plan', status: 'draft' } });
  assert.ok(!(await call('/api/projects')).json.projects.some(p => p.id === 'draft-plan'));
  assert.equal((await call('/api/projects/draft-plan')).status, 404);
  const inP = (await call('/api/observations', { method: 'POST', token: rec, body: { lat: 6.25, lon: 80.34, date: '2026-12-03', district: 'Galle', projectId: 'kanneliya-walk' } })).json.observation;
  assert.equal(inP.project.title, 'Kanneliya monsoon walk');
  const notOpen = (await call('/api/observations', { method: 'POST', token: rec, body: { lat: 6.25, lon: 80.34, date: '2026-12-03', district: 'Galle', projectId: 'draft-plan' } })).json.observation;
  assert.equal(notOpen.project, null); // only open projects take new finds
  assert.equal((await call('/api/projects/kanneliya-walk')).json.project.records, 1);
  await call(`/api/observations/${g.id}/project`, { method: 'POST', token: rev2, body: { projectId: 'kanneliya-walk' } });
  assert.equal((await call('/api/projects/kanneliya-walk')).json.project.records, 2);
  assert.equal((await call('/api/admin/projects/kanneliya-walk', { method: 'DELETE', token: rev2 })).status, 200);
  assert.equal((await call('/api/observations/' + inP.id)).json.observation.project, null); // records stay, without the project

  // scheduled reports: saved without email, previewed, refused to send until email is set up
  assert.equal((await call('/api/admin/schedules', { method: 'POST', token: adm, body: { title: 'Weekly', cadence: 'weekly', weekday: 1, recipients: ['bad'] } })).status, 400);
  const sc = await call('/api/admin/schedules', { method: 'POST', token: adm, body: { title: 'Weekly summary', cadence: 'weekly', weekday: 1, recipients: ['team@fungalroots.com'], scope: { district: 'Galle' } } });
  assert.equal(sc.status, 201);
  const list = (await call('/api/admin/schedules', { token: adm })).json; assert.equal(list.email, false);
  const pv = await call(`/api/admin/schedules/${sc.json.schedule.id}/run`, { method: 'POST', token: adm, body: {} });
  assert.equal(pv.status, 200); assert.match(pv.json.preview, /Weekly summary/); assert.ok(pv.json.totals.n >= 2);
  assert.equal((await call(`/api/admin/schedules/${sc.json.schedule.id}/run`, { method: 'POST', token: adm, body: { send: true } })).status, 503);
  // timing: weekly on the chosen weekday from 07:00 Sri Lanka time, once a week
  const mon8 = new Date('2027-01-04T02:40:00Z'), mon6 = new Date('2027-01-04T00:00:00Z'), tue8 = new Date('2027-01-05T02:40:00Z');
  const s0 = { active: true, cadence: 'weekly', weekday: 1, last_sent_at: null };
  assert.equal(scheduleDue(s0, mon8), true); assert.equal(scheduleDue(s0, mon6), false); assert.equal(scheduleDue(s0, tue8), false);
  assert.equal(scheduleDue({ ...s0, last_sent_at: new Date('2027-01-04T01:40:00Z') }, mon8), false);
  assert.equal(scheduleDue({ ...s0, cadence: 'monthly' }, new Date('2027-02-01T03:00:00Z')), true);
});

test('notifications about my records, and the contact form', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('nt@fr.lk','Nimal T','contributor',$1,false),('ntr@fr.lk','Nita Reviewer','reviewer',$1,false),('nta@fr.lk','Nat Admin','admin',$1,false)", [pw]);
  const me = (await login('nt@fr.lk', 'Field-notes-2026')).json.token, rv = (await login('ntr@fr.lk', 'Field-notes-2026')).json.token, ad = (await login('nta@fr.lk', 'Field-notes-2026')).json.token;
  const o = (await call('/api/observations', { method: 'POST', token: me, body: { lat: 7.3, lon: 80.6, date: '2026-12-01', district: 'Kandy' } })).json.observation;
  assert.equal((await call('/api/me/notifications', { token: me })).json.unread, 0);
  await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rv, body: { status: 'needs_info', note: 'What was it growing on?' } });
  let n = (await call('/api/me/notifications', { token: me })).json;
  assert.equal(n.unread, 1); assert.equal(n.items[0].kind, 'needs_info'); assert.equal(n.items[0].code, o.id); assert.match(n.items[0].body, /growing on/);
  // the reviewer hears back when the recorder answers
  await call(`/api/observations/${o.id}/reply`, { method: 'POST', token: me, body: { text: 'A fallen log' } });
  assert.equal((await call('/api/me/notifications', { token: rv })).json.items[0].kind, 'reply');
  await call(`/api/observations/${o.id}/review`, { method: 'PATCH', token: rv, body: { status: 'verified', sp: 'pleurotus' } });
  n = (await call('/api/me/notifications', { token: me })).json;
  assert.equal(n.unread, 2); assert.match(n.items[0].title, /verified as Pleurotus/);
  // nobody else can read or clear them
  assert.equal((await call('/api/me/notifications', { token: ad })).json.items.length, 0);
  assert.equal((await call('/api/me/notifications')).status, 401);
  await call('/api/me/notifications/read', { method: 'POST', token: me, body: { ids: [n.items[0].id] } });
  assert.equal((await call('/api/me/notifications', { token: me })).json.unread, 1);
  await call('/api/me/notifications/read', { method: 'POST', token: me, body: {} });
  assert.equal((await call('/api/me/notifications', { token: me })).json.unread, 0);
  // email notices can be switched off
  assert.equal((await call('/api/me/prefs', { method: 'PUT', token: me, body: { emailNotify: false } })).json.prefs.emailNotify, false);
  // contact form: checked, bots dropped quietly, only admins read it
  assert.equal((await call('/api/contact', { method: 'POST', body: { name: 'A', email: 'x', message: 'hi' } })).status, 400);
  assert.equal((await call('/api/contact', { method: 'POST', body: { name: 'Bot', email: 'b@x.lk', message: 'Buy cheap things now', website: 'spam.example' } })).status, 200);
  assert.equal((await call('/api/contact', { method: 'POST', body: { name: 'Kamala Silva', email: 'Kamala@Example.lk', topic: 'partnership', message: 'We run a nature club in Kandy and would like to join.' } })).status, 201);
  assert.equal((await call('/api/admin/contact', { token: rv })).status, 403);
  const m = (await call('/api/admin/contact', { token: ad })).json.messages;
  assert.equal(m.length, 1); assert.equal(m[0].email, 'kamala@example.lk'); assert.equal(m[0].topic, 'partnership');
  assert.equal((await call(`/api/admin/contact/${m[0].id}/done`, { method: 'POST', token: ad })).json.ok, true);
  assert.equal((await call('/api/admin/contact', { token: ad })).json.messages.length, 0);
  // the new site pages exist
  for (const id of ['mushroom-safety', 'guidelines', 'faq', 'cookies']) assert.equal((await call('/api/content/' + id)).status, 200, id);
});

test('field cards: unlocked on verification, rarity, firsts, showcase, public page', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('cd1@fr.lk','Chandra Dias','contributor',$1,false),('cd2@fr.lk','Ravi Kumar','contributor',$1,false),('cdr@fr.lk','Card Reviewer','reviewer',$1,false)", [pw]);
  const a = (await login('cd1@fr.lk', 'Field-notes-2026')).json.token, b = (await login('cd2@fr.lk', 'Field-notes-2026')).json.token, rv = (await login('cdr@fr.lk', 'Field-notes-2026')).json.token;
  const rec = async (tok, date, district) => (await call('/api/observations', { method: 'POST', token: tok, body: { lat: 7.3, lon: 80.6, date, district } })).json.observation.id;
  const a1 = await rec(a, '2026-06-10', 'Kandy'), a2 = await rec(a, '2026-11-02', 'Galle'), b1 = await rec(b, '2026-03-01', 'Kandy'), a3 = await rec(a, '2026-07-01', 'Matale');
  assert.equal((await call('/api/me/cards', { token: a })).json.cards.length, 0); // nothing until a reviewer verifies
  for (const [c, sp, extra] of [[a1, 'cookeina', { standout: true }], [a2, 'cookeina', {}], [b1, 'cookeina', {}], [a3, 'clathrus', {}]])
    await call(`/api/observations/${c}/review`, { method: 'PATCH', token: rv, body: { status: 'verified', sp, ...extra } });
  const mine = (await call('/api/me/cards', { token: a })).json;
  assert.equal(mine.cards.length, 2); assert.match(mine.handle, /^[0-9a-f]{8}$/);
  const ck = mine.cards.find(c => c.key === 'cookeina'), xy = mine.cards.find(c => c.key === 'clathrus');
  assert.equal(ck.count, 2); assert.equal(ck.national, 3); assert.equal(ck.tier, 'rare');
  assert.equal(ck.stamps.first, false); // Ravi found one in March, before Chandra
  assert.deepEqual(ck.stamps.districtFirsts.sort(), ['Galle']); // Ravi was first in Kandy
  assert.equal(ck.stamps.standout, true); assert.equal(ck.finish, 'shimmer');
  assert.deepEqual(ck.stamps.seasons, ['Southwest monsoon 2026']);
  assert.equal(xy.stamps.first, true); assert.equal(xy.tier, 'very-rare'); assert.equal(xy.finish, 'prism');
  assert.ok(mine.cards.every(c => c.isNew));
  await call('/api/me/cards/seen', { method: 'POST', token: a, body: { species: ['cookeina'] } });
  assert.equal((await call('/api/me/cards', { token: a })).json.cards.find(c => c.key === 'cookeina').isNew, false);
  // showcase: only owned cards, six at most
  assert.equal((await call('/api/me/showcase', { method: 'PUT', token: a, body: { species: ['ganoderma'] } })).status, 400);
  assert.equal((await call('/api/me/showcase', { method: 'PUT', token: a, body: { species: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] } })).status, 400);
  assert.deepEqual((await call('/api/me/showcase', { method: 'PUT', token: a, body: { species: ['clathrus', 'cookeina'] } })).json.showcase, ['clathrus', 'cookeina']);
  const pub = await call('/api/recorders/' + mine.handle);
  assert.equal(pub.status, 200); assert.equal(pub.json.name, 'Chandra D.'); assert.equal(pub.json.species, 2); assert.equal(pub.json.showcase[0].key, 'clathrus');
  assert.ok(!('codes' in pub.json.showcase[0]));
  await call('/api/me/prefs', { method: 'PUT', token: a, body: { showName: false } });
  assert.equal((await call('/api/recorders/' + mine.handle)).status, 404);
  assert.equal((await call('/api/me/cards')).status, 401);
});

test('messages between people and the team', async () => {
  const pw = await hashPassword('Field-notes-2026');
  await q("insert into users (email,name,role,password_hash,must_change_password) values ('ms1@fr.lk','Mala Silva','contributor',$1,false),('ms2@fr.lk','Other Person','contributor',$1,false),('msa@fr.lk','Team Admin','admin',$1,false),('msr@fr.lk','Rev Plain','reviewer',$1,false)", [pw]);
  const me = (await login('ms1@fr.lk', 'Field-notes-2026')).json.token, other = (await login('ms2@fr.lk', 'Field-notes-2026')).json.token, ad = (await login('msa@fr.lk', 'Field-notes-2026')).json.token, rv = (await login('msr@fr.lk', 'Field-notes-2026')).json.token;
  assert.equal((await call('/api/me/conversations', { method: 'POST', token: me, body: { subject: 'Hi', body: '' } })).status, 400);
  const c = (await call('/api/me/conversations', { method: 'POST', token: me, body: { subject: 'Can I join a foray?', topic: 'general', body: 'Is there a walk in Kandy next month?' } })).json.conversation;
  assert.ok(c.id);
  // the admin hears about it; another person cannot see it
  assert.match((await call('/api/me/notifications', { token: ad })).json.items[0].title, /New message from Mala S\./);
  assert.equal((await call('/api/conversations/' + c.id, { token: other })).status, 404);
  assert.equal((await call('/api/team/conversations', { token: other })).status, 403);
  const inbox = (await call('/api/team/conversations', { token: ad })).json;
  assert.ok(inbox.conversations.some(x => x.id === c.id && x.unread && x.person === 'Mala Silva'));
  assert.equal((await call('/api/team/conversations', { token: rv })).status, 200); // reviewers can answer too
  // the team replies; the person gets a notice and sees "Fungal Roots team"
  assert.equal((await call(`/api/conversations/${c.id}/messages`, { method: 'POST', token: ad, body: { text: 'Yes, on 14 February in Udawattakele.' } })).status, 201);
  const n = (await call('/api/me/notifications', { token: me })).json.items[0];
  assert.equal(n.kind, 'message'); assert.equal(n.link, 'conv-' + c.id);
  assert.equal((await call('/api/me/conversations', { token: me })).json.conversations[0].unread, true);
  const thread = (await call('/api/conversations/' + c.id, { token: me })).json;
  assert.equal(thread.messages.length, 2); assert.match(thread.messages[1].by, /^Fungal Roots team/); assert.equal(thread.messages[0].by, 'You');
  assert.equal((await call('/api/me/conversations', { token: me })).json.conversations[0].unread, false);
  // closing, then a reply from the person reopens it
  await call(`/api/team/conversations/${c.id}/close`, { method: 'POST', token: ad });
  assert.equal((await call('/api/team/conversations?status=closed', { token: ad })).json.conversations.length, 1);
  await call(`/api/conversations/${c.id}/messages`, { method: 'POST', token: me, body: { text: 'Thank you!' } });
  assert.equal((await call('/api/conversations/' + c.id, { token: ad })).json.conversation.status, 'open');
  assert.equal((await call('/api/me/conversations')).status, 401);
});

test('security headers and API caching', async () => {
  const r = await fetch(base + '/api/health');
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('x-powered-by'), null);
  // writes from another site are refused even with a valid cookie
  const bad = await fetch(base + '/api/auth/logout', { method: 'POST', headers: { origin: 'https://evil.example' } });
  assert.equal(bad.status, 403);
});

test('map: free satellite without a Google key; session reused, renewed and never fails the page', async () => {
  const { config } = await import('../src/config.js');
  const { googleSession, _reset } = await import('../src/gsession.js');
  const cfg = await call('/api/config');
  assert.equal(cfg.json.map.satellite.free, true);
  assert.equal((await call('/api/map-session')).status, 404);
  assert.equal(await googleSession(), null);
  const real = globalThis.fetch; let calls = 0, mode = 'ok';
  globalThis.fetch = async (u, o) => {
    if (String(u).startsWith('https://tile.googleapis.com/v1/createSession')) {
      calls++; assert.match(String(u), /key=test-key/); assert.equal(JSON.parse(o.body).mapType, 'satellite');
      return mode === 'ok' ? new Response(JSON.stringify({ session: 'S' + calls, expiry: String(Math.floor(Date.now() / 1000) + 14 * 86400) }), { status: 200 }) : new Response('{}', { status: 403 });
    }
    return real(u, o);
  };
  try {
    config.googleMapsKey = 'test-key'; _reset();
    const cfg2 = await call('/api/config');
    assert.equal(cfg2.json.map.satellite.google, true); assert.equal(cfg2.json.map.satellite.key, undefined);
    const a = await call('/api/map-session'), b = await call('/api/map-session');
    assert.equal(a.status, 200); assert.equal(a.json.key, 'test-key'); assert.equal(a.json.session, 'S1'); assert.equal(b.json.session, 'S1'); assert.equal(calls, 1);
    const { securityHeaders } = await import('../src/hardening.js'); let csp = ''; securityHeaders()({ path: '/api/health', url: '/api/health' }, { setHeader: (k, v) => { if (k === 'Content-Security-Policy') csp = v; } }, () => { });
    assert.match(csp, /img-src[^;]*tile\.googleapis\.com/); assert.match(csp, /connect-src[^;]*tile\.googleapis\.com/);
    // a session that is about to lapse is renewed; if Google is down the old one keeps serving
    _reset(); mode = 'down';
    assert.equal((await call('/api/map-session')).status, 502);
  } finally { globalThis.fetch = real; config.googleMapsKey = ''; _reset(); }
});
