/* Fungal Roots — contributor flow: sign in, record, AI, my finds, profile */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  const V = FR.views;


  /* ---------------- SIGN IN ---------------- */
  const stage = () => `<div class="stage" id="hero">
        <img class="stage-photo" src="img/sp-amanita.jpg" alt="A red Amanita mushroom growing among leaves on a forest floor">
        <div class="stage-copy">
          <span class="stage-kicker">Fungal Roots <i></i> field notes</span>
          <h2>Notice what<br>grows around us.</h2>
          <p>Photograph a find. Mark the place. Build a clearer picture of fungi across Sri Lanka.</p>
          <div class="stage-rule"><span>01 / 03</span><span>Photo · place · details</span></div>
        </div>
      </div>`;
  const pwField = (id, label, auto) => `<div class="fld">${ic('lock')}<input id="${id}" type="password" autocomplete="${auto}" placeholder=" " required><label for="${id}">${label}</label><button type="button" class="fld-eye" data-eye="${id}" aria-label="Show password">${ic('eye')}</button></div>`;
  const wireEyes = root => root.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const i = root.querySelector('#' + b.dataset.eye); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  const busy = (btn, on, label) => { btn.disabled = on; btn.innerHTML = on ? '<span class="spin" aria-hidden="true"></span>' + label : label; };
  const landing = () => { const next = FR.afterSignIn; FR.afterSignIn = null; return next && next !== 'signin' && next !== 'password' ? next : FR.st.role === 'staff' ? FR.staffHome() : 'mine'; };

  /* ---------------- CREATE AN ACCOUNT ---------------- */
  V.signup = (app) => {
    FR.title = 'Join Fungal Roots';
    if (FR.me) { location.hash = landing(); return; }
    const mode = FR.site.signupMode;
    if (mode !== 'open') { location.hash = 'signin'; return; }
    app.innerHTML = `<section class="signin">${stage()}
      <div class="sform"><div class="sform-in">
        <div class="sform-top"><img class="mark" src="img/mark-green.png" alt="" width="36" height="45"><span>FUNGAL ROOTS / SRI LANKA</span></div>
        <span class="sform-kicker">Join the community</span>
        <h1>Create an account</h1>
        <p class="lede">Record the fungi you find, follow each identification and add to Sri Lanka’s shared record.</p>
        <form id="uf" novalidate style="margin-top:24px">
          <div class="fld">${ic('user')}<input id="un" autocomplete="name" maxlength="120" placeholder=" " required><label for="un">Full name</label></div>
          <div class="fld">${ic('mail')}<input id="ue" type="email" autocomplete="email" inputmode="email" placeholder=" " required><label for="ue">Email address</label></div>
          ${pwField('up', 'Choose a password', 'new-password')}
          <p class="small" style="margin:0 0 6px;color:var(--muted)">At least 10 characters, with letters and a number.</p>
          <div class="hp" aria-hidden="true"><label for="uw">Website</label><input id="uw" tabindex="-1" autocomplete="off"></div>
          <p class="small" id="uErr" role="alert" style="color:var(--rust);min-height:20px;margin:6px 0 10px"></p>
          <button class="btn btn-forest btn-block" type="submit" id="uBtn" style="min-height:54px">Create account ${ic('ar', 2)}</button>
          <p class="small" style="margin:12px 0 0;color:var(--muted)">By creating an account you agree to the <a href="#page-terms">terms of use</a> and the <a href="#page-privacy">privacy policy</a>.</p>
        </form>
        <p class="sform-disclaimer">Already have an account? <a href="#signin">Sign in</a></p>
      </div></div></section>`;
    FR.heroEl = $('#hero'); wireEyes(app); $('#un').focus({ preventScroll: true });
    $('#uf').onsubmit = async e => {
      e.preventDefault(); const btn = $('#uBtn'), err = $('#uErr'); err.textContent = '';
      const name = $('#un').value.trim(), email = $('#ue').value.trim(), pw = $('#up').value;
      if (name.length < 2) { err.textContent = 'Enter your full name.'; shake($('#uf')); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Enter a valid email address.'; shake($('#uf')); return; }
      btn.disabled = true;
      try {
        const r = await FR.signUp(name, email, pw, $('#uw').value);
        if (r.user) { FR.toast('Welcome to Fungal Roots, ' + r.user.name.split(' ')[0], 'check'); location.hash = 'record'; }
        else { err.style.color = 'var(--moss)'; err.textContent = r.message || 'Request received.'; }
      } catch (x) {
        err.innerHTML = x.code === 'email_taken' ? `${esc(x.message)} <a href="#signin">Sign in</a>` : esc(x.message); btn.disabled = false; shake($('#uf'));
      }
    };
  };

  /* ---------------- INVITE LINK ---------------- */
  V.join = async (app, token) => {
    FR.title = 'Join Fungal Roots';
    if (FR.me) { location.hash = landing(); return; }
    app.innerHTML = `<section class="signin">${stage()}<div class="sform"><div class="sform-in"><div class="shimmer" style="height:200px"></div></div></div></section>`;
    FR.heroEl = $('#hero');
    let inv; try { inv = await FR.api('/invites/' + encodeURIComponent(token)); } catch (e) {
      if (!/^#join-/.test(location.hash)) return;
      app.innerHTML = `<section class="signin">${stage()}<div class="sform"><div class="sform-in"><span class="sform-kicker">Invite</span><h1>Link no longer valid</h1><p class="lede">${esc(e.message)}</p><p style="margin-top:24px"><a class="btn btn-forest" href="#signin">Go to sign in</a></p></div></div></section>`; FR.heroEl = $('#hero'); return; }
    if (!/^#join-/.test(location.hash)) return;
    app.innerHTML = `<section class="signin">${stage()}<div class="sform"><div class="sform-in">
      <div class="sform-top"><img class="mark" src="img/mark-green.png" alt="" width="36" height="45"><span>FUNGAL ROOTS / SRI LANKA</span></div>
      <span class="sform-kicker">You are invited</span><h1>Create your login</h1>
      <p class="lede">You will join as ${inv.role === 'reviewer' ? 'a reviewer who checks identifications' : 'a contributor who records finds'}.</p>
      <form id="jf" novalidate style="margin-top:24px">
        <div class="fld">${ic('user')}<input id="jn" autocomplete="name" maxlength="120" placeholder=" " required><label for="jn">Full name</label></div>
        <div class="fld">${ic('mail')}<input id="je" type="email" autocomplete="username" inputmode="email" placeholder=" " value="${esc(inv.email || '')}" ${inv.email ? 'readonly' : ''} required><label for="je">Email address</label></div>
        ${pwField('jp', 'Choose a password', 'new-password')}
        <p class="small" style="margin:0 0 6px;color:var(--muted)">At least 10 characters, with letters and a number.</p>
        <p class="small" id="jErr" role="alert" style="color:var(--rust);min-height:20px;margin:6px 0 10px"></p>
        <button class="btn btn-forest btn-block" type="submit" id="jBtn" style="min-height:54px">Create login ${ic('ar', 2)}</button>
      </form></div></div></section>`;
    FR.heroEl = $('#hero'); wireEyes(app); $('#jn').focus({ preventScroll: true });
    $('#jf').onsubmit = async e => {
      e.preventDefault(); const btn = $('#jBtn'), err = $('#jErr'); err.textContent = ''; btn.disabled = true;
      try {
        await FR.api('/invites/' + encodeURIComponent(token) + '/accept', { method: 'POST', body: { name: $('#jn').value, email: $('#je').value, password: $('#jp').value } });
        const u = await FR.signIn($('#je').value.trim(), $('#jp').value);
        FR.toast('Welcome, ' + u.name.split(' ')[0], 'check'); location.hash = u.role === 'contributor' ? 'record' : FR.staffHome();
      } catch (x) { err.textContent = x.message; btn.disabled = false; shake($('#jf')); }
    };
  };

  V.signin = (app) => {
    FR.title = 'Sign in';
    if (FR.me) { location.hash = FR.me.mustChangePassword ? 'password' : landing(); return; }
    app.innerHTML = `<section class="signin">${stage()}
      <div class="sform"><div class="sform-in">
        <div class="sform-top"><img class="mark" src="img/mark-green.png" alt="" width="36" height="45"><span>FUNGAL ROOTS / SRI LANKA</span></div>
        <span class="sform-kicker">Your field journal</span>
        <h1>Sign in</h1>
        <p class="lede">Record finds and follow each identification.</p>
        <form id="sf" novalidate style="margin-top:24px">
          <div class="fld">${ic('mail')}<input id="em" type="email" autocomplete="username" inputmode="email" placeholder=" " required><label for="em">Email address</label></div>
          ${pwField('pw', 'Password', 'current-password')}
          <p class="small" id="sErr" role="alert" style="color:var(--rust);min-height:20px;margin:6px 0 10px"></p>
          <button class="btn btn-forest btn-block" type="submit" id="sBtn" style="min-height:54px">Sign in ${ic('ar', 2)}</button>
        </form>
        <p class="sform-disclaimer"><button type="button" class="linkbtn" id="fgPw">Forgot your password?</button></p>
        ${FR.site.signupMode === 'open' ? `<p class="sform-disclaimer">New to Fungal Roots? <a href="#signup">Create an account</a></p>` : FR.site.signupMode === 'approval' ? `<p class="sform-disclaimer">New here? <button type="button" class="linkbtn" id="reqAcc">Request an account</button>. An admin approves each one.</p>` : `<p class="sform-disclaimer">Logins are created by the Fungal Roots team. Ask your project coordinator for one.</p>`}
        <p class="sform-disclaimer small-links"><a href="#page-privacy">Privacy</a> · <a href="#page-terms">Terms</a></p>
      </div></div></section>`;
    FR.heroEl = $('#hero');
    wireEyes(app);
    $('#fgPw').onclick = () => FR.dialog(`<h3>Forgot your password?</h3><p class="small">Enter the email you sign in with. An admin resets your password and sends you a temporary one privately.</p>
      <div class="field" style="margin-top:12px"><label for="fgE">Email address</label><input class="input" id="fgE" type="email" autocomplete="username" value="${esc($('#em').value.trim())}"></div>
      <div class="field"><label for="fgN">How should we reach you? (optional)</label><input class="input" id="fgN" maxlength="300" placeholder="e.g. WhatsApp 077 123 4567"></div>
      <p class="small" id="fgErr" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
      <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="fgGo">Send request</button></div>`, box => {
      box.querySelector('#fgE').focus();
      box.querySelector('#fgGo').onclick = async () => { const b = box.querySelector('#fgGo'); b.disabled = true;
        try { await FR.api('/auth/password-help', { method: 'POST', body: { email: box.querySelector('#fgE').value.trim(), note: box.querySelector('#fgN').value.trim() } });
          box.innerHTML = `<h3>Request sent</h3><p class="small">If that email has a login, an admin will reset the password and contact you.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn btn-forest" data-close>Done</button></div>`; }
        catch (x) { box.querySelector('#fgErr').textContent = x.message; b.disabled = false; } };
    });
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
    // Second step: the 6-digit code from the authenticator app, or a recovery code.
    const askCode = ticket => new Promise(done => FR.dialog(`<h3>Enter your sign-in code</h3><p class="small">Open your authenticator app and type the 6-digit code for Fungal Roots. Lost your phone? Use one of your recovery codes.</p>
      <div class="field" style="margin-top:12px"><label for="tfC">Code</label><input class="input otp" id="tfC" inputmode="numeric" autocomplete="one-time-code" maxlength="11" spellcheck="false"></div>
      <p class="small" id="tfE" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
      <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close id="tfX">Cancel</button><button class="btn btn-forest" id="tfGo">Sign in</button></div>`, box => {
      const c = box.querySelector('#tfC'); c.focus(); let finished = false;
      const go = async () => { const b = box.querySelector('#tfGo'); b.disabled = true;
        try { const u = await FR.signIn2fa(ticket, c.value.trim()); finished = true; FR.closeDlg(); done(u); }
        catch (x) { box.querySelector('#tfE').textContent = x.message; b.disabled = false; c.select(); if (x.code === 'ticket_expired') { finished = true; setTimeout(() => { FR.closeDlg(); done(null); }, 1600); } } };
      box.querySelector('#tfGo').onclick = go; c.onkeydown = e => { if (e.key === 'Enter') go(); };
      c.oninput = () => { if (/^\d{6}$/.test(c.value.trim())) go(); };
      box.querySelector('#tfX').addEventListener('click', () => { if (!finished) done(null); });
    }));
    $('#sf').onsubmit = async e => {
      e.preventDefault();
      const email = $('#em').value.trim(), pw = $('#pw').value, err = $('#sErr'), btn = $('#sBtn');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Enter an email like name@example.com.'; shake($('#em').parentNode); $('#em').focus(); return; }
      if (!pw) { err.textContent = 'Enter your password.'; shake($('#pw').parentNode); $('#pw').focus(); return; }
      err.textContent = ''; busy(btn, true, 'Signing in');
      try {
        let u = await FR.signIn(email, pw);
        if (u.twofa) { busy(btn, false, 'Sign in ' + ic('ar', 2)); u = await askCode(u.ticket); if (!u) return; }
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
    } catch (e) { FR.camState = 'blocked'; FR.camStream = null; FR.camMsg = e && e.name === 'NotAllowedError' ? 'Camera access is off. Allow it in your phone’s settings, or use your gallery.' : 'Camera isn’t available here. Use your gallery instead.'; return false; }
  };
  FR.stopCam = () => { FR.camVideo = null; if (FR.camStream) { FR.camStream.getTracks().forEach(t => t.stop()); FR.camStream = null; } if (FR.camState === 'on') FR.camState = ''; };

  /* ---------------- RECORD ---------------- */
  const newDraft = () => ({ id: 'FR-U' + String(Math.floor(Math.random() * 9000) + 1000), photos: [null, null, null], lat: null, lon: null, acc: null, hide: FR.prefs ? FR.prefs.hideExact !== false : true, consentLoc: true, date: FR.today(), substrate: '', habitat: '', notes: '', consent: true, step: 1, by: FR.myName() });
  const SLOTS = [['Top', 'mush'], ['Underside', 'gills'], ['Habitat', 'mount']];
  V.record = (app, param) => {
    FR.title = 'Record a find';
    if (FR.st.role === 'visitor') { FR.afterSignIn = 'record'; location.hash = 'signin'; return; }
    let d = param ? FR.st.mine.find(x => x.id === param && x.status === 'draft') : null;
    d = d ? JSON.parse(JSON.stringify(d)) : (FR.cur && !param ? FR.cur : newDraft());
    if (d.placed === undefined) d.placed = d.lat != null;
    if (FR.recProject) { d.projectId = FR.recProject; FR.recProject = null; }
    if (!FR.openProjectsAt || Date.now() - FR.openProjectsAt > 60e3) { FR.openProjectsAt = Date.now(); FR.loadOpenProjects && FR.loadOpenProjects(); }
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
        ${FR.camState === 'blocked' && empty >= 0 ? `<p class="cam-note glass-d">${esc(FR.camMsg || 'Camera isn’t available here. Use your gallery instead.')}</p>` : ''}
        <button class="vf-fs" id="fsOn" aria-label="Open full-screen camera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
        <div class="vf-ui"><button class="ibtn vfb" id="gal" aria-label="Choose from gallery">${ic('image')}</button><button class="shutter" id="shot" aria-label="${live ? 'Take photo' : 'Add photo'}">${ic('camera', 2)}</button>${live ? `<button class="ibtn vfb" id="flip" aria-label="Switch camera">${ic('refresh')}</button>` : ``}</div></div>
        <div class="slots">${SLOTS.map((sl, i) => `<button class="slot${i === ci && (empty >= 0 || d.target != null) ? ' cur' : ''}" data-i="${i}" aria-label="${sl[0]} photo${d.photos[i] ? ', added. Tap to retake' : ''}">${d.photos[i] ? `<img src="${esc(d.photos[i].src)}" alt=""><span class="ok">${ic('check', 2.6)}</span><span class="x" role="button" data-x="${i}" aria-label="Remove">${ic('x', 2)}</span>` : `<span class="add">${ic('add', 1.8)}</span>`}<span class="lb">${ic(sl[1])}${sl[0]}</span></button>`).join('')}</div>
        <p class="small" style="display:flex;gap:8px;align-items:center">${ic('info')}All three are needed: the top, the underside (gills or pores), and where it grows.</p>
        <div class="flow-bar"><button class="btn btn-ochre" id="next" ${d.photos.every(Boolean) ? '' : 'disabled'}>${d.photos.every(Boolean) ? 'Continue to location ' + ic('ar', 2) : 'Add ' + (3 - d.photos.filter(Boolean).length) + ' more photo' + (3 - d.photos.filter(Boolean).length > 1 ? 's' : '') + ' to continue'}</button></div>`;
    };
    const step2 = () => `<div class="picker"><div class="mapc" id="pk"></div>
        <div class="pk-pin" id="pkPin"><button type="button" class="pk-tip" id="pkTip"></button><svg width="40" height="52" viewBox="0 0 44 56" aria-hidden="true"><path d="M22 54s18-17 18-31A18 18 0 0 0 4 23c0 14 18 31 18 31Z" fill="#e7ad4b" stroke="#fff" stroke-width="3"/><circle cx="22" cy="23" r="6.5" fill="#16382a"/></svg><i class="pk-sh"></i></div>
        <div class="mctl tr" style="top:14px;right:14px"><div class="zoom glass-d"><button id="pzi" aria-label="Zoom in">${ic('add', 2)}</button><button id="pzo" aria-label="Zoom out">${ic('minus', 2)}</button><button id="p3d" class="z3" aria-label="Tilt the map to 3D" aria-pressed="false">3D</button></div></div>
        <button class="btn btn-glass" id="gpsB" style="position:absolute;z-index:4;left:50%;transform:translateX(-50%);bottom:44px;background:rgba(246,241,230,.92);color:var(--forest)">${ic('nav', 2)}Use my current location</button></div>
      <div class="loc-sheet">
        <div class="row" style="justify-content:space-between"><b style="font-family:var(--serif);font-weight:450;font-size:21px">${d.placed && d.district ? esc(d.district) + ' District' : 'Drop a pin or use GPS'}</b>${d.placed ? `<span class="acc ${d.acc && d.acc <= 30 ? '' : 'warn2'}">${ic('gps', 2)}${d.acc ? 'GPS accuracy ±' + d.acc + ' m' : 'Manual pin'}</span>` : ''}</div>
        <p class="small" style="margin:4px 0 14px">${d.placed && d.district ? esc(FR.PROVINCE[d.district] || '') + ' Province · ' + d.lat.toFixed(5) + ', ' + d.lon.toFixed(5) : 'Move the map so the pin sits on the exact spot.'}</p>
        <div class="search" style="position:relative">${ic('search')}<input id="ls" type="search" placeholder="Search a place, e.g. Sinharaja" autocomplete="off" aria-label="Search a place"><div class="suggest glass-l" id="sugg" role="listbox"></div></div>
        <button class="switch-row" role="switch" aria-checked="${d.hide}" id="hideT" style="margin-top:14px"><span style="display:flex;gap:12px;align-items:center">${ic('lock')}<span class="t"><b>Hide exact location publicly</b><span>The public map shows an approximate area. Researchers keep the precise point.</span></span></span><span class="light-sw"><span class="sw" style="${d.hide ? 'background:var(--forest)' : ''}"></span></span></button>
        <label class="check" style="padding-top:12px;border-top:1px solid var(--line)"><input type="checkbox" id="cl" ${d.consentLoc ? 'checked' : ''}><span>Share this location with the Fungal Roots research team<small>Needed to use the record in research and reports.</small></span></label>
      </div>
      <div class="flow-bar"><button class="btn btn-ochre" id="next" ${d.placed && d.district && d.consentLoc ? '' : 'disabled'}>Continue to details ${ic('ar', 2)}</button></div>`;
    const step3 = () => `<div class="card" style="display:grid;grid-template-columns:110px minmax(0,1fr);gap:14px;align-items:center;padding:10px;margin-bottom:22px"><div class="ph" style="height:90px;border-radius:12px">${d.photos[0] ? `<img src="${esc(d.photos[0].src)}" alt="">` : ''}</div><div><b>${d.photos.filter(Boolean).length} photo${d.photos.filter(Boolean).length > 1 ? 's' : ''} · ${esc(d.district || '')} District</b><div class="small">${d.hide ? 'Exact location hidden publicly' : 'Exact location public'} · ${d.acc ? '±' + d.acc + ' m' : 'manual pin'}</div></div></div>
      <div class="field"><label for="dt">${ic('cal')}When did you see it?</label><input class="input" type="date" id="dt" value="${esc(d.date)}" max="${FR.today()}"></div>
      <div class="field"><span class="lab">${ic('log')}What was it growing on?</span><div class="choice" id="subs">${FR.SUBSTRATES.map(s => `<button type="button" aria-pressed="${d.substrate === s}" data-s="${esc(s)}">${d.substrate === s ? ic('check', 2) : ic(FR.SUB_IC[s])}${esc(s)}</button>`).join('')}</div></div>
      ${(FR.openProjects || []).length ? `<div class="field"><label for="pjSel">${ic('flag')}Project (optional)</label><select id="pjSel"><option value="">Not part of a project</option>${FR.openProjects.map(p => `<option value="${esc(p.id)}"${d.projectId === p.id ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select></div>` : ''}
      <div class="field"><label for="hb">${ic('tree')}Habitat</label><select id="hb"><option value="" ${d.habitat ? '' : 'selected'}>Choose a habitat</option>${FR.HABITATS.map(h => `<option ${d.habitat === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></div>
      <div class="field"><label for="nt">${ic('edit')}Notes <span class="small" style="font-weight:400">optional</span></label><textarea class="input" id="nt" maxlength="600" placeholder="Smell, colour change when touched, size next to a coin…">${esc(d.notes)}</textarea></div>
      <label class="check" style="padding:14px 0;border-top:1px solid var(--line)"><input type="checkbox" id="cs" ${d.consent ? 'checked' : ''}><span>I agree to share this observation for research<small>Photos and data may appear in Fungal Roots reports. You can change privacy settings anytime.</small></span></label>
      <div class="warn" style="margin:6px 0 10px">${ic('alert', 1.8)}<div>Identification is for research only. It never tells you a mushroom is safe to eat.</div></div>
      <div class="flow-bar"><button class="btn btn-ochre" id="sub" ${d.substrate && d.consent ? '' : 'disabled'}>${ic('spark', 2)}Submit for identification</button></div>
      ${d.substrate ? '' : '<p class="small" style="text-align:center;margin-top:-6px">Choose what it was growing on to continue.</p>'}`;

    const setLoc = (lat, lon, acc) => {
      d.lat = lat; d.lon = lon; d.acc = acc; d.placed = true; d.district = FR.districtOf(lon, lat);
      if (!d.district) { FR.toast('That point is outside Sri Lanka’s districts. Move the pin onto land.', 'alert'); }
      const g = FR.GAZ.map(p => [p[0], Math.hypot(p[1] - lat, p[2] - lon)]).sort((a, b) => a[1] - b[1])[0];
      d.place = g && g[1] < .15 ? 'Near ' + g[0].split(',')[0] : (d.district ? d.district + ' District' : 'Unknown');
    };
    const refreshSheet = () => { const sheet = $('.loc-sheet'); if (!sheet) return; const tmp = document.createElement('div'); tmp.innerHTML = step2(); sheet.replaceWith(tmp.querySelector('.loc-sheet')); $('.flow-bar').replaceWith(tmp.querySelector('.flow-bar')); bindSheet(); };
    const bindSheet = () => {
      $('#hideT').onclick = () => { d.hide = !d.hide; refreshSheet(); };
      $('#cl').onchange = e => { d.consentLoc = e.target.checked; $('#next').disabled = !(d.placed && d.district && d.consentLoc); };
      const ls = $('#ls'), sg = $('#sugg');
      ls.oninput = () => { const q = ls.value.trim().toLowerCase(); if (q.length < 2) { sg.classList.remove('open'); return; } const hits = FR.GAZ.filter(p => p[0].toLowerCase().includes(q)).slice(0, 6); sg.innerHTML = hits.length ? hits.map(p => `<button type="button" data-la="${p[1]}" data-lo="${p[2]}">${ic('pin')}${esc(p[0])}</button>`).join('') : `<div class="small" style="padding:12px 14px">No match. Drag the pin instead.</div>`; sg.classList.add('open'); };
      sg.onclick = e => { const b = e.target.closest('button'); if (!b) return; const la = +b.dataset.la, lo = +b.dataset.lo; setLoc(la, lo, null); sg.classList.remove('open'); moveMarker(true); refreshSheet(); };
      $('#next').onclick = () => { d.step = 3; render(); };
    };
    let moveMarker = () => { };
    let gpsFix = () => { };
    const bindStep2 = () => {
      bindSheet();
      if (d.lat == null) { d.lat = 7.2989; d.lon = 80.6402; d.acc = null; d.placed = false; d.district = null; }
      const start = [d.lon, d.lat];
      const accFC = () => d.acc ? FR.circle(d.lon, d.lat, Math.max(d.acc, 8)) : FR.circle(d.lon, d.lat, 1);
      FR.glMap($('#pk'), { theme: 'paper', center: start, zoom: d.placed ? 16 : 12.5 }).then(m => {
        if (!$('#pk')) { if (m) m.remove(); return; }
        if (!m) {
          const el = $('#pk'); el.style.display = 'grid'; if ($('#pkPin')) $('#pkPin').remove();
          const draw = () => { const svg = FR.svgMap(el, { obs: [], pins: false, theme: 'dark', focus: [d.lat, d.lon], focusSpan: 40, point: [d.lat, d.lon] }); svg.addEventListener('click', e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); const lon = q.x / (Math.cos(7.8 * Math.PI / 180) * 100) + 79.5, lat = 9.9 - q.y / 100; setLoc(lat, lon, null); draw(); refreshSheet(); }); };
          draw(); moveMarker = draw; FR.toast('Simple map mode: tap the map to place the pin.', 'info'); return;
        }
        pickerMap = m;
        $('#pk').classList.add('paper-map');
        m.addControl(new maplibregl.ScaleControl({ maxWidth: 100 }), 'bottom-left');
        FR.mapCredit(m, 'tl');
        if (m.__satKind === 'google') FR.setBase(m, 'sat');
        FR.baseTile(m, $('.picker'), { cls: 'pk-bt' });
        const me = FR.meDot(m);
        if (d.placed && d.acc) me.set(d.lat, d.lon, d.acc);
        m.addSource('pk-line', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        m.addLayer({ id: 'pk-line', type: 'line', source: 'pk-line', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#3b82f6', 'line-width': 3, 'line-dasharray': [.1, 2], 'line-opacity': .9 } });
        FR.GAZ.forEach(p => { const e = document.createElement('div'); e.className = 'dlabel'; e.innerHTML = '<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--forest);margin-right:6px;vertical-align:1px"></span>' + esc(p[0]); new maplibregl.Marker({ element: e, anchor: 'left' }).setLngLat([p[2], p[1]]).addTo(m); });
        const zc = () => $('#pk') && $('#pk').classList.toggle('zfar', m.getZoom() < 13.5); m.on('zoom', zc); zc();
        const pin = $('#pkPin'), tip = $('#pkTip');
        let prog = false, tapMove = false;
        const paintTip = () => { tip.textContent = d.placed ? (d.place || 'Pin set') : 'Tap to set the pin here'; tip.classList.toggle('set', !!d.placed); };
        const line = () => {
          const c = m.getCenter(), g = me.pos, f = [];
          if (g && d.placed && Math.hypot((c.lng - g[0]) * 111320 * Math.cos(c.lat * Math.PI / 180), (c.lat - g[1]) * 111320) > 4) f.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [g, [c.lng, c.lat]] } });
          m.getSource('pk-line').setData({ type: 'FeatureCollection', features: f });
        };
        const place = () => { const c = m.getCenter(); setLoc(c.lat, c.lng, null); refreshSheet(); paintTip(); line(); };
        m.on('movestart', () => { if (!prog) pin.classList.add('lift'); });
        m.on('move', line);
        m.on('moveend', e => {
          pin.classList.remove('lift');
          if (prog && !e.originalEvent) { prog = false; paintTip(); line(); return; }
          prog = false;
          if (e.originalEvent || tapMove) { tapMove = false; place(); }
        });
        m.on('click', e => { tapMove = true; m.easeTo({ center: e.lngLat, duration: 380 }); });
        tip.onclick = () => place();
        gpsFix = (la, lo, acc) => me.set(la, lo, acc);
        moveMarker = (fly, z) => { prog = true; if (fly) m.flyTo({ center: [d.lon, d.lat], zoom: z || 14.5, duration: 1100 }); else m.jumpTo({ center: [d.lon, d.lat] }); paintTip(); line(); };
        paintTip(); line();
        $('#pzi').onclick = () => m.zoomIn(); $('#pzo').onclick = () => m.zoomOut();
        $('#p3d').onclick = () => { const on = m.getPitch() < 5; m.easeTo({ pitch: on ? 58 : 0, duration: 700 }); $('#p3d').setAttribute('aria-pressed', on); };
      });
      $('#gpsB').onclick = () => {
        const b = $('#gpsB'); b.innerHTML = '<span class="spin" style="width:18px;height:18px;border-width:2px;border-color:rgba(14,38,25,.2);border-top-color:var(--forest)"></span>Finding you…';
        const reset = () => { b.innerHTML = ic('nav', 2) + 'Use my current location'; };
        const fail = msg => { reset(); FR.toast(msg, 'alert'); };
        if (!navigator.geolocation) return fail('This device cannot share its location. Drop the pin on the map.');
        let done = false; const t = setTimeout(() => { if (!done) { done = true; fail('No GPS fix yet. Drop the pin on the map instead.'); } }, 12000);
        navigator.geolocation.getCurrentPosition(p => {
          if (done) return; done = true; clearTimeout(t);
          const { latitude: la, longitude: lo, accuracy } = p.coords;
          if (!FR.districtOf(lo, la)) return fail('You appear to be outside Sri Lanka. Drop the pin on the map.');
          setLoc(la, lo, Math.round(accuracy)); gpsFix(la, lo, accuracy); moveMarker(true, 17.4); refreshSheet(); reset();
        }, err => { if (done) return; done = true; clearTimeout(t); fail(err && err.code === 1 ? 'Location access is blocked. Allow it in your browser, or drop the pin on the map.' : 'Could not get your location. Drop the pin on the map.'); }, { enableHighAccuracy: true, timeout: 11000, maximumAge: 0 });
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
          if (!FR.camStream) { const ok = await FR.startCam(); if (!ok) { FR.toast(FR.camMsg, 'camera'); render(); return; } }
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
          if ($('#cfTorch')) $('#cfTorch').onclick = async e => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'; try { await track.applyConstraints({ advanced: [{ torch: on }] }); b.setAttribute('aria-pressed', on); } catch (x) { FR.toast('Torch is not available on this camera.', 'info'); } };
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
        if ($('#pjSel')) $('#pjSel').onchange = e => { d.projectId = e.target.value || null; };
        $('#nt').oninput = e => d.notes = e.target.value;
        $('#cs').onchange = e => { d.consent = e.target.checked; $('#sub').disabled = !(d.substrate && d.consent); };
        $('#sub').onclick = async () => {
          const btn = $('#sub'), label = btn.innerHTML;
          const o = JSON.parse(JSON.stringify(d)); delete o.step;
          const keep = () => { o.status = 'queued'; o.submitted = FR.nowStamp(); const i = FR.st.mine.findIndex(x => x.id === o.id); if (i >= 0) FR.st.mine.splice(i, 1); FR.st.mine.unshift(o); if (!FR.save()) return false; FR.cur = null; location.hash = 'sent-' + o.id; return true; };
          if (FR.offline()) { keep(); return; }
          btn.disabled = true; btn.innerHTML = '<span class="spin" style="width:18px;height:18px;border-width:2px;border-color:rgba(14,38,25,.2);border-top-color:var(--forest)"></span>Sending…';
          try {
            const { obs, failed } = await FR.submitObs(o);
            FR.st.mine = FR.st.mine.filter(x => x.id !== o.id); FR.cur = null; FR.save();
            if (failed) FR.toast(failed + ' photo' + (failed > 1 ? 's' : '') + ' could not be sent. Open the find to add them again.', 'alert');
            location.hash = 'ai-' + obs.id;
          } catch (e) {
            if (e.offline) { if (keep()) FR.toast('No connection. Saved on this phone and sent when you are back online.', 'wifioff'); }
            else { btn.disabled = false; btn.innerHTML = label; FR.toast(e.message || 'Could not send this find. Try again.', 'alert'); }
          }
        };
      }
    };
    FR.cameraAttempted = false;
    render();
  };

  /* ---------------- AI RESULT ---------------- */
  const TO_UI = { low: 'low', medium: 'moderate', high: 'high' };
  const NEED = { top: ['mush', 'A clear photo of the top', 'Shows the cap shape and colour'], underside: ['gills', 'A photo of the underside', 'Gills, pores or teeth help most'], habitat: ['mount', 'A photo of where it grows', 'The wood, soil or leaf litter around it'], 'stem base': ['mush', 'The base of the stem', 'Dig gently to show how it joins the ground'], 'cross section': ['mush', 'A cut through the middle', 'Shows the flesh and any colour change'], 'scale reference': ['search', 'Something for scale', 'A coin or a ruler beside it'] };
  const aiHead = o => `<div class="flow-wrap" style="grid-template-columns:minmax(0,640px) minmax(0,1fr)"><div>
      <div class="row" style="justify-content:space-between"><a class="ibtn" href="#mine" aria-label="Back to My finds">${ic('al')}</a><span class="chip st-ai">${ic('spark', 2)}Computer suggestion, not verified</span></div>
      <h1 style="font-size:clamp(34px,4vw,52px);margin:18px 0 18px">Identification insight</h1>
      <div class="card" style="display:grid;grid-template-columns:120px minmax(0,1fr);gap:16px;align-items:center;padding:10px"><div class="ph" style="height:110px;border-radius:14px"><img src="${esc(FR.thumb(o))}" alt=""></div><div><b class="num">${esc(o.id)}</b><div class="small">${esc(o.district || '')} District · observed ${FR.fmtD(o.date)}</div><div style="margin-top:8px">${FR.chip(o.status)}</div></div></div>`;
  V.ai = async (app, id) => {
    const here = () => location.hash.slice(1) === 'ai-' + id;
    let o = FR.get(id);
    if (!o) { app.innerHTML = '<div class="wrap page-top"><div class="shimmer" style="height:160px"></div></div>'; o = await FR.fetchObs(id); if (!here()) return; if (!o) { location.hash = 'mine'; return; } }
    FR.title = 'Identification insight';
    const show = r => {
      if (!here()) return;
      const res = r || o.aiResult;
      const cands = (res && res.candidates) || [];
      const need = ((res && res.photos_needed) || []).map(k => NEED[k]).filter(Boolean);
      const top = cands[0];
      app.innerHTML = aiHead(o) + (top ? `
      <p class="small" style="margin:22px 0 4px">Possible match</p>
      <h2 class="taxon" style="font-size:clamp(34px,4vw,48px)">${esc(FR.spName(top.genus.toLowerCase()))}</h2>
      <p class="small" style="margin:6px 0 14px">${({ high: 'A strong match on visible features. Still needs expert review.', medium: 'A moderate match based on the photos. Still needs expert review.', low: 'A weak match. More photos would help a lot.' })[top.confidence]}</p>
      <div style="display:grid;gap:10px">${cands.map((c, i) => { const k = c.genus.toLowerCase(), s = FR.SPECIES[k], cf = TO_UI[c.confidence]; const body = `<span class="ph">${s ? `<img src="${FR.spImg(s)}" alt="">` : ''}</span><span><b>${esc(FR.spName(k))}</b>${s ? `<span class="small" style="display:block">${esc(s.common)}</span>` : ''}<span class="meter ${cf}" aria-label="${FR.CONF[cf]}"><i></i><i></i><i></i></span></span><span class="small">${FR.CONF[cf]}</span>`; return s ? `<a class="cand${i ? '' : ' top'}" href="#sp-${k}">${body}</a>` : `<div class="cand${i ? '' : ' top'}">${body}</div>`; }).join('')}</div>
      ${cands.some(c => c.features) ? `<h3 style="margin:30px 0 12px;display:flex;gap:10px;align-items:center">${ic('search')}What we noticed</h3><ul class="looks">${cands.filter(c => c.features).map(c => `<li>${ic('check', 2)}<span><b>${esc(c.genus)}:</b> ${esc(c.features)}</span></li>`).join('')}</ul>` : ''}`
        : `<h2 class="taxon" style="font-size:clamp(30px,3.6vw,42px);margin-top:22px">No suggestion</h2><p class="small" style="margin:8px 0 0">${res && res.is_fungus === 'no' ? 'This does not look like a fungus. A reviewer will check it.' : 'The photos did not show enough to suggest a genus. A reviewer will look at it.'}</p>`) + `
      ${res && res.note ? `<p class="small" style="margin-top:16px">${esc(res.note)}</p>` : ''}
      ${need.length ? `<h3 style="margin:30px 0 12px;display:flex;gap:10px;align-items:center">${ic('camera')}What would help</h3><div class="card" style="padding:16px"><div class="need">${need.map(m => `<div><i>${ic(m[0])}</i><span><b>${esc(m[1])}</b><span class="small" style="display:block">${esc(m[2])}</span></span></div>`).join('')}</div>${o.photos.length < 4 ? `<button class="btn btn-line btn-block" id="addp" style="margin-top:14px">${ic('camera')}Add a photo</button>` : ''}</div>` : ''}
      <div class="warn" style="margin:22px 0">${ic('alert', 1.8)}<div>${esc((res && res.disclaimer) || 'This is a suggestion, not an identification. It never says whether a mushroom is safe to eat.')}</div></div>
      <div style="display:grid;gap:10px"><a class="btn btn-ochre btn-block" href="#sent-${esc(o.id)}">${ic('users', 2)}Send for expert review</a></div>
      </div>
      <aside class="preview"><div class="panel"><h3>Status</h3><ol class="timeline"><li class="done"><i>${ic('check', 2.4)}</i><div>Submitted<small>${FR.fmtD(o.date)}</small></div></li><li class="ai"><i>${ic('spark', 2)}</i><div>Computer suggestion<small>Provisional, not verified</small></div></li><li><i>${ic('clock', 2)}</i><div>Awaiting expert review<small>A reviewer checks every record</small></div></li><li><i>${ic('shield', 2)}</i><div>Expert verified<small>Shown on the public map as verified</small></div></li></ol></div></aside></div>`;
      const ad = $('#addp');
      if (ad) ad.onclick = () => { const fi = $('#fileIn'); fi.value = ''; fi.onchange = async () => { const f = fi.files[0]; if (!f || !/^image\//.test(f.type)) return FR.toast('That file is not an image.', 'alert'); ad.disabled = true; try { const src = await new Promise((ok, no) => { const rd = new FileReader(); rd.onload = () => ok(rd.result); rd.onerror = no; rd.readAsDataURL(f); }); await FR.uploadPhoto(o.id, src, 'extra'); o = await FR.fetchObs(o.id); FR.toast('Photo added', 'camera'); show(); } catch (e) { ad.disabled = false; FR.toast(e.message || 'Could not add that photo.', 'alert'); } }; fi.click(); };
    };
    if (o.aiResult) return show();
    // Ask the server for a suggestion only when it is switched on and the record has photos and is still waiting.
    let on = false; try { on = (await FR.api('/ai/status')).configured; } catch (e) { }
    if (!here()) return;
    if (!on || o.status !== 'review' || !o.photos.length || !o.mine) { location.replace('#sent-' + id); return; }
    const steps = ['Photos received', 'Checking photo quality', 'Comparing visible features', 'Preparing suggestions'];
    app.innerHTML = aiHead(o) + `<div class="prog" id="prog">${steps.map((t, i) => `<div class="${i ? '' : 'on'}"><i></i>${t}</div>`).join('')}</div><div class="shimmer" style="height:120px"></div></div></div>`;
    let k = 0; const tick = setInterval(() => { const rows = $$('#prog div'); if (!rows.length) return clearInterval(tick); if (k < rows.length - 1) { rows[k].className = 'done'; rows[k].querySelector('i').innerHTML = ic('check', 3); k++; rows[k].className = 'on'; } }, 1400);
    FR.cleanup.push(() => clearInterval(tick));
    try { const r = await FR.identifyObs(id); clearInterval(tick); o = FR.get(id); show(r.result); }
    catch (e) { clearInterval(tick); if (here()) { FR.toast(e.status === 429 ? 'The daily suggestion limit is reached. A reviewer will still look at your find.' : 'Suggestions are unavailable right now. A reviewer will still look at your find.', 'info'); location.replace('#sent-' + id); } }
  };

  /* ---------------- SUCCESS ---------------- */
  V.sent = async (app, id) => {
    let o = FR.get(id);
    if (!o) { o = await FR.fetchObs(id); if (!o) { location.hash = 'mine'; return; } if (location.hash.slice(1) !== 'sent-' + id) return; }
    FR.title = 'Find saved';
    const q = o.status === 'queued', top = (o.ai || [])[0];
    const nph = o.photos.filter(Boolean).length;
    app.innerHTML = `<section class="sent"><div class="sent-in">
      <div class="burst${q ? ' q' : ''}" aria-hidden="true"><i>${ic(q ? 'save' : 'check', 2.6)}</i></div>
      <h1>${q ? 'Saved on this phone' : 'Find sent for review'}</h1>
      <p class="lede" style="margin:12px auto 0;text-align:center">${q ? 'You are offline. Your find from ' + esc(o.district || 'Sri Lanka') + ' District is saved on this device and is sent when you are back online.' : 'Your find from ' + esc(o.district || 'Sri Lanka') + ' District is with the review team. You will see the result under My finds.'}</p>
      <div class="card sent-card"><div class="ph"><img src="${esc(FR.thumb(o))}" alt=""></div><div><b class="num">${esc(q ? 'Waiting to send' : o.id)}</b><div class="small">${FR.fmtD(o.date)} · ${nph} photo${nph === 1 ? '' : 's'} · ${o.approx === false || o.exact ? 'exact location shown publicly' : 'exact location hidden'}</div><div style="margin-top:8px">${FR.chip(q ? 'queued' : o.status)}</div>${!q && top ? `<div class="small" style="margin-top:8px">Computer suggestion: ${esc(FR.spName(top))}. Not verified.</div>` : ''}</div></div>
      <ol class="timeline" style="max-width:420px;margin:24px auto 0">${q ? `<li class="done"><i>${ic('check', 2.4)}</i><div>Saved on this phone</div></li><li><i>${ic('refresh', 2)}</i><div>Sent when you are online</div></li><li><i>${ic('users', 2)}</i><div>Expert review</div></li>` : `<li class="done"><i>${ic('check', 2.4)}</i><div>Sent</div></li><li class="${top ? 'done' : ''}"><i>${ic('spark', 2)}</i><div>${top ? 'Computer suggestion added' : 'No computer suggestion'}</div></li><li><i>${ic('users', 2)}</i><div>Expert review<small>A reviewer checks every record</small></div></li>`}</ol>
      <div class="row" style="justify-content:center;margin-top:28px"><a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record another find</a><a class="btn btn-line" href="#mine">View my finds</a></div>
    </div></section>`;
  };

  /* ---------------- MY FINDS ---------------- */
  V.mine = (app) => {
    if (!FR.need('contributor', app)) return;
    FR.title = 'My finds';
    const mine = FR.myObs(); const saved = FR.st.saved.map(FR.get).filter(Boolean);
    const tabs = [['all', 'All'], ['draft', 'Drafts'], ['rev', 'In review'], ['verified', 'Verified'], ['saved', 'Saved']];
    const sel = { all: mine.filter(o => o.status !== 'draft'), draft: mine.filter(o => o.status === 'draft'), rev: mine.filter(o => ['ai', 'review', 'evidence', 'needs_info', 'queued'].includes(o.status)), verified: mine.filter(o => o.status === 'verified'), saved };
    let tab = FR.mineTab || 'all';
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:28px"><div class="wrap">
      <div class="between"><h1 style="font-size:clamp(40px,5vw,72px)">My finds</h1><a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record a find</a></div>
      <div class="kpis" style="margin-top:26px"><div class="kpi"><span>Submitted</span><b class="num">${sel.all.length}</b></div><div class="kpi"><span>Expert verified</span><b class="num">${sel.verified.length}</b></div><div class="kpi"><span>In review</span><b class="num">${sel.rev.length}</b></div><div class="kpi"><span>Drafts</span><b class="num">${sel.draft.length}</b></div></div>
    </div></section>
    <section class="band tight"><div class="wrap mine-grid">
      <div>${(() => { const qn = mine.filter(o => o.status === 'queued').length; return qn ? `<div class="outbox glass-f"><span class="ob-i">${ic(FR.offline() ? 'wifioff' : 'refresh', 2)}</span><span><b>${qn} find${qn > 1 ? 's' : ''} saved on this device</b><small>${FR.offline() ? (FR.st.fieldMode ? 'Field mode is on. Turn it off when you have signal.' : 'No connection. Your find stays on this phone.') : 'Waiting to send.'}</small></span><button class="btn btn-ochre btn-sm" id="obGo">${FR.st.fieldMode ? 'Turn off field mode' : 'Send saved finds'}</button></div>` : ''; })()}<div class="pills" id="mt" style="margin-bottom:16px">${tabs.map(t => `<button class="pill${t[0] === tab ? ' on' : ''}" data-t="${t[0]}">${t[1]} <span class="small num" style="color:inherit;opacity:.7">${sel[t[0]].length}</span></button>`).join('')}</div><div class="mine-list" id="ml"></div></div>
      <aside class="side-card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><b style="font-family:var(--serif);font-size:20px;font-weight:450">My map</b><span class="small">${new Set(sel.all.map(o => o.district)).size} districts</span></div><div class="fig" id="mm"></div></aside>
    </div></section>${FR.footer()}`;
    const draw = () => {
      const L = sel[tab];
      $('#ml').innerHTML = L.length ? L.map(o => {
        if (o.status === 'draft') return `<div class="oc" style="cursor:default"><span class="ph">${o.photos && o.photos.find(Boolean) ? `<img src="${esc(o.photos.find(Boolean).src)}" alt="">` : ''}</span><span><b style="font-style:normal">Unsubmitted find</b>${FR.chip('draft')}<span class="meta"><span>${ic('image')}${o.photos.filter(Boolean).length}/3 photos</span><span>${ic('pin')}${esc(o.district || 'No location')}</span></span></span><span class="row" style="gap:6px"><a class="btn btn-forest btn-sm" href="#record-${o.id}">Resume</a><button class="ibtn" data-del="${o.id}" aria-label="Delete draft">${ic('trash')}</button></span></div>`;
        const extra = ['evidence', 'needs_info'].includes(o.status) ? `<a class="notice ask-n" href="#obs-${esc(o.id)}">${ic(o.status === 'evidence' ? 'camera' : 'info')}<span>${esc(o.note || (o.status === 'evidence' ? 'More photos requested' : 'The review team asked a question'))}</span><b>Reply ${ic('ar')}</b></a>` : '';
        const href = o.status === 'queued' ? '#sent-' + o.id : o.aiResult && o.status === 'ai' ? '#ai-' + o.id : '#obs-' + o.id;
        const rm = o.mine && o.status !== 'queued' ? `<button class="oc-rm" type="button" data-rm="${esc(o.id)}" aria-label="Delete ${esc(o.id)}" title="Delete this find">${ic('trash', 2)}</button>` : '';
        return `<div class="oc-wrap">${FR.obsCard(o).replace(`href="#obs-${o.id}"`, `href="${href}"`)}${rm}</div>` + extra;
      }).join('') : `<div class="empty">${ic(tab === 'saved' ? 'save' : 'mush')}<b>${tab === 'saved' ? 'Nothing saved yet' : tab === 'draft' ? 'No drafts' : 'No finds here yet'}</b>${tab === 'saved' ? 'Tap Save on any sighting to keep it here.' : 'Your next walk could change that.'}<div style="margin-top:14px"><a class="btn btn-ochre btn-sm" href="${tab === 'saved' ? '#explore' : '#record'}">${tab === 'saved' ? 'Explore sightings' : 'Record a find'}</a></div></div>`;
      $$('[data-rm]').forEach(b => b.onclick = async () => { const o = FR.BASE.find(x => x.id === b.dataset.rm); if (o && await FR.removeFind(o)) FR.route(); });
      $$('[data-del]').forEach(b => b.onclick = () => { FR.dialog(`<h3>Delete this draft?</h3><p class="small">Photos and details in this draft will be removed.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="dd">${ic('trash')}Delete</button></div>`, box => { box.querySelector('#dd').onclick = () => { FR.st.mine = FR.st.mine.filter(x => x.id !== b.dataset.del); FR.save(); FR.closeDlg(); FR.toast('Draft deleted', 'trash'); FR.route(); }; }); });
    };
    if ($('#obGo')) $('#obGo').onclick = () => { if (FR.st.fieldMode) FR.setField(false); else if (!FR.syncOutbox()) FR.toast('Still offline. Your finds stay on this phone until you are back online.', 'wifioff'); };
    $$('#mt .pill').forEach(b => b.onclick = () => { tab = FR.mineTab = b.dataset.t; $$('#mt .pill').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
    FR.svgMap($('#mm'), { obs: sel.all.filter(o => o.lat != null && o.status !== 'queued'), theme: 'dark', onPin: id => location.hash = 'obs-' + id });
  };

  /* ---------------- PROFILE ---------------- */
  V.profile = (app) => {
    if (!FR.need('contributor', app)) return;
    FR.title = 'Profile';
    const mine = FR.myObs().filter(o => o.status !== 'draft'); const ver = mine.filter(o => o.status === 'verified');
    const p = Object.assign({ hideExact: true, showName: true, contactOk: false, emailNotify: true }, FR.prefs || {});
    const sw = (k, t, s, i) => `<button class="switch-row light-sw" role="switch" aria-checked="${!!p[k]}" data-k="${k}"><span style="display:flex;gap:14px;align-items:center">${ic(i)}<span class="t"><b>${t}</b><span>${s}</span></span></span><span class="sw"></span></button>`;
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:36px"><div class="wrap">
      <div class="prof-head"><div class="avatar">${FR.avatarSrc(FR.me) ? `<img src="${FR.avatarSrc(FR.me)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">` : FR.initials(FR.myName())}</div><div><h1 style="font-size:clamp(36px,4.4vw,60px)">${FR.esc(FR.myName())}</h1><p class="small" style="margin:6px 0 0">${esc(FR.me ? FR.me.email : '')}</p></div>
      <div class="row"><a class="btn btn-line" href="#mine">${ic('list')}My finds</a><a class="btn btn-line" href="#cards">${ic('star')}Field cards</a><a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record</a></div></div>
      <div class="kpis" style="margin-top:28px"><div class="kpi"><span>Observations</span><b class="num">${mine.length}</b></div><div class="kpi"><span>Verified discoveries</span><b class="num">${ver.length}</b></div><div class="kpi"><span>Districts</span><b class="num">${new Set(mine.map(o => o.district)).size}</b></div><div class="kpi"><span>Genera</span><b class="num">${new Set(ver.map(o => o.sp)).size}</b></div></div>
    </div></section>
    <section class="band tight"><div class="wrap mine-grid">
      <div>
        <h2 style="font-size:clamp(26px,3vw,38px);margin-bottom:16px">Verified discoveries</h2>
        ${ver.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${ver.map(o => FR.findCard(o).replace('class="find"', 'class="find" style="width:auto"')).join('')}</div>` : `<div class="empty">${ic('shield')}<b>No verified finds yet</b>Once a reviewer confirms a record it appears here.</div>`}
      </div>
      <aside>
        <div class="panel"><h3>Privacy</h3>
          ${sw('hideExact', 'Hide exact locations by default', 'New finds start with an approximate public pin (about 5 km). You can change it per find.', 'eyeoff')}
          ${sw('showName', 'Show my name on public records', 'Shown as first name and initial. Off: records show “Contributor”.', 'user')}
          ${sw('contactOk', 'Let the research team contact me', 'By email, about my records only.', 'mail')}
        </div>
        <div class="panel"><h3>Language</h3><p class="small" style="margin:0 0 12px">The website and app in English, Sinhala or Tamil. Staff screens stay in English.</p>${FR.langPicker ? FR.langPicker() : ''}</div>
        <div class="panel"><h3>Notifications</h3>
          ${sw('emailNotify', 'Email me about my finds', 'When a find is verified or a reviewer asks something. One short email, not one per update.', 'bell')}
          <div class="row" style="gap:8px;margin-top:8px"><a class="btn btn-line btn-sm" href="#inbox">${ic('bell')}See all notifications</a><button class="btn btn-ghost btn-sm" type="button" id="tipReset">${ic('info')}Show page tips again</button></div>
        </div>
        <div class="panel"><h3>Field mode</h3><button class="switch-row light-sw" role="switch" aria-checked="${!!FR.st.fieldMode}" id="pfField" style="border-top:0;padding-top:0"><span style="display:flex;gap:14px;align-items:center">${ic('wifioff')}<span class="t"><b>Work offline</b><span>Record with no signal. Finds are kept on this phone and sent when you are back online.</span></span></span><span class="sw"></span></button></div>
        <div class="panel"><h3>Your data</h3><p class="small">A copy of everything you have submitted.</p><button class="btn btn-line btn-sm" id="dl">${ic('down')}Download my data</button></div>
        <div class="panel" id="tfP"><h3>Two-step sign-in</h3><div id="tfB"></div></div>
        <div class="panel" id="sessP"><h3>Where you are signed in</h3><div id="sessL" class="small">Loading</div></div>
        <div class="panel" style="border-color:rgba(162,79,44,.3)"><h3 style="color:var(--rust)">Delete account</h3><p class="small">Removes your profile. This can’t be undone.</p><button class="btn btn-line btn-sm" id="del" style="color:var(--rust);border-color:rgba(162,79,44,.45)">${ic('trash')}Delete my account</button></div>
      </aside>
    </div></section>${FR.footer()}`;
    $('#tipReset').onclick = () => FR.resetTips && FR.resetTips();
    $$('[data-k]').forEach(b => b.onclick = async () => {
      const k = b.dataset.k, v = !p[k]; b.setAttribute('aria-checked', v); b.disabled = true;
      try { FR.prefs = (await FR.api('/me/prefs', { method: 'PUT', body: { [k]: v } })).prefs; p[k] = v; FR.toast('Privacy setting saved', 'lock'); }
      catch (x) { b.setAttribute('aria-checked', !v); FR.toast(x.message || 'Not saved. Check your connection.', 'alert'); }
      b.disabled = false;
    });
    $('#pfField').onclick = e => { FR.setField(!FR.st.fieldMode); e.currentTarget.setAttribute('aria-checked', !!FR.st.fieldMode); };
    $('#dl').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const d = await FR.api('/me/export'); FR.download('fungal-roots-my-data.json', JSON.stringify(d, null, 2), 'application/json'); } catch (x) { FR.toast(x.message || 'Could not download right now.', 'alert'); } b.disabled = false; };
    $('#del').onclick = () => FR.dialog(`<h3>Delete your account?</h3><p class="small">Your login and name are removed. Records that reviewers have already verified stay as part of the scientific record, under the name "Former contributor".</p>
      <div class="field" style="margin-top:14px"><label for="dRec">Your other finds</label><select id="dRec"><option value="keep">Keep them, anonymously</option><option value="remove">Remove them</option></select></div>
      <div class="field"><label for="dPw">Your password</label><input class="input" id="dPw" type="password" autocomplete="current-password"></div>
      <p class="small" id="dErr" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
      <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close>Keep my account</button><button class="btn btn-rust" id="dGo">Delete account</button></div>`, box => {
      box.querySelector('#dGo').onclick = async () => { const b = box.querySelector('#dGo'); b.disabled = true; try { await FR.api('/me/delete', { method: 'POST', body: { password: box.querySelector('#dPw').value, records: box.querySelector('#dRec').value } }); FR.closeDlg(); FR.st.mine = []; FR.save(); FR.applyUser(null); FR.toast('Your account was deleted', 'check'); location.hash = 'home'; FR.route(); } catch (x) { box.querySelector('#dErr').textContent = x.message; b.disabled = false; } };
    });
    // Two-step sign-in: authenticator app codes on top of the password.
    const tf = () => {
      const on = FR.me && FR.me.twofa;
      $('#tfB').innerHTML = on ? `<p class="small" style="margin:0 0 12px">${ic('shield')} On. Signing in asks for a code from your authenticator app.</p><button class="btn btn-line btn-sm" id="tfOff">Turn off</button>`
        : `<p class="small" style="margin:0 0 12px">Adds a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password) when you sign in.${FR.st.role === 'staff' ? ' Recommended for reviewers and admins.' : ''}</p><button class="btn btn-forest btn-sm" id="tfOn">${ic('lock')}Set up</button>`;
      if ($('#tfOn')) $('#tfOn').onclick = async e => {
        const btn = e.currentTarget; btn.disabled = true; let st;
        try { st = await FR.api('/me/2fa/setup', { method: 'POST' }); } catch (x) { FR.toast(x.message, 'alert'); btn.disabled = false; return; }
        btn.disabled = false;
        FR.dialog(`<h3>Set up two-step sign-in</h3><ol class="small tf-steps"><li>Open your authenticator app and add an account.</li><li>Scan this code, or type the key by hand.</li><li>Enter the 6-digit code the app shows.</li></ol>
          <div class="tf-qr"><img src="${st.qr}" alt="QR code for your authenticator app" width="200" height="200"></div>
          <p class="small" style="text-align:center;margin:8px 0 16px">Key: <code class="tf-key">${esc(st.secret)}</code></p>
          ${FR_NATIVE_HINT()}
          <div class="field"><label for="tfN">Code from the app</label><input class="input otp" id="tfN" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>
          <p class="small" id="tfNE" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
          <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="tfNGo">Turn on</button></div>`, box => {
          const c = box.querySelector('#tfN'); c.focus();
          const go = async () => { const b = box.querySelector('#tfNGo'); b.disabled = true;
            try { const r = await FR.api('/me/2fa/enable', { method: 'POST', body: { code: c.value.trim() } }); FR.me.twofa = true; tf();
              const txt = 'Fungal Roots recovery codes for ' + FR.me.email + '\nEach works once, if you lose your phone.\n\n' + r.recoveryCodes.join('\n') + '\n';
              box.innerHTML = `<h3>Two-step sign-in is on</h3><p class="small">Save these recovery codes somewhere safe, like a password manager. Each one signs you in once if you lose your phone. They are shown only now.</p><pre class="tf-codes">${r.recoveryCodes.map(esc).join('\n')}</pre><div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn btn-line" id="tfDl">${ic('down')}Download</button><button class="btn btn-forest" data-close>I saved them</button></div>`;
              box.querySelector('#tfDl').onclick = () => FR.download('fungal-roots-recovery-codes.txt', txt, 'text/plain');
            } catch (x) { box.querySelector('#tfNE').textContent = x.message; b.disabled = false; c.select(); } };
          box.querySelector('#tfNGo').onclick = go; c.onkeydown = e => { if (e.key === 'Enter') go(); };
        });
      };
      if ($('#tfOff')) $('#tfOff').onclick = () => FR.dialog(`<h3>Turn off two-step sign-in?</h3><p class="small">Signing in will ask for your password only.</p><div class="field" style="margin-top:12px"><label for="tfPw">Your password</label><input class="input" id="tfPw" type="password" autocomplete="current-password"></div><p class="small" id="tfPE" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close>Keep it on</button><button class="btn btn-rust" id="tfPGo">Turn off</button></div>`, box => {
        box.querySelector('#tfPw').focus();
        box.querySelector('#tfPGo').onclick = async () => { try { await FR.api('/me/2fa/disable', { method: 'POST', body: { password: box.querySelector('#tfPw').value } }); FR.me.twofa = false; FR.closeDlg(); tf(); FR.toast('Two-step sign-in is off', 'lock'); } catch (x) { box.querySelector('#tfPE').textContent = x.message; } };
      });
    };
    const FR_NATIVE_HINT = () => window.FR_NATIVE ? `<p class="small" style="margin:0 0 12px">On this phone, copy the key into your authenticator app instead of scanning.</p>` : '';
    tf();
    const sessions = async () => {
      let L; try { L = (await FR.api('/me/sessions')).sessions; } catch (x) { $('#sessL').textContent = 'Could not load.'; return; }
      const dev = ua => /iPhone|iPad/.test(ua) ? 'iPhone or iPad' : /Android/.test(ua) ? 'Android phone' : /Windows/.test(ua) ? 'Windows computer' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux computer' : 'Unknown device';
      const when = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      $('#sessL').innerHTML = L.map(x => `<div class="row" style="justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line)"><span><b>${esc(dev(x.device))}</b>${x.current ? ' <span class="chip">This device</span>' : ''}<br><span class="small">Signed in ${when(x.created)}</span></span>${x.current ? '' : `<button class="btn btn-line btn-sm" data-so="${x.id}">Sign out</button>`}</div>`).join('');
      $$('[data-so]').forEach(b => b.onclick = async () => { b.disabled = true; try { await FR.api('/me/sessions/' + b.dataset.so, { method: 'DELETE' }); FR.toast('Signed out', 'logout'); sessions(); } catch (x) { b.disabled = false; FR.toast(x.message, 'alert'); } });
    };
    sessions();
  };
})(window.FR);
