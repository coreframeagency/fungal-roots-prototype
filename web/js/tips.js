/* Fungal Roots — a short tip the first time someone opens each main page. Shown once, then never again. */
(function (FR) {
  const { ic, esc } = FR;
  const KEY = 'fr-tips';
  const TIPS = {
    home: ['Welcome to Fungal Roots', 'This is Sri Lanka’s shared record of fungi. Scroll down for the live map, and press Record a find when you spot one.'],
    explore: ['The sightings map', 'Every find is a pin. Filter by district, date or species, change the map style with Layers, and tap a pin to open the record. Public pins are placed within about 5 km.'],
    species: ['The species library', 'Fungi recorded in Sri Lanka. Open one to see its photos, what to look for and where it has been found. It is not a guide to eating.'],
    record: ['Recording a find', 'Take three photos: the top, the underside and where it grows. Then pin the place and add a few details. No signal? Field mode keeps it as a draft and sends it later.'],
    mine: ['Your finds', 'Everything you have sent, and where each one is in review. If a reviewer asks a question, answer it on the record.'],
    cards: ['Your field cards', 'Each species a reviewer verifies for you becomes a card. Tap a card to turn it over, tilt it to catch the light, and add favourites to your showcase.'],
    profile: ['Your profile', 'Choose what the public sees, whether we email you, and manage your account. You can download your data or delete your account here.'],
    projects: ['Projects and forays', 'Surveys and walks you can join. When you record a find, choose a project to add it there.'],
    stories: ['Stories', 'Field notes from the team: seasons, species and how to record well.'],
    compare: ['Compare districts', 'Put districts side by side: how many finds, which species, and how it changes through the year.'],
    inbox: ['Notifications', 'News about your finds: verifications, questions from reviewers and answers. The bell at the top shows how many are new.'],
    review: ['The review queue', 'Records waiting for a decision. Open one to verify it, ask for photos or a detail, or flag it. “Assigned to me” shows your share.'],
    users: ['Logins and settings', 'Create and manage logins, roles and requests. Settings controls who can join, store links and security.'],
    cms: ['Stories and pages', 'Write and edit stories and the site’s pages. Changes go live when you save.']
  };
  const ALIAS = { obs: 'explore', sp: 'species', story: 'stories', rv: 'review', project: 'projects' };
  const state = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } };
  // Automated test browsers skip tips unless a test asks for them, so tips never cover what a test clicks.
  const skip = () => navigator.webdriver && !localStorage.getItem('fr-tips-test');
  let timer = null;

  const show = () => {
    clearTimeout(timer);
    const old = document.querySelector('.tip'); if (old) old.remove();
    if (skip()) return;
    const h = location.hash.slice(1) || 'home', i = h.indexOf('-'), raw = i > 0 ? h.slice(0, i) : h, key = ALIAS[raw] || raw;
    const st = state(); if (st.off || !TIPS[key] || (st.seen || []).includes(key)) return;
    timer = setTimeout(() => {
      if (document.querySelector('.fc-stage, .welcome, #dlg.open, #burger[aria-expanded="true"]') || (location.hash.slice(1) || 'home').split('-')[0] !== raw) return;
      const t = TIPS[key], el = document.createElement('aside');
      el.className = 'tip'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      el.innerHTML = `<span class="tip-ic">${ic('info', 2)}</span><div><b>${esc(t[0])}</b><p>${esc(t[1])}</p>
        <div class="tip-b"><button type="button" class="btn btn-forest btn-sm" data-t="ok">Got it</button><button type="button" class="linkbtn" data-t="off">Don’t show tips</button></div></div>`;
      const done = off => { const s = state(); s.seen = [...new Set([...(s.seen || []), key])]; if (off) s.off = true; save(s); el.classList.add('out'); setTimeout(() => el.remove(), 250); };
      el.querySelector('[data-t=ok]').onclick = () => done(false);
      el.querySelector('[data-t=off]').onclick = () => done(true);
      document.body.appendChild(el);
    }, 900);
  };
  addEventListener('hashchange', show);
  addEventListener('fr:booted', show);
  // Settings can bring tips back.
  FR.resetTips = () => { save({}); FR.toast('Page tips will show again', 'check'); };
})(window.FR);
