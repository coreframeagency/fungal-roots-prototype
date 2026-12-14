/* What the model is allowed to ask for. Everything it returns is checked against these lists;
   anything else is dropped. The same shape is used by the browser to build the report. */
export const PERIODS = ['', '12m', '2026', '2025'];
export const STATUSES = ['verified', 'review', 'ai', 'evidence', 'duplicate'];
export const GROUPS = ['none', 'district', 'province', 'status', 'habitat', 'substrate', 'month', 'taxon'];
export const DISTRICTS = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla', 'Monaragala', 'Ratnapura', 'Kegalle'];
export const SECTIONS = ['map', 'district', 'taxa', 'method'];

export const reportTool = {
  name: 'build_report',
  description: 'Set up a fungi records report from the person’s request. Use only the allowed values.',
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Short report title, under 80 characters' },
      period: { type: 'string', enum: PERIODS, description: '"" for all time, "12m" for the last 12 months, or a year' },
      district: { type: 'string', description: 'One district name, or empty for all districts' },
      status: { type: 'array', items: { type: 'string', enum: STATUSES }, description: 'Which record statuses to include. Default verified, review, ai, evidence.' },
      group_by: { type: 'string', enum: GROUPS, description: 'Optional breakdown table' },
      sections: { type: 'array', items: { type: 'string', enum: SECTIONS } },
      unsupported: { type: 'string', description: 'If part of the request cannot be done with these options, say what in one sentence. Otherwise empty.' }
    },
    required: ['title']
  }
};

const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
export function validateReport(x) {
  x = x && typeof x === 'object' ? x : {};
  const district = DISTRICTS.find(d => d.toLowerCase() === clean(x.district, 40).toLowerCase()) || '';
  const status = (Array.isArray(x.status) ? x.status : []).filter(s => STATUSES.includes(s));
  const sections = (Array.isArray(x.sections) ? x.sections : []).filter(s => SECTIONS.includes(s));
  return {
    title: clean(x.title, 80) || 'Fungal records report',
    period: PERIODS.includes(x.period) ? x.period : '',
    district,
    status: [...new Set(status.length ? status : ['verified', 'review', 'ai', 'evidence'])],
    group_by: GROUPS.includes(x.group_by) ? x.group_by : 'none',
    sections: sections.length ? [...new Set(sections)] : ['district', 'taxa', 'method'],
    unsupported: clean(x.unsupported, 240)
  };
}

export const identifyTool = {
  name: 'suggest_genus',
  description: 'Suggest which fungal genera the photographed specimen may belong to. Genus level only.',
  schema: {
    type: 'object',
    properties: {
      is_fungus: { type: 'string', enum: ['yes', 'unsure', 'no'] },
      candidates: { type: 'array', maxItems: 3, items: { type: 'object', properties: { genus: { type: 'string' }, confidence: { type: 'string', enum: ['low', 'medium', 'high'] }, features: { type: 'string', description: 'Visible features that point to this genus. No edibility or safety statements.' } }, required: ['genus', 'confidence'] } },
      photos_needed: { type: 'array', items: { type: 'string', enum: ['top', 'underside', 'habitat', 'stem base', 'cross section', 'scale reference'] } },
      note: { type: 'string' }
    },
    required: ['is_fungus', 'candidates']
  }
};
const SAFETY = /\b(edible|inedible|safe to eat|safe for eating|good to eat|poisonous|toxic|deadly|delicious|can be eaten|do not eat|don't eat)\b/i;
export function validateIdentify(x) {
  x = x && typeof x === 'object' ? x : {};
  const genusOK = g => /^[A-Z][a-z]{2,30}$/.test(g);
  const cands = (Array.isArray(x.candidates) ? x.candidates : []).slice(0, 3)
    .map(c => ({ genus: clean(c.genus, 31), confidence: ['low', 'medium', 'high'].includes(c.confidence) ? c.confidence : 'low', features: SAFETY.test(String(c.features || '')) ? '' : clean(c.features, 200) }))
    .filter(c => genusOK(c.genus));
  return {
    is_fungus: ['yes', 'unsure', 'no'].includes(x.is_fungus) ? x.is_fungus : 'unsure',
    candidates: cands,
    photos_needed: (Array.isArray(x.photos_needed) ? x.photos_needed : []).filter(p => ['top', 'underside', 'habitat', 'stem base', 'cross section', 'scale reference'].includes(p)).slice(0, 4),
    note: SAFETY.test(String(x.note || '')) ? '' : clean(x.note, 240),
    disclaimer: 'This is a suggestion from a computer program, not an identification. It does not say whether a mushroom is safe to eat.'
  };
}

export const IDENTIFY_SYSTEM = 'You help a Sri Lankan fungi recording project. Suggest up to three likely genera from the photos, with honest confidence. Use "low" when features are not visible. Never state or imply whether anything is edible, safe, or poisonous. Say which extra photos would help. If it does not look like a fungus, say so.';
