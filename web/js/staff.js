/* Fungal Roots — staff: review desk, research dashboard, report builder */
(function (FR) {
  const { ic, esc, $, $$ } = FR;
  const V = FR.views;
  const QSTATES = ['ai', 'review', 'evidence', 'duplicate'];
  const km = (a, b) => { const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const dupsOf = (o, all) => all.filter(x => x.id !== o.id && x.lat != null && km(o, x) < 1.5 && Math.abs(FR.parseD(x.date) - FR.parseD(o.date)) / 864e5 <= 3);
  const REASONS = ['Not a fungus', 'Photo too blurry to identify', 'Please add a photo of the underside', 'Please add a photo of where it grows', 'The pin is outside Sri Lanka', 'Duplicate of an earlier find'];
  const act = async (code, patch, done) => { try { const r = await FR.review(code, patch); if (done) done(r); return r; } catch (e) { FR.toast(e.message || 'That did not save. Try again.', 'alert'); return null; } };
  const staffHead = (title, kicker, extra) => `<div class="staff-top"><div><h1 style="font-size:clamp(36px,4.4vw,60px)">${title}</h1></div><div class="row">${extra || ''}<span class="who"><i>${FR.initials(FR.myName())}</i>${FR.esc(FR.myName())} · ${FR.isAdmin ? 'admin' : 'reviewer'}</span></div></div>`;

  /* ---------------- REVIEW QUEUE ---------------- */
  V.review = (app) => {
    if (!FR.need('review', app)) return;
    FR.title = 'Review queue';
    const all = FR.allObs();
    const meId = FR.me && FR.me.id;
    const groups = { need: all.filter(o => o.status === 'ai' || o.status === 'review'), mine: all.filter(o => (o.status === 'ai' || o.status === 'review') && o.assignedTo && o.assignedTo.id === meId), evidence: all.filter(o => o.status === 'evidence'), duplicate: all.filter(o => o.status === 'duplicate' || (QSTATES.includes(o.status) && dupsOf(o, all).length)), verified: all.filter(o => o.status === 'verified') };
    let g = FR.qTab || 'need', q = (FR.qDistrict || '').toLowerCase(), sort = 'new'; const qd = FR.qDistrict; FR.qDistrict = null;
    app.innerHTML = `<section class="page-top grain paper" style="min-height:100vh;padding-bottom:60px"><div class="wrap">
      ${staffHead('Review queue', 'Review desk')}
      <div class="kpis" style="margin-bottom:22px"><div class="kpi"><span>Needs review</span><b class="num">${groups.need.length}</b><small>${groups.need.filter(o => o.status === 'ai').length} with AI only</small></div><div class="kpi"><span>Evidence requested</span><b class="num">${groups.evidence.length}</b></div><div class="kpi"><span>Possible duplicates</span><b class="num">${groups.duplicate.length}</b></div><div class="kpi"><span>Verified</span><b class="num">${groups.verified.length}</b></div></div>
      <div class="fbar"><div class="pills" id="qg">${[['need', 'Needs review'], ['mine', `Assigned to me${groups.mine.length ? ' · ' + groups.mine.length : ''}`], ['evidence', 'Evidence requested'], ['duplicate', 'Duplicates'], ['verified', 'Verified']].map(t => `<button class="pill${t[0] === g ? ' on' : ''}" data-g="${t[0]}">${t[1]}</button>`).join('')}</div><div class="search" style="flex:1;min-width:200px">${ic('search')}<input id="qq" type="search" placeholder="Search ID, place, contributor" aria-label="Search queue" style="height:42px"></div><select id="qs" aria-label="Sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="trusted">Trusted contributors first</option><option value="conf">Weakest AI match first</option></select></div>
      <div class="bulk" id="bk" hidden role="region" aria-label="Bulk review"><b id="bkn"></b><select id="bkr" aria-label="Saved reason"><option value="">Saved reasons…</option>${REASONS.map(r => `<option>${esc(r)}</option>`).join('')}</select><input id="bkt" type="text" maxlength="300" placeholder="Note to the recorder" aria-label="Note to the recorder"><button class="btn btn-line btn-sm" data-bk="evidence">Ask for more photos</button><button class="btn btn-line btn-sm" data-bk="rejected">Not a fungus</button><button class="btn btn-line btn-sm" data-bk="review">Return to queue</button></div>
      <div class="qtable qtab"><table><thead><tr><th class="ck"><input type="checkbox" id="qall" aria-label="Select all shown"></th><th></th><th>Record</th><th>Location</th><th class="hm">Observed</th><th class="hm">Contributor</th><th class="hm">Photos</th><th>Status</th></tr></thead><tbody id="qb"></tbody></table></div>
    </div></section>`;
    const cr = { low: 0, moderate: 1, high: 2 };
    const picked = new Set(); let shown = [];
    const bar = () => { $('#bk').hidden = !picked.size; $('#bkn').textContent = picked.size + ' selected'; const all = $('#qall'); if (all) { all.checked = shown.length > 0 && shown.every(o => picked.has(o.id)); all.disabled = g === 'verified'; } };
    const draw = () => {
      let L = groups[g].filter(o => !q || [o.id, o.place, o.district, o.by, FR.aiName(o)].join(' ').toLowerCase().includes(q));
      L = L.slice().sort((a, b) => sort === 'trusted' ? (!!b.trusted - !!a.trusted) || b.date.localeCompare(a.date) : sort === 'old' ? a.date.localeCompare(b.date) : sort === 'conf' ? (cr[a.conf] || 0) - (cr[b.conf] || 0) : b.date.localeCompare(a.date));
      shown = g === 'verified' ? [] : L; for (const c of [...picked]) if (!L.some(o => o.id === c)) picked.delete(c);
      $('#qb').innerHTML = L.length ? L.map(o => { const d = dupsOf(o, all).length; return `<tr class="click" data-id="${o.id}" tabindex="0"><td class="ck">${g === 'verified' ? '' : `<input type="checkbox" data-ck="${o.id}" ${picked.has(o.id) ? 'checked' : ''} aria-label="Select ${o.id}">`}</td><td><span class="ph" style="display:block"><img src="${esc(FR.thumb(o))}" alt=""></span></td><td>${o.status === 'verified' ? `<i class="tx">${esc(FR.idName(o))}</i>` : o.ai && o.ai[0] ? `<i class="tx">${esc(FR.aiName(o))}</i><div class="meter ${o.conf || 'low'}"><i></i><i></i><i></i></div>` : `<b class="qid">${esc(o.id)}</b><div class="small">No AI suggestion</div>`}<div class="small qmeta">${FR.fmtD(o.date)} · ${esc(o.by)}</div>${o.trusted || o.assignedTo || o.project ? `<div class="qtags">${o.trusted ? `<span class="chip ub ok">${ic('shield', 2)}Trusted</span>` : ''}${o.assignedTo ? `<span class="chip ub">${ic('user', 2)}${o.assignedTo.id === meId ? 'You' : esc(o.assignedTo.name.split(' ')[0])}</span>` : ''}${o.project ? `<span class="chip ub">${ic('flag', 2)}${esc(o.project.title)}</span>` : ''}</div>` : ''}</td><td>${esc(o.place)}<div class="small">${esc(o.district)}${o.sensitive ? ' · ' + ic('lock').replace('<svg ', '<svg style="width:13px;height:13px;vertical-align:-2px" ') + ' hidden publicly' : ''}</div></td><td class="hm num">${FR.fmtD(o.date)}</td><td class="hm">${esc(o.by)}</td><td class="hm num">${FR.photos(o).length}</td><td>${FR.chip(o.status)}${d ? `<div class="small" style="margin-top:4px;color:#55406b">${ic('dup').replace('<svg ', '<svg style="width:13px;height:13px;vertical-align:-2px" ')} ${d} nearby</div>` : ''}</td></tr>`; }).join('') : `<tr><td colspan="7"><div class="empty">${ic('check')}<b>Queue clear</b>Nothing here right now.</div></td></tr>`;
      bar();
    };
    $('#qb').addEventListener('click', e => {
      const ck = e.target.closest('[data-ck]'); if (ck) { ck.checked ? picked.add(ck.dataset.ck) : picked.delete(ck.dataset.ck); bar(); return; }
      if (e.target.closest('.ck')) return;
      const tr = e.target.closest('tr[data-id]'); if (tr) location.hash = 'rv-' + tr.dataset.id; });
    $('#qall').onchange = e => { shown.forEach(o => e.target.checked ? picked.add(o.id) : picked.delete(o.id)); $$('#qb [data-ck]').forEach(c => c.checked = e.target.checked); bar(); };
    $('#bkr').onchange = e => { if (e.target.value) $('#bkt').value = e.target.value; };
    $('#bk').addEventListener('click', async e => {
      const b = e.target.closest('[data-bk]'); if (!b) return; const note = $('#bkt').value.trim();
      if (b.dataset.bk !== 'review' && !note) return FR.toast('Add a short note so the recorders know why', 'info');
      b.disabled = true;
      try { const r = await FR.api('/observations/bulk-review', { method: 'POST', body: { codes: [...picked], status: b.dataset.bk, note } }); await FR.loadObs(); FR.toast(r.done.length + ' updated' + (r.failed.length ? ', ' + r.failed.length + ' could not be changed' : ''), r.failed.length ? 'alert' : 'check'); FR.keepScroll = true; FR.route(); }
      catch (err) { b.disabled = false; FR.toast(err.message || 'Could not update those records', 'alert'); }
    });
    $('#qb').addEventListener('keydown', e => { const tr = e.target.closest('tr[data-id]'); if (tr && e.key === 'Enter') location.hash = 'rv-' + tr.dataset.id; });
    $$('#qg .pill').forEach(b => b.onclick = () => { g = FR.qTab = b.dataset.g; $$('#qg .pill').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    if (qd) { $('#qq').value = qd; FR.toast('Showing ' + qd + ' District', 'pin'); }
    $('#qq').oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
    $('#qs').onchange = e => { sort = e.target.value; draw(); };
    draw();
  };

  /* ---------------- REVIEW DETAIL ---------------- */
  V.rv = async (app, id) => {
    if (!FR.need('review', app)) return;
    const o = await FR.fetchObs(id); if (!o) { location.hash = 'review'; return; }
    if (location.hash.slice(1) !== 'rv-' + id) return;
    FR.title = 'Review ' + o.id;
    const all = FR.allObs(); const ph = FR.photos(o); const cands = (o.ai || []).filter(k => FR.SPECIES[k]);
    const near = dupsOf(o, all);
    let pi = 0, cmp = null, sel = o.status === 'verified' ? o.sp : (cands[0] || '');
    const stamp = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const audit = (o.events || []).map(e => ({ t: stamp(e.t), by: e.by, a: e.a }));
    const queue = all.filter(x => x.status === 'ai' || x.status === 'review'); const qi = queue.findIndex(x => x.id === o.id); const next = queue[qi + 1] || queue[0];
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:60px"><div class="wrap">
      <div class="row" style="justify-content:space-between;margin-bottom:16px"><a class="btn btn-line btn-sm" href="#review">${ic('al')}Queue</a><span class="row"><span class="small">${qi >= 0 ? (qi + 1) + ' of ' + queue.length + ' needing review' : ''}</span>${next && next.id !== o.id ? `<a class="btn btn-line btn-sm" href="#rv-${next.id}">Next ${ic('ar')}</a>` : ''}</span></div>
      <div class="row" style="margin-bottom:8px">${FR.chip(o.status)}<span class="small num">${o.id}</span>${o.sensitive ? `<span class="chip st-review">${ic('lock', 2)}Sensitive · hidden publicly</span>` : ''}</div>
      <h1 style="font-size:clamp(32px,4vw,52px);margin-bottom:22px"><span class="taxon">${esc(FR.dispName(o))}</span> <span class="small" style="font-family:var(--sans);font-size:15px">· ${esc(o.place)}, ${esc(o.district)}</span></h1>
      <div class="rv">
        <div>
          <div class="viewer" id="vw"></div>
          <div class="row" style="margin:12px 0 18px"><button class="btn btn-line btn-sm" id="cmpB" aria-pressed="false">${ic('dup')}Compare with library</button><span class="small kbd-tip">Tip: use ← → keys to switch photos</span></div>
          <div class="panel"><h3>Location ${ic('gps')}</h3><div class="loc-grid"><div class="fig" id="rmap" style="height:220px;border-radius:14px;overflow:hidden;background:var(--forest)"></div><dl class="facts" style="margin:0">
            <div>${ic('pin')}<dt>Exact</dt><dd class="num">${o.lat.toFixed(5)}, ${o.lon.toFixed(5)}</dd></div><div>${ic('gps')}<dt>Accuracy</dt><dd>${o.acc ? '±' + o.acc + ' m' : 'Manual pin'}</dd></div><div>${ic('tree')}<dt>Habitat</dt><dd>${esc(o.habitat)}</dd></div><div>${ic(FR.SUB_IC[o.substrate] || 'log')}<dt>Substrate</dt><dd>${esc(o.substrate)}</dd></div><div>${ic('user')}<dt>By</dt><dd>${esc(o.by)}</dd></div></dl></div>
            ${o.notes ? `<p style="margin:14px 0 0"><b>Contributor notes:</b> ${esc(o.notes)}</p>` : ''}</div>
          <div class="panel"><h3>Audit trail</h3><ul class="audit">${audit.map(a => `<li><time>${esc(a.t)}</time><span><b>${esc(a.by)}</b> — ${esc(a.a)}</span></li>`).join('')}</ul></div>
        </div>
        <div>
          <div class="panel" style="border-style:dashed;border-color:rgba(185,128,31,.5);background:#fdf6e6"><h3>AI suggestions <span class="chip st-ai">${ic('spark', 2)}Not verified</span></h3>
            <div style="display:grid;gap:8px" id="cl">${cands.map((k, i) => { const s = FR.SPECIES[k]; const ref = [s.ref].concat(s.imgs).filter(Boolean).map(x => 'img/' + x + '.jpg').find(x => !ph.some(p => p.src === x)); return `<div class="cand${i ? '' : ' top'}" style="grid-template-columns:56px minmax(0,1fr) auto"><span class="ph" style="width:56px;height:56px;display:grid;place-items:center;color:var(--moss)">${ref ? `<img src="${ref}" alt="">` : ic('mush')}</span><span><b style="font-size:18px">${esc(s.name)}</b><span class="meter ${i ? 'low' : (o.conf || 'low')}"><i></i><i></i><i></i></span></span><span class="row" style="gap:6px"><button class="btn btn-line btn-sm" data-cmp="${k}">Compare</button><button class="btn btn-forest btn-sm" data-use="${k}">Use</button></span></div>`; }).join('') || '<p class="small">No AI suggestion for this record.</p>'}</div></div>
          <div class="panel rv-meta"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Who reviews it</h3>${o.trusted ? `<span class="chip ub ok">${ic('shield', 2)}Trusted contributor</span>` : ''}</div>
            <div class="field" style="margin-top:12px"><label for="asg">Assigned to</label><div class="row" style="gap:8px;flex-wrap:nowrap"><select id="asg" style="flex:1;min-width:0"><option value="">Shared queue</option>${o.assignedTo ? `<option value="${esc(o.assignedTo.id)}" selected>${esc(o.assignedTo.name)}</option>` : ''}</select>${!o.assignedTo || o.assignedTo.id !== (FR.me && FR.me.id) ? '<button class="btn btn-line btn-sm" id="asMe">Take it</button>' : ''}</div></div>
            <div class="field" style="margin-bottom:0"><label for="prj">Project</label><select id="prj"><option value="">None</option>${o.project ? `<option value="${esc(o.project.id)}" selected>${esc(o.project.title)}</option>` : ''}</select></div></div>
          <div class="panel"><h3>Expert decision</h3>
            <div class="field"><label for="tx">${ic('mush')}Taxon</label><select id="tx"><option value="" ${sel ? '' : 'selected'}>Choose a genus…</option>${FR.speciesKeys().map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(FR.SPECIES[k].name)}</option>`).join('')}</select></div>
            <div class="field"><span class="lab">${ic('shield')}Certainty</span><div class="choice" id="cert"><button aria-pressed="true" data-c="Confirmed">Confirmed</button><button aria-pressed="false" data-c="Probable">Probable</button><button aria-pressed="false" data-c="Genus only">Genus only</button></div></div>
            <div class="field"><label for="rn">${ic('edit')}Reviewer note</label><textarea class="input" id="rn" style="min-height:80px" placeholder="Visible features, reasoning, anything for the contributor"></textarea></div>
            <label class="check-row"><input type="checkbox" id="rStand"${o.standout ? ' checked' : ''}><span><b>Standout photo</b><small>When you verify, the recorder's field card gets a special finish.</small></span></label>
            <div style="display:grid;gap:8px"><button class="btn btn-ochre btn-block" id="vf">${ic('shield', 2)}Verify identification</button>
            <div class="rv-acts"><button class="btn btn-line" id="ev">${ic('camera')}Ask for photos</button><button class="btn btn-line" id="ask">${ic('info')}Ask a question</button><button class="btn btn-line" id="dp">${ic('dup')}Duplicate${near.length ? ` (${near.length})` : ''}</button><button class="btn btn-line" id="rj">${ic('x')}Not a fungus</button></div></div>
            <p class="small" style="margin:12px 0 0">Verification is recorded as ${FR.esc(FR.myName())}, with time and any change from the AI suggestion.</p>
          </div>
        </div>
      </div></div></section>`;
    const vw = $('#vw');
    const drawV = () => {
      if (cmp) { const s = FR.SPECIES[cmp]; const ref = [s.ref].concat(s.imgs).filter(Boolean).map(x => 'img/' + x + '.jpg').find(x => !ph.some(p => p.src === x)); vw.innerHTML = `<div class="cmp"><figure><img src="${esc(ph[pi].src)}" alt="Submitted photo"><figcaption class="glass-d">Submitted · ${esc(ph[pi].label)}</figcaption></figure><figure>${ref ? `<img src="${ref}" alt="Library reference">` : `<div style="height:100%;display:grid;place-items:center;text-align:center;color:rgba(246,241,230,.7);padding:20px;font-size:14px">No other reference photo of ${esc(s.name)} in the library yet</div>`}<figcaption class="glass-d">Library · ${esc(s.name)}</figcaption></figure></div>`; }
      else vw.innerHTML = `<figure class="main" style="margin:0"><img src="${esc(ph[pi].src)}" alt="${esc(ph[pi].label)} photo"><figcaption class="glass-d">${esc(ph[pi].label)} · ${pi + 1}/${ph.length}</figcaption></figure>`;
      if (ph.length > 1) vw.insertAdjacentHTML('beforeend', `<div class="strip">${ph.map((p, i) => `<button data-p="${i}" aria-current="${i === pi}" aria-label="Photo ${i + 1}"><img src="${esc(p.src)}" alt=""></button>`).join('')}</div>`);
      $$('[data-p]', vw).forEach(b => b.onclick = () => { pi = +b.dataset.p; drawV(); });
    };
    drawV();
    const keyH = e => { if (e.target.closest('input,textarea,select')) return; if (e.key === 'ArrowRight') { pi = (pi + 1) % ph.length; drawV(); } if (e.key === 'ArrowLeft') { pi = (pi - 1 + ph.length) % ph.length; drawV(); } };
    document.addEventListener('keydown', keyH); FR.cleanup.push(() => document.removeEventListener('keydown', keyH));
    $('#cmpB').onclick = e => { cmp = cmp ? null : $('#tx').value; e.currentTarget.setAttribute('aria-pressed', !!cmp); e.currentTarget.innerHTML = ic('dup') + (cmp ? 'Close comparison' : 'Compare with library'); drawV(); };
    $$('[data-cmp]').forEach(b => b.onclick = () => { cmp = b.dataset.cmp; $('#cmpB').innerHTML = ic('dup') + 'Close comparison'; drawV(); vw.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    $$('[data-use]').forEach(b => b.onclick = () => { $('#tx').value = b.dataset.use; FR.toast('Taxon set to ' + FR.SPECIES[b.dataset.use].name, 'check'); });
    let cert = 'Confirmed';
    $$('#cert button').forEach(b => b.onclick = () => { cert = b.dataset.c; $$('#cert button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    FR.svgMap($('#rmap'), { obs: [], pins: false, theme: 'dark', focus: [o.lat, o.lon], focusSpan: 30, point: [o.lat, o.lon] });
    $('#vf').onclick = async () => {
      const tx = $('#tx').value; if (!tx) return FR.toast('Choose the genus first', 'info');
      const btn = $('#vf'); btn.disabled = true;
      const r = await act(o.id, { status: 'verified', sp: tx, certainty: cert, note: $('#rn').value, standout: !!($('#rStand') && $('#rStand').checked) }, () => { FR.toast('Verified · recorded as ' + FR.myName(), 'shield'); location.hash = next && next.id !== o.id ? 'rv-' + next.id : 'review'; });
      if (!r) btn.disabled = false;
    };
    // assignment and project: lists load after the screen is drawn
    (async () => {
      try { const rv = (await FR.api('/reviewers')).reviewers; const sel = $('#asg'); if (!sel) return; sel.innerHTML = '<option value="">Shared queue</option>' + rv.map(r => `<option value="${esc(r.id)}"${o.assignedTo && o.assignedTo.id === r.id ? ' selected' : ''}>${esc(r.name)}${FR.me && r.id === FR.me.id ? ' (you)' : ''}</option>`).join(''); } catch (e) { }
      try { const pj = (await FR.api('/projects')).projects; const sel = $('#prj'); if (!sel) return; sel.innerHTML = '<option value="">None</option>' + pj.map(p => `<option value="${esc(p.id)}"${o.project && o.project.id === p.id ? ' selected' : ''}>${esc(p.title)}${p.status === 'closed' ? ' (closed)' : ''}</option>`).join(''); } catch (e) { }
    })();
    const assign = async uid => { try { const r = await FR.api('/observations/' + encodeURIComponent(o.id) + '/assign', { method: 'POST', body: { userId: uid } }); o.assignedTo = r.assignedTo; FR.toast(r.assignedTo ? 'Assigned to ' + r.assignedTo.name : 'Back in the shared queue', 'check'); if ($('#asMe') && r.assignedTo && FR.me && r.assignedTo.id === FR.me.id) $('#asMe').remove(); $('#asg').value = uid === 'me' ? FR.me.id : (uid || ''); } catch (x) { FR.toast(x.message, 'alert'); } };
    $('#asg').onchange = e => assign(e.target.value || null);
    if ($('#asMe')) $('#asMe').onclick = () => assign('me');
    $('#prj').onchange = async e => { try { await FR.api('/observations/' + encodeURIComponent(o.id) + '/project', { method: 'POST', body: { projectId: e.target.value || null } }); FR.toast(e.target.value ? 'Added to the project' : 'Removed from the project', 'check'); } catch (x) { FR.toast(x.message, 'alert'); } };
    $('#ev').onclick = () => FR.dialog(`<h3>Request more evidence</h3><p class="small">The contributor sees this on their find.</p><div style="display:grid;gap:10px;margin:14px 0">${['A clear photo of the underside', 'A photo with a coin or ruler for scale', 'A habitat photo showing what it grows on', 'A spore print'].map((t, i) => `<label class="check"><input type="checkbox" value="${esc(t)}" ${i ? '' : 'checked'}><span>${esc(t)}</span></label>`).join('')}</div><textarea class="input" id="evm" style="min-height:70px" placeholder="Optional message"></textarea><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="evs">${ic('mail')}Send request</button></div>`, box => {
      box.querySelector('#evs').onclick = async () => { const items = $$('input:checked', box).map(i => i.value); const note = ((items.length ? 'Please add: ' + items.join('; ').toLowerCase() + '.' : '') + ($('#evm').value ? ' ' + $('#evm').value : '')).trim() || 'More photos requested.'; const r = await act(o.id, { status: 'evidence', note }); if (r) { FR.closeDlg(); FR.toast('Request sent to ' + o.by, 'mail'); FR.route(); } };
    });
    const noteDlg = (title, help, status, ph, toast) => FR.dialog(`<h3>${title}</h3><p class="small">${help}</p><textarea class="input" id="qn" style="min-height:90px;margin-top:12px" placeholder="${ph}" maxlength="600"></textarea><p class="small" id="qe" role="alert" style="color:var(--rust);min-height:20px;margin:6px 0"></p><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn btn-line" data-close>Cancel</button><button class="btn ${status === 'rejected' ? 'btn-rust' : 'btn-forest'}" id="qs">${title}</button></div>`, box => {
      box.querySelector('#qn').focus();
      box.querySelector('#qs').onclick = async () => { const note = box.querySelector('#qn').value.trim(); if (!note) { box.querySelector('#qe').textContent = 'Add a short note so the recorder knows why.'; return; } const r = await act(o.id, { status, note }); if (r) { FR.closeDlg(); FR.toast(toast, 'check'); location.hash = next && next.id !== o.id ? 'rv-' + next.id : 'review'; } };
    });
    $('#ask').onclick = () => noteDlg('Ask a question', 'The recorder sees your question on their find and can answer it.', 'needs_info', 'e.g. What was it growing on? Did it smell?', 'Question sent to ' + o.by);
    $('#rj').onclick = () => noteDlg('Not a fungus', 'The record leaves the public map. The recorder sees your note.', 'rejected', 'e.g. This is a lichen: no fruiting body.', 'Marked not a fungus');
    $('#dp').onclick = () => {
      const pool = near.length ? near : all.filter(x => x.id !== o.id && x.lat != null && km(o, x) < 25).slice(0, 5);
      FR.dialog(`<h3>Flag as duplicate</h3><p class="small">${near.length ? 'Records within 1.5 km and 3 days of this one:' : 'No close matches. Nearby records within 25 km:'}</p><div style="display:grid;gap:8px;margin:14px 0">${pool.length ? pool.map(x => `<label class="oc" style="grid-template-columns:28px 64px minmax(0,1fr)"><input type="radio" name="dup" value="${x.id}" style="width:20px;height:20px;accent-color:var(--forest)"><span class="ph" style="width:64px;height:64px"><img src="${esc(FR.thumb(x))}" alt=""></span><span><b style="font-size:17px">${esc(FR.dispName(x))}</b><span class="meta"><span>${x.id}</span><span>${FR.fmtShort(x.date)} ${x.date.slice(0, 4)}</span><span>${km(o, x).toFixed(2)} km away</span><span>${esc(x.by)}</span></span></span></label>`).join('') : '<p class="small">No records nearby.</p>'}</div><div class="row" style="justify-content:flex-end"><button class="btn btn-line" data-close>Cancel</button><button class="btn btn-forest" id="dps">${ic('dup')}Flag duplicate</button></div>`, box => {
        box.querySelector('#dps').onclick = async () => { const r = box.querySelector('input[name=dup]:checked'); if (!r) return FR.toast('Choose the original record first', 'info'); const res = await act(o.id, { status: 'duplicate', dupOf: r.value }); if (res) { FR.closeDlg(); FR.toast('Flagged as duplicate of ' + r.value, 'dup'); FR.route(); } };
      });
    };
  };

  /* ---------------- shared aggregation ---------------- */
  const NOW = new Date(), Y1 = NOW.getFullYear(), Y0 = Y1 - 1;
  const MONTHS = []; for (let i = 11; i >= 0; i--) { const t = new Date(NOW.getFullYear(), NOW.getMonth() - i, 1); MONTHS.push(t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0')); }
  const CUT12 = MONTHS[0] + '-01';
  const applyF = (all, f) => all.filter(o => {
    if (/^\d{4}$/.test(f.period)) { if (o.date.slice(0, 4) !== f.period) return false; }
    if (f.period === '12m' && o.date < CUT12) return false;
    if (f.district && o.district !== f.district) return false;
    if (f.habitat && o.habitat !== f.habitat) return false;
    if (f.src === 'verified' && o.status !== 'verified') return false;
    if (f.src === 'ai' && o.status === 'verified') return false;
    if (f.status && f.status.length && !f.status.includes(o.status)) return false;
    return true;
  });
  const taxa = L => { const t = {}; L.forEach(o => { if (o.status === 'verified') { (t[o.sp] = t[o.sp] || { v: 0, a: 0, d: new Set() }).v++; t[o.sp].d.add(o.district); } else if (o.ai && o.ai[0]) { (t[o.ai[0]] = t[o.ai[0]] || { v: 0, a: 0, d: new Set() }).a++; } }); return Object.entries(t).sort((a, b) => b[1].v - a[1].v || b[1].a - a[1].a); };
  const drawMonthly = (el, L) => {
    const draw = () => {
      const W = el.clientWidth, H = el.clientHeight; if (!W) return;
      const v = MONTHS.map(m => L.filter(o => o.status === 'verified' && o.date.startsWith(m)).length), u = MONTHS.map(m => L.filter(o => o.status !== 'verified' && o.date.startsWith(m)).length);
      const mx = Math.max(2, ...v.map((x, i) => x + u[i])); const pl = 28, pb = 26, pt = 8; const bw = (W - pl) / MONTHS.length; const sy = (H - pb - pt) / mx;
      let s = ''; for (let g = 0; g <= mx; g += Math.max(1, Math.ceil(mx / 4))) { const y = H - pb - g * sy; s += `<line x1="${pl}" x2="${W}" y1="${y}" y2="${y}" stroke="rgba(19,32,25,.1)"/><text x="${pl - 8}" y="${y + 4}" text-anchor="end" font-size="12" fill="#5f6b62">${g}</text>`; }
      MONTHS.forEach((m, i) => { const x = pl + i * bw + bw * .18, w = bw * .64; const hv = v[i] * sy, hu = u[i] * sy; s += `<rect x="${x}" y="${H - pb - hv}" width="${w}" height="${hv}" rx="2" fill="#1f4a35"><title>${m}: ${v[i]} verified</title></rect><rect x="${x}" y="${H - pb - hv - hu}" width="${w}" height="${hu}" rx="2" fill="url(#hatch)"><title>${m}: ${u[i]} not yet verified</title></rect>`; if ((i % (W < 520 ? 6 : 3)) === 0) s += `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="#5f6b62">${FR.MON[+m.slice(5) - 1]} ${m.slice(2, 4)}</text>`; });
      el.innerHTML = `<svg role="img" aria-label="Records per month"><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#e9c98a"/><rect width="3" height="6" fill="#e7ad4b"/></pattern></defs>${s}</svg>`;
    };
    const ro = new ResizeObserver(draw); ro.observe(el); FR.cleanup.push(() => ro.disconnect()); draw();
  };
  const barRows = (obj, total, both) => { const rows = Object.entries(obj).sort((a, b) => (b[1].v + b[1].u) - (a[1].v + a[1].u)); const mx = Math.max(1, ...rows.map(r => r[1].v + r[1].u)); return rows.map(([k, c]) => `<div class="bar"><span>${esc(k)}</span><span class="tr"><i class="v" style="width:${c.v / mx * 100}%"></i><i class="u" style="width:${c.u / mx * 100}%"></i></span><b>${c.v + c.u}</b></div>`).join(''); };
  const split = (L, k) => { const r = {}; L.forEach(o => { const x = r[o[k]] = r[o[k]] || { v: 0, u: 0 }; o.status === 'verified' ? x.v++ : x.u++; }); return r; };

  /* ---------------- DASHBOARD ---------------- */
  V.dashboard = (app) => {
    if (!FR.need('reports', app)) return;
    FR.title = 'Research dashboard';
    const all = FR.allObs(); const f = FR.dashF || (FR.dashF = { period: '', district: '', src: '', habitat: '' });
    const dn = FR.districts.features.map(x => x.properties.name).sort();
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:60px"><div class="wrap">
      ${staffHead('Research dashboard', 'Research portal', `<a class="btn btn-forest btn-sm" href="#reports">${ic('file')}Build a report</a>`)}
      <div class="fbar" id="df">
        <select id="dP" aria-label="Period"><option value="">All time</option><option value="12m">Last 12 months</option><option value="${Y1}">${Y1}</option><option value="${Y0}">${Y0}</option></select>
        <select id="dD" aria-label="District"><option value="">All districts</option>${dn.map(n => `<option>${esc(n)}</option>`).join('')}</select>
        <select id="dH" aria-label="Habitat"><option value="">All habitats</option>${FR.HABITATS.map(h => `<option>${esc(h)}</option>`).join('')}</select>
        <div class="seg" role="group" aria-label="Identification source" id="dS"><button aria-pressed="true" data-s="">All records</button><button aria-pressed="false" data-s="verified">${ic('shield')}Expert verified</button><button aria-pressed="false" data-s="ai">${ic('spark')}Not yet verified</button></div>
      </div>
      <div id="dbody"></div>
    </div></section>`;
    $('#dP').value = f.period; $('#dD').value = f.district; $('#dH').value = f.habitat; $$('#dS button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === f.src));
    let map = null, layer = null;
    const body = () => {
      const L = applyF(all, f); const ver = L.filter(o => o.status === 'verified'); const pend = L.filter(o => o.status !== 'verified');
      const cov = new Set(L.map(o => o.district)); const gaps = dn.filter(n => !cov.has(n));
      const T = taxa(L);
      const stc = k => L.filter(o => o.status === k).length;
      const pct = L.length ? Math.round(ver.length / L.length * 100) : 0;
      $('#dbody').innerHTML = `
      <h2 style="font-size:clamp(24px,2.6vw,36px);margin:16px 0 32px;max-width:30ch;line-height:1.15">${L.length ? `${pct}% of ${L.length} records are expert verified; ${gaps.length} district${gaps.length === 1 ? ' has' : 's have'} none yet.` : 'No records match these filters.'}</h2>
      <div class="kpis" style="margin-bottom:16px"><div class="kpi"><span>Records</span><b class="num">${L.length}</b></div><div class="kpi"><span>Expert verified</span><b class="num">${ver.length}</b><small>${pct}%</small></div><div class="kpi"><span>Not yet verified</span><b class="num">${pend.length}</b><small>${stc('ai')} AI-only · ${stc('evidence')} need photos</small></div><div class="kpi"><span>Districts covered</span><b class="num">${cov.size}<span style="font-size:.5em;opacity:.5">/25</span></b></div><div class="kpi"><span>Verified genera</span><b class="num">${new Set(ver.map(o => o.sp)).size}</b></div></div>
      <div class="dash">
        <div class="dcard e"><h3>Records over time</h3><div class="sub">Per month. AI suggestions are not counted as identifications.</div><div class="fig" id="ch1"></div><div class="lg"><span><i style="background:#1f4a35"></i>Expert verified</span><span><i style="background:repeating-linear-gradient(135deg,#e7ad4b 0 3px,#e9c98a 3px 6px)"></i>Not yet verified</span></div></div>
        <div class="dcard t"><h3>Review progress</h3><div class="sub">Where records sit in the pipeline.</div>
          <div style="display:flex;height:20px;border-radius:10px;overflow:hidden;margin:18px 0 16px">${['verified', 'review', 'ai', 'evidence', 'duplicate'].map(k => { const n = stc(k); return n ? `<i title="${FR.STATUS[k].t}: ${n}" style="flex:${n};background:${FR.STATUS[k].col}"></i>` : ''; }).join('')}</div>
          <div class="bars">${['verified', 'review', 'ai', 'evidence', 'duplicate'].map(k => `<div class="bar" style="grid-template-columns:minmax(0,1fr) 40px"><span style="display:flex;gap:8px;align-items:center"><i style="width:10px;height:10px;border-radius:50%;background:${FR.STATUS[k].col}"></i>${FR.STATUS[k].t}</span><b>${stc(k)}</b></div>`).join('')}</div></div>
        <div class="dcard e"><div class="row" style="justify-content:space-between"><div><h3>Geographic coverage</h3><div class="sub" style="margin:0">District height = records. Drag to tilt.</div></div>
          <div class="pills" id="ml"><button class="pill on" data-m="ext">${ic('cube')}3D</button><button class="pill on" data-m="pts">${ic('pin')}Points</button><button class="pill" data-m="heat">${ic('heat')}Density</button><button class="pill" data-m="rings">${ic('target')}Review rings</button></div></div>
          <div class="fig tall" id="dmap" style="margin-top:14px"></div></div>
        <div class="dcard t"><h3>By district</h3><div class="sub">Records per district, verified first.</div><div class="bars" style="max-height:420px;overflow:auto">${barRows(split(L, 'district'))}</div>
          <div style="margin-top:14px"><b style="font-size:14px">Coverage gaps</b><div class="gap-list">${gaps.map(g => `<span>${esc(g)}</span>`).join('') || '<span style="background:#dcebdc;color:#1f5435">None</span>'}</div></div></div>
        <div class="dcard"><h3>Substrate</h3><div class="sub">What finds were growing on.</div><div class="bars">${barRows(split(L, 'substrate'))}</div></div>
        <div class="dcard"><h3>Habitat</h3><div class="sub">Where finds were made.</div><div class="bars">${barRows(split(L, 'habitat'))}</div></div>
        <div class="dcard w"><h3>Taxa</h3><div class="sub">Expert identifications and AI suggestions are kept in separate columns.</div>
          <div class="scroll"><table><thead><tr><th>Taxon</th><th class="r">Expert verified</th><th class="r">AI-suggested, unverified</th><th class="r">Districts (verified)</th></tr></thead><tbody>${T.map(([k, c]) => `<tr><td><i class="tx">${esc(FR.SPECIES[k].name)}</i></td><td class="r num">${c.v}</td><td class="r num" style="color:#7a5210">${c.a}</td><td class="r num">${c.d.size}</td></tr>`).join('')}</tbody></table></div></div>
      </div>
      <div class="notice" style="margin-top:16px">${ic('info')}Filters update every chart and map layer. Exports live in the report builder.</div>`;
      drawMonthly($('#ch1'), L);
      if (map) { try { map.remove(); } catch (e) { } map = null; }
      FR.glMap($('#dmap'), { theme: 'paper', pad: 20 }).then(m => {
        if (!$('#dmap')) { if (m) m.remove(); return; }
        if (!m) { FR.svgMap($('#dmap'), { obs: L, theme: 'dark', counts: FR.count(L, 'district') }); return; }
        map = m; FR.cleanup.push(() => { try { m.remove(); } catch (e) { } });
        layer = FR.obsLayer(m, {}); layer.set(L); const rg = FR.ringLayer(m); FR.setCounts(m, FR.count(L, 'district'));
        m.setLayoutProperty('ext', 'visibility', 'visible'); m.easeTo({ pitch: 52, bearing: -16, duration: 1400 });
        $$('#ml .pill').forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); const k = b.dataset.m; if (k === 'ext') { m.setLayoutProperty('ext', 'visibility', on ? 'visible' : 'none'); m.easeTo({ pitch: on ? 52 : 0, duration: 800 }); } if (k === 'pts') layer.hide(!on); if (k === 'heat') layer.density(on); if (k === 'rings') rg.set(L, on); });
      });
    };
    $('#dP').onchange = e => { f.period = e.target.value; body(); };
    $('#dD').onchange = e => { f.district = e.target.value; body(); };
    $('#dH').onchange = e => { f.habitat = e.target.value; body(); };
    $$('#dS button').forEach(b => b.onclick = () => { f.src = b.dataset.s; $$('#dS button').forEach(x => x.setAttribute('aria-pressed', x === b)); body(); });
    body();
  };

  /* ---------------- REPORT BUILDER ---------------- */
  const csvOf = L => { const cols = ['id', 'date', 'district', 'province', 'place', 'lat', 'lon', 'public_lat', 'public_lon', 'gps_accuracy_m', 'habitat', 'substrate', 'status', 'expert_taxon', 'ai_top_suggestion', 'ai_confidence', 'reviewer', 'contributor', 'location_hidden']; const q = v => { let s = String(v == null ? '' : v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return cols.join(',') + '\n' + L.map(o => { const p = FR.pubLL(o); return [o.id, o.date, o.district, FR.PROVINCE[o.district] || '', o.place, o.lat, o.lon, p[0], p[1], o.acc || '', o.habitat, o.substrate, o.status, o.status === 'verified' ? FR.idName(o) : '', FR.aiName(o), o.conf || '', o.rev || '', o.by, FR.exactPublic(o) ? 'no' : 'yes'].map(q).join(','); }).join('\n'); };
  const geoOf = L => JSON.stringify({ type: 'FeatureCollection', name: 'fungal_roots', features: L.map(o => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [o.lon, o.lat] }, properties: { id: o.id, date: o.date, district: o.district, status: o.status, expert_taxon: o.status === 'verified' ? FR.idName(o) : null, ai_suggestion: FR.aiName(o), ai_confidence: o.conf || null, habitat: o.habitat, substrate: o.substrate, gps_accuracy_m: o.acc || null, location_hidden: !FR.exactPublic(o) } })) });
  // Darwin Core occurrence table for GBIF and other biodiversity databases. Verified records only: AI suggestions are not identifications.
  const dwcOf = L => {
    const cols = ['occurrenceID', 'basisOfRecord', 'institutionCode', 'eventDate', 'country', 'countryCode', 'stateProvince', 'county', 'locality', 'habitat', 'decimalLatitude', 'decimalLongitude', 'geodeticDatum', 'coordinateUncertaintyInMeters', 'kingdom', 'scientificName', 'taxonRank', 'identificationVerificationStatus', 'identificationRemarks', 'recordedBy', 'identifiedBy', 'occurrenceRemarks', 'associatedMedia', 'informationWithheld'];
    const q = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const origin = location.origin;
    const rows = L.filter(o => o.status === 'verified').map(o => {
      const sp = FR.SPECIES[o.sp] || {}; const name = (sp.name || o.sp || '').replace(/ sp\.$/, '');
      return [origin + '/#obs-' + o.id, 'HumanObservation', 'Fungal Roots Sri Lanka', o.date, 'Sri Lanka', 'LK', FR.PROVINCE[o.district] || '', o.district ? o.district + ' District' : '', o.place, [o.habitat, o.substrate && 'on ' + o.substrate.toLowerCase()].filter(Boolean).join(', '),
        o.lat, o.lon, 'WGS84', o.acc || '', 'Fungi', name, / /.test(name) ? 'species' : 'genus', 'verified by expert review of photographs', 'Identified from photographs only; no specimen collected.', o.by, o.rev || 'Fungal Roots review team', o.notes,
        FR.photos(o).map(p => new URL(p.src, origin).href).join(' | '), o.sensitive ? 'Exact location withheld from the public: sensitive taxon.' : ''].map(q).join(',');
    });
    return cols.join(',') + '\n' + rows.join('\n');
  };
  const GROUP_LBL = { district: 'district', province: 'province', status: 'status', habitat: 'habitat', substrate: 'substrate', month: 'month', taxon: 'expert-verified taxon' };
  const breakdown = (L, g) => {
    const key = o => g === 'district' ? o.district : g === 'province' ? (FR.PROVINCE[o.district] || 'Unknown') : g === 'status' ? (FR.STATUS[o.status] || {}).t : g === 'habitat' ? o.habitat : g === 'substrate' ? o.substrate : g === 'month' ? o.date.slice(0, 7) : g === 'taxon' ? (o.status === 'verified' ? FR.idName(o) : null) : null;
    const m = {}; L.forEach(o => { const k = key(o); if (k) m[k] = (m[k] || 0) + 1; });
    let rows = Object.entries(m); rows = g === 'month' ? rows.sort((a, b) => a[0] < b[0] ? -1 : 1) : rows.sort((a, b) => b[1] - a[1]);
    const mx = Math.max(1, ...rows.map(r => r[1]));
    if (!rows.length) return `<h2>Records by ${GROUP_LBL[g]}</h2><p class="small">No records match this scope.</p>`;
    return `<h2>Records by ${GROUP_LBL[g]}</h2><div class="bars">${rows.map(([k, n]) => `<div class="bar"><span>${esc(g === 'month' ? FR.MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4) : k)}</span><i style="--w:${(n / mx * 100).toFixed(1)}%"></i><b class="num">${n}</b></div>`).join('')}</div>${g === 'taxon' ? '<p class="small">Only expert-verified records are counted here. AI suggestions are never counted as identifications.</p>' : ''}`;
  };
  V.reports = (app) => {
    if (!FR.need('reports', app)) return;
    FR.title = 'Report builder';
    const all = FR.allObs(); const dn = FR.districts.features.map(x => x.properties.name).sort();
    const R = FR.repF || (FR.repF = { title: 'Fungal records summary', period: '', district: '', status: ['verified', 'review', 'ai', 'evidence'], group: 'none', sec: { map: true, district: true, taxa: true, method: true } });
    app.innerHTML = `<section class="page-top grain paper" style="padding-bottom:60px"><div class="wrap">
      ${staffHead('Report builder', 'Research portal', `<a class="btn btn-line btn-sm" href="#dashboard">${ic('chart')}Dashboard</a>`)}
      <div class="rep">
        <div>
          <div class="panel ask" id="askP"><h3>${ic('spark', 2)}Ask for a report</h3>
            <p class="small" style="margin:0 0 10px">Say what you need in a sentence. The scope below is set for you, and you can change anything.</p>
            <textarea class="input" id="ask" rows="3" maxlength="400" placeholder="e.g. Verified finds in Kandy and Matale over the last 12 months, by habitat" aria-label="Describe the report"></textarea>
            <div class="ask-ex" id="askEx">${['Verified records in Central Province by month', 'Unverified finds in ' + Y1 + ' by district', 'Records on living trees, last 12 months'].map(t => `<button type="button" class="pill">${esc(t)}</button>`).join('')}</div>
            <div class="row" style="justify-content:space-between;gap:10px;margin-top:10px"><span class="small" id="askNote" role="status" style="min-height:20px;flex:1"></span><button class="btn btn-forest btn-sm" id="askGo">${ic('spark', 2)}Set up report</button></div>
          </div>
          <div class="panel"><h3>Scope</h3>
            <div class="field"><label for="rt">Title</label><input class="input" id="rt" value="${esc(R.title)}" maxlength="80"></div>
            <div class="field"><label for="rp">Period</label><select id="rp"><option value="">All time</option><option value="12m">Last 12 months</option><option value="${Y1}">${Y1}</option><option value="${Y0}">${Y0}</option></select></div>
            <div class="field"><label for="rg">Breakdown</label><select id="rg"><option value="none">None</option><option value="district">By district</option><option value="province">By province</option><option value="status">By status</option><option value="habitat">By habitat</option><option value="substrate">By substrate</option><option value="month">By month</option><option value="taxon">By expert-verified taxon</option></select></div>
            <div class="field"><label for="rd">District</label><select id="rd"><option value="">All districts</option>${dn.map(n => `<option>${esc(n)}</option>`).join('')}</select></div>
            <div class="field"><span class="lab">Include records</span>${['verified', 'review', 'ai', 'evidence', 'duplicate'].map(k => `<label class="check"><input type="checkbox" data-st="${k}" ${R.status.includes(k) ? 'checked' : ''}><span>${FR.STATUS[k].t}</span></label>`).join('')}</div>
            <label class="check" style="opacity:.75"><input type="checkbox" checked disabled><span>Keep AI suggestions separate from expert IDs<small>Always on. Reports never count guesses as identifications.</small></span></label>
          </div>
          <div class="panel"><h3>Sections</h3>${[['map', 'Coverage map'], ['district', 'District table'], ['taxa', 'Taxa table'], ['method', 'Method and caveats']].map(s => `<label class="check" style="margin-bottom:8px"><input type="checkbox" data-sec="${s[0]}" ${R.sec[s[0]] ? 'checked' : ''}><span>${s[1]}</span></label>`).join('')}</div>
          <div class="panel"><h3>Export</h3>
            <div style="display:grid;gap:8px"><button class="btn btn-forest" id="xc">${ic('down')}CSV table</button><button class="btn btn-line" id="xd">${ic('globe')}Darwin Core (GBIF)</button><button class="btn btn-line" id="xh">${ic('file')}Printable report (.html)</button><button class="btn btn-line" id="xg">${ic('globe')}GeoJSON</button><button class="btn btn-line btn-sm" id="cc">${ic('copy')}Copy CSV</button></div>
            <p class="small" style="margin:12px 0 0">Staff exports include exact coordinates. Share outside the team only with the public columns.</p>
          </div>
        </div>
        <div><div class="sheetdoc" id="doc"></div><div class="code" id="csvp" style="margin-top:16px"></div></div>
      </div></div></section>`;
    $('#rp').value = R.period; $('#rd').value = R.district; $('#rg').value = R.group || 'none';
    let L = [];
    const build = (forFile) => {
      L = applyF(all, { period: R.period, district: R.district, status: R.status });
      const ver = L.filter(o => o.status === 'verified'); const T = taxa(L); const dist = split(L, 'district');
      const scope = `${R.period ? (R.period === '12m' ? 'Last 12 months' : R.period) : 'All time'} · ${R.district || 'All districts'}`;
      const mapSvg = (() => { const tmp = document.createElement('div'); tmp.className = 'fig'; FR.svgMap(tmp, { obs: L, theme: 'light', counts: FR.count(L, 'district') }); return tmp.innerHTML; })();
      return `<div style="display:flex;justify-content:space-between;gap:16px;align-items:flex-start;flex-wrap:wrap"><div>${forFile ? `<h1 style="margin-top:10px">${esc(R.title || 'Report')}</h1>` : `<p class="rep-h1">${esc(R.title || 'Report')}</p>`}<p class="small">${esc(scope)} · generated ${FR.fmtD(FR.today())} by ${FR.esc(FR.myName())}</p></div><img src="${forFile ? '' : 'img/logo-green.png'}" alt="" style="height:90px;width:auto;${forFile ? 'display:none' : ''}"></div>
      <div class="kpis" style="margin:18px 0"><div class="kpi"><span>Records</span><b class="num">${L.length}</b></div><div class="kpi"><span>Expert verified</span><b class="num">${ver.length}</b></div><div class="kpi"><span>Not yet verified</span><b class="num">${L.length - ver.length}</b></div><div class="kpi"><span>Districts</span><b class="num">${new Set(L.map(o => o.district)).size}</b></div></div>
      ${R.sec.map ? `<h2>Coverage</h2><div class="fig" style="height:340px;background:#f4efe3;position:relative">${mapSvg}</div>` : ''}
      ${R.sec.district ? `<h2>Records by district</h2><div class="scroll"><table><thead><tr><th>District</th><th>Province</th><th class="r">Verified</th><th class="r">Not yet verified</th></tr></thead><tbody>${Object.entries(dist).sort((a, b) => (b[1].v + b[1].u) - (a[1].v + a[1].u)).map(([k, c]) => `<tr><td>${esc(k)}</td><td>${esc(FR.PROVINCE[k] || '')}</td><td class="r num">${c.v}</td><td class="r num">${c.u}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${R.sec.taxa ? `<h2>Taxa</h2><div class="scroll"><table><thead><tr><th>Taxon</th><th class="r">Expert verified</th><th class="r">AI-suggested (unverified)</th></tr></thead><tbody>${T.map(([k, c]) => `<tr><td><i>${esc(FR.SPECIES[k].name)}</i></td><td class="r num">${c.v}</td><td class="r num">${c.a}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${R.group && R.group !== 'none' ? breakdown(L, R.group) : ''}
      ${R.sec.method ? `<h2>Method and caveats</h2><p>Records are submitted by contributors with photos and GPS or manual pins. AI suggestions are provisional and reported separately; only records confirmed by the review team count as identifications. Sensitive locations are generalised in public outputs. Photo identification never indicates edibility.</p>` : ''}`;
    };
    const draw = () => { $('#doc').innerHTML = build(false); const c = csvOf(L); $('#csvp').textContent = c.split('\n').slice(0, 7).join('\n') + (L.length > 6 ? `\n… ${L.length - 6} more rows` : ''); };
    $('#rt').oninput = e => { R.title = e.target.value; draw(); };
    $('#rp').onchange = e => { R.period = e.target.value; draw(); };
    $('#rd').onchange = e => { R.district = e.target.value; draw(); };
    $('#rg').onchange = e => { R.group = e.target.value; draw(); };
    /* AI: sentence → report setup. The server returns a checked form; nothing the model writes is run as a query. */
    const askNote = (t, bad) => { const n = $('#askNote'); n.textContent = t; n.style.color = bad ? 'var(--rust)' : 'var(--muted)'; };
    FR.api('/ai/status').then(r => { if (!r.configured) { askNote('AI is not connected yet. An admin adds the AI key on the server. You can still set the scope by hand.'); $('#askGo').disabled = true; } }).catch(() => { });
    $$('#askEx .pill').forEach(b => b.onclick = () => { $('#ask').value = b.textContent; $('#ask').focus(); });
    $('#askGo').onclick = async () => {
      const prompt = $('#ask').value.trim(); if (prompt.length < 4) { askNote('Write a sentence about what you need.', true); return $('#ask').focus(); }
      const btn = $('#askGo'); btn.disabled = true; btn.innerHTML = 'Setting up'; askNote('');
      try {
        const { spec } = await FR.api('/reports/plan', { method: 'POST', body: { prompt } });
        R.title = spec.title; R.period = spec.period; R.district = spec.district; R.status = spec.status; R.group = spec.group_by;
        Object.keys(R.sec).forEach(k => R.sec[k] = spec.sections.includes(k));
        $('#rt').value = R.title; $('#rp').value = R.period; $('#rd').value = R.district; $('#rg').value = R.group;
        $$('[data-st]').forEach(c => c.checked = R.status.includes(c.dataset.st)); $$('[data-sec]').forEach(c => c.checked = !!R.sec[c.dataset.sec]);
        draw(); askNote(spec.unsupported ? 'Set up the closest match. ' + spec.unsupported : 'Report set up. Check the scope and adjust it.');
      } catch (x) { askNote(x.message, true); }
      btn.disabled = false; btn.innerHTML = ic('spark', 2) + 'Set up report';
    };
    $$('[data-st]').forEach(c => c.onchange = () => { R.status = $$('[data-st]:checked').map(x => x.dataset.st); draw(); });
    $$('[data-sec]').forEach(c => c.onchange = () => { R.sec[c.dataset.sec] = c.checked; draw(); });
    const fname = ext => (R.title || 'report').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + FR.today() + '.' + ext;
    $('#xc').onclick = () => FR.download(fname('csv'), csvOf(L), 'text/csv');
    $('#xd').onclick = () => { const n = L.filter(o => o.status === 'verified').length; if (!n) return FR.toast('No verified records in this scope. Darwin Core holds verified records only.', 'info'); FR.download(fname('csv').replace(/\.csv$/, '-darwin-core.csv'), dwcOf(L), 'text/csv'); FR.toast(n + ' verified records exported', 'check'); };
    $('#cc').onclick = () => FR.copy(csvOf(L), 'CSV');
    $('#xg').onclick = () => FR.download(fname('geojson'), geoOf(L), 'application/geo+json');
    $('#xh').onclick = () => {
      const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(R.title)}</title><style>body{font:14px/1.5 Georgia,serif;color:#1a1a1a;max-width:860px;margin:40px auto;padding:0 24px}h1{font-size:34px;margin:6px 0}h2{font-size:20px;margin:28px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}table{width:100%;border-collapse:collapse;font:13px system-ui,sans-serif}th,td{padding:6px 8px;border-bottom:1px solid #e5e5e5;text-align:left}.r{text-align:right}.small{color:#666;font:12.5px system-ui,sans-serif}.demo{font:700 11px system-ui;background:#f6e7c8;color:#7a5210;padding:3px 7px;border-radius:5px}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.kpi{border:1px solid #ddd;border-radius:10px;padding:10px}.kpi span{display:block;font:12px system-ui;color:#666}.kpi b{font-size:28px;font-weight:400}.fig svg{width:100%;height:340px}.svgmap .d{stroke-width:.6}@media print{body{margin:0}}</style></head><body>${build(true)}<p class="small" style="margin-top:40px">Print this page or save it as PDF from your browser.</p></body></html>`;
      FR.download(fname('html'), html, 'text/html');
    };
    draw();
  };
})(window.FR);
