/* Fungal Roots — profile picture: choose or take a photo, move and zoom inside a circle, save a 256 px square. */
(function (FR) {
  const { esc, ic } = FR;
  const OUT = 256, BOX = 264;
  FR.avatarSrc = u => u && u.avatar ? `${FR.API_BASE}/api/users/${u.id}/avatar?v=${u.avatar}` : null;

  FR.avatarDialog = () => {
    if (!FR.me) return;
    const cur = FR.avatarSrc(FR.me);
    FR.dialog(`<h3>Profile picture</h3>
      <p class="small">Shown in the menu, next to your records and on the Users page.</p>
      <div class="av-pick" id="avPick">
        <div class="av-now">${cur ? `<img src="${esc(cur)}" alt="Your current picture">` : `<span>${esc(FR.initials(FR.me.name))}</span>`}</div>
        <div class="av-acts">
          <label class="btn btn-forest" for="avFile">${ic('image', 2)}Choose a photo</label>
          <label class="btn btn-line" for="avCam">${ic('camera', 2)}Take a photo</label>
          ${cur ? `<button type="button" class="btn btn-line" id="avRm">${ic('x', 2)}Remove</button>` : ''}
        </div>
        <input type="file" id="avFile" accept="image/*" hidden><input type="file" id="avCam" accept="image/*" capture="user" hidden>
      </div>
      <div class="av-crop" id="avCrop" hidden>
        <div class="av-stage" id="avStage"><img id="avImg" alt="" draggable="false"><i class="av-mask"></i></div>
        <p class="small av-hint">Drag to move. Pinch, scroll or double-tap to zoom.</p>
        <input type="range" id="avRange" min="1" max="4" step="0.01" value="1" aria-label="Zoom">
      </div>
      <p class="small" id="avErr" role="alert" style="color:var(--rust);min-height:20px;margin:10px 0 4px"></p>
      <div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn btn-line" data-close>Cancel</button><button type="button" class="btn btn-forest" id="avSave" hidden>Save picture</button></div>`,
    box => {
      const $ = s => box.querySelector(s); let z = null, natural = null;
      const err = t => { $('#avErr').textContent = t || ''; };
      const load = file => {
        if (!file) return; err('');
        if (!/^image\//.test(file.type)) return err('That file is not an image. Try a JPG or PNG.');
        const url = URL.createObjectURL(file), im = $('#avImg');
        im.onload = () => {
          natural = { w: im.naturalWidth, h: im.naturalHeight, el: im };
          $('#avPick').hidden = true; $('#avCrop').hidden = false; $('#avSave').hidden = false;
          z = FR.zoomable($('#avStage'), im, { max: 4 });
          $('#avStage').addEventListener('zoomchange', e => { $('#avRange').value = e.detail; });
          $('#avRange').oninput = e => { const want = +e.target.value; let guard = 0; while (guard++ < 40 && Math.abs(z.scale() - want) > .03) (z.scale() < want ? z.zoomIn : z.zoomOut)(); };
        };
        im.onerror = () => err('Could not read that photo. Try another.');
        im.src = url;
      };
      $('#avFile').onchange = e => load(e.target.files[0]); $('#avCam').onchange = e => load(e.target.files[0]);
      if ($('#avRm')) $('#avRm').onclick = async () => {
        try { await FR.api('/me/avatar', { method: 'DELETE' }); FR.me.avatar = null; FR.paintDot(); FR.toast('Picture removed', 'check'); FR.closeDlg(); } catch (x) { err(x.message); }
      };
      $('#avSave').onclick = async () => {
        if (!natural || !z) return; const btn = $('#avSave'); btn.disabled = true; btn.textContent = 'Saving';
        const { sc, tx, ty } = z.state(), f = OUT / BOX, k = Math.max(BOX / natural.w, BOX / natural.h);
        const c = document.createElement('canvas'); c.width = c.height = OUT; const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, OUT, OUT);
        g.translate(OUT / 2 + tx * f, OUT / 2 + ty * f); g.scale(sc * f * k, sc * f * k); g.drawImage(natural.el, -natural.w / 2, -natural.h / 2);
        let q = .88, data = c.toDataURL('image/jpeg', q); while (data.length > 100000 && q > .5) { q -= .1; data = c.toDataURL('image/jpeg', q); }
        try {
          const r = await FR.api('/me/avatar', { method: 'PUT', body: { image: data } });
          FR.me.avatar = r.avatar; FR.paintDot(); FR.toast('Profile picture saved', 'check'); FR.closeDlg();
        } catch (x) { err(x.message); btn.disabled = false; btn.textContent = 'Save picture'; }
      };
    });
  };
})(window.FR);
