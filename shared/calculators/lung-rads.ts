import type { Calculator, ChartFlow, ChoiceField, Choices, Field, FlowBranch, FlowNode, FlowRange, NumberField, Outcome, Values } from './types.ts';

// BC Lung Screening Protocol v2.0 (assessment categories released January 2026), in the BC
// Cancer Lung Screening Program's Standards and Protocols (April 2026), §5.1, p15: the
// owner's ruling (B1-lung-rads-01) makes it the lead for lung cancer screening, with
// Lung-RADS v2026 as the "differs" note. The page is docs/audit layout's `lung-rads`.
//
// The protocol is one table: categories 1 to 5 as rows, findings at the baseline LDCT and at
// follow-up as columns. At baseline most nodules are graded by the PanCan nodule risk score
// (the program's CAD gives it); at follow-up by volume (new nodules) or volume doubling time
// (existing ones). Its thresholds are percentages, mm³ and days with edges that differ in
// whether they are included, so the chart is a flow with explicit ranges, not a size table.
//
// Where the table's rows overlap or leave a hole, this module reads it literally and the
// questions are the owner's (notes/lung-rads.md):
// - a row naming a finding (perifissural, ground glass, fat, popcorn) is used for that
//   finding instead of the risk-score rows;
// - perifissural < 10 mm is category 1 (the row across both columns) and exactly 10 mm is 2
//   (the baseline row "≤ 10 mm"); over 10 mm no perifissural row applies, so the score does;
// - holes (a new part-solid nodule's solid part 113–268 mm³, a new ground-glass nodule of
//   exactly 524 mm³, a new cystic nodule's solid part from 268 mm³, a solid part over 34 mm³
//   in pure ground glass, a cystic nodule with a score of 5 to < 30%) end at "not graded".
// The wording is clinical text the owner signs off.

const exam: ChoiceField = {
  kind: 'choice',
  key: 'exam',
  label: 'Screen',
  options: [
    { value: 'baseline', label: 'Baseline (first LDCT)' },
    { value: 'follow-up', label: 'Follow-up' },
  ],
};

const CATEGORY_5_HINT =
  'Category 5: suspicious of malignancy, needing respirology or thoracic surgery (e.g. airway nodule unlikely to be mucus, previously unknown mediastinal mass, nodes over 15 mm short axis or significantly enlarging, new pleural effusion or enlarging pleural mass), or a suspicious nodule needing contrast-enhanced CT.';

const finding: ChoiceField = {
  kind: 'choice',
  key: 'finding',
  label: 'Most suspicious finding',
  options: [
    { value: 'none', label: 'No nodules' },
    { value: 'calcified', label: 'Complete, central or lamellated calcification' },
    { value: 'perifissural', label: 'Perifissural nodule' },
    { value: 'fat', label: 'Fat, or popcorn calcification' },
    { value: 'ground-glass', label: 'Ground-glass nodule' },
    { value: 'inflammatory', label: 'Suspected inflammation or infection' },
    { value: 'multilocular', label: 'Multilocular atypical cyst' },
    { value: 'solid', label: 'Solid or part-solid nodule' },
    { value: 'cystic', label: 'Cystic nodule' },
    { value: 'cat5', label: 'Category 5 finding' },
  ],
  hint: CATEGORY_5_HINT,
  when: { exam: ['baseline'] },
};

const size: NumberField = {
  key: 'size',
  label: 'Average diameter',
  unit: 'mm',
  min: 1,
  max: 100,
  step: 0.1,
  placeholder: '8',
  hint: 'Perifissural or ground-glass nodule',
  when: { exam: ['baseline'], finding: ['perifissural', 'ground-glass'] },
};

const risk: NumberField = {
  key: 'risk',
  label: 'Nodule risk score',
  unit: '%',
  min: 0,
  max: 100,
  step: 0.1,
  placeholder: '2.5',
  hint: 'PanCan nodule risk score',
  when: { exam: ['baseline'], finding: ['perifissural', 'solid', 'cystic'] },
};

