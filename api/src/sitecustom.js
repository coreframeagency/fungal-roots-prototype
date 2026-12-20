/* Site text and page photos an admin changes from the site itself, without a deploy.
   Text is keyed by the English words shown on the page; each language can have its own wording. */
import { Router } from 'express';
import { requireRole, audit } from './auth.js';
import { getSettings, saveSettings } from './settings.js';

export const customApi = Router();
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
export const SLOTS = { 'home-hero': 'Home, top photo', 'about-hero': 'About, top banner', 'about-photo': 'About, photo beside the text', 'about-vision': 'About, vision background',
  'access': 'Sign-in and access pages', 'project-cover': 'Projects, default cover', 'story-cover': 'Stories, default cover' };
const LANGS = ['en', 'si', 'ta'];
const plain = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

customApi.get('/site-custom', wrap(async (_req, res) => {
  const st = await getSettings();
  res.set('cache-control', 'no-cache');
  res.json({ text: st.siteText || {}, images: st.siteImages || {}, slots: SLOTS });
}));

customApi.put('/admin/site-text', requireRole('admin'), wrap(async (req, res) => {
  const b = req.body || {}, lang = String(b.lang || ''), key = plain(b.key, 1000);
  if (!LANGS.includes(lang) || key.length < 1) return res.status(400).json({ error: 'Choose the text to change.' });
  const st = await getSettings(), text = JSON.parse(JSON.stringify(st.siteText || {}));
  text[lang] = text[lang] || {};
  const v = plain(b.value, 2000);
  if (!v || v === key && lang === 'en') delete text[lang][key]; else {
    if (!(key in text[lang]) && Object.keys(text[lang]).length >= 3000) return res.status(400).json({ error: 'Too many text changes. Reset some first.' });
    text[lang][key] = v;
  }
  await saveSettings({ siteText: text }, req.user.id);
  await audit(req.user.id, 'site.text', null, { lang, key: key.slice(0, 80) });
  res.json({ text });
}));

customApi.put('/admin/site-image', requireRole('admin'), wrap(async (req, res) => {
  const b = req.body || {}, slot = String(b.slot || '');
  if (!SLOTS[slot]) return res.status(400).json({ error: 'Unknown photo spot.' });
  const url = b.url == null ? null : String(b.url);
  if (url && !/^\/api\/media\/[0-9a-f-]{36}$/.test(url) && !/^img\/[a-z0-9-]+\.(jpg|jpeg|webp|png)$/.test(url)) return res.status(400).json({ error: 'Upload the photo first.' });
  const st = await getSettings(), images = { ...(st.siteImages || {}) };
  if (url) images[slot] = url; else delete images[slot];
  await saveSettings({ siteImages: images }, req.user.id);
  await audit(req.user.id, 'site.image', null, { slot });
  res.json({ images });
}));
