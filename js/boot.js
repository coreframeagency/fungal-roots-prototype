/* Fungal Roots — boot: load sample data, then route */
(async function (FR) {
  const app = document.getElementById('app');
  try {
    const [obs, dist] = await Promise.all([fetch('data/obs.json').then(r => { if (!r.ok) throw new Error('obs'); return r.json(); }), fetch('data/districts.json').then(r => { if (!r.ok) throw new Error('districts'); return r.json(); })]);
    FR.districts = dist;
    // give the sample contributor a short history across statuses
    FR.BASE = obs;
    FR.route();
  } catch (e) {
    console.error(e);
    app.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;background:#0e2619;color:#f6f1e6;text-align:center;padding:24px;font-family:Inter,system-ui"><div><img src="img/mark-white.png" alt="" style="height:90px;margin:0 auto 18px"><h2 style="font-family:Fraunces,Georgia,serif;font-weight:400;margin:0 0 8px">The sample data could not load</h2><p style="opacity:.75">Check your connection and reload the page.</p><button onclick="location.reload()" style="margin-top:12px;min-height:44px;padding:0 20px;border-radius:999px;border:0;background:#d0942f;font-weight:600">Reload</button></div></div>';
  }
})(window.FR);