const change: ChoiceField = {
  kind: 'choice',
  key: 'change',
  label: 'Most suspicious finding',
  options: [
    { value: 'none', label: 'No nodules' },
    { value: 'calcified', label: 'Complete, central or lamellated calcification' },
    { value: 'perifissural', label: 'Perifissural nodule under 10 mm' },
    { value: 'stable', label: 'Existing nodule, stable' },
    { value: 'growing', label: 'Existing nodule, growing' },
    { value: 'new', label: 'New nodule, or new solid part in ground glass' },
    { value: 'cat5', label: 'Category 5 finding' },
  ],
  hint: CATEGORY_5_HINT,
  when: { exam: ['follow-up'] },
};

const type: ChoiceField = {
  kind: 'choice',
  key: 'type',
  label: 'New finding',
  options: [
    { value: 'solid', label: 'Solid nodule' },
    { value: 'cystic', label: 'Cystic nodule' },
    { value: 'part-solid', label: 'Part-solid nodule' },
    { value: 'ground-glass', label: 'Ground-glass nodule' },
    { value: 'ggn-solid', label: 'Solid part in pure ground glass' },
  ],
  when: { exam: ['follow-up'], change: ['new'] },
};

const vol: NumberField = {
  key: 'vol',
  label: 'Volume',
  unit: 'mm³',
  min: 1,
  max: 100000,
  step: 1,
  placeholder: '120',
  hint: 'Solid or ground-glass nodule',
  when: { exam: ['follow-up'], change: ['new'], type: ['solid', 'ground-glass'] },
};

const part: NumberField = {
  key: 'part',
  label: 'Solid part volume',
  unit: 'mm³',
  min: 1,
  max: 100000,
  step: 1,
  placeholder: '60',
  hint: 'Cystic: its largest solid part',
  when: { exam: ['follow-up'], change: ['new'], type: ['cystic', 'part-solid', 'ggn-solid'] },
};

const vdt: NumberField = {
  key: 'vdt',
  label: 'Doubling time',
  unit: 'days',
  min: 1,
  max: 10000,
  step: 1,
  placeholder: '500',
  hint: 'Volume doubling time since first seen; part solid: the solid part',
  when: { exam: ['follow-up'], change: ['growing'] },
};

const FIELDS: readonly Field[] = [exam, finding, size, risk, change, type, vol, part, vdt];

// The ends: the table's management column, worded as the page gives it.
const END = {
  c1: 'Category 1: return to screening in 2 years',
  c2: 'Category 2: return to screening in 1 year',
  c3: 'Category 3: repeat LDCT in 3 months',
  c4: 'Category 4: diagnostic referral, arranged by the program',
  c5: 'Category 5: diagnostic referral, arranged by the program',
  'no-row': 'Not graded by the protocol’s table',
} as const;
type EndId = keyof typeof END;

// The minimum Impression for each category (Radiology Report Guidelines, p16).
const IMPRESSION: Record<number, string> = {
  1: 'Normal findings.',
  2: 'Low chance of cancer.',
  3: 'Early recall LDCT to be arranged by the screening program.',
  4: 'Abnormal screen. Fast-track diagnostic work-up referral to be arranged by the screening program.',
  5: 'Abnormal screen. Fast-track diagnostic work-up referral to be arranged by the screening program.',
};

