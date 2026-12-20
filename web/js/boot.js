/* Fungal Roots — boot: load map data, session and records, then route */
(async function (FR) {
  const app = document.getElementById('app');
  try {
    const dist = await fetch('data/districts.json').then(r => { if (!r.ok) throw new Error('districts'); return r.json(); });
    FR.districts = dist;
    await Promise.all([FR.loadSession(), FR.loadConfig(), FR.loadTaxa(), FR.loadLang ? FR.loadLang() : null]);
    await Promise.all([FR.obsReady || FR.loadObs(), FR.loadStories(), FR.loadFeatured ? FR.loadFeatured() : null]);
    FR.booted = true;
    FR.route();
    window.dispatchEvent(new Event('fr:booted'));
    const ld = document.getElementById('loader');
    if (ld) { const wait = Math.max(0, 1500 - (Date.now() - (window.FR_LOADER_T || 0))); setTimeout(() => { ld.classList.add('out'); setTimeout(() => ld.remove(), 700); }, wait); }
    // offline cache on the real site only (the Claude preview does not allow service workers)
    try { if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.FR_NATIVE && !/claude|frame/.test(location.hostname)) navigator.serviceWorker.register('sw.js'); } catch (e) { }
    if (!FR.offline()) setTimeout(FR.syncOutbox, 1500);
  } catch (e) {
    console.error(e);
    const ldx = document.getElementById('loader'); if (ldx) ldx.remove();
    app.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;background:#0e2619;color:#f6f1e6;text-align:center;padding:24px;font-family:Glacial Indifference,system-ui"><div><img src="img/mark-white.png" alt="" style="height:90px;margin:0 auto 18px"><h2 style="font-family:Nourd,sans-serif;font-weight:600;margin:0 0 8px">Fungal Roots could not load</h2><p style="opacity:.75">Check your connection and reload the page.</p><button onclick="location.reload()" style="margin-top:12px;min-height:44px;padding:0 20px;border-radius:999px;border:0;background:#d0942f;font-weight:600">Reload</button></div></div>';
  }
})(window.FR);
