/* Fungal Roots — Sinhala and Tamil.
   The site is written in English. When another language is chosen, visible text is swapped for the
   translation from data/i18n/<lang>.json as it appears on screen. Staff and admin screens stay in English. */
(function (FR) {
  const KEY = 'fr-lang', LANGS = { en: 'English', si: 'සිංහල', ta: 'தமிழ்' };
  let lang = 'en'; try { lang = localStorage.getItem(KEY) || 'en'; } catch (e) { }
  // A link such as fungalroots.com/?lang=si opens the site in that language (also how search engines find each version).
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked && LANGS[asked]) { lang = asked; try { localStorage.setItem(KEY, asked); localStorage.setItem('fr-welcome', String(Date.now())); } catch (e) { } }
  if (!LANGS[lang]) lang = 'en';
  FR.lang = lang; FR.LANGS = LANGS;
  // Dark theme preview: ?theme=dark (or ?theme=light to leave it). Kept on this device until changed.
  const th = new URLSearchParams(location.search).get('theme');
  try { if (th === 'dark' || th === 'light') localStorage.setItem('fr-theme', th); if (localStorage.getItem('fr-theme') === 'dark') document.documentElement.dataset.theme = 'dark'; } catch (e) { }
  document.documentElement.lang = lang;
  let dict = null, pats = [], baseDict = {};
  // Pages for the public and recorders. Anything else (review, reports, admin) is left in English.
  const PUBLIC = new Set(['home', 'joinus', 'explore', 'obs', 'compare', 'species', 'sp', 'stories', 'story', 'projects', 'project', 'about', 'page', 'signin', 'signup', 'contact', 'record', 'mine', 'sent', 'ai', 'cards', 'profile', 'inbox', 'recorder', 'invite', 'messages', 'conv']);
  const routeKey = () => { const h = location.hash.slice(1) || 'home', i = h.indexOf('-'); return i > 0 ? h.slice(0, i) : h; };
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const tr = s => {
    const k = s.replace(/\s+/g, ' ').trim(); if (!k) return null;
    if (dict[k]) return dict[k];
    for (const [re, out] of pats) { const m = k.match(re); if (m) return out.replace(/\{(\d)\}/g, (_, n) => m[+n]); }
    return null;
  };
  const orig = new WeakMap(); // the English words a node showed before it was swapped, for the site text editor
  const swapText = n => { const t = tr(n.nodeValue); if (t) { if (!orig.has(n)) orig.set(n, n.nodeValue.replace(/\s+/g, ' ').trim()); const lead = n.nodeValue.match(/^\s*/)[0], tail = n.nodeValue.match(/\s*$/)[0], v = lead + t + tail; if (v !== n.nodeValue) n.nodeValue = v; } }; // only write real changes, or the observer would loop
  const skip = el => el.closest('[data-noi18n],script,style,textarea,code,.fc-name b,.fc-back h3');
  function run(root) {
    if (!dict || !root) return;
    const inApp = root === document.getElementById('app') || (root.closest && root.closest('#app'));
    if (inApp && !PUBLIC.has(routeKey())) return;
    if (root.nodeType === 3) { if (root.parentElement && !skip(root.parentElement)) swapText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n = root;
    do {
      if (n.nodeType === 3) { if (!skip(n.parentElement)) swapText(n); continue; }
      if (n.nodeName === 'OPTION' && !n.hasAttribute('value')) n.setAttribute('value', n.textContent); // keep the English value the code reads
      for (const a of ATTRS) { const v = n.getAttribute(a); if (v) { const t = tr(v); if (t && t !== v) n.setAttribute(a, t); } }
    } while ((n = w.nextNode()));
  }
  FR.translate = run;
  FR.isPublicRoute = () => PUBLIC.has(routeKey());
  FR.skipText = el => !!skip(el);
  FR.origText = n => orig.get(n) || n.nodeValue.replace(/\s+/g, ' ').trim();
  FR.textFor = (l, key) => l === lang ? (dict && dict[key]) || null : null;
  // apply an admin edit at once, on this page and on later renders
  FR.setCustom = (l, key, value) => {
    FR.custom.text[l] = FR.custom.text[l] || {}; if (value) FR.custom.text[l][key] = value; else delete FR.custom.text[l][key];
    if (l !== lang) return;
    if (value) dict[key] = value; else if (baseDict[key]) dict[key] = baseDict[key]; else delete dict[key];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (orig.get(n) === key) { const lead = n.nodeValue.match(/^\s*/)[0], tail = n.nodeValue.match(/\s*$/)[0]; n.nodeValue = lead + (value || (lang === 'en' ? key : tr(key) || key)) + tail; } }
    run(document.body);
  };
  FR.t = s => (dict && tr(s)) || s; // for text built in code, such as toasts and titles

  // Wording the admin changed on the site (Users → edit site text) sits on top of the translations.
  FR.custom = { text: {}, images: {}, slots: {} };
  FR.loadLang = async () => {
    let base = {};
    try { const c = await fetch((FR.API_BASE || '') + '/api/site-custom', { cache: 'no-cache', credentials: 'include' }); if (c.ok) FR.custom = await c.json(); } catch (e) { }
    if (lang !== 'en') {
      try {
        const r = await fetch(`data/i18n/${lang}.json`, { cache: 'no-cache' }); const j = await r.json();
        base = j.strings || {}; pats = (j.patterns || []).map(p => [new RegExp('^' + p[0] + '$'), p[1]]);
      } catch (e) { base = {}; }
    }
    baseDict = base; dict = Object.assign({}, base, (FR.custom.text || {})[lang] || {});
    run(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') run(m.target); else m.addedNodes.forEach(run); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
    const _title = Object.getOwnPropertyDescriptor(FR, 'title');
    if (!_title && lang !== 'en') { let t = ''; Object.defineProperty(FR, 'title', { get: () => t, set: v => { t = FR.t(v); }, configurable: true }); }
  };
  // Page title and description in the chosen language, with the words people search for.
  const META = {
    si: ['Fungal Roots – ලංකාවේ හතු සහ දිලීර සිතියම', 'ලංකාවේ හතු සහ දිලීර ෆොටෝ ගහලා, හම්බවුණ තැන ලකුණු කරලා, Fungal Roots කණ්ඩායමෙන් නම තහවුරු කරගන්න. හැමෝම එකතු වෙලා හදන හතු සිතියම.'],
    ta: ['Fungal Roots – இலங்கை காளான்கள், பூஞ்சைகள் வரைபடம்', 'இலங்கையில் காணும் காளான்களையும் பூஞ்சைகளையும் போட்டோ எடுத்து, இடத்தைக் குறித்து, Fungal Roots குழுவிடம் பெயரை உறுதிசெய்யுங்கள். எல்லோரும் சேர்ந்து உருவாக்கும் காளான் வரைபடம்.']
  };
  if (META[lang]) {
    const d = document.querySelector('meta[name=description]'); if (d) d.setAttribute('content', META[lang][1]);
    document.title = META[lang][0];
  }
  FR.siteName = META[lang] ? META[lang][0].split(' – ')[1] : 'Fungal Roots Sri Lanka';

  /* First visit: choose a language, and a short note about the one cookie we use. Shown once. */
  const WKEY = 'fr-welcome';
  function welcome() {
    let seen = null; try { seen = localStorage.getItem(WKEY); } catch (e) { }
    if (seen || (navigator.webdriver && !localStorage.getItem('fr-welcome-test'))) return;
    const el = document.createElement('div'); el.className = 'welcome'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'false'); el.setAttribute('aria-labelledby', 'wlH'); el.dataset.noi18n = '';
    el.innerHTML = `<div class="welcome-in">
      <img src="img/mark-green.png" alt="" width="32" height="40">
      <h2 id="wlH"><span lang="en">Choose your language</span><span lang="si">භාෂාව තෝරන්න</span><span lang="ta">மொழியைத் தேர்ந்தெடுக்கவும்</span></h2>
      <div class="welcome-langs">${Object.entries(LANGS).map(([k, v]) => `<button type="button" lang="${k}" data-wl="${k}"${k === lang ? ' aria-pressed="true"' : ''}>${v}</button>`).join('')}</div>
      <p class="welcome-ck">We use one cookie to keep you signed in, and save your settings on this device. No ads, no tracking. <a href="#page-cookies">Cookies</a></p>
      <p class="welcome-ck" lang="si">ලොග් වෙලා ඉන්න එක කුකියක් සහ මේ ෆෝන් එකේ ඔබේ සෙටිංස් විතරයි අපි තියාගන්නේ. ඇඩ්ස් නෑ, ට්‍රැක් කරන්නේ නෑ.</p>
      <p class="welcome-ck" lang="ta">லாகின் நிலைக்கு ஒரு குக்கீயும், இந்த போனில் உங்கள் செட்டிங்ஸும் மட்டுமே. விளம்பரம் இல்லை, டிராக்கிங் இல்லை.</p>
    </div>`;
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-wl]'); if (!b) return;
      try { localStorage.setItem(WKEY, String(Date.now())); } catch (x) { }
      if (b.dataset.wl !== lang) FR.setLang(b.dataset.wl); else { el.classList.add('out'); setTimeout(() => el.remove(), 300); }
    });
    document.body.appendChild(el);
    setTimeout(() => { const f = el.querySelector('[aria-pressed=true]') || el.querySelector('button'); f && f.focus({ preventScroll: true }); }, 400);
  }
  addEventListener('fr:booted', welcome);

  FR.setLang = l => { if (!LANGS[l] || l === lang) return; try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); };
  FR.langPicker = (cls = '') => `<div class="langs ${cls}" role="group" aria-label="Language" data-noi18n>${Object.entries(LANGS).map(([k, v]) => `<button type="button" lang="${k}" data-lang="${k}" aria-pressed="${k === lang}">${v}</button>`).join('')}</div>`;
  const SHORT = { en: 'EN', si: 'සිං', ta: 'தமி' };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lang]'); if (b) { FR.setLang(b.dataset.lang); return; }
    const nav = document.getElementById('langNav'), open = e.target.closest('#langBtn');
    if (nav) nav.classList.toggle('open', !!open && !nav.classList.contains('open'));
  });
  addEventListener('fr:booted', () => {
    const nav = document.getElementById('langNav'); if (!nav) return;
    nav.innerHTML = `<button type="button" id="langBtn" aria-haspopup="true" aria-label="Language: ${LANGS[lang]}" data-noi18n>${FR.ic('globe', 1.8)}<span lang="${lang}">${SHORT[lang]}</span></button><div class="langmenu">${FR.langPicker()}</div>`;
  });
})(window.FR);