const NOTE = {
  // Table, category 4 (baseline and follow-up).
  review: 'Under 15 mm (1767 mm³) average diameter: the MI lead or designate reviews it before it is signed off as category 4.',
  // Table, note d (on the baseline ground-glass row).
  groundGlassCad: 'Confirm there is no solid part with the part-solid CAD.',
  // Table, note e (on the new ground-glass row of category 3 and the new nodule row of category 4).
  infection: 'Over 524 mm³, or in a cluster, a new nodule may be inflammation or infection: consider follow-up in 2 to 3 months before biopsy.',
  // The holes in the table, one per branch that ends at "not graded".
  holePartSolid: 'The table grades a new part-solid nodule’s solid part under 34, 34 to under 113, and over 268 mm³; it has no row for 113 to 268 mm³.',
  holeCystic: 'The table grades a new cystic nodule’s solid part under 34 and 34 to under 268 mm³; it has no row from 268 mm³.',
  holeGroundGlass: 'The table grades a new ground-glass nodule under 524 mm³ and over 524 mm³ (10 mm), not 524 mm³ itself.',
  holeGgnSolid: 'The table grades a new solid part in pure ground glass only up to 34 mm³ (4 mm).',
  holeCysticScore: 'The table’s category 3 score row names solid, part-solid and ground-glass nodules, not cystic ones.',
} as const;

// Notes that go with a branch taken (the table's note letters sit on those rows).
const BRANCH_NOTES: Record<string, readonly string[]> = {
  'vs-ge268': [NOTE.infection],
  'vps-gt268': [NOTE.infection],
  'vg-gt524': [NOTE.infection],
  'vps-113-268': [NOTE.holePartSolid],
  'vc-ge268': [NOTE.holeCystic],
  'vg-524': [NOTE.holeGroundGlass],
  'vgs-gt34': [NOTE.holeGgnSolid],
  'cr-5-30': [NOTE.holeCysticScore],
};

const branch = (id: string, label: string, next: string, extra: { value?: string; range?: FlowRange }): FlowBranch => ({ id, label, next, ...extra });
const pick = (id: string, label: string, value: string, next: string) => branch(id, label, next, { value });
const span = (id: string, label: string, range: FlowRange, next: string) => branch(id, label, next, { range });

const riskLadder = (prefix: string, cat3: string): FlowBranch[] => [
  span(`${prefix}-lt1-5`, '< 1.5%', { gte: 0, lt: 1.5 }, 'c1'),
  span(`${prefix}-1-5-5`, '1.5% to < 5%', { gte: 1.5, lt: 5 }, 'c2'),
  span(`${prefix}-5-30`, '5% to < 30%', { gte: 5, lt: 30 }, cat3),
  span(`${prefix}-ge30`, '≥ 30%', { gte: 30, lte: 100 }, 'c4'),
];

