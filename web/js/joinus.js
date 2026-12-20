/* Fungal Roots — "Join the community" form (fungalroots.com/join-us).
   Four short steps; answers go to the admin panel (Users → Requests), never to other members. */
(function (FR) {
  const { esc, ic, $ } = FR, V = FR.views;
  const DISTRICTS = ['Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya', 'Outside Sri Lanka'];
  const TAKE = [['recorder', 'Recorder', 'I photograph and record finds'], ['reviewer', 'Reviewer', 'I can help identify fungi'], ['both', 'Both', 'Recording and identifying'], ['following', 'Following along', 'For now, I would like to watch']];
  const EXP = [['new', 'New to fungi'], ['some', 'Some experience'], ['studying', 'Studying or working in mycology'], ['professional', 'Professional mycologist']];
  const PLACES = [['wet', 'Wet zone rainforest'], ['hill', 'Hill country'], ['dry', 'Dry zone forest'], ['gardens', 'Gardens and parks'], ['coast', 'Coastal areas']];
  const LANGS = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']];
  const PHONES = [['android', 'Android'], ['iphone', 'iPhone'], ['both', 'Both']];
  const STEPS = ['About you', 'Taking part', 'Your preferences', 'Check and send'];
  const LINES = ['Tell us who you are, so we can set up your login.', 'Everyone is welcome, from first walk to professional mycologist.', 'So the app speaks your language and works on your phone.', 'One last look before it goes to the Fungal Roots team.'];

  V.joinus = app => {
    FR.title = 'Join the community';
    const d = { name: '', email: '', phone: '', district: '', organisation: '', takePart: '', experience: '', places: [], placesOther: '', language: FR.lang || 'en', phoneType: '', showName: true, note: '', consent: false };
    let step = 0;
    const photo = FR.slotImg('access', 'img/mist-tea.jpg');
    app.innerHTML = `<section class="signin ju">
      <div class="stage ju-stage" id="hero">
        <img class="stage-photo" src="${esc(photo)}" alt="Tea bushes and tall trees in hill-country mist">
        <div class="stage-copy">
          <img class="ju-logo" src="img/logo-white.png" alt="Fungal Roots Sri Lanka" width="626" height="900">
          <h2>Join the community</h2>
          <p id="juLine">${LINES[0]}</p>
          <div class="ju-steps" aria-hidden="true">${STEPS.map((s, i) => `<span data-s="${i}"><i>${i + 1}</i>${s}</span>`).join('')}</div>
        </div>
      </div>
      <div class="sform"><div class="sform-in ju-in">
        <div class="ju-bar" role="progressbar" aria-valuemin="1" aria-valuemax="4" aria-valuenow="1" aria-label="Form progress">${STEPS.map(() => '<i></i>').join('')}</div>
        <p class="ju-k" id="juK">Step 1 of 4</p>
        <form id="juF" novalidate><div id="juBody"></div>
          <input type="text" name="website" id="juHp" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">
          <p class="ju-err" id="juErr" role="alert" hidden></p>
          <div class="ju-nav"><button type="button" class="btn btn-line" id="juBack">${ic('cl', 2)}Back</button><button type="submit" class="btn btn-forest" id="juNext">Next${ic('cr', 2)}</button></div>
        </form>
        <p class="sform-disclaimer">Only the Fungal Roots team sees your answers. Read our <a href="#page-privacy">privacy policy</a>.</p>
      </div></div>
    </section>`;

    const pills = (key, list, multi) => `<div class="choice ju-choice" data-k="${key}" role="group">${list.map(([v, l, sub]) => {
      const on = multi ? d[key].includes(v) : d[key] === v;
      return `<button type="button" data-v="${v}" aria-pressed="${on}"${sub ? ' class="tall"' : ''}>${multi ? `<span class="ck">${ic('check', 3)}</span>` : ''}<span>${l}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
    }).join('')}</div>`;
    const fld = (id, label, icon, type, val, auto) => `<div class="fld">${ic(icon)}<input id="${id}" type="${type}" placeholder=" " value="${esc(val)}" autocomplete="${auto || 'off'}"${type === 'tel' ? ' inputmode="tel"' : ''}><label for="${id}">${label}</label></div>`;
    const lab = (t, opt) => `<p class="ju-lab">${t}${opt ? ' <span>Optional</span>' : ''}</p>`;
    const nameOf = (list, v) => (list.find(x => x[0] === v) || [, v])[1];

    const views = [
      () => `<h1>About you</h1>
        ${fld('juName', 'Full name', 'user', 'text', d.name, 'name')}
        ${fld('juEmail', 'Email address', 'mail', 'email', d.email, 'email')}
        ${fld('juPhone', 'WhatsApp number', 'phone', 'tel', d.phone, 'tel')}
        <div class="fld ju-sel">${ic('pin')}<select id="juDist"><option value="">Choose…</option>${DISTRICTS.map(x => `<option${d.district === x ? ' selected' : ''}>${x}</option>`).join('')}</select><label for="juDist">District you are based in</label></div>
        ${fld('juOrg', 'Organisation, university or school (optional)', 'flag', 'text', d.organisation, 'organization')}`,
      () => `<h1>Taking part</h1>
        ${lab('How would you like to take part?')}${pills('takePart', TAKE)}
        ${lab('Your experience with fungi')}${pills('experience', EXP)}
        ${lab('Where do you usually go looking?', true)}${pills('places', PLACES, true)}
        <div class="fld" style="margin-top:12px">${ic('tree')}<input id="juOther" type="text" placeholder=" " value="${esc(d.placesOther)}"><label for="juOther">Somewhere else</label></div>`,
      () => `<h1>Your preferences</h1>
        ${lab('Preferred language')}${pills('language', LANGS)}
        ${lab('Which phone do you use?')}${pills('phoneType', PHONES)}
        ${lab('Show your name on your finds?')}${pills('showName', [['yes', 'Yes, show my name'], ['no', 'No, show “Contributor”']])}
        ${lab('Anything else you would like us to know?', true)}<textarea id="juNote" rows="3" class="ju-ta">${esc(d.note)}</textarea>`,
      () => `<h1>Check and send</h1>
        <dl class="ju-sum">
          <div><dt>Name</dt><dd>${esc(d.name)}</dd></div><div><dt>Email</dt><dd>${esc(d.email)}</dd></div>
          <div><dt>WhatsApp</dt><dd>${esc(d.phone)}</dd></div><div><dt>District</dt><dd>${esc(d.district)}</dd></div>
          ${d.organisation ? `<div><dt>Organisation</dt><dd>${esc(d.organisation)}</dd></div>` : ''}
          <div><dt>Taking part</dt><dd>${esc(nameOf(TAKE, d.takePart))}</dd></div><div><dt>Experience</dt><dd>${esc(nameOf(EXP, d.experience))}</dd></div>
          <div><dt>Language</dt><dd>${esc(nameOf(LANGS, d.language))}</dd></div>${d.phoneType ? `<div><dt>Phone</dt><dd>${esc(nameOf(PHONES, d.phoneType))}</dd></div>` : ''}
        </dl>
        <button type="button" class="ju-edit" id="juEdit">${ic('edit', 2)}Change something</button>
        <label class="ju-consent"><input type="checkbox" id="juOk"${d.consent ? ' checked' : ''}><span>I agree that Fungal Roots Sri Lanka may use these details to create my login and contact me about Fungal Roots activities.</span></label>`
    ];

    const err = m => { const e = $('#juErr'); e.textContent = m || ''; e.hidden = !m; if (m) { const f = $('#juF'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); } };
    const read = () => {
      const v = id => { const el = $('#' + id); return el ? el.value.trim() : null; };
      if (step === 0) { d.name = v('juName'); d.email = v('juEmail'); d.phone = v('juPhone'); d.district = v('juDist'); d.organisation = v('juOrg'); }
      if (step === 1) d.placesOther = v('juOther') || '';
      if (step === 2) d.note = v('juNote') || '';
      if (step === 3) d.consent = $('#juOk').checked;
    };
    const check = () => {
      if (step === 0) {
        if (d.name.length < 2) return ['juName', 'Enter your full name.'];
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return ['juEmail', 'Enter a valid email address.'];
        if (!/^[+0-9 ()-]{7,24}$/.test(d.phone)) return ['juPhone', 'Enter your WhatsApp number, with numbers only.'];
        if (!d.district) return ['juDist', 'Choose your district.'];
      }
      if (step === 1) { if (!d.takePart) return [null, 'Choose how you would like to take part.']; if (!d.experience) return [null, 'Choose your experience with fungi.']; }
      if (step === 2) { if (!d.phoneType) return [null, 'Choose the phone you use.']; }
      if (step === 3 && !d.consent) return ['juOk', 'Tick the box to agree before sending.'];
      return null;
    };
    const draw = (dir) => {
      const body = $('#juBody');
      body.innerHTML = `<div class="ju-step${dir ? ' in-' + dir : ''}">${views[step]()}</div>`;
      $$('.ju-bar i').forEach((b, i) => b.classList.toggle('on', i <= step));
      $('.ju-bar').setAttribute('aria-valuenow', step + 1);
      $('#juK').textContent = `Step ${step + 1} of 4 · ${FR.t(STEPS[step])}`;
      $('#juLine').textContent = LINES[step];
      $$('.ju-steps span').forEach((s, i) => { s.classList.toggle('on', i === step); s.classList.toggle('done', i < step); });
      $('#juBack').style.visibility = step ? 'visible' : 'hidden';
      $('#juNext').innerHTML = step === 3 ? `${ic('check', 2)}Send` : `Next${ic('cr', 2)}`;
      err('');
      body.querySelectorAll('.ju-choice').forEach(g => g.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const k = g.dataset.k, v = b.dataset.v;
        if (k === 'places') { d.places = d.places.includes(v) ? d.places.filter(x => x !== v) : d.places.concat(v); b.setAttribute('aria-pressed', d.places.includes(v)); return; }
        d[k] = k === 'showName' ? v === 'yes' : v;
        g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      }));
      if (step === 2) { const sn = body.querySelector('[data-k=showName]'); sn.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', (x.dataset.v === 'yes') === d.showName)); }
      if ($('#juEdit')) $('#juEdit').onclick = () => { read(); step = 0; draw('back'); };
      const first = body.querySelector('input,select,button'); if (first && dir) first.focus({ preventScroll: true });
      if (dir && matchMedia('(max-width:860px)').matches) $('.sform').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    $('#juBack').onclick = () => { read(); if (step) { step--; draw('back'); } };
    $('#juF').onsubmit = async e => {
      e.preventDefault(); read();
      const bad = check(); if (bad) { err(bad[1]); if (bad[0] && $('#' + bad[0])) $('#' + bad[0]).focus(); return; }
      if (step < 3) { step++; draw('next'); return; }
      const btn = $('#juNext'); btn.disabled = true; btn.innerHTML = '<span class="spin" aria-hidden="true"></span>Sending';
      try {
        await FR.api('/join-requests', { method: 'POST', body: { ...d, website: $('#juHp').value } });
        $('.ju-in').innerHTML = `<div class="sent2 ju-done"><div class="env">${ic('check', 2.4)}</div><h1>Thank you, ${esc(d.name.split(' ')[0])}</h1>
          <p class="lede">The Fungal Roots team will check your details and send your login to <b>${esc(d.email)}</b>.</p>
          <div class="row" style="justify-content:center;gap:8px;margin-top:24px;flex-wrap:wrap"><a class="btn btn-ochre" href="#explore">${ic('map', 2)}Explore the map</a><a class="btn btn-line" href="#stories">${ic('book', 2)}Read the stories</a></div></div>`;
        $('#juLine').textContent = 'Welcome. See you in the field.';
        $$('.ju-steps span').forEach(s => { s.classList.remove('on'); s.classList.add('done'); });
      } catch (x) { btn.disabled = false; btn.innerHTML = `${ic('check', 2)}Send`; err(x.message); }
    };
    const $$ = s => [...document.querySelectorAll(s)];
    draw();
  };
})(window.FR);
