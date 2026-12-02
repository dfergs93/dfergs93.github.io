import type { Calculator, ChartFlow, ChoiceField, Choices, FlowNode, Outcome, Values, When } from './types.ts';

// Bosniak classification of cystic renal masses, version 2019 (Silverman et al., Radiology
// 2019;292:475–488, read from PMC6677285: its tables have no print pages, so places are by table
// and section). Bosniak 2019 leads the classes and their management, ahead of CAR 2019, because
// it is newer (owner's ruling, B1-bosniak-01). The stage 2 audit's calculator findings
// (docs/audit/batch-1.md, B1-bosniak-03 to -09) are what this module fixes: enhancement alone
// never sets the class, calcification of any type is class II, no size cut-off, the highest
// class wins, irregular thickening (III) is told from a nodule (IV), the 2019 thicknesses, MRI
// features, and the class II types defined by attenuation or signal alone.
//
// Shape: a flow, asked highest class first. Table 2's footnote says a mass with features of
// more than one class takes the highest, so the questions go IV, III, IIF, then the features
// that differ between CT and MRI. The class IIF, III and IV definitions are the same at CT and
// MRI (Table 2), so the study is asked only where the two columns part.
//
// Every question is a choice, not a typed number. The paper's thicknesses and sizes are whole
// millimetres with gaps between them (thin ≤ 2 mm, minimally thickened 3 mm, thick ≥ 4 mm;
// irregular ≤ 3 mm, nodule ≥ 4 mm) and are "guideposts rather than absolute expressions"
// (General Points). A number box would make the module decide where 2.5 or 3.5 mm falls, which
// the paper doesn't; a choice labelled with the paper's own numbers leaves that call to the
// reader, as the paper does. The wording is clinical text the owner signs off.

/** One answer: its button label, where it leads, what it adds to the subject line, and notes. */
type Answer = { value: string; label: string; next: string; says: string; notes?: readonly string[] };
type Question = { id: string; key: string; text: string; hint?: string; answers: readonly Answer[] };

// Notes kept in one place, since several answers share them.
const NOTE = {
  // Bosniak II section: "highly likely to be benign cysts but cannot be fully classified".
  notFullyCharacterized: 'Not fully characterized, but very likely a benign cyst.',
  // Table 2 footnote †, and the Bosniak II section.
  over3cm: 'Over 3 cm: MRI may be done first, to make sure nothing enhances.',
  thickCalcification: 'Abundant thick or nodular calcification: MRI may be done first, to find enhancing parts it can hide.',
} as const;