const NODES: readonly FlowNode[] = [
  {
    id: 'exam',
    text: 'Screen',
    key: 'exam',
    branches: [pick('exam-baseline', 'Baseline (first LDCT)', 'baseline', 'finding'), pick('exam-follow-up', 'Follow-up', 'follow-up', 'change')],
  },
  {
    id: 'finding',
    text: 'Baseline: most suspicious finding',
    key: 'finding',
    branches: [
      pick('finding-none', 'No nodules', 'none', 'c1'),
      pick('finding-calcified', 'Complete, central or lamellated calcification', 'calcified', 'c1'),
      pick('finding-perifissural', 'Perifissural nodule', 'perifissural', 'perifissural-size'),
      pick('finding-fat', 'Fat, or popcorn calcification', 'fat', 'c2'),
      pick('finding-ground-glass', 'Ground-glass nodule', 'ground-glass', 'ggn-size'),
      pick('finding-inflammatory', 'Suspected inflammation or infection', 'inflammatory', 'c3'),
      pick('finding-multilocular', 'Multilocular atypical cyst', 'multilocular', 'c4'),
      pick('finding-solid', 'Solid or part-solid nodule', 'solid', 'risk'),
      pick('finding-cystic', 'Cystic nodule', 'cystic', 'cystic-risk'),
      pick('finding-cat5', 'Category 5 finding', 'cat5', 'c5'),
    ],
  },
  {
    id: 'perifissural-size',
    text: 'Perifissural nodule: average diameter',
    key: 'size',
    branches: [
      span('pf-lt10', '< 10 mm', { gt: 0, lt: 10 }, 'c1'),
      span('pf-10', '10 mm', { gte: 10, lte: 10 }, 'c2'),
      span('pf-gt10', '> 10 mm', { gt: 10 }, 'risk'),
    ],
  },
  {
    id: 'ggn-size',
    text: 'Ground-glass nodule: average diameter',
    key: 'size',
    branches: [span('gs-lt10', '< 10 mm', { gt: 0, lt: 10 }, 'c2'), span('gs-ge10', '≥ 10 mm', { gte: 10 }, 'c3')],
  },
  { id: 'risk', text: 'Nodule risk score', key: 'risk', branches: riskLadder('r', 'c3') },
  { id: 'cystic-risk', text: 'Cystic nodule: risk score', key: 'risk', branches: riskLadder('cr', 'no-row') },
  {
    id: 'change',
    text: 'Follow-up: most suspicious finding',
    key: 'change',
    branches: [
      pick('change-none', 'No nodules', 'none', 'c1'),
      pick('change-calcified', 'Complete, central or lamellated calcification', 'calcified', 'c1'),
      pick('change-perifissural', 'Perifissural nodule under 10 mm', 'perifissural', 'c1'),
      pick('change-stable', 'Existing nodule, stable', 'stable', 'c2'),
      pick('change-growing', 'Existing nodule, growing', 'growing', 'vdt'),
      pick('change-new', 'New nodule, or new solid part in ground glass', 'new', 'new-type'),
      pick('change-cat5', 'Category 5 finding', 'cat5', 'c5'),
    ],
  },
  {
    id: 'new-type',
    text: 'New finding',
    key: 'type',
    branches: [
      pick('type-solid', 'Solid nodule', 'solid', 'vol-solid'),
      pick('type-cystic', 'Cystic nodule', 'cystic', 'vol-cystic'),
      pick('type-part-solid', 'Part-solid nodule', 'part-solid', 'vol-part-solid'),
      pick('type-ground-glass', 'Ground-glass nodule', 'ground-glass', 'vol-ggn'),
      pick('type-ggn-solid', 'Solid part in pure ground glass', 'ggn-solid', 'vol-ggn-solid'),
    ],
  },
  {
    id: 'vol-solid',
    text: 'New solid nodule: volume',
    key: 'vol',
    branches: [
      span('vs-lt34', '< 34 mm³ (< 4 mm)', { gt: 0, lt: 34 }, 'c2'),
      span('vs-34-268', '34 to < 268 mm³ (4 to < 8 mm)', { gte: 34, lt: 268 }, 'c3'),
      span('vs-ge268', '≥ 268 mm³', { gte: 268 }, 'c4'),
    ],
  },
  {
    id: 'vol-cystic',
    text: 'New cystic nodule: largest solid part',
    key: 'part',
    branches: [
      span('vc-lt34', '< 34 mm³ (< 4 mm)', { gt: 0, lt: 34 }, 'c2'),
      span('vc-34-268', '34 to < 268 mm³ (4 to < 8 mm)', { gte: 34, lt: 268 }, 'c3'),
      span('vc-ge268', '≥ 268 mm³', { gte: 268 }, 'no-row'),
    ],
  },
  {
    id: 'vol-part-solid',
    text: 'New part-solid nodule: solid part',
    key: 'part',
    branches: [
      span('vps-lt34', '< 34 mm³ (< 4 mm)', { gt: 0, lt: 34 }, 'c2'),
      span('vps-34-113', '34 to < 113 mm³ (4 to < 6 mm)', { gte: 34, lt: 113 }, 'c3'),
      span('vps-113-268', '113 to 268 mm³', { gte: 113, lte: 268 }, 'no-row'),
      span('vps-gt268', '> 268 mm³', { gt: 268 }, 'c4'),
    ],
  },
  {
    id: 'vol-ggn',
    text: 'New ground-glass nodule: volume',
    key: 'vol',
    branches: [
      span('vg-lt524', '< 524 mm³ (< 10 mm)', { gt: 0, lt: 524 }, 'c2'),
      span('vg-524', '524 mm³', { gte: 524, lte: 524 }, 'no-row'),
      span('vg-gt524', '> 524 mm³ (> 10 mm)', { gt: 524 }, 'c3'),
    ],
  },
  {
    id: 'vol-ggn-solid',
    text: 'Solid part in pure ground glass: volume',
    key: 'part',
    branches: [span('vgs-le34', '≤ 34 mm³ (≤ 4 mm)', { gt: 0, lte: 34 }, 'c2'), span('vgs-gt34', '> 34 mm³', { gt: 34 }, 'no-row')],
  },
  {
    id: 'vdt',
    text: 'Existing nodule: doubling time',
    key: 'vdt',
    branches: [
      span('vdt-lt400', '< 400 days', { gt: 0, lt: 400 }, 'c4'),
      span('vdt-400-600', '400 to 600 days', { gte: 400, lte: 600 }, 'c3'),
      span('vdt-gt600', '> 600 days', { gt: 600 }, 'c2'),
    ],
  },
];

