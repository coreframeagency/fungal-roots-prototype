// Copies the web platform into www/ for the app shell and points it at the live API.
// API_BASE defaults to the production site; set API_BASE=https://staging.example.com for a test build.
import { cpSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, '..', '..', 'web');
const www = join(here, '..', 'www');
const api = (process.env.API_BASE || 'https://fungalroots.com').replace(/\/$/, '');
if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(api)) { console.error('API_BASE must be an https origin, got', api); process.exit(1); }

rmSync(www, { recursive: true, force: true });
// Everything except the service worker (the app has its own files offline) and server-only files.
// Unused large files (old hero drafts, the 3D model) stay out of the app download.
cpSync(web, www, { recursive: true, filter: src => !/[\\/](sw\.js|robots\.txt|sitemap\.xml|404\.html|hero-v2\.png|hero\.jpg|models)$/.test(src) });

const idx = join(www, 'index.html');
let html = readFileSync(idx, 'utf8');
html = html.replace('<head>', `<head>\n<script>window.FR_API_BASE = ${JSON.stringify(api)}; window.FR_NATIVE = true;</script>`);
writeFileSync(idx, html);
if (!existsSync(join(www, 'js', 'native.js'))) { console.error('web/js/native.js is missing'); process.exit(1); }
console.log('www built for', api);
