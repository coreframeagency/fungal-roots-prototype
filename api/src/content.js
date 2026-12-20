// Stories and site pages, edited by reviewers and admins in the blog editor; images uploaded there.
import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { q } from './db.js';
import { audit, requirePerm } from './auth.js';
import { getSettings } from './settings.js';
import { cleanJpeg } from './photos.js';

const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
export const contentApi = Router();

const TYPES = ['h', 'p', 'img', 'gallery', 'imgtext', 'quote', 'callout', 'hr'];
const PAGES = ['about', 'privacy', 'terms', 'delete-account'];
const MEDIA_MAX = 900 * 1024;
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n) : '');
const isStaff = u => !!(u && u.perms && u.perms.stories);
// Images may come from the site library or from our own uploads, nothing else.
const okSrc = s => typeof s === 'string' && (/^img\/[a-z0-9-]+\.(jpg|png|webp)$/.test(s) || /^\/api\/media\/[0-9a-f-]{36}$/.test(s));

export function cleanBlocks(list) {
  if (!Array.isArray(list)) throw new Error('Blocks must be a list.');
  if (list.length > 200) throw new Error('A story holds up to 200 blocks.');
  return list.map(b => {
    if (!b || !TYPES.includes(b.t)) throw new Error('Unknown block type.');
    const o = { t: b.t };
    if (['h', 'p', 'quote', 'callout', 'imgtext'].includes(b.t)) o.text = clean(b.text, b.t === 'h' ? 200 : 6000);
    if (['img', 'imgtext'].includes(b.t)) { if (b.src && !okSrc(b.src)) throw new Error('An image is not from the library or an upload.'); o.src = b.src || ''; }
    if (b.t === 'img') { o.caption = clean(b.caption, 300); o.size = ['wide', 'full', 'inline'].includes(b.size) ? b.size : 'wide'; }
    if (b.t === 'imgtext') o.side = b.side === 'right' ? 'right' : 'left';
    if (b.t === 'gallery') {
      const items = Array.isArray(b.items) ? b.items.slice(0, 12) : [];
      if (items.some(it => !it || !okSrc(it.src))) throw new Error('A gallery image is not from the library or an upload.');
      o.items = items.map(it => ({ src: it.src, caption: clean(it.caption, 300) }));
    }
    return o;
  });
}

const shape = (r, full) => ({
  id: r.id, kind: r.kind, title: r.title, dek: r.dek, cat: r.cat, cover: r.cover, mins: r.mins, status: r.status,
  updated: r.updated_at, published: r.published_at, author: r.author_name || null,
  ...(full ? { blocks: r.blocks } : { words: r.words })
});
const SEL = `select c.*, u.name author_name, (select coalesce(sum(array_length(regexp_split_to_array(coalesce(b->>'text',''), '\\s+'), 1)), 0)::int from jsonb_array_elements(c.blocks) b) words
  from content c left join users u on u.id = c.author_id`;

// Pages may name {{contact}} and {{updated}}; the server fills them so the copy stays editable.
async function fill(item) {
  if (item.kind !== 'page' || !item.blocks) return item;
  const st = await getSettings();
  const contact = st.contactEmail || 'the Fungal Roots team';
  const upd = new Date(item.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const sub = t => typeof t === 'string' ? t.replaceAll('{{contact}}', contact).replaceAll('{{updated}}', upd) : t;
  return { ...item, blocks: item.blocks.map(b => ({ ...b, ...(b.text ? { text: sub(b.text) } : {}) })) };
}

contentApi.get('/stories', wrap(async (req, res) => {
  const all = isStaff(req.user) && req.query.all === '1';
  const { rows } = await q(`${SEL} where c.kind = 'story' ${all ? '' : "and c.status = 'published'"} order by coalesce(c.published_at, c.updated_at) desc limit 500`);
  res.set('cache-control', all ? 'no-store' : 'public, max-age=60');
  res.json({ stories: rows.map(r => shape(r, req.query.full === '1')) });
}));

contentApi.get('/content/:id', wrap(async (req, res) => {
  const { rows } = await q(`${SEL} where c.id = $1`, [req.params.id]);
  const r = rows[0];
  if (!r || (r.status !== 'published' && !isStaff(req.user))) return res.status(404).json({ error: 'Not found.' });
  // Editors get the raw text so {{contact}} survives an edit.
  const raw = req.query.raw === '1' && isStaff(req.user);
  res.json({ item: raw ? shape(r, true) : await fill(shape(r, true)) });
}));

contentApi.get('/admin/pages', requirePerm('stories'), wrap(async (_req, res) => {
  const { rows } = await q(`${SEL} where c.kind = 'page' order by c.id`);
  res.json({ pages: rows.map(r => shape(r, false)) });
}));

contentApi.put('/admin/content/:id', requirePerm('stories'), wrap(async (req, res) => {
  const id = String(req.params.id);
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(id)) return res.status(400).json({ error: 'Use lowercase letters, numbers and dashes for the address.' });
  const b = req.body || {};
  const kind = PAGES.includes(id) ? 'page' : 'story';
  const title = clean(b.title, 160);
  if (title.length < 2) return res.status(400).json({ error: 'Add a title.' });
  let blocks; try { blocks = cleanBlocks(b.blocks || []); } catch (e) { return res.status(400).json({ error: e.message }); }
  if (b.cover && !okSrc(b.cover)) return res.status(400).json({ error: 'The cover image is not from the library or an upload.' });
  // Site pages cannot be unpublished: privacy, terms and the deletion page must stay reachable.
  const status = kind === 'page' ? 'published' : (b.status === 'published' ? 'published' : 'draft');
  const mins = Number.isInteger(+b.mins) && +b.mins > 0 && +b.mins < 120 ? +b.mins : null;
  const { rows } = await q(
    `insert into content (id, kind, title, dek, cat, cover, mins, blocks, status, author_id, published_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, case when $9 = 'published' then now() end)
     on conflict (id) do update set title = excluded.title, dek = excluded.dek, cat = excluded.cat, cover = excluded.cover, mins = excluded.mins,
       blocks = excluded.blocks, status = excluded.status, updated_at = now(),
       published_at = case when excluded.status = 'published' then coalesce(content.published_at, now()) else null end
     returning (xmax = 0) as created`,
    [id, kind, title, clean(b.dek, 300), clean(b.cat, 40), b.cover || '', mins, JSON.stringify(blocks), status, req.user.id]);
  await audit(req.user.id, rows[0].created ? 'content.create' : 'content.update', null, { id, status });
  const r = (await q(`${SEL} where c.id = $1`, [id])).rows[0];
  res.status(rows[0].created ? 201 : 200).json({ item: shape(r, true) });
}));