const CHART: ChartFlow = {
  kind: 'flow',
  id: 'bc-lung',
  label: 'BC Lung Screening Protocol v2.0',
  start: 'exam',
  nodes: NODES,
  ends: (Object.keys(END) as EndId[]).map((id) => ({ id, text: END[id] })),
  note: 'Volumes by semi-automated volumetry. Part solid: the solid part. Cystic: its largest solid part. Doubling time: since the nodule was first seen.',
};

/** Whether a number is in a branch's range; each bound says whether its edge is in. */
export function inRange(n: number, r: FlowRange): boolean {
  return (
    (r.gt === undefined || n > r.gt) &&
    (r.gte === undefined || n >= r.gte) &&
    (r.lt === undefined || n < r.lt) &&
    (r.lte === undefined || n <= r.lte)
  );
}

/** A choice only counts if it is one of the field's options (an address may carry anything). */
function chosen(field: ChoiceField, choices: Choices): string | undefined {
  const value = choices[field.key];
  return field.options.some((o) => o.value === value) ? value : undefined;
}

/** As on the Fleischner page: a fractional size under 3 is far likelier centimetres. */
const looksLikeCentimetres = (raw: number) => raw > 0 && raw < 3 && !Number.isInteger(raw);

/** Why a typed number can't be used, or undefined when it can. */
function problem(key: string, raw: number): string | undefined {
  switch (key) {
    case 'size':
      if (raw <= 0) return 'Size must be greater than 0 mm.';
      if (looksLikeCentimetres(raw)) return `Enter the size in millimetres (e.g. ${Math.round(raw * 10)}, not ${raw}).`;
      return undefined;
    case 'risk':
      return raw < 0 || raw > 100 ? 'Nodule risk score must be 0 to 100%.' : undefined;
    case 'vol':
      return raw <= 0 ? 'Volume must be greater than 0 mm³.' : undefined;
    case 'part':
      return raw <= 0 ? 'Solid part volume must be greater than 0 mm³.' : undefined;
    case 'vdt':
      return raw <= 0 ? 'Doubling time must be greater than 0 days. Not growing: choose “Existing nodule, stable”.' : undefined;
    default:
      return undefined;
  }
}

const FIELD = new Map(FIELDS.map((f) => [f.key, f]));
const NODE = new Map(NODES.map((n) => [n.id, n]));
const isEnd = (id: string): id is EndId => id in END;

