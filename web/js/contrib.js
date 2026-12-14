/* Fungal Roots — contributor flow: sign in, record, AI, my finds, profile */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  const V = FR.views;

  /* ---------- AI service (demo) ----------
     Production: identify() POSTs photos + metadata to a server endpoint (e.g. /api/identify).
     The server holds the model key, calls the image-analysis service and returns the same shape.
     No API key ever reaches the browser. */
  const BY_SUB = { 'Fallen wood': ['trametes', 'schizophyllum', 'microporus', 'auricularia', 'lentinus', 'xylaria'], 'Living tree': ['ganoderma', 'pleurotus', 'trametes'], 'Soil': ['amanita', 'termitomyces', 'hygrocybe'], 'Leaf litter': ['hygrocybe', 'cookeina', 'xylaria'], 'Termite mound': ['termitomyces', 'lentinus'], 'Dung': ['hygrocybe', 'schizophyllum'] };
  FR.AI = {
    endpoint: '/api/identify',
    identify(o) {
      return new Promise(res => setTimeout(() => {
        let pool = (BY_SUB[o.substrate] || BY_SUB['Fallen wood']).slice();
        if (o.sampleSp) pool = [o.sampleSp].concat(pool.filter(k => k !== o.sampleSp));
        const n = (o.photos || []).filter(Boolean).length;
        const top = pool[0];
        const conf = o.sampleSp ? (n >= 3 ? 'moderate' : 'low') : 'low';
        const conf2 = o.boost ? (conf === 'low' ? 'moderate' : 'high') : conf;
        const s = FR.SPECIES[top];
        const missing = [];
        if (!o.photos || !o.photos[1]) missing.push(['gills', 'A photo of the underside', 'Shows gills, pores or teeth']);
        if (!o.photos || !o.photos[2]) missing.push(['mount', 'The habitat around it', 'What it grows on, and nearby trees']);
        if (!/coin|ruler|cm|mm/i.test(o.notes || '')) missing.push(['ruler', 'A sense of scale', 'Next to a coin or ruler']);
        res({ source: 'demo', candidates: [{ sp: top, conf: conf2 }, { sp: pool[1], conf: 'low' }, { sp: pool[2] || pool[1], conf: 'low' }], features: s.look.slice(0, 3), missing });
      }, 2300));
    }
  };

  /* ---------------- SIGN IN ---------------- */
  const stage = () => `<div class="stage" id="hero">
        <img class="stage-photo" src="img/sp-amanita.jpg" alt="A red Amanita mushroom growing among leaves on a forest floor">
        <div class="stage-copy">
          <span class="stage-kicker">FUNGAL ROOTS <i></i> FIELD NOTES</span>
          <h2>Notice what<br>grows around us.</h2>
          <p>Photograph a find. Mark the place. Build a clearer picture of fungi across Sri Lanka.</p>
          <div class="stage-rule"><span>01 / 03</span><span>PHOTO · PLACE · DETAILS</span></div>
        </div>
      </div>`;
  const pwField = (id, label, auto) => `<div class="fld">${ic('lock')}<input id="${id}" type="password" autocomplete="${auto}" placeholder=" " required><label for="${id}">${label}</label><button type="button" class="fld-eye" data-eye="${id}" aria-label="Show password">${ic('eye')}</button></div>`;
  const wireEyes = root => root.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const i = root.querySelector('#' + b.dataset.eye); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  const busy = (btn, on, label) => { btn.disabled = on; btn.innerHTML = on ? '<span class="spin" aria-hidden="true"></span>' + label : label; };
  const landing = () => { const next = FR.afterSignIn; FR.afterSignIn = null; return next && next !== 'signin' && next !== 'password' ? next : FR.st.role === 'staff' ? 'review' : 'mine'; };

  V.signin = (app) => {
    FR.title = 'Sign in';
    if (FR.me) { location.hash = FR.me.mustChangePassword ? 'password' : landing(); return; }
    app.innerHTML = `<section class="signin">${stage()}
      <div class="sform"><div class="sform-in">
        <div class="sform-top"><img class="mark" src="img/mark-green.png" alt="" width="36" height="45"><span>FUNGAL ROOTS / SRI LANKA</span></div>
        <span class="sform-kicker">YOUR FIELD JOURNAL</span>
        <h1>Sign in.</h1>
        <p class="lede">Record finds and follow each identification.</p>
        <form id="sf" novalidate style="margin-top:24px">
          <div class="fld">${ic('mail')}<input id="em" type="email" autocomplete="username" inputmode="email" placeholder=" " required><label for="em">Email address</label></div>
          ${pwField('pw', 'Password', 'current-password')}
          <p class="small" id="sErr" role="alert" style="color:var(--rust);min-height:20px;margin:6px 0 10px"></p>
          <button class="btn btn-forest btn-block" type="submit" id="sBtn" style="min-height:54px">Sign in ${ic('ar', 2)}</button>
        </form>
        ${FR.site.signup ? `<p class="sform-disclaimer">New here? <button type="button" class="linkbtn" id="reqAcc">Request an account</button>. An admin approves each one. Forgot your password? Ask your project coordinator.</p>` : `<p class="sform-disclaimer">Logins are created by the Fungal Roots team. If you need one, or forgot your password, ask your project coordinator.</p>`}
      </div></div></section>`;
    FR.heroEl = $('#hero');
    wireEyes(app);
    if ($('#reqAcc')) $('#reqAcc').onclick = () => FR.dialog(`<h3>Request an account</h3><p class="small">Tell us who you are. An admin checks each request and you can sign in once it is approved.</p>
      <form id="rq" novalidate style="margin-top:14px">
        <div class="field"><label for="rqN">Full name</label><input class="input" id="rqN" autocomplete="name" maxlength="120" required></div>
        <div class="field"><label for="rqE">Email</label><input class="input" id="rqE" type="email" autocomplete="email" inputmode="email" required></div>
        <div class="field"><label for="rqP">Choose a password</label><input class="input" id="rqP" type="password" autocomplete="new-password" required><p class="small" style="margin:6px 0 0;color:var(--muted)">At least 10 characters, with letters and a number.</p></div>
        <p class="small" id="rqErr" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
        <div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="rqB">Send request</button></div>
      </form>`, box => {
      box.querySelector('#rq').onsubmit = async e => {
        e.preventDefault(); const err = box.querySelector('#rqErr'), btn = box.querySelector('#rqB'); err.textContent = ''; btn.disabled = true;
        try { const r = await FR.api('/auth/signup', { method: 'POST', body: { name: box.querySelector('#rqN').value.trim(), email: box.querySelector('#rqE').value.trim(), password: box.querySelector('#rqP').value } });
          box.innerHTML = `<h3>Request sent</h3><p class="small">${esc(r.message)}</p><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn btn-forest" data-close>Done</button></div>`; }
        catch (x) { err.textContent = x.message; btn.disabled = false; shake(box.querySelector('#rq')); }
      };
    });
    $('#em').focus({ preventScroll: true });
    $('#sf').onsubmit = async e => {
      e.preventDefault();
      const email = $('#em').value.trim(), pw = $('#pw').value, err = $('#sErr'), btn = $('#sBtn');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Enter an email like name@example.com.'; shake($('#em').parentNode); $('#em').focus(); return; }
      if (!pw) { err.textContent = 'Enter your password.'; shake($('#pw').parentNode); $('#pw').focus(); return; }
      err.textContent = ''; busy(btn, true, 'Signing in');
      try {
        const u = await FR.signIn(email, pw);
        if (u.mustChangePassword) { location.hash = 'password'; return; }
        FR.toast('Signed in as ' + u.name, 'user');
        location.hash = landing();
      } catch (x) {
        err.textContent = x.message; busy(btn, false, 'Sign in ' + ic('ar', 2)); shake($('.sform-in')); try { navigator.vibrate && navigator.vibrate([18, 40, 18]); } catch (e) { } $('#pw').select();
      }
    };
  };

  /* ---------------- CHANGE PASSWORD ---------------- */
  V.password = (app) => {
    FR.title = 'Change password';
    if (!FR.me) { FR.afterSignIn = 'password'; location.hash = 'signin'; return; }
    const forced = FR.me.mustChangePassword;
    app.innerHTML = `<section class="signin">${stage()}
      <div class="sform"><div class="sform-in">
        <div class="sform-top"><img class="mark" src="img/mark-green.png" alt="" width="36" height="45"><span>FUNGAL ROOTS / SRI LANKA</span></div>
        <span class="sform-kicker">${forced ? 'FIRST SIGN-IN' : 'ACCOUNT'}</span>
        <h1>${forced ? 'Set your password.' : 'Change password.'}</h1>
        <p class="lede">${forced ? 'You signed in with a temporary password. Choose your own to continue.' : 'Other devices are signed out when you change it.'}</p>
        <form id="pf" novalidate style="margin-top:24px">
          ${pwField('cur', forced ? 'Temporary password' : 'Current password', 'current-password')}
          ${pwField('nw', 'New password', 'new-password')}
          <p class="small" style="color:var(--muted);margin:2px 0 8px">At least 10 characters, with letters and a number.</p>
          ${pwField('nw2', 'Repeat new password', 'new-password')}
          <p class="small" id="pErr" role="alert" style="color:var(--rust);min-height:20px;margin:6px 0 10px"></p>
          <button class="btn btn-forest btn-block" type="submit" id="pBtn" style="min-height:54px">Save password</button>
        </form>
        ${forced ? '<button class="sform-guest" type="button" data-signout="1">Sign out</button>' : ''}
      </div></div></section>`;
    FR.heroEl = $('#hero');
    wireEyes(app);
    $('#pf').onsubmit = async e => {
      e.preventDefault();
      const cur = $('#cur').value, nw = $('#nw').value, nw2 = $('#nw2').value, err = $('#pErr'), btn = $('#pBtn');
      if (nw.length < 10 || !/[a-zA-Z]/.test(nw) || !/[0-9]/.test(nw)) { err.textContent = 'Use at least 10 characters, with letters and a number.'; shake($('#nw').parentNode); return; }
      if (nw !== nw2) { err.textContent = 'The two new passwords do not match.'; shake($('#nw2').parentNode); return; }
      err.textContent = ''; busy(btn, true, 'Saving');
      try {
        await FR.api('/auth/change-password', { method: 'POST', body: { current: cur, next: nw } });
        FR.me.mustChangePassword = false; FR.applyUser(FR.me);
        FR.toast('Password saved', 'check');
        location.hash = landing();
      } catch (x) { err.textContent = x.message; busy(btn, false, 'Save password'); shake($('.sform-in')); }
    };
  };

  /* ---------- live camera (real site only; the Claude preview blocks cameras) ---------- */
  FR.camStream = null; FR.camState = ''; FR.camFacing = 'environment';
  FR.startCam = async () => {
    if (FR.camStream) return true;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('none');
      FR.camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: FR.camFacing }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
      FR.camState = 'on'; return true;
    } catch (e) { FR.camState = 'blocked'; FR.camStream = null; FR.toast('Camera isn’t available here. Use your gallery instead.', 'camera'); return false; }
  };
  FR.stopCam = () => { FR.camVideo = null; if (FR.camStream) { FR.camStream.getTracks().forEach(t => t.stop()); FR.camStream = null; } if (FR.camState === 'on') FR.camState = ''; };

  /* ---------------- RECORD ---------------- */
  const newDraft = () => ({ id: 'FR-U' + String(Math.floor(Math.random() * 9000) + 1000), photos: [null, null, null], lat: null, lon: null, acc: null, hide: true, consentLoc: true, date: FR.today(), substrate: '', habitat: 'Moist forest', notes: '', consent: true, step: 1, by: FR.myName() });
  const SLOTS = [['Top', 'mush'], ['Underside', 'gills'], ['Habitat', 'mount']];
  V.record = (app, param) => {
    FR.title = 'Record a find';
    if (FR.st.role === 'visitor') { FR.afterSignIn = 'record'; location.hash = 'signin'; return; }
    let d = param ? FR.st.mine.find(x => x.id === param && x.status === 'draft') : null;
    d = d ? JSON.parse(JSON.stringify(d)) : (FR.cur && !param ? FR.cur : newDraft());
    FR.cur = d;
    document.body.classList.add('flow');
    let pickerMap = null, marker = null;
    const cleanMap = () => { if (pickerMap) { try { pickerMap.remove(); } catch (e) { } pickerMap = null; } };
    FR.cleanup.push(cleanMap); FR.cleanup.push(() => FR.stopCam());

    const shell = inner => `<div class="flow-wrap"><div>
        <div class="row" style="justify-content:space-between"><button class="ibtn" id="back" aria-label="Back">${ic('al')}</button><span class="small">${d.step === 1 ? 'Step 1 of 3' : d.step === 2 ? 'Step 2 of 3' : 'Step 3 of 3'}</span><button class="btn btn-line btn-sm" id="sd">${ic('save')}Save draft</button></div>
        <h1 style="font-size:clamp(34px,4vw,52px);margin-top:18px">${['Add photos', 'Where did you find it?', 'A few details'][d.step - 1]}</h1>
        <div class="steps">${['Photos', 'Location', 'Details'].map((t, i) => `<div class="${i + 1 === d.step ? 'on' : i + 1 < d.step ? 'done' : ''}"><i></i>${t}</div>`).join('')}</div>
        <button type="button" class="fieldsw${FR.offline() ? ' on' : ''}" id="fieldSw" role="switch" aria-checked="${!!FR.st.fieldMode}"><span class="fi">${ic(FR.offline() ? 'wifioff' : 'globe', 2)}</span><span class="t"><b>${FR.offline() ? 'Field mode: saved in this browser' : 'Online preview'}</b><small>${FR.offline() ? 'This prototype saves finds locally. A server is needed for real uploads.' : 'No signal in the forest? Turn on field mode.'}</small></span><span class="sw"></span></button>
        ${inner}
      </div>
      <aside class="preview"><div class="card"><div class="ph">${d.photos[0] ? `<img src="${esc(d.photos[0].src)}" alt="">` : `<div style="position:absolute;inset:0;display:grid;place-items:center;color:var(--muted)">${ic('image')}</div>`}</div><div class="in">
        <span class="chip st-draft">${ic('edit', 2)}Draft · ${esc(d.id)}</span>
        <h3 style="margin:10px 0 6px">Your find</h3>
        <dl class="facts" style="margin:8px 0 0">
          <div>${ic('image')}<dt>Photos</dt><dd>${d.photos.filter(Boolean).length} of 3</dd></div>
          <div>${ic('pin')}<dt>Location</dt><dd>${d.district ? esc(d.district) + ' District' : 'Not set'}</dd></div>
          <div>${ic('cal')}<dt>Date</dt><dd>${FR.fmtD(d.date)}</dd></div>
          <div>${ic('log')}<dt>Growing on</dt><dd>${esc(d.substrate || '—')}</dd></div>
        </dl></div></div>
        <div class="notice" style="margin-top:14px">${ic('lock')}Photos are used only for identification and research.</div></aside></div>`;

    const render = () => { cleanMap(); app.innerHTML = shell(d.step === 1 ? step1() : d.step === 2 ? step2() : step3()); bind(); };
    const step1 = () => {
      const empty = d.photos.findIndex(p => !p);
      const ci = d.target != null ? d.target : (empty < 0 ? 0 : empty);
      const live = !!FR.camStream && (empty >= 0 || d.target != null);
      const main = d.photos[ci] || d.photos.find(Boolean);
      const camOff = !FR.camStream && (empty >= 0 || d.target != null);
      return `<div class="viewfinder${live ? ' live' : ''}">${live ? '<div id="camSlot" class="camslot"></div>' : main ? `<img src="${esc(main.src)}" alt="">` : `<img src="img/forest-floor.jpg" alt="" style="opacity:.45">`}<div class="brk"><i></i><i></i><i></i><i></i></div>
        <div class="hint"><span class="glass-d">${empty < 0 && d.target == null ? 'All three photos added' : 'Now: ' + SLOTS[ci][0].toLowerCase()}</span><span class="glass-d num">${d.photos.filter(Boolean).length}/3</span></div>
        ${camOff ? `<button class="cam-on" id="camOn">${ic('camera', 2)}<span>${FR.camState === 'blocked' ? 'Try camera again' : 'Turn on camera'}</span></button>` : ''}
        ${FR.camState === 'blocked' && empty >= 0 ? `<p class="cam-note glass-d">Camera isn’t available here. Use your gallery or the sample photos.</p>` : ''}
        <button class="vf-fs" id="fsOn" aria-label="Open full-screen camera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
        <div class="vf-ui"><button class="ibtn vfb" id="gal" aria-label="Choose from gallery">${ic('image')}</button><button class="shutter" id="shot" aria-label="${live ? 'Take photo' : 'Add photo'}">${ic('camera', 2)}</button>${live ? `<button class="ibtn vfb" id="flip" aria-label="Switch camera">${ic('refresh')}</button>` : `<button class="ibtn vfb" id="samp" aria-label="Use sample photos" title="Use sample photos (demo)">${ic('spark')}</button>`}</div></div>
        <div class="slots">${SLOTS.map((sl, i) => `<button class="slot${i === ci && (empty >= 0 || d.target != null) ? ' cur' : ''}" data-i="${i}" aria-label="${sl[0]} photo${d.photos[i] ? ', added. Tap to retake' : ''}">${d.photos[i] ? `<img src="${esc(d.photos[i].src)}" alt=""><span class="ok">${ic('check', 2.6)}</span><span class="x" role="button" data-x="${i}" aria-label="Remove">${ic('x', 2)}</span>` : `<span class="add">${ic('add', 1.8)}</span>`}<span class="lb">${ic(sl[1])}${sl[0]}</span></button>`).join('')}</div>
        <p class="small" style="display:flex;gap:8px;align-items:center">${ic('info')}All three are needed: the top, the underside (gills or pores), and where it grows.</p>
        <button class="btn btn-line btn-sm" id="samp2" style="margin:6px 0 4px">${ic('spark')}Use sample photos (demo)</button>
        <div class="flow-bar"><button class="btn btn-ochre" id="next" ${d.photos.every(Boolean) ? '' : 'disabled'}>${d.photos.every(Boolean) ? 'Continue to location ' + ic('ar', 2) : 'Add ' + (3 - d.photos.filter(Boolean).length) + ' more photo' + (3 - d.photos.filter(Boolean).length > 1 ? 's' : '') + ' to continue'}</button></div>`;
    };
    const step2 = () => `<div class="picker"><div class="mapc" id="pk"></div>
        <div class="mctl tr" style="top:14px;right:14px"><div class="zoom glass-d"><button id="pzi" aria-label="Zoom in">${ic('add', 2)}</button><button id="pzo" aria-label="Zoom out">${ic('minus', 2)}</button></div></div>
        <button class="btn btn-glass" id="gpsB" style="position:absolute;z-index:4;left:50%;transform:translateX(-50%);bottom:44px;background:rgba(246,241,230,.92);color:var(--forest)">${ic('nav', 2)}Use my current location</button></div>
      <div class="loc-sheet">
        <div class="row" style="justify-content:space-between"><b style="font-family:var(--serif);font-weight:450;font-size:21px">${d.district ? esc(d.district) + ' District' : 'Drop a pin or use GPS'}</b>${d.lat != null ? `<span class="acc ${d.acc && d.acc <= 30 ? '' : 'warn2'}">${ic('gps', 2)}${d.acc ? 'GPS accuracy ±' + d.acc + ' m' : 'Manual pin'}</span>` : ''}</div>
        <p class="small" style="margin:4px 0 14px">${d.district ? esc(FR.PROVINCE[d.district] || '') + ' Province · ' + d.lat.toFixed(5) + ', ' + d.lon.toFixed(5) : 'Drag the pin to the exact spot.'}</p>
        <div class="search" style="position:relative">${ic('search')}<input id="ls" type="search" placeholder="Search a place, e.g. Sinharaja" autocomplete="off" aria-label="Search a place"><div class="suggest glass-l" id="sugg" role="listbox"></div></div>
        <button class="switch-row" role="switch" aria-checked="${d.hide}" id="hideT" style="margin-top:14px"><span style="display:flex;gap:12px;align-items:center">${ic('lock')}<span class="t"><b>Hide exact location publicly</b><span>The public map shows an approximate area. Researchers keep the precise point.</span></span></span><span class="light-sw"><span class="sw" style="${d.hide ? 'background:var(--forest)' : ''}"></span></span></button>
        <label class="check" style="padding-top:12px;border-top:1px solid var(--line)"><input type="checkbox" id="cl" ${d.consentLoc ? 'checked' : ''}><span>Share this location with the Fungal Roots research team<small>Needed to use the record in research and reports.</small></span></label>
      </div>
      <div class="flow-bar"><button class="btn btn-ochre" id="next" ${d.lat != null && d.consentLoc ? '' : 'disabled'}>Continue to details ${ic('ar', 2)}</button></div>`;
    const step3 = () => `<div class="card" style="display:grid;grid-template-columns:110px minmax(0,1fr);gap:14px;align-items:center;padding:10px;margin-bottom:22px"><div class="ph" style="height:90px;border-radius:12px">${d.photos[0] ? `<img src="${esc(d.photos[0].src)}" alt="">` : ''}</div><div><b>${d.photos.filter(Boolean).length} photo${d.photos.filter(Boolean).length > 1 ? 's' : ''} · ${esc(d.district || '')} District</b><div class="small">${d.hide ? 'Exact location hidden publicly' : 'Exact location public'} · ${d.acc ? '±' + d.acc + ' m' : 'manual pin'}</div></div></div>
      <div class="field"><label for="dt">${ic('cal')}When did you see it?</label><input class="input" type="date" id="dt" value="${esc(d.date)}" max="${FR.today()}"></div>
      <div class="field"><span class="lab">${ic('log')}What was it growing on?</span><div class="choice" id="subs">${FR.SUBSTRATES.map(s => `<button type="button" aria-pressed="${d.substrate === s}" data-s="${esc(s)}">${d.substrate === s ? ic('check', 2) : ic(FR.SUB_IC[s])}${esc(s)}</button>`).join('')}</div></div>
      <div class="field"><label for="hb">${ic('tree')}Habitat</label><select id="hb">${FR.HABITATS.map(h => `<option ${d.habitat === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></div>
      <div class="field"><label for="nt">${ic('edit')}Notes <span class="small" style="font-weight:400">optional</span></label><textarea class="input" id="nt" maxlength="600" placeholder="Smell, colour change when touched, size next to a coin…">${esc(d.notes)}</textarea></div>
      <label class="check" style="padding:14px 0;border-top:1px solid var(--line)"><input type="checkbox" id="cs" ${d.consent ? 'checked' : ''}><span>I agree to share this observation for research<small>Photos and data may appear in Fungal Roots reports. You can change privacy settings anytime.</small></span></label>
      <div class="warn" style="margin:6px 0 10px">${ic('alert', 1.8)}<div>Identification is for research only. It never tells you a mushroom is safe to eat.</div></div>
      <div class="flow-bar"><button class="btn btn-ochre" id="sub" ${d.substrate && d.consent ? '' : 'disabled'}>${ic('spark', 2)}Submit for identification</button></div>
      ${d.substrate ? '' : '<p class="small" style="text-align:center;margin-top:-6px">Choose what it was growing on to continue.</p>'}`;

    const setLoc = (lat, lon, acc) => {
      d.lat = lat; d.lon = lon; d.acc = acc; d.district = FR.districtOf(lon, lat);
      if (!d.district) { FR.toast('That point is outside Sri Lanka’s districts. Move the pin onto land.', 'alert'); }
      const g = FR.GAZ.map(p => [p[0], Math.hypot(p[1] - lat, p[2] - lon)]).sort((a, b) => a[1] - b[1])[0];
      d.place = g && g[1] < .15 ? 'Near ' + g[0].split(',')[0] : (d.district ? d.district + ' District' : 'Unknown');
    };
    const refreshSheet = () => { const sheet = $('.loc-sheet'); if (!sheet) return; const tmp = document.createElement('div'); tmp.innerHTML = step2(); sheet.replaceWith(tmp.querySelector('.loc-sheet')); $('.flow-bar').replaceWith(tmp.querySelector('.flow-bar')); bindSheet(); };
    const bindSheet = () => {
      $('#hideT').onclick = () => { d.hide = !d.hide; refreshSheet(); };
      $('#cl').onchange = e => { d.consentLoc = e.target.checked; $('#next').disabled = !(d.lat != null && d.consentLoc); };
      const ls = $('#ls'), sg = $('#sugg');
      ls.oninput = () => { const q = ls.value.trim().toLowerCase(); if (q.length < 2) { sg.classList.remove('open'); return; } const hits = FR.GAZ.filter(p => p[0].toLowerCase().includes(q)).slice(0, 6); sg.innerHTML = hits.length ? hits.map(p => `<button type="button" data-la="${p[1]}" data-lo="${p[2]}">${ic('pin')}${esc(p[0])}</button>`).join('') : `<div class="small" style="padding:12px 14px">No match. Drag the pin instead.</div>`; sg.classList.add('open'); };
      sg.onclick = e => { const b = e.target.closest('button'); if (!b) return; const la = +b.dataset.la, lo = +b.dataset.lo; setLoc(la, lo, null); sg.classList.remove('open'); moveMarker(true); refreshSheet(); };
      $('#next').onclick = () => { d.step = 3; render(); };
    };
    let moveMarker = () => { };
    const bindStep2 = () => {
      bindSheet();
      if (d.lat == null) setLoc(7.2989, 80.6402, null);
      const start = [d.lon, d.lat];
      const accFC = () => d.acc ? FR.circle(d.lon, d.lat, Math.max(d.acc, 8)) : FR.circle(d.lon, d.lat, 1);
      FR.glMap($('#pk'), { theme: 'night', grid: true, center: start, zoom: 12.5 }).then(m => {
        if (!$('#pk')) { if (m) m.remove(); return; }
        if (!m) {
          const el = $('#pk'); el.style.display = 'grid';
          const draw = () => { const svg = FR.svgMap(el, { obs: [], pins: false, theme: 'dark', focus: [d.lat, d.lon], focusSpan: 40, point: [d.lat, d.lon] }); svg.addEventListener('click', e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); const lon = q.x / (Math.cos(7.8 * Math.PI / 180) * 100) + 79.5, lat = 9.9 - q.y / 100; setLoc(lat, lon, null); draw(); refreshSheet(); }); };
          draw(); moveMarker = draw; FR.toast('Simple map mode: tap the map to place the pin.', 'info'); return;
        }
        pickerMap = m;
        m.addControl(new maplibregl.ScaleControl({ maxWidth: 100 }), 'bottom-left');
        m.addSource('acc', { type: 'geojson', data: accFC() });
        m.addLayer({ id: 'accf', type: 'fill', source: 'acc', paint: { 'fill-color': '#e7ad4b', 'fill-opacity': .22 } });
        m.addLayer({ id: 'accl', type: 'line', source: 'acc', paint: { 'line-color': '#e7ad4b', 'line-width': 1.5 } });
        FR.GAZ.forEach(p => { const e = document.createElement('div'); e.className = 'dlabel'; e.innerHTML = '<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#fff;margin-right:6px;vertical-align:1px"></span>' + esc(p[0]); new maplibregl.Marker({ element: e, anchor: 'left' }).setLngLat([p[2], p[1]]).addTo(m); });
        const pe = document.createElement('div'); pe.innerHTML = `<svg width="44" height="56" viewBox="0 0 44 56" aria-hidden="true"><path d="M22 54s18-17 18-31A18 18 0 0 0 4 23c0 14 18 31 18 31Z" fill="#e7ad4b" stroke="#fff" stroke-width="3"/><circle cx="22" cy="23" r="7" fill="#fff"/></svg>`; pe.style.cursor = 'grab'; pe.setAttribute('aria-label', 'Observation pin. Drag to move.');
        marker = new maplibregl.Marker({ element: pe, anchor: 'bottom', draggable: true }).setLngLat(start).addTo(m);
        marker.on('drag', () => { const ll = marker.getLngLat(); m.getSource('acc').setData(FR.circle(ll.lng, ll.lat, 1)); });
        marker.on('dragend', () => { const ll = marker.getLngLat(); setLoc(ll.lat, ll.lng, null); refreshSheet(); });
        m.on('click', e => { marker.setLngLat(e.lngLat); setLoc(e.lngLat.lat, e.lngLat.lng, null); m.getSource('acc').setData(accFC()); refreshSheet(); });
        moveMarker = (fly) => { marker.setLngLat([d.lon, d.lat]); m.getSource('acc').setData(accFC()); if (fly) m.flyTo({ center: [d.lon, d.lat], zoom: 13, duration: 900 }); };
        $('#pzi').onclick = () => m.zoomIn(); $('#pzo').onclick = () => m.zoomOut();
      });
      $('#gpsB').onclick = () => {
        const b = $('#gpsB'); b.innerHTML = '<span class="spin" style="width:18px;height:18px;border-width:2px;border-color:rgba(14,38,25,.2);border-top-color:var(--forest)"></span>Finding you…';
        const demo = () => { setLoc(7.2989 + (Math.random() - .5) * .004, 80.6402 + (Math.random() - .5) * .004, 18); moveMarker(true); refreshSheet(); FR.toast('Demo GPS fix used (location access is blocked in this preview)', 'gps'); b.innerHTML = ic('nav', 2) + 'Use my current location'; };
        if (!navigator.geolocation) return demo();
        let done = false; const t = setTimeout(() => { if (!done) { done = true; demo(); } }, 5000);
        try { navigator.geolocation.getCurrentPosition(p => { if (done) return; done = true; clearTimeout(t); const { latitude: la, longitude: lo, accuracy } = p.coords; if (!FR.districtOf(lo, la)) { FR.toast('You appear to be outside Sri Lanka — using a demo fix', 'info'); return demo(); } setLoc(la, lo, Math.round(accuracy)); moveMarker(true); refreshSheet(); b.innerHTML = ic('nav', 2) + 'Use my current location'; }, () => { if (!done) { done = true; clearTimeout(t); demo(); } }, { enableHighAccuracy: true, timeout: 4500 }); } catch (e) { if (!done) { done = true; clearTimeout(t); demo(); } }
      };
    };
    const readFile = (file, i) => {
      if (!file || !/^image\//.test(file.type)) { FR.toast('That file isn’t an image. Try a JPG or PNG.', 'alert'); return; }
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => { const m = 1280, k = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); d.photos[i] = { src: c.toDataURL('image/jpeg', .8), label: SLOTS[i][0] }; d.target = null; URL.revokeObjectURL(url); d.sampleSp = d.sampleSp && i > 0 ? d.sampleSp : null; render(); };
      img.onerror = () => FR.toast('Could not read that photo. Try another.', 'alert');
      img.src = url;
    };
    const pick = i => { const fi = $('#fileIn'); fi.value = ''; fi.onchange = () => readFile(fi.files[0], i); fi.click(); };
    const sample = () => { d.sampleSp = 'pleurotus'; d.substrate = 'Living tree'; FR.stopCam(); d.target = null; d.photos = [{ src: 'img/stack-dark.jpg', label: 'Top' }, { src: 'img/gills-v.jpg', label: 'Underside' }, { src: 'img/moss.jpg', label: 'Habitat' }]; FR.toast('Sample photos added (demo)', 'spark'); render(); };
    const saveDraft = (silent) => { const copy = JSON.parse(JSON.stringify(d)); copy.status = 'draft'; const i = FR.st.mine.findIndex(x => x.id === d.id); if (i >= 0) FR.st.mine[i] = copy; else FR.st.mine.unshift(copy); FR.save(); if (!silent) FR.toast('Draft saved to My finds', 'save'); };
    const bind = () => {
      $('#back').onclick = () => { if (d.step > 1) { d.step--; render(); } else { history.length > 1 ? history.back() : (location.hash = 'home'); } };
      $('#sd').onclick = () => saveDraft();
      $('#fieldSw').onclick = () => { FR.setField(!FR.st.fieldMode); render(); };
      if (d.step !== 1) FR.stopCam();
      if (d.step === 1) {
        const cur = () => { if (d.target != null) return d.target; const c = d.photos.findIndex(p => !p); return c < 0 ? 0 : c; };
        FR._snapping = false;
        if ($('#camSlot') && FR.camStream) {
          if (!FR.camVideo || FR.camVideo.srcObject !== FR.camStream) { FR.camVideo = document.createElement('video'); FR.camVideo.id = 'cam'; FR.camVideo.setAttribute('playsinline', ''); FR.camVideo.muted = true; FR.camVideo.autoplay = true; FR.camVideo.srcObject = FR.camStream; }
          $('#camSlot').appendChild(FR.camVideo); FR.camVideo.play().catch(() => { });
        }
        const snap = async () => {
          if (FR._snapping) return; FR._snapping = true;
          const vv = $('#cam'); if (!vv) { FR._snapping = false; return pick(cur()); }
          for (let t = 0; !vv.videoWidth && t < 30; t++) await new Promise(r => setTimeout(r, 50));
          if (!vv.videoWidth) { FR._snapping = false; return pick(cur()); }
          const k = Math.min(1, 1600 / Math.max(vv.videoWidth, vv.videoHeight)); const c = document.createElement('canvas'); c.width = Math.round(vv.videoWidth * k); c.height = Math.round(vv.videoHeight * k);
          c.getContext('2d').drawImage(vv, 0, 0, c.width, c.height); const at = cur();
          d.photos[at] = { src: c.toDataURL('image/jpeg', .82), label: SLOTS[at][0] }; d.sampleSp = null; d.target = null;
          const vfe = $('.viewfinder'); if (vfe) vfe.classList.add('flash');
          if (d.photos.every(Boolean)) FR.stopCam();
          setTimeout(render, 160);
        };

        /* ---- full-screen camera: one tap in, one tap out, shoot all three without leaving ---- */
        const grab = () => {
          const vv = $('#cam') || FR.camVideo; if (!vv || !vv.videoWidth) return null;
          const k = Math.min(1, 1600 / Math.max(vv.videoWidth, vv.videoHeight)); const c = document.createElement('canvas'); c.width = Math.round(vv.videoWidth * k); c.height = Math.round(vv.videoHeight * k);
          c.getContext('2d').drawImage(vv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82);
        };
        const closeFs = () => { const o = document.getElementById('camfs'); if (!o) return; o.classList.add('out'); document.body.classList.remove('camfs-on'); document.removeEventListener('keydown', fsKey); setTimeout(() => { o.remove(); render(); }, 180); };
        const fsKey = e => { if (e.key === 'Escape') closeFs(); };
        const openFs = async () => {
          if (document.getElementById('camfs')) return;
          if (!FR.camStream) { const ok = await FR.startCam(); if (!ok) { FR.toast('Camera isn’t available here. Use your gallery instead.', 'camera'); return; } }
          if (!FR.camVideo || FR.camVideo.srcObject !== FR.camStream) { FR.camVideo = document.createElement('video'); FR.camVideo.id = 'cam'; FR.camVideo.setAttribute('playsinline', ''); FR.camVideo.muted = true; FR.camVideo.autoplay = true; FR.camVideo.srcObject = FR.camStream; }
          const o = document.createElement('div'); o.id = 'camfs'; o.className = 'camfs'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Camera');
          const track = FR.camStream.getVideoTracks()[0]; const caps = (track && track.getCapabilities) ? track.getCapabilities() : {};
          o.innerHTML = `<div class="cf-view" id="cfView"></div><div class="cf-ring" id="cfRing" hidden></div><div class="cf-flash" id="cfFlash"></div>
            <div class="cf-top"><button class="cf-btn" id="cfBack" aria-label="Back to the form">${ic('al', 2.2)}</button><div class="cf-step" id="cfStep" aria-live="polite"></div>${caps.torch ? `<button class="cf-btn" id="cfTorch" aria-pressed="false" aria-label="Torch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg></button>` : '<span class="cf-sp"></span>'}</div>
            <div class="cf-bottom"><div class="cf-slots" id="cfSlots"></div><div class="cf-row"><button class="cf-btn" id="cfGal" aria-label="Choose from gallery">${ic('image', 2)}</button><button class="cf-shot" id="cfShot" aria-label="Take photo"><i></i></button><button class="cf-btn" id="cfFlip" aria-label="Switch camera">${ic('refresh', 2)}</button></div></div>`;
          document.body.appendChild(o); document.body.classList.add('camfs-on');
          $('#cfView').appendChild(FR.camVideo); FR.camVideo.play().catch(() => { });
          document.addEventListener('keydown', fsKey);
          const nextAt = () => { if (d.target != null) return d.target; const c = d.photos.findIndex(p => !p); return c < 0 ? -1 : c; };
          const paint = () => {
            const at = nextAt();
            $('#cfStep').innerHTML = at < 0 ? `<b>All three added</b>` : `<small>Photo ${d.photos.filter(Boolean).length + 1} of 3</small><b>${SLOTS[at][0]}</b>`;
            $('#cfSlots').innerHTML = SLOTS.map((sl, i) => `<button class="cf-slot${i === at ? ' cur' : ''}${d.photos[i] ? ' has' : ''}" data-i="${i}" aria-label="${sl[0]}${d.photos[i] ? ', added. Tap to retake' : ''}">${d.photos[i] ? `<img src="${esc(d.photos[i].src)}" alt="">` : `<span>${ic(sl[1], 1.8)}</span>`}<em>${sl[0]}</em></button>`).join('');
            $$('#cfSlots .cf-slot').forEach(b => b.onclick = () => { d.target = +b.dataset.i; paint(); });
            $('#cfShot').disabled = false;
          };
          paint();
          $('#cfBack').onclick = closeFs;
          $('#cfShot').onclick = async () => {
            const at = nextAt(); if (at < 0) { closeFs(); return; }
            const sh = $('#cfShot'); sh.disabled = true;
            const vv = FR.camVideo; for (let t = 0; !vv.videoWidth && t < 30; t++) await new Promise(r => setTimeout(r, 50));
            const src = grab(); if (!src) { sh.disabled = false; FR.toast('The camera is not ready yet. Try again.', 'camera'); return; }
            d.photos[at] = { src, label: SLOTS[at][0] }; d.sampleSp = null; d.target = null;
            try { navigator.vibrate && navigator.vibrate(14); } catch (e) { }
            const fl = $('#cfFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
            paint();
            if (d.photos.every(Boolean)) { $('#cfStep').innerHTML = `<b>All three added</b>`; o.classList.add('done'); setTimeout(closeFs, 900); }
          };
          $('#cfGal').onclick = () => { const at = nextAt(); closeFs(); setTimeout(() => pick(at < 0 ? 0 : at), 260); };
          $('#cfFlip').onclick = () => { FR.camFacing = FR.camFacing === 'user' ? 'environment' : 'user'; FR.stopCam(); FR.startCam().then(ok => { if (!ok) return closeFs(); FR.camVideo = null; const v = document.createElement('video'); v.id = 'cam'; v.setAttribute('playsinline', ''); v.muted = true; v.autoplay = true; v.srcObject = FR.camStream; FR.camVideo = v; $('#cfView').innerHTML = ''; $('#cfView').appendChild(v); v.play().catch(() => { }); }); };
          if ($('#cfTorch')) $('#cfTorch').onclick = async e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; try { await track.applyConstraints({ advanced: [{ torch: on }] }); e.currentTarget.setAttribute('aria-pressed', on); } catch (x) { FR.toast('Torch is not available on this camera.', 'info'); } };
          $('#cfView').addEventListener('click', async e => {
            const r = $('#cfRing'), b = e.currentTarget.getBoundingClientRect(); r.hidden = false; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; r.classList.remove('go'); void r.offsetWidth; r.classList.add('go');
            try { if (caps.focusMode && track.applyConstraints) await track.applyConstraints({ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }] }] }); } catch (x) { }
          });
          setTimeout(() => $('#cfShot') && $('#cfShot').focus(), 50);
        };
        FR.cleanup.push(() => { const o = document.getElementById('camfs'); if (o) o.remove(); document.body.classList.remove('camfs-on'); });
        $('#fsOn').onclick = e => { e.stopPropagation(); openFs(); };
        const vfEl = $('.viewfinder'); if (vfEl && vfEl.classList.contains('live')) vfEl.addEventListener('click', e => { if (!e.target.closest('button')) openFs(); });
        $('#shot').onclick = () => FR.camStream ? snap() : pick(cur());
        $('#gal').onclick = () => pick(cur());
        if ($('#samp')) $('#samp').onclick = sample; $('#samp2').onclick = sample;
        if ($('#flip')) $('#flip').onclick = () => { FR.camFacing = FR.camFacing === 'user' ? 'environment' : 'user'; FR.stopCam(); FR.startCam().then(render); };
        if ($('#camOn')) $('#camOn').onclick = () => FR.startCam().then(render);
        $$('.slot').forEach(sl => sl.onclick = e => { const x = e.target.closest('[data-x]'); if (x) { e.stopPropagation(); d.photos[+x.dataset.x] = null; d.target = null; render(); return; } const i = +sl.dataset.i;
          if (FR.camStream || FR.camState === 'on') { d.target = i; render(); } else if (FR.camState !== 'blocked' && navigator.mediaDevices) { d.target = i; FR.startCam().then(render); } else pick(i); });
        $('#next').onclick = () => { d.target = null; FR.stopCam(); d.step = 2; render(); };
        if (!FR.camStream && !FR.cameraAttempted && d.photos.some(p => !p) && navigator.mediaDevices?.getUserMedia) {
          FR.cameraAttempted = true;
          FR.startCam().then(() => { if (location.hash.startsWith('#record')) render(); else FR.stopCam(); });
        }
      }
      if (d.step === 2) bindStep2();
      if (d.step === 3) {
        $('#dt').onchange = e => d.date = e.target.value || FR.today();
        $$('#subs button').forEach(b => b.onclick = () => { d.substrate = b.dataset.s; d.notes = $('#nt').value; render(); });
        $('#hb').onchange = e => d.habitat = e.target.value;
        $('#nt').oninput = e => d.notes = e.target.value;
        $('#cs').onchange = e => { d.consent = e.target.checked; $('#sub').disabled = !(d.substrate && d.consent); };
        $('#sub').onclick = () => {
          const off = FR.offline(); const o = JSON.parse(JSON.stringify(d)); o.status = off ? 'queued' : 'ai'; o.aiPending = true; o.exact = !o.hide; o.sp = null; o.submitted = FR.nowStamp(); delete o.step;
          const i = FR.st.mine.findIndex(x => x.id === o.id); const previous = i >= 0 ? FR.st.mine.splice(i, 1)[0] : null;
          FR.st.mine.unshift(o);
          if (!FR.save()) { FR.st.mine.shift(); if (previous) FR.st.mine.splice(i, 0, previous); return; }
          FR.cur = null; location.hash = (off ? 'sent-' : 'ai-') + o.id;
        };
      }
    };
    FR.cameraAttempted = false;
    render();
  };

  /* ---------------- AI RESULT ---------------- */
  V.ai = (app, id) => {
    const o = FR.st.mine.find(x => x.id === id);
    if (!o) { location.hash = 'mine'; return; }
    FR.title = 'Identification insight';
    const head = `<div class="flow-wrap" style="grid-template-columns:minmax(0,640px) minmax(0,1fr)"><div>
      <div class="row" style="justify-content:space-between"><a class="ibtn" href="#mine" aria-label="Back to My finds">${ic('al')}</a><span class="demo">AI demo: simulated response</span></div>
      <h1 style="font-size:clamp(34px,4vw,52px);margin:18px 0 18px;display:flex;gap:12px;align-items:center">Identification insight</h1>
      <div class="card" style="display:grid;grid-template-columns:120px minmax(0,1fr);gap:16px;align-items:center;padding:10px"><div class="ph" style="height:110px;border-radius:14px"><img src="${esc(FR.thumb(o))}" alt=""></div><div><div class="small">${esc(o.district || '')} District · observed ${FR.fmtD(o.date)}</div><div style="margin-top:8px">${FR.chip('ai')}</div></div></div>`;
    const steps = ['Uploading photos', 'Checking photo quality', 'Comparing visible features', 'Preparing suggestions'];
    if (o.aiPending) {
      app.innerHTML = head + `<div class="prog" id="prog">${steps.map((s, i) => `<div class="${i ? '' : 'on'}"><i></i>${s}</div>`).join('')}</div><div class="shimmer" style="height:120px"></div><div class="shimmer" style="height:80px;margin-top:12px"></div></div></div>`;
      let k = 0; const tick = setInterval(() => { const rows = $$('#prog div'); if (!rows.length) return clearInterval(tick); rows[k].className = 'done'; rows[k].querySelector('i').innerHTML = ic('check', 3); k++; if (k < rows.length) rows[k].className = 'on'; else clearInterval(tick); }, 560);
      FR.cleanup.push(() => clearInterval(tick));
      FR.AI.identify(o).then(r => { o.aiPending = false; o.aiRes = r; o.ai = r.candidates.map(c => c.sp); o.conf = r.candidates[0].conf; FR.save(); if (location.hash.slice(1) === 'ai-' + id) { FR.keepScroll = true; FR.route(); } });
      return;
    }
    const r = o.aiRes; const top = FR.SPECIES[r.candidates[0].sp];
    const confTxt = { high: 'A strong match on visible features. Still needs expert review.', moderate: 'A moderate match based on the photos and details you shared.', low: 'A weak match. More photos would help a lot.' };
    app.innerHTML = head + `
      <p class="small" style="margin:22px 0 4px">Possible match</p>
      <h2 class="taxon" style="font-size:clamp(34px,4vw,48px)">${esc(top.name)}</h2>
      <p class="small" style="margin:6px 0 14px">${confTxt[r.candidates[0].conf]}</p>
      <div style="display:grid;gap:10px">${r.candidates.map((c, i) => { const s = FR.SPECIES[c.sp]; return `<a class="cand${i ? '' : ' top'}" href="#sp-${c.sp}"><span class="ph"><img src="${FR.spImg(s)}" alt=""></span><span><b>${esc(s.name)}</b><span class="small" style="display:block">${esc(s.common)}</span><span class="meter ${c.conf}" aria-label="${FR.CONF[c.conf]}"><i></i><i></i><i></i></span></span><span class="small">${FR.CONF[c.conf]}</span></a>`; }).join('')}</div>
      <div id="live"></div>
      <h3 style="margin:30px 0 12px;display:flex;gap:10px;align-items:center">${ic('search')}What we noticed</h3>
      <ul class="looks">${r.features.map(f => `<li>${ic('check', 2)}<span>${esc(f)}</span></li>`).join('')}</ul>
      ${r.missing.length ? `<h3 style="margin:30px 0 12px;display:flex;gap:10px;align-items:center">${ic('camera')}What would help</h3><div class="card" style="padding:16px"><div class="need">${r.missing.map(m => `<div><i>${ic(m[0])}</i><span><b>${esc(m[1])}</b><span class="small" style="display:block">${esc(m[2])}</span></span></div>`).join('')}</div><button class="btn btn-line btn-block" id="addp" style="margin-top:14px">${ic('image')}Add a photo</button></div>` : ''}
      <div class="warn" style="margin:22px 0">${ic('alert', 1.8)}<div>AI cannot confirm a species or whether a mushroom is safe to eat. Wait for expert review.</div></div>
      <div style="display:grid;gap:10px"><button class="btn btn-ochre btn-block" id="req">${ic('users', 2)}Request expert review</button><button class="btn btn-line btn-block" id="unid">${ic('save')}Save as unidentified</button><button class="btn btn-line btn-block" id="liveB" hidden>${ic('spark')}Run live AI check (beta)</button></div>
      </div>
      <aside class="preview"><div class="panel"><h3>Status</h3><ol class="timeline"><li class="done"><i>${ic('check', 2.4)}</i><div>Submitted<small>${esc(o.submitted || FR.fmtD(o.date))}</small></div></li><li class="ai"><i>${ic('spark', 2)}</i><div>AI suggested<small>Provisional, not verified</small></div></li><li><i>${ic('clock', 2)}</i><div>Awaiting expert review<small>Usually within a few days (example)</small></div></li><li><i>${ic('shield', 2)}</i><div>Expert verified<small>Shown on the public map as verified</small></div></li></ol></div>
      <div class="notice">${ic('info')}In production this screen calls a secure server endpoint. No AI keys live in the app.</div></aside></div>`;
    $('#req').onclick = () => { o.status = 'review'; o.reqReview = FR.nowStamp(); FR.save(); location.hash = 'sent-' + o.id; };
    $('#unid').onclick = () => { o.status = 'review'; o.unidentified = true; FR.save(); FR.toast('Saved as unidentified — still visible to reviewers', 'save'); location.hash = 'mine'; };
    if ($('#addp')) $('#addp').onclick = () => { const fi = $('#fileIn'); fi.value = ''; fi.onchange = () => { const f = fi.files[0]; if (!f || !/^image\//.test(f.type)) return FR.toast('That file isn’t an image.', 'alert'); const rd = new FileReader(); rd.onload = () => { const slot = o.photos.findIndex(p => !p); const at = slot < 0 ? o.photos.length : slot; o.photos[at] = { src: rd.result, label: SLOTS[at] ? SLOTS[at][0] : 'Extra' }; o.boost = true; o.aiPending = true; FR.save(); FR.route(); }; rd.readAsDataURL(f); }; fi.click(); };
    liveAI(o);
  };

  /* optional live analysis through the artifact's Claude capability (falls back silently) */
  async function liveAI(o) {
    let sample = null;
    try { sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { sample = null; }
    const b = $('#liveB'); if (!sample || !b) return;
    let lim = {}; try { lim = await sample.limits(); } catch (e) { }
    if (!lim || !lim.images) return;
    b.hidden = false;
    b.onclick = async () => {
      b.disabled = true; b.innerHTML = '<span class="spin" style="width:18px;height:18px;border-width:2px;border-color:rgba(19,32,25,.2);border-top-color:var(--forest)"></span>Analysing photos…';
      try {
        const blobs = [];
        for (const p of o.photos.filter(Boolean).slice(0, 3)) blobs.push(await (await fetch(p.src)).blob());
        const prompt = `You are assisting a fungi recording project in Sri Lanka. Look at the attached photos of ONE wild organism (likely a fungus; could be a slime mould or lichen). Context: substrate "${o.substrate}", habitat "${o.habitat}", district "${o.district}". Notes: "${(o.notes || '').slice(0, 300)}".
Return ONLY JSON: {"candidates":[{"taxon":"Genus or Genus species","common":"short common name or empty","confidence":"low|moderate|high","reason":"one short sentence on visible features"}],"missing":["short request for a better photo"],"caution":"one short sentence"}
Give 2-3 candidates at genus level unless species is very clear. Be honest about uncertainty. Never state or imply anything is edible or safe to eat.`;
        const res = await sample(prompt, { images: blobs, modelTier: 'default' });
        const txt = res.text || ''; const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
        const box = document.createElement('div'); box.className = 'idbox ai fade-in'; box.style.marginTop = '14px';
        box.innerHTML = `<h4>${ic('spark', 2)}Live AI check (beta) · not verified</h4>` + (j.candidates || []).slice(0, 3).map(c => `<div style="padding:8px 0;border-top:1px solid rgba(185,128,31,.25)"><b style="font-size:20px">${esc(c.taxon)}</b> <span class="small">${esc(c.common || '')} · ${esc(c.confidence || '')}</span><div class="small">${esc(c.reason || '')}</div></div>`).join('') + (j.missing && j.missing.length ? `<div class="small" style="margin-top:8px"><b>Would help:</b> ${j.missing.map(esc).join('; ')}</div>` : '') + `<div class="small" style="margin-top:8px">${esc(j.caution || 'Expert review required. Never eat a wild mushroom based on a photo.')}</div>`;
        $('#live').appendChild(box); b.remove();
      } catch (e) { b.disabled = false; b.innerHTML = ic('spark') + 'Run live AI check (beta)'; FR.toast(e && e.code === 'not_granted' ? 'Live AI not allowed in this view' : 'Live check unavailable right now', 'alert'); if (e && e.code === 'not_granted') b.remove(); }
    };
  }

  /* ---------------- SUCCESS ---------------- */
  V.sent = (app, id) => {
    const o = FR.st.mine.find(x => x.id === id); if (!o) { location.hash = 'mine'; return; }
    FR.title = 'Find saved';
    const top = FR.SPECIES[(o.ai || [])[0]] || {}; const q = o.status === 'queued';
    app.innerHTML = `<section class="sent"><div class="sent-in">
      <div class="burst${q ? ' q' : ''}" aria-hidden="true"><i>${ic(q ? 'save' : 'check', 2.6)}</i></div>
      <h1>Find saved in this browser</h1>
      <p class="lede" style="margin:12px auto 0;text-align:center">${q ? 'You’re in field mode. Your find from ' + esc(o.district || 'Sri Lanka') + ' District is saved in this browser for the demo.' : 'Your find from ' + esc(o.district || 'Sri Lanka') + ' District is saved in this browser. The review result here is simulated.'}</p>
      <div class="card sent-card"><div class="ph"><img src="${esc(FR.thumb(o))}" alt=""></div><div><b class="num">${esc(o.id)}</b><div class="small">${FR.fmtD(o.date)} · ${o.photos.filter(Boolean).length} photos · ${o.hide ? 'exact location hidden' : 'exact location public'}</div><div style="margin-top:8px">${FR.chip(q ? 'queued' : 'review')}</div>${!q && top.name ? `<div class="small" style="margin-top:8px">AI suggestion: <i>${esc(top.name)}</i> (not verified)</div>` : ''}</div></div>
      <ol class="timeline" style="max-width:420px;margin:24px auto 0">${q ? `<li class="done"><i>${ic('check', 2.4)}</i><div>Saved on this phone</div></li><li><i>${ic('refresh', 2)}</i><div>Server sync planned</div></li><li><i>${ic('spark', 2)}</i><div>AI suggestion, then expert review</div></li>` : `<li class="done"><i>${ic('check', 2.4)}</i><div>Saved locally</div></li><li class="ai"><i>${ic('spark', 2)}</i><div>AI suggestion added</div></li><li><i>${ic('clock', 2)}</i><div>Expert review in live build</div></li>`}</ol>
      <div class="row" style="justify-content:center;margin-top:28px"><a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record another find</a><a class="btn btn-line" href="#mine">View my finds</a></div>
    </div></section>`;
  };

  /* ---------------- MY FINDS ---------------- */
  FR.myObs = () => FR.st.mine.map(o => FR.st.ov[o.id] ? Object.assign({}, o, FR.st.ov[o.id]) : o).concat(FR.allObs().filter(o => o.by === FR.myName() && !FR.st.mine.some(m => m.id === o.id)));
  V.mine = (app) => {
    if (!FR.need('contributor', app)) return;
    FR.title = 'My finds';
    const mine = FR.myObs(); const saved = FR.st.saved.map(FR.get).filter(Boolean);
    const tabs = [['all', 'All'], ['draft', 'Drafts'], ['rev', 'In review'], ['verified', 'Verified'], ['saved', 'Saved']];
    const sel = { all: mine.filter(o => o.status !== 'draft'), draft: mine.filter(o => o.status === 'draft'), rev: mine.filter(o => ['ai', 'review', 'evidence', 'queued'].includes(o.status)), verified: mine.filter(o => o.status === 'verified'), saved };
    let tab = FR.mineTab || 'all';
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:28px"><div class="wrap">
      <div class="between"><h1 style="font-size:clamp(40px,5vw,72px)">My finds</h1><a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record a find</a></div>
      <div class="kpis" style="margin-top:26px"><div class="kpi"><span>Submitted</span><b class="num">${sel.all.length}</b></div><div class="kpi"><span>Expert verified</span><b class="num">${sel.verified.length}</b></div><div class="kpi"><span>In review</span><b class="num">${sel.rev.length}</b></div><div class="kpi"><span>Drafts</span><b class="num">${sel.draft.length}</b></div></div>
    </div></section>
    <section class="band tight"><div class="wrap mine-grid">
      <div>${(() => { const qn = mine.filter(o => o.status === 'queued').length; return qn ? `<div class="outbox glass-f"><span class="ob-i">${ic(FR.offline() ? 'wifioff' : 'refresh', 2)}</span><span><b>${qn} find${qn > 1 ? 's' : ''} saved in this browser</b><small>${FR.offline() ? (FR.st.fieldMode ? 'Field mode is on. Turn it off when you have signal.' : 'No connection. Your demo record stays on this device.') : 'Local demo records. Server sync is planned.'}</small></span><button class="btn btn-ochre btn-sm" id="obGo">${FR.st.fieldMode ? 'Turn off field mode' : 'Check saved finds'}</button></div>` : ''; })()}<div class="pills" id="mt" style="margin-bottom:16px">${tabs.map(t => `<button class="pill${t[0] === tab ? ' on' : ''}" data-t="${t[0]}">${t[1]} <span class="small num" style="color:inherit;opacity:.7">${sel[t[0]].length}</span></button>`).join('')}</div><div class="mine-list" id="ml"></div></div>
      <aside class="side-card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><b style="font-family:var(--serif);font-size:20px;font-weight:450">My map</b><span class="small">${new Set(sel.all.map(o => o.district)).size} districts</span></div><div class="fig" id="mm"></div></aside>
    </div></section>${FR.footer()}`;
    const draw = () => {
      const L = sel[tab];
      $('#ml').innerHTML = L.length ? L.map(o => {
        if (o.status === 'draft') return `<div class="oc" style="cursor:default"><span class="ph">${o.photos && o.photos.find(Boolean) ? `<img src="${esc(o.photos.find(Boolean).src)}" alt="">` : ''}</span><span><b style="font-style:normal">Unsubmitted find</b>${FR.chip('draft')}<span class="meta"><span>${ic('image')}${o.photos.filter(Boolean).length}/3 photos</span><span>${ic('pin')}${esc(o.district || 'No location')}</span></span></span><span class="row" style="gap:6px"><a class="btn btn-forest btn-sm" href="#record-${o.id}">Resume</a><button class="ibtn" data-del="${o.id}" aria-label="Delete draft">${ic('trash')}</button></span></div>`;
        const extra = o.status === 'evidence' ? `<div class="notice" style="margin:-4px 0 4px;background:#f5dccf;color:#8a3d1d">${ic('camera')}${esc(o.note || 'More photos requested')}</div>` : '';
        const href = o.aiRes && o.status === 'ai' ? '#ai-' + o.id : '#obs-' + o.id;
        return FR.obsCard(o).replace(`href="#obs-${o.id}"`, `href="${href}"`) + extra;
      }).join('') : `<div class="empty">${ic(tab === 'saved' ? 'save' : 'mush')}<b>${tab === 'saved' ? 'Nothing saved yet' : tab === 'draft' ? 'No drafts' : 'No finds here yet'}</b>${tab === 'saved' ? 'Tap Save on any sighting to keep it here.' : 'Your next walk could change that.'}<div style="margin-top:14px"><a class="btn btn-ochre btn-sm" href="${tab === 'saved' ? '#explore' : '#record'}">${tab === 'saved' ? 'Explore sightings' : 'Record a find'}</a></div></div>`;
      $$('[data-del]').forEach(b => b.onclick = () => { FR.dialog(`<h3>Delete this draft?</h3><p class="small">Photos and details in this draft will be removed.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="dd">${ic('trash')}Delete</button></div>`, box => { box.querySelector('#dd').onclick = () => { FR.st.mine = FR.st.mine.filter(x => x.id !== b.dataset.del); FR.save(); FR.closeDlg(); FR.toast('Draft deleted', 'trash'); FR.route(); }; }); });
    };
    if ($('#obGo')) $('#obGo').onclick = () => { if (FR.st.fieldMode) FR.setField(false); else if (!FR.syncOutbox()) FR.toast('Still offline. Your demo finds remain in this browser.', 'wifioff'); };
    $$('#mt .pill').forEach(b => b.onclick = () => { tab = FR.mineTab = b.dataset.t; $$('#mt .pill').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
    FR.svgMap($('#mm'), { obs: sel.all.filter(o => o.lat != null && o.status !== 'queued'), theme: 'dark', onPin: id => location.hash = 'obs-' + id });
  };

  /* ---------------- PROFILE ---------------- */
  V.profile = (app) => {
    if (!FR.need('contributor', app)) return;
    FR.title = 'Profile';
    const mine = FR.myObs().filter(o => o.status !== 'draft'); const ver = mine.filter(o => o.status === 'verified');
    const p = FR.st.prefs;
    const sw = (k, t, s, i) => `<button class="switch-row light-sw" role="switch" aria-checked="${!!p[k]}" data-k="${k}"><span style="display:flex;gap:14px;align-items:center">${ic(i)}<span class="t"><b>${t}</b><span>${s}</span></span></span><span class="sw"></span></button>`;
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:36px"><div class="wrap">
      <div class="prof-head"><div class="avatar">RA</div><div><h1 style="font-size:clamp(36px,4.4vw,60px)">${FR.esc(FR.myName())}</h1><p class="small" style="margin:6px 0 0">Sample contributor · Kandy · joined 2025 <span class="demo">SAMPLE ACCOUNT</span></p></div>
      <div class="row"><a class="btn btn-line" href="#mine">${ic('list')}My finds</a><a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record</a></div></div>
      <div class="kpis" style="margin-top:28px"><div class="kpi"><span>Observations</span><b class="num">${mine.length}</b></div><div class="kpi"><span>Verified discoveries</span><b class="num">${ver.length}</b></div><div class="kpi"><span>Districts</span><b class="num">${new Set(mine.map(o => o.district)).size}</b></div><div class="kpi"><span>Genera</span><b class="num">${new Set(ver.map(o => o.sp)).size}</b></div></div>
    </div></section>
    <section class="band tight"><div class="wrap mine-grid">
      <div>
        <h2 style="font-size:clamp(26px,3vw,38px);margin-bottom:16px">Verified discoveries</h2>
        ${ver.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${ver.map(o => FR.findCard(o).replace('class="find"', 'class="find" style="width:auto"')).join('')}</div>` : `<div class="empty">${ic('shield')}<b>No verified finds yet</b>Once a reviewer confirms a record it appears here.</div>`}
      </div>
      <aside>
        <div class="panel"><h3>Privacy</h3>
          ${sw('hide', 'Hide exact locations by default', 'Public pins show an approximate area.', 'eyeoff')}
          ${sw('showName', 'Show my name on public records', 'Otherwise records show “Contributor”.', 'user')}
          ${sw('contact', 'Let the research team contact me', 'About my records only.', 'mail')}
          ${sw('notify', 'Email me when a find is reviewed', 'One message per review.', 'shield')}
        </div>
        <div class="panel"><h3>Field mode</h3><button class="switch-row light-sw" role="switch" aria-checked="${!!FR.st.fieldMode}" id="pfField" style="border-top:0;padding-top:0"><span style="display:flex;gap:14px;align-items:center">${ic('wifioff')}<span class="t"><b>Work offline</b><span>Record with no signal. This prototype stores finds in this browser; server sync is planned for the live build.</span></span></span><span class="sw"></span></button></div>
        <div class="panel"><h3>Your data</h3><p class="small">A copy of everything you have submitted.</p><button class="btn btn-line btn-sm" id="dl">${ic('down')}Download my data</button></div>
        <div class="panel" style="border-color:rgba(162,79,44,.3)"><h3 style="color:var(--rust)">Delete account</h3><p class="small">Removes your profile. This can’t be undone.</p><button class="btn btn-line btn-sm" id="del" style="color:var(--rust);border-color:rgba(162,79,44,.45)">${ic('trash')}Delete my account</button></div>
      </aside>
    </div></section>${FR.footer()}`;
    $$('[data-k]').forEach(b => b.onclick = () => { p[b.dataset.k] = !p[b.dataset.k]; b.setAttribute('aria-checked', p[b.dataset.k]); FR.save(); FR.toast('Privacy setting saved', 'lock'); });
    $('#pfField').onclick = e => { FR.setField(!FR.st.fieldMode); e.currentTarget.setAttribute('aria-checked', !!FR.st.fieldMode); };
    $('#dl').onclick = () => FR.download('fungal-roots-my-data.json', JSON.stringify({ user: FR.myName(), note: 'Sample prototype export', observations: mine.map(o => ({ id: o.id, date: o.date, district: o.district, place: o.place, lat: o.lat, lon: o.lon, status: o.status, habitat: o.habitat, substrate: o.substrate })) }, null, 2), 'application/json');
    $('#del').onclick = () => FR.dialog(`<h3>Delete your account?</h3><p class="small">In production this removes your profile and asks whether to keep anonymised records for research. In this prototype it clears your demo data and signs you out.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="dx">Delete demo data</button></div>`, box => box.querySelector('#dx').onclick = () => { FR.st.mine = []; FR.st.saved = []; FR.save(); FR.closeDlg(); FR.signOut(); });
  };
})(window.FR);
