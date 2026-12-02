# Stage 3, plan 1c: ovaries, uterus, obstetric ultrasound, soft tissue, venous thrombosis

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 1c's five pages, each written from one stage 2 gap (priority "now"): Ovaries and adnexa (O-RADS US v2022 and O-RADS MRI), Uterus, endometrium and cervix (SOGC 2024), Obstetric ultrasound findings (PSBC, November 2025), Superficial soft-tissue lesions on ultrasound (SRU 2022), Venous thrombosis (SRU 2018). All are new pages without calculators; the areas Obstetrics and Vascular join `shared/areas.ts` with them.

**Architecture:** As plan 1b (`docs/superpowers/plans/2026-12-02-topic-pages-1b.md`): drafting workers, integration, two fresh readings (every statement here comes from a gap, so every statement is read), final review, merge under the owner's delegation.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 1b's Global Constraints and the binding lessons in its brief.
- Branch `topic-pages-1c` from `main` (c00c2d6). Trace `docs/audit/stage-3/1c.json`, batch `1c`. Prefixes: `or-` O-RADS, `ut-` uterus, `ob-` obstetric, `st-` soft tissue, `vt-` venous.
- Five new registry ids (`o-rads`, `uterus`, `obstetric-ultrasound`, `soft-tissue-us`, `venous-thrombosis`) and two new areas (`obstetrics`, `vascular`, labels "Obstetrics", "Vascular"); the Worker redeploy stays gated.
- Sources: only openly available copies (publisher or society pages, PMC, ACR's free core documents). A lead the worker can't read openly becomes a question asking the owner for their copy; the page is then held, not written from memory or secondary summaries.
- The writing rules bind hardest here: these pages are new, so they say only what a radiologist reporting the finding needs (categories, thresholds, follow-up), in tables, and nothing general.

## Review Focus

1. **A lead that can't be read openly:** the page holds; nothing is written from memory. Test: conformance (every statement's ref names a source in `sources.json` with a local copy noted).
2. **New areas** show on the front page and the section page in the right place, with their rows. Test: registry/area tests and `front.spec.ts` counts.
3. **Thresholds and intervals** (O-RADS categories, endometrial thickness cut-offs, DVT/SVT rules): copied exactly with edges and hedges. Test: the fresh readings.
4. **No horizontal scroll** on the five pages. Test: `e2e/topic-pages.spec.ts`.

---

### Task 1: Drafts (workers: O-RADS + uterus; obstetric ultrasound; soft tissue + venous thrombosis)
### Task 2: Integration (areas, registry rows, sources, traces, pages, specs)
### Task 3: Fresh readings (fable), fixes, second reading
### Task 4: Final review (fable), fix pass, merge, live check, docs and memory
