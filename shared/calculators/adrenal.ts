import {
  applies,
  type Calculator,
  type ChartFlow,
  type ChoiceField,
  type Choices,
  type Field,
  type FlowBranch,
  type FlowEnd,
  type FlowNode,
  type FlowRange,
  type NumberField,
  type Outcome,
  type Values,
} from './types.ts';

// The ACR Incidental Findings Committee white paper on incidental adrenal masses (Mayo-Smith
// et al., J Am Coll Radiol 2017;14:1038–1044; page numbers below are the in-press PDF's, p1–7).
// The flowchart is the paper's Figure 1 (p3), with the <1 cm rule of its first principle (p4)
// and the washout formulas and thresholds of its Adrenal CT Protocol (p5). The stage 2 audit
// traced the old page's errors (docs/audit/batch-1.md, B1-adrenal-02 to -16); the owner's
// rulings: avid enhancement is tested at > 120 HU (B1-adrenal-05), the delayed phase is
// 15 minutes (B1-adrenal-07). The wording is clinical text the owner signs off.
//
// The paper has one flowchart (p4). Adrenal CT is a step in it; a reader with adrenal CT
// numbers enters the flowchart at that step, so the first question picks where to start:
// the mass as found on any CT or MR, an adrenal CT, or a CT with enhanced and delayed phases
// but no unenhanced one (relative washout, p5).

const STUDIES = ['mass', 'adrenal-ct', 'no-unenhanced'] as const;

const study: ChoiceField = {
  kind: 'choice',
  key: 'study',
  label: 'Study',
  options: [
    { value: 'mass', label: 'Any CT or MR' },
    { value: 'adrenal-ct', label: 'Adrenal CT' },
    { value: 'no-unenhanced', label: 'Enhanced + delayed only' },
  ],
  hint: 'Any CT or MR: the mass as found. Adrenal CT: unenhanced, enhanced and 15-minute delayed values. Without an unenhanced value, relative washout is used.',
};

// Figure 1's diagnostic benign features (p3), which apply at any size (p4). "No enhancement"
// needs a study without and with contrast (footnote 2).
const features: ChoiceField = {
  kind: 'choice',
  key: 'features',
  label: 'Benign features',
  options: [
    { value: 'fat', label: 'Macroscopic fat' },
    { value: 'no-enhancement', label: 'No enhancement' },
    { value: 'calcified', label: 'Benign calcification' },
    { value: 'adenoma', label: '≤ 10 HU unenhanced or CS-MR signal loss' },
    { value: 'none', label: 'None' },
  ],
  hint: 'At any size. No enhancement: under 10 HU change from unenhanced to enhanced. Signal loss: against the spleen, in-phase to opposed-phase.',
  when: { study: ['mass'] },
};

// Principle 1 (p4) sets the 1 cm cut-off in the short axis; the paper names no axis for the
// 2 and 4 cm cut-offs (a question for the owner in the page notes).
const size: NumberField = {
  key: 'size',
  label: 'Size',
  unit: 'cm',
  min: 0,
  max: 30,
  step: 0.1,
  placeholder: '2.5',
  hint: 'Under 1 cm in short axis: in general, need not be pursued.',
  when: { study: STUDIES },
};

// Principle 4 (p4): prior imaging of another kind counts.
const prior: ChoiceField = {
  kind: 'choice',
  key: 'prior',
  label: 'Prior imaging',
  options: [
    { value: 'none', label: 'None' },
    { value: 'stable', label: 'Stable ≥ 1 year' },
    { value: 'growing', label: 'New or enlarging' },
  ],
  hint: 'Any earlier study that shows the adrenals: chest CT, PET/CT, ultrasound, lumbar spine MRI.',
  when: { study: ['mass'] },
};

const cancer: ChoiceField = {
  kind: 'choice',
  key: 'cancer',
  label: 'Cancer history',
  options: [
    { value: 'no', label: 'No' },
    { value: 'yes', label: 'Yes' },
  ],
  hint: 'With multiple metastases elsewhere, further workup is unlikely to change management.',
  when: { study: STUDIES },
};

