/* Fungal Roots — notifications about your records, and the public contact form. */
(function (FR) {
  const { ic, esc, $ } = FR, V = FR.views;
  const KIND = { verified: ['shield', 'ok'], evidence: ['camera', 'ask'], needs_info: ['chat', 'ask'], question: ['chat', 'ask'], reply: ['mail', 'info'], rejected: ['x', 'no'], duplicate: ['copy', 'info'], assigned: ['list', 'info'], message: ['chat', 'info'] };
  const ago = d => {
    const s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return 'Just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };
  FR.notes = { unread: 0, items: [] };
  let busy = false;
  // Keeps the bell's count current: on sign-in, on each page change, when the app comes back, and every two minutes.
  FR.refreshNotes = async () => {
    const bell = $('#bell'); if (!bell) return;
    if (!FR.me) { bell.hidden = true; FR.notes = { unread: 0, items: [] }; return; }
    bell.hidden = false;
    if (busy) return; busy = true;
    try { FR.notes = await FR.api('/me/notifications'); } catch (e) { } finally { busy = false; }
    const n = FR.notes.unread, b = $('#bellN');
    b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
    bell.setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications');
  };
  addEventListener('hashchange', () => FR.refreshNotes());
  addEventListener('fr:booted', () => FR.refreshNotes());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) FR.refreshNotes(); });
  setInterval(() => { if (!document.hidden) FR.refreshNotes(); }, 120e3);

  V.inbox = async (app) => {
    FR.title = 'Notifications';
    if (!FR.me) { location.hash = 'signin'; return; }
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:24px"><div class="wrap narrow"><h1>Notifications</h1><p class="lede">News about your finds: verifications, questions from reviewers and answers.</p></div></section>
      <section class="band tight"><div class="wrap narrow"><div id="nList"><div class="shimmer" style="height:240px"></div></div></div></section>${FR.footer()}`;
    await FR.refreshNotes();
    const items = FR.notes.items || [];
    $('#nList').innerHTML = items.length ? `<ol class="nlist">${items.map(n => { const k = KIND[n.kind] || ['info', 'info'];
      return `<li class="${n.read ? '' : 'new'}"><a href="#${n.link ? esc(n.link) : 'obs-' + esc(n.code || '')}"><span class="nic ${k[1]}">${ic(k[0], 2)}</span><span class="nt"><b>${esc(n.title)}</b>${n.body ? `<span>${esc(n.body)}</span>` : ''}<small>${ago(n.at)}</small></span>${n.read ? '' : '<i class="ndot" aria-label="New"></i>'}</a></li>`; }).join('')}</ol>`
      : `<div class="empty">${ic('bell')}<b>Nothing yet</b>When a reviewer verifies one of your finds or asks a question, it shows up here.</div>`;
    if (FR.notes.unread) { try { await FR.api('/me/notifications/read', { method: 'POST', body: {} }); } catch (e) { } FR.notes.unread = 0; $('#bellN').hidden = true; }
  };

  V.contact = (app) => {
    FR.title = 'Contact us';
    const topics = [['general', 'General question'], ['records', 'A record or identification'], ['account', 'My account'], ['partnership', 'Research or partnership'], ['press', 'Press and media']];
    app.innerHTML = `<section class="page-top grain paper"><div class="wrap narrow">
      <h1>Contact us</h1><p class="lede">Questions about recording, your account, research or partnerships. We usually reply within a few working days.</p>
      <div class="callout warn" style="margin:24px 0">${ic('alert')}<span>If someone may have eaten a wild mushroom, don’t write to us: call <b>1990</b> for an ambulance or go to the nearest hospital. <a href="#page-mushroom-safety">Mushroom safety</a></span></div>
      ${FR.me ? `<div class="panel" style="margin:0 0 24px"><h3 style="margin-top:0">You are signed in</h3><p class="small" style="margin:0 0 12px">Message the team directly and follow the conversation in Messages.</p><a class="btn btn-ochre" href="#messages-new">${ic('chat', 2)}Message the team</a></div>` : ''}
      <form id="cf" class="cform" novalidate>
        <div class="field"><label for="cn">Your name</label><input class="input" id="cn" autocomplete="name" maxlength="120" value="${esc(FR.me ? FR.me.name : '')}"></div>
        <div class="field"><label for="ce">Email address</label><input class="input" id="ce" type="email" inputmode="email" autocomplete="email" maxlength="254" value="${esc(FR.me ? FR.me.email : '')}"></div>
        <div class="field"><label for="ct">What is it about?</label><select class="input" id="ct">${topics.map(t => `<option value="${t[0]}">${t[1]}</option>`).join('')}</select></div>
        <div class="field"><label for="cm">Message</label><textarea class="input" id="cm" rows="6" maxlength="3000"></textarea></div>
        <div class="hp" aria-hidden="true"><label for="cw">Website</label><input id="cw" tabindex="-1" autocomplete="off"></div>
        <p class="small" id="cErr" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
        <button class="btn btn-forest" id="cBtn" type="submit">${ic('mail', 2)}Send message</button>
        <p class="small" style="color:var(--muted);margin-top:16px">We use your details only to reply. See the <a href="#page-privacy">privacy policy</a>.</p>
      </form></div></section>${FR.footer()}`;
    $('#cf').onsubmit = async e => {
      e.preventDefault(); const err = $('#cErr'), btn = $('#cBtn'); err.textContent = ''; btn.disabled = true;
      try {
        await FR.api('/contact', { method: 'POST', body: { name: $('#cn').value, email: $('#ce').value, topic: $('#ct').value, message: $('#cm').value, website: $('#cw').value } });
        $('#cf').outerHTML = `<div class="empty ok">${ic('check')}<b>Message sent</b>Thank you. We’ll reply to ${esc($('#ce').value)}.</div>`;
      } catch (x) { err.textContent = x.message; btn.disabled = false; }
    };
  };
})(window.FR);
