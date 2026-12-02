// Topic pages (stage 3): one MDX file per page in src/content/topics, named by the page's
// slug (its first registry id). Design: docs/superpowers/specs/2026-11-30-topic-pages-design.md.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { AREA_IDS } from '../shared/areas.ts';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD');

const topics = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/topics' }),
  schema: z.strictObject({
    title: z.string().min(1),
    area: z.enum(AREA_IDS),
    /** The lead guideline, shown in the head with its version in mono. */
    lead: z.string().min(1),
    version: z.string().min(1),
    /** Source ids (docs/audit/sources.json) in Sources-list order; a marker's number is its place here. */
    sources: z.array(z.string().min(1)).min(1),
    /** The owner's sign-off date; 'pending' until then (check:dist refuses to publish it). */
    checked: z.union([z.literal('pending'), day]),
    /** Set when a later batch adds or changes a section. */
    updated: day.optional(),
    description: z.string().min(1).max(160),
  }),
});

export const collections = { topics };