contentApi.delete('/admin/content/:id', requirePerm('stories'), wrap(async (req, res) => {
  if (PAGES.includes(req.params.id)) return res.status(409).json({ error: 'Site pages can be edited but not deleted.' });
  const { rowCount } = await q("delete from content where id = $1 and kind = 'story'", [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Not found.' });
  await audit(req.user.id, 'content.delete', null, { id: req.params.id });
  res.json({ ok: true });
}));

contentApi.post('/admin/media', requirePerm('stories'), wrap(async (req, res) => {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body?.image || ''));
  if (!m) return res.status(400).json({ error: 'Send the image as a JPEG.' });
  let img; try { img = cleanJpeg(Buffer.from(m[1], 'base64')); } catch (e) { return res.status(400).json({ error: e.message }); }
  if (img.data.length > MEDIA_MAX) return res.status(413).json({ error: 'That image is too large.' });
  const { rows } = await q('insert into media (data, content_type, bytes, width, height, created_by) values ($1,$2,$3,$4,$5,$6) returning id',
    [img.data, 'image/jpeg', img.data.length, img.width, img.height, req.user.id]);
  res.status(201).json({ url: '/api/media/' + rows[0].id });
}));

contentApi.get('/media/:id', wrap(async (req, res) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.status(404).end();
  const { rows } = await q('select data, content_type from media where id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).end();
  res.set('cache-control', 'public, max-age=31536000, immutable').type(rows[0].content_type).send(rows[0].data);
}));

// First start: starter stories and default site pages, so the site is never empty. Staff edit or delete them afterwards.
export async function seedContent() {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'seed');
  const { rows } = await q('select count(*)::int n from content');
  // Site pages are added whenever one is missing, so new pages reach an existing database; edits are never overwritten.
  // Starter stories only go into an empty database.
  const items = [...JSON.parse(readFileSync(join(dir, 'pages.json'), 'utf8')), ...(rows[0].n ? [] : JSON.parse(readFileSync(join(dir, 'stories.json'), 'utf8')))];
  let added = 0;
  for (const it of items) {
    const r = await q(`insert into content (id, kind, title, dek, cat, cover, mins, blocks, status, published_at) values ($1,$2,$3,$4,$5,$6,$7,$8,'published', now()) on conflict do nothing`,
      [it.id, it.kind, it.title, it.dek || '', it.cat || '', it.cover || '', it.mins || null, JSON.stringify(cleanBlocks(it.blocks))]);
    added += r.rowCount;
  }
  if (added) console.log('seeded', added, 'pages and stories');
  try { await seedMore(dir); } catch (e) { console.error('starter content skipped', e.message); }
}

// Later starter stories and project ideas go in once. A list in settings remembers what was offered,
// so anything an admin edits or deletes is never put back.
const FIRST = ['monsoon', 'slime', 'safety', 'underside', 'moss', 'three-shots'];
async function seedMore(dir) {
  const more = JSON.parse(readFileSync(join(dir, 'more.json'), 'utf8'));
  const st = await q(`select value from settings where key = 'seedOffered'`);
  const offered = new Set(st.rows[0] ? st.rows[0].value : FIRST);
  let n = 0;
  for (const it of more.stories) {
    if (offered.has('story:' + it.id)) continue;
    const r = await q(`insert into content (id, kind, title, dek, cat, cover, mins, blocks, status, published_at) values ($1,$2,$3,$4,$5,$6,$7,$8,'published', now()) on conflict do nothing`,
      [it.id, it.kind, it.title, it.dek || '', it.cat || '', it.cover || '', it.mins || null, JSON.stringify(cleanBlocks(it.blocks))]);
    offered.add('story:' + it.id); n += r.rowCount;
  }
  for (const p of more.projects) {
    if (offered.has('project:' + p.id)) continue;
    const r = await q(`insert into projects (id, kind, title, summary, body, place, district, status, cover) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict do nothing`,
      [p.id, p.kind, p.title, p.summary, p.body, p.place || '', p.district || '', p.status, p.cover || '']);
    offered.add('project:' + p.id); n += r.rowCount;
  }
  await q(`insert into settings (key, value) values ('seedOffered', $1::jsonb) on conflict (key) do update set value = excluded.value`, [JSON.stringify([...offered])]);
  if (n) console.log('added', n, 'starter stories and project ideas');
}
