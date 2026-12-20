/* Fungal Roots — blog editor (staff). Stories are built from blocks; saved in this browser for the prototype.
   Production: blocks save to the CMS/database and images upload to object storage. */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  const LIB = ['monsoon-rain', 'slime', 'moss', 'gills-dark', 'gills-v', 'stack-dark', 'phone-photo', 'spore-print', 'hands', 'rainforest', 'stream', 'land-knuckles', 'land-horton', 'forest-steps', 'aerial-forest', 'small-caps-dark', 'oyster-macro', 'trunk-brackets', 'green-bracket', 'forest-floor', 'ref-trametes', 'ref-microporus', 'ref-schizophyllum', 'ref-hygrocybe', 'sp-cookeina', 'sp-xylaria', 'sp-amanita', 'sp-auricularia', 'sp-ganoderma', 'sp-termitomyces'].map(n => 'img/' + n + '.jpg');
  const TYPES = [['h', 'Heading', 'edit'], ['p', 'Paragraph', 'list'], ['img', 'Image', 'image'], ['gallery', 'Gallery', 'grid'], ['imgtext', 'Image + text', 'cards'], ['quote', 'Pull quote', 'book'], ['callout', 'Callout', 'alert'], ['hr', 'Divider', 'minus']];
  const uid = () => Math.random().toString(36).slice(2, 8);

  /* ---------- data: stories and site pages live on the server ---------- */
  FR.storyList = [];
  FR.storyCache = {};
  FR.storyBlocks = s => s.blocks || [];
  // Uploaded images live on the API; the app shell runs on another origin, so prefix them.
  FR.mediaURL = src => src && src.startsWith('/api/') ? FR.API_BASE + src : src;
  FR.coverOf = s => FR.mediaURL(s.cover) || FR.slotImg('story-cover', 'img/forest-floor.jpg');
  FR.minsOf = s => s.mins || Math.max(1, Math.round((s.words || FR.storyBlocks(s).map(b => b.text || '').join(' ').split(/\s+/).length) / 200));
  FR.loadStories = async () => {
    try { FR.storyList = (await FR.api('/stories' + (FR.st.role === 'staff' ? '?all=1' : ''))).stories; } catch (e) { FR.storyList = FR.storyList || []; }
    return FR.storyList;
  };
  FR.allStories = withDrafts => FR.storyList.filter(s => withDrafts || s.status === 'published');
  FR.getContent = async id => {
    if (FR.storyCache[id]) return FR.storyCache[id];
    const r = await FR.api('/content/' + encodeURIComponent(id)); FR.storyCache[id] = r.item; return r.item;
  };
  const slug = t => (t.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 48).replace(/-$/, '') || 'story');
  const PAGE_LBL = { about: 'About page', privacy: 'Privacy policy', terms: 'Terms of use', 'delete-account': 'Account deletion page' };

  /* ---------- public renderer ---------- */
  const para = t => esc(t).replace(/\n/g, '<br>');
  FR.renderBlocks = blocks => blocks.map(b => {
    if (b.t === 'h') return `<h2>${esc(b.text)}</h2>`;
    if (b.t === 'p') return `<p${String(b.text||'').length<140?' class="nodc"':''}>${para(b.text)}</p>`;
    if (b.t === 'quote') return `<blockquote class="pull">${esc(b.text)}</blockquote>`;
    if (b.t === 'callout') return `<div class="warn" style="margin:28px 0">${ic('alert', 1.8)}<div>${para(b.text)}</div></div>`;
    if (b.t === 'hr') return `<div class="bhr" aria-hidden="true"><i></i><img src="img/mark-green.png" alt=""><i></i></div>`;
    if (b.t === 'img') return b.src ? `<figure class="fig-b ${b.size || 'wide'}"><img src="${esc(FR.mediaURL(b.src))}" alt="${esc(b.caption || '')}" loading="lazy">${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>` : '';
    if (b.t === 'gallery') return (b.items || []).length ? `<div class="bgal n${Math.min(b.items.length, 4)}">${b.items.map(it => `<figure><img src="${esc(FR.mediaURL(it.src))}" alt="${esc(it.caption || '')}" loading="lazy">${it.caption ? `<figcaption>${esc(it.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : '';
    if (b.t === 'imgtext') return `<div class="bit ${b.side === 'right' ? 'r' : ''}">${b.src ? `<img src="${esc(FR.mediaURL(b.src))}" alt="" loading="lazy">` : '<span></span>'}<p>${para(b.text || '')}</p></div>`;
    return '';
  }).join('');

  /* ---------- image picking: upload or library ---------- */
  const shrink = file => new Promise((res, rej) => { if (!file || !/^image\//.test(file.type)) return rej(new Error('type')); const u = URL.createObjectURL(file); const im = new Image(); im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82)); }; im.onerror = rej; im.src = u; });
  FR.pickImages = (multi) => pickImages(multi);
  const pickImages = (multi) => new Promise(resolve => {
    FR.dialog(`<div class="row" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">Add ${multi ? 'images' : 'an image'}</h3><button class="ibtn" data-close aria-label="Close">${ic('x')}</button></div>
      <label class="updrop" tabindex="0">${ic('down', 2)}<b>Upload from this device</b><span class="small">JPG or PNG${multi ? ', several at once' : ''}</span><input type="file" accept="image/*" ${multi ? 'multiple' : ''} hidden id="upIn"></label>
      <p class="small" style="margin:16px 0 8px">Or choose from the site library</p>
      <div class="libgrid">${LIB.map(src => `<button type="button" data-src="${src}" aria-pressed="false"><img src="${src}" alt="" loading="lazy"></button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="libOk" disabled>Use selected</button></div>`, box => {
      const sel = [];
      box.querySelector('#upIn').onchange = async e => {
        const files = [...e.target.files]; const out = []; const lbl = box.querySelector('.updrop b'); lbl.textContent = 'Uploading…';
        for (const f of files) {
          try { const r = await FR.api('/admin/media', { method: 'POST', body: { image: await shrink(f) } }); out.push(r.url); }
          catch (err) { FR.toast(err && err.message && err.status ? err.message : 'Skipped a file that isn’t an image', 'alert'); }
        }
        lbl.textContent = 'Upload from this device';
        if (out.length) { FR.closeDlg(); resolve(out); }
      };
      box.querySelector('.updrop').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); box.querySelector('#upIn').click(); } });
      box.querySelectorAll('.libgrid button').forEach(b => b.onclick = () => { const s = b.dataset.src; const i = sel.indexOf(s); if (i >= 0) sel.splice(i, 1); else { if (!multi) { sel.length = 0; box.querySelectorAll('.libgrid button').forEach(x => x.setAttribute('aria-pressed', 'false')); } sel.push(s); } b.setAttribute('aria-pressed', sel.includes(s)); box.querySelector('#libOk').disabled = !sel.length; });
      box.querySelector('#libOk').onclick = () => { FR.closeDlg(); resolve(sel.slice()); };
    });
  });

  /* ---------- CMS list ---------- */
  FR.views.cms = async (app) => {
    if (!FR.need('stories', app)) return;
    FR.title = 'Blog editor';
    app.innerHTML = `<section class="page-top grain paper" style="min-height:100svh;padding-bottom:64px"><div class="wrap"><div class="shimmer" style="height:320px"></div></div></section>`;
    let pages = [];
    await FR.loadStories(); try { pages = (await FR.api('/admin/pages')).pages.filter(x => x.id !== 'about'); } catch (e) { }
    if (location.hash.slice(1) !== 'cms') return;
    const list = FR.allStories(true);
    const when = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    app.innerHTML = `<section class="page-top grain paper" style="min-height:100svh;padding-bottom:64px"><div class="wrap">
      <div class="staff-top"><div><h1 style="font-size:clamp(36px,4.4vw,60px)">Blog editor</h1><p class="small" style="margin-top:8px">Stories and site pages. Changes save as you type and go live when published.</p></div><div class="row"><a class="btn btn-line btn-sm" href="#stories">${ic('book')}View blog</a><button class="btn btn-ochre" id="newS">${ic('plus', 2)}New story</button></div></div>
      <h2 class="cms-h">Stories <span class="small">${list.length}</span></h2>
      ${list.length ? `<div class="cms-list">${list.map(s => `<article class="cms-row">
        <span class="ph"><img src="${esc(FR.coverOf(s))}" alt=""></span>
        <span class="cms-t"><b>${esc(s.title || 'Untitled story')}</b><span class="small">${esc(s.cat || 'No category')} · ${FR.minsOf(s)} min read · edited ${when(s.updated)}${s.author ? ' by ' + esc(s.author) : ''}</span></span>
        <span class="chip ${s.status === 'draft' ? 'st-draft' : 'st-verified'}">${ic(s.status === 'draft' ? 'edit' : 'globe', 2)}${s.status === 'draft' ? 'Draft' : 'Published'}</span>
        <span class="row cms-acts"><a class="btn btn-forest btn-sm" href="#cmse-${esc(s.id)}">${ic('edit')}Edit</a>${s.status !== 'draft' ? `<a class="ibtn" href="#story-${esc(s.id)}" aria-label="View ${esc(s.title)}">${ic('eye')}</a>` : ''}<button class="ibtn cms-del" data-id="${esc(s.id)}" aria-label="Delete ${esc(s.title)}">${ic('trash')}</button></span>
      </article>`).join('')}</div>` : `<div class="empty" style="padding:32px"><b>No stories yet</b>Write the first one with New story.</div>`}
      <h2 class="cms-h">Site pages <span class="small">Always published</span></h2>
      <div class="cms-list">${pages.map(s => `<article class="cms-row pg">
        <span class="ph ico">${ic(s.id === 'about' ? 'info' : s.id === 'delete-account' ? 'trash' : 'file')}</span>
        <span class="cms-t"><b>${esc(PAGE_LBL[s.id] || s.title)}</b><span class="small">Edited ${when(s.updated)}${s.author ? ' by ' + esc(s.author) : ''}</span></span>
        <span></span>
        <span class="row cms-acts"><a class="btn btn-forest btn-sm" href="#cmse-${esc(s.id)}">${ic('edit')}Edit</a><a class="ibtn" href="#${s.id === 'about' ? 'about' : 'page-' + s.id}" aria-label="View ${esc(s.title)}">${ic('eye')}</a></span>
      </article>`).join('')}</div>
    </div></section>`;
    $('#newS').onclick = () => FR.dialog(`<h3>New story</h3><div class="field" style="margin-top:12px"><label for="nsT">Title</label><input class="input" id="nsT" maxlength="160"></div><p class="small" id="nsE" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="nsGo">Create draft</button></div>`, box => {
      const t = box.querySelector('#nsT'); t.focus();
      const go = async () => {
        const title = t.value.trim(); if (title.length < 2) { box.querySelector('#nsE').textContent = 'Add a title.'; return; }
        const btn = box.querySelector('#nsGo'); btn.disabled = true;
        let id = slug(title); if (FR.storyList.some(x => x.id === id) || PAGE_LBL[id]) id += '-' + uid().slice(0, 4);
        try { const r = await FR.api('/admin/content/' + id, { method: 'PUT', body: { title, cat: 'Field notes', status: 'draft', blocks: [{ t: 'p', text: '' }] } }); FR.storyCache[id] = r.item; FR.closeDlg(); location.hash = 'cmse-' + id; }
        catch (x) { box.querySelector('#nsE').textContent = x.message; btn.disabled = false; }
      };
      box.querySelector('#nsGo').onclick = go; t.onkeydown = e => { if (e.key === 'Enter') go(); };
    });
    $$('.cms-del').forEach(b => b.onclick = () => FR.dialog(`<h3>Delete this story?</h3><p class="small">It will be removed from the blog. This can’t be undone.</p><div class="row" style="justify-content:flex-end;margin-top:16px;gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-rust" id="dOk">${ic('trash')}Delete</button></div>`, box => box.querySelector('#dOk').onclick = async () => {
      try { await FR.api('/admin/content/' + b.dataset.id, { method: 'DELETE' }); delete FR.storyCache[b.dataset.id]; FR.closeDlg(); FR.toast('Story deleted', 'trash'); FR.route(); } catch (x) { FR.toast(x.message, 'alert'); }
    }));
  };

  /* ---------- editor ---------- */
  FR.views.cmse = async (app, id) => {
    if (!FR.need('stories', app)) return;
    app.innerHTML = `<div class="wrap page-top"><div class="shimmer" style="height:360px"></div></div>`;
    let src; try { src = (await FR.api('/content/' + encodeURIComponent(id) + '?raw=1')).item; } catch (e) { location.hash = 'cms'; return; }
    if (location.hash.slice(1) !== 'cmse-' + id) return;
    const s = JSON.parse(JSON.stringify(src)); if (!s.blocks.length) s.blocks.push({ t: 'p', text: '' });
    const isPage = s.kind === 'page';
    FR.title = isPage ? 'Edit page' : 'Edit story';
    let preview = false, saveT = null, saving = Promise.resolve(), dirty = false;
    const stEl = html => { const st = $('#saveSt'); if (st) st.innerHTML = html; };
    const save = (now) => {
      clearTimeout(saveT); dirty = true;
      const go = () => { dirty = false; saving = saving.then(async () => {
        try { const r = await FR.api('/admin/content/' + id, { method: 'PUT', body: { title: s.title || (isPage ? PAGE_LBL[id] : 'Untitled story'), dek: s.dek, cat: s.cat, cover: s.cover, mins: s.mins, status: s.status, blocks: s.blocks } });
          delete FR.storyCache[id]; stEl(ic('check', 2) + 'Saved'); }
        catch (x) { stEl(ic('alert', 2) + 'Not saved'); FR.toast(x.message || 'Could not save. Check your connection.', 'alert'); }
      }); };
      stEl('<span class="spin" style="width:14px;height:14px;border-width:2px;border-color:rgba(19,32,25,.2);border-top-color:var(--moss)"></span>Saving');
      if (now) go(); else saveT = setTimeout(go, 800);
    };
    const warn = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    FR.cleanup.push(() => { window.removeEventListener('beforeunload', warn); if (dirty) { clearTimeout(saveT); FR.api('/admin/content/' + id, { method: 'PUT', body: { title: s.title || 'Untitled story', dek: s.dek, cat: s.cat, cover: s.cover, mins: s.mins, status: s.status, blocks: s.blocks } }).catch(() => { }); } });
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
      if (b.t === 'img') body = `${b.src ? `<figure class="bk-img"><img src="${esc(FR.mediaURL(b.src))}" alt=""><button class="btn btn-glass btn-sm bk-rep" data-a="img">${ic('image')}Replace</button></figure>` : `<button class="updrop" data-a="img">${ic('image', 2)}<b>Add an image</b><span class="small">Upload or pick from the library</span></button>`}
        <div class="bk-row"><input class="input" data-f="caption" placeholder="Caption (optional)" value="${esc(b.caption || '')}"><div class="seg" role="group" aria-label="Image size">${[['inline', 'Text width'], ['wide', 'Wide'], ['full', 'Full bleed']].map(z => `<button data-size="${z[0]}" aria-pressed="${(b.size || 'wide') === z[0]}">${z[1]}</button>`).join('')}</div></div>`;
      if (b.t === 'gallery') body = `<div class="bk-gal">${(b.items || []).map((it, k) => `<div class="bk-gi"><img src="${esc(FR.mediaURL(it.src))}" alt=""><button class="bk-x" data-gk="${k}" aria-label="Remove image">${ic('x', 2)}</button><input class="input" data-gc="${k}" placeholder="Caption" value="${esc(it.caption || '')}"></div>`).join('')}<button class="updrop sm" data-a="gal">${ic('add', 2)}<b>Add images</b></button></div>`;
      if (b.t === 'imgtext') body = `<div class="bk-it ${b.side === 'right' ? 'r' : ''}">${b.src ? `<figure class="bk-img"><img src="${esc(FR.mediaURL(b.src))}" alt=""><button class="btn btn-glass btn-sm bk-rep" data-a="img">${ic('image')}Replace</button></figure>` : `<button class="updrop" data-a="img">${ic('image', 2)}<b>Add image</b></button>`}${ed('ce-p', 'Text beside the image', b.text)}</div>
        <div class="bk-row"><span class="small">Image side</span><div class="seg" role="group"><button data-side="left" aria-pressed="${b.side !== 'right'}">Left</button><button data-side="right" aria-pressed="${b.side === 'right'}">Right</button></div></div>`;
      return `<div class="bk" data-i="${i}">${tools}${body}</div>`;
    };
    const ins = i => `<div class="bk-ins" data-at="${i}"><button class="bk-plus" aria-label="Add a block here" aria-expanded="false">${ic('add', 2)}</button><div class="bk-menu" role="menu">${TYPES.map(t => `<button role="menuitem" data-t="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('')}</div></div>`;
    const draw = () => {
      app.innerHTML = `<div class="cms-bar"><div class="wrap row" style="justify-content:space-between">
          <span class="row" style="gap:8px"><a class="ibtn" href="#cms" aria-label="Back to all stories">${ic('al')}</a><span class="save-st" id="saveSt">${ic('check', 2)}Saved</span></span>
          <span class="row" style="gap:8px"><div class="seg" role="group" aria-label="Mode"><button aria-pressed="${!preview}" data-m="edit">${ic('edit')}Edit</button><button aria-pressed="${preview}" data-m="prev">${ic('eye')}Preview</button></div>
          ${isPage ? '' : `<button class="btn ${s.status === 'draft' ? 'btn-ochre' : 'btn-line'} btn-sm" id="pubB">${s.status === 'draft' ? ic('globe', 2) + 'Publish' : ic('edit') + 'Move to drafts'}</button>`}</span></div></div>
        ${preview ? previewHTML() : `<div class="cms-ed">
          <div class="cms-cover">${s.cover ? `<img src="${esc(FR.mediaURL(s.cover))}" alt="">` : ''}<button class="btn btn-glass btn-sm" data-a="cover">${ic('image')}${s.cover ? 'Change cover' : 'Add cover image'}</button></div>
          <div class="cms-meta">${isPage ? `<span class="chip st-verified">${ic('globe', 2)}${esc(PAGE_LBL[id] || 'Site page')} · always published</span>` : `<input class="input cat" id="catIn" list="cats" value="${esc(s.cat || '')}" placeholder="Category" aria-label="Category"><datalist id="cats">${[...new Set(FR.allStories(true).map(x => x.cat).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('')}</datalist><span class="chip ${s.status === 'draft' ? 'st-draft' : 'st-verified'}">${s.status === 'draft' ? 'Draft' : 'Published'}</span>`}</div>
          ${isPage && /privacy|terms|delete/.test(id) ? `<p class="small" style="margin:0 0 16px">Write {{contact}} where the contact email should appear, and {{updated}} for the date of the last edit. Set the email in Users and logins › Settings.</p>` : ''}
          <div class="ce ce-title" contenteditable="true" id="tIn" data-ph="Story title">${esc(s.title || '')}</div>
          <div class="ce ce-dek" contenteditable="true" id="dIn" data-ph="A one-line summary under the title">${esc(s.dek || '')}</div>
          <div class="bk-list">${s.blocks.map((b, i) => ins(i) + blockUI(b, i)).join('')}${ins(s.blocks.length)}</div>
          <p class="small" style="text-align:center;margin-top:24px">Tip: use the + between blocks to add text, images, galleries or quotes anywhere.</p>
        </div>`}`;
      bind();
    };
    const previewHTML = () => `<section class="art-hero" style="margin-top:0">${s.cover ? `<img src="${esc(FR.mediaURL(s.cover))}" alt="">` : ''}<div class="in">${s.cat && !isPage ? `<span class="chip" style="background:var(--ochre);color:var(--ochre-ink)">${esc(s.cat)}</span>` : ''}<h1 style="margin-top:16px">${esc(s.title || 'Untitled story')}</h1><p class="dek">${esc(s.dek || '')}</p></div></section><article class="band tight grain"><div class="wrap"><div class="prose">${FR.renderBlocks(s.blocks)}</div></div></article>`;
    const text = el => el.innerText.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    const bind = () => {
      $$('.cms-bar .seg button').forEach(b => b.onclick = () => { preview = b.dataset.m === 'prev'; draw(); window.scrollTo(0, 0); });
      if ($('#pubB')) $('#pubB').onclick = () => { if (s.status === 'draft' && !s.title.trim()) { FR.toast('Add a title before publishing', 'alert'); const t = $('#tIn'); if (t) { t.classList.add('shake'); t.focus(); } return; } s.status = s.status === 'draft' ? 'published' : 'draft'; save(true); FR.toast(s.status === 'published' ? 'Published to the blog' : 'Moved to drafts', s.status === 'published' ? 'globe' : 'edit'); draw(); };
      if (preview) return;
      // paste as plain text everywhere
      $$('.ce').forEach(el => el.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); }));
      $('#tIn').oninput = e => { s.title = text(e.target); save(); };
      $('#tIn').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
      $('#dIn').oninput = e => { s.dek = text(e.target); save(); };
      if ($('#catIn')) $('#catIn').oninput = e => { s.cat = e.target.value; save(); };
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
