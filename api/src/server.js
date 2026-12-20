import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
import { buildApp } from './app.js';
import { migrate } from './migrate.js';
import { config } from './config.js';
import { q } from './db.js';
import { hashPassword } from './security.js';
import { seedContent } from './content.js';
import { mountPages } from './pages.js';
import { runSchedules } from './packs.js';
import { sendNoticeEmails } from './notify.js';

async function bootstrapAdmin() {
  const { rows } = await q('select count(*)::int n from users');
  if (rows[0].n > 0 || !config.adminEmail || !config.adminPassword) return;
  await q("insert into users (email, name, role, password_hash, must_change_password) values ($1,$2,'admin',$3,true)",
    [config.adminEmail, config.adminName, await hashPassword(config.adminPassword)]);
  console.log('created first admin', config.adminEmail);
}

await migrate();
await bootstrapAdmin();
await seedContent();

const app = buildApp();
mountPages(app);
// One origin for web and API keeps cookies simple. The app shell uses bearer tokens.
const web = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'web');
if (existsSync(web)) {
  app.use(express.static(web, { extensions: ['html'], index: 'index.html' }));
  app.use((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(404).type('text').send('Not found');
    if (req.accepts('html')) return res.status(404).sendFile(join(web, '404.html'));
    res.status(404).type('text').send('Not found');
  });
}

// Scheduled email reports: checked every 30 minutes; each schedule sends at most once per period.
setInterval(() => runSchedules().catch(e => console.error('schedules', e.message)), 30 * 60e3).unref();
setInterval(() => sendNoticeEmails().catch(e => console.error('notice emails', e.message)), 5 * 60e3).unref();

app.listen(config.port, () => console.log(`api on :${config.port}`));
