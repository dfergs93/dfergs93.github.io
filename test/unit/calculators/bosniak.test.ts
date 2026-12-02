import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { bosniak } from '../../../shared/calculators/bosniak.ts';
import { applies, type ChoiceField, type Choices, type Outcome } from '../../../shared/calculators/types.ts';

const run = (choices: Choices, values: Record<string, number | undefined> = {}): Outcome => bosniak.compute(values, undefined, choices);
const ok = (out: Outcome) => {
  if (out.status !== 'ok') throw new Error(`expected advice, got ${out.status}: ${out.message}`);
  return out;
};
const endOf = (choices: Choices) => {
  const at = ok(run(choices)).at;
  if (!at || !('end' in at)) throw new Error('expected a flow end');
  return at.end;
};

const flow = bosniak.chart!;
if (flow.kind !== 'flow') throw new Error('Bosniak is a flow chart');
const fields = bosniak.groups.flatMap((g) => g.fields) as ChoiceField[];
const field = (key: string) => fields.find((f) => f.key === key)!;

// The ends' texts: Table 4's management in the site's words (the owner signs them off).
const IV = 'Bosniak IV: the large majority are malignant; consider urology consultation';
const III = 'Bosniak III: intermediate chance of cancer; consider urology consultation';
const IIF = 'Bosniak IIF: generally imaging at 6 and 12 months, then yearly to 5 years';
const II = 'Bosniak II: no follow-up';
const I = 'Bosniak I: simple cyst, no follow-up';
const MRI_FIRST = 'Heterogeneous at CT: may be best seen at MRI before a class';
const NO_CLASS = 'No class on this study: renal mass CT or MRI';
const MAY_IIF = 'Fits no class: may warrant IIF';

// The path down to the study question for a mass with none of the IIF, III or IV features.
const LOW = { nodule: 'none', wall: 'thin', septa: 'few' } as const;
const CT = { ...LOW, study: 'ct' } as const;
const MRI = { ...LOW, study: 'mri' } as const;
const LOW_WHEN = { nodule: ['none'], wall: ['thin'], septa: ['few'] };

