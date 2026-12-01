// Addresses of the rebuilt topic pages, and links to them by registry id. A page that
// isn't rebuilt yet is linked at its current (old) address, without a section, and the
// link moves by itself when the registry's url does.

import { SITE } from '../site.ts';

const CARDIAC_AREAS = new Set(['cardiac', 'congenital']);

/** The site section a topic page lives under: cardiac and congenital in /cardiac/, the rest in /guidelines/. */
export function sectionForArea(area: string): 'cardiac' | 'guidelines' {
  return CARDIAC_AREAS.has(area) ? 'cardiac' : 'guidelines';
}

const TOPIC_PATH = /^\/(guidelines|cardiac)\/[a-z0-9]+(-[a-z0-9]+)*\/$/;

/** True for a rebuilt topic page on this site, by full address or by path: /guidelines/<slug>/ or /cardiac/<slug>/. */
export function isTopicPageUrl(url: string): boolean {
  if (url.startsWith('/')) return TOPIC_PATH.test(url);
  if (!url.startsWith(`${SITE.origin}/`)) return false;
  return TOPIC_PATH.test(url.slice(SITE.origin.length));
}

/**
 * How a page links to a resource: this site's own topic pages by path (so a preview opens
 * the preview's page, not the live one), everything else by its full address.
 */
export function localHref(url: string): string {
  const [base, hash] = url.split('#') as [string, string | undefined];
  if (!base.startsWith(`${SITE.origin}/`) || !isTopicPageUrl(base)) return url;
  return base.slice(SITE.origin.length) + (hash === undefined ? '' : `#${hash}`);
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
