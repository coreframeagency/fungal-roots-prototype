/* Fungal Roots — site editor for admins.
   Turn it on from the account menu, then click any text or page photo on the public and recorder pages.
   Text changes are saved per language and shown to everyone at once. Nothing on the page is followed
   while editing, so links and buttons can be edited too. */
(function (FR) {
  const { esc, ic } = FR;
  const base = {}; // built-in Sinhala and Tamil wording, loaded once when needed
  const loadBase = async l => { if (base[l]) return base[l]; try { base[l] = (await (await fetch(`data/i18n/${l}.json`, { cache: 'no-cache' })).json()).strings || {}; } catch (e) { base[l] = {}; } return base[l]; };
  const LN = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']];
  let on = false;

  const bar = () => {
    let b = document.getElementById('edbar');
    if (!b) {
      b = document.createElement('div'); b.id = 'edbar'; b.className = 'edbar';
      b.innerHTML = `<span class="ed-dot"></span><span><b>Editing the site.</b> Click any text or page photo to change it.</span><button type="button" class="btn btn-ochre btn-sm" id="edDone">${ic('check', 2)}Done</button>`;
      document.body.appendChild(b); b.querySelector('#edDone').onclick = () => FR.editSite(false);
    }
    return b;
  };
  FR.editSite = v => {
    if (v && !FR.isAdmin) return;
    on = !!v; document.body.classList.toggle('editing', on);
    if (on) { bar(); FR.toast('Click any text or page photo to change it', 'edit'); if (!FR.isPublicRoute()) location.hash = 'home'; }
    else { const b = document.getElementById('edbar'); if (b) b.remove(); }
  };

  // the text node under the pointer, or the first text in the element clicked
  const textAt = e => {
    let n = null;
    if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(e.clientX, e.clientY); n = r && r.startContainer; }
    else if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(e.clientX, e.clientY); n = p && p.offsetNode; }
    if (!n || n.nodeType !== 3 || !n.nodeValue.trim() || !e.target.contains(n)) {
      // no words under the pointer: take the first words of a small element, never of a whole section
      n = null;
      if (!e.target.querySelector('img[data-slot]') && (e.target.textContent || '').trim().length < 400) {
        const w = document.createTreeWalker(e.target, NodeFilter.SHOW_TEXT); let t;
        while ((t = w.nextNode())) if (t.nodeValue.trim()) { n = t; break; }
      }
    }
    return n && !FR.skipText(n.parentElement) ? n : null;
  };

  const editText = async node => {
    const key = FR.origText(node), cur = (FR.custom.text || {});
    const [si, ta] = await Promise.all([loadBase('si'), loadBase('ta')]);
    const def = { en: key, si: si[key] || '', ta: ta[key] || '' };
    const val = l => (cur[l] || {})[key] || def[l];
    const long = key.length > 70;
    FR.dialog(`<h3 style="margin:0 0 4px">Change this text</h3><p class="small" style="margin:0 0 16px;color:var(--muted)">It changes everywhere these exact words appear on the site.</p>
      ${LN.map(([l, n]) => `<label class="ed-f"><span>${n}${(cur[l] || {})[key] ? '<em>changed</em>' : ''}</span>${long ? `<textarea id="ed_${l}" rows="4" lang="${l}">${esc(val(l))}</textarea>` : `<input id="ed_${l}" lang="${l}" value="${esc(val(l))}">`}</label>`).join('')}
      <p class="small" style="color:var(--muted);margin:4px 0 0">Leave Sinhala or Tamil empty to show the English there.</p>
      <div class="row" style="justify-content:space-between;gap:8px;margin-top:16px;flex-wrap:wrap"><button class="btn btn-line btn-sm" id="edReset" ${LN.some(([l]) => (cur[l] || {})[key]) ? '' : 'disabled'}>${ic('refresh', 2)}Back to the original</button>
        <span class="row" style="gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="edSave">Save</button></span></div>`, box => {
      const save = async reset => {
        const b = box.querySelector('#edSave'); b.disabled = true;
        try {
          for (const [l] of LN) {
            const v = reset ? '' : box.querySelector('#ed_' + l).value.replace(/\s+/g, ' ').trim();
            const changed = v && v !== def[l];
            const had = !!(cur[l] || {})[key];
            if (!changed && !had) continue;
            if (changed && had && cur[l][key] === v) continue;
            const r = await FR.api('/admin/site-text', { method: 'PUT', body: { lang: l, key, value: changed ? v : '' } });
            FR.custom.text = r.text; FR.setCustom(l, key, changed ? v : null);
          }
          FR.closeDlg(); FR.toast(reset ? 'Back to the original wording' : 'Saved for everyone');
        } catch (x) { b.disabled = false; FR.toast(x.message); }
      };
      box.querySelector('#edSave').onclick = () => save(false);
      box.querySelector('#edReset').onclick = () => save(true);
    });
  };

  const editPhoto = img => {
    const slot = img.dataset.slot, slots = FR.custom.slots || {}, has = !!(FR.custom.images || {})[slot];
    FR.dialog(`<h3 style="margin:0 0 4px">Change this photo</h3><p class="small" style="margin:0 0 16px;color:var(--muted)">${esc(slots[slot] || slot)}. Use a sharp photo at least 1600 pixels wide that the client owns or may use.</p>
      <img class="ed-prev" src="${esc(img.currentSrc || img.src)}" alt="">
      <div class="row" style="justify-content:space-between;gap:8px;margin-top:16px;flex-wrap:wrap"><button class="btn btn-line btn-sm" id="edPReset" ${has ? '' : 'disabled'}>${ic('refresh', 2)}Back to the original</button>
        <span class="row" style="gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="edPick">${ic('camera', 2)}Choose a photo</button></span></div>`, box => {
      const set = async url => {
        const r = await FR.api('/admin/site-image', { method: 'PUT', body: { slot, url } }); FR.custom.images = r.images;
        document.querySelectorAll(`img[data-slot="${slot}"]`).forEach(i => { i.src = FR.slotImg(slot, i.dataset.def || i.src); });
      };
      box.querySelector('#edPReset').onclick = async () => { try { await set(null); FR.closeDlg(); FR.toast('Original photo back'); FR.route(); } catch (x) { FR.toast(x.message); } };
      box.querySelector('#edPick').onclick = async () => {
        const urls = await FR.pickImages(false); if (!urls || !urls[0]) return;
        try { await set(urls[0]); FR.toast('Photo changed for everyone'); } catch (x) { FR.toast(x.message); }
      };
    });
  };

  document.addEventListener('click', e => {
    if (!on) {
      const t = e.target.closest('[data-edit-site]'); if (t) { e.preventDefault(); FR.editSite(true); }
      return;
    }
    if (e.target.closest('#edbar,#dlg,#toast,.nav,header,.tabbar,.mnav')) return;
    if (!e.target.closest('#app,footer')) return;
    e.preventDefault(); e.stopPropagation();
    if (!FR.isPublicRoute()) { FR.toast('Admin and review screens are not edited here.'); return; }
    const img = e.target.closest('img[data-slot]') || (e.target.closest('picture,.hero,.art-hero,.ab-fig,.ab-vision,.auth .ph') || { querySelector: () => null }).querySelector('img[data-slot]');
    const n = e.target.matches('img') ? null : textAt(e);
    if (n) return editText(n);
    if (img) return editPhoto(img);
  }, true);
  addEventListener('hashchange', () => { if (on && !FR.isPublicRoute()) FR.toast('Admin and review screens are not edited here.'); });
})(window.FR);
