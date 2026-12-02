// A calculator page reads its inputs from the address (site design: the assistant links to
// a filled-in calculator). Only a field's own key counts; a choice keeps only a listed
// option; number text is kept as typed, so the module refuses it the way it refuses typing.

import type { Calculator, Choices } from './types.ts';

export function fromAddress(calc: Calculator, search: string): { choices: Choices; raw: Record<string, string> } {
  const params = new URLSearchParams(search);
  const choices: Record<string, string> = {};
  const raw: Record<string, string> = {};
  for (const group of calc.groups) {
    for (const field of group.fields) {
      const value = params.get(field.key);
      if (value === null) continue;
      if (field.kind === 'choice') {
        if (field.options.some((o) => o.value === value)) choices[field.key] = value;
      } else raw[field.key] = value;
    }
  }
  return { choices, raw };
}
