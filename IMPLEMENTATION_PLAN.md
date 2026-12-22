# Implementation plan and status

Source of truth for what is **done and tested**, **done but not fully tested**, **pending** and **blocked**. Last updated 2026-12-21.

Legend: ✅ implemented and covered by automated tests · 🟡 implemented, checked by hand or only partly tested · ⬜ not implemented · ⛔ blocked on something external.

## Basis

The brief asked for the Communications Intelligence Atlas to be built from `Communications-Atlas-Claude-Code.md`, using the Chemical Intelligence Atlas as the architectural, visual and functional blueprint. **That specification file was not found** in this repository, the Chemical repository or the connected workspaces, so this version follows the Chemical Atlas module for module and adapts each module to the Communications Sector. Requirements that exist only in the missing specification are therefore not known to be covered; compare against it when it is available.

## Verification performed (2026-12-19)

| Check | Result |
|---|---|
| `uv run pytest tests/api` on SQLite | 87 passed |
| Same suite on PostgreSQL 16 (`ATLAS_TEST_DATABASE_URL`, empty database) | 87 passed |
| `pnpm test:web` (Vitest) | 12 passed |
| `pnpm test:e2e` (Playwright, Chromium) | 94 passed: every route renders without errors (including detail pages for spectrum bands, best practices, segments, regulations); key user flows; axe WCAG 2.2 AA scan of representative pages in light and dark themes with no serious or critical violations; mobile-viewport layout checks and the navigation drawer |
| `pnpm typecheck`, `uv run ruff check .` | clean |
| `pnpm build` | succeeds |
| `atlas seed` | 0 warnings (no dangling references); graph of 551 nodes and 3,260 edges |
| Source link check (all 133 registry sources and 160 URLs in content) | No broken links. 111/133 registry URLs returned 200; 14 returned 403 to an automated client (congress.gov, iso.org, crtc.gc.ca, aph.gov.au, nena.org, nccoe.nist.gov, github.com) and the German Foreign Office statement returned 400 — these sites block bots and the pages were confirmed to exist by search; opendata.fcc.gov returned 503 at the time of the check (it served all three FCC snapshots on 2026-12-19). One stale URL (CISA National Coordinating Center) was corrected |
| GitHub Actions CI on pull request #1 (clean Ubuntu runners) | All three jobs pass: `api` (ruff, API tests on SQLite and PostgreSQL 17), `web` (typecheck, unit tests, build), `e2e` (Playwright with Chromium) |
| Manual browser review | Home, overview, spectrum, broadband, consumer, network reliability, best practices, simulation, graph; desktop, light and dark |

Not verified: Docker images and `docker compose up` (no Docker daemon); Firefox and Safari; screen-reader testing; the generative assistant path (no API key); load testing.

## Data sources

| Dataset | Status | Rows | Notes |
|---|---|---|---|
| Census County Business Patterns (NAICS 515, 517, 518 and sub-codes, states, 2017–2023) | ✅ loaded | 10,920 | Keyless bulk files (the Census Data API now requires a key). Verified in the files that CBP 2017–2023 use NAICS 2017; 754 cells withheld by the source |
| BLS CES employment, PPI and CPI (12 series, 2017-01 to 2026-11) | ✅ loaded | 1,428 | Keyless v1 API (daily request limit). Four CPI series lack one month at source, stored as not available |
| ACS table B28002, 1-year, nation and states, 2021–2025 | ✅ loaded | 3,640 | Keyless Summary File; line labels checked against each year's table shells before parsing; shares derived by the Atlas |
| FCC Form 477 fixed broadband availability, June 2021 | ✅ loaded | 312 | Final Form 477 release; overstates availability; satellite excluded |
| FCC informal consumer complaints, 2015–2025 | ✅ loaded | 4,004 | Aggregated on the FCC server; 195 small state cells suppressed by the platform |
| FCC CSRIC best practices | ✅ loaded | 1,127 practices (27 retired) | Searchable at `/best-practices`; in search and graph |
| OpenAlex research metadata (10 themes) | ✅ loaded | 148 records | |
| **FCC Broadband Data Collection (current availability)** | ⛔ | — | `broadbandmap.fcc.gov` and `www.fcc.gov` refused automated requests (403) from the build environment, so no BDC file could be retrieved and checked. Shown as not available |
| **Network outages (NORS / DIRS)** | ⛔ by design | — | NORS filings are confidential; DIRS status reports are activation-specific documents rather than a time series. Shown as not available |
| Telecommunications revenue, value added (Economic Census, SAS, BEA) | ⬜ | — | Shown as not available |
| Mobile subscriptions and coverage; spectrum licence holdings | ⬜ | — | Shown as not available. Licence data (ULS) would need careful aggregation to stay above site level |

## Modules

