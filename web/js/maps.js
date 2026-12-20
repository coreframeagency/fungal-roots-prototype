/* Fungal Roots — maps: real district geometry, MapLibre GL (3D), SVG fallback */
(function (FR) {
  const B = { w: 79.5, e: 82.0, s: 5.85, n: 9.9 };
  const K = Math.cos(7.8 * Math.PI / 180);
  FR.BOUNDS = [[B.w, B.s], [B.e, B.n]];
  /* Reserve the fixed navigation, layer controls and mobile sheet when framing the island. */
  FR.countryPadding = (map) => {
    const w = map.getContainer().clientWidth, h = map.getContainer().clientHeight;
    const mobile = window.innerWidth <= 860;
    const layers = document.getElementById('layers');
    const right = !mobile && layers && layers.getBoundingClientRect().width ? Math.min(390, Math.round(layers.getBoundingClientRect().width + 34)) : 28;
    return mobile ? { top: 146, bottom: Math.min(178, Math.round(h * .25)), left: 22, right: 22 }
      : { top: 114, bottom: 112, left: 34, right };
  };
  FR.fitCountry = (map, duration = 0) => map.fitBounds(FR.BOUNDS, { padding: FR.countryPadding(map), duration, pitch: 0, bearing: 0 });
  const px = (lon, lat) => [(lon - B.w) * K * 100, (B.n - lat) * 100];
  FR.px = px;
  const VBW = (B.e - B.w) * K * 100, VBH = (B.n - B.s) * 100;
  let pathCache = null;
  FR.districtPaths = () => {
    if (pathCache) return pathCache;
    pathCache = FR.districts.features.map(f => {
      const g = f.geometry, polys = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates];
      const d = polys.map(p => p.map(r => 'M' + r.map(c => px(c[0], c[1]).map(v => v.toFixed(2)).join(',')).join('L') + 'Z').join('')).join('');
      return { name: f.properties.name, d };
    });
    return pathCache;
  };
  /* point in polygon → district name */
  FR.districtOf = (lon, lat) => {
    const inR = (r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
    for (const f of FR.districts.features) { const g = f.geometry, polys = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]; for (const p of polys) if (inR(p[0])) return f.properties.name; }
    return null;
  };
  FR.PROVINCE = { Colombo: 'Western', Gampaha: 'Western', Kalutara: 'Western', Kandy: 'Central', Matale: 'Central', 'Nuwara Eliya': 'Central', Galle: 'Southern', Matara: 'Southern', Hambantota: 'Southern', Jaffna: 'Northern', Kilinochchi: 'Northern', Mannar: 'Northern', Vavuniya: 'Northern', Mullaitivu: 'Northern', Batticaloa: 'Eastern', Ampara: 'Eastern', Trincomalee: 'Eastern', Kurunegala: 'North Western', Puttalam: 'North Western', Anuradhapura: 'North Central', Polonnaruwa: 'North Central', Badulla: 'Uva', Monaragala: 'Uva', Ratnapura: 'Sabaragamuwa', Kegalle: 'Sabaragamuwa' };
  FR.centroids = () => {
    if (FR._cent) return FR._cent;
    FR._cent = {};
    FR.districts.features.forEach(f => {
      const g = f.geometry, polys = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates];
      let best = polys[0][0], ba = 0;
      polys.forEach(p => { const r = p[0]; let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; if (Math.abs(a) > ba) { ba = Math.abs(a); best = r; } });
      let x = 0, y = 0; best.forEach(c => { x += c[0]; y += c[1]; }); FR._cent[f.properties.name] = [x / best.length, y / best.length];
    });
    return FR._cent;
  };

  /* ---------- SVG map (mini maps + fallback) ---------- */
  FR.svgMap = (el, o) => {
    o = Object.assign({ theme: 'dark', obs: [], pins: true, focus: null, counts: null, interactive: false, onPin: null, point: null, pad: 8 }, o || {});
    const T = o.theme === 'dark' ? { sea: 'transparent', land: '#2a5640', edge: 'rgba(246,241,230,.28)', hi: '#6f7f2e' } : { sea: 'transparent', land: '#e4dcc8', edge: 'rgba(19,32,25,.28)', hi: '#c5cfae' };
    let vb = [-o.pad, -o.pad, VBW + o.pad * 2, VBH + o.pad * 2];
    if (o.focus) { const [x, y] = px(o.focus[1], o.focus[0]); const s = o.focusSpan || 70; vb = [x - s / 2, y - s * .62, s, s * 1.24]; }
    const max = o.counts ? Math.max(1, ...Object.values(o.counts)) : 1;
    const fill = n => { if (o.hl) return n === o.hl ? '#e7ad4b' : (o.theme === 'dark' ? '#23493a' : '#e9e2d0'); if (!o.counts) return T.land; const c = o.counts[n] || 0; if (!c) return o.theme === 'dark' ? '#23493a' : '#efe9da'; const t = c / max; return o.theme === 'dark' ? `rgb(${Math.round(42 + t * 166)},${Math.round(86 + t * 62)},${Math.round(64 - t * 17)})` : `rgb(${Math.round(197 - t * 150)},${Math.round(207 - t * 120)},${Math.round(174 - t * 110)})`; };
    const paths = FR.districtPaths().map(p => `<path class="d" d="${p.d}" style="fill:${fill(p.name)};stroke:${T.edge}"><title>${FR.esc(p.name)}${o.counts ? ' · ' + (o.counts[p.name] || 0) + ' records' : ''}</title></path>`).join('');
    const r = (vb[2] / 120);
    const pins = o.pins ? o.obs.map(ob => { const ll = FR.mapLL(ob); const [x, y] = px(ll[1], ll[0]); const c = (FR.STATUS[ob.status] || FR.STATUS.review).col; return `<g class="p" data-id="${ob.id}" tabindex="${o.interactive ? 0 : -1}" role="${o.interactive ? 'button' : 'img'}" aria-label="${FR.esc(FR.dispName(ob) + ', ' + ob.place)}"><circle r="${r * 2.4}" cx="${x}" cy="${y}" fill="${c}" opacity=".25"/><circle r="${r * 1.15}" cx="${x}" cy="${y}" fill="${c}" stroke="#fff" stroke-width="${r * .45}"/></g>`; }).join('') : '';
    const pt = o.point ? (() => { const [x, y] = px(o.point[1], o.point[0]); return `<g><circle cx="${x}" cy="${y}" r="${r * 5}" fill="rgba(231,173,75,.25)"/><circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="#e7ad4b" stroke="#fff" stroke-width="${r * .5}"/></g>`; })() : '';
    el.innerHTML = `<svg class="svgmap" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of Sri Lanka districts">${paths}${pins}${pt}</svg>`;
    const svg = el.firstChild;
    if (o.onPin) svg.addEventListener('click', e => { const g = e.target.closest('.p'); if (g) o.onPin(g.dataset.id, e); });
    if (o.interactive) {
      svg.addEventListener('keydown', e => { const g = e.target.closest('.p'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); o.onPin && o.onPin(g.dataset.id, e); } });
      let drag = null; const cur = vb.slice();
      const apply = () => svg.setAttribute('viewBox', cur.join(' '));
      svg.addEventListener('pointerdown', e => { if (e.target.closest('.p')) return; drag = { x: e.clientX, y: e.clientY, v: cur.slice() }; svg.setPointerCapture(e.pointerId); });
      svg.addEventListener('pointermove', e => { if (!drag) return; const s = cur[2] / svg.clientWidth; cur[0] = drag.v[0] - (e.clientX - drag.x) * s; cur[1] = drag.v[1] - (e.clientY - drag.y) * s; apply(); });
      svg.addEventListener('pointerup', () => drag = null);
      el.zoom = f => { const cx = cur[0] + cur[2] / 2, cy = cur[1] + cur[3] / 2; cur[2] *= f; cur[3] *= f; cur[0] = cx - cur[2] / 2; cur[1] = cy - cur[3] / 2; apply(); };
      svg.addEventListener('wheel', e => { e.preventDefault(); el.zoom(e.deltaY > 0 ? 1.15 : .87); }, { passive: false });
    }
    return svg;
  };

  /* ---------- Living map (home page) ----------
     Districts fill by record count, finds drop in date order, and threads grow from each find to its nearest
     earlier neighbour, the way mycelium links a forest floor. Runs once when scrolled into view; with reduced
     motion it shows the finished state. After that, the latest finds take turns in the caption. */
  FR.livingMap = (el, obs, o) => {
    o = Object.assign({ onFocus: null }, o || {});
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const list = obs.filter(x => x.status !== 'rejected').slice().sort((a, b) => a.date.localeCompare(b.date));
    const counts = {}; list.forEach(x => { if (x.district) counts[x.district] = (counts[x.district] || 0) + 1; });
    const max = Math.max(1, ...Object.values(counts));
    const ramp = t => { const a = [35, 73, 58], b = [139, 154, 69], c = [231, 173, 75]; const m = (u, v, k) => Math.round(u + (v - u) * k); const [x, y, k] = t < .5 ? [a, b, t * 2] : [b, c, (t - .5) * 2]; return `rgb(${m(x[0], y[0], k)},${m(x[1], y[1], k)},${m(x[2], y[2], k)})`; };
    const pad = 6, vb = [-pad, -pad, VBW + pad * 2, VBH + pad * 2], r = vb[2] / 120;
    const pts = list.map(x => { const ll = FR.mapLL(x); const [X, Y] = px(ll[1], ll[0]); return { x: X, y: Y, o: x }; });
    // nearest earlier find: a growing network rather than a line zig-zagging across the island
    const threads = [];
    pts.forEach((p, i) => { let best = null, bd = 1e9; for (let j = 0; j < i; j++) { const q = pts[j], d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd && d > .5) { bd = d; best = q; } } if (best && bd < 120 * 120) threads.push({ a: best, b: p, i }); });
    const bend = (a, b) => { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, k = .18; return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${(mx - dy * k).toFixed(1)},${(my + dx * k).toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`; };
    const order = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    const paths = FR.districtPaths().map(p => { const c = counts[p.name] || 0; return `<path class="ld" data-n="${FR.esc(p.name)}" d="${p.d}" style="--to:${c ? ramp(c / max) : '#23493a'};--d:${c ? order.indexOf(p.name) * 70 : 0}ms"><title>${FR.esc(p.name)}: ${c} record${c === 1 ? '' : 's'}</title></path>`; }).join('');
    const step = list.length ? Math.min(90, 2400 / list.length) : 0;
    const th = threads.map(t => `<path class="lt" d="${bend(t.a, t.b)}" style="--d:${Math.round(600 + t.i * step)}ms"/>`).join('');
    const pins = pts.map((p, i) => `<g class="lp${p.o.status === 'verified' ? ' v' : ''}" data-i="${i}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})" style="--d:${Math.round(500 + i * step)}ms"><circle class="lr" r="${(r * 1.7).toFixed(2)}"/><circle class="lc" r="${(r * 1.05).toFixed(2)}"/></g>`).join('');
    el.innerHTML = `<svg class="livemap" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of Sri Lanka: ${list.length} records in ${Object.keys(counts).length} districts">
      <g class="lds">${paths}</g><g class="lts" style="--w:${(r * .32).toFixed(2)}">${th}</g><g class="lps">${pins}</g>
      <g class="lhl" opacity="0"><circle class="lh1" r="${(r * 6).toFixed(2)}"/><circle class="lh2" r="${(r * 1.6).toFixed(2)}"/></g></svg>`;
    const svg = el.firstElementChild;
    // thread lengths for the drawing animation
    svg.querySelectorAll('.lt').forEach(pth => { const L = pth.getTotalLength(); pth.style.strokeDasharray = L; pth.style.strokeDashoffset = reduce ? 0 : L; });
    const hl = svg.querySelector('.lhl');
    let cyc = null, at = -1;
    const recent = pts.slice(-6).reverse();
    const focus = k => {
      const p = recent[k]; if (!p) return;
      hl.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); hl.setAttribute('opacity', '1');
      hl.classList.remove('go'); void hl.getBoundingClientRect(); hl.classList.add('go');
      svg.querySelectorAll('.ld.on').forEach(d => d.classList.remove('on'));
      const d = svg.querySelector(`.ld[data-n="${CSS.escape(p.o.district || '')}"]`); if (d) d.classList.add('on');
      if (o.onFocus) o.onFocus(p.o, k, recent.length);
    };
    const run = () => { if (cyc || !recent.length || reduce) return; at = (at + 1) % recent.length; focus(at); cyc = setInterval(() => { if (document.hidden) return; at = (at + 1) % recent.length; focus(at); }, 4200); };
    const stop = () => { clearInterval(cyc); cyc = null; };
    const start = () => { if (recent.length && o.onFocus) o.onFocus(recent[0].o, 0, recent.length); svg.classList.add('on'); svg.querySelectorAll('.lt').forEach(pth => { pth.style.strokeDashoffset = 0; }); setTimeout(run, reduce ? 0 : 500 + list.length * step + 900); };
    if (reduce) { svg.classList.add('on', 'still'); if (recent.length) focus(0); }
    else if ('IntersectionObserver' in window) {
      let started = false;
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && !started) { started = true; start(); }
        else if (started) { if (e.isIntersecting) run(); else stop(); }
      }), { threshold: .35 });
      io.observe(el); FR.cleanup.push(() => { io.disconnect(); stop(); });
    } else start();
    el.focusAt = k => { stop(); at = k; focus(k); };
    el.resume = run;
    return { counts, total: list.length, districts: Object.keys(counts).length, verified: list.filter(x => x.status === 'verified').length, recent: recent.map(p => p.o) };
  };

  /* ---------- MapLibre ---------- */
  FR.glOK = () => { try { if (!window.maplibregl) return false; const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };
  const THEMES = {
    night: { sea: '#0b1f17', land: '#1d4030', edge: 'rgba(246,241,230,.28)', ext: ['#2c5a40', '#8b9a45', '#e7ad4b'], heat: ['rgba(0,0,0,0)', 'rgba(111,127,46,.5)', '#8b9a45', '#d0942f', '#f6d58f'] },
    paper: { sea: '#cfdcd3', land: '#f4eee0', edge: 'rgba(19,32,25,.32)', ext: ['#c5cfae', '#6f7f2e', '#16382a'], heat: ['rgba(0,0,0,0)', 'rgba(111,127,46,.35)', '#8b9a45', '#d0942f', '#a24f2c'] }
  };
  FR.circle = (lon, lat, m, n) => { n = n || 64; const pts = []; const dLat = m / 111320, dLon = m / (111320 * Math.cos(lat * Math.PI / 180)); for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; pts.push([lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)]); } return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [pts] }, properties: {} }; };
  const graticule = (step) => { const f = []; for (let x = 79.5; x <= 82; x += step) f.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[x, 5.8], [x, 10]] } }); for (let y = 5.8; y <= 10; y += step) f.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[79.4, y], [82.1, y]] } }); return { type: 'FeatureCollection', features: f }; };


  /* ---------- base map: streets, terrain, satellite (each only when its source is configured) ---------- */
  let proto = false;
  const flavorOf = theme => theme === 'night' ? 'dark' : 'light';
  const TINT = {
    night: { background: '#0b1f17', earth: '#1d4030', water: '#0b1f17', park_a: '#21483a', park_b: '#21483a', wood_a: '#1f4535', wood_b: '#1f4535', scrub_a: '#1e4233', scrub_b: '#1e4233', sand: '#24452f', beach: '#2a4a33', glacier: '#24473a', hospital: '#1f4232', school: '#1f4232', industrial: '#1d3d2e', pedestrian: '#1f4232', aerodrome: '#1f4232', zoo: '#21483a', military: '#1d3d2e', pier: '#2c5240', runway: '#2c5240', buildings: '#183526',
      other: '#2b4f3d', minor_service: '#2b4f3d', minor_a: '#33584a', minor_b: '#2b4f3d', link: '#33584a', major: '#3d6352', highway: '#4f7363', bridges_other: '#2b4f3d', bridges_minor: '#2b4f3d', bridges_link: '#33584a', bridges_major: '#3d6352', bridges_highway: '#4f7363', railway: '#163126',
      minor_service_casing: '#1d4030', minor_casing: '#1d4030', link_casing: '#1d4030', major_casing_late: '#1d4030', highway_casing_late: '#1d4030', major_casing_early: '#1d4030', highway_casing_early: '#1d4030', boundaries: 'rgba(246,241,230,.22)',
      roads_label_minor: '#8fa597', roads_label_minor_halo: '#1d4030', roads_label_major: '#a9bcae', roads_label_major_halo: '#1d4030', ocean_label: '#5f8573', subplace_label: '#9db1a3', subplace_label_halo: '#16382a', city_label: '#e9e2d2', city_label_halo: '#16382a', state_label: '#7f978a', state_label_halo: '#16382a', country_label: '#a9bcae', address_label: '#8fa597', address_label_halo: '#16382a',
      landcover: { grassland: '#204636', barren: '#25472f', urban_area: '#1f3f30', farmland: '#21473a', glacier: '#24473a', scrub: '#1f4434', forest: '#1b3e2f' } },
    paper: { background: '#cfdcd3', earth: '#f4eee0', water: '#cfdcd3', park_a: '#e4e8cf', park_b: '#e4e8cf', wood_a: '#e2e6cc', wood_b: '#e2e6cc', scrub_a: '#ebebd3', scrub_b: '#ebebd3', sand: '#efe6cc', beach: '#efe6cc', buildings: '#e6dfcd',
      boundaries: 'rgba(19,32,25,.28)', city_label: '#22362b', city_label_halo: '#f4eee0', subplace_label: '#5d6e63', subplace_label_halo: '#f4eee0', ocean_label: '#6f8b7d',
      landcover: { grassland: '#e9ecd5', barren: '#f1e9d4', urban_area: '#ebe5d6', farmland: '#ecebd3', glacier: '#f7f4ec', scrub: '#e8e9d1', forest: '#dfe5cb' } }
  };
  /* Our own sea layer and district names replace the tile background, country name and town names at island scale.
     Buildings turn into 3D blocks from street zoom; the flat footprint layer covers the zooms below that. */
  const BLD = { night: { c: '#2f5f4a', o: .95 }, paper: { c: '#e2d9c4', o: .96 } };
  const baseLayers = theme => {
    const out = [];
    FRTiles.layers('basemap', flavor(theme), { lang: FR.lang || 'en' }).forEach(l => {
      if (l.id === 'background' || l.id === 'places_country') return;
      if (l.id === 'places_locality') l = Object.assign({}, l, { minzoom: 8.6 });
      if (l.id === 'buildings') {
        out.push(Object.assign({}, l, { maxzoom: 14.6 }));
        out.push({ id: 'bld3d', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 14.6, filter: l.filter,
          paint: { 'fill-extrusion-color': BLD[theme].c, 'fill-extrusion-height': ['case', ['has', 'height'], ['to-number', ['get', 'height'], 6], 6], 'fill-extrusion-base': ['case', ['has', 'min_height'], ['to-number', ['get', 'min_height'], 0], 0], 'fill-extrusion-opacity': BLD[theme].o, 'fill-extrusion-vertical-gradient': true } });
        return;
      }
      out.push(l);
    });
    return out;
  };
  const flavor = theme => { const f = FRTiles.namedFlavor(flavorOf(theme)), t = TINT[theme] || {}; return Object.assign({}, f, t, { landcover: Object.assign({}, f.landcover, t.landcover || {}) }); };
  FR.addBase = (map, theme) => {
    const cfg = FR.mapCfg || {};
    const has = { streets: false, terrain: false, sat: false };
    if (cfg.terrain) {
      map.addSource('dem', { type: 'raster-dem', tiles: [cfg.terrain], encoding: 'terrarium', tileSize: 256, maxzoom: 14, attribution: 'Terrain: Mapzen, NASA SRTM' });
      has.terrain = true;
    }
    const sat = cfg.satellite || {}, gs = FR.gsession;
    map.__satKind = null;
    if (sat.google && gs && gs.session) {
      // Google 2D satellite tiles, fetched by the browser itself (their terms forbid relaying or storing tiles).
      map.addSource('sat', { type: 'raster', tiles: ['https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=' + encodeURIComponent(gs.session) + '&key=' + encodeURIComponent(gs.key)], tileSize: 256, maxzoom: 20 });
      map.__satKind = 'google';
    } else if (sat.key) {
      map.addSource('sat', { type: 'raster', tiles: ['https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=' + encodeURIComponent(sat.key)], tileSize: 512, maxzoom: 20 });
      map.__satKind = 'maptiler';
    } else if (cfg.satellite) {
      // Sentinel-2 cloudless 2016: CC BY 4.0, no key. 10 m pixels, so it softens past zoom 13.
      map.addSource('sat', { type: 'raster', tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'], tileSize: 256, maxzoom: 15 });
      map.__satKind = 'eox';
    }
    if (map.getSource('sat')) {
      map.addLayer({ id: 'sat', type: 'raster', source: 'sat', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 250, 'raster-saturation': -.08, 'raster-contrast': .06 } });
      has.sat = true;
    }
    if (cfg.pmtiles && window.FRTiles) {
      if (!proto) { maplibregl.addProtocol('pmtiles', new FRTiles.Protocol().tile); proto = true; }
      map.addSource('basemap', { type: 'vector', url: 'pmtiles://' + cfg.pmtiles, attribution: '© OpenStreetMap contributors, Protomaps' });
      baseLayers(theme).forEach(l => map.addLayer(l));
      has.streets = true;
    }
    map.__has = has;
    return has;
  };
  /* Re-skin the street layers when the paper / night switch changes. */
  FR.restyleBase = (map, theme) => {
    if (!map.__has || !map.__has.streets) return;
    map.getStyle().layers.filter(l => l.source === 'basemap').forEach(l => map.removeLayer(l.id));
    const before = map.getLayer('ext') ? 'ext' : undefined;
    baseLayers(theme).forEach(l => map.addLayer(l, before));
    try { map.setSprite(new URL('map-assets/sprites/v4/' + flavorOf(theme), document.baseURI).href); } catch (e) { }
    map.__so = {}; FR.setBase(map, map.__base || 'streets');
  };
  /* On satellite we keep the place names, road names, road numbers and shops from the street map as a hybrid layer,
     in white with a dark halo so they read on imagery. The original colours come back when satellite is switched off. */
  const SAT_KEEP = /^(roads_labels|roads_shields|places_|pois$|address_label|water_label|water_waterway_label|earth_label)/;
  const satLabel = (map, id, on) => {
    const o = (map.__so = map.__so || {});
    if (on) {
      if (!o[id]) o[id] = ['text-color', 'text-halo-color', 'text-halo-width'].map(k => map.getPaintProperty(id, k));
      map.setPaintProperty(id, 'text-color', '#ffffff'); map.setPaintProperty(id, 'text-halo-color', 'rgba(8,22,15,.92)'); map.setPaintProperty(id, 'text-halo-width', 1.6);
    } else if (o[id]) {
      ['text-color', 'text-halo-color', 'text-halo-width'].forEach((k, i) => map.setPaintProperty(id, k, o[id][i])); delete o[id];
    }
  };
  /* base: 'streets' | 'sat'. */
  FR.setBase = (map, which) => {
    const h = map.__has || {}; if (which === 'sat' && !h.sat) return false;
    const sat = which === 'sat';
    const vis = (id, v) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none'); };
    map.getStyle().layers.forEach(l => {
      if (l.source !== 'basemap') return;
      const keep = sat && SAT_KEEP.test(l.id);
      vis(l.id, sat ? keep : true);
      if (l.type === 'symbol') satLabel(map, l.id, keep);
    });
    vis('sat', sat); map.__base = which;
    FR.updateCredit(map); if (sat) viewportCopyright(map);
    return true;
  };

  /* ---------- credit line (Google needs its name and the viewport's copyright text on the map) ---------- */
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OSM = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · <a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a>';
  const OSM_S = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
  FR.updateCredit = map => {
    const el = map.__credit; if (!el) return;
    const sat = map.__base === 'sat', k = map.__satKind;
    el.innerHTML = !sat ? OSM
      : k === 'google' ? '<b>Google Maps</b> · ' + esc(map.__gcopy || 'Imagery © Google') + ' · Labels ' + OSM_S
      : k === 'maptiler' ? '© MapTiler · Labels ' + OSM_S
      : '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by EOX, Copernicus data 2016–17 · Labels ' + OSM_S;
  };
  const viewportCopyright = async map => {
    if (map.__base !== 'sat' || map.__satKind !== 'google' || !FR.gsession) return;
    const b = map.getBounds(), z = Math.max(0, Math.min(22, Math.round(map.getZoom())));
    const q = new URLSearchParams({ session: FR.gsession.session, key: FR.gsession.key, zoom: z, north: Math.min(89, b.getNorth()), south: Math.max(-89, b.getSouth()), east: Math.min(179, b.getEast()), west: Math.max(-179, b.getWest()) });
    try { const r = await fetch('https://tile.googleapis.com/tile/v1/viewport?' + q); if (!r.ok) return; const j = await r.json(); if (j.copyright) { map.__gcopy = j.copyright; FR.updateCredit(map); } } catch (e) { }
  };
  FR.mapCredit = (map, pos) => {
    const host = map.getContainer(); let el = host.querySelector('.mcredit');
    if (!el) { el = document.createElement('div'); el.className = 'mcredit ' + (pos || 'bl'); host.appendChild(el); }
    map.__credit = el; FR.updateCredit(map);
    if (!map.__cr) { map.__cr = true; let t = 0; map.on('moveend', () => { clearTimeout(t); t = setTimeout(() => viewportCopyright(map), 600); }); }
    return el;
  };

  /* ---------- you-are-here: blue dot, accuracy circle, optional live tracking ---------- */
  FR.meDot = map => {
    if (map.__me) return map.__me;
    map.addSource('me-acc', { type: 'geojson', data: FR.circle(0, 0, 1) });
    map.addLayer({ id: 'me-accf', type: 'fill', source: 'me-acc', paint: { 'fill-color': '#3b82f6', 'fill-opacity': .14 } });
    map.addLayer({ id: 'me-accl', type: 'line', source: 'me-acc', paint: { 'line-color': '#3b82f6', 'line-width': 1, 'line-opacity': .55 } });
    const e = document.createElement('div'); e.className = 'medot'; e.innerHTML = '<i></i>';
    const mk = new maplibregl.Marker({ element: e });
    let watch = null;
    const me = map.__me = {
      pos: null, acc: null,
      set(lat, lon, acc) { me.pos = [lon, lat]; me.acc = acc || null; mk.setLngLat([lon, lat]).addTo(map); map.getSource('me-acc').setData(FR.circle(lon, lat, Math.max(acc || 12, 8))); },
      clear() { mk.remove(); me.pos = null; try { map.getSource('me-acc').setData(FR.circle(0, 0, 1)); } catch (x) { } me.stop(); },
      track(on, cb) {
        me.stop(); if (!on || !navigator.geolocation) return;
        watch = navigator.geolocation.watchPosition(p => { if (!FR.districtOf(p.coords.longitude, p.coords.latitude)) return; me.set(p.coords.latitude, p.coords.longitude, p.coords.accuracy); cb && cb(p); }, () => { }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
      },
      stop() { if (watch != null) { navigator.geolocation.clearWatch(watch); watch = null; } }
    };
    FR.cleanup.push(() => me.stop());
    return me;
  };

  /* ---------- corner tile that shows the other base map and switches to it ---------- */
  const SW_SAT = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#3d5a32"/><path d="M0 40c12-10 20 2 34-8s22-6 30-14v46H0z" fill="#2f4a2a"/><path d="M-4 20c18 6 28-6 44 4s18 8 28 2" fill="none" stroke="#8a8f6b" stroke-width="3"/><circle cx="46" cy="44" r="9" fill="#556b3e"/><rect x="12" y="12" width="12" height="9" rx="1" fill="#b7a58b"/><rect x="30" y="50" width="10" height="8" rx="1" fill="#a59679"/></svg>';
  const SW_MAP = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#f1ead9"/><path d="M0 52C14 44 22 52 34 44s20-4 30-12v32H0z" fill="#cfdcd3"/><path d="M8 0l14 64" stroke="#fff" stroke-width="5"/><path d="M-2 26l70 8" stroke="#fff" stroke-width="4"/><path d="M8 0l14 64M-2 26l70 8" stroke="#d6cdb6" stroke-width="1"/><rect x="34" y="6" width="22" height="14" rx="3" fill="#dfe6c8"/></svg>';
  FR.baseTile = (map, host, o) => {
    o = Object.assign({ cls: '' }, o || {});
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btile ' + o.cls;
    const paint = () => { const sat = map.__base === 'sat'; b.innerHTML = (sat ? SW_MAP : SW_SAT) + '<span>' + (sat ? 'Map' : 'Satellite') + '</span>'; b.setAttribute('aria-label', sat ? 'Switch to the street map' : 'Switch to satellite imagery'); };
    b.onclick = () => { FR.setBase(map, map.__base === 'sat' ? 'streets' : 'sat'); paint(); o.onChange && o.onChange(map.__base); };
    paint(); host.appendChild(b); return b;
  };

  /* Tilt the map and drape it over real terrain. */
  FR.set3D = (map, on, o) => {
    const h = map.__has || {};
    if (h.terrain) {
      if (!map.getLayer('hillshade')) map.addLayer({ id: 'hillshade', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': .45, 'hillshade-shadow-color': 'rgba(19,32,25,.55)', 'hillshade-highlight-color': 'rgba(255,255,255,.35)' } }, map.getLayer('edge') ? 'edge' : undefined);
      map.setTerrain(on ? { source: 'dem', exaggeration: 1.5 } : null);
    }
    o = o || {};
    map.easeTo({ pitch: on ? (o.pitch || 62) : 0, bearing: on ? (o.bearing == null ? -20 : o.bearing) : 0, zoom: on ? Math.max(map.getZoom(), o.zoom || 8) : map.getZoom(), center: o.center, duration: 1100 });
    map.__3d = on;
  };
  /* "See in 3D": fly to the public position of a sighting with terrain on. */
  FR.see3D = (map, o) => {
    const ll = FR.mapLL(o);
    if (FR._pop) FR._pop.remove();
    map.__3d = true; if ((map.__has || {}).terrain) map.setTerrain({ source: 'dem', exaggeration: 1.5 });
    map.flyTo({ center: [ll[1], ll[0]], zoom: 13.4, pitch: 68, bearing: -35, speed: .8, curve: 1.5, essential: true });
  };

  FR.glMap = (el, opt) => new Promise(resolve => {
    opt = Object.assign({ theme: 'night', grid: false }, opt || {});
    if (!FR.glOK()) return resolve(null);
    const T = THEMES[opt.theme];
    let map, done = false;
    const fail = () => { if (done) return; done = true; try { map && map.remove(); } catch (e) { } resolve(null); };
    try {
      map = new maplibregl.Map({
        container: el, attributionControl: false, bounds: opt.center ? undefined : FR.BOUNDS, center: opt.center, zoom: opt.zoom, fitBoundsOptions: { padding: opt.pad || 40 }, maxBounds: [[77.5, 4.5], [84, 11.2]], minZoom: 4.5, maxZoom: 20, dragRotate: true, pitchWithRotate: true, maxPitch: 70,
        style: { version: 8, glyphs: new URL('map-assets/', document.baseURI).href + 'fonts/{fontstack}/{range}.pbf', sprite: new URL('map-assets/sprites/v4/' + (opt.theme === 'night' ? 'dark' : 'light'), document.baseURI).href, sources: {}, layers: [{ id: 'sea', type: 'background', paint: { 'background-color': T.sea } }] }
      });
    } catch (e) { return fail(); }
    const to = setTimeout(fail, 9000);
    map.on('error', e => { if (!done && !map.loaded()) console.warn('map error', e && e.error); });
    map.on('load', () => {
      clearTimeout(to); if (done) return; done = true;
      map.addSource('dist', { type: 'geojson', data: FR.districts });
      if (opt.grid) { map.addSource('grat', { type: 'geojson', data: graticule(0.01) }); }
      map.addLayer({ id: 'land', type: 'fill', source: 'dist', paint: { 'fill-color': T.land, 'fill-opacity': 1 } });
      FR.addBase(map, opt.theme);
      if (opt.grid) map.addLayer({ id: 'grat', type: 'line', source: 'grat', paint: { 'line-color': T.edge, 'line-width': .5, 'line-opacity': .45 } });
      map.addLayer({ id: 'ext', type: 'fill-extrusion', source: 'dist', layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'n'], 0], 0, T.land, 1, T.ext[0], 5, T.ext[1], 10, T.ext[2]], 'fill-extrusion-height': ['*', ['coalesce', ['get', 'n'], 0], 5200], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': .92, 'fill-extrusion-vertical-gradient': true } });
      map.addLayer({ id: 'edge', type: 'line', source: 'dist', paint: { 'line-color': T.edge, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, .6, 11, 1.6] } });
      map.addLayer({ id: 'hl', type: 'line', source: 'dist', filter: ['==', ['get', 'name'], ''], paint: { 'line-color': '#e7ad4b', 'line-width': 2.2 } });
      map.__theme = opt.theme; el.__map = map;
      resolve(map);
    });
  });
  FR.setTheme = (map, theme) => {
    const T = THEMES[theme]; map.__theme = theme; FR.restyleBase(map, theme);
    map.setPaintProperty('sea', 'background-color', T.sea); map.setPaintProperty('land', 'fill-color', T.land); map.setPaintProperty('edge', 'line-color', T.edge);
    if (map.getLayer('grat')) map.setPaintProperty('grat', 'line-color', T.edge);
    map.setPaintProperty('ext', 'fill-extrusion-color', ['interpolate', ['linear'], ['coalesce', ['get', 'n'], 0], 0, T.land, 1, T.ext[0], 5, T.ext[1], 10, T.ext[2]]);
    if (map.getLayer('heat')) map.setPaintProperty('heat', 'heatmap-color', ['interpolate', ['linear'], ['heatmap-density'], 0, T.heat[0], .2, T.heat[1], .45, T.heat[2], .7, T.heat[3], 1, T.heat[4]]);
  };
  FR.setCounts = (map, counts) => {
    const fc = { type: 'FeatureCollection', features: FR.districts.features.map(f => ({ type: 'Feature', geometry: f.geometry, properties: { name: f.properties.name, n: counts[f.properties.name] || 0 } })) };
    map.getSource('dist').setData(fc);
  };
  FR.toFC = list => ({ type: 'FeatureCollection', features: list.map(o => { const ll = FR.mapLL(o); return { type: 'Feature', properties: { id: o.id, st: o.status }, geometry: { type: 'Point', coordinates: [ll[1], ll[0]] } }; }) });

  /* observation layer: clustered HTML photo pins + heatmap */
  FR.obsLayer = (map, opts) => {
    opts = opts || {};
    map.addSource('obs', { type: 'geojson', data: FR.toFC([]), cluster: true, clusterRadius: 46, clusterMaxZoom: 10 });
    map.addSource('obsh', { type: 'geojson', data: FR.toFC([]) });
    const T = THEMES[map.__theme];
    map.addLayer({ id: 'heat', type: 'heatmap', source: 'obsh', layout: { visibility: 'none' }, paint: { 'heatmap-weight': 1, 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 6, 1.2, 11, 3], 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 6, 22, 11, 60], 'heatmap-opacity': .85, 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, T.heat[0], .2, T.heat[1], .45, T.heat[2], .7, T.heat[3], 1, T.heat[4]] } });
    map.addLayer({ id: 'obs-hit', type: 'circle', source: 'obs', paint: { 'circle-radius': 1, 'circle-opacity': 0 } });
    const markers = {}; let onScreen = {}; let byId = {}; let hidden = false; let popup = null;
    const mk = (props, coords) => {
      let el;
      if (props.cluster) {
        el = document.createElement('button'); el.className = 'clus'; const n = props.point_count; el.style.setProperty('--s', (n < 5 ? 40 : n < 12 ? 50 : 60) + 'px'); el.textContent = n; el.setAttribute('aria-label', n + ' sightings, zoom in');
        el.addEventListener('click', e => { e.stopPropagation(); map.getSource('obs').getClusterExpansionZoom(props.cluster_id).then(z => map.easeTo({ center: coords, zoom: z + .3, duration: 700 })).catch(() => map.easeTo({ center: coords, zoom: map.getZoom() + 2 })); });
      } else {
        const o = byId[props.id]; el = document.createElement('button'); el.className = 'pin ' + (o ? o.status : ''); el.setAttribute('aria-label', o ? FR.dispName(o) + ', ' + o.place : 'Sighting');
        el.innerHTML = `<img src="${o ? FR.esc(FR.thumb(o)) : ''}" alt="">`;
        el.addEventListener('click', e => { e.stopPropagation(); FR.openPop(map, o, coords); opts.onPick && opts.onPick(o); });
        el.addEventListener('mouseenter', () => opts.onHover && opts.onHover(props.id, true));
        el.addEventListener('mouseleave', () => opts.onHover && opts.onHover(props.id, false));
      }
      return new maplibregl.Marker({ element: el, anchor: props.cluster ? 'center' : 'bottom-left', offset: props.cluster ? [0, 0] : [-4, 4] }).setLngLat(coords);
    };
    const update = () => {
      const fresh = {};
      if (!map.style || !map.getSource('obs')) return;
      if (!hidden) {
        const feats = map.querySourceFeatures('obs');
        for (const f of feats) {
          const p = f.properties; const id = p.cluster ? 'c' + p.cluster_id : p.id; if (fresh[id]) continue;
          let m = markers[id]; if (!m) { m = markers[id] = mk(p, f.geometry.coordinates); }
          fresh[id] = m; if (!onScreen[id]) m.addTo(map);
        }
      }
      for (const id in onScreen) if (!fresh[id]) onScreen[id].remove();
      onScreen = fresh;
    };
    let raf = 0; const sched = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; update(); }); };
    map.on('render', () => { try { if (map.getSource('obs') && map.isSourceLoaded('obs')) sched(); } catch (e) { } });
    return {
      set(list) { byId = {}; list.forEach(o => byId[o.id] = o); for (const k in markers) { markers[k].remove(); delete markers[k]; } onScreen = {}; map.getSource('obs').setData(FR.toFC(list)); map.getSource('obsh').setData(FR.toFC(list)); setTimeout(sched, 60); },
      density(on) { map.setLayoutProperty('heat', 'visibility', on ? 'visible' : 'none'); },
      hide(h) { hidden = h; sched(); },
      highlight(id, on) { const m = markers[id]; if (m) m.getElement().classList.toggle('hl', on); },
      focus(o) { const ll = FR.mapLL(o); if (FR._pop) FR._pop.remove(); FR.fitCountry(map, 650); setTimeout(() => FR.openPop(map, o, [ll[1], ll[0]]), 700); }
    };
  };
  FR.openPop = (map, o, coords) => {
    if (!o) return;
    if (FR._pop) FR._pop.remove();
    const html = `<div class="pop"><div class="ph"><img src="${FR.esc(FR.thumb(o))}" alt=""></div><div class="in"><b>${FR.esc(FR.dispName(o))}</b><div class="small">${FR.esc(o.place)} · ${FR.fmtD(o.date)}${FR.mapLL(o)[0] !== o.lat ? ' · approx. location' : ''}</div><div class="row">${FR.chip(o.status)}<a class="btn btn-forest btn-sm" href="#obs-${o.id}">View ${FR.ic('ar')}</a><button class="btn btn-line btn-sm" data-see3d="${o.id}">See in 3D</button></div></div></div>`;
    const open = () => { FR._pop = new maplibregl.Popup({ offset: 34, maxWidth: '300px', closeButton: true }).setLngLat(coords).setHTML(html).addTo(map); };
    if (window.innerWidth < 861) { map.easeTo({ center: coords, offset: [0, 120], duration: 450 }); setTimeout(open, 470); } else open();
  };
  /* review rings: pulsing rings where unreviewed finds pile up */
  FR.ringLayer = (map) => {
    let mk = [];
    return {
      set(list, show) {
        mk.forEach(m => m.remove()); mk = [];
        if (!show) return;
        const c = {}; list.filter(o => ['ai', 'review', 'evidence'].includes(o.status)).forEach(o => c[o.district] = (c[o.district] || 0) + 1);
        const cen = FR.centroids();
        Object.entries(c).forEach(([d, n]) => {
          const e = document.createElement('button'); e.className = 'ring'; e.style.setProperty('--s', (44 + n * 16) + 'px'); e.setAttribute('aria-label', n + ' unreviewed in ' + d + '. Open review queue');
          e.innerHTML = `<i></i><i></i><i></i><b>${n}</b><span>${FR.esc(d)}</span>`;
          e.addEventListener('click', ev => { ev.stopPropagation(); if (FR.st.role !== 'staff') return; FR.qDistrict = d; FR.qTab = 'need'; location.hash = 'review'; });
          mk.push(new maplibregl.Marker({ element: e }).setLngLat(cen[d]).addTo(map));
        });
      }
    };
  };
  FR.distLabels = (map, show) => {
    if (!map.__labels) { const c = FR.centroids(); map.__labels = Object.keys(c).map(n => { const el = document.createElement('div'); el.className = 'dlabel'; el.textContent = n; return new maplibregl.Marker({ element: el }).setLngLat(c[n]); }); }
    map.__labels.forEach(m => show ? m.addTo(map) : m.remove());
    if (!map.__lz) { map.__lz = true; const z = () => map.getContainer().classList.toggle('zclose', map.getZoom() > 9); map.on('zoom', z); z(); }
  };
})(window.FR);
