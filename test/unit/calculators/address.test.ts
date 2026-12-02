import { describe, expect, it } from 'vitest';
import { fromAddress } from '../../../shared/calculators/address.ts';
import type { Calculator } from '../../../shared/calculators/types.ts';

const CALC: Calculator = {
  id: 'demo',
  title: 'Demo',
  implements: 'none',
  citation: { full: 'x', short: 'x' },
  groups: [
    {
      fields: [
        { kind: 'choice', key: 'type', label: 'Type', options: [{ value: 'solid', label: 'Solid' }, { value: 'ground-glass', label: 'Ground glass' }] },
        { key: 'size', label: 'Size', unit: 'mm', min: 1, max: 100, step: 1, placeholder: '6' },
      ],
    },
  ],
  compute: () => ({ status: 'incomplete', message: 'x' }),
};

describe('fromAddress', () => {
  it('reads known choices and numbers', () => {
    expect(fromAddress(CALC, '?type=solid&size=7')).toEqual({ choices: { type: 'solid' }, raw: { size: '7' } });
  });

  it('drops unknown keys and option values', () => {
    expect(fromAddress(CALC, '?type=foo&x=1')).toEqual({ choices: {}, raw: {} });
  });

  it('keeps number text raw, so the module can refuse it', () => {
    expect(fromAddress(CALC, '?size=0.7').raw).toEqual({ size: '0.7' });
    expect(fromAddress(CALC, '?size=abc').raw).toEqual({ size: 'abc' });
  });
});