// The adrenal CT protocol (p5): reduced-dose unenhanced CT at 120 kVp, enhanced at 60–90 s,
// delayed at 15 minutes (the owner's ruling, B1-adrenal-07).
const unenh: NumberField = {
  key: 'unenh',
  label: 'Unenhanced',
  unit: 'HU',
  min: -100,
  max: 100,
  step: 0.1,
  placeholder: '25',
  hint: 'Reduced-dose unenhanced CT, 120 kVp.',
  when: { study: ['adrenal-ct'] },
};

const enh: NumberField = {
  key: 'enh',
  label: 'Enhanced (60–90 s)',
  unit: 'HU',
  min: -100,
  max: 300,
  step: 0.1,
  placeholder: '80',
  when: { study: ['adrenal-ct', 'no-unenhanced'] },
};

const delayed: NumberField = {
  key: 'delayed',
  label: 'Delayed (15 min)',
  unit: 'HU',
  min: -100,
  max: 300,
  step: 0.1,
  placeholder: '40',
  hint: 'The 60% and 40% washout thresholds are for a 15-minute delay.',
  when: { study: ['adrenal-ct', 'no-unenhanced'] },
};

const FIELDS: readonly Field[] = [study, features, size, prior, cancer, unenh, enh, delayed];

const round1 = (x: number) => Math.round(x * 10) / 10;

// The paper gives no rounding rule ("60% or greater", "40% or greater", p5), so the thresholds
// test the unrounded value. EPS only absorbs floating-point noise: a value within it of a whole
// number is that number (33 / 55 × 100 is 60, not 59.99999999999999), and the thresholds
// (10 HU, 60%, 40%) are whole numbers.
const EPS = 1e-9;
const clean = (x: number) => (Math.abs(x - Math.round(x)) < EPS ? Math.round(x) : x);

/** Rounded down to 0.1 for display, so a shown number never crosses a threshold the test didn't (59.97 → 59.9). */
const down1 = (x: number) => Math.floor((x + EPS) * 10) / 10;

/**
 * Values the flowchart reads that are worked out, not entered: the enhancement (enhanced −
 * unenhanced, HU) and the absolute and relative washout (%), unrounded (the paper gives no
 * rounding); only floating-point noise next to a whole number is removed. The nodes `rise`,
 * `apw` and `rpw` read them; the result shows them rounded down to 0.1.
 */
export function adrenalDerived(values: Values): { rise?: number; apw?: number; rpw?: number } {
  const { unenh: u, enh: e, delayed: d } = values;
  const out: { rise?: number; apw?: number; rpw?: number } = {};
  if (u !== undefined && e !== undefined) out.rise = clean(e - u);
  // Absolute: (enhanced − delayed) / (enhanced − unenhanced) × 100 (p5).
  if (u !== undefined && e !== undefined && d !== undefined && e !== u) out.apw = clean(((e - d) * 100) / (e - u));
  // Relative: (enhanced − delayed) / enhanced × 100, only without an unenhanced value (p5).
  if (e !== undefined && d !== undefined && e > 0) out.rpw = clean(((e - d) * 100) / e);
  return out;
}

/** The node keys that are worked out by `adrenalDerived`, with the fields each needs. */
export const DERIVED_KEYS: Readonly<Record<'rise' | 'apw' | 'rpw', readonly string[]>> = {
  rise: ['unenh', 'enh'],
  apw: ['unenh', 'enh', 'delayed'],
  rpw: ['enh', 'delayed'],
};

// The advice at each end of the flowchart, worded from Figure 1's boxes (p3) and the text
// that explains them (pp4–6). The headline is the end's text, so the page and `compute`
// can't disagree (tested end by end).
const TEXT = {
  benign: 'Benign, no follow-up',
  adenoma: 'Benign adenoma, no follow-up',
  small: 'In general, need not be pursued (under 1 cm in short axis)',
  resect: 'Consider resection (without biopsy)',
  biopsyOrPet: 'Consider biopsy or PET/CT',
  growing: 'Consider follow-up adrenal CT or resection',
  probablyBenign: 'Probably benign; consider adrenal CT at 12 months',
  adrenalCtNow: 'Consider adrenal CT now',
  adrenalCt: 'Adrenal CT',
  cystOrHemorrhage: 'Benign (cyst or hemorrhage), no follow-up',
  indeterminate: 'Imaging follow-up, biopsy, PET/CT or resection, depending on the clinical scenario',
} as const;

