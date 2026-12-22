/* Fungal Roots — public views */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  const V = FR.views;

  /* organic seam between colour bands: a soft curve plus a thin mycelium thread that draws in */
  FR.seam = (from, to, flip, over) => `<div class="seam${flip ? ' flip' : ''}${over ? ' over' : ''}" style="--from:${from};--to:${to}" aria-hidden="true"><svg viewBox="0 0 1440 110" preserveAspectRatio="none"><path class="fill" d="M0 64C180 30 360 92 560 70S900 18 1100 44 1340 86 1440 58V110H0Z"/><path class="thread" pathLength="1" d="M0 52C180 18 360 80 560 58S900 6 1100 32 1340 74 1440 46"/></svg><span class="nodes"><i style="left:12%;top:38%"></i><i style="left:39%;top:56%"></i><i style="left:63%;top:22%"></i><i style="left:88%;top:52%"></i></span></div>`;
  FR.seamWatch = root => { try { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('drawn'); io.unobserve(e.target); } }), { threshold: .4 }); root.querySelectorAll('.seam').forEach(x => io.observe(x)); FR.cleanup.push(() => io.disconnect()); } catch (e) { root.querySelectorAll('.seam').forEach(x => x.classList.add('drawn')); } };
  FR.footer = () => `<footer class="ft"><div class="ff" aria-hidden="true">${FR.shroomFloor()}</div><div class="wrap">
    <div class="ft-top">
      <div class="ft-brand"><img src="img/logo-ivory.png" alt="Fungal Roots Sri Lanka" width="128" height="96"><p>A shared field record of the fungi of Sri Lanka, built by the people who find them.</p>${FR.site.contact ? `<a class="ft-mail" href="mailto:${esc(FR.site.contact)}">${ic('mail')}${esc(FR.site.contact)}</a>` : ''}${FR.storeBadges('ft-badges')}</div>
      <nav class="ft-nav" aria-label="Footer">
        <div><h4>Explore</h4><a href="#explore">Sightings map</a><a href="#species">Species library</a><a href="#stories">Stories</a><a href="#compare">Compare districts</a></div>
        <div><h4>Take part</h4><a href="#joinus">Join the community</a><a href="#record">Record a find</a>${FR.me ? `<a href="#mine">My finds</a><a href="#cards">Field cards</a><a href="#profile">Profile</a>` : `<a href="#signin">Sign in</a>${FR.site.signupMode === 'open' ? '<a href="#signup">Create an account</a>' : ''}`}</div>
        <div><h4>Help</h4><a href="#page-mushroom-safety">Mushroom safety</a><a href="#page-guidelines">Recording guidelines</a><a href="#page-faq">Questions and answers</a><a href="#contact">Contact us</a></div>
      </nav>
    </div>
    <div class="ft-base">
      <p class="ft-note">Sightings are recorded by contributors and checked by the review team. Never eat a wild mushroom based on a photo or an AI suggestion.</p>
      <div class="ft-legal"><span>© ${new Date().getFullYear()} Fungal Roots Sri Lanka</span><a href="#about">About</a><a href="#page-privacy">Privacy policy</a><a href="#page-terms">Terms of use</a><a href="#page-cookies">Cookies</a><a href="#page-delete-account">Delete your account</a></div>
      <p class="ft-credit">District boundaries: geoBoundaries (CC BY 4.0).</p>
    </div></div></footer>`;

  /* ---------------- FOOTER FOREST FLOOR ---------------- */
  // Original line drawings of a few fungus forms; they grow once when the footer scrolls into view.
  const SHROOMS = {
    parasol: { vb: '0 0 100 160', st: '<path class="stm" d="M46 160 C46 120 47 80 47.5 42 L52.5 42 C53 80 54 120 54 160 Z"/><path class="stm" d="M41 160 Q50 146 59 160Z"/>', cp: '<path class="cap" d="M5 45 Q9 21 50 15 Q91 21 95 45 Q50 38 5 45Z"/><circle class="cap dk" cx="50" cy="17" r="5"/><g class="dots"><circle cx="30" cy="28" r="1.6"/><circle cx="70" cy="28" r="1.6"/><circle cx="42" cy="24" r="1.3"/><circle cx="60" cy="23" r="1.3"/><circle cx="20" cy="36" r="1.3"/><circle cx="80" cy="36" r="1.3"/></g><path class="gill" d="M14 43 L50 40 L86 43"/>' },
    dome: { vb: '0 0 100 100', st: '<path class="stm" d="M42 100 C43 84 44 72 45 62 L55 62 C56 72 57 84 58 100Z"/>', cp: '<path class="cap" d="M16 64 C16 22 84 22 84 64 Q50 57 16 64Z"/><path class="gill" d="M26 61 L50 59 L74 61"/><path class="shine" d="M30 42 Q34 32 44 28"/>' },
    cluster: { vb: '0 0 100 120', st: '<path class="thin" d="M44 120 C42 98 36 80 30 64"/><path class="thin" d="M50 120 C51 94 53 70 56 46"/><path class="thin" d="M56 120 C60 104 68 92 76 82"/>', cp: '<path class="cap" d="M21 66 Q30 44 39 66 Q30 63 21 66Z"/><path class="cap" d="M46 48 Q56 22 66 48 Q56 45 46 48Z"/><path class="cap lt" d="M69 84 Q76 66 83 84 Q76 81 69 84Z"/>' },
    termite: { vb: '0 0 100 160', st: '<path class="stm" d="M47 160 C47.5 130 47.8 100 48 70 L52 70 C52.2 100 52.5 130 53 160Z"/>', cp: '<path class="cap lt" d="M16 72 Q30 54 46 44 L50 28 L54 44 Q70 54 84 72 Q50 65 16 72Z"/><path class="gill" d="M24 70 L50 67 L76 70"/>' },
    buttons: { vb: '0 0 100 60', st: '<path class="stm" d="M30 60 L31 44 L37 44 L38 60Z"/><path class="stm" d="M61 60 L62 48 L66 48 L67 60Z"/>', cp: '<path class="cap" d="M20 46 C20 22 48 22 48 46 Q34 42 20 46Z"/><path class="cap lt" d="M55 50 C55 34 73 34 73 50 Q64 47 55 50Z"/>' },
    cup: { vb: '0 0 100 80', st: '<path class="stm" d="M47 80 L48 58 L52 58 L53 80Z"/>', cp: '<path class="cap rust" d="M26 30 Q34 62 50 60 Q66 62 74 30 Q50 40 26 30Z"/><path class="cup-in" d="M26 30 Q50 22 74 30 Q50 40 26 30Z"/>' }
  };
  const FLOOR = [['cup', 4, 40, 0], ['parasol', 13.2, 112, 1], ['buttons', 22.4, 32, 0], ['dome', 31.6, 64, 1], ['cluster', 40.8, 84, 0], ['termite', 50, 104, 1], ['dome', 59.2, 50, 0], ['parasol', 68.4, 96, 1], ['cluster', 77.6, 74, 0], ['termite', 86.8, 108, 1], ['buttons', 96, 30, 0]];
  FR.shroomFloor = () => {
    const xs = FLOOR.map(f => f[1] * 10);
    const thread = (a, b, k) => `<path pathLength="1" style="--d:${(k * .12).toFixed(2)}s" d="M${a} 4 C${a + 20} ${24 + (k % 3) * 8} ${b - 20} ${20 + ((k + 1) % 3) * 9} ${b} 4"/>`;
    const roots = xs.map((x, k) => `<path class="rt" pathLength="1" style="--d:${(k * .12 + .3).toFixed(2)}s" d="M${x} 4 l${k % 2 ? 9 : -9} ${14 + (k % 3) * 6}"/>`).join('');
    const threads = xs.slice(1).map((b, k) => thread(xs[k], b, k)).join('');
    // a second copy of the threads carries small dots of light, slowly, like nutrients moving through mycelium
    const flow = threads.replace(/<path /g, '<path class="flow" ').replace(/--d:[\d.]+s/g, m => '--fd:' + (parseFloat(m.slice(4)) * 3).toFixed(1) + 's');
    return `<svg class="ff-ground" viewBox="0 0 1000 60" preserveAspectRatio="none"><path class="gl" d="M0 4 Q250 1 500 4 T1000 4"/>${threads}${roots}${flow}</svg>` +
      FLOOR.map(([kind, left, h, keep], k) => { const m = SHROOMS[kind];
        return `<div class="sh${keep ? ' keep' : ''}" style="left:${left}%;--h:${h}px;--d:${(.6 + k * .13).toFixed(2)}s;--tilt:${k % 2 ? 3 : -3}deg;--sw:${(6 + (k * 7) % 5).toFixed(1)}s" role="presentation"><svg viewBox="${m.vb}"><g class="st">${m.st}</g><g class="cp">${m.cp}</g></svg></div>`; }).join('');
  };
  const wireFloor = el => {
    el.classList.add('wired');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { el.classList.add('grow', 'still'); return; }
    // Checked on scroll, so a jump straight to the bottom of the page still starts it.
    const check = () => { if (!el.isConnected) return removeEventListener('scroll', check); if (el.getBoundingClientRect().top < innerHeight * .8) { el.classList.add('grow'); removeEventListener('scroll', check); } };
    addEventListener('scroll', check, { passive: true }); check();
    const puff = (sh, n) => { for (let i = 0; i < n; i++) { const sp = document.createElement('i'); sp.className = 'spore';
      sp.style.cssText = `--x:${(Math.random() * 70 - 35).toFixed(0)}px;--y:${(-40 - Math.random() * 60).toFixed(0)}px;--t:${(1.4 + Math.random() * .9).toFixed(2)}s;left:${38 + Math.random() * 24}%`;
      sh.appendChild(sp); setTimeout(() => sp.remove(), 2600); } };
    const shs = [...el.querySelectorAll('.sh')];
    shs.forEach(sh => {
      let last = 0;
      sh.addEventListener('pointerenter', () => { if (!el.classList.contains('grow') || Date.now() - last < 1600) return; last = Date.now(); puff(sh, 6); });
      // tap or click: a little bounce and a bigger puff of spores
      sh.addEventListener('click', () => { if (!el.classList.contains('grow')) return; sh.classList.remove('boing'); void sh.offsetWidth; sh.classList.add('boing'); puff(sh, 12); });
    });
    // mushrooms lean gently away from the pointer as it passes over the forest floor
    let raf = 0;
    el.addEventListener('pointermove', e => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0;
      shs.forEach(sh => { const r = sh.getBoundingClientRect(), dx = (r.left + r.width / 2) - e.clientX, near = Math.max(0, 1 - Math.abs(dx) / 160);
        sh.style.setProperty('--lean', (Math.sign(dx) * near * 9).toFixed(2) + 'deg'); }); }); });
    el.addEventListener('pointerleave', () => shs.forEach(sh => sh.style.setProperty('--lean', '0deg')));
  };
  new MutationObserver(() => document.querySelectorAll('.ff:not(.wired)').forEach(wireFloor)).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });

  /* ---------------- HOW IT WORKS ---------------- */
  FR.HOW = [
    { on: 'app', app: 'app-1', web: 'web-species', t: 'Photograph the find', d: 'Take three photos: the top, the underside and where it grows. No signal in the forest? Field mode keeps it as a draft and sends it later.' },
    { on: 'app', app: 'app-2', web: 'web-species', t: 'Pin where it grows', d: 'GPS drops the pin, or you place it yourself. Public maps only show the spot to about 5 km, so sensitive sites stay protected.' },
    { on: 'web', app: 'app-3', web: 'web-review', t: 'A mycologist checks it', d: 'The review team compares the photos, confirms the name or asks for more. An AI suggestion can help, but a person decides. You follow the status in My finds.' },
    { on: 'web', app: 'app-4', web: 'web-map', t: 'It joins the living map', d: 'Verified finds appear on the map, the species pages and the district reports, open for anyone to explore.' }
  ];
  FR.howItWorks = (root) => {
    const st = root.querySelector('#hwStage'); if (!st) return;
    const steps = [...root.querySelectorAll('.hw-s')];
    const show = k => {
      const h = FR.HOW[k]; steps.forEach((s, i) => s.classList.toggle('on', i === k));
      st.dataset.f = h.on;
      st.querySelectorAll('[data-a]').forEach(im => im.classList.toggle('on', im.dataset.a === h.app));
      st.querySelectorAll('[data-w]').forEach(im => im.classList.toggle('on', im.dataset.w === h.web));
    };
    steps.forEach((s, k) => s.querySelector('.hw-b').onclick = () => show(k));
    if (!('IntersectionObserver' in window) || !matchMedia('(min-width: 861px)').matches) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(+e.target.dataset.k); }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(s => io.observe(s)); FR.cleanup.push(() => io.disconnect());
  };
  // Store badges. Until a listing link is saved in admin settings, a badge reads "Coming soon".
  FR.storeBadges = (cls) => `<div class="sbadges ${cls || ''}">${[['playUrl', 'google-play', 'Get it on Google Play', 146], ['appStoreUrl', 'app-store', 'Download on the App Store', 132]].map(([k, file, alt, w]) => {
    const u = FR.site[k], img = `<img src="img/badges/${file}.png" alt="${alt}" width="${w}" height="44" loading="lazy">`;
    return u ? `<a class="sbadge" href="${esc(u)}" target="_blank" rel="noopener">${img}</a>` : `<span class="sbadge soon">${img}<small>Coming soon</small></span>`;
  }).join('')}</div>`;

  /* ---------------- HOME ---------------- */
  V.home = (app) => {
    const all = FR.allObs();
    const latest = all.slice(0, 10);
    const st = FR.allStories().slice(0, 3);
    const joinBtn = FR.me ? `<a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record a find</a>` : (FR.site.signupMode === 'closed' ? `<a class="btn btn-ochre" href="#signin">${ic('user', 2)}Sign in</a>` : `<a class="btn btn-ochre" href="#signup">${ic('user', 2)}Join Fungal Roots</a>`);
    app.innerHTML = `
    <section class="hero" id="hero">${FR.bannerHTML()}
      <picture><img data-slot="home-hero" src="${esc(FR.slotImg('home-hero', 'img/hero-final.webp'))}" alt="Fungal Roots Sri Lanka logo over moss-covered rocks" fetchpriority="high"></picture>
      <div class="hero-ui solo">
        <div class="hero-card glass-d fade-in">
          <h1>Record and map the fungi of Sri Lanka</h1>
          <p>A community of mycologists, naturalists and citizen scientists documenting the island’s funga, one photographed find at a time.</p>
          <div class="row">${joinBtn}<a class="btn btn-glass" href="#explore">${ic('map')}Explore the map</a></div>
        </div>
      </div>
      <div class="scrollcue" aria-hidden="true"></div>
      ${FR.seam('transparent', 'var(--forest)', false, true)}
    </section>

    <section class="band on-dark lmband" aria-labelledby="lmH"><div class="wrap lmgrid">
      <div class="lmtext">
        <h2 id="lmH">Every find, on one living map</h2>
        <p class="lmlede">Each point is a record from the community. Threads link finds that grew near each other, the way mycelium links a forest floor.</p>
        <dl class="lmstats"><div><dt>Records</dt><dd class="num" data-to="0" id="lmN">0</dd></div><div><dt>Districts</dt><dd class="num"><span data-to="0" id="lmD">0</span><small>/25</small></dd></div><div><dt>Expert verified</dt><dd class="num"><span data-to="0" id="lmV">0</span><small>%</small></dd></div></dl>
        <div class="lmcap" id="lmCap" aria-live="polite"></div>
        <div class="row" style="gap:8px;margin-top:24px"><a class="btn btn-glass" href="#explore">${ic('map')}Open the full map</a><a class="btn btn-glass" href="#compare">${ic('chart')}Compare districts</a></div>
      </div>
      <div class="lmmap" id="lmMap"></div>
    </div></section>
    ${FR.seam('var(--ivory)', 'var(--forest)', true)}

    <section class="band">
      <div class="wrap">
        <div class="between" style="margin-bottom:28px"><h2>Latest sightings</h2>
        <div class="row"><div class="carousel-ctl"><button class="ibtn" id="cPrev" aria-label="Previous">${ic('cl')}</button><button class="ibtn" id="cNext" aria-label="Next">${ic('cr')}</button></div><a class="btn btn-line btn-sm" href="#explore">View all</a></div></div>
      </div>
      ${latest.length ? `<div class="scroll-x" id="finds" style="padding:0 max(4vw,18px)">${latest.map(FR.findCard).join('')}</div>` : `<div class="wrap"><div class="empty" style="padding:40px">${ic('mush')}<b>No sightings yet</b>The first records will appear here.</div></div>`}
    </section>

    <section class="iow" id="iow" hidden aria-labelledby="iowH"></section>
    <section class="band tight kingdoms" aria-labelledby="kgH"><div class="wrap">
      <p class="kg-k" id="kgH">Three kingdoms. One interconnected world.</p>
      <p class="kg-w" aria-label="Flora, fauna, funga"><span>Flora.</span> <span>Fauna.</span> <span class="fg">Funga.<svg viewBox="0 0 300 40" aria-hidden="true"><path class="mn" pathLength="1" data-d="M2 18 C 40 8, 70 30, 110 18 S 180 6, 214 20 S 270 30, 298 14" d="M2 18 C 40 8, 70 30, 110 18 S 180 6, 214 20 S 270 30, 298 14"/><path class="br" pathLength="1" style="--d:.7s" data-d="M62 21 C 66 28, 72 33, 80 37" d="M62 21 C 66 28, 72 33, 80 37"/><path class="br" pathLength="1" style="--d:.85s" data-d="M112 18 C 118 11, 127 7, 138 5" d="M112 18 C 118 11, 127 7, 138 5"/><path class="br" pathLength="1" style="--d:1s" data-d="M176 11 C 180 20, 187 27, 198 31" d="M176 11 C 180 20, 187 27, 198 31"/><path class="br" pathLength="1" style="--d:1.15s" data-d="M244 25 C 250 32, 257 36, 266 38" d="M244 25 C 250 32, 257 36, 266 38"/><path class="tp" style="--d:1.3s" data-d="M80 37 l0 0M138 5 l0 0M198 31 l0 0M266 38 l0 0" d="M80 37 l0 0M138 5 l0 0M198 31 l0 0M266 38 l0 0"/><path class="fl" pathLength="1" data-d="M2 18 C 40 8, 70 30, 110 18 S 180 6, 214 20 S 270 30, 298 14" d="M2 18 C 40 8, 70 30, 110 18 S 180 6, 214 20 S 270 30, 298 14"/></svg></span></p>
      <div class="kg-row"><p class="kg-m">Sri Lanka’s flora and fauna are well studied. Its funga remains largely underexplored and underrepresented in conservation. Fungal Roots exists to change that: to explore, document, understand and conserve the island’s fungal biodiversity.</p>
      <a class="btn btn-line" href="#about">${ic('info')}About Fungal Roots</a></div>
    </div></section>

    <section class="band hw" aria-labelledby="hwH"><div class="wrap">
      <div class="hw-intro"><h2 id="hwH">From the forest floor to the map</h2><p>You record a find with the app, out in the field. Everything after that happens on the website, where the review team checks it and anyone can explore it.</p></div>
      <div class="hw-grid">
        <ol class="hw-steps">${FR.HOW.map((h, k) => `<li class="hw-s${k ? '' : ' on'}" data-k="${k}"><button type="button" class="hw-b" aria-controls="hwStage"><span class="hw-n">${k + 1}</span><span class="hw-where">${ic(h.on === 'app' ? 'phone' : 'monitor')}${h.on === 'app' ? 'In the app' : 'On the website'}</span><b>${esc(h.t)}</b><span class="hw-d">${esc(h.d)}</span></button>
          <div class="hw-m" aria-hidden="true">${h.on === 'app' ? `<div class="dv-phone"><img src="img/how/${h.app}.webp" alt="" loading="lazy" width="600" height="1298"></div>` : `<div class="dv-web"><span class="dv-bar"><i>fungalroots.com</i></span><img src="img/how/${h.web}.webp" alt="" loading="lazy" width="1440" height="900"></div>`}</div></li>`).join('')}</ol>
        <div class="hw-stage" id="hwStage" data-f="app" aria-hidden="true">
          <div class="dv-web">${['web-species', 'web-review', 'web-map'].map((w, k) => `<img data-w="${w}" src="img/how/${w}.webp" alt="" loading="lazy" width="1440" height="900"${k ? '' : ' class="on"'}>`).join('')}<span class="dv-bar"><i>fungalroots.com</i></span><span class="dv-tag">${ic('monitor')}Website</span></div>
          <div class="dv-phone">${['app-1', 'app-2', 'app-3', 'app-4'].map((a, k) => `<img data-a="${a}" src="img/how/${a}.webp" alt="" loading="lazy" width="600" height="1298"${k ? '' : ' class="on"'}>`).join('')}<span class="dv-tag">${ic('phone')}App</span></div>
        </div>
      </div>
      <div class="hw-two">
        <div class="hw-card"><span class="hw-ic">${ic('phone', 1.5)}</span><h3>The app</h3><p>For recording. Android and iPhone.</p><ul><li>Camera guide for the three photos</li><li>GPS pin, or place it by hand</li><li>Field mode keeps drafts when there’s no signal</li><li>Follow every record you’ve sent</li></ul>${FR.storeBadges()}</div>
        <div class="hw-card"><span class="hw-ic">${ic('monitor', 1.5)}</span><h3>The website</h3><p>For exploring, reviewing and running the platform.</p><ul><li>The sightings map, species library and stories</li><li>Review queue for the mycologists</li><li>District reports and data exports</li><li>Admin for logins, roles and site content</li></ul><div class="row" style="gap:8px;margin-top:24px"><a class="btn btn-forest" href="#explore">${ic('map', 2)}Explore the map</a><a class="btn btn-line" href="#species">${ic('book', 2)}Species library</a></div></div>
      </div>
    </div></section>

    ${st.length ? `<section class="band"><div class="wrap">
      <div class="between" style="margin-bottom:28px"><h2>Stories</h2><a class="btn btn-line btn-sm" href="#stories">All stories ${ic('ar')}</a></div>
      <div class="ed-grid">
        ${storyCard(st[0], 's-1 big')}
        ${st.length > 1 ? `<div class="s-stack">${st.slice(1).map(x => storyCard(x, '')).join('')}</div>` : ''}
      </div>
    </div></section>` : ''}

    <section class="band tight"><div class="wrap"><div class="warn" style="padding:22px 24px">${ic('alert', 1.8)}<div><b style="font-size:18px;display:block;margin-bottom:4px">Look, photograph, never taste</b>Photo identification, AI or expert, cannot tell you a wild mushroom is safe to eat.</div></div></div></section>
    ${FR.seam('var(--ivory)', '#0a1d13')}${FR.footer()}`;
    FR.seamWatch(app);
    FR.heroEl = $('#hero');
    // living map: numbers count up as the map draws; the caption follows the highlighted find
    const capOf = (o, k, n) => { const ph = FR.photos(o)[0]; return `<a class="lmc" href="#obs-${esc(o.id)}"><span class="lmc-ph">${ph ? `<img src="${esc(ph.src)}" alt="" loading="lazy">` : ''}</span><span class="lmc-t"><span class="lmc-k">Latest find ${k + 1} of ${n}</span><b class="tx">${esc(FR.idName(o))}</b><span>${esc([o.place, o.district].filter(Boolean).join(', '))}</span><span class="lmc-m">${FR.fmtD(o.date)} · ${esc((FR.STATUS[o.status] || FR.STATUS.review).t)}</span></span></a><div class="lmc-dots" role="tablist" aria-label="Latest finds">${Array.from({ length: n }, (_, i) => `<button role="tab" aria-selected="${i === k}" aria-label="Find ${i + 1}" data-k="${i}"></button>`).join('')}</div>`; };
    const lm = FR.livingMap($('#lmMap'), all, { onFocus: (o, k, n) => { const c = $('#lmCap'); if (!c) return; c.classList.remove('in'); c.innerHTML = capOf(o, k, n); void c.offsetWidth; c.classList.add('in'); } });
    $('#lmCap').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { e.preventDefault(); $('#lmMap').focusAt(+b.dataset.k); setTimeout(() => $('#lmMap').resume(), 8000); } });
    const tween = (el, to) => { if (!el) return; const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; if (reduce) { el.textContent = to; return; } const t0 = performance.now(), D = 1400; const f = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e).toLocaleString('en-GB'); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
    const stats = () => { tween($('#lmN'), lm.total); tween($('#lmD'), lm.districts); tween($('#lmV'), lm.total ? Math.round(lm.verified / lm.total * 100) : 0); };
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { stats(); io.disconnect(); } }, { threshold: .35 }); io.observe($('.lmstats')); FR.cleanup.push(() => io.disconnect()); } else stats();
    // the thread under "Funga." draws once when it comes into view
    // draw the thread at the word's true width, so it is whole in every language
    const fgs = $('.kingdoms .fg svg');
    if (fgs) { const fit = () => { const W = Math.max(60, Math.round(fgs.getBoundingClientRect().width)), k = W / 300; fgs.setAttribute('viewBox', `0 0 ${W} 40`);
        fgs.querySelectorAll('path').forEach(pth => { pth.setAttribute('d', pth.dataset.d.replace(/(-?\d+(?:\.\d+)?)(\s*,?\s*)(-?\d+(?:\.\d+)?)/g, (m, x, sep, y) => (x * k).toFixed(1) + sep + y)); }); };
      fit(); const roFg = new ResizeObserver(fit); roFg.observe(fgs.parentElement); FR.cleanup.push(() => roFg.disconnect()); if (FR.onLang) FR.onLang(fit); }
    const fg = $('.kingdoms .fg'); if (fg && 'IntersectionObserver' in window) { const io2 = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { fg.classList.add('on'); io2.disconnect(); } }, { threshold: .6 }); io2.observe(fg); FR.cleanup.push(() => io2.disconnect()); } else if (fg) fg.classList.add('on');
    FR.howItWorks(app);
    FR.loadFeatured().then(f => { const el = $('#iow'); if (!f || !el) return; el.innerHTML = FR.iowHTML(f); el.hidden = false; });
    const sc = $('#finds');
    if (sc) { const step = () => (sc.firstElementChild ? sc.firstElementChild.offsetWidth + 16 : 300);
      $('#cPrev').onclick = () => sc.scrollBy({ left: -step(), behavior: 'smooth' });
      $('#cNext').onclick = () => sc.scrollBy({ left: step(), behavior: 'smooth' });
      sc.addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('#cNext').click(); if (e.key === 'ArrowLeft') $('#cPrev').click(); }); }
  };
  function count(list, k) { const c = {}; list.forEach(o => c[o[k]] = (c[o[k]] || 0) + 1); return c; }
  FR.count = count;
  function storyCard(s, cls) { return `<a class="story ${cls.replace('big', '').trim()} ${cls.includes('big') ? 'big' : ''}" href="#story-${esc(s.id)}"><img src="${esc(FR.coverOf(s))}" alt="" loading="lazy"><div class="in">${s.cat ? `<span class="cat">${esc(s.cat)}</span>` : ''}<h3>${esc(s.title)}</h3>${cls.includes('big') ? `<p>${esc(s.dek)}</p>` : ''}</div></a>`; }

  /* ---------------- IMAGE OF THE WEEK ---------------- */
  FR.loadFeatured = async () => {
    if (FR._featured !== undefined && Date.now() - (FR._featuredAt || 0) < 60000) return FR._featured;
    try { FR._featured = (await FR.api('/featured')).featured; } catch (e) { FR._featured = null; }
    FR._featuredAt = Date.now(); return FR._featured;
  };
  FR.iowHTML = f => {
    const s = FR.SPECIES[f.sp] || {}, src = FR.mediaURL(f.src);
    const by = f.handle ? `<a href="#recorder-${esc(f.handle)}">${esc(f.by)}</a>` : esc(f.by);
    return `<div class="iow-in"><a class="iow-ph" href="#obs-${esc(f.code)}"><img src="${esc(src)}" alt="${esc(s.name || 'Fungus')}, ${esc(f.district)}" loading="lazy"></a>
      <div class="iow-copy"><p class="iow-k" id="iowH">${ic('star')}Image of the week</p><h2><i>${esc(s.name || 'Unnamed find')}</i></h2>${s.common ? `<p class="iow-c">${esc(s.common)}</p>` : ''}
      <p class="iow-m">${f.district ? `${ic('pin')}${esc(f.district)} · ` : ''}Photographed by ${by}</p>
      <a class="btn btn-line-light" href="#obs-${esc(f.code)}">${ic('cr', 2)}Open the record</a></div></div>`;
  };

  /* ---------------- EXPLORE ---------------- */
  V.explore = (app) => {
    FR.title = 'Explore';
    const all = FR.allObs();
    const dnames = FR.districts.features.map(f => f.properties.name).sort();
    const opt = (v, l) => `<option value="${esc(v)}">${esc(l)}</option>`;
    app.innerHTML = `<section class="explore" id="ex">
      <aside class="ex-panel" id="exPanel" aria-label="Sightings">
        <button class="sheet-handle" id="sheetH" aria-label="Show or hide the list of sightings"><span class="sh-cue">${ic('cr', 2.4)}<span id="shTxt">Pull up for the list</span></span></button>
        <h1>Explore sightings</h1>
        <div class="search">${ic('search')}<input id="q" type="search" placeholder="Species, place or district" aria-label="Search sightings" autocomplete="off"></div>
        <div class="row ex-seg" style="margin-top:12px;justify-content:space-between"><div class="seg" role="group" aria-label="View"><button aria-pressed="true" data-v="map">${ic('map')}Map</button><button aria-pressed="false" data-v="list">${ic('grid')}Gallery</button></div><a class="btn btn-line btn-sm" href="#compare">${ic('vs')}Compare</a></div>
        <div class="filters" id="filters">
          <div class="f-row"><label for="fD">${ic('pin')}District</label><select id="fD">${opt('', 'All districts')}${dnames.map(n => opt(n, n)).join('')}</select></div>
          <div class="f-row"><label for="fT">${ic('cal')}Date</label><select id="fT">${opt('', 'Any time')}${opt('90', 'Last 90 days')}${opt('2026', '2026')}${opt('2025', '2025')}${opt('sw', 'SW monsoon (May–Sep)')}${opt('ne', 'NE monsoon (Dec–Feb)')}</select></div>
          <div class="f-row"><label for="fS">${ic('shield')}Status</label><select id="fS">${opt('', 'All statuses')}${Object.keys(FR.STATUS).filter(k => !['draft', 'duplicate'].includes(k)).map(k => opt(k, FR.STATUS[k].t)).join('')}</select></div>
          <div class="f-row"><label for="fH">${ic('tree')}Habitat</label><select id="fH">${opt('', 'All habitats')}${FR.HABITATS.map(h => opt(h, h)).join('')}</select></div>
          <div class="f-row"><label for="fP">${ic('mush')}Species</label><select id="fP">${opt('', 'All species')}${FR.speciesKeys().map(k => opt(k, FR.SPECIES[k].name)).join('')}</select></div>
        </div>
        <div class="ex-head"><span><b id="cnt" class="num">${all.length}</b> <span class="small">sightings</span></span><span class="row" style="gap:6px"><button class="btn btn-line btn-sm" id="clr" hidden>${ic('x')}Clear</button><button class="btn btn-forest btn-sm sh" id="shB">${ic('list')}<span>List</span></button></span></div>
        <div class="ex-list" id="list" role="list"></div>
      </aside>
      <div class="ex-map">
        <div class="mapc" id="mapc"></div>
        <div class="loading" id="mload"><div style="display:grid;gap:12px;justify-items:center;color:rgba(255,255,255,.7);font-size:14px"><div class="spin"></div>Loading map</div></div>
        <div class="ex-mobile-top"><div class="search">${ic('search')}<input id="q2" type="search" placeholder="Search sightings" aria-label="Search sightings" autocomplete="off"></div><button class="ibtn" id="fBtn" aria-label="Filters" aria-expanded="false">${ic('filter')}<span class="fcount" id="fc"></span></button><button class="ibtn" id="lBtn" aria-label="Map layers" aria-expanded="false" aria-controls="layers">${ic('layers')}</button><button class="ibtn" id="gBtn" aria-label="Photo gallery" aria-pressed="false">${ic('grid')}</button></div>
        <button class="ex-col glass-f" id="exCol" aria-controls="exPanel" aria-expanded="true" aria-label="Hide the filters panel" title="Hide panel">${ic('side', 2)}</button>
        <div class="mchips" id="chips" role="group" aria-label="Quick filters"><button class="mchip" data-chip="s:verified" aria-pressed="false">Verified</button><button class="mchip" data-chip="s:review" aria-pressed="false">Needs review</button><button class="mchip" data-chip="t:90" aria-pressed="false">Last 90 days</button><button class="mchip" id="chipMe" aria-pressed="false">${ic('gps')}Near me</button></div>
        <div class="mctl tr" id="ltr">
          <button class="lpill glass-f" id="lPill" aria-expanded="false" aria-controls="layers">${ic('layers')}<span>Layers</span></button>
          <div class="lcard glass-f" id="layers">
            <div class="lc-head"><b>Layers</b><button class="lcx" id="lcX" aria-label="Hide map layers">${ic('x', 2)}</button><div class="stylesw" role="group" aria-label="Map style"><button aria-pressed="true" data-th="paper">${ic('sun')}Paper</button><button aria-pressed="false" data-th="night">${ic('moon')}Night</button></div></div>
            <div class="ltiles">
              <button class="ltile" aria-pressed="true" data-l="districts"><span class="pv" data-pv="districts"></span><span class="lt"><b>Districts</b><small>Boundaries, labels</small></span><i class="ck">${ic('check', 3)}</i></button>
              <button class="ltile" aria-pressed="false" data-l="density"><span class="pv" data-pv="density"></span><span class="lt"><b>Density</b><small>Where finds cluster</small></span><i class="ck">${ic('check', 3)}</i></button>
              <button class="ltile" aria-pressed="false" data-l="relief"><span class="pv" data-pv="relief"></span><span class="lt"><b>3D relief</b><small>Height = sightings</small></span><i class="ck">${ic('check', 3)}</i></button>
              <button class="ltile" aria-pressed="false" data-l="sat"><span class="pv pv-sat"></span><span class="lock" id="satLock">Needs key</span><span class="lt"><b>Satellite</b><small>Real imagery</small></span><i class="ck">${ic('check', 3)}</i></button>
            </div>
            ${FR.st.role === 'staff' ? `<button class="ltile wide" aria-pressed="false" data-l="rings"><span class="pv pv-rings"><i></i><i></i><i></i></span><span class="lt"><b>Review rings</b><small>Where unreviewed finds pile up</small></span><i class="ck">${ic('check', 3)}</i></button>` : ''}
            <div class="lacts"><button class="tourb" id="tourB" aria-pressed="false">${ic('nav', 2)}<span>Fly-through</span></button><button class="tourb" id="tlB" aria-pressed="false">${ic('clock', 2)}<span>Timeline</span></button></div>
          </div>
        </div>
        <div class="mctl br"><div class="zoom glass-f"><button id="zi" aria-label="Zoom in">${ic('add', 2)}</button><button id="zo" aria-label="Zoom out">${ic('minus', 2)}</button><button id="z3" class="z3" aria-label="Tilt the map to 3D" aria-pressed="false">3D</button><button id="zr" aria-label="Reset view">${ic('target')}</button><button id="zme" aria-label="Near me">${ic('gps')}</button></div></div>
        <div class="mctl bl"><div class="legend glass-f">${['verified', 'ai', 'review', 'evidence'].map(k => `<span><i style="background:${FR.STATUS[k].col}"></i>${FR.STATUS[k].t}</span>`).join('')}<span style="opacity:.6;font-size:13px;margin-top:4px">Boundaries: geoBoundaries, CC BY 4.0</span></div></div>
        <div class="map-note glass-d" id="mnote"></div>
        <section class="gview" id="gview" aria-label="Photo gallery"></section>
        <div class="tline glass-f" id="tline" hidden><button class="tplay" id="tPlay" aria-label="Play timeline">${ic('play', 2)}</button><div class="tmid"><div class="trow"><b id="tLbl">All dates</b><span id="tCnt" class="num"></span></div><div class="ttrack"><div class="bands" id="tBands"></div><input type="range" id="tRange" aria-label="Show sightings up to month"></div><div class="tlegend"><span><i class="sw1"></i>SW monsoon</span><span><i class="sw2"></i>NE monsoon</span></div></div><button class="ibtn tx" id="tX" aria-label="Close timeline">${ic('x', 2)}</button></div>
      </div>
      <div class="fsheet" id="fsheet" role="dialog" aria-modal="true" aria-label="Filters"><div class="fs-box"><div class="fs-head"><h3>Filters</h3><button class="ibtn" id="fsX" aria-label="Close filters">${ic('x')}</button></div><div id="fslot"></div><div class="fs-foot"><button class="btn btn-line" id="fsClr">Clear all</button><button class="btn btn-ochre" id="fsGo">Show <span id="fsN" class="num">${all.length}</span> sightings</button></div></div></div>
    </section>`;
    document.body.classList.add('ex-page');
    FR.cleanup.push(() => document.body.classList.remove('ex-page'));
    FR.forceTone = 'light';
    const el = id => document.getElementById(id);
    const panel = el('exPanel');
    const mob = () => matchMedia('(max-width:860px)').matches;
    if (mob()) panel.classList.add('min');
    let filtered = all, map = null, layer = null, svgEl = null, listMode = false;
    const f = { q: '', d: '', t: '', s: '', h: '', p: '', u: '' };
    let rings = null, ringsOn = false;
    const today = FR.parseD(FR.today());
    const match = o => {
      if (f.d && o.district !== f.d) return false;
      if (f.s && o.status !== f.s) return false;
      if (f.h && o.habitat !== f.h) return false;
      if (f.u && o.date.slice(0, 7) > f.u) return false;
      if (f.p && o.sp !== f.p && !(o.status !== 'verified' && o.ai && o.ai[0] === f.p)) return false;
      if (f.t) { const d = FR.parseD(o.date), m = d.getMonth() + 1; if (f.t === '90' && (today - d) / 864e5 > 90) return false; if (f.t === '2026' || f.t === '2025') { if (o.date.slice(0, 4) !== f.t) return false; } if (f.t === 'sw' && !(m >= 5 && m <= 9)) return false; if (f.t === 'ne' && !(m === 12 || m <= 2)) return false; }
      if (f.q) { const s = FR.SPECIES[o.sp] || {}; const hay = [FR.dispName(o), s.common, o.place, o.district, o.id, o.habitat].join(' ').toLowerCase(); if (!hay.includes(f.q)) return false; }
      return true;
    };
    const renderList = () => {
      const L = el('list');
      if (listMode) FR.gallery.render(filtered);
      if (!filtered.length) { L.innerHTML = `<div class="empty">${ic('search')}<b>No sightings match</b>Try another district or clear the filters.<div style="margin-top:14px"><button class="btn btn-line btn-sm" id="clr2">Clear filters</button></div></div>`; el('clr2').onclick = clear; return; }
      L.innerHTML = filtered.map(o => FR.obsCard(o)).join('');
    };
    const apply = () => {
      filtered = all.filter(match);
      el('cnt').textContent = filtered.length; el('fsN').textContent = filtered.length;
      const nf = ['d', 't', 's', 'h', 'p'].filter(k => f[k]).length; el('fc').textContent = nf || '';
      el('clr').hidden = !Object.values(f).some(Boolean);
      renderList();
      if (rings) rings.set(filtered, ringsOn);
      if (layer) { layer.set(filtered); FR.setCounts(map, count(filtered, 'district')); map.setFilter('hl', ['==', ['get', 'name'], f.d || '']); if (f.d) { const c = FR.centroids()[f.d]; if (c) map.flyTo({ center: c, zoom: 8.6, duration: 900 }); } }
      else if (svgEl) drawSvg();
    };
    const syncChips = () => $$('#chips [data-chip]').forEach(b => { const [k, v] = b.dataset.chip.split(':'); b.setAttribute('aria-pressed', f[k] === v); });
    const clear = () => { Object.keys(f).forEach(k => f[k] = ''); syncChips(); if (el('tRange')) { el('tRange').value = el('tRange').max; tlLabel(); } ['fD', 'fT', 'fS', 'fH', 'fP'].forEach(i => el(i).value = ''); el('q').value = el('q2').value = ''; apply(); if (map) FR.fitCountry(map, 500); };
    el('clr').onclick = clear;
    [['fD', 'd'], ['fT', 't'], ['fS', 's'], ['fH', 'h'], ['fP', 'p']].forEach(([i, k]) => el(i).onchange = e => { f[k] = e.target.value; syncChips(); apply(); });
    let qt; const onQ = e => { clearTimeout(qt); qt = setTimeout(() => { f.q = e.target.value.trim().toLowerCase(); el('q').value = el('q2').value = e.target.value; apply(); if (f.q && panel.classList.contains('min')) panel.classList.remove('min'); }, 160); };
    el('q').oninput = onQ; el('q2').oninput = onQ;
    $$('.ex-seg .seg button').forEach(b => b.onclick = () => { listMode = b.dataset.v === 'list'; $$('.ex-seg .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); setGallery(listMode); });
    const setGallery = on => { listMode = on; el('ex').classList.toggle('gmode', on); el('gBtn').setAttribute('aria-pressed', on); el('gBtn').innerHTML = ic(on ? 'map' : 'grid'); el('gBtn').setAttribute('aria-label', on ? 'Back to map' : 'Photo gallery'); $$('.ex-seg .seg button').forEach(x => x.setAttribute('aria-pressed', (x.dataset.v === 'list') === on)); if (on) { layersOpen(false); el('gview').scrollTop = 0; } renderList(); };
    FR.gallery.mount(el('gview'));
    el('gBtn').onclick = () => setGallery(!listMode);
    const sheet = open => { panel.classList.toggle('max', open); panel.classList.toggle('min', !open); el('shB').querySelector('span').textContent = open ? 'Map' : 'List'; el('shTxt').textContent = open ? 'Pull down for the map' : 'Pull up for the list'; };
    panel.querySelector('.ex-head').addEventListener('click', e => { if (mob() && panel.classList.contains('min') && !e.target.closest('button')) sheet(true); });
    { let y0 = null; el('sheetH').addEventListener('pointerdown', e => y0 = e.clientY); el('sheetH').addEventListener('pointerup', e => { if (y0 == null) return; const dy = e.clientY - y0; y0 = null; if (Math.abs(dy) > 30) { sheet(dy < 0); e.preventDefault(); } }); }
    el('sheetH').onclick = () => sheet(!panel.classList.contains('max'));
    el('shB').onclick = () => sheet(!panel.classList.contains('max'));
    document.body.appendChild(el('fsheet')); FR.cleanup.push(() => { const x = document.getElementById('fsheet'); if (x) x.remove(); });
    const filtersEl = el('filters'), exHead = panel.querySelector('.ex-head');
    const placeFilters = () => { if (mob()) el('fslot').appendChild(filtersEl); else panel.insertBefore(filtersEl, exHead); };
    placeFilters(); const mq = matchMedia('(max-width:860px)'); const onMq = () => placeFilters(); mq.addEventListener('change', onMq); FR.cleanup.push(() => mq.removeEventListener('change', onMq));
    const fs = open => { el('fsheet').classList.toggle('open', open); el('fBtn').setAttribute('aria-expanded', open); if (open) { layersOpen(false); el('fsX').focus(); } };
    const layersOpen = open => { el('layers').classList.toggle('open', open); el('lBtn').setAttribute('aria-expanded', open); };
    /* Desktop: the Layers box collapses to a small pill and remembers how it was left. */
    const LKEY = 'fr-layers-box';
    const lget = () => { try { return localStorage.getItem(LKEY) !== 'open'; } catch (e) { return true; } };
    const lcollapse = closed => { el('ltr').classList.toggle('lclosed', closed); el('lPill').setAttribute('aria-expanded', !closed); try { localStorage.setItem(LKEY, closed ? 'closed' : 'open'); } catch (e) { } if (map) setTimeout(() => map.resize(), 260); };
    el('ltr').classList.toggle('lclosed', lget()); el('lPill').setAttribute('aria-expanded', !lget());
    el('lcX').onclick = () => { if (mob()) layersOpen(false); else { lcollapse(true); el('lPill').focus(); } };
    el('lPill').onclick = () => { lcollapse(false); el('lcX').focus(); };
    /* Desktop and tablet: the filters panel slides away so the map can use the full width. */
    const EKEY = 'fr-ex-panel';
    const ecollapse = (closed, still) => {
      const ex = el('ex'), b = el('exCol'); ex.classList.toggle('still', !!still); ex.classList.toggle('exc', closed);
      b.setAttribute('aria-expanded', !closed); b.setAttribute('aria-label', closed ? 'Show the filters panel' : 'Hide the filters panel'); b.title = closed ? 'Show panel' : 'Hide panel';
      el('exPanel').inert = closed && !mob();
      try { localStorage.setItem(EKEY, closed ? 'closed' : 'open'); } catch (e) { }
      if (map) { const t0 = performance.now(); const step = () => { map.resize(); if (performance.now() - t0 < 520) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    };
    try { if (localStorage.getItem(EKEY) === 'closed' && !mob()) ecollapse(true, true); } catch (e) { }
    el('exCol').onclick = () => ecollapse(!el('ex').classList.contains('exc'));
    const onMq2 = () => { if (mob()) { el('ex').classList.remove('exc'); el('exPanel').inert = false; } else try { if (localStorage.getItem(EKEY) === 'closed') ecollapse(true, true); } catch (e) { } };
    mq.addEventListener('change', onMq2); FR.cleanup.push(() => mq.removeEventListener('change', onMq2));
    /* Quick filter chips drive the same filters as the panel. */
    $$('#chips [data-chip]').forEach(b => b.onclick = () => {
      const [k, v] = b.dataset.chip.split(':'), on = b.getAttribute('aria-pressed') !== 'true';
      $$('#chips [data-chip^="' + k + ':"]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', on); f[k] = on ? v : ''; el(k === 's' ? 'fS' : 'fT').value = f[k]; apply();
    });
    el('fBtn').onclick = () => fs(true); el('fsX').onclick = () => fs(false); el('fsGo').onclick = () => { fs(false); sheet(true); };
    el('fsClr').onclick = () => clear();
    el('fsheet').addEventListener('click', e => { if (e.target.id === 'fsheet') fs(false); });
    el('lBtn').onclick = () => layersOpen(!el('layers').classList.contains('open'));
    el('mapc').addEventListener('pointerdown', () => { if (mob()) layersOpen(false); });
    // live previews in layer tiles, drawn from the real district shapes
    const isl = FR.districtPaths().map(p => p.d).join('');
    const vb = '-30 -6 210 420';
    const pv = { districts: `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet"><path d="${isl}" fill="#1f4a35" stroke="rgba(238,242,230,.55)" stroke-width="2"/></svg>`,
      density: `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" class="pv-heat"><defs><radialGradient id="hg"><stop offset="0" stop-color="#f6d58f"/><stop offset=".45" stop-color="#d0942f" stop-opacity=".8"/><stop offset="1" stop-color="#8b9a45" stop-opacity="0"/></radialGradient></defs><path d="${isl}" fill="#1f4a35"/><circle cx="90" cy="300" r="70" fill="url(#hg)"/><circle cx="110" cy="200" r="55" fill="url(#hg)"/><circle cx="50" cy="340" r="45" fill="url(#hg)"/></svg>`,
      relief: `<svg viewBox="0 0 120 62" class="pv-bars">${[[14, 30], [30, 44], [46, 22], [62, 52], [78, 36], [94, 26]].map(([x, h], k) => `<rect x="${x}" y="${56 - h}" width="12" height="${h}" rx="2" fill="${['#2c5a40', '#8b9a45', '#4f7a43', '#e7ad4b', '#6f7f2e', '#3d6a47'][k]}"/>`).join('')}<path d="M6 56h110" stroke="rgba(238,242,230,.3)"/></svg>` };
    $$('[data-pv]').forEach(p => p.innerHTML = pv[p.dataset.pv] || '');
    el('list').addEventListener('click', e => {
      const a = e.target.closest('.oc'); if (!a || !layer || listMode) return;
      e.preventDefault(); const o = FR.get(a.dataset.id); layer.focus(o); if (matchMedia('(max-width:860px)').matches) { panel.classList.remove('max'); panel.classList.add('min'); }
    });
    el('list').addEventListener('mouseover', e => { const a = e.target.closest('.oc'); if (a && layer) layer.highlight(a.dataset.id, true); });
    el('list').addEventListener('mouseout', e => { const a = e.target.closest('.oc'); if (a && layer) layer.highlight(a.dataset.id, false); });
    const note = (t, ms) => { const n = el('mnote'); n.innerHTML = ic('info') + '<span>' + esc(t) + '</span>'; n.classList.add('show'); clearTimeout(n._t); if (ms) n._t = setTimeout(() => n.classList.remove('show'), ms); };
    const drawSvg = () => { svgEl = FR.svgMap(el('mapc'), { obs: filtered, theme: 'light', counts: count(filtered, 'district'), interactive: true, onPin: id => { location.hash = 'obs-' + id; } }); };
    /* timeline */
    const TM = []; { const now = FR.today().slice(0, 7); const first = all.reduce((m, o) => o.date < m ? o.date : m, now + '-31').slice(0, 7); for (let y = +first.slice(0, 4), m = +first.slice(5, 7); (y + '-' + String(m).padStart(2, '0')) <= now; m = m === 12 ? (y++, 1) : m + 1) TM.push(y + '-' + String(m).padStart(2, '0')); }
    const tr = el('tRange'); tr.min = 0; tr.max = TM.length - 1; tr.value = TM.length - 1;
    el('tBands').innerHTML = TM.map((k, i) => { const m = +k.slice(5); const c = m >= 5 && m <= 9 ? 'b1' : (m === 12 || m <= 2) ? 'b2' : ''; return c ? `<i class="${c}" style="left:${i / TM.length * 100}%;width:${100 / TM.length}%"></i>` : ''; }).join('');
    const tlLabel = () => { const k = TM[+tr.value]; const all = +tr.value === TM.length - 1 && !f.u; el('tLbl').textContent = all ? 'All dates' : 'Up to ' + FR.MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4); el('tCnt').textContent = filtered.length + ' sightings'; tr.style.setProperty('--p', (+tr.value / (TM.length - 1) * 100) + '%'); };
    let tTimer = null;
    const tStop = () => { clearInterval(tTimer); tTimer = null; el('tPlay').innerHTML = ic('play', 2); el('tPlay').setAttribute('aria-label', 'Play timeline'); };
    tr.oninput = () => { tStop(); f.u = TM[+tr.value]; apply(); tlLabel(); };
    el('tPlay').onclick = () => {
      if (tTimer) return tStop();
      if (+tr.value >= TM.length - 1) tr.value = 0;
      el('tPlay').innerHTML = ic('pause', 2); el('tPlay').setAttribute('aria-label', 'Pause timeline');
      const step = () => { f.u = TM[+tr.value]; apply(); tlLabel(); if (+tr.value >= TM.length - 1) { tStop(); return; } tr.value = +tr.value + 1; };
      step(); tTimer = setInterval(step, 650);
    };
    const tlShow = on => { el('tline').hidden = !on; el('tlB').setAttribute('aria-pressed', on); if (!on) { tStop(); f.u = ''; tr.value = TM.length - 1; apply(); } tlLabel(); if (on && mob()) { layersOpen(false); sheet(false); } };
    el('tlB').onclick = () => tlShow(el('tline').hidden);
    el('tX').onclick = () => tlShow(false);
    FR.cleanup.push(tStop);
    renderList(); tlLabel();
    el('mapc').classList.add('paper-map');
    const seeHandler = e => { const b = e.target.closest('[data-see3d]'); if (!b || !map) return; e.preventDefault(); const o = FR.get(b.dataset.see3d); if (!o) return; el('z3').setAttribute('aria-pressed', 'true'); FR.see3D(map, o); };
    const dk = document.documentElement.dataset.theme === 'dark';
    FR.glMap(el('mapc'), { theme: dk ? 'night' : 'paper', pad: matchMedia('(max-width:860px)').matches ? 20 : 60 }).then(m => {
      el('mload').remove();
      if (!m) { el('mapc').classList.add('offline-map'); drawSvg(); note('Showing the offline map. Interactive 3D needs WebGL.'); el('zi').onclick = () => el('mapc').zoom && el('mapc').zoom(.8); el('zo').onclick = () => el('mapc').zoom && el('mapc').zoom(1.25); el('zr').onclick = drawSvg; const nogl = () => note('This view needs WebGL, which this browser has turned off.', 3000); $$('#layers .ltile, #tourB, #zme').forEach(b => b.onclick = nogl); return; }
      map = m; FR.cleanup.push(() => { try { map.remove(); } catch (e) { } });
      if (dk) { $$('.stylesw button').forEach(x => x.setAttribute('aria-pressed', x.dataset.th === 'night')); el('mapc').classList.remove('paper-map'); }
      FR.fitCountry(map);
      let fitTimer;
      const fitOnResize = () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => { map.resize(); FR.fitCountry(map); }, 100); };
      window.addEventListener('resize', fitOnResize);
      FR.cleanup.push(() => { window.removeEventListener('resize', fitOnResize); clearTimeout(fitTimer); });
      map.addControl(new maplibregl.ScaleControl({ maxWidth: 110 }), 'bottom-right');
      rings = FR.ringLayer(map);
      layer = FR.obsLayer(map, { onHover: (id, on) => { const c = el('list').querySelector(`[data-id="${id}"]`); if (c) c.classList.toggle('hl', on); } });
      FR.distLabels(map, true);
      apply();
      el('zi').onclick = () => map.zoomIn(); el('zo').onclick = () => map.zoomOut();
      el('zr').onclick = () => { stopTour(); if (FR._pop) FR._pop.remove(); FR.fitCountry(map, 500); };
      const has = map.__has || {};
      if (has.sat) { el('satLock').remove(); }
      if (!has.terrain) { el('z3').title = 'Terrain data is not connected yet'; }
      el('z3').onclick = () => { stopTour(); const on = !map.__3d; el('z3').setAttribute('aria-pressed', on); FR.set3D(map, on); note(has.terrain ? (on ? (mob() ? '3D on. Twist with two fingers to turn and tilt.' : '3D on. Right-drag to turn and tilt.') : '3D off.') : (on ? 'Tilted view. Real terrain switches on once the terrain source is connected.' : '3D off.'), 3200); };
      document.addEventListener('click', seeHandler);
      FR.cleanup.push(() => document.removeEventListener('click', seeHandler));
      el('chipMe').onclick = () => { el('zme').click(); };
      FR.mapCredit(map, 'bl');
      let meOn = false;
      el('zme').onclick = () => {
        const me = FR.meDot(map);
        if (meOn) { meOn = false; me.clear(); el('zme').setAttribute('aria-pressed', 'false'); note('Location off.', 1800); return; }
        if (!navigator.geolocation) { note('This device cannot share its location.', 3200); return; }
        el('zme').classList.add('busy');
        navigator.geolocation.getCurrentPosition(p => {
          el('zme').classList.remove('busy');
          const { latitude: la, longitude: lo, accuracy } = p.coords;
          if (!FR.districtOf(lo, la)) { note('You appear to be outside Sri Lanka.', 3400); return; }
          meOn = true; el('zme').setAttribute('aria-pressed', 'true');
          me.set(la, lo, accuracy); map.flyTo({ center: [lo, la], zoom: 14, duration: 1200 });
          me.track(true); note('Showing your position and the finds near you. Tap again to turn it off.', 3200);
        }, err => { el('zme').classList.remove('busy'); note(err && err.code === 1 ? 'Location is blocked. Allow it in your browser settings to see finds near you.' : 'Could not get your location. Try again outdoors.', 3800); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 });
      };
      let tourT = null, touring = false;
      const stopTour = () => { touring = false; clearTimeout(tourT); const b = el('tourB'); if (b) { b.setAttribute('aria-pressed', 'false'); b.querySelector('span').textContent = 'Fly-through tour'; } };
      FR.cleanup.push(stopTour);
      el('tourB').onclick = () => {
        if (touring) { stopTour(); return; }
        const stops = filtered.filter(o => o.status === 'verified').slice(0, 6); if (!stops.length) { note('No verified sightings in this filter to tour.', 2600); return; }
        touring = true; const b = el('tourB'); b.setAttribute('aria-pressed', 'true'); b.querySelector('span').textContent = 'Stop tour';
        if (mob()) { layersOpen(false); sheet(false); }
        let k = 0;
        const next = () => { if (!touring) return; if (k >= stops.length) { stopTour(); if (FR._pop) FR._pop.remove(); FR.fitCountry(map, 1200); return; }
          const o = stops[k++]; const ll = FR.mapLL(o); if (FR._pop) FR._pop.remove();
          map.flyTo({ center: [ll[1], ll[0]], zoom: 11.2, pitch: 62, bearing: -40 + k * 28, speed: .7, curve: 1.6, essential: true });
          map.once('moveend', () => { if (!touring) return; FR.openPop(map, o, [ll[1], ll[0]]); tourT = setTimeout(next, 2800); }); };
        next();
      };
      $$('.stylesw button').forEach(b => b.onclick = () => { $$('.stylesw button').forEach(x => x.setAttribute('aria-pressed', x === b)); FR.setTheme(map, b.dataset.th); el('mapc').classList.toggle('paper-map', b.dataset.th === 'paper'); });
      $$('#layers .ltile').forEach(b => b.onclick = () => {
        const on = b.getAttribute('aria-pressed') !== 'true', l = b.dataset.l;
        if (l === 'sat') {
          if (!has.sat) { b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 300 }); note('Satellite imagery is not available here right now.', 3600); return; }
          FR.setBase(map, on ? 'sat' : 'streets'); b.setAttribute('aria-pressed', on); return;
        }
        b.setAttribute('aria-pressed', on);
        if (l === 'rings') { ringsOn = on; rings.set(filtered, on); if (on) note('Rings show where unreviewed finds pile up. Tap one to open the queue.', 3600); }
        if (l === 'districts') { map.setLayoutProperty('edge', 'visibility', on ? 'visible' : 'none'); FR.distLabels(map, on); }
        if (l === 'density') { layer.density(on); layer.hide(on); if (on) note('Density view: brighter areas hold more sightings.', 3000); }
        if (l === 'relief') { stopTour(); map.setLayoutProperty('ext', 'visibility', on ? 'visible' : 'none'); map.easeTo({ pitch: on ? 58 : 0, bearing: on ? -18 : 0, zoom: on ? Math.max(map.getZoom(), 7.1) : map.getZoom(), duration: 1200 }); if (on) note(mob() ? '3D on: height shows sightings. Twist with two fingers to tilt.' : '3D on: district height shows sightings. Right-drag to tilt and turn.', 3600); }
      });
    });
  };

  /* ---------------- OBSERVATION DETAIL ---------------- */
  V.obs = async (app, id) => {
    let o = FR.get(id);
    if (!o) { o = await FR.fetchObs(id); if (location.hash.slice(1) !== 'obs-' + id) return; }
    if (!o) { app.innerHTML = `<div class="wrap page-top"><div class="empty">${ic('search')}<b>Sighting not found</b>It may have been removed. <a href="#explore">Back to the map</a></div></div>`; return; }
    FR.title = FR.dispName(o);
    const ph = FR.photos(o), s = FR.SPECIES[o.sp] || {}, sAI = FR.SPECIES[o.ai && o.ai[0]] || {};
    const related = o.sp ? FR.allObs().filter(x => x.id !== o.id && x.sp === o.sp).slice(0, 6) : [];
    const saved = FR.st.saved.includes(o.id);
    const ver = o.status === 'verified';
    app.innerHTML = `
    <section class="obsh" id="hero">
      <div class="obsh-inner">
        <div class="obsh-copy">
          <a class="obsh-back" href="#explore">${ic('al')} Back to sightings</a>
          <div class="obsh-eyebrow">${FR.chip(o.status)}<span>FIELD RECORD · ${esc(o.id)}</span></div>
          <h1>${esc(FR.dispName(o))}</h1>
          <p class="obsh-sub">${esc(ver ? s.common : (sAI.common ? 'Possibly ' + sAI.common.toLowerCase() : 'Identification pending'))}${ver ? '' : ' · not yet confirmed'}</p>
          <div class="obsh-facts">
            <div><span>${ic('pin')} ${/^near /i.test(o.place || '') ? 'Location' : 'Found near'}</span><strong>${esc(o.place || o.district || 'Sri Lanka')}</strong></div>
            <div><span>${ic('cal')} Observed</span><strong>${FR.fmtD(o.date)}</strong></div>
            <div><span>${ic('tree')} Growing on</span><strong>${esc(o.substrate || 'Not recorded')}</strong></div>
          </div>
          ${o.notes ? `<p class="obsh-note">${esc(o.notes)}</p>` : ''}
          <div class="obsh-actions"><a class="btn btn-ochre" href="#record">${ic('plus', 2)} Record your own find</a>${o.sp ? `<a class="btn btn-glass" href="#sp-${esc(o.sp)}">${ic('mush')} Species profile</a>` : ''}${o.mine ? `<button class="btn btn-glass" type="button" id="rmB">${ic('trash', 2)} Delete this find</button>` : ''}</div>
        </div>
        <div class="obsh-media">
          <div class="obsh-stage"><div class="scroll-x" id="gs">${ph.map((p, i) => `<figure><img class="bg" src="${esc(p.src)}" alt=""><img class="fg" src="${esc(p.src)}" alt="${esc(p.label)} photo, sighting ${esc(o.id)}" ${i ? 'loading="lazy"' : ''}><figcaption>${esc(p.label)} · ${i + 1}/${ph.length}</figcaption></figure>`).join('')}</div>
            ${ph.length > 1 ? `<div class="obsh-ctl"><button class="ibtn" id="gp" aria-label="Previous photo">${ic('cl')}</button><button class="ibtn" id="gn" aria-label="Next photo">${ic('cr')}</button></div>` : ''}
          </div>
          ${ph.length > 1 ? `<div class="obsh-thumbs" aria-label="Sighting photographs">${ph.map((p, i) => `<button data-i="${i}" aria-label="Show ${esc(p.label)} photo" aria-current="${!i}"><img src="${esc(p.src)}" alt=""><span>${esc(p.label)}</span></button>`).join('')}</div>` : ''}
          <div class="obsh-caption">${ic('camera')} Photographs supplied by the contributor</div>
        </div>
      </div>
    </section>
    <section class="band tight"><div class="wrap detail">
      <div>
        <div class="row" style="margin-bottom:14px"><span class="small">IDENTIFICATION STATUS</span></div>
        <h2 class="taxon" style="font-size:clamp(30px,3.5vw,48px)">What we know so far</h2>
        <div class="idcmp">
          <div class="idbox exp"><h4>${ic('shield', 2)}Expert identification</h4>${ver ? `<b>${esc(FR.spName(o.sp))}</b><div class="small">Verified by ${esc(o.rev || 'the review team')}</div>` : `<b style="font-style:normal;font-size:19px;color:var(--muted)">Pending</b><div class="small">${o.status === 'evidence' ? 'More photos requested' : o.status === 'needs_info' ? 'The review team asked a question' : 'Waiting for the review team'}</div>`}</div>
          ${o.ai && o.ai[0] ? `<div class="idbox ai"><h4>${ic('spark', 2)}AI suggestion · not verified</h4><b>${esc(FR.spName(o.ai[0]))}</b><div class="small">${(FR.CONF[o.conf] || '') + ((o.ai || []).length > 1 ? '. Also considered: ' + o.ai.slice(1).map(FR.spName).map(esc).join(', ') : '')}</div></div>` : ''}
        </div>
        <dl class="facts">
          <div>${ic('cal')}<dt>Observed</dt><dd>${FR.fmtD(o.date)}</dd></div>
          <div>${ic('pin')}<dt>Location</dt><dd>${esc(o.place)}, ${esc(o.district)} District</dd></div>
          <div>${ic('tree')}<dt>Habitat</dt><dd>${esc(o.habitat)}</dd></div>
          <div>${ic(FR.SUB_IC[o.substrate] || 'log')}<dt>Growing on</dt><dd>${esc(o.substrate)}</dd></div>
          <div>${ic('gps')}<dt>GPS accuracy</dt><dd>${o.acc ? '±' + esc(o.acc) + ' m' : 'Not recorded'}</dd></div>
          ${FR.me && FR.myObs().some(x => x.id === o.id) ? `<div>${ic('chat')}<dt>Questions?</dt><dd><a href="#messages-new-${esc(o.id)}">Ask the team about this find</a></dd></div>` : ''}<div>${ic('user')}<dt>Observed by</dt><dd>${o.byHandle ? `<a href="#recorder-${esc(o.byHandle)}">${esc(o.by)}</a>` : esc(o.by || 'Contributor')}</dd></div>
        </dl>
        ${o.mine && ['evidence', 'needs_info'].includes(o.status) ? `<div class="askbox" id="askbox"><h3>${ic(o.status === 'evidence' ? 'camera' : 'info', 2)}${o.status === 'evidence' ? 'The review team asked for more photos' : 'The review team asked a question'}</h3>
          ${o.note ? `<p class="ask-q">${esc(o.note)}</p>` : ''}
          <div class="row" style="gap:8px">${o.photos.length < 4 ? `<button class="btn btn-forest" id="askPh">${ic('camera', 2)}Add a photo</button>` : ''}<button class="btn btn-line" id="askAns">${ic('edit')}Write an answer</button></div>
          <input type="file" id="askIn" accept="image/*" hidden><p class="small" style="margin:12px 0 0">Your record goes back to the review queue as soon as you reply.</p></div>` : ''}
        <div class="row"><button class="btn btn-line" id="sv" aria-pressed="${saved}">${ic('save')}${saved ? 'Saved' : 'Save'}</button><button class="btn btn-line" id="sh">${ic('share')}Copy link</button><button class="btn btn-line" id="scard">${ic('cards')}Share card</button></div>
        ${s.toxic || sAI.toxic ? `<div class="warn" style="margin-top:22px">${ic('alert', 1.8)}<div>This group includes toxic species. Never handle or eat based on a photo.</div></div>` : ''}
        <h3 style="margin:40px 0 4px">Record history</h3>
        <ol class="timeline">
          <li class="done"><i>${ic('check', 2.4)}</i><div>Submitted with ${ph.length} photo${ph.length > 1 ? 's' : ''}<small>${FR.fmtD(o.date)} · ${esc(o.by)}</small></div></li>
          ${o.ai && o.ai[0] ? `<li class="ai"><i>${ic('spark', 2)}</i><div>Computer suggestion: <em class="tx">${esc(FR.spName(o.ai[0]))}</em><small>Provisional, not verified · ${FR.CONF[o.conf] || ''}</small></div></li>` : ''}
          <li class="${ver ? 'done' : ''}"><i>${ic(ver ? 'check' : o.status === 'evidence' ? 'camera' : 'clock', 2.2)}</i><div>${ver ? `Verified as <em class="tx">${esc(FR.spName(o.sp))}</em>` : o.status === 'evidence' ? 'More photos requested' : o.status === 'needs_info' ? 'Question from the review team' : o.status === 'duplicate' ? 'Marked as a duplicate' : o.status === 'rejected' ? 'Marked as not a fungus' : 'Awaiting expert review'}<small>${ver ? 'By ' + esc(o.rev || 'review team') : o.note ? esc(o.note) : 'Fungal Roots review team'}</small></div></li>
        </ol>
      </div>
      <aside><div class="side-card">
        <div class="fig" id="dmap"></div>
        <p class="small" style="margin:12px 0 0;display:flex;gap:8px;align-items:center">${ic(o.sensitive ? 'eyeoff' : 'info')}${o.approx ? 'Approximate location (about 5 km). The exact point is kept by the research team.' : (o.sensitive || o.exact === false) ? 'The exact point is visible only to the recorder and the review team. The public sees an approximate pin (about 5 km).' : 'Public pin shown at the recorded GPS point.'}</p>
      </div></aside>
    </div></section>
    ${related.length ? `<section class="band tight" style="padding-top:0"><div class="wrap"><div class="between" style="margin-bottom:18px"><h2 style="font-size:clamp(26px,3vw,40px)">Related sightings</h2><a class="btn btn-line btn-sm" href="#sp-${o.sp}">Species profile ${ic('ar')}</a></div></div><div class="scroll-x" style="padding:0 max(4vw,18px)">${related.map(FR.findCard).join('')}</div></section>` : ''}
    ${FR.footer()}`;
    FR.heroEl = $('#hero');
    const ll = FR.mapLL(o);
    FR.svgMap($('#dmap'), { obs: [], pins: false, theme: 'dark', focus: ll, focusSpan: 120, point: ll });
    const gs = $('#gs'); let gi = 0;
    gs.addEventListener('click', e => { const f = e.target.closest('figure'); if (!f) return; const k = [...gs.children].indexOf(f); FR.zoomView(ph.map(p => ({ src: p.src, label: p.label })), Math.max(0, k)); });
    gs.style.cursor = 'zoom-in';
    const go = i => { gi = (i + ph.length) % ph.length; gs.scrollTo({ left: gi * gs.clientWidth, behavior: 'smooth' }); };
    gs.addEventListener('scroll', () => { const i = Math.round(gs.scrollLeft / gs.clientWidth); gi = i; $$('.obsh-thumbs button').forEach((b, j) => b.setAttribute('aria-current', j === i)); }, { passive: true });
    if ($('#gp')) { $('#gp').onclick = () => go(gi - 1); $('#gn').onclick = () => go(gi + 1); }
    $$('.obsh-thumbs button').forEach(b => b.onclick = () => go(+b.dataset.i));
    if ($('#rmB')) $('#rmB').onclick = async () => { if (await FR.removeFind(o)) location.hash = 'mine'; };
    if (FR.isAdmin && o.status === 'verified' && (o.photos || []).filter(Boolean).length) {
      $('.obsh-caption').insertAdjacentHTML('afterend', `<button class="btn btn-glass btn-sm iow-set" id="iowB">${ic('star')}Make this photo the image of the week</button>`);
      $('#iowB').onclick = async () => {
        const p = (o.photos || []).filter(Boolean)[gi] || {}; const b = $('#iowB'); b.disabled = true;
        try { await FR.api('/admin/featured', { method: 'PUT', body: { code: o.id, n: p.n || 0 } }); FR._featured = undefined; b.innerHTML = `${ic('check', 2)}Image of the week`; FR.toast('Now the image of the week on the home page'); }
        catch (x) { b.disabled = false; FR.toast(x.message); }
      };
    }
    $('#sv').onclick = e => { const i = FR.st.saved.indexOf(o.id); if (i >= 0) FR.st.saved.splice(i, 1); else FR.st.saved.push(o.id); FR.save(); const on = i < 0; e.currentTarget.innerHTML = ic('save') + (on ? 'Saved' : 'Save'); FR.toast(on ? 'Saved to My finds' : 'Removed from saved', 'save'); };
    $('#sh').onclick = () => FR.copy(location.href, 'Link copied');
    $('#scard').onclick = () => FR.openShare(o);
    if ($('#askAns')) $('#askAns').onclick = () => FR.dialog(`<h3>Answer the review team</h3>${o.note ? `<p class="small">${esc(o.note)}</p>` : ''}
      <div class="field" style="margin-top:12px"><label for="anT">Your answer</label><textarea class="input" id="anT" rows="4" maxlength="600"></textarea></div>
      <div class="field"><label for="anS">What it was growing on (optional)</label><input class="input" id="anS" maxlength="60" value="${esc(o.substrate || '')}"></div>
      <p class="small" id="anE" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
      <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="anGo">Send answer</button></div>`, box => {
      box.querySelector('#anT').focus();
      box.querySelector('#anGo').onclick = async () => { const b = box.querySelector('#anGo'); b.disabled = true;
        try { await FR.api('/observations/' + encodeURIComponent(o.id) + '/reply', { method: 'POST', body: { text: box.querySelector('#anT').value, substrate: box.querySelector('#anS').value } }); FR.closeDlg(); FR.toast('Sent. Your find is back in the review queue.', 'check'); await FR.fetchObs(o.id); FR.keepScroll = true; FR.route(); }
        catch (x) { box.querySelector('#anE').textContent = x.message; b.disabled = false; } };
    });
    if ($('#askPh')) { const fi = $('#askIn'); $('#askPh').onclick = () => { fi.value = ''; fi.click(); };
      fi.onchange = async () => { const f = fi.files[0]; if (!f || !/^image\//.test(f.type)) return FR.toast('That file is not an image.', 'alert'); const b = $('#askPh'); b.disabled = true; b.innerHTML = '<span class="spin"></span>Sending';
        try { const src = await new Promise((ok, no) => { const rd = new FileReader(); rd.onload = () => ok(rd.result); rd.onerror = no; rd.readAsDataURL(f); }); await FR.uploadPhoto(o.id, src, 'extra'); FR.toast('Photo added. Your find is back in the review queue.', 'check'); await FR.fetchObs(o.id); FR.keepScroll = true; FR.route(); }
        catch (x) { FR.toast(x.message || 'The photo could not be sent.', 'alert'); b.disabled = false; b.innerHTML = ic('camera', 2) + 'Add a photo'; } }; }
  };

  /* ---------------- SPECIES ---------------- */
  V.species = (app) => {
    FR.title = 'Species';
    const all = FR.allObs();
    const groups = ['All', 'Bracket', 'Gilled', 'Cup', 'Jelly', 'Flask'];
    app.innerHTML = `<section class="page-top grain paper species-index" style="padding-bottom:40px"><div class="wrap">
      <h1 class="masthead" style="margin:0 0 12px">Species library</h1>
      <p class="lede" style="margin-bottom:24px">Profiles of fungi found in Sri Lankan habitats.</p>
      <div class="between"><div class="search" style="flex:1;max-width:520px">${ic('search')}<input id="sq" type="search" placeholder="Search by name, habitat or feature" aria-label="Search species"></div>
      <div class="pills" id="sg">${groups.map((g, i) => `<button class="pill${i ? '' : ' on'}" data-g="${g}">${g}</button>`).join('')}</div></div>
    </div></section>
    <section class="band tight"><div class="wrap"><div class="sp-grid" id="spg"></div></div></section>${FR.footer()}`;
    let g = 'All', q = '';
    const draw = () => {
      const keys = FR.speciesKeys().filter(k => { const s = FR.SPECIES[k]; if (g !== 'All' && s.group !== g) return false; if (q && ![s.name, s.common, s.habitat, s.substrate, s.look.join(' ')].join(' ').toLowerCase().includes(q)) return false; return true; });
      $('#spg').innerHTML = keys.length ? keys.map((k, i) => { const s = FR.SPECIES[k]; const v = all.filter(o => o.sp === k && o.status === 'verified').length; const a = all.filter(o => o.status !== 'verified' && o.ai && o.ai[0] === k).length; const r = [1.1, 1.4, .9, 1.25][i % 4];
        return `<a class="sp" href="#sp-${k}"><div class="ph" style="aspect-ratio:1/${r}"><img src="${FR.spImg(s)}" alt="${esc(s.name)}" loading="lazy"></div><div class="in"><b>${esc(s.name)}</b><span class="small" style="display:block">${esc(s.common)}</span><div class="small"><span>${ic('shield')} ${v} verified</span><span>${a} AI-suggested</span></div></div></a>`; }).join('')
        : `<div class="empty">${ic('search')}<b>No species found</b>Try a different word or group.</div>`;
    };
    $('#sq').oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
    $$('#sg .pill').forEach(b => b.onclick = () => { g = b.dataset.g; $$('#sg .pill').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  };
  V.sp = (app, key) => {
    const s = FR.SPECIES[key]; if (!s) { location.hash = 'species'; return; }
    FR.title = s.name;
    const all = FR.allObs(); const ver = all.filter(o => o.sp === key && o.status === 'verified'); const sug = all.filter(o => o.status !== 'verified' && o.ai && o.ai[0] === key);
    const recs = ver.concat(sug);
    const months = Array(12).fill(0); recs.forEach(o => months[FR.parseD(o.date).getMonth()]++); const mx = Math.max(1, ...months);
    const peak = months.indexOf(Math.max(...months));
    const nd = new Set(recs.map(o => o.district)).size;
    app.innerHTML = `<section class="sph grain" id="hero"><span class="sph-ghost" aria-hidden="true">${esc(s.name.split(' ')[0])}</span>
      <div class="sph-txt">
        <span class="chip" style="background:rgba(246,241,230,.12);color:#eef2e6">${ic('mush', 2)}${esc(s.group)} fungus</span>
        <h1 class="taxon">${esc(s.name)}</h1>
        <p class="dek">${esc(s.common)}</p>
        <dl class="sph-facts">
          <div><dt>Verified records</dt><dd class="num">${ver.length}</dd></div>
          <div><dt>Districts</dt><dd class="num">${nd}</dd></div>
          <div><dt>Grows on</dt><dd>${esc(s.substrate)}</dd></div>
          <div><dt>${recs.length ? 'Most seen' : 'Underside'}</dt><dd>${recs.length ? FR.MON[peak] : esc(s.under)}</dd></div>
        </dl>
        <div class="row"><a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record one</a><a class="btn btn-glass" href="#explore">${ic('map')}See on the map</a></div>
      </div>
      <figure class="sph-fig"><img src="${FR.spImg(s)}" alt="${esc(s.name)}"><figcaption>${s.ref ? 'Library reference photo' : 'Photo from a recorded sighting'}</figcaption></figure>
    </section>
    <section class="band tight"><div class="wrap detail">
      <div>
        <p class="lede" style="max-width:56ch">${esc(s.note)}</p>
        ${s.toxic ? `<div class="warn" style="margin:22px 0">${ic('alert', 1.8)}<div>Toxic. Never handle or eat. Shown here so people can recognise it.</div></div>` : ''}
        <h3 style="margin:32px 0 12px">Look for</h3>
        <ul class="looks">${s.look.map(l => `<li>${ic('check', 2)}<span>${esc(l)}</span></li>`).join('')}</ul>
        <dl class="facts" style="margin-top:28px">
          <div>${ic('tree')}<dt>Habitat</dt><dd>${esc(s.habitat)}</dd></div>
          <div>${ic(FR.SUB_IC[s.substrate] || 'log')}<dt>Grows on</dt><dd>${esc(s.substrate)}</dd></div>
          <div>${ic('gills')}<dt>Underside</dt><dd>${esc(s.under)}</dd></div>
          <div>${ic('dup')}<dt>Lookalikes</dt><dd>${s.lookalikes.map(esc).join(', ')}</dd></div>
        </dl>
        <h3 style="margin:32px 0 6px">When it appears</h3>
        <p class="small">Records by month. This firms up as verified records grow.</p>
        <div class="months" style="margin-top:12px">${months.map((n, i) => `<div><i style="height:${n / mx * 64}px;opacity:${n ? 1 : .25}"></i>${FR.MON[i][0]}</div>`).join('')}</div>
      </div>
      <aside><div class="side-card">
        <div class="row" style="justify-content:space-between;margin-bottom:10px"><b style="font-family:var(--serif);font-size:20px;font-weight:450">Distribution</b></div>
        <div class="fig" id="smap"></div>
        <div class="row small" style="margin-top:12px;gap:16px"><span>${ic('shield')} ${ver.length} verified</span><span style="color:#7a5210">${ic('spark')} ${sug.length} AI-suggested</span></div>
        <a class="btn btn-forest btn-block" style="margin-top:14px" href="#explore">${ic('map')}See all on the map</a>
      </div></aside>
    </div></section>
    ${recs.length ? `<section class="band tight" style="padding-top:0"><div class="wrap"><h2 style="font-size:clamp(26px,3vw,40px);margin-bottom:18px">Sightings</h2><div class="rows">${recs.map(FR.obsRow).join('')}</div></div></section>` : ''}
    ${FR.footer()}`;
    FR.heroEl = $('#hero');
    FR.svgMap($('#smap'), { obs: recs, theme: 'dark', onPin: id => location.hash = 'obs-' + id });
  };

  /* ---------------- STORIES ---------------- */
  V.stories = async (app) => {
    FR.title = 'Stories';
    await FR.loadStories(); if (location.hash.slice(1) !== 'stories') return;
    const S = FR.allStories(); const cats = ['All'].concat([...new Set(S.map(s => s.cat).filter(Boolean))]);
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:36px"><div class="wrap">
      <h1 class="masthead" style="margin:0 0 12px">Stories</h1>
      <p class="lede" style="margin-bottom:24px">Field notes, safety and how-tos from the Fungal Roots team.</p>
      <div class="pills" id="cats">${cats.map((c, i) => `<button class="pill${i ? '' : ' on'}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    </div></section>
    <section class="band tight"><div class="wrap"><div class="ed-grid" id="sgrid"></div></div></section>${FR.footer()}`;
    const draw = c => {
      const list = S.filter(s => c === 'All' || s.cat === c);
      const cls = ['s-1 big', 's-2', 's-3', 's-4', 's-5', 's-6'];
      $('#sgrid').innerHTML = list.map((s, i) => storyCard(s, list.length > 2 ? (i === 0 ? 's-1 big' : cls[Math.min(i, 5)]) : 's-2')).join('').replace('class="story s-2 "', 'class="story s-2 " style="grid-column:span 5"');
    };
    $$('#cats .pill').forEach(b => b.onclick = () => { $$('#cats .pill').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.c); });
    if (!S.length) { $('#sgrid').innerHTML = `<div class="empty" style="grid-column:1/-1;padding:48px">${ic('book')}<b>No stories yet</b>The team publishes field notes and how-tos here.</div>`; return; }
    draw('All');
  };
  V.story = async (app, id) => {
    app.innerHTML = `<section class="art-hero"><div class="in"><div class="shimmer" style="height:120px;max-width:640px"></div></div></section>`;
    let s; try { s = await FR.getContent(id); } catch (e) { s = null; }
    if (location.hash.slice(1) !== 'story-' + id) return;
    if (!s || s.kind !== 'story') { FR.views.notfound(app); return; }
    FR.title = s.title;
    const next = FR.allStories().filter(x => x.id !== id).slice(0, 3);
    app.innerHTML = `<section class="art-hero" id="hero"><img src="${esc(FR.coverOf(s))}" alt=""><div class="in">${s.cat ? `<span class="chip" style="background:var(--ochre);color:var(--ochre-ink)">${esc(s.cat)}</span>` : ''}<h1 style="margin-top:16px">${esc(s.title)}</h1>${s.dek ? `<p class="dek">${esc(s.dek)}</p>` : ''}</div></section>
    <article class="band tight grain"><div class="wrap"><div class="prose">
      <div class="byline">${s.status === 'draft' ? '<span class="chip st-draft">Draft, only staff can see this</span>' : ''}<span>${FR.minsOf(s)} min read</span>${s.published ? `<span>${new Date(s.published).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>` : ''}${FR.st.role === 'staff' ? `<a class="btn btn-line btn-sm" href="#cmse-${esc(s.id)}">${ic('edit')}Edit</a>` : ''}<button class="btn btn-line btn-sm" id="shs" style="margin-left:auto">${ic('share')}Share</button></div>
      ${FR.renderBlocks(FR.storyBlocks(s))}
      <div class="warn" style="margin-top:40px">${ic('alert', 1.8)}<div>Never eat a wild mushroom based on a photo, an app or an AI suggestion.</div></div>
    </div></div></article>
    ${next.length ? `<section class="band tight on-dark"><div class="wrap"><h2 style="margin-bottom:24px">Keep reading</h2><div class="ed-grid">${next.map(x => storyCard(x, 's-4')).join('')}</div></div></section>` : ''}${FR.footer()}`;
    FR.heroEl = $('#hero');
    $('#shs').onclick = () => navigator.share ? navigator.share({ title: s.title, url: location.href }).catch(() => { }) : FR.copy(location.href, 'Link copied');
  };

  /* ---------------- SITE PAGES: privacy, terms, account deletion ---------------- */
  V.page = async (app, id) => {
    app.innerHTML = `<section class="page-top grain paper" style="min-height:60svh"><div class="wrap"><div class="shimmer" style="height:220px;max-width:720px"></div></div></section>`;
    let s; try { s = await FR.getContent(id); } catch (e) { s = null; }
    if (location.hash.slice(1) !== 'page-' + id) return;
    if (!s || s.kind !== 'page' || id === 'about') { if (s && id === 'about') location.replace('#about'); else FR.views.notfound(app); return; }
    FR.title = s.title;
    app.innerHTML = `<section class="page-top grain paper legal"><div class="wrap"><div class="prose">
      <h1 class="masthead" style="margin:0 0 16px;font-size:clamp(40px,6vw,72px)">${esc(s.title)}</h1>${s.dek ? `<p class="lede nodc" style="margin-bottom:8px">${esc(s.dek)}</p>` : ''}
      ${FR.st.role === 'staff' ? `<p style="margin:16px 0 0"><a class="btn btn-line btn-sm" href="#cmse-${esc(id)}">${ic('edit')}Edit this page</a></p>` : ''}
      <div class="legal-body">${FR.renderBlocks(FR.storyBlocks(s))}</div>
      ${id === 'delete-account' ? `<p style="margin-top:32px"><a class="btn btn-forest" href="${FR.me ? '#profile' : '#signin'}">${ic('user', 2)}${FR.me ? 'Open my profile' : 'Sign in to delete'}</a></p>` : ''}
    </div></div></section>${FR.footer()}`;
  };

  /* ---------------- ABOUT ---------------- */
  FR.kingdomsHTML = (P, cls) => `<div class="kingdoms ${cls || ''}"><p class="kg-k">${esc(P.kingdoms)}</p><p class="kg-w" aria-label="${esc(P.words.join(', '))}">${P.words.map((w, i) => i === P.words.length - 1 ? `<span class="fg">${esc(w)}.<svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 26 C 40 10, 70 36, 104 22 S 168 8, 196 24 S 262 34, 296 16"/><path class="br" d="M104 22 C 112 32, 122 34, 132 38"/><path class="br" d="M196 24 C 204 12, 214 8, 226 6"/></svg></span>` : `<span>${esc(w)}.</span> `).join('')}</p></div>`;
  FR.aboutData = null;
  V.about = async (app) => {
    FR.title = 'About';
    if (!FR.aboutData) { try { FR.aboutData = await (await fetch('data/about.json')).json(); } catch (e) { } }
    if (location.hash.slice(1) !== 'about') return;
    const A = FR.aboutData; if (!A) { app.innerHTML = `<section class="page-top"><div class="wrap"><div class="empty">${ic('info')}<b>Could not load this page</b>Check your connection and try again.</div></div></section>`; return; }
    const join = FR.me ? `<a class="btn btn-ochre" href="#record">${ic('plus', 2)}Record a find</a>` : FR.site.signupMode === 'closed' ? '' : `<a class="btn btn-ochre" href="#signup">${ic('user', 2)}Join Fungal Roots</a>`;
    app.innerHTML = `<section class="art-hero ab-hero" id="hero"><img data-slot="about-hero" src="${esc(FR.slotImg('about-hero', 'img/hill-country.jpg'))}" alt="Forested hills of Sri Lanka’s central highlands"><div class="in"><h1>${esc(A.title).replace(' – ', '&nbsp;– ')}</h1><p class="dek ab-tag">${A.tagline.map(esc).join('<br>')}</p></div></section>

    <section class="band grain paper"><div class="wrap ab-split">
      <div><h2>${esc(A.about.heading)}</h2><p class="ab-lead">${esc(A.about.lead)}</p>${A.about.body.map(t => `<p>${esc(t)}</p>`).join('')}</div>
      <figure class="ab-fig"><img data-slot="about-photo" src="${esc(FR.slotImg('about-photo', 'img/hand-mushroom.jpg'))}" alt="A hand holding a wild mushroom, soil still on its cap" loading="lazy"><figcaption>Every record starts with someone who stopped to look</figcaption></figure>
    </div></section>

    <section class="band tight"><div class="wrap ab-story">
      <div class="ab-head"><h2>${esc(A.story.heading)}</h2><p class="ab-kick">${esc(A.story.kicker)}</p></div>
      <div class="ab-cols">${A.story.body.map(t => `<p>${esc(t)}</p>`).join('')}</div>
      <blockquote class="ab-quote">${esc(A.story.quote)}</blockquote>
    </div></section>

    <section class="band grain paper"><div class="wrap">
      <h2>${esc(A.mission.heading)}</h2>
      <p class="ab-statement">${esc(A.mission.statement)}</p>
      <ol class="ab-mission">${A.mission.items.map((t, i) => `<li><span class="num">${String(i + 1).padStart(2, '0')}</span><p>${esc(t)}</p></li>`).join('')}</ol>
    </div></section>

    <section class="ab-vision on-dark"><img data-slot="about-vision" src="${esc(FR.slotImg('about-vision', 'img/canopy.jpg'))}" alt="" loading="lazy"><div class="wrap"><h2>${esc(A.vision.heading)}</h2><p class="ab-statement">${esc(A.vision.statement)}</p><p class="ab-vbody">${esc(A.vision.body)}</p></div></section>

    <section class="band"><div class="wrap">
      <h2 style="margin-bottom:32px">${esc(A.values.heading)}</h2>
      <div class="ab-values">${A.values.items.map(v => `<div class="ab-v"><span class="num">${esc(v.n)}</span><h3>${esc(v.t)}</h3><p>${esc(v.d)}</p></div>`).join('')}</div>
    </div></section>

    <section class="band tight grain paper"><div class="wrap">
      <h2 style="margin-bottom:24px">How a record travels</h2>
      <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
        ${[['camera', 'Recorded', 'Photos, location and habitat from the field.'], ['spark', 'AI suggestion', 'A provisional match with reasons and uncertainty.'], ['shield', 'Expert review', 'Confirmed, corrected or sent back for more photos.'], ['chart', 'Shared knowledge', 'Verified records feed the library, map and reports.']].map((x, i) => `<div class="kpi"><span style="display:flex;gap:8px;align-items:center;color:var(--moss)">${ic(x[0])}Step ${i + 1}</span><b style="font-size:28px;margin:8px 0 6px">${x[1]}</b><span>${x[2]}</span></div>`).join('')}
      </div>
    </div></section>
    <section class="band on-dark"><div class="wrap" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:28px">
      ${[['eyeoff', 'Sensitive places stay hidden', 'Contributors can hide exact coordinates. The public sees an approximate pin; researchers keep the precise point.'], ['spark', 'AI is never the final word', 'AI suggestions are labelled and kept apart from expert-verified identifications, in every view and report.'], ['alert', 'No food advice', 'Nothing on this platform says a wild mushroom is safe to eat.']].map(x => `<div><span style="color:var(--ochre-2)">${ic(x[0])}</span><h3 style="margin:12px 0 8px">${x[1]}</h3><p class="small">${x[2]}</p></div>`).join('').replace(/<svg /g, '<svg style="width:28px;height:28px" ')}
    </div></section>

    <section class="band ab-purpose"><div class="wrap">
      <h2>${esc(A.purpose.heading)}</h2>
      <div class="ab-cols two">${A.purpose.body.map(t => `<p>${esc(t)}</p>`).join('')}</div>
      ${FR.kingdomsHTML(A.purpose)}
      <p class="ab-close">${esc(A.purpose.close)}</p>
      <div class="row" style="justify-content:center;gap:8px;margin-top:24px">${join}<a class="btn btn-line" href="#explore">${ic('map')}Explore the map</a></div>
    </div></section>
    ${FR.footer()}`;
    FR.heroEl = $('#hero');
    const fg = $('.ab-purpose .fg'); if (fg && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { fg.classList.add('on'); io.disconnect(); } }, { threshold: .6 }); io.observe(fg); FR.cleanup.push(() => io.disconnect()); } else if (fg) fg.classList.add('on');
  };

  /* ---------------- BRAND ---------------- */
  V.brand = (app) => {
    FR.title = 'Brand';
    const sw = [['Forest', '#0e2619', 'Primary dark, text on paper'], ['Moss', '#6f7f2e', 'Active states, accents'], ['Sage', '#a9b596', 'Quiet fills, review state'], ['Ivory', '#f6f1e6', 'Paper background'], ['Ochre', '#d0942f', 'Actions and AI only'], ['Rust', '#a24f2c', 'Warnings, sparingly']];
    app.innerHTML = `<section class="brand-hero" id="hero"><img class="bg" src="img/moss.jpg" alt=""><div class="in"><img class="lockup" src="img/logo-white.png" alt="Fungal Roots Sri Lanka logo"><span class="demo dk">Draft v1</span><h1 class="masthead" style="color:#fff;margin-top:18px;font-size:clamp(48px,8vw,128px)">Brand system</h1></div></section>
    <section class="band grain paper"><div class="wrap">
      <div class="between" style="margin-bottom:28px"><h2>The mark</h2><p class="small" style="max-width:52ch">A filled island. Three hollow mushrooms. Channels cut through like mycelium. Roots below. Nothing added.</p></div>
      <div class="lvars">
        <div class="lvar" style="background:var(--ivory);border:1px solid var(--line)"><img src="img/logo-green.png" alt="Logo on ivory"><span>On ivory</span></div>
        <div class="lvar" style="background:var(--forest);color:#fff"><img src="img/logo-white.png" alt="Logo on forest"><span>On forest</span></div>
        <div class="lvar" style="background:url(img/trunk-brackets.jpg) center/cover;color:#fff"><div style="position:absolute;inset:0;background:rgba(10,26,18,.55)"></div><img src="img/logo-white.png" alt="Logo on photography"><span style="z-index:1">On photography</span></div>
      </div>
      <h3 style="margin:48px 0 16px">Don’t</h3>
      <div class="donts">
        <div class="dont"><div class="box"><img src="img/mark-green.png" alt="" style="transform:scaleX(1.5)"></div><p>Stretch or squash</p></div>
        <div class="dont"><div class="box" style="background:repeating-radial-gradient(circle,#e4dcc8 0 6px,#f6f1e6 6px 12px)"><img src="img/mark-green.png" alt=""></div><p>Add concentric mushroom patterns</p></div>
        <div class="dont"><div class="box"><img src="img/mark-green.png" alt="" style="filter:hue-rotate(160deg) saturate(3)"></div><p>Recolour outside the palette</p></div>
        <div class="dont"><div class="box"><img src="img/mark-green.png" alt="" style="filter:drop-shadow(6px 6px 0 #d0942f)"></div><p>Add shadows, outlines or district lines</p></div>
      </div>
    </div></section>
    <section class="band"><div class="wrap">
      <h2 style="margin-bottom:24px">Colour</h2>
      <div class="swatches">${sw.map(s => `<div class="swatch"><i style="background:${s[1]}"></i><div><b>${s[0]}</b><span class="num">${s[1]}</span><br><span class="small">${s[2]}</span></div></div>`).join('')}</div>
      <p class="small" style="margin-top:14px">Ochre is a signal. It marks the one action on a screen, and anything the AI says. Never decoration.</p>
    </div></section>
    <section class="band tight"><div class="wrap">
      <h2 style="margin-bottom:24px">Type</h2>
      <div class="typespec">
        <div><div class="big">Aa<em style="font-weight:300;font-style:normal">g</em></div><h3 style="margin-top:18px">Nourd</h3><p class="small">Headlines, the wordmark and species names. Geometric caps with even weight, from the same foundry as the body face.</p><p class="serif taxon" style="font-size:34px;margin:0">Trametes sp.</p></div>
        <div style="background:var(--forest);color:var(--ivory)"><div class="big" style="font-family:var(--sans);font-weight:600">Aa</div><h3 style="margin-top:18px">Glacial Indifference</h3><p style="opacity:.75;font-size:14px">Interface, body, data. Short sentences. Labels in sentence case.</p><p style="margin:0;font-weight:600">Record a find · Awaiting review · ±18 m</p></div>
      </div>
    </div></section>
    <section class="band tight"><div class="wrap">
      <div class="between" style="margin-bottom:24px"><h2>Photography</h2><p class="small" style="max-width:48ch">Low, close and natural. Real light, real substrate. Let texture fill the frame.</p></div>
      <div class="mood">
        <div class="ph w2 h2"><img src="img/stack-dark.jpg" alt="" loading="lazy"></div><div class="ph"><img src="img/sp-cookeina.jpg" alt="" loading="lazy"></div><div class="ph"><img src="img/gills-v.jpg" alt="" loading="lazy"></div><div class="ph w2"><img src="img/slime.jpg" alt="" loading="lazy" style="object-position:50% 40%"></div>
        <div class="ph w2"><img src="img/oyster-macro.jpg" alt="" loading="lazy"></div><div class="ph w2"><img src="img/green-bracket.jpg" alt="" loading="lazy"></div>
        <div class="ph w2"><img src="img/aerial-forest.jpg" alt="" loading="lazy"></div><div class="ph w2"><img src="img/stream.jpg" alt="" loading="lazy"></div><div class="ph w2"><img src="img/small-caps-dark.jpg" alt="" loading="lazy"></div>
      </div>
    </div></section>
    <section class="band tight"><div class="wrap" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;align-items:stretch">
      <div class="ph" style="border-radius:var(--r);min-height:420px"><img src="img/patch.jpg" alt="Embroidered Fungal Roots patch on linen" loading="lazy"></div>
      <div class="card" style="padding:28px;display:grid;gap:16px;align-content:start"><h3>Interface language</h3>
        <div class="pills">${['verified', 'ai', 'review', 'evidence'].map(k => FR.chip(k)).join('')}</div>
        <div class="row"><span class="btn btn-ochre">${ic('plus', 2)}Record a find</span><span class="btn btn-forest">${ic('map')}Explore</span></div>
        <div class="seg"><button aria-pressed="true">${ic('map')}Map</button><button aria-pressed="false">${ic('list')}List</button></div>
        <p class="small">Glass pills float over photography and maps. Solid forest marks where you are.</p>
      </div>
    </div></section>
    ${FR.footer()}`;
    FR.heroEl = $('#hero');
  };
})(window.FR);

/* ---------- Compare districts + share cards ---------- */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  FR.cmp = FR.cmp || { a: 'Kandy', b: 'Galle' };
  FR.views.compare = (app) => {
    FR.title = 'Compare districts';
    const all = FR.allObs(); const dn = FR.districts.features.map(x => x.properties.name).sort();
    const opts = sel => dn.map(n => `<option${n === sel ? ' selected' : ''}>${esc(n)}</option>`).join('');
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:32px"><div class="wrap">
      <h1 class="masthead" style="margin:0 0 10px">Compare districts</h1>
      <p class="lede" style="margin-bottom:24px">Two districts side by side: what’s been found, when, and where the gaps are.</p>
      <div class="cmp-pick"><select id="ca" aria-label="First district">${opts(FR.cmp.a)}</select><button class="vsb" id="cswap" aria-label="Swap districts"><b>vs</b>${ic('refresh', 2)}</button><select id="cb" aria-label="Second district">${opts(FR.cmp.b)}</select></div>
    </div></section>
    <section class="band tight"><div class="wrap"><div class="cmp-grid" id="cg"></div><div id="cv"></div></div></section>${FR.footer()}`;
    const side = (d, key) => {
      const L = all.filter(o => o.district === d); const v = L.filter(o => o.status === 'verified');
      const sp = [...new Set(L.map(o => o.status === 'verified' ? o.sp : (o.ai || [])[0]).filter(Boolean))];
      const months = Array(12).fill(0); L.forEach(o => months[FR.parseD(o.date).getMonth()]++); const mx = Math.max(1, ...months);
      const hab = FR.count(L, 'habitat'); const hm = Math.max(1, ...Object.values(hab));
      return `<article class="cmp-card fade-in" style="--d:${key === 'a' ? 0 : 1}">
        <div class="fig cmp-map" id="cm-${key}"></div>
        <div class="cmp-in">
          <h2>${esc(d)}</h2><p class="small">${esc(FR.PROVINCE[d] || '')} Province</p>
          ${L.length ? `<div class="cmp-k"><div><b class="num">${L.length}</b><span>sightings</span></div><div><b class="num">${v.length}</b><span>verified</span></div><div><b class="num">${sp.length}</b><span>genera</span></div></div>
          <h4>Found here</h4><div class="pills">${sp.map(k => { const isV = v.some(o => o.sp === k); return `<a class="pill" href="#sp-${k}" style="text-decoration:none"><i class="dot ${isV ? 'v' : 'a'}"></i><i class="taxon" style="font-style:italic">${esc(FR.SPECIES[k].name)}</i></a>`; }).join('')}</div>
          <h4>When</h4><div class="months" style="height:64px">${months.map((n, i) => `<div><i style="height:${n / mx * 46}px;opacity:${n ? 1 : .25}"></i>${FR.MON[i][0]}</div>`).join('')}</div>
          <h4>Habitats</h4><div class="bars">${Object.entries(hab).map(([h, n]) => `<div class="bar" style="grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 28px"><span>${esc(h)}</span><span class="tr"><i class="v" style="width:${n / hm * 100}%"></i></span><b>${n}</b></div>`).join('')}</div>
          <h4>Latest find</h4>${FR.obsCard(L[0])}`
          : `<div class="empty" style="padding:28px 8px">${ic('map')}<b>No sightings yet</b>${esc(d)} has no recorded sightings yet.<div style="margin-top:14px"><a class="btn btn-ochre btn-sm" href="#record">${ic('plus', 2)}Record the first find</a></div></div>`}
        </div></article>`;
    };
    const draw = () => {
      const { a, b } = FR.cmp;
      $('#cg').innerHTML = side(a, 'a') + side(b, 'b');
      FR.svgMap($('#cm-a'), { obs: all.filter(o => o.district === a), theme: 'dark', hl: a, pad: 6 });
      FR.svgMap($('#cm-b'), { obs: all.filter(o => o.district === b), theme: 'dark', hl: b, pad: 6 });
      const sa = new Set(all.filter(o => o.district === a).map(o => o.status === 'verified' ? o.sp : (o.ai || [])[0]).filter(Boolean));
      const sb = new Set(all.filter(o => o.district === b).map(o => o.status === 'verified' ? o.sp : (o.ai || [])[0]).filter(Boolean));
      const col = (t, set) => `<div><h4>${t}</h4>${set.length ? set.map(k => `<a class="vrow" href="#sp-${k}"><i class="taxon">${esc(FR.SPECIES[k].name)}</i>${ic('cr')}</a>`).join('') : '<p class="small">None</p>'}</div>`;
      $('#cv').innerHTML = a === b ? '' : `<div class="venn"><h3>Overlap</h3><div class="venn-g">${col('Only in ' + esc(a), [...sa].filter(k => !sb.has(k)))}${col('In both', [...sa].filter(k => sb.has(k)))}${col('Only in ' + esc(b), [...sb].filter(k => !sa.has(k)))}</div></div>`;
    };
    $('#ca').onchange = e => { FR.cmp.a = e.target.value; draw(); };
    $('#cb').onchange = e => { FR.cmp.b = e.target.value; draw(); };
    $('#cswap').onclick = e => { const t = FR.cmp.a; FR.cmp.a = FR.cmp.b; FR.cmp.b = t; $('#ca').value = FR.cmp.a; $('#cb').value = FR.cmp.b; e.currentTarget.classList.remove('spin1'); void e.currentTarget.offsetWidth; e.currentTarget.classList.add('spin1'); draw(); };
    draw();
  };

  /* share card: a 1080×1350 branded image of a sighting, drawn on canvas */
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  FR.shareCard = async (o) => {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    try { await Promise.all([document.fonts.load('600 96px Nourd'), document.fonts.load('700 32px "Glacial Indifference"'), document.fonts.load('400 34px "Glacial Indifference"')]); } catch (e) { }
    const ph = await loadImg(FR.thumb(o)); const mk = await loadImg('img/mark-white.png');
    const s = Math.max(W / ph.width, H / ph.height); x.drawImage(ph, (W - ph.width * s) / 2, (H - ph.height * s) / 2, ph.width * s, ph.height * s);
    let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,22,14,.55)'); g.addColorStop(.22, 'rgba(8,22,14,0)'); g.addColorStop(.5, 'rgba(8,22,14,.05)'); g.addColorStop(1, 'rgba(8,22,14,.94)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const mh = 96, mw = mk.width * mh / mk.height; x.drawImage(mk, 64, 56, mw, mh);
    x.fillStyle = '#f6f1e6'; x.font = '700 30px Nourd, sans-serif'; x.fillText('FUNGAL ROOTS', 64 + mw + 22, 100); x.font = '500 20px "Glacial Indifference", sans-serif'; x.fillStyle = 'rgba(246,241,230,.8)'; x.fillText('S R I   L A N K A', 66 + mw + 22, 132);
    const st = FR.STATUS[o.status] || FR.STATUS.review; const label = o.status === 'verified' ? 'Expert verified' : o.status === 'ai' ? 'AI suggestion · not verified' : st.t;
    x.font = '600 30px "Glacial Indifference", sans-serif'; const tw = x.measureText(label).width; const py = H - 430;
    x.fillStyle = o.status === 'verified' ? '#dcebdc' : o.status === 'ai' ? '#fbeccd' : '#dfe3d1'; rr(x, 64, py, tw + 56, 58, 29); x.fill();
    x.fillStyle = o.status === 'verified' ? '#1f5435' : o.status === 'ai' ? '#7a5210' : '#3e4b3a'; x.fillText(label, 92, py + 39);
    x.fillStyle = '#ffffff'; let fs = 104; x.font = `600 ${fs}px Nourd, sans-serif`; const nm = FR.dispName(o); while (x.measureText(nm).width > W - 128 && fs > 60) { fs -= 4; x.font = `600 ${fs}px Nourd, sans-serif`; } x.fillText(nm, 60, H - 250);
    const sp = FR.SPECIES[o.status === 'verified' ? o.sp : (o.ai || [])[0]]; x.font = '400 36px "Glacial Indifference", sans-serif'; x.fillStyle = 'rgba(246,241,230,.85)'; if (sp) x.fillText(sp.common, 64, H - 190);
    x.font = '600 32px "Glacial Indifference", sans-serif'; x.fillStyle = '#e7ad4b'; x.fillText(o.place + ', ' + o.district + '  ·  ' + FR.fmtD(o.date), 64, H - 120);
    x.font = '400 24px "Glacial Indifference", sans-serif'; x.fillStyle = 'rgba(246,241,230,.6)'; x.fillText('Record ' + o.id + '  ·  Never eat wild mushrooms based on a photo', 64, H - 64);
    return c;
  };
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  FR.openShare = async (o) => {
    FR.dialog(`<div class="share-dlg"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">Share card</h3><button class="ibtn" data-close aria-label="Close">${ic('x')}</button></div><div class="share-prev" id="spv"><div class="shimmer" style="position:absolute;inset:0"></div></div><p class="small" style="margin:12px 0 14px">Sized for Instagram and WhatsApp status (1080 × 1350).</p><div class="row"><button class="btn btn-ochre" id="sdl" disabled>${ic('down', 2)}Download image</button><button class="btn btn-line" id="slk">${ic('copy')}Copy link</button></div></div>`);
    $('#slk').onclick = () => FR.copy(location.href.split('#')[0] + '#obs-' + o.id, 'Link copied');
    try {
      const c = await FR.shareCard(o); const url = c.toDataURL('image/png');
      $('#spv').innerHTML = `<img src="${url}" alt="Share card for ${esc(FR.dispName(o))}">`;
      const b = $('#sdl'); b.disabled = false;
      b.onclick = () => c.toBlob(bl => FR.download('fungal-roots-' + o.id.toLowerCase() + '.png', bl, 'image/png'), 'image/png');
    } catch (e) { $('#spv').innerHTML = `<div class="empty">${ic('alert')}<b>Couldn’t build the card</b>Try again in a moment.</div>`; }
  };
})(window.FR);
