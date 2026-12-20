/* Fungal Roots — core: icons, data, state, router, nav, helpers */
window.FR = (function () {
  const FR = {};

  /* ---------- icons (24px line set) ---------- */
  const P = {
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    rain: '<path d="M17.5 15a4.5 4.5 0 0 0-.4-9 6 6 0 0 0-11.4 2A3.5 3.5 0 0 0 6.5 15h11z"/><path d="M8 18.5 7 21M12 18.5 11 21M16 18.5 15 21"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5A8 8 0 1 1 21 12z"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    add: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    map: '<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r=".8"/><circle cx="3.5" cy="12" r=".8"/><circle cx="3.5" cy="18" r=".8"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    shield: '<path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6l-7-3Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m12 8 1.6 2.4L16 12l-2.4 1.6L12 16l-1.6-2.4L8 12l2.4-1.6Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17h.01"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    cr: '<path d="m9 6 6 6-6 6"/>', side: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9.5 4v16"/>', cd: '<path d="m6 9 6 6 6-6"/>', cl: '<path d="m15 6-6 6 6 6"/>',
    ar: '<path d="M5 12h14M13 6l6 6-6 6"/>', al: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.8 3 2.6 3.5 5.2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    gps: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    nav: '<path d="M3 11 21 3l-8 18-2-8-8-2Z"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19 13 11"/>',
    tree: '<path d="M12 3 6 11h3l-4 6h14l-4-6h3l-6-8Z"/><path d="M12 17v4"/>',
    log: '<ellipse cx="6" cy="12" rx="3" ry="5"/><path d="M6 7h12a3 5 0 0 1 0 10H6"/><path d="M6 10.5v3"/>',
    soil: '<path d="M3 15h18M5 19h14"/><path d="M12 15V9M12 9c-2-3-5-3-6-2 1 2 4 3 6 2ZM12 9c2-3 5-3 6-2-1 2-4 3-6 2Z"/>',
    mound: '<path d="M3 20c1-6 3-12 9-14 6 2 8 8 9 14H3Z"/><path d="M9 20v-4M14 20v-6"/>',
    down: '<path d="M12 4v12M6 11l6 6 6-6M4 20h16"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    book: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Z"/><path d="M12 6v14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    mush: '<path d="M3 11a9 7 0 0 1 18 0H3Z"/><path d="M10 11v8a2 2 0 0 0 4 0v-8"/>',
    home: '<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    ruler: '<path d="m3 17 14-14 4 4L7 21l-4-4Z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
    save: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    gills: '<path d="M3 9a9 6 0 0 1 18 0"/><path d="M3 9c3 1 15 1 18 0M6 9.6 7 14M9 10l.5 5M12 10v5.5M15 10l-.5 5M18 9.6 17 14"/>',
    mount: '<path d="m3 19 6-10 4 6 3-4 5 8H3Z"/>',
    dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><rect x="4" y="4" width="12" height="12" rx="2"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5Z"/>',
    heat: '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="5.5" opacity=".6"/><circle cx="12" cy="12" r="9" opacity=".3"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    play: '<path d="M8 5.5v13l11-6.5-11-6.5Z"/>', pause: '<path d="M8.5 5v14M15.5 5v14"/>', wifioff: '<path d="M3 3l18 18M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 4-2.4M12 9a10 10 0 0 1 7 3.9M2 9.2A15 15 0 0 1 6.2 6.6M10.6 5.1A15 15 0 0 1 22 9.2"/><circle cx="12" cy="19.5" r=".8"/>', cards: '<rect x="6" y="3" width="13" height="17" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h10"/>', vs: '<path d="M4 6l4 12 4-12M20 7.5c-.6-1.2-2-1.8-3.4-1.5-1.5.3-2.3 1.6-1.9 2.8.5 1.5 4.6 1.5 5.2 3.6.5 1.6-.7 3.3-2.7 3.6-1.5.2-2.9-.4-3.6-1.6"/>'
  };
  FR.ic = (n, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- helpers ---------- */
  // A page photo the admin can swap (Users → Site photos). Falls back to the built-in photo.
  FR.slotImg = (slot, def) => { const u = ((FR.custom || {}).images || {})[slot]; return u ? FR.mediaURL(u) : def; };
  FR.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  FR.$ = (s, r) => (r || document).querySelector(s);
  FR.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  FR.MON = MON;
  FR.parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  FR.fmtD = s => { const d = FR.parseD(s); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
  FR.fmtShort = s => { const d = FR.parseD(s); return d.getDate() + ' ' + MON[d.getMonth()]; };
  FR.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  FR.nowStamp = () => { const d = new Date(); return FR.fmtD(FR.today()) + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  /* ---------- reference data ---------- */
  FR.SPECIES = {
    trametes: { name: 'Trametes sp.', common: 'Turkey-tail bracket', group: 'Bracket', ref: 'ref-trametes', imgs: ['sp-trametes', 'trunk-brackets', 'green-bracket', 'trametes-rock'], substrate: 'Fallen wood', habitat: 'Moist and lowland forest', under: 'Pores', look: ['Thin, leathery, fan-shaped brackets', 'Concentric bands of colour and fine hairs', 'Tiny pores underneath, not gills'], lookalikes: ['Microporus sp.', 'Stereum (smooth underside)'], note: 'One of the most common wood-decay fungi. Tiers of thin brackets on dead hardwood, often after rain.' },
    microporus: { name: 'Microporus sp.', common: 'Stalked bracket', group: 'Bracket', ref: 'ref-microporus', imgs: ['sp-microporus'], substrate: 'Fallen wood', habitat: 'Humid lowland forest', under: 'Pores', look: ['Thin, funnel-like cap on a short stalk', 'Glossy concentric zones', 'Very fine pores'], lookalikes: ['Trametes sp.'], note: 'A thin, stalked polypore of fallen branches in warm, humid forest.' },
    ganoderma: { name: 'Ganoderma sp.', common: 'Woody shelf', group: 'Bracket', imgs: ['sp-ganoderma'], substrate: 'Living tree', habitat: 'Forest, gardens, plantations', under: 'Pores', look: ['Hard, woody, often perennial', 'Brown upper crust, ridged growth zones', 'White pore surface that bruises'], lookalikes: ['Other woody polypores'], note: 'Large woody brackets on trunks and stumps. Some species decay living trees.' },
    schizophyllum: { name: 'Schizophyllum commune', common: 'Split gill', group: 'Gilled', ref: 'ref-schizophyllum', imgs: ['sp-schizophyllum'], substrate: 'Fallen wood', habitat: 'Everywhere there is dead wood', under: 'Split gills', look: ['Small fans with a hairy grey-white top', 'Gill-like folds split lengthwise', 'Grows in crowded groups'], lookalikes: ['Small oyster-like fungi'], note: 'Among the most widespread fungi on Earth. Dries out and revives with rain.' },
    auricularia: { name: 'Auricularia sp.', common: 'Wood ear', group: 'Jelly', imgs: ['sp-auricularia'], substrate: 'Fallen wood', habitat: 'Moist forest and gardens', under: 'Smooth or veined', look: ['Rubbery, ear-shaped, translucent', 'Brown to reddish-brown', 'Shrivels when dry, swells after rain'], lookalikes: ['Other jelly fungi'], note: 'A jelly fungus on dead branches. Texture is the giveaway.' },
    cookeina: { name: 'Cookeina sp.', common: 'Hairy cup', group: 'Cup', imgs: ['sp-cookeina'], substrate: 'Fallen wood', habitat: 'Wet tropical forest', under: 'Inside of cup', look: ['Bright red-orange cup on a stalk', 'Rim fringed with long hairs', 'Small, on fallen twigs'], lookalikes: ['Other cup fungi'], note: 'A striking cup fungus of wet tropical forest floors.' },
    xylaria: { name: 'Xylaria sp.', common: 'Candlesnuff group', group: 'Flask', imgs: ['sp-xylaria'], substrate: 'Fallen wood', habitat: 'Moist forest', under: 'None', look: ['Thin, antler-like fingers', 'Black base, white powdery tips', 'Tough, not fleshy'], lookalikes: ['Other Xylaria'], note: 'Hard, finger-like fungi on rotting wood. Species need a microscope.' },
    pleurotus: { name: 'Pleurotus sp.', common: 'Oyster mushroom', group: 'Gilled', imgs: ['sp-pleurotus', 'stack-dark', 'oyster-macro'], substrate: 'Living tree', habitat: 'Forest and gardens, on wood', under: 'Gills', look: ['Shelf-like caps in overlapping clusters', 'Gills run down a short, off-centre stem', 'White to cream spore print'], lookalikes: ['Several wood-growing gilled fungi, some toxic'], note: 'Grows on wood and is widely cultivated. Wild lookalikes exist, so photos are never enough.' },
    lentinus: { name: 'Lentinus sp.', common: 'Saw-gill', group: 'Gilled', imgs: ['sp-lentinus'], substrate: 'Fallen wood', habitat: 'Forest edges and clearings', under: 'Gills', look: ['Tough cap, often with dark scales', 'Gill edges can look toothed', 'Grows from logs and stumps'], lookalikes: ['Pleurotus sp.'], note: 'Tough, gilled wood-decayers, common on fallen logs.' },
    termitomyces: { name: 'Termitomyces sp.', common: 'Termite mushroom', group: 'Gilled', imgs: ['sp-termitomyces'], substrate: 'Termite mound', habitat: 'Dry zone, grassland and forest edge', under: 'Gills', look: ['Large cap with a pointed central bump', 'Long rooting stem into the termite nest', 'Appears suddenly after heavy rain'], lookalikes: ['Several large gilled mushrooms, including toxic ones'], note: 'Farmed by termites inside their mounds. Fruits after rains.' },
    hygrocybe: { name: 'Hygrocybe sp.', common: 'Waxcap', group: 'Gilled', ref: 'ref-hygrocybe', imgs: ['sp-hygrocybe', 'forest-floor'], substrate: 'Leaf litter', habitat: 'Leaf litter and grassland', under: 'Gills', look: ['Small, bright, waxy caps', 'Thick, widely spaced gills', 'Often in small groups'], lookalikes: ['Small orange gilled fungi'], note: 'Bright little caps in leaf litter. Colour alone is not enough to name them.' },
    amanita: { name: 'Amanita muscaria', common: 'Fly agaric', group: 'Gilled', imgs: ['sp-amanita'], substrate: 'Soil', habitat: 'With introduced pines and other trees', under: 'Gills', look: ['Red to orange cap with white warts', 'White gills and a ring on the stem', 'Swollen base'], lookalikes: ['Other Amanita, some deadly'], toxic: true, note: 'Toxic. Included as a safety reference: Amanita includes some of the most dangerous mushrooms known.' }
  };
  FR.HAB_IMG = { 'Lowland rainforest': 'rainforest', 'Moist forest': 'moss', 'Montane forest': 'stream', 'Montane grassland': 'moss', 'Submontane forest': 'stream', 'Riverine forest': 'stream', 'Tea plantation edge': 'forest-floor', 'Botanic garden': 'forest-floor', 'Dry zone forest': 'forest-floor', 'Dry zone scrub': 'forest-floor', 'Wetland edge': 'stream', 'Home garden': 'forest-floor' };
  FR.STATUS = {
    verified: { t: 'Expert verified', i: 'shield', c: 'st-verified', col: '#4f8a5e' },
    ai: { t: 'AI suggested', i: 'spark', c: 'st-ai', col: '#d0942f' },
    review: { t: 'Awaiting review', i: 'clock', c: 'st-review', col: '#c9cfba' },
    evidence: { t: 'More photos needed', i: 'camera', c: 'st-evidence', col: '#c46a43' },
    draft: { t: 'Draft', i: 'edit', c: 'st-draft', col: '#bbb' },
    duplicate: { t: 'Flagged duplicate', i: 'dup', c: 'st-duplicate', col: '#8b72a6' },
    queued: { t: 'Waiting to upload', i: 'refresh', c: 'st-queued', col: '#7d93a0' },
    needs_info: { t: 'Question for recorder', i: 'info', c: 'st-evidence', col: '#b8794f' },
    rejected: { t: 'Not a fungus', i: 'x', c: 'st-rejected', col: '#9a8f86' }
  };
  FR.chip = st => { const s = FR.STATUS[st] || FR.STATUS.review; return `<span class="chip ${s.c}">${FR.ic(s.i, 2)}${s.t}</span>`; };
  FR.CONF = { high: 'Strong match', moderate: 'Possible match', low: 'Weak match' };
  FR.SUBSTRATES = ['Fallen wood', 'Living tree', 'Soil', 'Leaf litter', 'Termite mound', 'Dung'];
  FR.SUB_IC = { 'Fallen wood': 'log', 'Living tree': 'tree', 'Soil': 'soil', 'Leaf litter': 'leaf', 'Termite mound': 'mound', 'Dung': 'soil' };
  FR.HABITATS = ['Lowland rainforest', 'Moist forest', 'Montane forest', 'Montane grassland', 'Submontane forest', 'Riverine forest', 'Dry zone forest', 'Dry zone scrub', 'Wetland edge', 'Botanic garden', 'Tea plantation edge', 'Home garden'];
  FR.GAZ = [
    ['Sinharaja Forest Reserve', 6.40, 80.45], ['Kanneliya Forest Reserve', 6.255, 80.335], ['Udawattakele, Kandy', 7.30, 80.64], ['Peradeniya Botanic Gardens', 7.268, 80.597],
    ['Knuckles Range', 7.45, 80.78], ['Horton Plains', 6.80, 80.80], ['Hakgala Botanic Gardens', 6.925, 80.82], ['Nuwara Eliya', 6.97, 80.77], ['Kitulgala', 6.99, 80.42],
    ['Ella', 6.87, 81.05], ['Haputale', 6.77, 80.96], ['Galle', 6.05, 80.22], ['Matara', 5.95, 80.55], ['Colombo', 6.93, 79.86], ['Kandy', 7.29, 80.63], ['Ratnapura', 6.68, 80.40],
    ['Badulla', 6.99, 81.06], ['Anuradhapura', 8.31, 80.40], ['Polonnaruwa', 7.94, 81.0], ['Trincomalee', 8.57, 81.23], ['Batticaloa', 7.72, 81.70], ['Jaffna', 9.66, 80.02],
    ['Yala National Park', 6.37, 81.52], ['Wilpattu National Park', 8.45, 80.05], ['Minneriya National Park', 8.03, 80.85], ['Gal Oya National Park', 7.23, 81.45], ['Ritigala', 8.11, 80.65], ['Dambulla', 7.86, 80.65]
  ];

  /* ---------- state ---------- */
  const KEY = 'fr-demo-v2';
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  FR.st = Object.assign({ fieldMode: false, role: 'visitor', user: null, mine: [], saved: [], ov: {}, prefs: { hide: true, showName: true, contact: false } }, store);
  FR.save = () => { try { localStorage.setItem(KEY, JSON.stringify(FR.st)); return true; } catch (e) { if (FR.toast) FR.toast('This browser is out of storage. Export your records before closing the page.', 'alert'); return false; } };
  FR.BASE = [];
  FR.districts = null;

  FR.allObs = () => {
    const ov = FR.st.ov;
    const arr = FR.BASE.concat(FR.st.mine.filter(o => o.status !== 'draft' && o.status !== 'queued')).map(o => ov[o.id] ? Object.assign({}, o, ov[o.id]) : o);
    return arr.filter(o => o.status !== 'rejected' || FR.st.role === 'staff').sort((a, b) => b.date.localeCompare(a.date));
  };
  FR.get = id => { const o = FR.BASE.find(x => x.id === id) || FR.st.mine.find(x => x.id === id); if (!o) return null; return FR.st.ov[id] ? Object.assign({}, o, FR.st.ov[id]) : o; };
  FR.photos = o => {
    if (o.photos && o.photos.length) return o.photos.filter(Boolean).map(p => ({ src: p.src, label: p.label }));
    if (o.img) return [{ src: 'img/' + o.img + '.jpg', label: 'Photo' }];
    const s = FR.SPECIES[o.sp] || FR.SPECIES.trametes;
    const n = o.nphotos || 3;
    const out = [{ src: 'img/' + s.imgs[0] + '.jpg', label: 'Top' }];
    if (n > 1) out.push({ src: 'img/' + (s.imgs[1] || s.imgs[0]) + '.jpg', label: s.imgs[1] ? 'Side' : 'Detail' });
    if (n > 2) out.push({ src: 'img/' + (FR.HAB_IMG[o.habitat] || 'rainforest') + '.jpg', label: 'Habitat' });
    return out;
  };
  FR.thumb = o => FR.photos(o)[0].src;
  FR.spImg = s => 'img/' + (s.ref || s.imgs[0]) + '.jpg';
  FR.idName = o => (FR.SPECIES[o.sp] || {}).name || 'Unidentified';
  FR.aiName = o => o.ai && o.ai[0] ? (FR.SPECIES[o.ai[0]] || {}).name : 'No suggestion';
  FR.dispName = o => o.status === 'verified' ? FR.idName(o) : (o.ai && o.ai[0] ? FR.aiName(o) : 'Unidentified');
  /* Location policy: public views are approximate (about 5 km) unless the contributor chose to show the exact point and the species is not flagged sensitive.
     Reviewers, admins and the person who recorded it always see the exact point. */
  FR.exactPublic = o => o.exact === true && !o.sensitive;
  FR.pubLL = o => FR.exactPublic(o) ? [o.lat, o.lon] : [Math.round(o.lat * 20) / 20, Math.round(o.lon * 20) / 20];
  FR.mapLL = o => (FR.st.role === 'staff' || (FR.me && o.by && o.by === FR.me.name)) ? [o.lat, o.lon] : FR.pubLL(o);

  /* ---------- offline field mode ---------- */
  FR.offline = () => !!FR.st.fieldMode || (typeof navigator.onLine === 'boolean' && !navigator.onLine);
  FR.netPill = () => { const p = FR.$('#net'); if (!p) return; const off = FR.offline(); p.hidden = !off; p.title = FR.st.fieldMode ? 'Field mode is on: finds save to this device' : 'No connection: finds save to this device'; };
  FR.setField = on => { FR.st.fieldMode = on; FR.save(); FR.netPill(); if (!on) FR.syncOutbox(); else FR.toast('Field mode on: finds save to this phone', 'refresh'); };
  FR.syncOutbox = () => {
    if (FR.offline()) return 0;
    const q = FR.st.mine.filter(o => o.status === 'queued'); if (!q.length) return 0;
    FR.toast('Preparing ' + q.length + ' locally saved find' + (q.length > 1 ? 's' : '') + '…', 'refresh');
    q.forEach((o, i) => setTimeout(() => { o.status = 'ai'; o.aiPending = true; o.submitted = FR.nowStamp(); FR.save(); if (i === q.length - 1) { FR.toast('Demo finds are ready for the simulated identification step.', 'check'); if (/^#(mine|profile)/.test(location.hash)) { FR.keepScroll = true; FR.route(); } } }, 700 * (i + 1)));
    return q.length;
  };
  window.addEventListener('online', () => { FR.netPill(); FR.syncOutbox(); });
  window.addEventListener('offline', FR.netPill);

  /* ---------- UI bits ---------- */
  let tt;
  FR.toast = (msg, icon) => { const t = FR.$('#toast'); t.innerHTML = FR.ic(icon || 'check', 2) + '<span>' + FR.esc(msg) + '</span>'; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800); };
  FR.dialog = (html, onOpen) => { const d = FR.$('#dlg'); FR.$('#dlgBox').innerHTML = html; d.classList.add('open'); const f = FR.$('#dlgBox button, #dlgBox input, #dlgBox select'); if (f) f.focus(); if (onOpen) onOpen(FR.$('#dlgBox')); };
  FR.closeDlg = () => FR.$('#dlg').classList.remove('open');
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { FR.closeDlg(); FR.$('#roleMenu').classList.remove('open'); if (document.body.classList.contains('menu-open')) { FR.menu(false); FR.$('#burger').focus(); } } });
  document.addEventListener('click', e => { if (e.target.id === 'dlg') FR.closeDlg(); if (e.target.closest('[data-close]')) FR.closeDlg(); });

  FR.obsCard = (o, opts) => {
    const showSt = o.status;
    return `<a class="oc${opts && opts.hl ? ' hl' : ''}" href="#obs-${o.id}" data-id="${o.id}">
      <span class="ph"><img src="${FR.esc(FR.thumb(o))}" alt="" loading="lazy"></span>
      <span><b>${FR.esc(FR.dispName(o))}</b>${FR.chip(showSt)}
      <span class="meta"><span>${FR.ic('pin')}${FR.esc(o.place)}</span><span>${FR.ic('cal')}${FR.fmtShort(o.date)} ${o.date.slice(0, 4)}</span></span></span>
      ${FR.ic('cr')}</a>`;
  };
  FR.obsRow = o => `<a class="orow" href="#obs-${o.id}"><span>${FR.chip(o.status)}</span><span>${FR.esc(o.place)}, ${FR.esc(o.district)}</span><span class="small num">${FR.fmtD(o.date)}</span>${FR.ic('cr')}</a>`;
  FR.findCard = o => `<a class="find" href="#obs-${o.id}"><img src="${FR.esc(FR.thumb(o))}" alt="${FR.esc(FR.dispName(o))}" loading="lazy">${FR.chip(o.status)}
      <span class="cap glass-d"><b>${FR.esc(FR.dispName(o))}</b><span>${FR.esc(o.place)} · ${FR.fmtShort(o.date)} ${o.date.slice(0, 4)}</span></span></a>`;

  FR.download = async (filename, data, mime) => {
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename, data: data instanceof Blob ? data : new Blob([data], { type: mime }) }); FR.toast('Saved ' + filename, 'down'); return true; }
    } catch (e) { if (e && e.code === 'declined') { FR.toast('Download cancelled', 'info'); return false; } }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime })); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); FR.toast('Download started', 'down'); return true; } catch (e) { }
    FR.toast('Downloads are blocked here. Use Copy instead.', 'alert'); return false;
  };
  FR.copy = async (text, label) => { try { await navigator.clipboard.writeText(text); FR.toast((label || 'Copied') + ' to clipboard', 'copy'); } catch (e) { FR.toast('Copy blocked by the browser', 'alert'); } };

  /* ---------- roles + nav ---------- */
  const ROLES = {
    visitor: { l: 'Visitor', d: 'Public website', ini: 'V' },
    contributor: { l: 'Contributor', d: 'Records finds', ini: '' },
    staff: { l: 'Review team', d: 'Reviews and reports', ini: '' }
  };
  FR.ROLES = ROLES;
  const TABS = {
    visitor: [['explore', 'Explore', 'map'], ['species', 'Species', 'mush'], ['projects', 'Projects', 'flag'], ['stories', 'Stories', 'book'], ['about', 'About', 'info']],
    contributor: [['explore', 'Explore', 'map'], ['species', 'Species', 'mush'], ['projects', 'Projects', 'flag'], ['stories', 'Stories', 'book'], ['about', 'About', 'info'], '|', ['mine', 'My finds', 'list'], ['profile', 'Profile', 'user']],
    staff: [['explore', 'Explore', 'map'], ['species', 'Species', 'mush'], ['projects', 'Projects', 'flag'], ['stories', 'Stories', 'book'], '|', ['review', 'Review', 'shield'], ['team', 'Inbox', 'chat'], ['dashboard', 'Research', 'chart'], ['reports', 'Reports', 'file'], ['cms', 'Blog', 'edit'], ['users', 'Users', 'users']]
  };
  const MTABS = {
    visitor: [['home', 'Home', 'home'], ['explore', 'Explore', 'map'], 'rec', ['stories', 'Stories', 'book'], ['signin', 'Sign in', 'user']],
    contributor: [['home', 'Home', 'home'], ['explore', 'Explore', 'map'], 'rec', ['mine', 'My finds', 'list'], ['profile', 'Profile', 'user']],
    staff: [['explore', 'Explore', 'map'], ['review', 'Review', 'shield'], 'rec', ['dashboard', 'Research', 'chart'], ['reports', 'Reports', 'file']]
  };
  const ALIAS = { project: 'projects', cmse: 'cms', compare: 'explore', obs: 'explore', sp: 'species', story: 'stories', rv: 'review', ai: 'mine', sent: 'mine', record: 'record' };
  /* Numbers in stat tiles count up once when they appear. Skipped when the person prefers reduced motion. */
  FR.countUps = (root) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (root || document).querySelectorAll('.kpi b.num:not([data-cu])').forEach(el => {
      el.dataset.cu = '1'; const t = el.textContent.trim(); if (!/^\d{1,6}$/.test(t)) return;
      const to = +t; if (to < 2) return; const t0 = performance.now(), dur = 650;
      const tick = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(tick); else el.textContent = to; };
      el.textContent = '0'; requestAnimationFrame(tick);
    });
  };
  try { new MutationObserver(() => FR.countUps()).observe(document.getElementById('app') || document.body, { childList: true, subtree: true }); } catch (e) { }
  FR.paintDot = () => {
    const me = FR.me, dot = FR.$('#roleDot'), src = FR.avatarSrc && FR.avatarSrc(me);
    if (!me) dot.innerHTML = FR.ic('user');
    else if (src) dot.innerHTML = `<img src="${FR.esc(src)}" alt="">`;
    else dot.textContent = FR.initials(me.name);
    dot.classList.toggle('has-img', !!src);
  };
  FR.okTab = k => k === 'users' ? FR.isAdmin : (!FR.permOf(k) || FR.st.role !== 'staff' || FR.can(FR.permOf(k)));
  // Staff phones: the four most useful screens this person can open, with Record in the middle.
  const staffMobile = () => { const L = [['explore', 'Explore', 'map'], ['review', 'Review', 'shield'], ['dashboard', 'Research', 'chart'], ['reports', 'Reports', 'file'], ['cms', 'Blog', 'edit'], ['projects', 'Projects', 'flag'], ['stories', 'Stories', 'book']].filter(t => FR.okTab(t[0])).slice(0, 4); L.splice(2, 0, 'rec'); return L; };
  FR.renderNav = (route) => {
    const r = FR.st.role, cur = ALIAS[route] || route;
    const okTab = FR.okTab;
    const tabsFor = TABS[r].filter(t => t !== '|' ? okTab(t[0]) : true);
    FR.$('#tabs').innerHTML = '<span class="ind" id="ind"></span>' + tabsFor.map(t => t === '|' ? '<span class="sep"></span>' : `<a href="#${t[0]}"${cur === t[0] ? ' aria-current="page"' : ''}>${FR.ic(t[2])}<span>${t[1]}</span></a>`).join('');
    FR.$('#tabbar').innerHTML = (r === 'staff' ? staffMobile() : MTABS[r]).map(t => t === 'rec' ? `<a class="fab" href="#record" aria-label="Record a find"><i>${FR.ic('add', 2.2)}</i><b>Record</b></a>` : `<a href="#${t[0]}"${cur === t[0] ? ' aria-current="page"' : ''}>${FR.ic(t[2])}<span>${t[1]}</span></a>`).join('');
    // Signed out and sign-up open: the nav button invites people to join; otherwise it records a find.
    const canJoin = !FR.me && FR.site && FR.site.signupMode && FR.site.signupMode !== 'closed';
    FR.$('#navRec').innerHTML = canJoin ? FR.ic('user', 2) + 'Join' : FR.ic('plus', 2) + 'Record a find';
    FR.$('#navRec').setAttribute('href', canJoin ? '#signup' : '#record');
    const me = FR.me;
    FR.$('#roleLbl').textContent = me ? me.name.split(' ')[0] : 'Sign in';
    FR.paintDot();
    FR.$('#roleMenu').innerHTML = me
      ? `<div class="mh">${FR.esc(me.name)}<span class="d" style="display:block;text-transform:none;letter-spacing:0;font-weight:500">${FR.esc(me.email)} · ${me.role === 'admin' ? 'Admin' : me.role === 'reviewer' ? 'Reviewer' : 'Contributor'}</span></div>`
        + (r === 'contributor' ? `<a href="#mine">${FR.ic('list')}My finds</a><a href="#cards">${FR.ic('star')}Field cards</a><a href="#messages">${FR.ic('chat')}Messages</a><a href="#profile">${FR.ic('user')}Profile</a>` : `<a href="#review">${FR.ic('shield')}Review queue</a><a href="#team">${FR.ic('chat')}Team inbox</a><a href="#cards">${FR.ic('star')}Field cards</a>`)
        + (FR.isAdmin ? `<a href="#users">${FR.ic('users')}Users and logins</a><a href="#home" data-edit-site>${FR.ic('edit')}Edit site text and photos</a>` : '')
        + `<button data-avatar="1">${FR.ic('camera')}Profile picture</button><a href="#password">${FR.ic('lock')}Change password</a><button data-signout="1">${FR.ic('logout')}Sign out</button>`
      : `<a href="#signin">${FR.ic('user')}Sign in</a>${canJoin ? `<a href="#signup">${FR.ic('plus')}Create an account</a>` : ''}<a href="#about">${FR.ic('info')}About Fungal Roots</a>`;
    requestAnimationFrame(moveInd);
    FR.renderMenu(cur);
    FR.netPill();
  };
  const DESC = { cards: 'Your collection of species cards', inbox: 'News about your finds', contact: 'Questions and partnerships', home: 'Start here', explore: 'Map of sightings', species: 'Fungi profiles', stories: 'Field notes and how-tos', about: 'Who we are', brand: 'Logo, colour and type', mine: 'Your record of finds', profile: 'Account and privacy', review: 'Verify sightings', dashboard: 'Charts and coverage', reports: 'Build and export reports', signin: 'Record and follow your finds' };
  DESC.compare = 'Two districts side by side'; DESC.projects = 'Surveys, walks and forays'; DESC.cms = 'Write and edit stories'; DESC.users = 'Create and manage logins';
  const MMENU = { visitor: ['home', 'explore', 'compare', 'species', 'projects', 'stories', 'about', 'signin'], contributor: ['home', 'explore', 'mine', 'cards', 'messages', 'profile', 'projects', 'compare', 'species', 'stories'], staff: ['review', 'team', 'dashboard', 'reports', 'cms', 'users', 'profile', 'explore', 'projects', 'compare', 'species'] };
  const LBL = { messages: ['Messages', 'chat'], team: ['Team inbox', 'chat'], conv: ['Conversation', 'chat'], cards: ['Field cards', 'star'], inbox: ['Notifications', 'bell'], contact: ['Contact', 'mail'], recorder: ['Recorder', 'user'], home: ['Home', 'home'], signin: ['Sign in', 'user'], signup: ['Join', 'user'], compare: ['Compare districts', 'vs'] };
  Object.values(TABS).flat().forEach(t => { if (Array.isArray(t)) LBL[t[0]] = [t[1], t[2]]; });
  FR.renderMenu = (cur) => {
    const r = FR.st.role;
    FR.$('#mmenu').innerHTML = `<ul class="mm-list">${MMENU[r].filter(FR.okTab).map((k, i) => `<li><a href="#${k}" style="--i:${i}"${cur === k ? ' aria-current="page"' : ''}><i>${FR.ic(LBL[k][1])}</i><span><b>${LBL[k][0]}</b><small>${DESC[k]}</small></span>${FR.ic('cr')}</a></li>`).join('')}</ul>
      <div class="mm-sec">${FR.me ? `<h4>${FR.esc(FR.me.name)}</h4><div class="row" style="gap:8px"><a class="btn btn-line btn-sm" href="#password">${FR.ic('lock')}Password</a><button class="btn btn-line btn-sm" data-signout="1">${FR.ic('logout')}Sign out</button></div>` : `<div class="row" style="gap:8px;flex-wrap:nowrap"><a class="btn btn-line" style="flex:1" href="#signin">${FR.ic('user')}Sign in</a>${FR.site && FR.site.signupMode && FR.site.signupMode !== 'closed' ? `<a class="btn btn-forest" style="flex:1" href="#signup">${FR.ic('plus')}Join</a>` : ''}</div>`}</div>
      <div class="mm-sec">${FR.langPicker ? FR.langPicker('mm-langs') : ''}<a class="btn btn-ochre btn-block" href="#record">${FR.ic('plus', 2)}Record a find</a><div class="mm-foot"><a href="#about">About</a><a href="#page-privacy">Privacy</a><a href="#page-terms">Terms</a></div></div>`;
  };
  FR.menu = open => {
    document.body.classList.toggle('menu-open', open);
    const b = FR.$('#burger'); b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) { const a = FR.$('#mmenu a'); a && a.focus({ preventScroll: true }); FR.$('#nav').classList.add('dark'); FR.$('#nav').classList.remove('light'); FR.$('#navlogo').src = 'img/mark-white.png'; } else FR.tone();
  };
  FR.$('#burger').addEventListener('click', () => FR.menu(!document.body.classList.contains('menu-open')));
  FR.$('#mmenu').addEventListener('click', e => { if (e.target.closest('a')) FR.menu(false); });
  /* Tablet widths: links that do not fit move into a More menu instead of scrolling out of sight. */
  FR.fitTabs = () => {
    const t = FR.$('#tabs'); if (!t || getComputedStyle(t).display === 'none') return;
    const old = t.querySelector('.more'); if (old) old.remove();
    const links = [...t.querySelectorAll(':scope > a')]; links.forEach(a => a.classList.remove('ov'));
    t.querySelectorAll(':scope > .sep').forEach(x => x.classList.remove('ov'));
    if (t.scrollWidth <= t.clientWidth + 1) return;
    const more = document.createElement('div'); more.className = 'more';
    more.innerHTML = `<button type="button" class="more-b" aria-expanded="false" aria-haspopup="true">More${FR.ic('cd')}</button><div class="more-m" role="menu"></div>`;
    t.appendChild(more);
    for (let i = links.length - 1; i > 0 && t.scrollWidth > t.clientWidth + 1; i--) { links[i].classList.add('ov'); const p = links[i].previousElementSibling; if (p && p.classList.contains('sep')) p.classList.add('ov'); }
    const hidden = links.filter(a => a.classList.contains('ov'));
    more.querySelector('.more-m').innerHTML = hidden.map(a => `<a role="menuitem" href="${a.getAttribute('href')}"${a.getAttribute('aria-current') ? ' aria-current="page"' : ''}>${a.innerHTML}</a>`).join('');
    const b = more.querySelector('.more-b');
    if (hidden.some(a => a.getAttribute('aria-current'))) b.classList.add('cur');
    b.onclick = e => { e.stopPropagation(); const o = !more.classList.contains('open'); more.classList.toggle('open', o); b.setAttribute('aria-expanded', o); };
    more.querySelector('.more-m').onclick = () => more.classList.remove('open');
  };
  document.addEventListener('click', e => { if (!e.target.closest('.more')) { const m = document.querySelector('#tabs .more.open'); if (m) { m.classList.remove('open'); m.querySelector('.more-b').setAttribute('aria-expanded', 'false'); } } });
  function moveInd() { FR.fitTabs(); const a = FR.$('#tabs a[aria-current=page]:not(.ov)') || FR.$('#tabs .more-b.cur'), ind = FR.$('#ind'); if (!ind) return; if (!a) { ind.style.opacity = 0; return; } ind.style.opacity = 1; ind.style.left = a.offsetLeft + 'px'; ind.style.width = a.offsetWidth + 'px'; }
  window.addEventListener('resize', () => requestAnimationFrame(moveInd));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(moveInd));
  try { new ResizeObserver(() => requestAnimationFrame(moveInd)).observe(FR.$('#tabs')); } catch (e) { }
  FR.$('#roleBtn').addEventListener('click', e => { e.stopPropagation(); const m = FR.$('#roleMenu'); m.classList.toggle('open'); FR.$('#roleBtn').setAttribute('aria-expanded', m.classList.contains('open')); });
  document.addEventListener('click', e => {
    const so = e.target.closest('[data-signout]');
    if (so) { FR.$('#roleMenu').classList.remove('open'); FR.menu(false); FR.signOut(); return; }
    if (e.target.closest('[data-avatar]')) { FR.$('#roleMenu').classList.remove('open'); FR.menu(false); FR.avatarDialog(); return; }
    if (e.target.closest('#roleMenu a')) FR.$('#roleMenu').classList.remove('open');
    if (!e.target.closest('#role')) FR.$('#roleMenu').classList.remove('open');
  });
  /* nav tone: dark glass over photography, light glass on paper */
  FR.heroEl = null;
  FR.tone = () => {
    if (document.body.classList.contains('menu-open')) return;
    const nav = FR.$('#nav'); let dark = false;
    if (FR.forceTone) dark = FR.forceTone === 'dark';
    else if (FR.heroEl) { const r = FR.heroEl.getBoundingClientRect(); dark = r.bottom > 90; }
    nav.classList.toggle('dark', dark); nav.classList.toggle('light', !dark);
    FR.$('#navlogo').src = dark || document.documentElement.dataset.theme === 'dark' ? 'img/mark-white.png' : 'img/mark-green.png';
  };
  window.addEventListener('scroll', FR.tone, { passive: true });

  /* ---------- router ---------- */
  FR.views = {};
  FR.cleanup = [];
  FR.views.notfound = app => {
    FR.title = 'Page not found';
    app.innerHTML = `<section class="page-top grain paper" style="min-height:100svh"><div class="wrap"><div class="empty" style="padding:64px 24px">${FR.ic('search')}<b>Page not found</b>The link may be old or mistyped.<div class="row" style="justify-content:center;margin-top:16px;gap:8px"><a class="btn btn-forest" href="#home">Go home</a><a class="btn btn-line" href="#explore">Open the map</a></div></div></div></section>`;
  };
  FR.route = () => {
    let h = decodeURIComponent(location.hash.slice(1)) || 'home';
    const i = h.indexOf('-'); const key = i > 0 ? h.slice(0, i) : h; const param = i > 0 ? h.slice(i + 1) : '';
    const view = FR.views[key] ? key : (h === 'home' ? 'home' : 'notfound');
    FR.cleanup.forEach(f => { try { f(); } catch (e) { } }); FR.cleanup = [];
    if (document.body.classList.contains('menu-open')) FR.menu(false);
    if (FR.closeDlg && document.querySelector('#dlg.open')) FR.closeDlg();
    const lb = document.getElementById('lbx'); if (lb) { lb.remove(); document.body.classList.remove('lbx-open'); }
    FR.heroEl = null; FR.forceTone = null;
    document.body.classList.remove('flow');
    const app = FR.$('#app');
    FR.renderNav(view);
    app.classList.remove('vin'); void app.offsetWidth; app.classList.add('vin');
    try { FR.views[view](app, param); }
    catch (err) { console.error(err); app.innerHTML = `<div class="wrap page-top"><div class="empty">${FR.ic('alert')}<b>Something went wrong</b>This screen could not load. <a href="#home">Go home</a></div></div>`; }
    if (!FR.keepScroll) window.scrollTo(0, 0); FR.keepScroll = false;
    FR.tone();
    document.title = (FR.title ? FR.title + ' · ' : '') + (FR.siteName || 'Fungal Roots Sri Lanka'); FR.title = '';
  };
  window.addEventListener('hashchange', FR.route);
  // Staff screens by permission: a custom role may hold only some of them.
  const PERM_OF = { review: 'review', rv: 'review', dashboard: 'reports', reports: 'reports', cms: 'stories', cmse: 'stories' };
  FR.permOf = k => PERM_OF[k];
  FR.staffHome = () => FR.can('review') ? 'review' : FR.can('stories') ? 'cms' : FR.can('reports') ? 'dashboard' : FR.can('projects') ? 'projects' : 'explore';
  FR.need = (role, app) => {
    const r = FR.st.role;
    if (['review', 'stories', 'reports', 'projects'].includes(role)) {
      if (r === 'visitor') { FR.afterSignIn = location.hash.slice(1); location.hash = 'signin'; return false; }
      if (FR.me && FR.me.mustChangePassword) { location.hash = 'password'; return false; }
      if (!FR.can(role)) { app.innerHTML = `<section class="page-top grain paper" style="min-height:70svh"><div class="wrap"><div class="empty" style="padding:64px 24px">${FR.ic('lock')}<b>Not part of your role</b>Ask an admin if you need this page.<div class="row" style="justify-content:center;margin-top:16px"><a class="btn btn-forest" href="#${FR.staffHome()}">Go to your start page</a></div></div></div></section>`; return false; }
      return true;
    }
    if (r === 'visitor') { FR.afterSignIn = location.hash.slice(1); location.hash = 'signin'; return false; }
    if (FR.me && FR.me.mustChangePassword) { location.hash = 'password'; return false; }
    if ((role === 'staff' && r !== 'staff') || (role === 'admin' && !FR.isAdmin)) {
      app.innerHTML = `<section class="auth"><div class="ph"><img src="${FR.esc(FR._featured ? FR.mediaURL(FR._featured.src) : FR.slotImg('access', 'img/mist-tea.jpg'))}" alt="${FR._featured ? 'Image of the week' : 'Tea bushes and tall trees in hill-country mist'}"></div><div class="f"><h1 style="font-size:clamp(36px,4vw,56px);margin:10px 0 14px">${role === 'admin' ? 'Admin only' : 'Review team only'}</h1><p class="lede">${role === 'admin' ? 'Logins and roles are managed by a Fungal Roots admin.' : 'This area is for the Fungal Roots review team. Ask an admin if you need reviewer access.'}</p><div class="row" style="margin-top:18px"><a class="btn btn-line" href="#home">Back to site</a></div></div></section>`;
      return false;
    }
    return true;
  };

  return FR;
})();