const ENDS: readonly FlowEnd[] = [
  { id: 'benign', text: TEXT.benign },
  { id: 'adenoma', text: TEXT.adenoma },
  { id: 'small', text: TEXT.small },
  { id: 'resect', text: TEXT.resect },
  { id: 'large-cancer', text: TEXT.biopsyOrPet },
  { id: 'stable', text: TEXT.benign },
  { id: 'growing', text: TEXT.growing },
  { id: 'growing-cancer', text: TEXT.biopsyOrPet },
  { id: 'probably-benign', text: TEXT.probablyBenign },
  { id: 'adrenal-ct', text: TEXT.adrenalCtNow },
  { id: 'adrenal-ct-cancer', text: TEXT.adrenalCt },
  { id: 'ct-adenoma', text: TEXT.adenoma },
  { id: 'ct-no-enhancement', text: TEXT.cystOrHemorrhage },
  { id: 'apw-adenoma', text: TEXT.adenoma },
  { id: 'apw-indeterminate', text: TEXT.indeterminate },
  { id: 'rpw-adenoma', text: TEXT.adenoma },
  { id: 'rpw-indeterminate', text: TEXT.indeterminate },
];

const LT1: FlowRange = { lt: 1 };
const FROM1TO4: FlowRange = { gte: 1, lt: 4 };
const FROM4: FlowRange = { gte: 4 };

/** A size question: under 1 cm ends there; 1 to < 4 cm goes to `mid`; ≥ 4 cm to the cancer question. */
function sizeNode(id: string, mid: string): FlowNode {
  return {
    id,
    text: 'Size',
    key: 'size',
    branches: [
      { id: `${id}-lt1`, label: '< 1 cm', range: LT1, next: 'small' },
      { id: `${id}-1-4`, label: '1 to < 4 cm', range: FROM1TO4, next: mid },
      { id: `${id}-ge4`, label: '≥ 4 cm', range: FROM4, next: 'cancer-large' },
    ],
  };
}

