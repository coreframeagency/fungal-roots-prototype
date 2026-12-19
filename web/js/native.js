/* Fungal Roots — app shell glue. Runs only inside the Android or iOS app (Capacitor); does nothing on the website. */
(function (FR) {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  document.documentElement.classList.add('native', 'native-' + C.getPlatform());
  const P = C.Plugins || {};

  // Android back button: close what is open first, then go back, then leave the app from the home screen.
  if (P.App) P.App.addListener('backButton', () => {
    const dlg = document.querySelector('#dlg.open');
    if (dlg) { FR.closeDlg(); return; }
    if (document.body.classList.contains('menu-open')) { FR.menu(false); return; }
    const lb = document.getElementById('lbx'); if (lb) { lb.remove(); document.body.classList.remove('lbx-open'); return; }
    const fs = document.getElementById('camfs'); if (fs) { const x = fs.querySelector('#cfBack'); if (x) { x.click(); return; } }
    const h = location.hash.replace(/^#/, '') || 'home';
    if (h === 'home' || (FR.st.role === 'staff' && h === 'review')) { P.App.exitApp(); return; }
    if (history.length > 1) history.back(); else location.hash = 'home';
  });

  // Back from the background: refresh records so the screen is current.
  if (P.App) P.App.addListener('resume', () => { if (FR.booted && FR.loadObs && !FR.offline()) FR.loadObs(); });

  if (P.StatusBar) { try { P.StatusBar.setStyle({ style: 'DARK' }); P.StatusBar.setBackgroundColor({ color: '#0e2619' }); } catch (e) { } }

  // The splash screen stays until the first screen is drawn, so nobody sees a blank page.
  const hide = () => { if (P.SplashScreen) P.SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => { }); };
  window.addEventListener('fr:booted', hide, { once: true });
  setTimeout(hide, 8000);

  // Links to other sites (mail, the client's website) open outside the app.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a) return;
    const href = a.getAttribute('href');
    if (/^(https?:)?\/\//i.test(href) && !href.startsWith(location.origin)) { e.preventDefault(); window.open(href, '_system'); }
  });
})(window.FR);
