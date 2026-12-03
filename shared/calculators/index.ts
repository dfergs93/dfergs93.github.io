import { adrenal } from './adrenal.ts';
import { bernoulli } from './bernoulli.ts';
import { bosniak } from './bosniak.ts';
import { ecv } from './ecv.ts';
import { fleischner } from './fleischner.ts';
import { flow4d } from './flow-4d.ts';
import { liRads } from './li-rads.ts';
import { piRads } from './pi-rads.ts';
import { tiRads } from './ti-rads.ts';
import type { Calculator } from './types.ts';

/** Calculators that have a module, by registry id. The rest join as stage 3 rebuilds them. */
export const CALCULATORS: ReadonlyMap<string, Calculator> = new Map([
  [ecv.id, ecv],
  [bernoulli.id, bernoulli],
  [fleischner.id, fleischner],
  [adrenal.id, adrenal],
  [liRads.id, liRads],
  [bosniak.id, bosniak],
  [piRads.id, piRads],
  [tiRads.id, tiRads],
  [flow4d.id, flow4d],
]);