const NODES: readonly FlowNode[] = [
  {
    id: 'study',
    text: 'Study',
    key: 'study',
    branches: [
      { id: 'study-mass', label: 'Any CT or MR', value: 'mass', next: 'features' },
      { id: 'study-adrenal-ct', label: 'Adrenal CT', value: 'adrenal-ct', next: 'unenh' },
      { id: 'study-no-unenhanced', label: 'Enhanced + delayed only', value: 'no-unenhanced', next: 'size-rpw' },
    ],
  },
  {
    id: 'features',
    text: 'Diagnostic benign features',
    key: 'features',
    branches: [
      { id: 'features-fat', label: 'Macroscopic fat (myelolipoma)', value: 'fat', next: 'benign' },
      { id: 'features-no-enhancement', label: 'No enhancement (cyst or hemorrhage)', value: 'no-enhancement', next: 'benign' },
      { id: 'features-calcified', label: 'Benign calcification', value: 'calcified', next: 'benign' },
      { id: 'features-adenoma', label: '≤ 10 HU unenhanced or CS-MR signal loss', value: 'adenoma', next: 'adenoma' },
      { id: 'features-none', label: 'None: indeterminate', value: 'none', next: 'size' },
    ],
  },
  sizeNode('size', 'prior'),
  {
    id: 'cancer-large',
    text: 'Cancer history (≥ 4 cm)',
    key: 'cancer',
    branches: [
      { id: 'cancer-large-no', label: 'No', value: 'no', next: 'resect' },
      { id: 'cancer-large-yes', label: 'Yes', value: 'yes', next: 'large-cancer' },
    ],
  },
  {
    id: 'prior',
    text: 'Prior imaging',
    key: 'prior',
    branches: [
      { id: 'prior-stable', label: 'Stable ≥ 1 year', value: 'stable', next: 'stable' },
      { id: 'prior-growing', label: 'New or enlarging', value: 'growing', next: 'cancer-growing' },
      { id: 'prior-none', label: 'None', value: 'none', next: 'cancer-new' },
    ],
  },
  {
    id: 'cancer-growing',
    text: 'Cancer history (new or enlarging)',
    key: 'cancer',
    branches: [
      { id: 'cancer-growing-no', label: 'No', value: 'no', next: 'growing' },
      { id: 'cancer-growing-yes', label: 'Yes', value: 'yes', next: 'growing-cancer' },
    ],
  },
  {
    id: 'cancer-new',
    text: 'Cancer history (no prior imaging)',
    key: 'cancer',
    branches: [
      { id: 'cancer-new-no', label: 'No', value: 'no', next: 'size-small' },
      { id: 'cancer-new-yes', label: 'Yes, isolated mass', value: 'yes', next: 'adrenal-ct-cancer' },
    ],
  },
  {
    id: 'size-small',
    text: 'Size (no prior imaging, no cancer history)',
    key: 'size',
    branches: [
      { id: 'size-small-1-2', label: '1–2 cm', range: { gte: 1, lte: 2 }, next: 'probably-benign' },
      { id: 'size-small-2-4', label: '> 2 to < 4 cm', range: { gt: 2, lt: 4 }, next: 'adrenal-ct' },
    ],
  },
  {
    id: 'unenh',
    text: 'Unenhanced',
    key: 'unenh',
    branches: [
      { id: 'unenh-le10', label: '≤ 10 HU', range: { lte: 10 }, next: 'ct-adenoma' },
      { id: 'unenh-gt10', label: '> 10 HU', range: { gt: 10 }, next: 'size-ct' },
    ],
  },
  // Washout characterises masses 1 to < 4 cm (principle 3, p4); ≥ 4 cm goes to Figure 1's
  // ≥ 4 cm branch.
  sizeNode('size-ct', 'rise'),
  {
    id: 'rise',
    text: 'Enhancement (enhanced − unenhanced)',
    key: 'rise',
    branches: [
      { id: 'rise-lt10', label: '< 10 HU: no enhancement', range: { lt: 10 }, next: 'ct-no-enhancement' },
      { id: 'rise-ge10', label: '≥ 10 HU', range: { gte: 10 }, next: 'apw' },
    ],
  },
  {
    id: 'apw',
    text: 'Absolute washout',
    key: 'apw',
    branches: [
      { id: 'apw-ge60', label: '≥ 60%', range: { gte: 60 }, next: 'apw-adenoma' },
      { id: 'apw-lt60', label: '< 60%', range: { lt: 60 }, next: 'apw-indeterminate' },
    ],
  },
  sizeNode('size-rpw', 'rpw'),
  {
    id: 'rpw',
    text: 'Relative washout',
    key: 'rpw',
    branches: [
      { id: 'rpw-ge40', label: '≥ 40%', range: { gte: 40 }, next: 'rpw-adenoma' },
      { id: 'rpw-lt40', label: '< 40%', range: { lt: 40 }, next: 'rpw-indeterminate' },
    ],
  },
];

const CHART: ChartFlow = {
  kind: 'flow',
  id: 'acr-2017',
  label: 'ACR 2017 incidental adrenal mass',
  start: 'study',
  nodes: NODES,
  ends: ENDS,
  note: 'Washout: absolute = (enhanced − delayed) ÷ (enhanced − unenhanced) × 100; relative = (enhanced − delayed) ÷ enhanced × 100, used only without an unenhanced value. Tested unrounded; shown to 0.1%, rounded down.',
};

