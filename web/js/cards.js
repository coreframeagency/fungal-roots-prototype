/* Fungal Roots — field cards. Each species a reviewer verifies for you becomes a card in your binder. */
(function (FR) {
  const { ic, esc, $, $$ } = FR, V = FR.views;
  const TIER = { common: ['Common in Sri Lanka', 1], uncommon: ['Uncommon in Sri Lanka', 2], rare: ['Rare in Sri Lanka', 3], 'very-rare': ['Very rare in Sri Lanka', 4] };
  const GROUP = { Bracket: ['bracket', 'Bracket fungus', 'Bracket fungi'], Gilled: ['gilled', 'Gilled mushroom', 'Gilled mushrooms'], Jelly: ['jelly', 'Jelly fungus', 'Jelly fungi'], Cup: ['cup', 'Cup fungus', 'Cup fungi'], Flask: ['flask', 'Flask fungus', 'Flask fungi'], Coral: ['coral', 'Coral fungus', 'Coral fungi'], Puffball: ['puff', 'Puffball', 'Puffballs'], Stinkhorn: ['stink', 'Stinkhorn', 'Stinkhorns'] };
  const grp = s => GROUP[s && s.group] || ['other', (s && s.group) || 'Fungus', (s && s.group) || 'Other fungi'];
  const genus = s => (s.name || '').replace(/\s+sp\.?$/, '');
  const fmt = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const order = () => FR.speciesKeys().sort((a, b) => (FR.SPECIES[a].group || '').localeCompare(FR.SPECIES[b].group || '') || a.localeCompare(b));
  const numOf = k => String(order().indexOf(k) + 1).padStart(2, '0');

  const stampList = c => {
    const st = c.stamps || {}, out = [];
    if (st.first) out.push(['star', 'First record in Sri Lanka']);
    (st.districtFirsts || []).forEach(d => out.push(['pin', `First in ${d}`]));
    if (st.standout) out.push(['camera', 'Standout photo']);
    (st.events || []).forEach(e => out.push(['cd', e]));
    (st.seasons || []).forEach(s => out.push(['rain', s]));
    return out;
  };

  /* One card. `c` is the collected card, or null for an empty binder slot. */
  FR.cardHTML = (k, c, { big = false, back = false } = {}) => {
    const s = FR.SPECIES[k] || { name: k, imgs: ['forest-floor'], look: [] }, g = grp(s);
    if (!c) return `<div class="fc empty g-${g[0]}" aria-label="${esc(genus(s))}, not found yet"><div class="fc-in"><span class="fc-no">No. ${numOf(k)}</span><span class="fc-q">${ic('search', 1.6)}</span><b>${esc(genus(s))}</b><small>Not found yet</small></div></div>`;
    const t = TIER[c.tier] || TIER.common, st = stampList(c);
    const front = `<div class="fc-face fc-front">
        <div class="fc-top"><span>No. ${numOf(k)}</span><span>${esc(g[1])}</span></div>
        <div class="fc-art"><img src="${FR.spImg(s)}" alt="" loading="lazy" draggable="false"></div>
        <div class="fc-name"><b>${esc(genus(s))}</b><span>${esc(s.common || '')}</span></div>
        ${big ? `<p class="fc-hab">${esc([s.habitat, s.substrate].filter(x => x && !/^Not recorded/.test(x)).join(' · '))}</p>` : ''}
        <div class="fc-meta"><span class="fc-pips" aria-label="${t[0]}">${[1, 2, 3, 4].map(i => `<i class="${i <= t[1] ? 'on' : ''}"></i>`).join('')}</span><span class="fc-tier">${t[0]}</span></div>
        <div class="fc-foot">${st.length ? `<span class="fc-seals">${st.slice(0, 4).map(x => `<i title="${esc(x[1])}">${ic(x[0], 1.8)}</i>`).join('')}</span>` : '<span></span>'}<span class="fc-count">Found ${c.count}×</span></div>
        <span class="fc-shine" aria-hidden="true"></span><span class="fc-glare" aria-hidden="true"></span></div>`;
    if (!big) return `<button type="button" class="fc ${c.finish} g-${g[0]}${c.isNew ? ' new' : ''}" data-card="${esc(k)}" aria-label="${esc(genus(s))}, ${t[0]}">${front}</button>`;
    const names = [s.sinhala, s.tamil].filter(Boolean).join(' · ');
    const backHTML = `<div class="fc-face fc-back">
        <div class="fc-top"><span>No. ${numOf(k)}</span><span>Field notes</span></div>
        <h3>${esc(genus(s))}</h3>${names ? `<p class="fc-local">${esc(names)}</p>` : ''}
        <dl class="fc-facts"><div><dt>Your finds</dt><dd>${c.count}</dd></div><div><dt>In Sri Lanka</dt><dd>${c.national || '—'}</dd></div><div><dt>First found</dt><dd>${fmt(c.firstSeen)}</dd></div>${c.districts && c.districts.length ? `<div><dt>Districts</dt><dd>${esc(c.districts.join(', '))}</dd></div>` : ''}</dl>
        ${st.length ? `<ul class="fc-stamps">${st.map(x => `<li>${ic(x[0], 1.8)}${esc(x[1])}</li>`).join('')}</ul>` : ''}
        ${s.look && s.look.length ? `<p class="fc-look"><b>Look for</b>${s.look.slice(0, 3).map(esc).join('. ')}.</p>` : ''}
        <p class="fc-safe">${ic('alert', 1.8)}A card is not a guide to eating.</p></div>`;
    return `<div class="fc big ${c.finish} g-${g[0]}${back ? ' flipped' : ''}" data-card="${esc(k)}"><div class="fc-flip">${front}${backHTML}</div></div>`;
  };

  /* Tilt: the card leans toward the pointer or the phone's angle, and the foil follows. */
  const tilt = (el, x, y) => { // x, y from 0 to 1
    el.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - 0.5) * 22).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    el.style.setProperty('--pos', (x * 100).toFixed(1) + '% ' + (y * 100).toFixed(1) + '%'); el.style.setProperty('--hyp', Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 2).toFixed(3));
  };
  const reset = el => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.style.setProperty('--hyp', '0'); el.classList.remove('active'); };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  FR.wireTilt = (el) => {
    if (reduce()) return () => { };
    const move = e => { const r = el.getBoundingClientRect(); el.classList.add('active'); tilt(el, Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', () => reset(el));
    let orient = null;
    const gyro = e => { if (e.gamma == null) return; el.classList.add('active'); tilt(el, Math.min(1, Math.max(0, (e.gamma + 30) / 60)), Math.min(1, Math.max(0, (e.beta - 15) / 60))); };
    const startGyro = async () => {
      if (orient || !('DeviceOrientationEvent' in window)) return;
      try { if (typeof DeviceOrientationEvent.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch (e) { return; }
      orient = gyro; addEventListener('deviceorientation', gyro);
    };
    if (matchMedia('(pointer: coarse)').matches) el.addEventListener('pointerdown', startGyro, { once: true });
    return () => { if (orient) removeEventListener('deviceorientation', orient); };
  };

  /* ---------- the binder ---------- */
  let data = null;
  const load = async () => { data = await FR.api('/me/cards'); return data; };
  const cardOf = k => data && data.cards.find(c => c.key === k);

  V.cards = async (app) => {
    FR.title = 'Field cards';
    if (!FR.me) { location.hash = 'signin'; return; }
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:24px"><div class="wrap"><div class="shimmer" style="height:200px"></div></div></section>`;
    try { await load(); } catch (e) { app.innerHTML = `<div class="wrap page-top"><div class="empty">${ic('alert')}<b>Could not load your cards</b>${esc(e.message)}</div></div>`; return; }
    if (location.hash !== '#cards') return;
    const keys = order(), got = data.cards.length, fresh = data.cards.filter(c => c.isNew);
    const groups = [...new Set(keys.map(k => FR.SPECIES[k].group || 'Other'))];
    let show = 'all';
    app.innerHTML = `<section class="page-top grain paper fc-head"><div class="wrap">
        <div class="fc-title"><div><h1>Field cards</h1><p class="lede">Every species a reviewer verifies for you becomes a card. Tap a card to turn it over.</p></div>
          <div class="fc-progress"><b class="num">${got}<small> / ${keys.length}</small></b><span>species collected</span><i style="--p:${keys.length ? got / keys.length : 0}"></i></div></div>
        ${data.showcase.length ? `<div class="fc-showcase"><h2>Your showcase</h2><div class="fc-row">${data.showcase.map(k => FR.cardHTML(k, cardOf(k))).join('')}</div>
          ${FR.me && data.handle ? `<p class="small">Shown on <a href="#recorder-${esc(data.handle)}">your public page</a>${FR.prefs && FR.prefs.showName === false ? ' when you show your name on records (Profile)' : ''}.</p>` : ''}</div>` : ''}
      </div></section>
      <section class="band tight fc-binder"><div class="wrap">
        <div class="fc-filter" role="tablist" aria-label="Show">${[['all', 'All'], ['got', 'Collected'], ['missing', 'Still to find']].map((f, i) => `<button type="button" role="tab" aria-selected="${!i}" data-f="${f[0]}">${f[1]}</button>`).join('')}</div>
        <div id="fcGroups">${groups.map(gname => `<div class="fc-group" data-g="${esc(gname)}"><h3>${esc(grp({ group: gname })[2])}</h3><div class="fc-grid">${keys.filter(k => (FR.SPECIES[k].group || 'Other') === gname).map(k => `<div class="fc-slot" data-has="${cardOf(k) ? 1 : 0}">${FR.cardHTML(k, cardOf(k))}</div>`).join('')}</div></div>`).join('')}</div>
        ${got ? '' : `<div class="empty" style="margin-top:24px">${ic('camera')}<b>Your first card is one find away</b>Record a fungus. When a reviewer verifies it, its card lands here. <a href="#record">Record a find</a></div>`}
      </div></section>${FR.footer()}`;
    $$('.fc-filter button').forEach(b => b.onclick = () => {
      show = b.dataset.f; $$('.fc-filter button').forEach(x => x.setAttribute('aria-selected', x === b));
      $$('.fc-slot').forEach(s => s.hidden = show === 'got' ? s.dataset.has !== '1' : show === 'missing' ? s.dataset.has === '1' : false);
      $$('.fc-group').forEach(g => g.hidden = ![...g.querySelectorAll('.fc-slot')].some(s => !s.hidden));
    });
    app.onclick = e => { const b = e.target.closest('button.fc[data-card]'); if (b) viewer(b.dataset.card, data.cards.map(c => c.key)); };
    $$('button.fc', app).forEach(el => { if (matchMedia('(hover: hover)').matches) FR.wireTilt(el); });
    if (fresh.length) reveal(fresh);
  };

  /* New cards arrive face down; tap each to turn it over. */
  function reveal(fresh) {
    let i = 0;
    const shell = document.createElement('div'); shell.className = 'fc-stage'; shell.setAttribute('role', 'dialog'); shell.setAttribute('aria-modal', 'true'); shell.setAttribute('aria-label', 'New cards');
    const step = () => {
      const c = fresh[i], s = FR.SPECIES[c.key] || {};
      shell.innerHTML = `<div class="fc-stage-in"><p class="fc-stage-k">${fresh.length > 1 ? `New card ${i + 1} of ${fresh.length}` : 'New card'}</p>
        <div class="fc-deal">${FR.cardHTML(c.key, c, { big: true, back: true }).replace('fc big', 'fc big facedown')}</div>
        <p class="fc-stage-h" id="fsH">Tap to turn it over</p>
        <div class="row fc-stage-b"><button class="btn btn-ochre" type="button" id="fsGo">${ic('spark', 2)}Reveal</button><button class="btn btn-ghost on-dark" type="button" id="fsSkip">${fresh.length > 1 ? 'Reveal all later' : 'Later'}</button></div></div>`;
      const card = shell.querySelector('.fc.big'), go = shell.querySelector('#fsGo');
      const turn = () => {
        if (card.classList.contains('revealed')) { i++; if (i < fresh.length) step(); else close(); return; }
        card.classList.remove('facedown', 'flipped'); card.classList.add('revealed');
        shell.querySelector('#fsH').innerHTML = `<b>${esc(genus(s))}</b> · ${esc((TIER[c.tier] || TIER.common)[0])}`;
        go.innerHTML = i + 1 < fresh.length ? `Next card ${ic('ar', 2)}` : `Add to binder ${ic('check', 2)}`;
        FR.api('/me/cards/seen', { method: 'POST', body: { species: [c.key] } }).catch(() => { });
        const b = document.querySelector(`button.fc[data-card="${c.key}"]`); if (b) b.classList.remove('new');
        FR.wireTilt(card);
      };
      card.onclick = turn; go.onclick = turn; shell.querySelector('#fsSkip').onclick = close; go.focus();
    };
    const close = () => { shell.classList.add('out'); setTimeout(() => shell.remove(), 260); document.removeEventListener('keydown', key); removeEventListener('hashchange', close); };
    const key = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key); addEventListener('hashchange', close);
    document.body.appendChild(shell); step();
  }

  /* The card up close: tilt, flip, pin to showcase, share. */
  function viewer(k, list, opts = {}) {
    let idx = list.indexOf(k), stop = () => { };
    const shell = document.createElement('div'); shell.className = 'fc-stage view'; shell.setAttribute('role', 'dialog'); shell.setAttribute('aria-modal', 'true');
    const draw = () => {
      stop(); const key = list[idx], c = opts.cards ? opts.cards.find(x => x.key === key) : cardOf(key), s = FR.SPECIES[key] || {};
      const pinned = !opts.readOnly && data.showcase.includes(key);
      shell.setAttribute('aria-label', genus(s) + ' card');
      shell.innerHTML = `<div class="fc-stage-in"><button class="fc-x" type="button" aria-label="Close">${ic('x', 2)}</button>
        ${list.length > 1 ? `<button class="fc-nav prev" type="button" aria-label="Previous card">${ic('al', 2)}</button><button class="fc-nav next" type="button" aria-label="Next card">${ic('ar', 2)}</button>` : ''}
        <div class="fc-deal">${FR.cardHTML(key, c, { big: true })}</div>
        <p class="fc-stage-h">Tap the card to turn it over${matchMedia('(pointer: coarse)').matches ? ', tilt your phone to catch the light' : ''}</p>
        <div class="row fc-stage-b"><button class="btn btn-line on-dark" type="button" data-a="flip">${ic('refresh', 2)}Turn over</button>
          ${opts.readOnly ? '' : `<button class="btn btn-line on-dark" type="button" data-a="pin" aria-pressed="${pinned}">${ic('star', 2)}${pinned ? 'In showcase' : 'Add to showcase'}</button>`}
          <button class="btn btn-ochre" type="button" data-a="share">${ic('share', 2)}Share</button>
          <a class="btn btn-ghost on-dark" href="#sp-${esc(key)}">${ic('book', 2)}Species page</a></div></div>`;
      const card = shell.querySelector('.fc.big');
      card.onclick = () => card.classList.toggle('flipped');
      stop = FR.wireTilt(card);
      shell.querySelector('[data-a=flip]').onclick = () => card.classList.toggle('flipped');
      shell.querySelector('[data-a=share]').onclick = e => share(key, c, e.currentTarget);
      const pin = shell.querySelector('[data-a=pin]');
      if (pin) pin.onclick = async () => {
        const next = pinned ? data.showcase.filter(x => x !== key) : [...data.showcase, key];
        if (next.length > 6) { FR.toast('Your showcase holds 6 cards. Take one out first.', 'alert'); return; }
        try { data.showcase = (await FR.api('/me/showcase', { method: 'PUT', body: { species: next } })).showcase; FR.toast(pinned ? 'Taken out of your showcase' : 'Added to your showcase', 'check'); draw(); opts.onChange && opts.onChange(); } catch (x) { FR.toast(x.message, 'alert'); }
      };
      shell.querySelector('.fc-x').onclick = close;
      const prev = shell.querySelector('.prev'), next = shell.querySelector('.next');
      if (prev) { prev.onclick = () => { idx = (idx - 1 + list.length) % list.length; draw(); }; next.onclick = () => { idx = (idx + 1) % list.length; draw(); }; }
      // swipe between cards on phones
      let sx = null; card.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
      card.addEventListener('touchend', e => { if (sx == null || list.length < 2) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) { idx = (idx + (dx < 0 ? 1 : -1) + list.length) % list.length; draw(); } });
    };
    const close = (e) => { stop(); shell.classList.add('out'); setTimeout(() => shell.remove(), 260); document.removeEventListener('keydown', keys); removeEventListener('hashchange', close); if (!e && !opts.readOnly && location.hash === '#cards') V.cards($('#app')); };
    const keys = e => { if (e.key === 'Escape') close(); if (list.length > 1 && e.key === 'ArrowRight') { idx = (idx + 1) % list.length; draw(); } if (list.length > 1 && e.key === 'ArrowLeft') { idx = (idx - 1 + list.length) % list.length; draw(); } };
    document.addEventListener('keydown', keys); addEventListener('hashchange', close);
    shell.addEventListener('click', e => { if (e.target === shell) close(); });
    document.body.appendChild(shell); draw(); shell.querySelector('.fc-x').focus();
  }
  FR.cardViewer = viewer;

  /* Share: the card drawn as a picture, sent to the share sheet or saved. */
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function cardPNG(k, c) {
    const s = FR.SPECIES[k] || {}, g = grp(s), W = 750, H = 1050, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), FRAME = { bracket: '#6b4a2e', gilled: '#24503a', jelly: '#a8661c', cup: '#a3432a', flask: '#2c2f2c', other: '#4d6b3a' }[g[0]] || '#4d6b3a';
    const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
    x.fillStyle = '#0e2619'; x.fillRect(0, 0, W, H);
    rr(30, 30, W - 60, H - 60, 36); x.fillStyle = FRAME; x.fill();
    rr(48, 48, W - 96, H - 96, 26); x.fillStyle = '#f4efe2'; x.fill();
    try { await document.fonts.ready; } catch (e) { }
    x.fillStyle = '#5d6b5f'; x.font = '500 26px "Glacial Indifference", sans-serif'; x.textBaseline = 'top';
    x.fillText('No. ' + numOf(k), 80, 74); x.textAlign = 'right'; x.fillText(g[1], W - 80, 74); x.textAlign = 'left';
    const img = await loadImg(FR.spImg(s)); const aw = W - 160, ah = 470, sc = Math.max(aw / img.width, ah / img.height);
    x.save(); rr(80, 120, aw, ah, 18); x.clip(); x.drawImage(img, 80 + (aw - img.width * sc) / 2, 120 + (ah - img.height * sc) / 2, img.width * sc, img.height * sc); x.restore();
    x.fillStyle = '#132019'; x.font = 'italic 500 64px "Nourd", serif'; x.fillText(genus(s), 80, 625);
    x.fillStyle = '#4a564c'; x.font = '400 30px "Glacial Indifference", sans-serif'; x.fillText(s.common || '', 80, 705);
    const t = TIER[c.tier] || TIER.common;
    for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(92 + i * 30, 790, 10, 0, 7); x.fillStyle = i < t[1] ? '#c98a2b' : '#d9d2c0'; x.fill(); }
    x.fillStyle = '#132019'; x.font = '500 28px "Glacial Indifference", sans-serif'; x.fillText(t[0], 225, 774);
    const st = stampList(c).slice(0, 3); x.font = '400 24px "Glacial Indifference", sans-serif'; x.fillStyle = '#4a564c';
    st.forEach((s2, i) => x.fillText('• ' + s2[1], 80, 836 + i * 34));
    x.fillStyle = '#132019'; x.font = '600 26px "Glacial Indifference", sans-serif'; x.fillText(`Found ${c.count}×`, 80, 952);
    x.textAlign = 'right'; x.fillStyle = '#5d6b5f'; x.fillText('fungalroots.com', W - 80, 952);
    return new Promise(ok => cv.toBlob(ok, 'image/png'));
  }
  async function share(k, c, btn) {
    btn.disabled = true;
    try {
      const blob = await cardPNG(k, c), name = `fungal-roots-${k}-card.png`, file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: genus(FR.SPECIES[k] || {}) + ' · Fungal Roots', text: 'My field card from Fungal Roots Sri Lanka' }); } catch (e) { } }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); FR.toast('Card image saved', 'check'); }
    } catch (e) { FR.toast('Could not make the image. Try again.', 'alert'); }
    btn.disabled = false;
  }

  /* A recorder's public page: their showcase. */
  V.recorder = async (app, handle) => {
    FR.title = 'Recorder';
    app.innerHTML = `<section class="page-top grain paper"><div class="wrap"><div class="shimmer" style="height:200px"></div></div></section>`;
    let r; try { r = await FR.api('/recorders/' + encodeURIComponent(handle)); } catch (e) { app.innerHTML = `<div class="wrap page-top"><div class="empty">${ic('user')}<b>Recorder not found</b>This page is private or no longer exists. <a href="#explore">Back to the map</a></div></div>${FR.footer()}`; return; }
    FR.title = r.name;
    const cards = r.showcase;
    app.innerHTML = `<section class="page-top grain paper fc-head"><div class="wrap">
        <div class="fc-title"><div><span class="fc-kick">Recorder since ${r.since}</span><h1>${esc(r.name)}</h1><p class="lede">${r.species} species collected from ${r.verified} verified find${r.verified === 1 ? '' : 's'}.</p></div></div>
        ${cards.length ? `<div class="fc-showcase"><h2>Showcase</h2><div class="fc-row">${cards.map(c => FR.cardHTML(c.key, c)).join('')}</div></div>` : `<div class="empty">${ic('star')}<b>No cards in the showcase yet</b></div>`}
      </div></section>${FR.footer()}`;
    app.onclick = e => { const b = e.target.closest('button.fc[data-card]'); if (b) viewer(b.dataset.card, cards.map(c => c.key), { readOnly: true, cards }); };
    $$('button.fc', app).forEach(el => { if (matchMedia('(hover: hover)').matches) FR.wireTilt(el); });
  };
})(window.FR);
