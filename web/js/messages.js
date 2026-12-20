/* Fungal Roots — talking with the team. People see "Messages"; staff answer from "Team inbox". */
(function (FR) {
  const { ic, esc, $ } = FR, V = FR.views;
  const TOPICS = [['general', 'General question'], ['identification', 'Help with an identification'], ['records', 'One of my records'], ['account', 'My account'], ['partnership', 'Research or partnership']];
  const when = d => { const t = new Date(d), s = (Date.now() - t) / 1000; if (s < 60) return 'Just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  const row = (c, team) => `<li class="${c.unread ? 'new' : ''}"><a href="#conv-${c.id}"><span class="nic ${c.status === 'closed' ? '' : 'info'}">${ic(c.status === 'closed' ? 'check' : 'chat', 2)}</span>
    <span class="nt"><b>${esc(c.subject)}</b>${team ? `<span>${esc(c.person)} · ${esc(c.email)}</span>` : ''}${c.last ? `<span>${c.last.fromTeam && !team ? 'Team: ' : ''}${esc(c.last.text)}</span>` : ''}<small>${when(c.updated)}${c.status === 'closed' ? ' · Closed' : ''}</small></span>${c.unread ? '<i class="ndot" aria-label="New"></i>' : ''}</a></li>`;

  /* People: their conversations, and starting a new one. #messages, or #messages-new-FR-0012 to ask about a record. */
  V.messages = async (app, param) => {
    FR.title = 'Messages';
    if (!FR.me) { location.hash = 'signin'; return; }
    const about = param && param.startsWith('new') ? param.slice(4) : '';
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:24px"><div class="wrap narrow"><h1>Messages</h1><p class="lede">Ask the Fungal Roots team anything: an identification, a record, a foray, your account. We reply here.</p></div></section>
      <section class="band tight"><div class="wrap narrow">
        <form id="nm" class="panel nm" novalidate${about || param === 'new' ? '' : ' hidden'}>
          <h3>New message</h3>
          <div class="field"><label for="nmT">Topic</label><select class="input" id="nmT">${TOPICS.map(t => `<option value="${t[0]}"${about && t[0] === 'records' ? ' selected' : ''}>${t[1]}</option>`).join('')}</select></div>
          <div class="field"><label for="nmS">Subject</label><input class="input" id="nmS" maxlength="140" value="${about ? esc('About my record ' + about) : ''}"></div>
          <div class="field"><label for="nmB">Message</label><textarea class="input" id="nmB" rows="5" maxlength="4000"></textarea></div>
          <p class="small" id="nmE" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
          <div class="row" style="gap:8px"><button class="btn btn-forest" type="submit" id="nmGo">${ic('mail', 2)}Send</button><button class="btn btn-ghost" type="button" id="nmX">Cancel</button></div>
        </form>
        <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:16px"><h2 style="margin:0;font-size:24px">Your conversations</h2><button class="btn btn-ochre" type="button" id="nmOpen">${ic('plus', 2)}New message</button></div>
        <div id="cvList"><div class="shimmer" style="height:160px"></div></div>
      </div></section>${FR.footer()}`;
    const form = $('#nm');
    $('#nmOpen').onclick = () => { form.hidden = false; $('#nmS').focus(); };
    $('#nmX').onclick = () => { form.hidden = true; };
    form.onsubmit = async e => {
      e.preventDefault(); const err = $('#nmE'), b = $('#nmGo'); err.textContent = ''; b.disabled = true;
      try { const r = await FR.api('/me/conversations', { method: 'POST', body: { topic: $('#nmT').value, subject: $('#nmS').value, body: $('#nmB').value, obsCode: about || undefined } });
        FR.toast('Message sent', 'check'); location.hash = 'conv-' + r.conversation.id;
      } catch (x) { err.textContent = x.message; b.disabled = false; }
    };
    if (about) $('#nmB').focus();
    try {
      const list = (await FR.api('/me/conversations')).conversations;
      $('#cvList').innerHTML = list.length ? `<ol class="nlist">${list.map(c => row(c, false)).join('')}</ol>` : `<div class="empty">${ic('chat')}<b>No messages yet</b>Start one when you have a question for the team.</div>`;
    } catch (x) { $('#cvList').innerHTML = `<div class="empty">${ic('alert')}<b>Could not load your messages</b>${esc(x.message)}</div>`; }
  };

  /* Staff: every open conversation, newest unread first. */
  V.team = async (app, param) => {
    FR.title = 'Team inbox';
    if (!FR.me || FR.st.role !== 'staff') { location.hash = 'home'; return; }
    const closed = param === 'closed';
    app.innerHTML = `<section class="page-top" style="padding-bottom:16px"><div class="wrap narrow"><h1>Team inbox</h1><p class="lede">Messages from recorders and visitors who signed in. Reply, then close the conversation when it is settled.</p>
      <div class="fc-filter" role="tablist"><a role="tab" class="tabl" aria-selected="${!closed}" href="#team">Open</a><a role="tab" class="tabl" aria-selected="${closed}" href="#team-closed">Closed</a></div></div></section>
      <section class="band tight" style="padding-top:8px"><div class="wrap narrow"><div id="tmList"><div class="shimmer" style="height:200px"></div></div></div></section>`;
    try {
      const r = await FR.api('/team/conversations' + (closed ? '?status=closed' : ''));
      $('#tmList').innerHTML = r.conversations.length ? `<ol class="nlist">${r.conversations.map(c => row(c, true)).join('')}</ol>` : `<div class="empty">${ic('check')}<b>${closed ? 'No closed conversations' : 'Nothing waiting'}</b>${closed ? '' : 'New messages show here and on the bell.'}</div>`;
    } catch (x) { $('#tmList').innerHTML = `<div class="empty">${ic('alert')}<b>Could not load the inbox</b>${esc(x.message)}</div>`; }
  };

  /* One conversation, for either side. */
  let poll = null;
  V.conv = async (app, id) => {
    FR.title = 'Conversation';
    if (!FR.me) { location.hash = 'signin'; return; }
    clearInterval(poll);
    const draw = async (keep) => {
      let r; try { r = await FR.api('/conversations/' + encodeURIComponent(id)); } catch (x) { app.innerHTML = `<div class="wrap page-top"><div class="empty">${ic('chat')}<b>Conversation not found</b><a href="#messages">Back to messages</a></div></div>`; return false; }
      if (location.hash !== '#conv-' + id) return false;
      const c = r.conversation, team = !!c.person, typed = keep ? ($('#cvT') || {}).value || '' : '';
      FR.title = c.subject;
      app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:16px"><div class="wrap narrow">
          <a class="back" href="#${team ? 'team' : 'messages'}">${ic('al', 2)}${team ? 'Team inbox' : 'Messages'}</a>
          <h1 class="cv-h">${esc(c.subject)}</h1>
          <p class="small" style="margin:0">${team ? `${esc(c.person)} · <a href="mailto:${esc(c.email)}">${esc(c.email)}</a> · ` : ''}${c.status === 'closed' ? 'Closed' : 'Open'}${c.obsCode ? ` · <a href="#obs-${esc(c.obsCode)}">Record ${esc(c.obsCode)}</a>` : ''}</p>
        </div></section>
        <section class="band tight"><div class="wrap narrow">
          <ol class="cv">${r.messages.map(m => `<li class="${(m.fromTeam === team) ? 'me' : 'them'}"><div class="bub">${esc(m.text).replace(/\n/g, '<br>')}</div><small>${esc(m.by)} · ${when(m.at)}</small></li>`).join('')}</ol>
          <form id="cvF" class="cv-f" novalidate><label class="sr" for="cvT">Your reply</label><textarea class="input" id="cvT" rows="3" maxlength="4000" placeholder="${team ? 'Reply to ' + esc(c.person.split(' ')[0]) : 'Write a reply'}">${esc(typed)}</textarea>
            <div class="row" style="gap:8px;justify-content:space-between"><button class="btn btn-forest" type="submit" id="cvGo">${ic('mail', 2)}Send</button>
            ${team ? `<button class="btn btn-ghost" type="button" id="cvC">${c.status === 'closed' ? 'Reopen' : ic('check', 2) + 'Close conversation'}</button>` : c.status === 'closed' ? '<span class="small">Replying reopens this conversation.</span>' : ''}</div></form>
        </div></section>`;
      const list = app.querySelector('.cv'); list.lastElementChild && list.lastElementChild.scrollIntoView({ block: 'nearest' });
      $('#cvF').onsubmit = async e => {
        e.preventDefault(); const t = $('#cvT').value.trim(); if (!t) return; $('#cvGo').disabled = true;
        try { await FR.api(`/conversations/${id}/messages`, { method: 'POST', body: { text: t } }); $('#cvT').value = ''; await draw(false); } catch (x) { FR.toast(x.message, 'alert'); $('#cvGo').disabled = false; }
      };
      const cl = $('#cvC'); if (cl) cl.onclick = async () => { try { await FR.api(`/team/conversations/${id}/${c.status === 'closed' ? 'reopen' : 'close'}`, { method: 'POST' }); FR.toast(c.status === 'closed' ? 'Reopened' : 'Conversation closed', 'check'); location.hash = 'team'; } catch (x) { FR.toast(x.message, 'alert'); } };
      return true;
    };
    if (!(await draw(false))) return;
    // new replies appear while the page is open
    poll = setInterval(() => { if (location.hash !== '#conv-' + id) { clearInterval(poll); return; } if (!document.hidden && document.activeElement !== $('#cvT')) draw(true); }, 20000);
  };
})(window.FR);
