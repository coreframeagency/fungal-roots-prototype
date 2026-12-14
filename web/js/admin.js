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
      <div class="kpis" id="uk" style="margin-bottom:24px"></div>
      <div class="fbar"><div class="pills" id="uf">${[['all', 'All'], ['contributor', 'Contributors'], ['reviewer', 'Reviewers'], ['admin', 'Admins'], ['off', 'Turned off']].map(t => `<button class="pill${t[0] === filter ? ' on' : ''}" data-f="${t[0]}">${t[1]}</button>`).join('')}</div><div class="search" style="flex:1;min-width:200px">${ic('search')}<input id="uq" type="search" placeholder="Search name or email" aria-label="Search users"></div></div>
      <div class="qtable"><table><thead><tr><th>Person</th><th>Role</th><th class="hm">Status</th><th class="hm">Last sign-in</th><th class="hm">Created</th><th><span class="sr">Actions</span></th></tr></thead><tbody id="ub"><tr><td colspan="6"><div class="empty" style="padding:32px">Loading users</div></td></tr></tbody></table></div>
    </div></section>`;

    const load = async () => {
      try { users = (await FR.api('/admin/users')).users; draw(); }
      catch (x) { $('#ub').innerHTML = `<tr><td colspan="6"><div class="empty" style="padding:32px">${ic('alert')}<b>Users could not load</b>${esc(x.message)}</div></td></tr>`; }
    };
    const draw = () => {
      const count = k => users.filter(u => u.active && u.role === k).length;
      $('#uk').innerHTML = `<div class="kpi"><span>Active logins</span><b class="num">${users.filter(u => u.active).length}</b></div><div class="kpi"><span>Contributors</span><b class="num">${count('contributor')}</b></div><div class="kpi"><span>Reviewers</span><b class="num">${count('reviewer')}</b></div><div class="kpi"><span>Admins</span><b class="num">${count('admin')}</b></div><div class="kpi"><span>Waiting for first sign-in</span><b class="num">${users.filter(u => u.active && u.must_change_password).length}</b></div>`;
      const L = users.filter(u => (filter === 'all' || (filter === 'off' ? !u.active : u.active && u.role === filter)) && (!query || (u.name + ' ' + u.email).toLowerCase().includes(query)));
      $('#ub').innerHTML = L.length ? L.map(u => {
        const self = FR.me && u.id === FR.me.id;
        const status = !u.active ? '<span class="chip" style="background:rgba(19,32,25,.08)">Turned off</span>' : u.must_change_password ? '<span class="chip" style="background:rgba(208,148,47,.16);color:#7a5210">Temporary password</span>' : '<span class="chip" style="background:var(--sage-3);color:var(--moss)">Active</span>';
        return `<tr data-id="${u.id}"${u.active ? '' : ' class="off"'}>
          <td><div class="person"><i>${u.avatar ? `<img src="${esc(FR.avatarSrc(u))}" alt="">` : esc(FR.initials(u.name))}</i><span><b>${esc(u.name)}${self ? ' <span class="small" style="color:var(--muted)">(you)</span>' : ''}</b><small>${esc(u.email)}</small></span></div></td>
          <td><select class="rsel" data-act="role" aria-label="Role for ${esc(u.name)}"${self ? ' disabled title="You cannot change your own role"' : ''}>${Object.keys(ROLE).map(k => `<option value="${k}"${k === u.role ? ' selected' : ''}>${ROLE[k]}</option>`).join('')}</select></td>
          <td class="hm">${status}</td><td class="hm">${when(u.last_login_at)}</td><td class="hm">${when(u.created_at)}</td>
          <td><div class="row" style="justify-content:flex-end;gap:6px;flex-wrap:nowrap"><button class="btn btn-line btn-sm" data-act="reset">${ic('lock')}Reset password</button>${self ? '' : `<button class="btn btn-line btn-sm" data-act="toggle">${u.active ? 'Turn off' : 'Turn on'}</button>`}</div></td></tr>`;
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
      if (b.dataset.act === 'reset') {
        FR.dialog(`<h3>Reset password for ${esc(u.name)}?</h3><p class="small">A new temporary password replaces the current one and they are signed out on every device.</p><div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="rsY">Reset password</button></div>`,
          box => box.querySelector('#rsY').onclick = async () => {
            try { const r = await FR.api(`/admin/users/${u.id}/reset-password`, { method: 'POST' }); u.must_change_password = true; draw(); showPassword(u, r.temporaryPassword, true); }
            catch (x) { FR.closeDlg(); FR.toast(x.message, 'alert'); }
          });
      }
    });
    load();
  };
})(window.FR);
