import { describe, expect, it } from 'vitest';
import { calculatorLink, isTopicPageUrl, topicHref } from '../../../shared/topics/urls.ts';

const NEW = 'https://dfergs93.github.io/guidelines/fleischner/';
const OLD = 'https://dfergs93.github.io/guidelines_manager/pulmonary/lung_rads/';
const RESOURCES = [
  { id: 'fleischner', url: NEW },
  { id: 'lung-rads', url: OLD },
  { id: 'ecv', url: 'https://dfergs93.github.io/cardiac/ecv/' },
];

describe('isTopicPageUrl', () => {
  it('is true for a rebuilt page under /guidelines/ or /cardiac/ on this site', () => {
    expect(isTopicPageUrl(NEW)).toBe(true);
    expect(isTopicPageUrl('https://dfergs93.github.io/cardiac/ecv/')).toBe(true);
  });
  it('is false for the old sites, section pages and other hosts', () => {
    expect(isTopicPageUrl(OLD)).toBe(false);
    expect(isTopicPageUrl('https://dfergs93.github.io/cardiac-imaging-resources/calculators/ecv/')).toBe(false);
    expect(isTopicPageUrl('https://dfergs93.github.io/guidelines/')).toBe(false);
    expect(isTopicPageUrl('https://example.org/guidelines/fleischner/')).toBe(false);
  });
});

describe('topicHref', () => {
  it('adds the section only for rebuilt pages', () => {
    expect(topicHref(RESOURCES, 'fleischner', 'calculator')).toBe(`${NEW}#calculator`);
    expect(topicHref(RESOURCES, 'fleischner')).toBe(NEW);
    expect(topicHref(RESOURCES, 'lung-rads', 'calculator')).toBe(OLD);
  });
  it('throws for an unknown id', () => {
    expect(() => topicHref(RESOURCES, 'nope')).toThrow('unknown registry id nope');
  });
});

describe('calculatorLink', () => {
  it("goes to a rebuilt page's Calculator section, and to an old page as it is", () => {
    expect(calculatorLink(NEW)).toBe(`${NEW}#calculator`);
    expect(calculatorLink(OLD)).toBe(OLD);
  });
});
