/* Fungal Roots — API client and session.
   Web: same-origin cookie. App shell (Capacitor): bearer token, because cookies across origins are unreliable there. */
(function (FR) {
  const TOKEN_KEY = 'fr-token';
  FR.API_BASE = window.FR_API_BASE || '';
  const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } };
  const setToken = t => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch (e) { } };

  FR.api = async (path, { method = 'GET', body } = {}) => {
    const headers = { 'content-type': 'application/json' };
    const t = native ? getToken() : null;
    if (t) headers.authorization = 'Bearer ' + t;
    let r;
    try {
      r = await fetch(FR.API_BASE + '/api' + path, { method, headers, credentials: 'include', body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      const err = new Error('No connection. Check your signal and try again.'); err.offline = true; throw err;
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(data.error || 'Request failed.'); err.status = r.status; err.code = data.code;
      if (r.status === 401 && FR.me) { FR.applyUser(null); }
      if (data.code === 'must_change_password' && location.hash !== '#password') location.hash = 'password';
      if (data.code === 'twofa_required' && location.hash !== '#profile') { FR.toast(data.error, 'lock'); location.hash = 'profile'; }
      throw err;
    }
    return data;
  };

  // Server roles map onto the views: reviewers and admins use the staff screens.
  FR.applyUser = u => {
    FR.me = u || null;
    FR.isAdmin = !!(u && u.role === 'admin');
    FR.st.role = !u ? 'visitor' : u.role === 'contributor' ? 'contributor' : 'staff';
    FR.st.user = u ? u.name : null;
    FR.save();
  };

  /* Public map settings (tile sources). Missing or failing config just means the plain district map. */
  FR.mapCfg = { pmtiles: null, satellite: null, terrain: null };
  FR.site = { signup: false, signupMode: 'closed', banner: '' };
  FR.loadConfig = async () => { try { const c = await FR.api('/config'); if (c && c.map) FR.mapCfg = c.map; if (c && c.site) FR.site = c.site; } catch (e) { }
    if (FR.mapCfg && FR.mapCfg.satellite && FR.mapCfg.satellite.google) { try { FR.gsession = await FR.api('/map-session'); } catch (e) { FR.gsession = null; } } };
  document.addEventListener('click', e => { const x = e.target.closest('[data-banner-x]'); if (!x) return; try { sessionStorage.setItem('fr-banner', FR.site.banner); } catch (err) { } x.parentNode.remove(); });
  FR.bannerHTML = () => {
    let gone = false; try { gone = sessionStorage.getItem('fr-banner') === FR.site.banner; } catch (e) { }
    return FR.site.banner && !gone ? `<div class="site-banner" id="siteBanner" role="status"><span>${FR.esc(FR.site.banner)}</span><button type="button" aria-label="Dismiss" data-banner-x>${FR.ic('x', 2.4)}</button></div>` : '';
  };

  FR.loadSession = async () => {
    try { const { user } = await FR.api('/me'); FR.applyUser(user); }
    catch (e) { FR.applyUser(null); }
  };

  // With two-step sign-in on, the password returns a ticket and the code finishes the sign-in.
  FR.signIn = async (email, password) => {
    const r = await FR.api('/auth/login', { method: 'POST', body: { email, password } });
    if (r.twofa) return { twofa: true, ticket: r.ticket };
    if (native) setToken(r.token);
    FR.applyUser(r.user);
    return r.user;
  };
  FR.signIn2fa = async (ticket, code) => {
    const r = await FR.api('/auth/2fa', { method: 'POST', body: { ticket, code } });
    if (native) setToken(r.token);
    FR.applyUser(r.user);
    if (r.recoveryLeft !== undefined) FR.toast(`Recovery code used. ${r.recoveryLeft} left. Set up two-step sign-in again from your profile if your phone is lost.`, 'lock');
    return r.user;
  };
  // Open sign-up returns a session at once; approval mode returns a message instead.
  FR.signUp = async (name, email, password, website) => {
    const r = await FR.api('/auth/signup', { method: 'POST', body: { name, email, password, website } });
    if (r.user) { if (native) setToken(r.token); FR.applyUser(r.user); }
    return r;
  };
  FR.can = p => !!(FR.me && (FR.me.role === 'admin' || (FR.me.perms || {})[p]));

  FR.signOut = async () => {
    try { await FR.api('/auth/logout', { method: 'POST' }); } catch (e) { }
    setToken(null);
    FR.applyUser(null);
    FR.toast('Signed out', 'logout');
    location.hash = 'home';
    FR.route();
  };

  FR.myName = () => (FR.me ? FR.me.name : 'Guest');
  FR.initials = name => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('');
})(window.FR);
