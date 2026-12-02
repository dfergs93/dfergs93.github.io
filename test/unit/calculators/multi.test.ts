import { describe, expect, test } from 'vitest';
import { choiceList, toggleChoice, type ChoiceField } from '../../../shared/calculators/types.ts';

// A "choose all that apply" field (TI-RADS's echogenic foci): its value is the chosen options'
// values joined by commas, in option order; an `alone` option (None) excludes the others.
const FOCI: ChoiceField = {
  kind: 'choice',
  key: 'foci',
  label: 'Echogenic foci',
  multiple: true,
  options: [
    { value: 'none', label: 'None', alone: true },
    { value: 'macro', label: 'Macro' },
    { value: 'rim', label: 'Rim' },
    { value: 'punctate', label: 'Punctate' },
  ],
};
const ONE: ChoiceField = { kind: 'choice', key: 'type', label: 'Type', options: [{ value: 'solid', label: 'Solid' }, { value: 'a,b', label: 'Odd' }] };

describe('choiceList', () => {
  test('a multiple field: the listed options in the value, in option order, once each', () => {
    expect(choiceList(FOCI, 'punctate,macro')).toEqual(['macro', 'punctate']);
    expect(choiceList(FOCI, 'rim, rim,nonsense')).toEqual(['rim']);
    expect(choiceList(FOCI, 'none,macro')).toEqual(['none', 'macro']);
  });

  test('nothing for no value or nothing listed', () => {
    expect(choiceList(FOCI, undefined)).toEqual([]);
    expect(choiceList(FOCI, '')).toEqual([]);
    expect(choiceList(FOCI, 'x,y')).toEqual([]);
  });

  test('a plain field: its one value if listed (commas are not split)', () => {
    expect(choiceList(ONE, 'solid')).toEqual(['solid']);
    expect(choiceList(ONE, 'a,b')).toEqual(['a,b']);
    expect(choiceList(ONE, 'solid,a')).toEqual([]);
    expect(choiceList(ONE, undefined)).toEqual([]);
  });
});

describe('toggleChoice', () => {
  test('a multiple field: a press adds the option or takes it out, keeping option order', () => {
    expect(toggleChoice(FOCI, undefined, 'punctate')).toBe('punctate');
    expect(toggleChoice(FOCI, 'punctate', 'macro')).toBe('macro,punctate');
    expect(toggleChoice(FOCI, 'macro,punctate', 'macro')).toBe('punctate');
    expect(toggleChoice(FOCI, 'punctate', 'punctate')).toBeUndefined();
  });

  test('an alone option clears the others, and any other clears it', () => {
    expect(toggleChoice(FOCI, 'macro,rim', 'none')).toBe('none');
    expect(toggleChoice(FOCI, 'none', 'rim')).toBe('rim');
    expect(toggleChoice(FOCI, 'none', 'none')).toBeUndefined();
    // An address may carry both: the next press settles it.
    expect(toggleChoice(FOCI, 'none,macro', 'rim')).toBe('macro,rim');
  });

  test('ignores a value that is not an option', () => {
    expect(toggleChoice(FOCI, 'macro', 'nonsense')).toBe('macro');
  });

  test('a plain field: a press chooses the option, a second press clears it', () => {
    expect(toggleChoice(ONE, undefined, 'solid')).toBe('solid');
    expect(toggleChoice(ONE, 'a,b', 'solid')).toBe('solid');
    expect(toggleChoice(ONE, 'solid', 'solid')).toBeUndefined();
  });
});
