/* Fungal Roots — admin: users and logins */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  const V = FR.views;
  const ROLE = { contributor: 'Contributor', reviewer: 'Reviewer', admin: 'Admin' };
  const ROLE_HELP = { contributor: 'Records finds and follows their own records.', reviewer: 'Reviews and verifies records, sees exact locations, runs reports.', admin: 'Everything a reviewer can do, plus creating and managing logins.' };
  const when = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never';
  const signInUrl = () => location.origin + location.pathname + '#signin';

  function showPassword(user, pw, isReset) {
    const msg = `Fungal Roots Sri Lanka\nSign in at ${signInUrl()}\nEmail: ${user.email}\nTemporary password: ${pw}\nYou will be asked to choose your own password.`;
    FR.dialog(`<h3>${isReset ? 'Password reset' : 'Login created'}</h3>
      <p class="small">${isReset ? 'Their old password no longer works and they were signed out everywhere.' : `${esc(user.name)} can sign in now as ${ROLE[user.role].toLowerCase()}.`} This password is shown once. Send it to them directly.</p>
      <div class="tmp-pw" aria-label="Temporary password"><span class="small">Temporary password</span><code>${esc(pw)}</code></div>
      <dl class="tmp-meta"><dt>Email</dt><dd>${esc(user.email)}</dd><dt>Sign-in page</dt><dd>${esc(signInUrl())}</dd></dl>
      <div class="row" style="gap:8px;margin-top:24px"><button class="btn btn-line btn-sm" id="cpPw">${ic('copy')}Copy password</button><button class="btn btn-line btn-sm" id="cpMsg">${ic('copy')}Copy sign-in message</button><button class="btn btn-forest btn-sm" style="margin-left:auto" data-close>Done</button></div>`,
      box => {
        box.querySelector('#cpPw').onclick = () => FR.copy(pw, 'Password copied');
        box.querySelector('#cpMsg').onclick = () => FR.copy(msg, 'Message copied');
      });
  }

  function newLogin(done) {
    FR.dialog(`<h3>New login</h3>
      <p class="small">They get a temporary password and must choose their own the first time they sign in.</p>
      <form id="nu" novalidate style="margin-top:16px">
        <div class="field"><label for="nuN">Full name</label><input class="input" id="nuN" autocomplete="off" maxlength="120" required></div>
        <div class="field"><label for="nuE">Email</label><input class="input" id="nuE" type="email" autocomplete="off" inputmode="email" required></div>
        <div class="field"><label for="nuR">Role</label><select id="nuR">${Object.keys(ROLE).map(k => `<option value="${k}">${ROLE[k]}</option>`).join('')}</select><p class="small" id="nuH" style="color:var(--muted);margin:0">${ROLE_HELP.contributor}</p></div>
        <p class="small" id="nuErr" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
        <div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="nuB">${ic('plus', 2)}Create login</button></div>
      </form>`,
      box => {
        box.querySelector('#nuN').focus();
        box.querySelector('#nuR').onchange = e => { box.querySelector('#nuH').textContent = ROLE_HELP[e.target.value]; };
        box.querySelector('#nu').onsubmit = async e => {
          e.preventDefault();
          const name = box.querySelector('#nuN').value.trim(), email = box.querySelector('#nuE').value.trim(), role = box.querySelector('#nuR').value;
          const err = box.querySelector('#nuErr'), btn = box.querySelector('#nuB');
          if (name.length < 2) { err.textContent = 'Enter their full name.'; return box.querySelector('#nuN').focus(); }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Enter a valid email address.'; return box.querySelector('#nuE').focus(); }
          btn.disabled = true; err.textContent = '';
          try {
            const r = await FR.api('/admin/users', { method: 'POST', body: { name, email, role } });
            done(); showPassword(r.user, r.temporaryPassword, false);
          } catch (x) { err.textContent = x.message; btn.disabled = false; }
        };
      });
  }

  V.users = async (app) => {
    if (!FR.need('admin', app)) return;
    FR.title = 'Users and logins';
    let users = [], filter = 'all', query = '';
    app.innerHTML = `<section class="page-top grain paper" style="min-height:100vh;padding-bottom:64px"><div class="wrap">
      <div class="staff-top"><div><h1 style="font-size:clamp(36px,4.4vw,60px)">Users and logins</h1><p class="small" style="margin-top:8px;color:var(--muted)">Create logins, set roles, reset passwords and turn off access.</p></div><div class="row"><button class="btn btn-forest" id="addU">${ic('plus', 2)}New login</button></div></div>
      <div class="atabs" id="at" role="tablist" aria-label="Admin sections">${[['logins', 'Logins'], ['requests', 'Requests'], ['activity', 'Activity'], ['invites', 'Invites'], ['species', 'Species'], ['deleted', 'Removed finds'], ['roles', 'Roles'], ['emails', 'Email reports'], ['settings', 'Settings'], ['health', 'System']].map(t => `<button role="tab" class="atab${t[0] === 'logins' ? ' on' : ''}" data-t="${t[0]}" aria-selected="${t[0] === 'logins'}">${t[1]}${t[0] === 'requests' ? '<span class="abadge" id="reqN" hidden></span>' : ''}</button>`).join('')}</div>
      <div id="tabLogins"><div class="kpis" id="uk" style="margin-bottom:24px"></div>
      <div class="fbar"><div class="pills" id="uf">${[['all', 'All'], ['contributor', 'Contributors'], ['reviewer', 'Reviewers'], ['admin', 'Admins'], ['off', 'Turned off']].map(t => `<button class="pill${t[0] === filter ? ' on' : ''}" data-f="${t[0]}">${t[1]}</button>`).join('')}</div><div class="search" style="flex:1;min-width:200px">${ic('search')}<input id="uq" type="search" placeholder="Search name or email" aria-label="Search users"></div></div>
      <div class="qtable utab"><table><thead><tr><th>Person</th><th>Role</th><th class="hm">Status</th><th class="hm">Last sign-in</th><th class="hm">Created</th><th><span class="sr">Actions</span></th></tr></thead><tbody id="ub"><tr><td colspan="6"><div class="empty" style="padding:32px">Loading users</div></td></tr></tbody></table></div></div>
      <div id="tabOther" hidden></div>
    </div></section>`;

    let help = [], msgs = [], roles = [], staff = [], joins = [];
    const roleName = k => (roles.find(r => r.key === k) || {}).name || 'Reviewer';
    const load = async () => {
      try { roles = (await FR.api('/admin/roles')).roles; staff = (await FR.api('/admin/staff')).staff; } catch (e) { }
      try { users = (await FR.api('/admin/users')).users; try { help = (await FR.api('/admin/help')).requests; } catch (e) { help = []; } try { msgs = (await FR.api('/admin/contact')).messages; } catch (e) { msgs = []; } try { joins = (await FR.api('/admin/join-requests')).requests; } catch (e) { joins = []; } const pn = users.filter(u => u.approval === 'pending').length + help.length + msgs.length + joins.length; $('#reqN').hidden = !pn; $('#reqN').textContent = pn; draw(); }
      catch (x) { $('#ub').innerHTML = `<tr><td colspan="6"><div class="empty" style="padding:32px">${ic('alert')}<b>Users could not load</b>${esc(x.message)}<div style="margin-top:16px"><button class="btn btn-line btn-sm" id="retryU">Try again</button></div></div></td></tr>`; const r = $('#retryU'); if (r) r.onclick = () => load(); }
    };
    const draw = () => {
      const count = k => users.filter(u => u.active && u.role === k).length; const approved = users.filter(u => u.approval === 'approved');
      $('#uk').innerHTML = `<div class="kpi"><span>Active logins</span><b class="num">${users.filter(u => u.active).length}</b></div><div class="kpi"><span>Contributors</span><b class="num">${count('contributor')}</b></div><div class="kpi"><span>Reviewers</span><b class="num">${count('reviewer')}</b></div><div class="kpi"><span>Admins</span><b class="num">${count('admin')}</b></div><div class="kpi"><span>Waiting for first sign-in</span><b class="num">${users.filter(u => u.active && u.must_change_password).length}</b></div>`;
      const L = users.filter(u => u.approval === 'approved' && (filter === 'all' || (filter === 'off' ? !u.active : u.active && u.role === filter)) && (!query || (u.name + ' ' + u.email).toLowerCase().includes(query)));
      $('#ub').innerHTML = L.length ? L.map(u => {
        const self = FR.me && u.id === FR.me.id;
        const status = !u.active ? '<span class="chip" style="background:rgba(19,32,25,.08)">Turned off</span>' : u.must_change_password ? '<span class="chip" style="background:rgba(208,148,47,.16);color:#7a5210">Temporary password</span>' : '<span class="chip" style="background:var(--sage-3);color:var(--moss)">Active</span>';
        return `<tr data-id="${u.id}"${u.active ? '' : ' class="off"'}>
          <td><div class="person"><i>${u.avatar ? `<img src="${esc(FR.avatarSrc(u))}" alt="">` : esc(FR.initials(u.name))}</i><span><b>${esc(u.name)}${self ? ' <span class="small" style="color:var(--muted)">(you)</span>' : ''}</b><small>${esc(u.email)}</small><span class="ubadges">${u.role === 'reviewer' && u.staff_role ? `<span class="chip ub">${esc(roleName(u.staff_role))}</span>` : ''}${u.trusted ? `<span class="chip ub ok">${ic('shield', 2)}Trusted</span>` : ''}${u.totp_enabled ? `<span class="chip ub">${ic('lock', 2)}2-step</span>` : ''}${(() => { const st = staff.find(x => x.id === u.id); return st && st.districts.length ? `<span class="chip ub">${ic('pin', 2)}${st.districts.length === 1 ? esc(st.districts[0]) : st.districts.length + ' districts'}</span>` : ''; })()}</span></span></div></td>
          <td><select class="rsel" data-act="role" aria-label="Role for ${esc(u.name)}"${self ? ' disabled title="You cannot change your own role"' : ''}>${Object.keys(ROLE).map(k => `<option value="${k}"${k === u.role ? ' selected' : ''}>${ROLE[k]}</option>`).join('')}</select></td>
          <td class="hm">${status}</td><td class="hm">${when(u.last_login_at)}</td><td class="hm">${when(u.created_at)}</td>
          <td><div class="acts"><button class="btn btn-line btn-sm" data-act="staff" title="Role, districts, trusted, two-step">${ic('users')}More</button><button class="btn btn-line btn-sm" data-act="reset">${ic('lock')}Reset password</button><button class="btn btn-line btn-sm" data-act="signout" title="Sign this person out on every device">${ic('logout')}Sign out</button>${self ? '' : `<button class="btn btn-line btn-sm" data-act="toggle">${u.active ? 'Turn off' : 'Turn on'}</button>`}</div></td></tr>`;
      }).join('') : `<tr><td colspan="6"><div class="empty" style="padding:32px">${ic('users')}<b>${users.length ? 'No one matches' : 'No logins yet'}</b>${users.length ? 'Try another filter or search.' : 'Create the first one with New login.'}</div></td></tr>`;
    };
    const patch = async (u, body, okMsg) => {
      try { await FR.api('/admin/users/' + u.id, { method: 'PATCH', body }); Object.assign(u, body); FR.toast(okMsg, 'check'); }
      catch (x) { FR.toast(x.message, 'alert'); }
      draw();
    };

    $('#addU').onclick = () => newLogin(load);
    $$('#uf .pill').forEach(b => b.onclick = () => { filter = b.dataset.f; $$('#uf .pill').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $('#uq').oninput = e => { query = e.target.value.trim().toLowerCase(); draw(); };
    $('#ub').addEventListener('change', e => {
      const sel = e.target.closest('[data-act=role]'); if (!sel) return;
      const u = users.find(x => x.id === sel.closest('tr').dataset.id);
      patch(u, { role: sel.value }, `${u.name} is now ${ROLE[sel.value].toLowerCase()}`);
    });
    $('#ub').addEventListener('click', e => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const u = users.find(x => x.id === b.closest('tr').dataset.id);
      if (b.dataset.act === 'toggle') {
        if (!u.active) return patch(u, { active: true }, `${u.name} can sign in again`);
        FR.dialog(`<h3>Turn off ${esc(u.name)}?</h3><p class="small">They are signed out everywhere and cannot sign in. Their records stay. You can turn the login back on later.</p><div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="offY">Turn off</button></div>`,
          box => box.querySelector('#offY').onclick = () => { FR.closeDlg(); patch(u, { active: false }, `${u.name} is turned off`); });
      }
      if (b.dataset.act === 'staff') return staffDlg(u);
      if (b.dataset.act === 'signout') {
        FR.api(`/admin/users/${u.id}/sign-out`, { method: 'POST' }).then(r => FR.toast(r.ended ? `${u.name} was signed out on ${r.ended} device${r.ended > 1 ? 's' : ''}` : `${u.name} had no active sessions`, 'check')).catch(x => FR.toast(x.message, 'alert'));
        return;
      }
      if (b.dataset.act === 'reset') {
        FR.dialog(`<h3>Reset password for ${esc(u.name)}?</h3><p class="small">A new temporary password replaces the current one and they are signed out on every device.</p><div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="rsY">Reset password</button></div>`,
          box => box.querySelector('#rsY').onclick = async () => {
            try { const r = await FR.api(`/admin/users/${u.id}/reset-password`, { method: 'POST' }); u.must_change_password = true; draw(); showPassword(u, r.temporaryPassword, true); }
            catch (x) { FR.closeDlg(); FR.toast(x.message, 'alert'); }
          });
      }
    });

    // One person's staff settings: custom role, review districts, trusted contributor, two-step reset.
    const staffDlg = u => {
      const st = staff.find(x => x.id === u.id) || { districts: [] };
      const dists = FR.districts.features.map(f => f.properties.name).sort();
      const canReview = u.role !== 'contributor';
      FR.dialog(`<h3>${esc(u.name)}</h3><p class="small" style="margin:0 0 16px">${esc(u.email)} · ${ROLE[u.role]}</p>
        ${u.role === 'reviewer' ? `<div class="field"><label for="sdR">Staff role</label><select id="sdR">${roles.map(r => `<option value="${esc(r.key)}"${(u.staff_role || 'reviewer') === r.key ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select><span class="small" style="display:block;margin-top:6px;color:var(--muted)">Make roles under the Roles tab.</span></div>` : ''}
        ${canReview ? `<div class="field"><span class="lab">Reviews new finds from</span><p class="small" style="margin:0 0 8px;color:var(--muted)">New records from these districts go to this person first. None: they work from the shared queue.</p><div class="dgrid">${dists.map(d => `<label class="check"><input type="checkbox" value="${esc(d)}"${st.districts.includes(d) ? ' checked' : ''}><span>${esc(d)}</span></label>`).join('')}</div></div>` : ''}
        ${u.role === 'contributor' ? `<button class="switch-row light-sw" role="switch" id="sdT" aria-checked="${!!u.trusted}" style="border-top:0"><span style="display:flex;gap:12px;align-items:center">${ic('shield')}<span class="t"><b>Trusted contributor</b><span>Their finds are marked for reviewers and can be sorted to the top of the queue.</span></span></span><span class="sw"></span></button>` : ''}
        <div class="row" style="justify-content:space-between;gap:8px;margin-top:16px;flex-wrap:wrap">${u.totp_enabled ? `<button class="btn btn-line btn-sm" id="sd2">${ic('lock')}Reset two-step sign-in</button>` : '<span class="small" style="color:var(--muted)">Two-step sign-in is off for this login.</span>'}<span class="row" style="gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="sdGo">Save</button></span></div>`, box => {
        let trusted = !!u.trusted;
        if (box.querySelector('#sdT')) box.querySelector('#sdT').onclick = e => { trusted = !trusted; e.currentTarget.setAttribute('aria-checked', trusted); };
        if (box.querySelector('#sd2')) box.querySelector('#sd2').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { await FR.api(`/admin/users/${u.id}/reset-2fa`, { method: 'POST' }); u.totp_enabled = false; FR.toast(`${u.name} can sign in with the password only. They were signed out.`, 'lock'); b.outerHTML = '<span class="small">Two-step sign-in reset.</span>'; draw(); } catch (x) { FR.toast(x.message, 'alert'); b.disabled = false; } };
        box.querySelector('#sdGo').onclick = async () => {
          const body = {};
          if (box.querySelector('#sdR')) body.staffRole = box.querySelector('#sdR').value;
          if (canReview) body.districts = $$('.dgrid input:checked', box).map(i => i.value);
          if (u.role === 'contributor') body.trusted = trusted;
          try { await FR.api(`/admin/users/${u.id}/staff`, { method: 'PATCH', body }); FR.closeDlg(); FR.toast('Saved', 'check'); await load(); } catch (x) { FR.toast(x.message, 'alert'); }
        };
      });
    };

    /* ---------- other admin sections ---------- */
    const body = () => $('#tabOther');
    const fmtT = d => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const ACT = { 'site.text': 'Changed site text', 'site.image': 'Changed a page photo', 'sample.fill': 'Added sample data', 'sample.remove': 'Removed sample data', 'featured.set': 'Chose the image of the week', 'featured.clear': 'Removed the image of the week', 'user.create': 'Created a login', 'user.update': 'Changed a login', 'user.reset_password': 'Reset a password', 'user.signup': 'Requested an account', 'user.approve': 'Approved an account', 'user.reject': 'Declined an account', 'user.sign_out_everywhere': 'Signed someone out everywhere', 'settings.update': 'Changed site settings', 'avatar.set': 'Changed profile picture', 'avatar.clear': 'Removed profile picture', 'ai.report_plan': 'Asked AI to set up a report', 'auth.password_change': 'Changed password', 'content.create': 'Created a story or page', 'content.update': 'Edited a story or page', 'content.delete': 'Deleted a story', 'help.done': 'Handled a password request', 'user.prefs': 'Changed privacy choices', 'user.delete_self': 'Deleted their account', 'observation.review': 'Reviewed a record', 'observation.create': 'Recorded a find', 'invite.create': 'Created an invite', 'invite.accept': 'Joined from an invite', 'invite.revoke': 'Revoked an invite', 'user.import': 'Imported logins', 'taxon.save': 'Changed a species', 'taxon.remove': 'Removed a species', 'password.change': 'Changed password', 'observation.restore': 'Restored a removed find', 'observation.delete': 'Removed a find', 'role.save': 'Changed a staff role', 'role.remove': 'Removed a staff role', 'user.staff': 'Changed staff settings', 'twofa.enable': 'Turned on two-step sign-in', 'twofa.disable': 'Turned off two-step sign-in', 'twofa.reset': 'Reset someone’s two-step sign-in', 'twofa.recovery_used': 'Signed in with a recovery code', 'project.save': 'Saved a project', 'project.delete': 'Deleted a project', 'schedule.create': 'Created an email report', 'schedule.delete': 'Deleted an email report' };
    const parseCsv = text => { const rows = []; let row = [], cell = '', q = false; text = text.replace(/^﻿/, '');
      for (let i = 0; i < text.length; i++) { const c = text[i];
        if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
        else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
      if (cell || row.length) { row.push(cell); rows.push(row); } return rows; };
    const tabs = {
      requests() {
        const P = users.filter(u => u.approval === 'pending');
        const H = help.length ? `<h3 style="margin:0 0 12px">Password help</h3><p class="small" style="margin:0 0 12px;color:var(--muted)">People who used “Forgot your password?” on the sign-in page. Reset the password, then send the temporary one to them privately (WhatsApp or a call).</p><div class="ivlist" style="margin-bottom:32px">${help.map(h => `<div class="ivrow" data-h="${h.id}"><span><b>${esc(h.name)}</b> · ${esc(h.email)}</span><span class="small">Asked ${when(h.at)}${h.note ? ' · “' + esc(h.note) + '”' : ''}</span><span class="row" style="gap:8px;grid-row:1 / span 2;grid-column:2"><button class="btn btn-forest btn-sm" data-hr="${h.id}">${ic('lock')}Reset password</button><button class="btn btn-line btn-sm" data-hd="${h.id}">Done</button></span></div>`).join('')}</div><h3 style="margin:0 0 12px">Account requests</h3>` : '';
        const TOP = { general: 'General', records: 'A record', account: 'Account', partnership: 'Partnership', press: 'Press' };
        const M = msgs.length ? `<h3 style="margin:0 0 12px">Messages</h3><p class="small" style="margin:0 0 12px;color:var(--muted)">From the contact form. Reply by email, then mark it done.</p><div class="msglist" style="margin-bottom:32px">${msgs.map(m => `<article class="msg" data-m="${m.id}"><header><b>${esc(m.name)}</b><span class="tag">${TOP[m.topic] || 'General'}</span><small>${new Date(m.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small></header><p>${esc(m.message).replace(/\n/g, '<br>')}</p><div class="row" style="gap:8px"><a class="btn btn-line btn-sm" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: your message to Fungal Roots')}">${ic('mail')}Reply to ${esc(m.email)}</a><button class="btn btn-ghost btn-sm" type="button" data-md="${m.id}">${ic('check')}Done</button></div></article>`).join('')}</div>` : '';
        const JL = { recorder: 'Recorder', reviewer: 'Reviewer', both: 'Recorder and reviewer', following: 'Following along', new: 'New to fungi', some: 'Some experience', studying: 'Studying mycology', professional: 'Professional mycologist', en: 'English', si: 'Sinhala', ta: 'Tamil', android: 'Android', iphone: 'iPhone' };
        const J = `<div class="between" style="gap:12px;flex-wrap:wrap;margin-bottom:12px"><h3 style="margin:0">Join form <span class="small" style="color:var(--muted);font-weight:400">${joins.length} new</span></h3><span class="row" style="gap:8px"><button class="btn btn-line btn-sm" id="jCopy">${ic('copy', 2)}Copy form link</button><a class="btn btn-line btn-sm" id="jCsv" href="${FR.API_BASE || ''}/api/admin/join-requests.csv">${ic('down', 2)}Download for Google Sheets</a></span></div>
          <p class="small" style="margin:0 0 12px;color:var(--muted)">From fungalroots.com/join-us. Create their login under Logins, then mark it. The download has every answer, old and new.</p>
          ${joins.length ? `<div class="joinlist" style="margin-bottom:32px">${joins.map(j => `<article class="msg" data-j="${j.id}"><header><b>${esc(j.name)}</b><span class="small">${esc(j.email)} · ${esc(j.phone)} · ${esc(j.district)}${j.has_login ? ' · <b style="color:var(--moss)">has a login</b>' : ''}</span></header>
            <p class="small" style="margin:6px 0 0">${esc(JL[j.take_part] || j.take_part)} · ${esc(JL[j.experience] || j.experience)} · ${esc(JL[j.language] || j.language)}${j.phone_type ? ' · ' + esc(JL[j.phone_type] || j.phone_type) : ''}${j.organisation ? ' · ' + esc(j.organisation) : ''}${j.show_name ? '' : ' · name hidden on finds'}</p>${j.note ? `<p style="margin:8px 0 0">${esc(j.note)}</p>` : ''}
            <div class="row" style="gap:8px;margin-top:12px"><button class="btn btn-forest btn-sm" data-js="login_made">${ic('check', 2)}Login made</button><button class="btn btn-line btn-sm" data-js="done">Done</button></div></article>`).join('')}</div>` : `<div class="empty" style="padding:28px;margin-bottom:32px">${ic('check')}<b>No new answers</b>Share fungalroots.com/join-us in the WhatsApp group.</div>`}`;
        body().innerHTML = J + M + H + `<p class="small" style="margin:0 0 14px;color:var(--muted)">${FR.site.signup ? 'Account requests from the sign-in page. Nothing is active until you approve it.' : 'Sign-up is closed, so new requests cannot arrive. Turn it on under Settings.'}</p>`
          + (P.length ? `<div class="qtable"><table><thead><tr><th>Person</th><th class="hm">Requested</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${P.map(u => `<tr data-id="${u.id}"><td><div class="person"><i>${esc(FR.initials(u.name))}</i><span><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span></div></td><td class="hm">${when(u.created_at)}</td><td><div class="row" style="justify-content:flex-end;gap:6px"><button class="btn btn-forest btn-sm" data-rq="approve">${ic('check', 2)}Approve</button><button class="btn btn-line btn-sm" data-rq="reject">Decline</button></div></td></tr>`).join('')}</tbody></table></div>`
            : `<div class="empty" style="padding:40px">${ic('check')}<b>No requests waiting</b>New requests show here.</div>`);
        if ($('#jCopy')) $('#jCopy').onclick = async () => { const u = (FR.site.publicUrl || location.origin) + '/join-us'; try { await navigator.clipboard.writeText(u); FR.toast('Link copied: ' + u); } catch (x) { FR.toast(u); } };
        body().onclick = async e => {
          const jb = e.target.closest('[data-js]');
          if (jb) { const id = jb.closest('[data-j]').dataset.j; jb.disabled = true; try { await FR.api('/admin/join-requests/' + id, { method: 'PATCH', body: { status: jb.dataset.js } }); joins = joins.filter(x => x.id !== id); await load(); tabs.requests(); FR.toast('Marked'); } catch (x) { jb.disabled = false; FR.toast(x.message); } return; }
          const md = e.target.closest('[data-md]');
          if (md) { md.disabled = true; try { await FR.api(`/admin/contact/${md.dataset.md}/done`, { method: 'POST' }); msgs = msgs.filter(x => x.id !== md.dataset.md); await load(); tabs.requests(); } catch (x) { FR.toast(x.message, 'alert'); md.disabled = false; } return; }
          const hb = e.target.closest('[data-hr],[data-hd]');
          if (hb) {
            const h = help.find(x => x.id === (hb.dataset.hr || hb.dataset.hd)); const u = users.find(x => x.email.toLowerCase() === h.email.toLowerCase()); hb.disabled = true;
            try {
              if (hb.dataset.hr) { if (!u) throw new Error('That login no longer exists.'); const r = await FR.api(`/admin/users/${u.id}/reset-password`, { method: 'POST' }); showPassword(u, r.temporaryPassword, true); }
              await FR.api(`/admin/help/${h.id}/done`, { method: 'POST' }); help = help.filter(x => x !== h); await load(); tabs.requests();
            } catch (x) { FR.toast(x.message, 'alert'); hb.disabled = false; }
            return;
          }
          const b = e.target.closest('[data-rq]'); if (!b) return; const u = P.find(x => x.id === b.closest('tr').dataset.id); b.disabled = true;
          try { await FR.api(`/admin/users/${u.id}/${b.dataset.rq}`, { method: 'POST' }); FR.toast(b.dataset.rq === 'approve' ? `${u.name} can sign in now` : `${u.name} was declined`, 'check'); await load(); tabs.requests(); } catch (x) { FR.toast(x.message, 'alert'); b.disabled = false; }
        };
      },
      async activity() {
        let events = [], next = null;
        const row = e => `<tr><td class="num hm" style="white-space:nowrap">${fmtT(e.at)}</td><td>${esc(e.actor_name || 'System')}</td><td>${esc(ACT[e.action] || e.action)}${e.target_name ? ` <span class="small" style="color:var(--muted)">· ${esc(e.target_name)}</span>` : ''}</td></tr>`;
        body().innerHTML = `<div class="fbar"><div class="pills" id="af">${[['', 'Everything'], ['user.', 'Logins'], ['settings.', 'Settings'], ['ai.', 'AI']].map((t, i) => `<button class="pill${i ? '' : ' on'}" data-a="${t[0]}">${t[1]}</button>`).join('')}</div></div><div class="qtable"><table><thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead><tbody id="ab"><tr><td colspan="3"><div class="empty" style="padding:28px">Loading</div></td></tr></tbody></table></div><div style="text-align:center;margin-top:14px"><button class="btn btn-line btn-sm" id="am" hidden>Show older</button></div>`;
        const go = async (action, more) => {
          try { const r = await FR.api(`/admin/audit?limit=40&action=${encodeURIComponent(action)}${more && next ? '&before=' + next : ''}`); events = more ? events.concat(r.events) : r.events; next = r.next;
            $('#ab').innerHTML = events.length ? events.map(row).join('') : `<tr><td colspan="3"><div class="empty" style="padding:28px">${ic('log')}<b>Nothing here yet</b></div></td></tr>`; $('#am').hidden = !next; }
          catch (x) { $('#ab').innerHTML = `<tr><td colspan="3"><div class="empty" style="padding:28px"><b>Could not load</b>${esc(x.message)}</div></td></tr>`; }
        };
        let cur = ''; $$('#af .pill').forEach(b => b.onclick = () => { cur = b.dataset.a; $$('#af .pill').forEach(x => x.classList.toggle('on', x === b)); go(cur); });
        $('#am').onclick = () => go(cur, true); go('');
      },
      async roles() {
        let R; try { R = await FR.api('/admin/roles'); } catch (x) { body().innerHTML = `<div class="empty"><b>Could not load</b>${esc(x.message)}</div>`; return; }
        const P = [['review', 'Review records', 'Queue, decisions, exact locations'], ['reports', 'Research and reports', 'Dashboard, exports, exact locations'], ['stories', 'Blog and pages', 'Stories, About, legal pages'], ['projects', 'Projects', 'Create and edit projects and forays']];
        body().innerHTML = `<p class="small" style="margin:0 0 16px;color:var(--muted)">Roles decide what a reviewer login can open. Admins can do everything; contributors record finds. Give a reviewer a role from their row (More).</p>
          <div class="qtable rtab"><table><thead><tr><th>Role</th>${P.map(p => `<th class="c" title="${esc(p[2])}">${p[1]}</th>`).join('')}<th class="c">People</th><th><span class="sr">Actions</span></th></tr></thead><tbody>
          <tr class="fixed"><td><b>Admin</b><div class="small">Everything, plus logins and settings</div></td>${P.map(() => `<td class="c">${ic('check', 2.4)}</td>`).join('')}<td class="c num">${users.filter(u => u.active && u.role === 'admin').length}</td><td></td></tr>
          ${R.roles.map(r => `<tr data-k="${esc(r.key)}"><td><b>${esc(r.name)}</b>${r.builtin ? '<div class="small">Built in</div>' : ''}</td>${P.map(p => `<td class="c"><input type="checkbox" data-p="${p[0]}" aria-label="${esc(r.name)}: ${p[1]}"${r.perms[p[0]] ? ' checked' : ''}></td>`).join('')}<td class="c num">${r.people}</td><td class="acts">${r.builtin ? '' : `<button class="btn btn-line btn-sm" data-rdel="${esc(r.key)}">Remove</button>`}</td></tr>`).join('')}
          <tr class="fixed"><td><b>Contributor</b><div class="small">Records finds, sees their own exact points</div></td>${P.map(() => '<td class="c">–</td>').join('')}<td class="c num">${users.filter(u => u.active && u.role === 'contributor').length}</td><td></td></tr>
          </tbody></table></div>
          <div class="panel" style="margin-top:24px;max-width:560px"><h3>New role</h3><div class="field"><label for="rnN">Name</label><input class="input" id="rnN" maxlength="60" placeholder="e.g. Story editor, Researcher"></div>
          <div class="field"><span class="lab">Can</span>${P.map(p => `<label class="check"><input type="checkbox" data-np="${p[0]}"><span>${p[1]}<small>${p[2]}</small></span></label>`).join('')}</div>
          <div class="row" style="justify-content:flex-end"><button class="btn btn-forest" id="rnGo">${ic('plus', 2)}Add role</button></div></div>`;
        const save = async (key, name, perms) => { await FR.api('/admin/roles/' + key, { method: 'PUT', body: { name, perms } }); };
        $$('.rtab input[data-p]', body()).forEach(i => i.onchange = async () => {
          const tr = i.closest('tr'), r = R.roles.find(x => x.key === tr.dataset.k), perms = Object.fromEntries($$('input[data-p]', tr).map(x => [x.dataset.p, x.checked]));
          try { await save(r.key, r.name, perms); r.perms = perms; FR.toast(r.name + ' updated', 'check'); } catch (x) { i.checked = !i.checked; FR.toast(x.message, 'alert'); }
        });
        $$('[data-rdel]', body()).forEach(b => b.onclick = async () => { try { await FR.api('/admin/roles/' + b.dataset.rdel, { method: 'DELETE' }); FR.toast('Role removed. Its people are Reviewers again.', 'check'); await load(); tabs.roles(); } catch (x) { FR.toast(x.message, 'alert'); } });
        $('#rnGo').onclick = async () => {
          const name = $('#rnN').value.trim(), key = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'role';
          const perms = Object.fromEntries($$('input[data-np]', body()).map(x => [x.dataset.np, x.checked]));
          if (!/^[a-z]/.test(key)) return FR.toast('Start the name with a letter.', 'alert');
          try { await save(key, name, perms); FR.toast(name + ' added', 'check'); await load(); tabs.roles(); } catch (x) { FR.toast(x.message, 'alert'); }
        };
      },
      async emails() {
        let R; try { R = await FR.api('/admin/schedules'); } catch (x) { body().innerHTML = `<div class="empty"><b>Could not load</b>${esc(x.message)}</div>`; return; }
        const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dists = FR.districts.features.map(f => f.properties.name).sort();
        body().innerHTML = `${R.email ? '' : `<div class="notice" style="margin-bottom:20px">${ic('mail')}<span>Reports are saved and can be previewed. Sending by email starts once the email service is connected.</span></div>`}
          ${R.schedules.length ? `<div class="ivlist">${R.schedules.map(sc => `<div class="ivrow" data-s="${sc.id}"><span><b>${esc(sc.title)}</b> · ${sc.cadence === 'weekly' ? 'Every ' + DAYS[sc.weekday] : 'On the 1st of each month'}${sc.scope && sc.scope.district ? ' · ' + esc(sc.scope.district) : ''}${sc.active ? '' : ' · <i>paused</i>'}</span><span class="small">To ${esc(sc.recipients.join(', '))}${sc.lastSent ? ' · last sent ' + fmtT(sc.lastSent) : ' · not sent yet'}${sc.lastError ? ` · <span style="color:var(--rust)">${esc(sc.lastError)}</span>` : ''}</span><span class="row" style="gap:8px;grid-row:1 / span 2;grid-column:2;flex-wrap:wrap;justify-content:flex-end"><button class="btn btn-line btn-sm" data-sp>Preview</button>${R.email ? '<button class="btn btn-line btn-sm" data-ss>Send now</button>' : ''}<button class="btn btn-line btn-sm" data-sa>${sc.active ? 'Pause' : 'Resume'}</button><button class="btn btn-line btn-sm" data-sd aria-label="Delete">${ic('trash')}</button></span></div>`).join('')}</div>` : `<div class="empty" style="padding:32px">${ic('mail')}<b>No scheduled reports</b>A short summary of new records, verified genera and the review queue, sent weekly or monthly.</div>`}
          <div class="panel" style="margin-top:24px;max-width:620px"><h3>New scheduled report</h3>
            <div class="field"><label for="scT">Title</label><input class="input" id="scT" maxlength="120" value="Fungal Roots weekly summary"></div>
            <div class="row" style="gap:12px;flex-wrap:wrap"><div class="field" style="flex:1;min-width:160px"><label for="scC">How often</label><select id="scC"><option value="weekly">Weekly</option><option value="monthly">Monthly (on the 1st)</option></select></div><div class="field" style="flex:1;min-width:160px"><label for="scW">Day</label><select id="scW">${DAYS.map((d, i) => `<option value="${i}"${i === 1 ? ' selected' : ''}>${d}</option>`).join('')}</select></div></div>
            <div class="field"><label for="scD">District</label><select id="scD"><option value="">All districts</option>${dists.map(d => `<option>${esc(d)}</option>`).join('')}</select></div>
            <div class="field"><label for="scR">Send to (one email per line, up to 20)</label><textarea class="input" id="scR" rows="3" placeholder="team@fungalroots.com"></textarea></div>
            <p class="small" style="color:var(--muted)">Sent at 7 am Sri Lanka time. AI suggestions are not counted as identifications.</p>
            <div class="row" style="justify-content:flex-end"><button class="btn btn-forest" id="scGo">${ic('plus', 2)}Save schedule</button></div></div>`;
        $('#scC').onchange = e => { $('#scW').disabled = e.target.value === 'monthly'; };
        $('#scGo').onclick = async () => {
          try { await FR.api('/admin/schedules', { method: 'POST', body: { title: $('#scT').value, cadence: $('#scC').value, weekday: +$('#scW').value, scope: { district: $('#scD').value || null }, recipients: $('#scR').value.split(/[\n,;]+/).map(x => x.trim()).filter(Boolean) } }); FR.toast('Schedule saved', 'check'); tabs.emails(); }
          catch (x) { FR.toast(x.message, 'alert'); }
        };
        body().onclick = async e => {
          const row = e.target.closest('[data-s]'); if (!row) return; const id = row.dataset.s, sc = R.schedules.find(x => x.id === id);
          if (e.target.closest('[data-sp]')) { try { const r = await FR.api(`/admin/schedules/${id}/run`, { method: 'POST', body: {} }); FR.dialog(`<div class="row" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">Preview</h3><button class="ibtn" data-close aria-label="Close">${ic('x')}</button></div><iframe class="mailprev" sandbox="" title="Email preview"></iframe>`, box => { box.querySelector('iframe').srcdoc = r.preview; }); } catch (x) { FR.toast(x.message, 'alert'); } }
          if (e.target.closest('[data-ss]')) { try { await FR.api(`/admin/schedules/${id}/run`, { method: 'POST', body: { send: true } }); FR.toast('Sent', 'mail'); tabs.emails(); } catch (x) { FR.toast(x.message, 'alert'); } }
          if (e.target.closest('[data-sa]')) { try { await FR.api(`/admin/schedules/${id}`, { method: 'PATCH', body: { active: !sc.active } }); tabs.emails(); } catch (x) { FR.toast(x.message, 'alert'); } }
          if (e.target.closest('[data-sd]')) { try { await FR.api(`/admin/schedules/${id}`, { method: 'DELETE' }); FR.toast('Schedule deleted', 'trash'); tabs.emails(); } catch (x) { FR.toast(x.message, 'alert'); } }
        };
      },
      async invites() {
        body().innerHTML = '<div class="empty" style="padding:28px">Loading</div>';
        let L; try { L = (await FR.api('/admin/invites')).invites; } catch (x) { body().innerHTML = `<div class="empty"><b>Could not load</b>${esc(x.message)}</div>`; return; }
        const ST = { open: 'Open', used: 'Used', expired: 'Expired', revoked: 'Revoked' };
        body().innerHTML = `<div class="setg">
          <div class="panel"><h3>Invite link</h3><p class="small" style="margin:0 0 10px">One link, one person. They set their own password and are signed in at once. Send it by WhatsApp or email.</p>
            <div class="field"><label for="ivR">Role</label><select id="ivR"><option value="contributor">Contributor</option><option value="reviewer">Reviewer</option></select></div>
            <div class="field"><label for="ivE">Their email (optional, locks the link to it)</label><input class="input" id="ivE" type="email" maxlength="200"></div>
            <div class="field"><label for="ivD">Valid for</label><select id="ivD"><option value="3">3 days</option><option value="7" selected>7 days</option><option value="30">30 days</option></select></div>
            <div class="row" style="justify-content:flex-end"><button class="btn btn-forest" id="ivGo">${ic('plus', 2)}Create link</button></div><div id="ivOut"></div></div>
          <div class="panel"><h3>Import logins from a file</h3><p class="small" style="margin:0 0 10px">A CSV file with the columns <b>name</b>, <b>email</b> and <b>role</b> (contributor or reviewer). Each person gets a temporary password and must choose their own at first sign-in. Up to 200 rows.</p>
            <input type="file" id="csvF" accept=".csv,text/csv" aria-label="CSV file"><div id="csvOut" style="margin-top:12px"></div></div>
        </div>
        <h3 style="margin:28px 0 12px">Invites</h3>` + (L.length ? `<div class="ivlist">${L.map(i => `<div class="ivrow"><span><b>${esc(i.role === 'reviewer' ? 'Reviewer' : 'Contributor')}</b> · ${esc(i.email || 'Anyone with the link')}</span><span class="small">${ST[i.status]}${i.usedBy ? ' by ' + esc(i.usedBy) : ''} · created ${fmtT(i.created)}</span>${i.status === 'open' ? `<button class="btn btn-line btn-sm" data-rv="${i.id}">Revoke</button>` : ''}</div>`).join('')}</div>` : `<div class="empty" style="padding:32px"><b>No invites yet</b>Links you create show here.</div>`);
        $('#ivGo').onclick = async () => {
          const b = $('#ivGo'); b.disabled = true;
          try {
            const r = await FR.api('/admin/invites', { method: 'POST', body: { role: $('#ivR').value, email: $('#ivE').value, days: $('#ivD').value } });
            const link = location.origin + location.pathname + '#join-' + r.token;
            $('#ivOut').innerHTML = `<p class="small" style="margin:14px 0 6px">Copy this now. It is shown once.</p><input class="input" id="ivL" readonly value="${esc(link)}" aria-label="Invite link"><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-line btn-sm" id="ivC">${ic('copy', 2)}Copy link</button></div>`;
            $('#ivC').onclick = async () => { try { await navigator.clipboard.writeText(link); FR.toast('Link copied', 'check'); } catch (e) { $('#ivL').select(); } };
            b.disabled = false;
          } catch (x) { b.disabled = false; FR.toast(x.message, 'alert'); }
        };
        $('#csvF').onchange = async e => {
          const f = e.target.files[0]; if (!f) return; const out = $('#csvOut');
          const rows = parseCsv(await f.text()); if (rows.length < 2) { out.innerHTML = '<p class="small" style="color:var(--rust)">The file needs a header row and at least one person.</p>'; return; }
          const head = rows[0].map(h => h.trim().toLowerCase()), ix = k => head.indexOf(k);
          if (ix('name') < 0 || ix('email') < 0) { out.innerHTML = '<p class="small" style="color:var(--rust)">The first row must name the columns: name, email, role.</p>'; return; }
          const data = rows.slice(1).filter(r => r.some(c => c.trim())).map(r => ({ name: r[ix('name')] || '', email: r[ix('email')] || '', role: ix('role') >= 0 ? (r[ix('role')] || 'contributor').trim().toLowerCase() : 'contributor' }));
          out.innerHTML = `<p class="small">${data.length} people found. <button class="btn btn-forest btn-sm" id="csvGo">Create ${data.length} logins</button></p>`;
          $('#csvGo').onclick = async () => {
            const b = $('#csvGo'); b.disabled = true;
            try {
              const r = await FR.api('/admin/users/import', { method: 'POST', body: { rows: data } });
              const safe = v => { v = String(v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }; // a name that starts with = or + must not run as a spreadsheet formula
              const csv = 'name,email,role,temporary_password\n' + r.created.map(c => [c.name, c.email, c.role, c.temporaryPassword].map(v => '"' + safe(v).replace(/"/g, '""') + '"').join(',')).join('\n');
              out.innerHTML = `<p><b>${r.created.length} logins created.</b> ${r.failed.length ? r.failed.length + ' rows were skipped.' : ''}</p>${r.created.length ? `<button class="btn btn-forest btn-sm" id="csvDl">${ic('down', 2)}Download temporary passwords</button><p class="small" style="margin-top:6px;color:var(--muted)">This file is shown once. Share each password privately.</p>` : ''}${r.failed.length ? `<ul class="small" style="margin-top:10px">${r.failed.map(x => `<li>Line ${x.line}${x.email ? ' (' + esc(x.email) + ')' : ''}: ${esc(x.error)}</li>`).join('')}</ul>` : ''}`;
              if ($('#csvDl')) $('#csvDl').onclick = () => FR.download('fungal-roots-new-logins.csv', csv, 'text/csv');
            } catch (x) { b.disabled = false; FR.toast(x.message, 'alert'); }
          };
        };
        body().onclick = async e => { const b = e.target.closest('[data-rv]'); if (!b) return; b.disabled = true; try { await FR.api('/admin/invites/' + b.dataset.rv, { method: 'DELETE' }); FR.toast('Invite revoked', 'check'); tabs.invites(); } catch (x) { b.disabled = false; FR.toast(x.message, 'alert'); } };
      },
      async species() {
        await FR.loadTaxa();
        const keys = Object.keys(FR.SPECIES).sort();
        const g = k => FR.SPECIES[k];
        body().innerHTML = `<p class="small" style="margin:0 0 14px;color:var(--muted)">Add a genus, give it Sinhala and Tamil names, hide one from the public list, or mark it sensitive. Records verified as a sensitive genus never show an exact point to the public.</p>
          <div class="row" style="margin-bottom:16px;justify-content:flex-end"><button class="btn btn-forest btn-sm" id="tNew">${ic('plus', 2)}Add a genus</button></div>
          <div class="qtable"><table><thead><tr><th>Genus</th><th class="hm">Common name</th><th class="hm">Sinhala</th><th class="hm">Tamil</th><th>Flags</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${keys.map(k => `<tr data-k="${k}"><td><b class="tx"><i>${esc(g(k).name)}</i></b></td><td class="hm">${esc(g(k).common || '')}</td><td class="hm">${esc(g(k).sinhala || '')}</td><td class="hm">${esc(g(k).tamil || '')}</td><td>${g(k).sensitive ? '<span class="chip">Sensitive</span> ' : ''}${g(k).hidden ? '<span class="chip">Hidden</span>' : ''}</td><td class="acts"><button class="btn btn-line btn-sm" data-edit="${k}">Edit</button></td></tr>`).join('')}</tbody></table></div>`;
        const form = k => {
          const s = k ? g(k) : {}, isNew = !k;
          FR.dialog(`<h2 style="margin:0 0 16px">${isNew ? 'Add a genus' : 'Edit ' + esc(s.name)}</h2>
            <div class="field"><label for="tk">Key (one lowercase word)</label><input class="input" id="tk" value="${esc(k || '')}" ${isNew ? '' : 'disabled'} maxlength="40" placeholder="pleurotus"></div>
            <div class="field"><label for="tn">Name to show</label><input class="input" id="tn" value="${esc(s.name || '')}" maxlength="80" placeholder="Pleurotus sp."></div>
            <div class="field"><label for="tc">Common name</label><input class="input" id="tc" value="${esc(s.common || '')}" maxlength="80"></div>
            <div class="field"><label for="ts">Sinhala name</label><input class="input" id="ts" value="${esc(s.sinhala || '')}" maxlength="80" lang="si"></div>
            <div class="field"><label for="tt">Tamil name</label><input class="input" id="tt" value="${esc(s.tamil || '')}" maxlength="80" lang="ta"></div>
            <div class="field"><label for="tg">Group</label><select id="tg">${['Bracket', 'Gilled', 'Jelly', 'Cup', 'Puffball', 'Other'].map(o => `<option ${o === (s.group || 'Other') ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
            <label class="check"><input type="checkbox" id="tse" ${s.sensitive ? 'checked' : ''}> Sensitive genus: hide exact locations</label>
            <label class="check"><input type="checkbox" id="thi" ${s.hidden ? 'checked' : ''}> Hide from the public species list</label>
            <div class="row" style="justify-content:flex-end;margin-top:20px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="tSave">Save</button></div>`);
          $('#tSave').onclick = async () => {
            const key = (k || $('#tk').value).trim().toLowerCase(); const b = $('#tSave'); b.disabled = true;
            try { await FR.api('/admin/taxa/' + encodeURIComponent(key), { method: 'PUT', body: { name: $('#tn').value, common: $('#tc').value, sinhala: $('#ts').value, tamil: $('#tt').value, group: $('#tg').value, sensitive: $('#tse').checked, hidden: $('#thi').checked } }); FR.closeDlg(); FR.toast('Saved', 'check'); tabs.species(); }
            catch (x) { b.disabled = false; FR.toast(x.message, 'alert'); }
          };
        };
        $('#tNew').onclick = () => form(null);
        body().onclick = e => { const b = e.target.closest('[data-edit]'); if (b) form(b.dataset.edit); };
      },
      async deleted() {
        body().innerHTML = '<div class="empty" style="padding:28px">Loading</div>';
        let L; try { L = (await FR.api('/admin/deleted')).deleted; } catch (x) { body().innerHTML = `<div class="empty"><b>Could not load</b>${esc(x.message)}</div>`; return; }
        body().innerHTML = `<p class="small" style="margin:0 0 14px;color:var(--muted)">Finds that a recorder or admin removed. Restoring one puts it back in the queue with its photos and history.</p>`
          + (L.length ? `<div class="qtable"><table><thead><tr><th>Record</th><th>Location</th><th class="hm">Recorder</th><th class="hm">Removed</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${L.map(d => `<tr data-id="${d.id}"><td><b class="num">${esc(d.id)}</b></td><td>${esc(d.place || d.district || '')}</td><td class="hm">${esc(d.by)}</td><td class="hm">${fmtT(d.removed)}</td><td class="acts"><button class="btn btn-line btn-sm" data-rs="${d.id}">Restore</button></td></tr>`).join('')}</tbody></table></div>`
            : `<div class="empty" style="padding:40px">${ic('check')}<b>Nothing removed</b>Removed finds show here.</div>`);
        body().onclick = async e => { const b = e.target.closest('[data-rs]'); if (!b) return; b.disabled = true; try { await FR.api(`/admin/observations/${b.dataset.rs}/restore`, { method: 'POST' }); await FR.loadObs(); FR.toast(b.dataset.rs + ' restored', 'check'); tabs.deleted(); } catch (x) { b.disabled = false; FR.toast(x.message, 'alert'); } };
      },
      async settings() {
        body().innerHTML = '<div class="empty" style="padding:28px">Loading</div>';
        let st; try { st = (await FR.api('/admin/settings')).settings; } catch (x) { body().innerHTML = `<div class="empty"><b>Could not load</b>${esc(x.message)}</div>`; return; }
        body().innerHTML = `<div class="panel site-ed" id="siteEd" style="margin-bottom:20px"></div><div class="setg">
          <div class="panel"><h3>Sign-up</h3>
            <div class="field" id="sMode" role="radiogroup" aria-label="Who can join"><span class="lab">Who can create an account</span>${[['open', 'Anyone', 'People sign up on the site and can record straight away. Their finds still go through review.'], ['approval', 'Anyone, after approval', 'People request an account; an admin approves each one under Requests.'], ['closed', 'Only people we add', 'Logins come from New login, invite links or CSV import.']].map(m => `<label class="radio-row"><input type="radio" name="smode" value="${m[0]}"${(st.signupMode || (st.signup ? 'open' : 'closed')) === m[0] ? ' checked' : ''}><span><b>${m[1]}</b><small>${m[2]}</small></span></label>`).join('')}</div></div>
          <div class="panel"><h3>Announcement</h3><p class="small" style="margin:0 0 10px">Shown as a small dismissible note on the home page. Leave empty for none.</p>
            <div class="field"><label for="sBan">Text</label><input class="input" id="sBan" maxlength="160" value="${esc(st.banner)}" placeholder="e.g. Survey week: 12 to 19 January"></div></div>
          <div class="panel"><h3>Security</h3><button class="switch-row" role="switch" aria-checked="${!!st.require2faStaff}" id="s2f" style="border-top:0"><span style="display:flex;gap:12px;align-items:center">${ic('lock')}<span class="t"><b>Require two-step sign-in for staff</b><span>Reviewers and admins must set up an authenticator app before they can open staff pages. Turn it on for your own login first.</span></span></span><span class="sw"></span></button></div>
          <div class="panel"><h3>App store links</h3><p class="small" style="margin:0 0 10px">Paste each listing link once the app is live. Until then the website shows “Coming soon” on that badge.</p><div class="field"><label for="sPlay">Google Play link</label><input class="input" id="sPlay" type="url" inputmode="url" placeholder="https://play.google.com/store/apps/details?id=com.fungalroots.app" value="${esc(st.playUrl || '')}"></div><div class="field" style="margin-bottom:0"><label for="sIos">App Store link</label><input class="input" id="sIos" type="url" inputmode="url" placeholder="https://apps.apple.com/…" value="${esc(st.appStoreUrl || '')}"></div></div>
          <div class="panel"><h3>Contact email</h3><p class="small" style="margin:0 0 10px">Shown in the footer and in the privacy, terms and account deletion pages. The app stores need a working address.</p><div class="field"><label for="sMail">Email</label><input class="input" id="sMail" type="email" maxlength="200" value="${esc(st.contactEmail || '')}" placeholder="hello@fungalroots.com"></div></div>
          <div class="panel"><h3>AI limits</h3><p class="small" style="margin:0 0 10px">Requests for photo suggestions and report set-up. These caps stop a runaway cost.</p>
            <div class="field"><label for="sDay">Per person, per day</label><input class="input" id="sDay" type="number" min="0" max="500" value="${st.aiDailyPerUser}"></div>
            <div class="field"><label for="sMon">Whole site, per month</label><input class="input" id="sMon" type="number" min="0" max="100000" value="${st.aiMonthlyTotal}"></div></div>
          <div class="row" style="justify-content:flex-end"><span class="small" id="sMsg" role="status" style="flex:1;color:var(--muted)"></span><button class="btn btn-forest" id="sSave">Save settings</button></div></div>`;
        const siteEd = async () => {
          const el = $('#siteEd'); if (!el) return;
          let c; try { c = await (await fetch((FR.API_BASE || '') + '/api/site-custom', { cache: 'no-cache' })).json(); FR.custom = c; } catch (x) { el.innerHTML = '<h3>Site text and photos</h3><p class="small">Could not load.</p>'; return; }
          const ch = [];
          for (const [l, n] of [['en', 'English'], ['si', 'Sinhala'], ['ta', 'Tamil']]) for (const [k, v] of Object.entries((c.text || {})[l] || {})) ch.push({ l, n, k, v });
          const DEF = { 'home-hero': 'img/hero-final.webp', 'about-hero': 'img/hill-country.jpg', 'about-photo': 'img/hand-mushroom.jpg', 'about-vision': 'img/canopy.jpg', 'access': 'img/mist-tea.jpg', 'project-cover': 'img/misty-field.jpg', 'story-cover': 'img/forest-floor.jpg' };
          el.innerHTML = `<div class="between" style="gap:16px;flex-wrap:wrap"><div><h3 style="margin:0">Site text and photos</h3><p class="small" style="color:var(--muted);margin:6px 0 0;max-width:60ch">Change any words or page photo on the public and recorder pages. Changes show to everyone at once, in English, Sinhala and Tamil.</p></div>
            <a class="btn btn-forest btn-sm" href="#home" data-edit-site>${ic('edit', 2)}Start editing on the site</a></div>
            <h4 style="margin:24px 0 12px">Page photos</h4><div class="slotg">${Object.entries(c.slots || {}).map(([k, n]) => `<div class="slot"><img src="${esc((c.images || {})[k] ? FR.mediaURL(c.images[k]) : DEF[k])}" alt=""><b>${esc(n)}</b><span class="row" style="gap:8px"><button class="btn btn-line btn-sm" data-slot-set="${k}">${ic('camera', 2)}Replace</button>${(c.images || {})[k] ? `<button class="btn btn-line btn-sm" data-slot-reset="${k}">${ic('refresh', 2)}Original</button>` : ''}</span></div>`).join('')}</div>
            <h4 style="margin:24px 0 12px">Text changes <span class="small" style="color:var(--muted);font-weight:400">${ch.length}</span></h4>
            ${ch.length ? `<div class="qtable"><table><thead><tr><th>Language</th><th>Original</th><th>Now shows</th><th></th></tr></thead><tbody>${ch.map((x, i) => `<tr><td>${x.n}</td><td>${esc(x.k)}</td><td lang="${x.l}">${esc(x.v)}</td><td class="r"><button class="btn btn-line btn-sm" data-txt-reset="${i}">${ic('refresh', 2)}Original</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="small" style="color:var(--muted);margin:0">None yet. Press Start editing, then click any text on the site.</p>`}`;
          el.querySelectorAll('[data-slot-set]').forEach(b => b.onclick = async () => { const u = await FR.pickImages(false); if (!u || !u[0]) return; try { await FR.api('/admin/site-image', { method: 'PUT', body: { slot: b.dataset.slotSet, url: u[0] } }); FR.toast('Photo changed for everyone'); siteEd(); } catch (x) { FR.toast(x.message); } });
          el.querySelectorAll('[data-slot-reset]').forEach(b => b.onclick = async () => { try { await FR.api('/admin/site-image', { method: 'PUT', body: { slot: b.dataset.slotReset, url: null } }); FR.toast('Original photo back'); siteEd(); } catch (x) { FR.toast(x.message); } });
          el.querySelectorAll('[data-txt-reset]').forEach(b => b.onclick = async () => { const x = ch[+b.dataset.txtReset]; try { const r = await FR.api('/admin/site-text', { method: 'PUT', body: { lang: x.l, key: x.k, value: '' } }); FR.custom.text = r.text; FR.setCustom && FR.setCustom(x.l, x.k, null); FR.toast('Back to the original wording'); siteEd(); } catch (y) { FR.toast(y.message); } });
        };
        siteEd();
        let req2 = !!st.require2faStaff; $('#s2f').onclick = e => { req2 = !req2; e.currentTarget.setAttribute('aria-checked', req2); };
        const modeNow = () => (document.querySelector('input[name=smode]:checked') || {}).value || 'open';
        $('#sSave').onclick = async () => {
          const btn = $('#sSave'); btn.disabled = true;
          try { const r = await FR.api('/admin/settings', { method: 'PUT', body: { signupMode: modeNow(), require2faStaff: req2, banner: $('#sBan').value, contactEmail: $('#sMail').value.trim(), playUrl: $('#sPlay').value.trim(), appStoreUrl: $('#sIos').value.trim(), aiDailyPerUser: +$('#sDay').value, aiMonthlyTotal: +$('#sMon').value } }); FR.site.signup = r.settings.signup; FR.site.signupMode = r.settings.signupMode || (r.settings.signup ? 'open' : 'closed'); FR.site.playUrl = r.settings.playUrl || ''; FR.site.appStoreUrl = r.settings.appStoreUrl || ''; FR.site.banner = r.settings.banner; $('#sMsg').textContent = 'Saved.'; FR.toast('Settings saved', 'check'); }
          catch (x) { $('#sMsg').textContent = x.message; $('#sMsg').style.color = 'var(--rust)'; }
          btn.disabled = false;
        };
      },
      async health() {
        body().innerHTML = '<div class="empty" style="padding:28px">Checking</div>';
        let h; try { h = await FR.api('/admin/health'); } catch (x) { body().innerHTML = `<div class="empty"><b>Could not load</b>${esc(x.message)}</div>`; return; }
        const svc = [['Street map', h.services.streetMap, 'Set PMTILES_URL'], ['Satellite imagery', h.services.satellite, 'Set MAPTILER_KEY for sharper imagery'], ['3D terrain', h.services.terrain, 'Set TERRAIN_TILES_URL'], ['AI', h.services.ai, 'Set AI_API_KEY'], ['Photo storage', h.services.photoStorage, 'Not built yet. Needs the R2 keys']];
        const used = k => (h.ai.month.find(m => m.kind === k) || { requests: 0 }).requests;
        body().innerHTML = `<div class="kpis" style="margin-bottom:20px"><div class="kpi"><span>Logins</span><b class="num">${h.users.active}</b><small>${h.users.total} total</small></div><div class="kpi"><span>Waiting for approval</span><b class="num">${h.users.pending}</b></div><div class="kpi"><span>AI requests this month</span><b class="num">${used('report') + used('identify')}</b><small>cap ${h.ai.caps.monthly}</small></div><div class="kpi"><span>Server up for</span><b class="num">${h.uptimeMinutes}</b><small>minutes</small></div></div>
          <div class="panel"><h3>Connected services</h3><div class="svc">${svc.map(([n, ok, fix]) => `<div class="svc-r"><span class="svc-d ${ok ? 'ok' : ''}"></span><b>${n}</b><span class="small" style="color:var(--muted)">${ok ? 'Connected' : fix}</span></div>`).join('')}</div></div>
          <p class="small" style="color:var(--muted)">Database reachable. Server ${esc(h.node)}. AI provider: ${esc(h.ai.provider)}.</p>
          <div class="panel" id="iowP" style="margin-top:20px"></div>
          <div class="panel" id="smpP" style="margin-top:20px"></div>`;
        const iow = async () => {
          FR._featured = undefined; const f = await FR.loadFeatured(), el = $('#iowP'); if (!el) return;
          el.innerHTML = `<h3>Image of the week</h3>${f ? `<div class="iow-adm"><img src="${esc(FR.mediaURL(f.src))}" alt=""><div><b><i>${esc((FR.SPECIES[f.sp] || {}).name || f.code)}</i></b><span class="small">${esc(f.code)} · ${esc(f.district)} · by ${esc(f.by)}</span>
            <div class="row" style="gap:8px;margin-top:12px"><a class="btn btn-line btn-sm" href="#obs-${esc(f.code)}">${ic('cr', 2)}Open the record</a><button class="btn btn-line btn-sm" id="iowX">${ic('x', 2)}Stop showing it</button></div></div></div>`
            : `<p class="small" style="color:var(--muted);margin:0">None chosen. Open any verified find and press <b>Make this photo the image of the week</b> under its photos.</p>`}`;
          if ($('#iowX')) $('#iowX').onclick = async () => { try { await FR.api('/admin/featured', { method: 'PUT', body: { code: null } }); FR.toast('Image of the week removed'); iow(); } catch (x) { FR.toast(x.message); } };
        };
        const smp = async () => {
          const el = $('#smpP'); if (!el) return;
          let c; try { c = await FR.api('/admin/sample'); } catch (x) { el.innerHTML = `<h3>Sample data</h3><p class="small">${esc(x.message)}</p>`; return; }
          const on = c.users > 0;
          el.innerHTML = `<h3>Sample data</h3><p class="small" style="color:var(--muted);margin:0 0 16px">For testing. Adds ${on ? '' : '7 sample logins (6 recorders and a reviewer), 36 finds with photos across 20 places, and two conversations with the team. '}Everything it adds is tied to the sample logins, so removing it leaves real records alone.</p>
            ${on ? `<div class="kpis" style="margin-bottom:16px"><div class="kpi"><span>Sample logins</span><b class="num">${c.users}</b></div><div class="kpi"><span>Sample finds</span><b class="num">${c.records}</b></div><div class="kpi"><span>Photos</span><b class="num">${c.photos}</b></div><div class="kpi"><span>Conversations</span><b class="num">${c.conversations}</b></div></div>` : ''}
            <div class="row" style="gap:8px">${on ? `<button class="btn btn-line btn-sm danger" id="smpDel">${ic('trash', 2)}Remove all sample data</button>` : `<button class="btn btn-forest btn-sm" id="smpAdd">${ic('plus', 2)}Fill with sample data</button>`}</div><div id="smpOut"></div>`;
          if ($('#smpAdd')) $('#smpAdd').onclick = async e => {
            const b = e.currentTarget; b.disabled = true; b.innerHTML = `${ic('clock', 2)}Adding, about a minute`;
            try {
              const r = await FR.api('/admin/sample', { method: 'POST' }); await smp(); FR.loadObs && FR.loadObs();
              $('#smpOut').innerHTML = `<div class="smp-pw"><p class="small" style="margin:0 0 8px">Sign in as any sample login with this password. It is shown once.</p><code>${esc(r.password)}</code>
                <ul class="small">${r.logins.map(l => `<li>${esc(l.name)} · ${esc(l.email)} · ${l.role === 'reviewer' ? 'Reviewer' : 'Contributor'}</li>`).join('')}</ul></div>`;
            } catch (x) { b.disabled = false; b.innerHTML = `${ic('plus', 2)}Fill with sample data`; FR.toast(x.message); }
          };
          if ($('#smpDel')) $('#smpDel').onclick = () => FR.dialog(`<h3>Remove all sample data?</h3><p class="small">This deletes the ${c.users} sample logins, their ${c.records} finds and ${c.photos} photos, and their conversations. Real logins and records stay. This cannot be undone.</p><div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest danger" id="smpYes">Remove sample data</button></div>`, d => {
            d.querySelector('#smpYes').onclick = async () => { const y = d.querySelector('#smpYes'); y.disabled = true; try { await FR.api('/admin/sample', { method: 'DELETE' }); FR.closeDlg(); FR.toast('Sample data removed'); smp(); iow(); FR.loadObs && FR.loadObs(); } catch (x) { y.disabled = false; FR.toast(x.message); } };
          });
        };
        iow(); smp();
      }
    };
    $('#at').addEventListener('click', e => {
      const b = e.target.closest('.atab'); if (!b) return; const t = b.dataset.t;
      $$('#at .atab').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      $('#tabLogins').hidden = t !== 'logins'; $('#addU').hidden = t !== 'logins'; body().hidden = t === 'logins'; body().onclick = null;
      const TT = { logins: 'Users and logins', requests: 'Requests', activity: 'Activity', invites: 'Invites', species: 'Species', deleted: 'Removed finds', roles: 'Roles', emails: 'Email reports', settings: 'Settings', health: 'System' };
      const h = $('.staff-top h1'); if (h) h.textContent = TT[t] || 'Admin'; document.title = (TT[t] || 'Admin') + ' · ' + (FR.siteName || 'Fungal Roots Sri Lanka');
      if (t !== 'logins') tabs[t]();
    });
    load();
  };
})(window.FR);
