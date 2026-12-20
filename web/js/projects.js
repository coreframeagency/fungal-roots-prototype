/* Fungal Roots — projects and forays: surveys, walks and long-running projects that group finds. */
(function (FR) {
  const { ic, esc, $, $$ } = FR, V = FR.views;
  const LIB = ['rainforest', 'forest-steps', 'land-knuckles', 'land-horton', 'monsoon-rain', 'stream', 'aerial-forest', 'moss', 'forest-floor', 'trunk-brackets', 'hands', 'spore-print'];
  const fmt = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const when = p => p.startsOn ? (p.endsOn && p.endsOn !== p.startsOn ? `${fmt(p.startsOn)} to ${fmt(p.endsOn)}` : fmt(p.startsOn)) : 'Ongoing';
  const ST = { open: ['Open', 'st-verified'], closed: ['Finished', 'st-draft'], draft: ['Draft', 'st-review'] };
  FR.openProjects = [];
  FR.loadOpenProjects = async () => { try { FR.openProjects = (await FR.api('/projects')).projects.filter(p => p.status === 'open'); } catch (e) { FR.openProjects = []; } return FR.openProjects; };
  const cover = p => FR.mediaURL ? (FR.mediaURL(p.cover) || FR.slotImg('project-cover', 'img/misty-field.jpg')) : (p.cover || 'img/misty-field.jpg');
  const card = p => `<a class="pcard" href="#project-${esc(p.id)}"><span class="ph"><img src="${esc(cover(p))}" alt="" loading="lazy"><span class="chip pk">${ic(p.kind === 'foray' ? 'pin' : 'flag', 2)}${p.kind === 'foray' ? 'Foray' : 'Project'}</span></span>
    <span class="pc-in"><span class="chip ${ST[p.status][1]}">${ST[p.status][0]}</span><b>${esc(p.title)}</b>${p.summary ? `<span class="small">${esc(p.summary)}</span>` : ''}<span class="meta"><span>${ic('cal')}${when(p)}</span>${p.district ? `<span>${ic('pin')}${esc(p.district)}</span>` : ''}<span>${ic('mush')}${p.records} find${p.records === 1 ? '' : 's'}</span></span></span></a>`;

  V.projects = async (app) => {
    FR.title = 'Projects';
    app.innerHTML = `<section class="page-top grain paper"><div class="wrap"><div class="shimmer" style="height:260px"></div></div></section>`;
    let L = []; try { L = (await FR.api('/projects')).projects; } catch (e) { }
    if (location.hash.slice(1) !== 'projects') return;
    const can = FR.can('projects');
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:32px"><div class="wrap">
      <div class="between"><h1 class="masthead" style="margin:0 0 12px">Projects</h1>${can ? `<button class="btn btn-ochre" id="npj">${ic('plus', 2)}New project</button>` : ''}</div>
      <p class="lede">Surveys, forays and long-running projects. Join one by recording your finds for it.</p></div></section>
      <section class="band tight"><div class="wrap">${L.length ? `<div class="pgrid">${L.map(card).join('')}</div>` : `<div class="empty" style="padding:48px">${ic('flag')}<b>No projects yet</b>${can ? 'Start one with New project.' : 'The team lists surveys and forays here.'}</div>`}</div></section>${FR.footer()}`;
    if ($('#npj')) $('#npj').onclick = () => editor(null);
  };

  V.project = async (app, id) => {
    app.innerHTML = `<section class="art-hero"><div class="in"><div class="shimmer" style="height:120px;max-width:640px"></div></div></section>`;
    let p; try { p = (await FR.api('/projects/' + encodeURIComponent(id))).project; } catch (e) { p = null; }
    if (location.hash.slice(1) !== 'project-' + id) return;
    if (!p) { FR.views.notfound(app); return; }
    FR.title = p.title;
    const finds = FR.allObs().filter(o => o.project && o.project.id === id);
    app.innerHTML = `<section class="art-hero" id="hero"><img src="${esc(cover(p))}" alt=""><div class="in"><span class="chip" style="background:var(--ochre);color:var(--ochre-ink)">${p.kind === 'foray' ? 'Foray' : 'Project'} · ${ST[p.status][0]}</span><h1 style="margin-top:16px">${esc(p.title)}</h1>${p.summary ? `<p class="dek">${esc(p.summary)}</p>` : ''}</div></section>
    <section class="band tight grain"><div class="wrap detail">
      <div>
        <div class="kpis" style="margin-bottom:24px"><div class="kpi"><span>Finds</span><b class="num">${p.records}</b></div><div class="kpi"><span>Expert verified</span><b class="num">${p.verified}</b></div><div class="kpi"><span>Recorders</span><b class="num">${p.people}</b></div></div>
        <dl class="facts"><div>${ic('cal')}<dt>When</dt><dd>${when(p)}</dd></div>${p.place || p.district ? `<div>${ic('pin')}<dt>Where</dt><dd>${esc([p.place, p.district && p.district + ' District'].filter(Boolean).join(', '))}</dd></div>` : ''}</dl>
        ${p.body ? `<div class="prose" style="margin-top:24px">${esc(p.body).split(/\n{2,}/).map(x => `<p class="nodc">${x.replace(/\n/g, '<br>')}</p>`).join('')}</div>` : ''}
        <div class="row" style="margin-top:24px;gap:8px">${p.status === 'open' ? `<button class="btn btn-ochre" id="pjRec">${ic('plus', 2)}Record a find for this project</button>` : ''}${FR.can('projects') ? `<button class="btn btn-line" id="pjEd">${ic('edit')}Edit project</button>` : ''}<button class="btn btn-line" id="pjSh">${ic('share')}Share</button></div>
        <h3 style="margin:40px 0 12px">Finds in this project</h3>
        ${finds.length ? `<div class="scroll-x pj-finds">${finds.map(FR.findCard).join('')}</div>` : `<div class="empty" style="padding:32px">${ic('mush')}<b>No finds yet</b>${p.status === 'open' ? 'Be the first to record one.' : ''}</div>`}
      </div>
      <aside><div class="side-card"><div class="fig" id="pjmap"></div><p class="small" style="margin:12px 0 0">${ic('info')} Public points are approximate (about 5 km).</p></div></aside>
    </div></section>${FR.footer()}`;
    FR.heroEl = $('#hero');
    FR.svgMap($('#pjmap'), { obs: finds, theme: 'dark', counts: FR.count(finds, 'district') });
    if ($('#pjRec')) $('#pjRec').onclick = () => { FR.recProject = id; if (FR.cur) FR.cur.projectId = id; location.hash = 'record'; };
    if ($('#pjEd')) $('#pjEd').onclick = () => editor(p);
    $('#pjSh').onclick = () => navigator.share ? navigator.share({ title: p.title, url: location.href }).catch(() => { }) : FR.copy(location.href, 'Link copied');
  };

  const slug = t => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'project';
  function editor(p) {
    const isNew = !p; p = p || { kind: 'project', status: 'open', cover: 'img/misty-field.jpg' };
    const dists = FR.districts.features.map(f => f.properties.name).sort();
    FR.dialog(`<h3>${isNew ? 'New project' : 'Edit project'}</h3>
      <div class="field" style="margin-top:12px"><label for="pjT">Title</label><input class="input" id="pjT" maxlength="120" value="${esc(p.title || '')}"></div>
      <div class="row" style="gap:12px;flex-wrap:wrap"><div class="field" style="flex:1;min-width:140px"><label for="pjK">Type</label><select id="pjK"><option value="project">Project (long-running)</option><option value="foray"${p.kind === 'foray' ? ' selected' : ''}>Foray (a walk or survey day)</option></select></div>
      <div class="field" style="flex:1;min-width:140px"><label for="pjS">Status</label><select id="pjS"><option value="open">Open: takes new finds</option><option value="closed"${p.status === 'closed' ? ' selected' : ''}>Finished</option><option value="draft"${p.status === 'draft' ? ' selected' : ''}>Draft: staff only</option></select></div></div>
      <div class="field"><label for="pjU">Summary (one line)</label><input class="input" id="pjU" maxlength="300" value="${esc(p.summary || '')}"></div>
      <div class="field"><label for="pjB">About this project</label><textarea class="input" id="pjB" rows="5" maxlength="5000">${esc(p.body || '')}</textarea></div>
      <div class="row" style="gap:12px;flex-wrap:wrap"><div class="field" style="flex:1;min-width:140px"><label for="pjA">Starts</label><input class="input" id="pjA" type="date" value="${esc(p.startsOn ? String(p.startsOn).slice(0, 10) : '')}"></div><div class="field" style="flex:1;min-width:140px"><label for="pjE">Ends</label><input class="input" id="pjE" type="date" value="${esc(p.endsOn ? String(p.endsOn).slice(0, 10) : '')}"></div></div>
      <div class="row" style="gap:12px;flex-wrap:wrap"><div class="field" style="flex:1;min-width:140px"><label for="pjD">District</label><select id="pjD"><option value="">Several or none</option>${dists.map(d => `<option${p.district === d ? ' selected' : ''}>${esc(d)}</option>`).join('')}</select></div><div class="field" style="flex:1;min-width:140px"><label for="pjP">Place</label><input class="input" id="pjP" maxlength="120" value="${esc(p.place || '')}"></div></div>
      <div class="field"><span class="lab">Cover photo</span><div class="pj-covers">${LIB.map(n => `<button type="button" data-c="img/${n}.jpg" aria-pressed="${p.cover === 'img/' + n + '.jpg'}"><img src="img/${n}.jpg" alt="" loading="lazy"></button>`).join('')}</div></div>
      <p class="small" id="pjErr" role="alert" style="color:var(--rust);min-height:20px;margin:0 0 8px"></p>
      <div class="row" style="justify-content:space-between;gap:8px">${isNew ? '<span></span>' : `<button class="btn btn-line" id="pjDel" style="color:var(--rust)">${ic('trash')}Delete</button>`}<span class="row" style="gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="pjGo">${isNew ? 'Create' : 'Save'}</button></span></div>`, box => {
      let cov = p.cover;
      $$('.pj-covers button', box).forEach(b => b.onclick = () => { cov = b.dataset.c; $$('.pj-covers button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); });
      box.querySelector('#pjT').focus();
      box.querySelector('#pjGo').onclick = async () => {
        const v = k => box.querySelector(k).value.trim(), title = v('#pjT');
        if (title.length < 2) { box.querySelector('#pjErr').textContent = 'Add a title.'; return; }
        let id = p.id || slug(title);
        try {
          if (isNew) { try { await FR.api('/projects/' + id); id += '-' + Math.random().toString(36).slice(2, 6); } catch (e) { } }
          await FR.api('/admin/projects/' + id, { method: 'PUT', body: { title, kind: v('#pjK'), status: v('#pjS'), summary: v('#pjU'), body: box.querySelector('#pjB').value, startsOn: v('#pjA') || null, endsOn: v('#pjE') || null, district: v('#pjD'), place: v('#pjP'), cover: cov } });
          FR.closeDlg(); FR.toast(isNew ? 'Project created' : 'Project saved', 'check'); FR.loadOpenProjects();
          if (location.hash.slice(1) === 'project-' + id) FR.route(); else location.hash = 'project-' + id;
        } catch (x) { box.querySelector('#pjErr').textContent = x.message; }
      };
      if (box.querySelector('#pjDel')) box.querySelector('#pjDel').onclick = async () => {
        if (!confirmDel) { confirmDel = true; box.querySelector('#pjDel').textContent = 'Tap again to delete'; return; }
        try { await FR.api('/admin/projects/' + p.id, { method: 'DELETE' }); FR.closeDlg(); FR.toast('Project deleted. Its finds stay on the map.', 'trash'); location.hash = 'projects'; } catch (x) { box.querySelector('#pjErr').textContent = x.message; }
      };
      let confirmDel = false;
    });
  }
})(window.FR);
