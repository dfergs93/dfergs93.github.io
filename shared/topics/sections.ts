// The topic-page template: every page's sections, in this order. A page shows only the
// ones it has. The audit's layout record (scripts/audit/layout.ts) and the site's pages
// both read this list, so the record and the pages can't drift apart.

export const SECTIONS = [
  { id: 'applies-to', title: 'Applies to' },
  { id: 'calculator', title: 'Calculator' },
  { id: 'categories', title: 'Categories' },
  { id: 'management', title: 'Management' },
  { id: 'measurement', title: 'Measurement' },
  { id: 'reporting', title: 'Reporting' },
  { id: 'technique', title: 'Technique' },
  { id: 'differs', title: 'Other guidelines differ' },
  { id: 'background', title: 'Background' },
  { id: 'sources', title: 'Sources' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

const TITLES = new Map<string, string>(SECTIONS.map((s) => [s.id, s.title]));

/** The fixed heading of a section. */
export function sectionTitle(id: SectionId): string {
  return TITLES.get(id)!;
}