// Notes that qualify the advice at an end (page only), from the figure's footnotes and text.
const NOTE = {
  // Footnote 1, split: benign ends need only the first half.
  function: 'Consider biochemical tests of function.',
  beforeIntervention: 'Before biopsy or resection, consider biochemical tests of function and exclude pheochromocytoma.',
  // Footnote 4.
  csMri: 'Chemical-shift MRI may be considered instead of adrenal CT.',
  stable: 'Stable on any earlier study that shows the adrenals, with or without a cancer history.',
  growingWorkup: 'Biochemical evaluation first; resection (without biopsy) depending on the rate of growth.',
  growthRate: 'No growth rate is known to separate benign from malignant masses.',
  growingCancer: 'To exclude metastasis.',
  probablyBenign: 'The CT at 12 months documents stability.',
  adrenalCtNow: 'Done when the mass is found, to confirm it is benign.',
  ctNotDiagnostic: 'No specific benign diagnosis on adrenal CT: CT at 6–12 months or resection may be considered, depending on the clinical context.',
  isolated: 'Isolated: no other metastatic disease.',
  necrosis: 'Central necrosis: biopsy or PET/CT may be considered.',
  ctIndeterminateCancer: 'Indeterminate on adrenal CT: PET/CT or biopsy.',
  resect: 'To treat possible adrenal cortical carcinoma.',
  presumedMetastasis: 'The presumed diagnosis is metastasis.',
  noCancer: 'No cancer history: CT at 6–12 months or resection may be considered, depending on the clinical context.',
  withCancer: 'Cancer history: PET/CT or biopsy; the presumed diagnosis is metastasis.',
  rpwOnly: 'Relative washout is used only when there is no unenhanced value.',
  // The owner's ruling (B1-adrenal-05): the paper's "> 110–120 HU", tested at > 120 HU on the
  // enhanced phase. It goes in the quick view too (`note`).
  avid: 'Avid enhancement (over 120 HU): consider pheochromocytoma; serum catecholamines are recommended.',
} as const;

const FEATURE_NOTE: Readonly<Record<string, string>> = {
  fat: 'Macroscopic fat: a myelolipoma.',
  'no-enhancement': 'Under 10 HU change from unenhanced to enhanced: a cyst or hemorrhage. Needs a study without and with contrast.',
  calcified: 'A benign calcified mass, such as an old hematoma or old granulomatous calcification.',
  adenoma: '≤ 10 HU unenhanced, or signal loss against the spleen on chemical-shift MRI: a lipid-rich adenoma, at any size.',
};

function notesAt(end: string, feature: string | undefined): string[] {
  switch (end) {
    case 'benign':
      return [FEATURE_NOTE[feature ?? ''] ?? ''].filter(Boolean);
    case 'adenoma':
      return [FEATURE_NOTE.adenoma!, NOTE.function];
    case 'stable':
      return [NOTE.stable, NOTE.function];
    case 'growing':
      return [NOTE.growingWorkup, NOTE.growthRate, NOTE.csMri, NOTE.beforeIntervention];
    case 'growing-cancer':
      return [NOTE.growingCancer, NOTE.beforeIntervention];
    case 'probably-benign':
      return [NOTE.probablyBenign, NOTE.csMri, NOTE.function];
    case 'adrenal-ct':
      return [NOTE.adrenalCtNow, NOTE.ctNotDiagnostic, NOTE.csMri];
    case 'adrenal-ct-cancer':
      return [NOTE.isolated, NOTE.necrosis, NOTE.ctIndeterminateCancer, NOTE.csMri];
    case 'resect':
      return [NOTE.resect, NOTE.beforeIntervention];
    case 'large-cancer':
      return [NOTE.presumedMetastasis, NOTE.beforeIntervention];
    case 'ct-adenoma':
    case 'apw-adenoma':
      return [NOTE.function];
    case 'apw-indeterminate':
      return [NOTE.noCancer, NOTE.withCancer, NOTE.beforeIntervention];
    case 'rpw-adenoma':
      return [NOTE.rpwOnly, NOTE.function];
    case 'rpw-indeterminate':
      return [NOTE.rpwOnly, NOTE.noCancer, NOTE.withCancer, NOTE.beforeIntervention];
    default:
      return [];
  }
}

/** A choice only counts if it is one of the field's options (an address may carry anything). */
function chosen(field: ChoiceField, choices: Choices): string | undefined {
  const value = choices[field.key];
  return field.options.some((o) => o.value === value) ? value : undefined;
}

