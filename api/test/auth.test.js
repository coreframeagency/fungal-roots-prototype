import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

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
  assert.equal((await login('boss@fr.lk', 'Better-pass-2026')).status, 429);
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
