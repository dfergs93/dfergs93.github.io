import { expect, it } from 'vitest';
import { sectionTags } from '../../../shared/topics/mdx.ts';

it("collects each section's own refs and the refs of the markers inside it (final review)", () => {
  const source = [
    "<Section id=\"calculator\" also={['management']} refs={['a', 'b']}>",
    '',
    "### Notes <Refs refs={['c']} />",
    '',
    "### On a partial chest CT <Refs refs={['d', 'e']} />",
    '',
    '</Section>',
    '',
    "<Section id=\"categories\" refs={['f']}>",
    '',
    '</Section>',
  ].join('\n');
  expect(sectionTags(source)).toEqual([
    { id: 'calculator', also: ['management'], refs: ['a', 'b'], innerRefs: ['c', 'd', 'e'] },
    { id: 'categories', also: [], refs: ['f'], innerRefs: [] },
  ]);
});