/** Whether `v` is inside `r` (each bound says whether its edge is in). */
export function inFlowRange(v: number, r: FlowRange): boolean {
  return (
    (r.gt === undefined || v > r.gt) &&
    (r.gte === undefined || v >= r.gte) &&
    (r.lt === undefined || v < r.lt) &&
    (r.lte === undefined || v <= r.lte)
  );
}

const CHOICE_FIELDS = FIELDS.filter((f): f is ChoiceField => f.kind === 'choice');
const NUMBER_FIELDS = FIELDS.filter((f): f is NumberField => f.kind !== 'choice');
const fieldByKey = new Map(FIELDS.map((f) => [f.key, f]));
const nodeById = new Map(NODES.map((n) => [n.id, n]));
const endById = new Map(ENDS.map((e) => [e.id, e]));

type Step = { node: FlowNode; branch: FlowBranch };
type Walk = { steps: Step[]; stop?: FlowNode; end?: FlowEnd };

/** Walks the flowchart with what has been entered: to an end, or to the first question unanswered. */
function walk(picked: Choices, values: Values): Walk {
  const derived: Record<string, number | undefined> = adrenalDerived(values);
  const steps: Step[] = [];
  let id = CHART.start;
  for (let guard = 0; guard < NODES.length + 1; guard++) {
    const end = endById.get(id);
    if (end) return { steps, end };
    const node = nodeById.get(id)!;
    const field = fieldByKey.get(node.key);
    if (field?.kind === 'choice') {
      const value = picked[node.key];
      const branch = node.branches.find((b) => b.value !== undefined && b.value === value);
      if (!branch) return { steps, stop: node };
      steps.push({ node, branch });
      id = branch.next;
      continue;
    }
    const v = field ? values[node.key] : derived[node.key];
    const branch = v === undefined ? undefined : node.branches.find((b) => b.range !== undefined && inFlowRange(v, b.range));
    if (!branch) return { steps, stop: node };
    steps.push({ node, branch });
    id = branch.next;
  }
  throw new Error('the adrenal flowchart has a loop');
}

/** Numbers as typed: 2.5, 10.1, −3. */
const num = (n: number) => String(n).replace('-', '−');

/** A worked-out percentage, rounded down to 0.1 and always with its decimal: 59.9, 60.0. */
const pct = (x: number) => down1(x).toFixed(1).replace('-', '−');

