/* Fungal Roots — explore gallery, lightbox and quick check ("is this a real fungus?") */
(function (FR) {
  const { ic, esc, $, $$ } = FR;

  /* ---------- checks: staff decisions + community votes ---------- */
  FR.st.checks = FR.st.checks || {};
  const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // sample community tallies so the UI has something to show (clearly marked as sample)
  FR.tally = o => {
    const h = hash(o.id); const t = { yes: 4 + h % 11, unsure: h % 3, no: (h >> 3) % 2 };
    const mine = FR.st.checks[o.id]; if (mine) t[mine]++;
    t.total = t.yes + t.unsure + t.no; t.pct = Math.round(t.yes / t.total * 100); return t;
  };
  FR.ovSet = (id, patch, log) => { const cur = FR.st.ov[id] || {}; const audit = (cur.audit || []).concat(log ? [{ t: FR.nowStamp(), by: FR.myName(), a: log }] : []); FR.st.ov[id] = Object.assign({}, cur, patch, { audit }); FR.save(); };
  FR.record = (o, v) => {
    FR.st.checks[o.id] = v;
    if (FR.st.role === 'staff') {
      if (v === 'no') FR.ovSet(o.id, { status: 'rejected', fungus: 'no' }, 'Marked as not a fungus (quick check)');
      else if (v === 'yes') FR.ovSet(o.id, { fungus: 'yes', status: o.status === 'rejected' ? 'review' : o.status }, 'Confirmed it is a fungus (quick check)');
    }
    FR.save();
  };
  const checkable = o => ['ai', 'review', 'evidence', 'rejected'].includes(o.status);
  const staff = () => FR.st.role === 'staff';

  /* ---------- gallery grid ---------- */
  let G = { list: [], tab: 'all', el: null };
  const card = (o, i) => {
    const t = FR.tally(o); const mine = FR.st.checks[o.id];
    return `<button class="gcard" data-i="${i}" style="--i:${Math.min(i, 12)}" aria-label="Open ${esc(FR.dispName(o))}, ${esc(o.place)}">
      <span class="gimg"><img src="${esc(FR.thumb(o))}" alt="" loading="lazy">${FR.chip(o.status)}${mine ? `<span class="gmine ${mine}">${ic(mine === 'yes' ? 'check' : mine === 'no' ? 'x' : 'info', 2.4)}</span>` : ''}</span>
      <span class="gbody"><b>${esc(FR.dispName(o))}</b><span class="small">${esc(o.place)} · ${FR.fmtShort(o.date)} ${o.date.slice(0, 4)}</span>
      ${checkable(o) ? `<span class="gt"><span class="gtbar"><i style="width:${t.pct}%"></i></span><span>${t.pct}% say real fungus</span></span>` : ''}</span></button>`;
  };
  FR.gallery = {
    mount(el) { G.el = el; },
    render(list) {
      if (!G.el) return;
      G.all = list;
      const need = list.filter(o => checkable(o) && !FR.st.checks[o.id]);
      const tabs = [['all', 'All', list.length], ['check', 'Needs a check', list.filter(checkable).length], ['verified', 'Verified', list.filter(o => o.status === 'verified').length]];
      G.list = list.filter(o => G.tab === 'all' || (G.tab === 'check' ? checkable(o) : o.status === 'verified'));
      G.el.innerHTML = `<div class="gv-head"><div><h2>Gallery</h2><p class="small">${G.list.length} photo${G.list.length === 1 ? '' : 's'} · tap one to open it. <span class="demo">Sample data</span></p></div>
        <div class="gv-act"><div class="seg" role="group" aria-label="Show">${tabs.map(t => `<button aria-pressed="${G.tab === t[0]}" data-t="${t[0]}">${t[1]} <span class="num" style="opacity:.6">${t[2]}</span></button>`).join('')}</div>
        <button class="btn btn-ochre" id="qcB" ${need.length ? '' : 'disabled'}>${ic('cards', 2)}${need.length ? `Quick check <span class="num">(${need.length})</span>` : 'All checked'}</button></div></div>
        ${G.list.length ? `<div class="gv-grid">${G.list.map(card).join('')}</div>` : `<div class="empty">${ic('image')}<b>No photos here</b>Try another tab or clear the filters.</div>`}`;
      $$('.gv-head .seg button', G.el).forEach(b => b.onclick = () => { G.tab = b.dataset.t; FR.gallery.render(G.all); });
      $$('.gcard', G.el).forEach(b => b.onclick = () => lightbox(G.list, +b.dataset.i));
      $('#qcB', G.el).onclick = () => quick(need);
    }
  };

  /* ---------- shared overlay ---------- */
  const overlay = () => {
    let x = $('#lbx'); if (!x) { x = document.createElement('div'); x.id = 'lbx'; x.className = 'lbx'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); document.body.appendChild(x); }
    return x;
  };
  let keyH = null;
  const close = () => { const x = $('#lbx'); if (x) x.remove(); if (keyH) document.removeEventListener('keydown', keyH); keyH = null; document.body.classList.remove('lbx-open'); if (G.all) FR.gallery.render(G.all); };
  const swipe = (el, onL, onR) => { let x0 = null; el.addEventListener('pointerdown', e => x0 = e.clientX); el.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) (dx < 0 ? onL : onR)(); }); };
  const voteBtns = (o, big) => {
    const mine = FR.st.checks[o.id]; const L = staff() ? { yes: 'Confirm fungus', no: 'Not a fungus', unsure: 'Not sure' } : { yes: 'Real fungus', no: 'Not a fungus', unsure: 'Not sure' };
    return `<div class="votes${big ? ' big' : ''}" role="group" aria-label="Is this a real fungus?">
      <button class="v-no" data-v="no" aria-pressed="${mine === 'no'}">${ic('x', 2.4)}<span>${L.no}</span>${big ? '<kbd>←</kbd>' : ''}</button>
      <button class="v-un" data-v="unsure" aria-pressed="${mine === 'unsure'}">${ic('info', 2)}<span>${L.unsure}</span>${big ? '<kbd>↓</kbd>' : ''}</button>
      <button class="v-yes" data-v="yes" aria-pressed="${mine === 'yes'}">${ic('check', 2.4)}<span>${L.yes}</span>${big ? '<kbd>→</kbd>' : ''}</button></div>`;
  };


  /* ---------- zoom: pinch, wheel, double-tap, drag to pan ---------- */
  FR.zoomable = (stage, img, o) => {
    o = o || {}; const MAX = o.max || 5; let sc = 1, tx = 0, ty = 0; const pts = new Map(); let pinch = null, pan = null, lastTap = 0;
    const apply = (anim) => { img.style.transition = anim ? 'transform .22s var(--ease-out)' : 'none'; img.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; stage.classList.toggle('zoomed', sc > 1.01); stage.dispatchEvent(new CustomEvent('zoomchange', { detail: sc })); };
    const limit = () => { const w = img.offsetWidth * sc, h = img.offsetHeight * sc, lx = Math.max(0, (w - stage.clientWidth) / 2), ly = Math.max(0, (h - stage.clientHeight) / 2); tx = Math.min(lx, Math.max(-lx, tx)); ty = Math.min(ly, Math.max(-ly, ty)); };
    const zoomAt = (ns, cx, cy, anim) => { ns = Math.min(MAX, Math.max(1, ns)); const r = stage.getBoundingClientRect(); const px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2); tx = px - (px - tx) * (ns / sc); ty = py - (py - ty) * (ns / sc); sc = ns; if (sc <= 1.01) { sc = 1; tx = ty = 0; } limit(); apply(anim); };
    const reset = (anim) => { sc = 1; tx = ty = 0; apply(anim); };
    stage.style.touchAction = 'none';
    stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(sc * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY); }, { passive: false });
    stage.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: sc }; pan = null; }
      else { pan = { x: e.clientX, y: e.clientY, tx, ty, moved: false }; const now = Date.now(); if (now - lastTap < 300) { sc > 1.01 ? reset(true) : zoomAt(2.6, e.clientX, e.clientY, true); lastTap = 0; } else lastTap = now; }
    });
    stage.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size >= 2) { const [a, b] = [...pts.values()]; zoomAt(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2); }
      else if (pan && sc > 1.01) { tx = pan.tx + e.clientX - pan.x; ty = pan.ty + e.clientY - pan.y; limit(); apply(); }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) pan = null; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    return { zoomIn: () => { const r = stage.getBoundingClientRect(); zoomAt(sc * 1.6, r.left + r.width / 2, r.top + r.height / 2, true); }, zoomOut: () => { const r = stage.getBoundingClientRect(); zoomAt(sc / 1.6, r.left + r.width / 2, r.top + r.height / 2, true); }, reset: () => reset(true), scale: () => sc, state: () => ({ sc, tx, ty }) };
  };
  /* Simple full-screen photo viewer used wherever a photo should open large. */
  FR.zoomView = (list, i) => {
    i = i || 0; let z = null;
    const x = document.createElement('div'); x.className = 'zv'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); x.setAttribute('aria-label', 'Photo viewer');
    document.body.appendChild(x); document.body.classList.add('lbx-open');
    const close = () => { document.removeEventListener('keydown', key); x.classList.add('out'); document.body.classList.remove('lbx-open'); setTimeout(() => x.remove(), 160); };
    const draw = () => {
      x.innerHTML = `<div class="zv-stage" id="zvS"><img class="zv-img" src="${esc(list[i].src)}" alt="${esc(list[i].label || 'Photo')}" draggable="false"></div>
        <div class="zv-top"><span class="zv-cap">${esc(list[i].label || '')}${list.length > 1 ? ` <span class="num">${i + 1} / ${list.length}</span>` : ''}</span><button class="zv-b" id="zvX" aria-label="Close">${ic('x', 2)}</button></div>
        <div class="zv-ctl"><button class="zv-b" id="zvM" aria-label="Zoom out">${ic('minus', 2)}</button><button class="zv-b" id="zvP" aria-label="Zoom in">${ic('add', 2)}</button>${list.length > 1 ? `<button class="zv-b" id="zvL" aria-label="Previous photo">${ic('cl', 2)}</button><button class="zv-b" id="zvR" aria-label="Next photo">${ic('cr', 2)}</button>` : ''}</div>
        <p class="zv-hint">Pinch or double-tap to zoom. Drag to move.</p>`;
      z = FR.zoomable($('#zvS', x), $('.zv-img', x));
      $('#zvX', x).onclick = close; $('#zvP', x).onclick = z.zoomIn; $('#zvM', x).onclick = z.zoomOut;
      if (list.length > 1) { $('#zvL', x).onclick = () => { i = (i - 1 + list.length) % list.length; draw(); }; $('#zvR', x).onclick = () => { i = (i + 1) % list.length; draw(); }; }
      $('#zvS', x).addEventListener('click', e => { const r = $('.zv-img', x).getBoundingClientRect(); const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; if (outside && z.scale() <= 1.01) close(); });
      const h = $('.zv-hint', x); setTimeout(() => h && h.classList.add('gone'), 2600);
    };
    const key = e => { if (e.key === 'Escape') close(); if (e.key === '+' || e.key === '=') z && z.zoomIn(); if (e.key === '-') z && z.zoomOut(); if (e.key === 'ArrowRight' && list.length > 1) { i = (i + 1) % list.length; draw(); } if (e.key === 'ArrowLeft' && list.length > 1) { i = (i - 1 + list.length) % list.length; draw(); } };
    document.addEventListener('keydown', key); draw(); setTimeout(() => $('#zvX', x) && $('#zvX', x).focus(), 50);
  };

  /* ---------- lightbox ---------- */
  function lightbox(list, i) {
    const x = overlay(); document.body.classList.add('lbx-open');
    const draw = () => {
      const o = FR.get(list[i].id) || list[i]; const t = FR.tally(o); const s = FR.SPECIES[o.status === 'verified' ? o.sp : (o.ai || [])[0]] || {};
      x.innerHTML = `<div class="lb-stage"><img class="lb-bg" src="${esc(FR.thumb(o))}" alt=""><img class="lb-img fade-in" src="${esc(FR.thumb(o))}" alt="${esc(FR.dispName(o))}, ${esc(o.place)}">
          <button class="lb-nav l" id="lbP" aria-label="Previous photo">${ic('cl', 2)}</button><button class="lb-nav r" id="lbN" aria-label="Next photo">${ic('cr', 2)}</button>
          <span class="lb-count num">${i + 1} / ${list.length}</span><div class="lb-zoom"><button class="zv-b" id="lbZm" aria-label="Zoom out">${ic('minus', 2)}</button><button class="zv-b" id="lbZp" aria-label="Zoom in">${ic('add', 2)}</button></div></div>
        <aside class="lb-side">
          <div class="row" style="justify-content:space-between"><span>${FR.chip(o.status)}</span><button class="ibtn lb-x" id="lbX" aria-label="Close">${ic('x')}</button></div>
          <h2 class="taxon">${esc(FR.dispName(o))}</h2><p class="small" style="margin:4px 0 0">${esc(s.common || '')}</p>
          <dl class="facts" style="margin:18px 0">
            <div>${ic('pin')}<dt>Where</dt><dd>${esc(o.place)}, ${esc(o.district)}</dd></div>
            <div>${ic('cal')}<dt>When</dt><dd>${FR.fmtD(o.date)}</dd></div>
            <div>${ic('tree')}<dt>Habitat</dt><dd>${esc(o.habitat)}</dd></div>
            <div>${ic(FR.SUB_IC[o.substrate] || 'log')}<dt>Growing on</dt><dd>${esc(o.substrate)}</dd></div>
          </dl>
          ${checkable(o) ? `<div class="lb-check"><b>Is this a real fungus?</b><p class="small">${staff() ? 'Your answer is recorded as a reviewer decision.' : 'Add your check. The review team makes the final call.'}</p>${voteBtns(o)}
            <div class="gt" style="margin-top:12px"><span class="gtbar"><i style="width:${t.pct}%"></i></span><span>${t.pct}% of ${t.total} checks say real fungus <span class="demo">Sample</span></span></div></div>`
          : `<div class="notice">${ic('shield')}${o.status === 'verified' ? 'Confirmed by the review team. No check needed.' : 'Not open for checks.'}</div>`}
          <div class="row" style="margin-top:18px"><a class="btn btn-forest" href="#obs-${o.id}">${ic('ar')}Open full record</a>${staff() && checkable(o) ? `<a class="btn btn-line" href="#rv-${o.id}">${ic('shield')}Review</a>` : ''}</div>
          <p class="small" style="margin-top:14px">Use ← → to move between photos.</p>
        </aside>`;
      $('#lbX').onclick = close; $('#lbP').onclick = () => go(-1); $('#lbN').onclick = () => go(1);
      $$('.votes button', x).forEach(b => b.onclick = () => { FR.record(o, b.dataset.v); FR.toast(b.dataset.v === 'yes' ? (staff() ? 'Confirmed as a fungus' : 'Thanks — check added') : b.dataset.v === 'no' ? (staff() ? 'Marked not a fungus. Hidden from the public map.' : 'Thanks — flagged for the review team') : 'Marked not sure', b.dataset.v === 'no' ? 'x' : 'check'); draw(); });
      x.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
      const stg = $('.lb-stage', x), zz = FR.zoomable(stg, $('.lb-img', x));
      $('#lbZp').onclick = zz.zoomIn; $('#lbZm').onclick = zz.zoomOut;
      swipe(stg, () => { if (zz.scale() <= 1.01) go(1); }, () => { if (zz.scale() <= 1.01) go(-1); });
    };
    const go = d => { i = (i + d + list.length) % list.length; draw(); };
    if (keyH) document.removeEventListener('keydown', keyH);
    keyH = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', keyH);
    draw(); setTimeout(() => $('#lbX') && $('#lbX').focus(), 50);
  }

  /* ---------- quick check: one photo at a time, swipe or tap ---------- */
  function quick(queue) {
    if (!queue.length) return;
    const x = overlay(); document.body.classList.add('lbx-open');
    let i = 0; const res = { yes: 0, no: 0, unsure: 0 };
    const draw = () => {
      if (i >= queue.length) {
        x.innerHTML = `<div class="qc-done fade-in"><div class="burst" aria-hidden="true"><i>${ic('check', 2.6)}</i></div><h2>All ${queue.length} checked</h2>
          <div class="qc-sum"><div><b class="num">${res.yes}</b><span>real fungus</span></div><div><b class="num">${res.unsure}</b><span>not sure</span></div><div><b class="num">${res.no}</b><span>not a fungus</span></div></div>
          <p class="lede" style="text-align:center;margin:0 auto 22px">${staff() ? 'Your decisions are in each record’s audit trail. Anything marked “not a fungus” is hidden from the public map.' : 'Thanks. The review team sees your checks next to each record.'}</p>
          <button class="btn btn-ochre" id="qcX">Back to gallery</button></div>`;
        $('#qcX').onclick = close; $('#qcX').focus(); return;
      }
      const o = queue[i]; const s = FR.SPECIES[(o.ai || [])[0]] || {};
      x.innerHTML = `<div class="qc">
        <div class="qc-top"><div><b>Quick check</b><span class="small" style="color:inherit;opacity:.7">${staff() ? 'Reviewer decisions' : 'Community check'}</span></div><span class="num qc-n">${i + 1} of ${queue.length}</span><button class="ibtn lb-x" id="qcClose" aria-label="Close quick check">${ic('x')}</button></div>
        <div class="qc-prog"><i style="width:${i / queue.length * 100}%"></i></div>
        <div class="qc-card" id="qcc"><img src="${esc(FR.thumb(o))}" alt="Photo to check, from ${esc(o.place)}" draggable="false">
          <span class="qc-stamp yes">${ic('check', 3)}Fungus</span><span class="qc-stamp no">${ic('x', 3)}Not a fungus</span>
          <div class="qc-meta"><span>${FR.chip(o.status)}</span><b class="taxon">${esc(s.name ? 'AI thinks: ' + s.name : 'Unidentified')}</b><span>${esc(o.place)}, ${esc(o.district)} · ${FR.fmtShort(o.date)} ${o.date.slice(0, 4)}</span></div></div>
        <p class="qc-q">Is this a real fungus?</p>
        ${voteBtns(o, true)}
        <p class="small qc-hint">${matchMedia('(pointer:coarse)').matches ? 'Swipe right for fungus, left for not a fungus, or tap a button.' : 'Drag the photo right for fungus, left for not a fungus. Or use the arrow keys.'}</p></div>`;
      $('#qcClose').onclick = close;
      $$('.votes button', x).forEach(b => b.onclick = () => decide(b.dataset.v));
      // drag to swipe
      const c = $('#qcc'); let sx = null, dx = 0;
      c.addEventListener('pointerdown', e => { sx = e.clientX; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; });
      c.addEventListener('pointermove', e => { if (sx == null) return; dx = e.clientX - sx; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.classList.toggle('lean-yes', dx > 40); c.classList.toggle('lean-no', dx < -40); });
      c.addEventListener('pointerup', () => { if (sx == null) return; sx = null; c.style.transition = ''; if (dx > 110) decide('yes'); else if (dx < -110) decide('no'); else { c.style.transform = ''; c.classList.remove('lean-yes', 'lean-no'); } dx = 0; });
    };
    const decide = v => {
      const o = queue[i]; FR.record(o, v); res[v]++;
      const c = $('#qcc'); if (c) { c.style.transition = 'transform .32s var(--ease-in), opacity .32s'; c.style.transform = v === 'yes' ? 'translateX(130%) rotate(18deg)' : v === 'no' ? 'translateX(-130%) rotate(-18deg)' : 'translateY(40%) scale(.9)'; c.style.opacity = '0'; c.classList.add('lean-' + (v === 'unsure' ? 'x' : v)); }
      i++; setTimeout(draw, 300);
    };
    if (keyH) document.removeEventListener('keydown', keyH);
    keyH = e => { if (e.key === 'Escape') close(); if (i >= queue.length) return; if (e.key === 'ArrowRight') decide('yes'); if (e.key === 'ArrowLeft') decide('no'); if (e.key === 'ArrowDown') { e.preventDefault(); decide('unsure'); } };
    document.addEventListener('keydown', keyH);
    draw();
  }
})(window.FR);