describe('Bosniak 2019', () => {
  test('says what it is; the quick view links to its topic page', () => {
    expect(bosniak).toMatchObject({
      id: 'bosniak',
      implements: 'Bosniak classification v2019',
      citation: { short: 'Silverman et al., Radiology 2019' },
    });
    expect(bosniak.citation.full).toContain('Radiology 2019;292:475–488');
    expect(bosniak.link).toBeUndefined();
    expect(ok(run({ nodule: 'acute' })).textHeadline).toBe(true);
  });

  // Hand-worked from the paper: Table 2 (CT and MRI), Table 3's terms, the footnotes, and the
  // worked examples in its text and figure captions.
  describe('the paper, class by class', () => {
    test('IV: an enhancing nodule, acute margins at any size or obtuse margins from 4 mm (Table 3, Nodule)', () => {
      expect(ok(run({ nodule: 'acute' })).headline).toBe(IV);
      expect(ok(run({ nodule: 'obtuse4' })).headline).toBe(IV);
    });
    test('III: irregular thickening (obtuse protrusion ≤ 3 mm), or an enhancing wall or septum ≥ 4 mm', () => {
      expect(ok(run({ nodule: 'obtuse3' })).headline).toBe(III);
      expect(ok(run({ nodule: 'none', wall: 'thick' })).headline).toBe(III);
    });
    test('"few thick enhancing septa would be Bosniak III (thick septa) rather than II (few septa)" (General Points)', () => {
      expect(endOf({ nodule: 'none', wall: 'thick', septa: 'few', study: 'ct', ct: 'few' })).toBe('iii');
    });
    test('IIF: a smooth 3 mm enhancing wall or septum, or many (≥ 4) thin enhancing septa', () => {
      expect(ok(run({ nodule: 'none', wall: 'minimal' })).headline).toBe(IIF);
      expect(ok(run({ nodule: 'none', wall: 'thin', septa: 'many' })).headline).toBe(IIF);
    });
    test('IIF at MRI: heterogeneously hyperintense on unenhanced fat-saturated T1 (Figs 5 and 6, had nothing enhanced)', () => {
      expect(ok(run({ ...MRI, t1: 'hetero' })).headline).toBe(IIF);
    });
    test('Figs 5 and 6: the same masses with a nodule that enhances are IV, whatever T1 shows', () => {
      expect(ok(run({ ...MRI, nodule: 'acute', t1: 'hetero' })).headline).toBe(IV);
    });
    test('Fig 4: thick calcification at CT is II; at MRI, few thin enhancing septa are II', () => {
      const ct = ok(run({ ...CT, ct: 'few' }));
      expect(ct.headline).toBe(II);
      expect(ct.notes).toContain('Abundant thick or nodular calcification: MRI may be done first, to find enhancing parts it can hide.');
      expect(ok(run({ ...MRI, t1: 'neither', mr: 'few' })).headline).toBe(II);
    });
    test('II at CT: the attenuation-only types, at any size', () => {
      for (const fluid of ['water-nc', 'hu70', 'over20', 'pv21-30', 'tstc']) expect(ok(run({ ...CT, ct: 'homog', fluid })).headline, fluid).toBe(II);
    });
    test('II at MRI: like CSF on T2 without contrast, or homogeneous and markedly T1 hyperintense', () => {
      expect(ok(run({ ...MRI, t1: 'neither', mr: 'homog', signal: 'csf-nc' })).headline).toBe(II);
      expect(ok(run({ ...MRI, t1: 'bright' })).headline).toBe(II);
    });
    test('I: homogeneous simple fluid with contrast, the wall thin (it may enhance)', () => {
      expect(ok(run({ ...CT, ct: 'homog', fluid: 'water-ce' })).headline).toBe(I);
      expect(ok(run({ ...MRI, t1: 'neither', mr: 'homog', signal: 'csf-ce' })).headline).toBe(I);
    });
    test('−9 to 20 HU without contrast is II, not I: incompletely characterized (Table 2, class II type 4; highest class)', () => {
      expect(endOf({ ...CT, ct: 'homog', fluid: 'water-nc' })).toBe('ii');
    });
    test('heterogeneous and non-enhancing at CT: may be best seen at MRI before a class (Table 2 footnote †; text after Fig 6)', () => {
      expect(ok(run({ ...CT, ct: 'hetero' })).headline).toBe(MRI_FIRST);
    });
    test('at MRI, non-enhancing septa of any number are II; a non-enhancing thick wall fits no class (footnote *)', () => {
      expect(endOf({ ...MRI, t1: 'neither', mr: 'few' })).toBe('ii');
      expect(ok(run({ ...MRI, t1: 'neither', mr: 'other' })).headline).toBe(MAY_IIF);
      expect(ok(run({ ...MRI, t1: 'neither', mr: 'homog', signal: 'other-ce' })).headline).toBe(MAY_IIF);
    });
    test('a homogeneous mass outside the defined types is not classed on that study', () => {
      expect(ok(run({ ...CT, ct: 'homog', fluid: 'other' })).headline).toBe(NO_CLASS);
      expect(ok(run({ ...MRI, t1: 'neither', mr: 'homog', signal: 'other-nc' })).headline).toBe(NO_CLASS);
    });
  });

  // The 2019 cut-offs (Table 3): thin ≤ 2 mm, minimally thickened 3 mm, thick ≥ 4 mm; few 1–3,
  // many ≥ 4; irregular ≤ 3 mm obtuse, nodule ≥ 4 mm obtuse or acute at any size. They are
  // choices labelled with the paper's numbers (see the module's header), so each edge is a
  // pair of neighbouring choices.
  describe('every threshold, both sides', () => {
    const labels = (key: string) => field(key).options.map((o) => [o.value, o.label]);
    test('the labels carry the paper\'s numbers', () => {
      expect(labels('nodule')).toEqual([
        ['acute', 'Acute margins, any size'],
        ['obtuse4', 'Obtuse margins, ≥ 4 mm'],
        ['obtuse3', 'Obtuse margins, ≤ 3 mm'],
        ['none', 'None'],
      ]);
      expect(labels('wall')).toEqual([
        ['thick', '≥ 4 mm'],
        ['minimal', '3 mm'],
        ['thin', '≤ 2 mm, or none enhance'],
      ]);
      expect(labels('septa')).toEqual([
        ['many', 'Many (≥ 4)'],
        ['few', 'Few (1–3) or none'],
      ]);
    });
    test('protrusion with obtuse margins: ≤ 3 mm is III, ≥ 4 mm is IV', () => {
      expect(endOf({ nodule: 'obtuse3' })).toBe('iii');
      expect(endOf({ nodule: 'obtuse4' })).toBe('iv');
    });
    test('enhancing wall or septum: ≤ 2 mm goes on, 3 mm is IIF, ≥ 4 mm is III', () => {
      expect(endOf({ ...CT, ct: 'homog', fluid: 'water-ce' })).toBe('i');
      expect(endOf({ nodule: 'none', wall: 'minimal' })).toBe('iif');
      expect(endOf({ nodule: 'none', wall: 'thick' })).toBe('iii');
    });
    test('thin enhancing septa: 1–3 are II, ≥ 4 are IIF', () => {
      expect(endOf({ ...CT, ct: 'few' })).toBe('ii');
      expect(endOf({ nodule: 'none', wall: 'thin', septa: 'many' })).toBe('iif');
    });
    test('CT portal venous phase: 21–30 HU is II; above 30 HU is not classed', () => {
      expect(endOf({ ...CT, ct: 'homog', fluid: 'pv21-30' })).toBe('ii');
      expect(field('fluid').options.find((o) => o.value === 'other')!.label).toBe('None of these (e.g. 21–69 HU, no contrast)');
      expect(endOf({ ...CT, ct: 'homog', fluid: 'other' })).toBe('no-class');
    });
    test('CT without contrast: −9 to 20 HU and ≥ 70 HU are II; 21–69 HU is not classed', () => {
      expect(endOf({ ...CT, ct: 'homog', fluid: 'water-nc' })).toBe('ii');
      expect(endOf({ ...CT, ct: 'homog', fluid: 'hu70' })).toBe('ii');
      expect(endOf({ ...CT, ct: 'homog', fluid: 'other' })).toBe('no-class');
    });
  });

  // The stage 2 audit's cases (docs/audit/batch-1/cases/bosniak.json), the version 2019 ones,
  // entered as this flow asks. The old form's single "enhancement" box can't say which feature
  // enhances, so each case is read as its expected text describes it.
  describe("the audit's version 2019 cases", () => {
    type AuditCase = { id: string; expected: { text: string; category?: string } };
    const CASES: AuditCase[] = JSON.parse(readFileSync('docs/audit/batch-1/cases/bosniak.json', 'utf8')).cases;
    const V2019 = CASES.filter((c) => c.id.startsWith('v2019-'));
    const AS_ENTERED: Record<string, { choices: Choices; end: string }[]> = {
      'v2019-i-simple': [{ choices: { ...CT, ct: 'homog', fluid: 'water-ce' }, end: 'i' }],
      'v2019-i-thin-wall-enhancing': [{ choices: { ...CT, ct: 'homog', fluid: 'water-ce' }, end: 'i' }],
      'v2019-i-thin-wall-equivocal': [{ choices: { ...CT, ct: 'homog', fluid: 'water-ce' }, end: 'i' }],
      'v2019-ii-fine-calc': [{ choices: { ...CT, ct: 'few' }, end: 'ii' }],
      'v2019-ii-thick-calc': [{ choices: { ...CT, ct: 'few' }, end: 'ii' }],
      'v2019-ii-few-septa': [{ choices: { ...CT, ct: 'few' }, end: 'ii' }],
      'v2019-ii-few-septa-enhancing': [{ choices: { ...CT, ct: 'few' }, end: 'ii' }],
      'v2019-ii-few-septa-equivocal': [{ choices: { ...CT, ct: 'few' }, end: 'ii' }],
      'v2019-ii-hyperdense-3-0': [{ choices: { ...CT, ct: 'homog', fluid: 'over20' }, end: 'ii' }],
      'v2019-ii-hyperdense-3-1': [{ choices: { ...CT, ct: 'homog', fluid: 'over20' }, end: 'ii' }],
      'v2019-ii-hyperdense-no-size': [{ choices: { ...CT, ct: 'homog', fluid: 'over20' }, end: 'ii' }],
      'v2019-ii-hyperdense-thick-calc': [{ choices: { ...CT, ct: 'few' }, end: 'ii' }],
      'v2019-iif-many-septa-enhancing': [{ choices: { nodule: 'none', wall: 'thin', septa: 'many' }, end: 'iif' }],
      'v2019-many-septa-nonenhancing': [{ choices: { ...CT, ct: 'hetero' }, end: 'mri-first' }],
      // Truly equivocal (not clearly visible, < 20 HU) counts as non-enhancing; clearly visible is IIF.
      'v2019-many-septa-equivocal': [
        { choices: { ...CT, ct: 'hetero' }, end: 'mri-first' },
        { choices: { nodule: 'none', wall: 'thin', septa: 'many' }, end: 'iif' },
      ],
      'v2019-thick-wall-nonenhancing': [{ choices: { ...CT, ct: 'hetero' }, end: 'mri-first' }],
      'v2019-iii-thick-wall-enhancing': [{ choices: { nodule: 'none', wall: 'thick' }, end: 'iii' }],
      'v2019-iii-thick-septa-enhancing': [{ choices: { nodule: 'none', wall: 'thick' }, end: 'iii' }],
      'v2019-iii-irregular-enhancing': [{ choices: { nodule: 'obtuse3' }, end: 'iii' }],
      'v2019-iv-nodule-enhancing': [
        { choices: { nodule: 'obtuse4' }, end: 'iv' },
        { choices: { nodule: 'acute' }, end: 'iv' },
      ],
      'v2019-hyperdense-with-many-septa': [{ choices: { ...CT, ct: 'hetero' }, end: 'mri-first' }],
    };
    const CLASS_END: Record<string, string> = { I: 'i', II: 'ii', IIF: 'iif', III: 'iii', IV: 'iv' };

    test('all 21 are entered, and each gives the class the paper gives', () => {
      expect(V2019).toHaveLength(21);
      expect(Object.keys(AS_ENTERED).sort()).toEqual(V2019.map((c) => c.id).sort());
      for (const c of V2019) {
        for (const { choices, end } of AS_ENTERED[c.id]!) {
          expect(endOf(choices), c.id).toBe(end);
          if (c.expected.category && AS_ENTERED[c.id]!.length === 1) expect(end, c.id).toBe(CLASS_END[c.expected.category]);
        }
      }
    });

    // Where the audit found the old calculator right (bosniak.results.md, ✓ on a v2019 case), the
    // new one agrees: I, II with fine calcification or few septa, II for a hyperdense mass up to
    // 3 cm or of unstated size, III for a thick wall or thick septa, IV for a nodule.
    test('agrees with the old calculator where the audit ruled it right', () => {
      const OLD_RIGHT: Record<string, string> = {
        'v2019-i-simple': I,
        'v2019-ii-fine-calc': II,
        'v2019-ii-few-septa': II,
        'v2019-ii-hyperdense-3-0': II,
        'v2019-ii-hyperdense-no-size': II,
        'v2019-ii-hyperdense-thick-calc': II,
        'v2019-iii-thick-wall-enhancing': III,
        'v2019-iii-thick-septa-enhancing': III,
        'v2019-iv-nodule-enhancing': IV,
      };
      for (const [id, headline] of Object.entries(OLD_RIGHT)) expect(ok(run(AS_ENTERED[id]![0]!.choices)).headline, id).toBe(headline);
    });
  });

  describe('what it fixes (stage 2 audit)', () => {
    test('enhancement alone never raises the class: a thin enhancing wall is I, few thin enhancing septa II (B1-bosniak-03)', () => {
      expect(endOf({ ...CT, ct: 'homog', fluid: 'water-ce' })).toBe('i');
      expect(endOf({ ...CT, ct: 'few' })).toBe('ii');
      // No "perceived" or "equivocal" option anywhere.
      for (const f of fields) for (const o of f.options) expect(o.label).not.toMatch(/perceived|equivocal/i);
    });
    test('no size question: a hyperattenuating mass is II at any size, with the MRI note over 3 cm (B1-bosniak-05)', () => {
      expect(fields.some((f) => /size/i.test(f.label))).toBe(false);
      expect(ok(run({ ...CT, ct: 'homog', fluid: 'over20' })).notes).toContain('Over 3 cm: MRI may be done first, to make sure nothing enhances.');
    });
    test('the highest class wins: a choice off the path never lowers it (B1-bosniak-06)', () => {
      expect(endOf({ ...CT, nodule: 'acute', ct: 'homog', fluid: 'over20' })).toBe('iv');
      expect(endOf({ nodule: 'none', wall: 'thick', septa: 'many', study: 'ct', ct: 'few' })).toBe('iii');
      // The hyperattenuating route is reached only by a homogeneous mass.
      expect(field('fluid').when).toMatchObject({ ct: ['homog'] });
    });
    test('MRI is in it, with its own class II and IIF types (B1-bosniak-09)', () => {
      expect(field('study').options.map((o) => o.value)).toEqual(['ct', 'mri']);
      expect(field('t1').options.map((o) => o.value)).toEqual(['hetero', 'bright', 'neither']);
    });
  });

  describe('what is still needed, and junk', () => {
    test('nothing chosen: the first question', () => {
      expect(run({})).toEqual({ status: 'incomplete', message: 'Still needed: enhancing protrusion from the wall or a septum.' });
    });
    test('part way: the next question on the path, not one off it', () => {
      expect(run({ nodule: 'none' })).toEqual({ status: 'incomplete', message: 'Still needed: thickest enhancing wall or septum.' });
      expect(run({ nodule: 'none', wall: 'thin' })).toEqual({ status: 'incomplete', message: 'Still needed: thin (≤ 2 mm) enhancing septa.' });
      expect(run(LOW)).toEqual({ status: 'incomplete', message: 'Still needed: study.' });
      expect(run(CT)).toEqual({ status: 'incomplete', message: 'Still needed: other features (CT).' });
      expect(run({ ...CT, ct: 'homog' })).toEqual({ status: 'incomplete', message: 'Still needed: homogeneous at CT.' });
      expect(run(MRI)).toEqual({ status: 'incomplete', message: 'Still needed: unenhanced T1.' });
      expect(run({ ...MRI, t1: 'neither' })).toEqual({ status: 'incomplete', message: 'Still needed: other features (MRI).' });
      expect(run({ ...MRI, t1: 'neither', mr: 'homog' })).toEqual({ status: 'incomplete', message: 'Still needed: homogeneous at MRI.' });
      // A CT answer doesn't stand in for an MRI one.
      expect(run({ ...MRI, ct: 'few', fluid: 'water-ce' })).toEqual({ status: 'incomplete', message: 'Still needed: unenhanced T1.' });
    });
    test('an unknown value, from a pasted address, counts as unanswered', () => {
      expect(run({ nodule: 'abc' })).toEqual({ status: 'incomplete', message: 'Still needed: enhancing protrusion from the wall or a septum.' });
      expect(run({ ...CT, ct: 'NONE' })).toEqual({ status: 'incomplete', message: 'Still needed: other features (CT).' });
      expect(run({ nodule: '' })).toEqual({ status: 'incomplete', message: 'Still needed: enhancing protrusion from the wall or a septum.' });
    });
    test('numbers play no part: blank, zero, negative or absurd values change nothing', () => {
      const choices = { ...CT, ct: 'homog', fluid: 'over20' };
      const plain = run(choices);
      for (const v of [undefined, 0, -3, 1e9, Number.NaN]) expect(run(choices, { size: v, nodule: v })).toEqual(plain);
    });
  });

  test('the subject says what was entered and the report line carries it (no working lines)', () => {
    const i = ok(run({ ...CT, ct: 'homog', fluid: 'water-ce' }));
    expect(i.subject).toBe('CT, homogeneous, −9 to 20 HU with contrast');
    expect(i.details).toEqual([]);
    expect(i.report).toBe('Bosniak I: simple cyst, no follow-up (Bosniak 2019; CT, homogeneous, −9 to 20 HU with contrast).');
    const iv = ok(run({ nodule: 'acute' }));
    expect(iv.subject).toBe('Enhancing nodule with acute margins');
    expect(iv.report).toBe(`${IV} (Bosniak 2019; enhancing nodule with acute margins).`);
    expect(ok(run({ ...MRI, t1: 'hetero' })).subject).toBe('MRI, heterogeneously hyperintense on unenhanced fat-saturated T1');
    expect(ok(run({ nodule: 'none', wall: 'minimal' })).report).toBe(`${IIF} (Bosniak 2019; smooth enhancing wall or septum, 3 mm).`);
  });

  test('notes qualify the advice: risk, observation, follow-up, incomplete characterization', () => {
    const notes = (choices: Choices) => ok(run(choices)).notes ?? [];
    expect(notes({ nodule: 'acute' })).toEqual(['About 90% are malignant; a few are benign.']);
    expect(notes({ nodule: 'obtuse3' })).toEqual([
      'About half are malignant.',
      'Substantial comorbidities or limited life expectancy may warrant observation.',
      'Without them, whether to observe or treat is unclear.',
    ]);
    expect(notes({ nodule: 'none', wall: 'minimal' })).toEqual([
      'The large majority are benign; when malignant, nearly all are indolent.',
      'Follow for change in morphology or growing solid parts, not size alone.',
      'About 10% progress; about 85% of those are malignant.',
    ]);
    expect(notes({ ...CT, ct: 'homog', fluid: 'water-ce' })).toEqual([]);
    expect(notes({ ...CT, ct: 'homog', fluid: 'hu70' })).toEqual([
      'Not fully characterized, but very likely a benign cyst.',
      'Over 3 cm: MRI may be done first, to make sure nothing enhances.',
    ]);
    expect(notes({ ...MRI, t1: 'neither', mr: 'homog', signal: 'csf-nc' })).toEqual(['Not fully characterized, but very likely a benign cyst.']);
  });

  describe('each question applies only on its path (the quick view greys out the rest)', () => {
    test('the conditions are the path to the question', () => {
      expect(field('nodule').when).toBeUndefined();
      expect(field('wall').when).toEqual({ nodule: ['none'] });
      expect(field('septa').when).toEqual({ nodule: ['none'], wall: ['thin'] });
      expect(field('study').when).toEqual({ nodule: ['none'], wall: ['thin'], septa: ['few'] });
      expect(field('ct').when).toEqual({ ...LOW_WHEN, study: ['ct'] });
      expect(field('fluid').when).toEqual({ ...LOW_WHEN, study: ['ct'], ct: ['homog'] });
      expect(field('t1').when).toEqual({ ...LOW_WHEN, study: ['mri'] });
      expect(field('mr').when).toEqual({ ...LOW_WHEN, study: ['mri'], t1: ['neither'] });
      expect(field('signal').when).toEqual({ ...LOW_WHEN, study: ['mri'], t1: ['neither'], mr: ['homog'] });
    });
    test('a question applies exactly when the walk reaches it', () => {
      expect(applies(field('fluid'), { ...CT, ct: 'homog' })).toBe(true);
      expect(applies(field('fluid'), { ...MRI, ct: 'homog' })).toBe(false);
      expect(applies(field('wall'), { nodule: 'acute' })).toBe(false);
    });
  });

  describe('the chart', () => {
    test('is the questions in order, starting at the highest class, each answer leading somewhere', () => {
      expect(flow).toMatchObject({ id: 'bosniak-2019', start: 'nodule' });
      expect(flow.nodes.map((n) => n.id)).toEqual(['nodule', 'wall', 'septa', 'study', 'ct', 'fluid', 't1', 'mr', 'signal']);
      const ids = new Set([...flow.nodes.map((n) => n.id), ...flow.ends.map((e) => e.id)]);
      const branchIds = flow.nodes.flatMap((n) => n.branches.map((b) => b.id));
      expect(new Set(branchIds).size).toBe(branchIds.length);
      for (const n of flow.nodes) {
        const f = field(n.key);
        expect(n.text).toBe(f.label);
        expect(n.branches.map((b) => [b.value, b.label])).toEqual(f.options.map((o) => [o.value, o.label]));
        for (const b of n.branches) {
          expect(ids.has(b.next), `${b.id} → ${b.next}`).toBe(true);
          expect(b.range).toBeUndefined();
        }
      }
      expect(flow.note).toBe('Cystic masses only: under about 25% enhancing tissue. Asked from the highest class down: the first feature that fits sets the class.');
    });

    test('every end is reachable and says what compute says there; every branch is walked', () => {
      const ends = new Map(flow.ends.map((e) => [e.id, e.text]));
      const nodes = new Map(flow.nodes.map((n) => [n.id, n]));
      const reached = new Set<string>();
      const walked = new Set<string>();
      let paths = 0;
      const visit = (id: string, choices: Choices) => {
        if (ends.has(id)) {
          const out = ok(run(choices));
          expect(out.headline, id).toBe(ends.get(id));
          expect(out.at).toEqual({ flow: 'bosniak-2019', end: id });
          expect(out.exit).toBeUndefined();
          reached.add(id);
          paths++;
          return;
        }
        const node = nodes.get(id)!;
        // Before the question is answered, compute asks for it.
        expect(run(choices)).toEqual({ status: 'incomplete', message: expect.stringContaining('Still needed:') });
        for (const b of node.branches) {
          walked.add(b.id);
          visit(b.next, { ...choices, [node.key]: b.value });
        }
      };
      visit(flow.start, {});
      expect([...reached].sort()).toEqual([...ends.keys()].sort());
      expect(walked.size).toBe(flow.nodes.reduce((n, node) => n + node.branches.length, 0));
      // IV 2, III 2, IIF 3, II 9 (CT 1 + 5, MRI 3), I 2, MRI first 1, no class 2, may warrant IIF 2.
      expect(paths).toBe(23);
    });
  });
});