// The flowchart's questions, in the order the page draws them. Each answer's `next` is another
// question's id or an end's id (ENDS below).
const QUESTIONS: readonly Question[] = [
  {
    id: 'nodule',
    key: 'nodule',
    text: 'Enhancing protrusion from the wall or a septum',
    hint: 'Measured perpendicular to the wall or septum. Protrusions on both sides are added, not counting the wall itself.',
    answers: [
      { value: 'acute', label: 'Acute margins, any size', next: 'iv', says: 'enhancing nodule with acute margins' },
      { value: 'obtuse4', label: 'Obtuse margins, ≥ 4 mm', next: 'iv', says: 'enhancing nodule, obtuse margins, ≥ 4 mm' },
      { value: 'obtuse3', label: 'Obtuse margins, ≤ 3 mm', next: 'iii', says: 'irregular enhancing wall or septum (protrusion ≤ 3 mm, obtuse margins)' },
      { value: 'none', label: 'None', next: 'wall', says: '' },
    ],
  },
  {
    id: 'wall',
    key: 'wall',
    text: 'Thickest enhancing wall or septum',
    hint: 'Enhancing: clearly visible, or ≥ 20 HU at CT, ≥ 15% at MRI.',
    answers: [
      { value: 'thick', label: '≥ 4 mm', next: 'iii', says: 'enhancing wall or septum ≥ 4 mm' },
      { value: 'minimal', label: '3 mm', next: 'iif', says: 'smooth enhancing wall or septum, 3 mm' },
      { value: 'thin', label: '≤ 2 mm, or none enhance', next: 'septa', says: '' },
    ],
  },
  {
    id: 'septa',
    key: 'septa',
    text: 'Thin (≤ 2 mm) enhancing septa',
    hint: 'A septum joins two surfaces.',
    answers: [
      { value: 'many', label: 'Many (≥ 4)', next: 'iif', says: 'many (≥ 4) thin enhancing septa' },
      { value: 'few', label: 'Few (1–3) or none', next: 'study', says: '' },
    ],
  },
  {
    id: 'study',
    key: 'study',
    text: 'Study',
    answers: [
      { value: 'ct', label: 'CT', next: 'ct', says: 'CT' },
      { value: 'mri', label: 'MRI', next: 't1', says: 'MRI' },
    ],
  },
  {
    id: 'ct',
    key: 'ct',
    text: 'Other features (CT)',
    hint: 'Pick the first that fits.',
    answers: [
      {
        value: 'hetero',
        label: 'Heterogeneous, e.g. non-enhancing: ≥ 4 septa, or septa or wall ≥ 3 mm',
        next: 'mri-first',
        says: 'heterogeneous, not enhancing',
      },
      {
        value: 'few',
        label: 'Few (1–3) thin septa, or calcification of any type',
        next: 'ii',
        says: 'few thin septa or calcification',
        notes: [NOTE.thickCalcification],
      },
      { value: 'homog', label: 'Homogeneous', next: 'fluid', says: 'homogeneous' },
    ],
  },
  {
    id: 'fluid',
    key: 'fluid',
    text: 'Homogeneous at CT',
    hint: 'Thin (≤ 2 mm) smooth wall; no septa or calcification.',
    answers: [
      { value: 'water-ce', label: '−9 to 20 HU, with contrast', next: 'i', says: '−9 to 20 HU with contrast' },
      { value: 'water-nc', label: '−9 to 20 HU, no contrast', next: 'ii', says: '−9 to 20 HU without contrast', notes: [NOTE.notFullyCharacterized] },
      { value: 'hu70', label: '≥ 70 HU, no contrast', next: 'ii', says: '≥ 70 HU without contrast', notes: [NOTE.notFullyCharacterized, NOTE.over3cm] },
      { value: 'over20', label: '> 20 HU, not enhancing (renal mass CT)', next: 'ii', says: '> 20 HU, not enhancing, renal mass CT', notes: [NOTE.over3cm] },
      { value: 'pv21-30', label: '21–30 HU, portal venous phase', next: 'ii', says: '21–30 HU, portal venous phase', notes: [NOTE.notFullyCharacterized] },
      { value: 'tstc', label: 'Too small to characterize, low attenuation', next: 'ii', says: 'too small to characterize, low attenuation', notes: [NOTE.notFullyCharacterized] },
      { value: 'other', label: 'None of these (e.g. 21–69 HU, no contrast)', next: 'no-class', says: 'attenuation outside the defined types' },
    ],
  },
  {
    id: 't1',
    key: 't1',
    text: 'Unenhanced T1',
    answers: [
      { value: 'hetero', label: 'Heterogeneously hyperintense (fat-saturated)', next: 'iif', says: 'heterogeneously hyperintense on unenhanced fat-saturated T1' },
      {
        value: 'bright',
        label: 'Homogeneous, markedly hyperintense (about 2.5 × renal parenchyma)',
        next: 'ii',
        says: 'homogeneous, markedly hyperintense on unenhanced T1',
        notes: [NOTE.notFullyCharacterized],
      },
      { value: 'neither', label: 'Neither', next: 'mr', says: '' },
    ],
  },
  {
    id: 'mr',
    key: 'mr',
    text: 'Other features (MRI)',
    hint: 'Pick the first that fits.',
    answers: [
      {
        value: 'few',
        label: 'Few (1–3) thin enhancing septa, any non-enhancing septa, or calcification',
        next: 'ii',
        says: 'few thin enhancing septa, non-enhancing septa or calcification',
      },
      { value: 'other', label: 'Other heterogeneity, or a non-enhancing wall ≥ 3 mm', next: 'may-iif', says: 'heterogeneous, or a non-enhancing wall ≥ 3 mm' },
      { value: 'homog', label: 'Homogeneous', next: 'signal', says: 'homogeneous' },
    ],
  },
  {
    id: 'signal',
    key: 'signal',
    text: 'Homogeneous at MRI',
    hint: 'Thin (≤ 2 mm) smooth wall; no septa or calcification.',
    answers: [
      { value: 'csf-ce', label: 'Like CSF on T2, with contrast', next: 'i', says: 'like CSF on T2, with contrast' },
      { value: 'csf-nc', label: 'Like CSF on T2, no contrast', next: 'ii', says: 'like CSF on T2, without contrast', notes: [NOTE.notFullyCharacterized] },
      { value: 'other-ce', label: 'Other, with contrast, not enhancing', next: 'may-iif', says: 'not like CSF on T2, not enhancing' },
      { value: 'other-nc', label: 'Other, no contrast', next: 'no-class', says: 'not like CSF on T2, without contrast' },
    ],
  },
];

/** Where a path ends: the advice (the headline there) and the notes that qualify it. */
type End = { id: string; text: string; notes: readonly string[] };