function describe(steps: readonly Step[], picked: Choices, values: Values): string {
  const d = adrenalDerived(values);
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const { node, branch } of steps) {
    if (seen.has(node.key)) continue;
    seen.add(node.key);
    switch (node.key) {
      case 'study':
        if (picked.study === 'adrenal-ct') parts.push('adrenal CT:');
        if (picked.study === 'no-unenhanced') parts.push('enhanced and delayed CT:');
        break;
      case 'features':
        parts.push(picked.features === 'none' ? 'no benign features' : features.options.find((o) => o.value === picked.features)!.label);
        break;
      case 'size':
        parts.push(`${num(values.size!)} cm`);
        break;
      case 'prior':
        parts.push({ none: 'no prior imaging', stable: 'stable ≥ 1 year', growing: 'new or enlarging' }[picked.prior as 'none']);
        break;
      case 'cancer':
        parts.push(picked.cancer === 'yes' ? 'cancer history' : 'no cancer history');
        break;
      case 'unenh':
        parts.push(`unenhanced ${num(values.unenh!)} HU`);
        break;
      case 'rise':
        parts.push(`enhanced ${num(values.enh!)} HU`);
        if (branch.id === 'rise-lt10') parts.push(`enhancement ${num(down1(d.rise!))} HU`);
        break;
      case 'apw':
        parts.push(`delayed ${num(values.delayed!)} HU`, `absolute washout ${pct(d.apw!)}%`);
        break;
      case 'rpw':
        parts.push(`enhanced ${num(values.enh!)} HU`, `delayed ${num(values.delayed!)} HU`, `relative washout ${pct(d.rpw!)}%`);
        break;
    }
  }
  // "adrenal CT:" leads the list without a comma after it.
  const [first, ...rest] = parts;
  const text = first?.endsWith(':') ? `${first} ${rest.join(', ')}` : parts.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function compute(values: Values, _changed?: string, choices: Choices = {}): Outcome {
  const picked: Choices = Object.fromEntries(CHOICE_FIELDS.map((f) => [f.key, chosen(f, choices)]));
  if (picked.study === undefined) return { status: 'incomplete', message: 'Still needed: study.' };

  // Numbers that apply to this study must be sensible, whether or not the walk needs them.
  const typed = (f: NumberField) => (applies(f, picked) ? values[f.key] : undefined);
  const rawSize = typed(size);
  if (rawSize !== undefined && rawSize <= 0) return { status: 'invalid', message: 'Size must be greater than 0 cm.' };
  if (rawSize !== undefined && rawSize > 30) {
    return { status: 'invalid', message: `Enter the size in centimetres (e.g. ${num(round1(rawSize / 10))}, not ${num(rawSize)}).` };
  }
  for (const [f, name] of [
    [unenh, 'unenhanced'],
    [enh, 'enhanced'],
    [delayed, 'delayed'],
  ] as const) {
    const v = typed(f);
    if (v !== undefined && (v < -1000 || v > 1000)) return { status: 'invalid', message: `The ${name} value must be between −1000 and 1000 HU.` };
  }
  const rawEnh = typed(enh);
  const rawUnenh = typed(unenh);
  // The source's "no enhancement" is a change under 10 HU; a fall of 10 HU or more after
  // contrast is a typing slip (e.g. the two values swapped), not a cyst (final review).
  if (picked.study === 'adrenal-ct' && rawEnh !== undefined && rawUnenh !== undefined && rawEnh - rawUnenh <= -10) {
    return { status: 'invalid', message: 'The enhanced value is 10 HU or more below the unenhanced value: check the numbers.' };
  }
  if (picked.study === 'no-unenhanced' && rawEnh !== undefined && rawEnh <= 0) {
    return { status: 'invalid', message: 'For relative washout the enhanced value must be above 0 HU.' };
  }

  const usable: Values = Object.fromEntries(NUMBER_FIELDS.map((f) => [f.key, typed(f)]));
  const { steps, stop, end } = walk(picked, usable);
  if (stop) {
    const keys = stop.key in DERIVED_KEYS ? DERIVED_KEYS[stop.key as keyof typeof DERIVED_KEYS].filter((k) => usable[k] === undefined) : [stop.key];
    const labels = keys.map((k) => fieldByKey.get(k)!.label.toLowerCase());
    return { status: 'incomplete', message: `Still needed: ${labels.join(', ')}.` };
  }

  const at = end!;
  const avid = rawEnh !== undefined && rawEnh > 120 && at.id !== 'ct-no-enhancement';
  const notes = notesAt(at.id, picked.features);
  const subject = describe(steps, picked, usable);
  const sentence = `${at.text}.`;
  const outcome: Outcome = {
    status: 'ok',
    subject,
    headline: at.text,
    textHeadline: true,
    notes: avid ? [NOTE.avid, ...notes] : notes,
    details: [],
    report: `ACR 2017 incidental adrenal mass (${lower(subject)}): ${sentence}${avid ? ` ${NOTE.avid}` : ''}`,
    at: { flow: CHART.id, end: at.id },
    ...(avid ? { note: NOTE.avid } : {}),
  };
  return outcome;
}

export const adrenal: Calculator = {
  id: 'adrenal',
  title: 'ACR 2017 incidental adrenal mass',
  implements: 'ACR Incidental Findings Committee white paper, 2017',
  citation: {
    full: 'Mayo-Smith WW, Song JH, Boland GL, et al. Management of Incidental Adrenal Masses: A White Paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2017;14(8):1038–1044.',
    short: 'Mayo-Smith et al., J Am Coll Radiol 2017',
  },
  groups: [{ fields: FIELDS }],
  chart: CHART,
  derive: adrenalDerived,
  compute,
};
