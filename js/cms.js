/* Fungal Roots — blog editor (staff). Stories are built from blocks; saved in this browser for the prototype.
   Production: blocks save to the CMS/database and images upload to object storage. */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  FR.st.stories = FR.st.stories || {};
  FR.st.storyDel = FR.st.storyDel || [];
  const LIB = ['monsoon-rain', 'slime', 'moss', 'gills-dark', 'gills-v', 'stack-dark', 'phone-photo', 'spore-print', 'hands', 'rainforest', 'stream', 'land-knuckles', 'land-horton', 'forest-steps', 'aerial-forest', 'small-caps-dark', 'oyster-macro', 'trunk-brackets', 'green-bracket', 'forest-floor', 'ref-trametes', 'ref-microporus', 'ref-schizophyllum', 'ref-hygrocybe', 'sp-cookeina', 'sp-xylaria', 'sp-amanita', 'sp-auricularia', 'sp-ganoderma', 'sp-termitomyces'].map(n => 'img/' + n + '.jpg');
  const TYPES = [['h', 'Heading', 'edit'], ['p', 'Paragraph', 'list'], ['img', 'Image', 'image'], ['gallery', 'Gallery', 'grid'], ['imgtext', 'Image + text', 'cards'], ['quote', 'Pull quote', 'book'], ['callout', 'Callout', 'alert'], ['hr', 'Divider', 'minus']];
  const uid = () => Math.random().toString(36).slice(2, 8);

  /* ---------- data ---------- */
  const toBlocks = s => s.blocks || (s.body || []).map(p => p.startsWith('## ') ? { t: 'h', text: p.slice(3) } : p.startsWith('>') ? { t: 'quote', text: p.slice(1) } : { t: 'p', text: p });
  FR.storyBlocks = toBlocks;
  FR.coverOf = s => s.cover || ('img/' + s.img + '.jpg');
  FR.allStories = (withDrafts) => {
    const base = FR.STORIES.filter(s => !FR.st.storyDel.includes(s.id)).map(s => FR.st.stories[s.id] || s);
    const extra = Object.values(FR.st.stories).filter(s => !FR.STORIES.some(b => b.id === s.id) && !FR.st.storyDel.includes(s.id));
    return extra.concat(base).filter(s => withDrafts || s.status !== 'draft');
  };
  FR.getStory = id => FR.allStories(true).find(s => s.id === id);
  const persist = (s) => { s.updated = FR.nowStamp(); FR.st.stories[s.id] = s; try { localStorage.setItem('fr-demo-v2', JSON.stringify(FR.st)); return true; } catch (e) { FR.toast('Browser storage is full. Remove a few large images (prototype limit).', 'alert'); return false; } };

  /* ---------- public renderer ---------- */
  const para = t => esc(t).replace(/\n/g, '<br>');
  FR.renderBlocks = blocks => blocks.map(b => {
    if (b.t === 'h') return `<h2>${esc(b.text)}</h2>`;
    if (b.t === 'p') return `<p${String(b.text||'').length<140?' class="nodc"':''}>${para(b.text)}</p>`;
    if (b.t === 'quote') return `<blockquote class="pull">${esc(b.text)}</blockquote>`;
    if (b.t === 'callout') return `<div class="warn" style="margin:28px 0">${ic('alert', 1.8)}<div>${para(b.text)}</div></div>`;
    if (b.t === 'hr') return `<div class="bhr" aria-hidden="true"><i></i><img src="img/mark-green.png" alt=""><i></i></div>`;
    if (b.t === 'img') return b.src ? `<figure class="fig-b ${b.size || 'wide'}"><img src="${esc(b.src)}" alt="${esc(b.caption || '')}" loading="lazy">${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>` : '';
    if (b.t === 'gallery') return (b.items || []).length ? `<div class="bgal n${Math.min(b.items.length, 4)}">${b.items.map(it => `<figure><img src="${esc(it.src)}" alt="${esc(it.caption || '')}" loading="lazy">${it.caption ? `<figcaption>${esc(it.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : '';
    if (b.t === 'imgtext') return `<div class="bit ${b.side === 'right' ? 'r' : ''}">${b.src ? `<img src="${esc(b.src)}" alt="" loading="lazy">` : '<span></span>'}<p>${para(b.text || '')}</p></div>`;
    return '';
  }).join('');

  /* ---------- image picking: upload or library ---------- */
  const shrink = file => new Promise((res, rej) => { if (!file || !/^image\//.test(file.type)) return rej(new Error('type')); const u = URL.createObjectURL(file); const im = new Image(); im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .8)); }; im.onerror = rej; im.src = u; });
  const pickImages = (multi) => new Promise(resolve => {
    FR.dialog(`<div class="row" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">Add ${multi ? 'images' : 'an image'}</h3><button class="ibtn" data-close aria-label="Close">${ic('x')}</button></div>
      <label class="updrop" tabindex="0">${ic('down', 2)}<b>Upload from this device</b><span class="small">JPG or PNG${multi ? ', several at once' : ''}</span><input type="file" accept="image/*" ${multi ? 'multiple' : ''} hidden id="upIn"></label>
      <p class="small" style="margin:16px 0 8px">Or choose from the site library</p>
      <div class="libgrid">${LIB.map(src => `<button type="button" data-src="${src}" aria-pressed="false"><img src="${src}" alt="" loading="lazy"></button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="libOk" disabled>Use selected</button></div>`, box => {
      const sel = [];
      box.querySelector('#upIn').onchange = async e => { const files = [...e.target.files]; const out = []; for (const f of files) { try { out.push(await shrink(f)); } catch (err) { FR.toast('Skipped a file that isn’t an image', 'alert'); } } if (out.length) { FR.closeDlg(); resolve(out); } };
      box.querySelector('.updrop').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); box.querySelector('#upIn').click(); } });
      box.querySelectorAll('.libgrid button').forEach(b => b.onclick = () => { const s = b.dataset.src; const i = sel.indexOf(s); if (i >= 0) sel.splice(i, 1); else { if (!multi) { sel.length = 0; box.querySelectorAll('.libgrid button').forEach(x => x.setAttribute('aria-pressed', 'false')); } sel.push(s); } b.setAttribute('aria-pressed', sel.includes(s)); box.querySelector('#libOk').disabled = !sel.length; });
      box.querySelector('#libOk').onclick = () => { FR.closeDlg(); resolve(sel.slice()); };
    });
  });

  /* ---------- CMS list ---------- */
  FR.views.cms = (app) => {
    if (!FR.need('staff', app)) return;
    FR.title = 'Blog editor';
    const list = FR.allStories(true);
    app.innerHTML = `<section class="page-top grain paper" style="min-height:100svh;padding-bottom:60px"><div class="wrap">
      <div class="staff-top"><div><h1 style="font-size:clamp(36px,4.4vw,60px)">Blog editor</h1><span class="demo" style="margin-top:8px">Saved in this browser for the prototype</span></div><div class="row"><a class="btn btn-line btn-sm" href="#stories">${ic('book')}View blog</a><button class="btn btn-ochre" id="newS">${ic('plus', 2)}New story</button></div></div>
      <div class="cms-list">${list.map(s => `<article class="cms-row">
        <span class="ph"><img src="${esc(FR.coverOf(s))}" alt=""></span>
        <span class="cms-t"><b>${esc(s.title || 'Untitled story')}</b><span class="small">${esc(s.cat || 'No category')} · ${toBlocks(s).length} blocks${s.updated ? ' · edited ' + esc(s.updated) : ''}</span></span>
        <span class="chip ${s.status === 'draft' ? 'st-draft' : 'st-verified'}">${ic(s.status === 'draft' ? 'edit' : 'globe', 2)}${s.status === 'draft' ? 'Draft' : 'Published'}</span>
        <span class="row" style="gap:6px"><a class="btn btn-forest btn-sm" href="#cmse-${s.id}">${ic('edit')}Edit</a>${s.status !== 'draft' ? `<a class="ibtn" href="#story-${s.id}" aria-label="View">${ic('eye')}</a>` : ''}<button class="ibtn cms-del" data-id="${s.id}" aria-label="Delete">${ic('trash')}</button></span>
      </article>`).join('')}</div>
    </div></section>`;
    $('#newS').onclick = () => { const s = { id: 'post-' + uid(), title: '', dek: '', cat: 'Field notes', status: 'draft', cover: '', blocks: [{ t: 'p', text: '' }], custom: true }; persist(s); location.hash = 'cmse-' + s.id; };
    $$('.cms-del').forEach(b => b.onclick = () => FR.dialog(`<h3>Delete this story?</h3><p class="small">It will be removed from the blog. This can’t be undone.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="dOk">${ic('trash')}Delete</button></div>`, box => box.querySelector('#dOk').onclick = () => { const id = b.dataset.id; delete FR.st.stories[id]; if (FR.STORIES.some(x => x.id === id)) FR.st.storyDel.push(id); FR.save(); FR.closeDlg(); FR.toast('Story deleted', 'trash'); FR.route(); }));
  };

  /* ---------- editor ---------- */
  FR.views.cmse = (app, id) => {
    if (!FR.need('staff', app)) return;
    const src = FR.getStory(id); if (!src) { location.hash = 'cms'; return; }
    const s = JSON.parse(JSON.stringify(src)); s.blocks = toBlocks(src); s.cover = FR.coverOf(src); if (!s.status) s.status = 'published';
    FR.title = 'Edit story';
    let preview = false, saveT = null;
    const save = (now) => { clearTimeout(saveT); const go = () => { const ok = persist(JSON.parse(JSON.stringify(s))); const st = $('#saveSt'); if (st) st.innerHTML = ok ? ic('check', 2) + 'Saved' : ic('alert', 2) + 'Not saved'; }; const st = $('#saveSt'); if (st) st.innerHTML = '<span class="spin" style="width:14px;height:14px;border-width:2px;border-color:rgba(19,32,25,.2);border-top-color:var(--moss)"></span>Saving'; if (now) go(); else saveT = setTimeout(go, 500); };
    const blockUI = (b, i) => {
      const tl = TYPES.find(t => t[0] === b.t);
      const tools = `<div class="bk-tools"><span class="bk-type">${ic(tl[2])}${tl[1]}</span><span class="row" style="gap:4px"><button class="bk-b" data-a="up" aria-label="Move up" ${i ? '' : 'disabled'}>${ic('cl')}</button><button class="bk-b" data-a="down" aria-label="Move down" ${i < s.blocks.length - 1 ? '' : 'disabled'}>${ic('cr')}</button><button class="bk-b" data-a="dup" aria-label="Duplicate">${ic('copy')}</button><button class="bk-b del" data-a="del" aria-label="Delete block">${ic('trash')}</button></span></div>`;
      let body = '';
      const ed = (cls, ph, txt) => `<div class="ce ${cls}" contenteditable="true" data-f="text" data-ph="${ph}">${esc(txt || '')}</div>`;
      if (b.t === 'h') body = ed('ce-h', 'Section heading', b.text);
      if (b.t === 'p') body = ed('ce-p', 'Write something…', b.text);
      if (b.t === 'quote') body = ed('ce-q', 'A line worth pulling out', b.text);
      if (b.t === 'callout') body = `<div class="warn" style="margin:0">${ic('alert', 1.8)}${ed('ce-p', 'Important note, safety warning…', b.text)}</div>`;
      if (b.t === 'hr') body = `<div class="bhr" aria-hidden="true"><i></i><img src="img/mark-green.png" alt=""><i></i></div>`;
      if (b.t === 'img') body = `${b.src ? `<figure class="bk-img"><img src="${esc(b.src)}" alt=""><button class="btn btn-glass btn-sm bk-rep" data-a="img">${ic('image')}Replace</button></figure>` : `<button class="updrop" data-a="img">${ic('image', 2)}<b>Add an image</b><span class="small">Upload or pick from the library</span></button>`}
        <div class="bk-row"><input class="input" data-f="caption" placeholder="Caption (optional)" value="${esc(b.caption || '')}"><div class="seg" role="group" aria-label="Image size">${[['inline', 'Text width'], ['wide', 'Wide'], ['full', 'Full bleed']].map(z => `<button data-size="${z[0]}" aria-pressed="${(b.size || 'wide') === z[0]}">${z[1]}</button>`).join('')}</div></div>`;
      if (b.t === 'gallery') body = `<div class="bk-gal">${(b.items || []).map((it, k) => `<div class="bk-gi"><img src="${esc(it.src)}" alt=""><button class="bk-x" data-gk="${k}" aria-label="Remove image">${ic('x', 2)}</button><input class="input" data-gc="${k}" placeholder="Caption" value="${esc(it.caption || '')}"></div>`).join('')}<button class="updrop sm" data-a="gal">${ic('add', 2)}<b>Add images</b></button></div>`;
      if (b.t === 'imgtext') body = `<div class="bk-it ${b.side === 'right' ? 'r' : ''}">${b.src ? `<figure class="bk-img"><img src="${esc(b.src)}" alt=""><button class="btn btn-glass btn-sm bk-rep" data-a="img">${ic('image')}Replace</button></figure>` : `<button class="updrop" data-a="img">${ic('image', 2)}<b>Add image</b></button>`}${ed('ce-p', 'Text beside the image', b.text)}</div>
        <div class="bk-row"><span class="small">Image side</span><div class="seg" role="group"><button data-side="left" aria-pressed="${b.side !== 'right'}">Left</button><button data-side="right" aria-pressed="${b.side === 'right'}">Right</button></div></div>`;
      return `<div class="bk" data-i="${i}">${tools}${body}</div>`;
    };
    const ins = i => `<div class="bk-ins" data-at="${i}"><button class="bk-plus" aria-label="Add a block here" aria-expanded="false">${ic('add', 2)}</button><div class="bk-menu" role="menu">${TYPES.map(t => `<button role="menuitem" data-t="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('')}</div></div>`;
    const draw = () => {
      app.innerHTML = `<div class="cms-bar"><div class="wrap row" style="justify-content:space-between">
          <span class="row" style="gap:8px"><a class="ibtn" href="#cms" aria-label="Back to all stories">${ic('al')}</a><span class="save-st" id="saveSt">${ic('check', 2)}Saved</span></span>
          <span class="row" style="gap:8px"><div class="seg" role="group" aria-label="Mode"><button aria-pressed="${!preview}" data-m="edit">${ic('edit')}Edit</button><button aria-pressed="${preview}" data-m="prev">${ic('eye')}Preview</button></div>
          <button class="btn ${s.status === 'draft' ? 'btn-ochre' : 'btn-line'} btn-sm" id="pubB">${s.status === 'draft' ? ic('globe', 2) + 'Publish' : ic('edit') + 'Move to drafts'}</button></span></div></div>
        ${preview ? previewHTML() : `<div class="cms-ed">
          <div class="cms-cover">${s.cover ? `<img src="${esc(s.cover)}" alt="">` : ''}<button class="btn btn-glass btn-sm" data-a="cover">${ic('image')}${s.cover ? 'Change cover' : 'Add cover image'}</button></div>
          <div class="cms-meta"><input class="input cat" id="catIn" list="cats" value="${esc(s.cat || '')}" placeholder="Category" aria-label="Category"><datalist id="cats">${[...new Set(FR.allStories(true).map(x => x.cat))].map(c => `<option value="${esc(c)}">`).join('')}</datalist><span class="chip ${s.status === 'draft' ? 'st-draft' : 'st-verified'}">${s.status === 'draft' ? 'Draft' : 'Published'}</span></div>
          <div class="ce ce-title" contenteditable="true" id="tIn" data-ph="Story title">${esc(s.title || '')}</div>
          <div class="ce ce-dek" contenteditable="true" id="dIn" data-ph="A one-line summary under the title">${esc(s.dek || '')}</div>
          <div class="bk-list">${s.blocks.map((b, i) => ins(i) + blockUI(b, i)).join('')}${ins(s.blocks.length)}</div>
          <p class="small" style="text-align:center;margin-top:24px">Tip: use the + between blocks to add text, images, galleries or quotes anywhere.</p>
        </div>`}`;
      bind();
    };
    const previewHTML = () => `<section class="art-hero" style="margin-top:0">${s.cover ? `<img src="${esc(s.cover)}" alt="">` : ''}<div class="in"><span class="chip" style="background:var(--ochre);color:var(--ochre-ink)">${esc(s.cat || '')}</span><h1 style="margin-top:16px">${esc(s.title || 'Untitled story')}</h1><p class="dek">${esc(s.dek || '')}</p></div></section><article class="band tight grain"><div class="wrap"><div class="prose">${FR.renderBlocks(s.blocks)}</div></div></article>`;
    const text = el => el.innerText.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    const bind = () => {
      $$('.cms-bar .seg button').forEach(b => b.onclick = () => { preview = b.dataset.m === 'prev'; draw(); window.scrollTo(0, 0); });
      $('#pubB').onclick = () => { if (s.status === 'draft' && !s.title.trim()) { FR.toast('Add a title before publishing', 'alert'); const t = $('#tIn'); if (t) { t.classList.add('shake'); t.focus(); } return; } s.status = s.status === 'draft' ? 'published' : 'draft'; save(true); FR.toast(s.status === 'published' ? 'Published to the blog' : 'Moved to drafts', s.status === 'published' ? 'globe' : 'edit'); draw(); };
      if (preview) return;
      // paste as plain text everywhere
      $$('.ce').forEach(el => el.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); }));
      $('#tIn').oninput = e => { s.title = text(e.target); save(); };
      $('#tIn').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
      $('#dIn').oninput = e => { s.dek = text(e.target); save(); };
      $('#catIn').oninput = e => { s.cat = e.target.value; save(); };
      $('[data-a=cover]').onclick = async () => { const r = await pickImages(false); if (r[0]) { s.cover = r[0]; save(true); draw(); } };
      $$('.bk').forEach(bk => {
        const i = +bk.dataset.i, b = s.blocks[i];
        bk.querySelectorAll('[data-f=text]').forEach(el => el.oninput = () => { b.text = text(el); save(); });
        bk.querySelectorAll('input[data-f=caption]').forEach(el => el.oninput = () => { b.caption = el.value; save(); });
        bk.querySelectorAll('[data-size]').forEach(el => el.onclick = () => { b.size = el.dataset.size; save(); draw(); });
        bk.querySelectorAll('[data-side]').forEach(el => el.onclick = () => { b.side = el.dataset.side; save(); draw(); });
        bk.querySelectorAll('[data-gc]').forEach(el => el.oninput = () => { b.items[+el.dataset.gc].caption = el.value; save(); });
        bk.querySelectorAll('[data-gk]').forEach(el => el.onclick = () => { b.items.splice(+el.dataset.gk, 1); save(); draw(); });
        bk.querySelectorAll('[data-a]').forEach(el => el.onclick = async () => {
          const a = el.dataset.a;
          if (a === 'up' || a === 'down') { const j = a === 'up' ? i - 1 : i + 1; [s.blocks[i], s.blocks[j]] = [s.blocks[j], s.blocks[i]]; save(); draw(); return; }
          if (a === 'dup') { s.blocks.splice(i + 1, 0, JSON.parse(JSON.stringify(b))); save(); draw(); return; }
          if (a === 'del') { const old = s.blocks.splice(i, 1)[0]; if (!s.blocks.length) s.blocks.push({ t: 'p', text: '' }); save(); draw(); FR.toast('Block deleted', 'trash'); return; }
          if (a === 'img') { const r = await pickImages(false); if (r[0]) { b.src = r[0]; save(true); draw(); } return; }
          if (a === 'gal') { const r = await pickImages(true); if (r.length) { b.items = (b.items || []).concat(r.map(src => ({ src, caption: '' }))); save(true); draw(); } }
        });
      });
      $$('.bk-ins').forEach(w => {
        const btn = w.querySelector('.bk-plus');
        btn.onclick = e => { e.stopPropagation(); const open = !w.classList.contains('open'); $$('.bk-ins.open').forEach(x => { x.classList.remove('open'); x.querySelector('.bk-plus').setAttribute('aria-expanded', 'false'); }); w.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
        w.querySelectorAll('.bk-menu button').forEach(m => m.onclick = async () => {
          const t = m.dataset.t, at = +w.dataset.at; const nb = t === 'img' ? { t, src: '', caption: '', size: 'wide' } : t === 'gallery' ? { t, items: [] } : t === 'imgtext' ? { t, src: '', text: '', side: 'left' } : { t, text: '' };
          if (t === 'img' || t === 'imgtext') { const r = await pickImages(false); if (!r[0]) return; nb.src = r[0]; }
          if (t === 'gallery') { const r = await pickImages(true); if (!r.length) return; nb.items = r.map(src => ({ src, caption: '' })); }
          s.blocks.splice(at, 0, nb); save(true); draw();
          const nbEl = $(`.bk[data-i="${at}"] .ce`); if (nbEl) nbEl.focus();
        });
      });
    };
    const closeMenus = e => { if (!e.target.closest('.bk-ins')) $$('.bk-ins.open').forEach(x => x.classList.remove('open')); };
    document.addEventListener('click', closeMenus);
    FR.cleanup.push(() => { document.removeEventListener('click', closeMenus); clearTimeout(saveT); });
    draw();
  };
})(window.FR);