// The classes with Table 4's management, in the site's words, and the three answers the paper
// gives outside a class: MRI first (footnote †, and the text after Fig 6), an unusual
// combination (footnote *), and a mass the study can't class (Recent Developments).
const ENDS: readonly End[] = [
  {
    id: 'iv',
    text: 'Bosniak IV: the large majority are malignant; consider urology consultation',
    notes: ['About 90% are malignant; a few are benign.'],
  },
  {
    id: 'iii',
    text: 'Bosniak III: intermediate chance of cancer; consider urology consultation',
    notes: [
      'About half are malignant.',
      'Substantial comorbidities or limited life expectancy may warrant observation.',
      'Without them, whether to observe or treat is unclear.',
    ],
  },
  {
    id: 'iif',
    text: 'Bosniak IIF: generally imaging at 6 and 12 months, then yearly to 5 years',
    notes: [
      'The large majority are benign; when malignant, nearly all are indolent.',
      'Follow for change in morphology or growing solid parts, not size alone.',
      'About 10% progress; about 85% of those are malignant.',
    ],
  },
  { id: 'ii', text: 'Bosniak II: no follow-up', notes: [] },
  { id: 'i', text: 'Bosniak I: simple cyst, no follow-up', notes: [] },
  {
    id: 'mri-first',
    text: 'Heterogeneous at CT: may be best seen at MRI before a class',
    notes: ['Heterogeneous non-enhancing masses at CT are incompletely characterized. Such masses might best be seen at MRI before a Bosniak class is assigned.'],
  },
  {
    id: 'no-class',
    text: 'No class on this study: renal mass CT or MRI',
    notes: ['Bosniak 2019 is meant for masses fully characterized by renal mass CT or MRI. The workup of other incidental masses is on Incidental renal mass.'],
  },
  {
    id: 'may-iif',
    text: 'Fits no class: may warrant IIF',
    notes: ['Rare: an unusual combination of features that fits no Bosniak class.'],
  },
];

const FLOW_ID = 'bosniak-2019';
const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
const endById = new Map(ENDS.map((e) => [e.id, e]));

/**
 * Each question applies only on the path that reaches it, so the quick view greys out (and
 * clears) the ones that don't, and the page drops a choice left behind on another branch.
 */
function whenOf(): Map<string, When> {
  const when = new Map<string, When>([[QUESTIONS[0]!.id, {}]]);
  for (const q of QUESTIONS) {
    const mine = when.get(q.id)!;
    for (const a of q.answers) {
      if (!byId.has(a.next)) continue;
      const prior = when.get(a.next)?.[q.key] ?? [];
      when.set(a.next, { ...mine, [q.key]: [...prior, a.value] });
    }
  }
  return when;
}
const WHEN = whenOf();

const FIELDS: readonly ChoiceField[] = QUESTIONS.map((q) => ({
  kind: 'choice',
  key: q.key,
  label: q.text,
  options: q.answers.map((a) => ({ value: a.value, label: a.label })),
  ...(q.hint === undefined ? {} : { hint: q.hint }),
  ...(Object.keys(WHEN.get(q.id)!).length ? { when: WHEN.get(q.id)! } : {}),
}));

const NODES: readonly FlowNode[] = QUESTIONS.map((q) => ({
  id: q.id,
  text: q.text,
  key: q.key,
  branches: q.answers.map((a) => ({ id: `${q.id}-${a.value}`, label: a.label, value: a.value, next: a.next })),
}));

const CHART: ChartFlow = {
  kind: 'flow',
  id: FLOW_ID,
  label: 'Bosniak 2019, CT and MRI',
  start: 'nodule',
  nodes: NODES,
  ends: ENDS.map((e) => ({ id: e.id, text: e.text })),
  note: 'Cystic masses only: under about 25% enhancing tissue. Asked from the highest class down: the first feature that fits sets the class.',
};

/** The path the choices take through the flow: the answers given, and the end or the next question. */
function walk(choices: Choices): { answers: Answer[]; end?: End; next?: Question } {
  const answers: Answer[] = [];
  let id = CHART.start;
  for (;;) {
    const end = endById.get(id);
    if (end) return { answers, end };
    const q = byId.get(id)!;
    const answer = q.answers.find((a) => a.value === choices[q.key]);
    if (!answer) return { answers, next: q };
    answers.push(answer);
    id = answer.next;
  }
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function compute(_values: Values, _changed?: string, choices: Choices = {}): Outcome {
  const { answers, end, next } = walk(choices);
  if (!end) return { status: 'incomplete', message: `Still needed: ${lowerFirst(next!.text)}.` };
  const entered = answers.map((a) => a.says).filter(Boolean).join(', ');
  return {
    status: 'ok',
    subject: upperFirst(entered),
    headline: end.text,
    textHeadline: true,
    notes: [...answers.flatMap((a) => a.notes ?? []), ...end.notes],
    details: [],
    report: `${end.text} (Bosniak 2019; ${entered}).`,
    at: { flow: FLOW_ID, end: end.id },
  };
}

export const bosniak: Calculator = {
  id: 'bosniak',
  title: 'Bosniak 2019',
  implements: 'Bosniak classification v2019',
  citation: {
    full: 'Silverman SG, Pedrosa I, Ellis JH, et al. Bosniak Classification of Cystic Renal Masses, Version 2019: An Update Proposal and Needs Assessment. Radiology 2019;292:475–488.',
    short: 'Silverman et al., Radiology 2019',
  },
  groups: [{ fields: FIELDS }],
  chart: CHART,
  compute,
};
