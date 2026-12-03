import type { Calculator, Outcome, Values } from './types.ts';

// Extracellular volume from T1 mapping: Messroghli 2017's formula (SCMR/EACVI mapping
// consensus, Table 1, p3), as the old ECV page computes it, with the audit's fixes. The bands
// are local practice. The topic page (/cardiac/ecv/) shows this quick view as its calculator
// and words the bands in its Categories table as the notes below do (plan 1f). The owner
// reviews this text.

export type EcvBand = 'Normal' | 'Borderline' | 'Elevated' | 'Markedly elevated';

/** Applied to the value as shown, rounded to 0.1% (owner, B4-ecv-05). */
export function ecvBand(value: number): EcvBand {
  if (value < 30) return 'Normal';
  if (value <= 32) return 'Borderline';
  if (value <= 40) return 'Elevated';
  return 'Markedly elevated';
}

// Rows <30, 30–32, >32–40, >40, so each edge sits in one row (B4-ecv-05). Above 40%: amyloid
// (diffuse fibrosis rarely raises ECV above 40%, Messroghli p13; ECV >0.40 is highly suggestive
// of amyloid, Dorbala 2021 part 1 Table 3), and scar or necrosis (Messroghli Table 5), not
// "severe fibrosis" (B4-ecv-10). No em dashes: the topic page shows these lines.
const NOTES: Record<EcvBand, string> = {
  Normal: 'ECV <30%: normal extracellular matrix',
  Borderline: 'ECV 30–32%: borderline; correlate with clinical context',
  Elevated: 'ECV >32–40%: elevated; consistent with diffuse fibrosis or edema',
  'Markedly elevated': 'ECV >40%: markedly elevated; suggests amyloid (diffuse fibrosis rarely exceeds 40%); also seen over scar or necrosis',
};

function compute(v: Values): Outcome {
  const { hct, pre_myo, pre_blood, post_myo, post_blood } = v;
  if (hct === undefined || pre_myo === undefined || pre_blood === undefined || post_myo === undefined || post_blood === undefined) {
    return { status: 'incomplete', message: 'Enter all T1 values and hematocrit to calculate ECV.' };
  }
  if (hct <= 0 || hct >= 100) return { status: 'invalid', message: 'Hematocrit must be between 1–99%.' };
  // Beyond the current page: some labs report hematocrit as a fraction (0.42), which
  // would otherwise give a confident, wrong band.
  if (hct < 1) return { status: 'invalid', message: 'Enter hematocrit as a percentage (e.g. 42, not 0.42).' };
  if (pre_myo <= 0 || pre_blood <= 0 || post_myo <= 0 || post_blood <= 0) {
    return { status: 'invalid', message: 'T1 values must be greater than 0 ms.' };
  }
  if (post_myo >= pre_myo || post_blood >= pre_blood) {
    return { status: 'invalid', message: 'Post-contrast T1 must be shorter than pre-contrast T1.' };
  }

  const dR1Myo = 1 / post_myo - 1 / pre_myo;
  const dR1Blood = 1 / post_blood - 1 / pre_blood;
  const lambda = dR1Myo / dR1Blood;
  const value = (1 - hct / 100) * lambda * 100;
  // An ECV over 100% is impossible: a typo, or a T1 typed in seconds (B4-ecv-06).
  if (value > 100) return { status: 'invalid', message: 'Check the T1 values: this gives an ECV over 100%.' };
  // The band follows the number shown, so a "30.0%" is never Normal (B4-ecv-05).
  const rounded = Math.round(value * 10) / 10;
  const label = ecvBand(rounded);
  const shown = `${rounded.toFixed(1)}%`;

  return {
    status: 'ok',
    headline: shown,
    label,
    note: NOTES[label],
    details: [
      `λ (partition coeff.): ${lambda.toFixed(3)}`,
      `ΔR1 myo: ${(dR1Myo * 1000).toFixed(4)} s⁻¹`,
      `ΔR1 blood: ${(dR1Blood * 1000).toFixed(4)} s⁻¹`,
      `1 – Hct: ${(1 - hct / 100).toFixed(3)}`,
    ],
    // B4-ecv-07: every value the ECV comes from, and the band marked as local. The reader adds
    // the sequence, contrast agent and dose, and the reference range (Messroghli Reporting, p7).
    report: [
      'T1 Mapping / ECV:',
      `  Hematocrit: ${hct}%`,
      `  Pre-contrast T1: myocardium ${pre_myo} ms, blood pool ${pre_blood} ms`,
      `  Post-contrast T1: myocardium ${post_myo} ms, blood pool ${post_blood} ms`,
      `  ECV: ${shown} (${label}, local bands)`,
    ].join('\n'),
  };
}

export const ecv: Calculator = {
  id: 'ecv',
  title: 'Extracellular volume (ECV)',
  implements: 'none',
  citation: {
    full: 'Formula: Messroghli DR et al. Clinical recommendations for cardiovascular magnetic resonance mapping of T1, T2, T2* and extracellular volume. J Cardiovasc Magn Reson 2017;19:75. Bands: local practice.',
    short: 'Formula: Messroghli et al., JCMR 2017 · Bands: local practice',
  },
  groups: [
    { fields: [{ key: 'hct', label: 'Hematocrit', unit: '%', min: 1, max: 70, step: 1, placeholder: '40' }] },
    {
      label: 'Pre-contrast T1',
      fields: [
        { key: 'pre_myo', label: 'Myocardium', unit: 'ms', min: 500, max: 2000, step: 1, placeholder: '1000' },
        { key: 'pre_blood', label: 'Blood pool', unit: 'ms', min: 500, max: 3000, step: 1, placeholder: '1700' },
      ],
    },
    {
      label: 'Post-contrast T1',
      fields: [
        { key: 'post_myo', label: 'Myocardium', unit: 'ms', min: 100, max: 1500, step: 1, placeholder: '550' },
        { key: 'post_blood', label: 'Blood pool', unit: 'ms', min: 50, max: 1000, step: 1, placeholder: '350' },
      ],
    },
  ],
  compute,
};
