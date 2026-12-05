# Stage 3, plan 2c: congenital overview, anomalous pulmonary veins, cardiac sarcoidosis, CT after LAAO

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Four of round 2's five cardiac pages at `/cardiac/<id>/`, each written from its gaps: Adult congenital heart disease: overview (which test: echo, CMR, CT), Anomalous pulmonary venous connections, Cardiac sarcoidosis, and CT after LAAO. The live pages the layout links to them gain those links.

**Architecture:** As plan 1i (`docs/superpowers/plans/2026-12-04-topic-pages-1i.md`): drafting workers, integration, fresh readings of every statement, a second reading of every fixed line, final review, merge under the owner's delegation, then the old cardiac site's redirect for the replaced congenital index.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Round 2 sources (checked 2026-12-05)

Every round 2 lead was checked for an open copy before planning. Pages whose lead can't be read openly are held and listed in `docs/audit/owner-items.md`, never written from memory or abstracts:

- **2a (all four pages held):** CAR 2020 hepatobiliary, CAR 2025 gallbladder polyps, CAR 2025 spleen and nodes, CAR 2021 pancreatic and Kyoto 2024. All are open access at the publisher, but SAGE and ScienceDirect refuse automated downloads (403), car.ca's resource pages redirect to its home page, and none is in PMC.
- **2b:** breast screening (BC Cancer Screening Guidelines, May 2026, saved) and thoracic aorta (ACC/AHA 2022 aortic disease, author manuscript PMC9876736 through NCBI's E-utilities, saved) can be written. Lung cancer staging (IASLC 2024, jto.org 403, not in PMC) and incidental MSK (CAR 2023, SAGE 403) are held.
- **2c:** ARVC is held: the HRS 2019 lead's journal copy answers 403, and the repositories OpenAlex lists hold no file. The other four pages' sources are on disk.

## Global Constraints

- Everything in 1i's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-2c` from `main` (56ae235). Trace `docs/audit/stage-3/2c.json`, batch `2c`. Prefixes: `ov-` overview, `ap-` anomalous pulmonary veins, `sa-` sarcoidosis, `lf-` CT after LAAO.
- Leads (the layout's, with the gap's lead for each section): `chd-overview` technique from CAR/CSTR 2024 part 2 (`car-cstr-cardiac-ct-2-2024`), with CAR's 2024 cardiovascular referral guideline (CV06C) and ACC/AHA 2025 beside it; `anomalous-pulmonary-veins` from ACC/AHA 2025 §4.1.4 (recs 1–8, Tables 16–17), ESC 2020 under "differs", SCMR 2024 reporting (Grosse-Wortmann) for report elements; `cardiac-sarcoidosis` from the AHA 2024 scientific statement, with HRS 2014 and JCS 2016 under "differs" where they differ and CAR CV07C for the referral line; `laao-follow-up-ct` from Korsholm 2024 (owner's copy), with SCAI/HRS 2023 and 2025 beside it.
- Batch 4's and batch 5's rulings bind (ACC/AHA leads congenital; ESC differences attributed; Qp:Qs ≥ 1.5 per ACC/AHA; LGE pattern rows as batch 4 ruled).
- Three new registry ids: `anomalous-pulmonary-veins` (area congenital), `cardiac-sarcoidosis` and `laao-follow-up-ct` (area cardiac). The Worker deploy stays gated (C1 in owner-items grows to 13 ids). `chd-overview` is retitled as the layout gives it and pointed at `/cardiac/chd-overview/`.
- Links the layout gives, added at integration to live pages: `laao-ct#management` → `laao-follow-up-ct#categories`; `asd#categories` and `cmr-congenital-4d-flow#reporting` → `anomalous-pulmonary-veins#categories`. The ten lesion pages already link to `chd-overview` with the text "General congenital MRI tips" (or "General imaging tips"); the text changes to name what the overview now holds (which test), with `section="technique"`.
- `arvc` stays the old placeholder (held): no links to it.

## Review Focus

1. Which test in adult congenital heart disease: CAR/CSTR's order (MRI first, CT when MRI can't be done, or for coronaries, collaterals and pulmonary vessels) and CAR CV06C's (TTE first) without merging them into a rule neither states.
2. PAPVC: CMR as the test and the repair criteria (Qp:Qs, RV enlargement, classes) exactly as ACC/AHA 2025 gives them; ESC 2020 differences attributed; the scimitar lines as the guideline words them.
3. Sarcoidosis: LGE patterns, oedema and when FDG-PET follows, with AHA 2024's hedges; no diagnostic criteria set stated as AHA's if it is HRS's or JCS's.
4. CT after LAAO: timing, peri-device leak grading, device-related thrombus and position with Korsholm's thresholds and units; what is TEE's job stays TEE's.
5. Links resolve (new pages and the live pages' new links); no horizontal scroll at 320, 768 and 1280 px; the old congenital index redirects to the overview.

### Task 1: Drafts (three workers: overview + anomalous pulmonary veins; sarcoidosis; CT after LAAO)
### Task 2: Integration (registry rows, sources, trace, pages, specs, links on live pages)
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, old cardiac site redirect, owner items, docs and memory
