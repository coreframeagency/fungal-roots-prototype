/* Fungal Roots — records: everything comes from the server. Nothing here invents data.
   Drafts and offline finds wait in this browser until they are sent. */
(function (FR) {
  const CACHE = 'fr-obs-cache-v1';
  const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  const KINDS = ['top', 'underside', 'habitat'];

  /* Names: a genus the library does not know yet still gets a readable name. */
  FR.spName = k => (FR.SPECIES[k] || {}).name || (k ? cap(k) + ' sp.' : '');
  FR.idName = o => (o.sp ? FR.spName(o.sp) : 'Unidentified');
  FR.aiName = o => (o.ai && o.ai[0] ? FR.spName(o.ai[0]) : 'No suggestion');

  /* ---------- species library: built-in genera plus what admins add or change ---------- */
  FR.speciesKeys = () => Object.keys(FR.SPECIES).filter(k => !FR.SPECIES[k].hidden);
  FR.loadTaxa = async () => {
    try {
      const r = await FR.api('/taxa'); FR.TAXA = r.taxa || [];
      FR.TAXA.forEach(t => {
        const s = FR.SPECIES[t.key] || (FR.SPECIES[t.key] = { imgs: ['forest-floor'], look: [], lookalikes: [], note: '', substrate: 'Not recorded yet', habitat: 'Not recorded yet', under: 'Not recorded yet', group: 'Other', common: '' });
        s.name = t.name; if (t.common) s.common = t.common; if (t.group) s.group = t.group;
        s.sinhala = t.sinhala; s.tamil = t.tamil; s.sensitive = t.sensitive; s.hidden = t.hidden;
      });
    } catch (e) { FR.TAXA = FR.TAXA || []; }
  };

  /* ---------- loading ---------- */
  FR.dataState = { loaded: false, offline: false };
  FR.loadObs = async () => {
    try {
      const r = await FR.api('/observations');
      FR.BASE = r.observations || [];
      if (FR.me && FR.st.role !== 'staff') { // your own records include ones the public list hides, such as a rejected find
        try { const m = await FR.api('/me/observations'); const mine = m.observations || []; FR.BASE = FR.BASE.filter(x => !mine.some(y => y.id === x.id)).concat(mine); } catch (e) { }
      }
      FR.dataState = { loaded: true, offline: false };
      // The offline copy is the public view only: never cache what staff can see.
      try { if (FR.st.role === 'staff') localStorage.removeItem(CACHE); else localStorage.setItem(CACHE, JSON.stringify(FR.BASE)); } catch (e) { }
      return true;
    } catch (e) {
      try { FR.BASE = JSON.parse(localStorage.getItem(CACHE) || '[]') || []; } catch (x) { FR.BASE = []; }
      FR.dataState = { loaded: false, offline: true };
      return false;
    }
  };
  // Signing in or out changes what the server shows, so reload the records and redraw the screen.
  const applyUser = FR.applyUser;
  FR.prefs = null;
  FR.loadPrefs = async () => { if (!FR.me) { FR.prefs = null; return; } try { FR.prefs = (await FR.api('/me/prefs')).prefs; } catch (e) { } };
  FR.applyUser = u => {
    const was = FR.me && FR.me.id;
    applyUser(u);
    if (!u) { try { localStorage.removeItem(CACHE); } catch (e) { } }
    FR.loadPrefs();
    if (FR.booted && FR.loadStories) FR.loadStories();
    FR.obsReady = FR.loadObs().then(ok => {
      if (FR.booted && ((u && u.id) !== was) && !/^#(record|password|signin|ai-|sent-)/.test(location.hash)) { FR.keepScroll = true; FR.route(); }
      return ok;
    });
  };
  FR.fetchObs = async id => {
    try { const r = await FR.api('/observations/' + encodeURIComponent(id)); const o = r.observation; FR.BASE = FR.BASE.filter(x => x.id !== o.id).concat(o); o.events = r.events; return o; } catch (e) { return null; }
  };
  const put = o => { FR.BASE = FR.BASE.filter(x => x.id !== o.id).concat(o); return o; };

  /* ---------- reading ---------- */
  FR.allObs = () => FR.BASE.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  FR.get = id => FR.BASE.find(x => x.id === id) || FR.st.mine.find(x => x.id === id) || null;
  FR.photos = o => {
    if (o.photos && o.photos.length) {
      return o.photos.filter(Boolean).map((p, i) => p.src ? { src: p.src, label: p.label } : { src: FR.API_BASE + '/api/observations/' + encodeURIComponent(o.id) + '/photos/' + p.n, label: ({ top: 'Top', underside: 'Underside', habitat: 'Habitat', extra: 'Extra' })[p.kind] || 'Photo ' + (i + 1) });
    }
    // A record with no stored photo shows a plain placeholder, never another record's photo.
    return [{ src: 'img/forest-floor.jpg', label: 'No photo' }];
  };
  // Remove one of your own finds. It is hidden at once; an admin can restore it from Removed finds.
  FR.removeFind = o => new Promise(done => {
    const ver = o.status === 'verified';
    FR.dialog(`<h3>Delete ${FR.esc(o.id)}?</h3><p class="small">${ver ? 'This find is verified, so deleting it also takes it off the map, the species pages and your field cards.' : 'It comes off the map and out of the review queue.'} If you delete it by mistake, ask the team and an admin can bring it back.</p>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn btn-line" data-close>Keep it</button><button class="btn btn-rust" id="rmGo">${FR.ic('trash', 2)}Delete find</button></div>`, box => {
      box.querySelector('#rmGo').onclick = async () => { const b = box.querySelector('#rmGo'); b.disabled = true;
        try { await FR.api('/observations/' + encodeURIComponent(o.id), { method: 'DELETE' }); FR.BASE = FR.BASE.filter(x => x.id !== o.id); FR.closeDlg(); FR.toast(o.id + ' deleted', 'trash'); done(true); }
        catch (x) { b.disabled = false; FR.toast(x.message); } };
    });
  });
  FR.myObs = () => {
    const local = FR.st.mine.filter(o => o.status === 'draft' || o.status === 'queued');
    return local.concat(FR.BASE.filter(o => o.mine)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  };

  /* ---------- writing ---------- */
  const shrink = src => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => {
      let k = Math.min(1, 1600 / Math.max(im.width, im.height)), q = .82;
      for (let i = 0; i < 6; i++) {
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); // re-drawing also drops camera metadata
        const u = c.toDataURL('image/jpeg', q);
        if (u.length * .75 < 600 * 1024) return res(u);
        q -= .08; k *= .85;
      }
      rej(new Error('That photo is too large to send.'));
    };
    im.onerror = () => rej(new Error('That photo could not be read.'));
    im.src = src;
  });
  FR.uploadPhoto = async (code, src, kind) => {
    const image = await shrink(src);
    return FR.api('/observations/' + encodeURIComponent(code) + '/photos', { method: 'POST', body: { kind, image } });
  };
  /* Send a finished draft. Safe to repeat: the draft id is the retry key, so a dropped connection never makes a second record. */
  FR.submitObs = async d => {
    const r = await FR.api('/observations', { method: 'POST', body: { clientId: d.id, lat: d.lat, lon: d.lon, acc: d.acc, date: d.date, place: d.place, district: d.district, habitat: d.habitat, substrate: d.substrate, notes: d.notes, exact: d.hide === false, projectId: d.projectId || null } });
    const code = r.observation.id;
    let failed = 0;
    const have = r.observation.photos.length; // on a retry, skip the photos that already arrived
    for (let i = have; i < d.photos.length; i++) {
      const p = d.photos[i]; if (!p || !/^data:image\//.test(p.src)) continue;
      try { await FR.uploadPhoto(code, p.src, KINDS[i] || 'extra'); } catch (e) { failed++; if (e.offline) throw e; }
    }
    const o = await FR.fetchObs(code);
    return { obs: o || r.observation, failed };
  };
  /* Review actions: the server applies the rules and writes the history. */
  FR.review = async (code, patch) => {
    const r = await FR.api('/observations/' + encodeURIComponent(code) + '/review', { method: 'PATCH', body: patch });
    put(r.observation); return r.observation;
  };
  FR.removeObs = async code => { await FR.api('/observations/' + encodeURIComponent(code), { method: 'DELETE' }); FR.BASE = FR.BASE.filter(x => x.id !== code); };
  FR.identifyObs = async code => {
    const r = await FR.api('/observations/' + encodeURIComponent(code) + '/identify', { method: 'POST' });
    put(r.observation); return r;
  };

  /* Finds saved while offline are sent when the connection is back. */
  let syncing = false;
  FR.syncOutbox = () => {
    if (FR.offline() || syncing || !FR.me) return 0;
    const q = FR.st.mine.filter(o => o.status === 'queued'); if (!q.length) return 0;
    syncing = true;
    (async () => {
      let sent = 0;
      for (const o of q) {
        try {
          await FR.submitObs(o);
          FR.st.mine = FR.st.mine.filter(x => x.id !== o.id); FR.save(); sent++;
        } catch (e) { if (e.offline) break; o.syncError = e.message; FR.save(); }
      }
      syncing = false;
      if (sent) { await FR.loadObs(); FR.toast(sent + ' saved find' + (sent > 1 ? 's' : '') + ' sent for review', 'check'); if (/^#(mine|profile|explore)/.test(location.hash)) { FR.keepScroll = true; FR.route(); } }
    })();
    return q.length;
  };
})(window.FR);