// How the subject and report name what was entered.
const PHRASE: Record<string, Record<string, string>> = {
  finding: {
    none: 'no nodules',
    calcified: 'benign calcification',
    perifissural: 'perifissural nodule',
    fat: 'fat or popcorn calcification',
    'ground-glass': 'ground-glass nodule',
    inflammatory: 'suspected inflammation or infection',
    multilocular: 'multilocular atypical cyst',
    solid: 'solid or part-solid nodule',
    cystic: 'cystic nodule',
    cat5: 'category 5 finding',
  },
  change: {
    none: 'no nodules',
    calcified: 'benign calcification',
    perifissural: 'perifissural nodule under 10 mm',
    stable: 'stable existing nodule',
    growing: 'growing existing nodule',
    cat5: 'category 5 finding',
  },
  type: {
    solid: 'new solid nodule',
    cystic: 'new cystic nodule',
    'part-solid': 'new part-solid nodule',
    'ground-glass': 'new ground-glass nodule',
    'ggn-solid': 'new solid part in pure ground glass',
  },
};

const NUMBER_PHRASE: Record<string, (n: number) => string> = {
  size: (n) => `${n} mm`,
  risk: (n) => `risk score ${n}%`,
  vol: (n) => `${n} mm³`,
  part: (n) => `solid part ${n} mm³`,
  vdt: (n) => `doubling time ${n} days`,
};

function compute(values: Values, _changed?: string, choices: Choices = {}): Outcome {
  const picked: Record<string, string | undefined> = {};
  for (const f of FIELDS) if (f.kind === 'choice') picked[f.key] = chosen(f, choices);

  // Walk the flow from its start: each node reads its field, and its branch leads on.
  const taken: FlowBranch[] = [];
  const parts: string[] = [];
  let at = CHART.start;
  while (!isEnd(at)) {
    const node = NODE.get(at)!;
    const field = FIELD.get(node.key)!;
    let next: FlowBranch | undefined;
    if (field.kind === 'choice') {
      const value = picked[field.key];
      if (value === undefined) return { status: 'incomplete', message: `Still needed: ${field.label.toLowerCase()}.` };
      next = node.branches.find((b) => b.value === value);
      const phrase = PHRASE[field.key]?.[value];
      if (phrase) parts.push(phrase);
    } else {
      const raw = values[field.key];
      if (raw === undefined) return { status: 'incomplete', message: `Still needed: ${field.label.toLowerCase()}.` };
      const why = problem(field.key, raw);
      if (why) return { status: 'invalid', message: why };
      next = node.branches.find((b) => b.range !== undefined && inRange(raw, b.range));
      parts.push(NUMBER_PHRASE[field.key]!(raw));
    }
    if (!next) return { status: 'invalid', message: `${field.label} is out of range.` };
    taken.push(next);
    at = next.next;
  }

  const end: EndId = at;
  const baseline = picked.exam === 'baseline';
  const subject = `${baseline ? 'Baseline' : 'Follow-up'}: ${parts.join(', ')}`;

  const notes: string[] = [];
  if (taken.some((b) => b.next === 'ggn-size')) notes.push(NOTE.groundGlassCad);
  for (const b of taken) notes.push(...(BRANCH_NOTES[b.id] ?? []));
  if (end === 'c4') notes.push(NOTE.review);

  const category = end === 'no-row' ? undefined : Number(end.slice(1));
  const described = `${baseline ? 'baseline' : 'follow-up'}, ${parts.join(', ')}`;
  return {
    status: 'ok',
    subject,
    headline: END[end],
    textHeadline: true,
    notes,
    details: [],
    // No report line where the table gives no category.
    ...(category === undefined ? {} : { report: `BC Lung Screening Protocol v2.0, category ${category} (${described}): ${IMPRESSION[category]}` }),
    at: { flow: CHART.id, end },
  };
}

export const lungRads: Calculator = {
  id: 'lung-rads',
  title: 'BC Lung Screening Protocol v2.0',
  implements: 'BC Lung Screening Protocol v2.0 (January 2026)',
  citation: {
    full: 'BC Cancer. Lung Screening Program Standards and Protocols, April 2026: §5.1, BC Lung Screening Protocol Version 2.0 assessment categories (released January 2026).',
    short: 'BC Lung Screening 2026',
  },
  groups: [{ fields: FIELDS }],
  chart: CHART,
  compute,
};
