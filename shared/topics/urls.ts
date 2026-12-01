// Addresses of the rebuilt topic pages, and links to them by registry id. A page that
// isn't rebuilt yet is linked at its current (old) address, without a section, and the
// link moves by itself when the registry's url does.

import { SITE } from '../site.ts';

const CARDIAC_AREAS = new Set(['cardiac', 'congenital']);

/** The site section a topic page lives under: cardiac and congenital in /cardiac/, the rest in /guidelines/. */
export function sectionForArea(area: string): 'cardiac' | 'guidelines' {
  return CARDIAC_AREAS.has(area) ? 'cardiac' : 'guidelines';
}

/** True for a rebuilt topic page on this site: /guidelines/<slug>/ or /cardiac/<slug>/. */
export function isTopicPageUrl(url: string): boolean {
  if (!url.startsWith(`${SITE.origin}/`)) return false;
  return /^\/(guidelines|cardiac)\/[a-z0-9]+(-[a-z0-9]+)*\/$/.test(url.slice(SITE.origin.length));
}

/** A link to a registry resource, with its section only when it is a rebuilt topic page. */
export function topicHref(resources: readonly { id: string; url: string }[], id: string, section?: string): string {
  const r = resources.find((x) => x.id === id);
  if (!r) throw new Error(`unknown registry id ${id}`);
  return section !== undefined && isTopicPageUrl(r.url) ? `${r.url}#${section}` : r.url;
}

/** Where a quick view's "Full calculator" goes: the page's Calculator section once rebuilt. */
export function calculatorLink(url: string): string {
  return isTopicPageUrl(url) ? `${url}#calculator` : url;
}