| Module | Status |
|---|---|
| App shell, Applied Insight branding ("Co" mark, Sector 03 of 16), 7 groups / 36 modules, breadcrumbs, command palette, light/dark, guided tour | ✅ (tour 🟡 manual) |
| National overview: 20 KPIs with full provenance in four groups; adoption-vs-availability comparison; 5 indicators shown as not available | ✅ |
| Industries (28 NAICS codes across both NAICS vintages), ecosystem (12 categories with crosswalk) | ✅ |
| Spectrum encyclopedia (32 bands, ITU and service views on a log-frequency axis, detail pages) | ✅ |
| Broadband intelligence (ACS adoption beside Form 477 availability), consumer complaints, availability atlas | ✅ |
| Segments: wireline, wireless, satellite, cable, broadcasting, undersea cables, Internet core, public safety | ✅ |
| Network facility taxonomy (13 generic types), organisations (60, public facts only), critical inputs (14) | ✅ |
| Geographic atlas (state choropleth, change layer, ranking, region panel; programs never spliced) | ✅ |
| Knowledge graph (551 nodes, 3,260 edges) with four guided paths: how a call reaches 911, securing Internet routing, when the network goes down, cables under the sea | ✅ |
| Supply chain (33 categories, 63 links, 8 strategies) and cross-sector dependencies for all 16 sectors | ✅ |
| Network technology (43, including 10 emerging), cyber threat categories (20), cyber defense library (48 controls across six CSF 2.0 functions, each with a network-operations note) | ✅ |
| Network reliability (15 topics; Swiss-cheese, redundancy-vs-diversity, layers of protection, outage lifecycle) | ✅ |
| CSRIC best practices explorer (search, network type, industry role, keyword facets, retired toggle, similar practices) | ✅ |
| Physical security, emergency preparedness, resilience guidance (30 topics) | ✅ |
| Incident library (12 public case studies, 42 lessons with evidence status) | ✅ |
| Regulatory library (24 documents, 82 version entries, legal status and verification date; CIRCIA rule recorded as not final) | ✅ |
| Simulation laboratory: backup power, call surge, route diversity, storm restoration; seeds, uncertainty bands, comparison, sensitivity, export | ✅ |
| Research index, emerging technologies | ✅ |
| Learning academy (24 courses, 63 lessons, 113 quiz questions) | ✅ |
| Communications Intelligence Assistant (retrieval, citations, request screening for jamming, spoofing, interception, SIM swap, DDoS, route hijack and cable/landing-station targeting) | ✅; generative path 🟡 never exercised |
| Private maturity self-assessment (13 domains, 52 practices) | ✅ |
| Accounts, review queue, administration, collections, reports, citations, exports | ✅ (inherited from the shared platform and re-tested) |

Content is original educational summary text citing public sources. It has **not** been reviewed by subject-matter experts or counsel.

## Facts to re-verify

These statements were written from the best available public sources on 2026-12-14/19; some rely on secondary reporting or change often. Each page shows its verification date.

- **CIRCIA**: reported to have gone to OMB review on 1 October 2026 (secondary reporting); no final rule in the Federal Register as of 2026-12-14.
- **FCC Part 4** outage-reporting thresholds and the 2024 NORS/DIRS order; **Mandatory Disaster Response Initiative** compliance dates; **DIRS** activation practice.
- **4.9 GHz** public-safety band and **37 GHz** rules (both under active FCC proceedings).
- **FCC Cyber Trust Mark** lead administrator and programme status; **CISA CPG 2.0** (release reported December 2025); **BEAD** final-proposal approvals after the June 2025 restructuring notice.
- Corporate facts: Juniper Networks' acquisition by HPE, the SES–Intelsat combination, the steward of MANRS.
- Incident details taken partly from secondary sources: the AT&T February 2024 outage (beyond the FCC report), Rogers 2022, Optus 2023, Baltic Sea cable damage 2024.

## Platform compatibility

✅ Sector registry for all 16 sectors; Communications is `communications`, number 3. ✅ Ingestion adapters registered per sector. ✅ Chemical tables and code paths retained (empty here) so the two atlases share one schema. ✅ Cross-sector edges are directional. ⬜ A unified deployment that loads several sectors at once (today `ATLAS_SECTOR` selects one primary sector per deployment).

## Known limitations

- Statistical coverage is state-level and narrow: seven loaded datasets. Form 477 is from June 2021 and overstates availability.
- CBP is on NAICS 2017 and BLS on NAICS 2022; the two are shown separately and their industry codes differ.
- Complaint suppression is a single small-cell rule; no complementary suppression.
- The search index is rebuilt in memory at start-up and after a review decision in that process only.
- Data snapshots are dated 2026-12-19; nothing refreshes them automatically.
- The PostgreSQL test run needs an empty database each time.
- Shared views `production_statistics`, `trade_statistics` and `environmental_statistics` are empty for this sector.

## Next steps, in priority order

1. Obtain the original Communications specification and reconcile any requirements not covered here.
2. Ingest current availability from the FCC Broadband Data Collection (state summaries) once an access route that permits automated download is confirmed.
3. Subject-matter and legal review of reliability, security and regulatory content; re-verify the list above.
4. Run `docker compose up --build`; fix what it reveals.
5. Exercise the generative assistant path with an API key, including adversarial prompts.
6. Manual accessibility audit and device testing.
7. A unified multi-sector deployment with the Chemical Atlas.
