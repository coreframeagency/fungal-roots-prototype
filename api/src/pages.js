// Plain server-rendered copies of the site pages. App stores and search engines read these without running the app.
import { q } from './db.js';
import { getSettings } from './settings.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ABOUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'web', 'data', 'about.json');
// The About page text lives in web/data/about.json, shared with the designed About screen.
function aboutBlocks() {
  const A = JSON.parse(readFileSync(ABOUT, 'utf8'));
  const b = [{ t: 'p', text: A.tagline.join(' ') }, { t: 'h', text: A.about.heading }, { t: 'p', text: A.about.lead }, ...A.about.body.map(text => ({ t: 'p', text })),
    { t: 'h', text: A.story.heading }, ...A.story.body.map(text => ({ t: 'p', text })), { t: 'quote', text: A.story.quote },
    { t: 'h', text: A.mission.heading }, { t: 'p', text: A.mission.statement }, { t: 'p', text: A.mission.items.map(x => '• ' + x).join('\n') },
    { t: 'h', text: A.vision.heading }, { t: 'p', text: A.vision.statement }, { t: 'p', text: A.vision.body },
    { t: 'h', text: A.values.heading }, ...A.values.items.map(v => ({ t: 'p', text: `${v.n}. ${v.t}: ${v.d}` })),
    { t: 'h', text: A.purpose.heading }, ...A.purpose.body.map(text => ({ t: 'p', text })), { t: 'callout', text: `${A.purpose.kingdoms} ${A.purpose.words.join('. ')}. ${A.purpose.close}` }];
  return { title: A.title, dek: A.tagline.join(' '), blocks: b };
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const para = t => esc(t).replace(/\n/g, '<br>');
const block = b => ({
  h: () => `<h2>${esc(b.text)}</h2>`, p: () => `<p>${para(b.text)}</p>`, quote: () => `<blockquote>${esc(b.text)}</blockquote>`,
  callout: () => `<p class="note">${para(b.text)}</p>`, hr: () => '<hr>',
  img: () => b.src ? `<figure><img src="${esc(b.src.startsWith('/api/') ? b.src : '/' + b.src)}" alt="${esc(b.caption)}">${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>` : '',
  imgtext: () => `<p>${para(b.text)}</p>`, gallery: () => ''
}[b.t] || (() => ''))();

export function mountPages(app) {
  const paths = { '/privacy': 'privacy', '/terms': 'terms', '/delete-account': 'delete-account', '/about-fungal-roots': 'about', '/cookies': 'cookies', '/faq': 'faq', '/recording-guidelines': 'guidelines', '/mushroom-safety': 'mushroom-safety' };
  app.get('/contact', (_req, res) => res.redirect(302, '/#contact'));
  app.get(['/join-us', '/join'], (req, res) => res.redirect(302, '/' + (req.query.lang ? '?lang=' + encodeURIComponent(String(req.query.lang).slice(0, 2)) : '') + '#joinus'));
  app.get(Object.keys(paths), async (req, res, next) => {
    try {
      const id = paths[req.path];
      let r = id === 'about' ? { ...aboutBlocks(), updated_at: new Date() } : (await q("select * from content where id = $1 and status = 'published'", [id])).rows[0];
      if (!r) return next();
      const st = await getSettings();
      const contact = st.contactEmail || 'the Fungal Roots team';
      const upd = new Date(r.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      const fill = t => typeof t === 'string' ? t.replaceAll('{{contact}}', contact).replaceAll('{{updated}}', upd) : t;
      const blocks = r.blocks.map(b => ({ ...b, text: fill(b.text) }));
      const app = id === 'about' ? '/#about' : '/#page-' + id;
      res.set('cache-control', 'public, max-age=300').type('html').send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(r.title)} · Fungal Roots Sri Lanka</title><meta name="description" content="${esc(r.dek)}"><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/css/fonts.css">
<style>body{margin:0;background:#f6f1e6;color:#132019;font:17px/1.65 "Glacial Indifference",system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:48px 24px 96px}
header{display:flex;align-items:center;gap:12px;margin-bottom:48px}header img{height:48px}header a{color:inherit;text-decoration:none;font-family:Nourd,sans-serif;font-weight:700;letter-spacing:.02em}
h1{font-family:Nourd,sans-serif;font-weight:500;font-size:clamp(36px,7vw,56px);line-height:1.05;margin:0 0 16px}h2{font-family:Nourd,sans-serif;font-weight:500;font-size:24px;margin:40px 0 8px}
.dek{font-size:20px;color:#4b5a50;margin:0 0 32px}.note{background:#fbf3df;border:1px solid #e6d3a4;border-radius:12px;padding:16px}a{color:#2f5a3d}footer{margin-top:64px;font-size:14px;color:#4b5a50}
img{max-width:100%;height:auto}</style></head><body><main><header><img src="/img/mark-green.png" alt=""><a href="/">FUNGAL ROOTS</a></header>
<h1>${esc(r.title)}</h1>${r.dek ? `<p class="dek">${esc(r.dek)}</p>` : ''}${blocks.map(block).join('\n')}
<footer><a href="/">Fungal Roots Sri Lanka</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/delete-account">Delete your account</a> · <a href="${app}">Open in the app</a></footer></main></body></html>`);
    } catch (e) { next(e); }
  });
}
