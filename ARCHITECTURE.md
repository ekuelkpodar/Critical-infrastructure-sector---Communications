# Architecture

The Communications Intelligence Atlas is Sector 03 of a planned 16-sector Critical Infrastructure Intelligence platform by Applied Insight. It is built on the same codebase as the Chemical Intelligence Atlas (Sector 01): the schema, publication workflow, disclosure layer, knowledge-graph builder, search, assistant, simulation framework and UI kit are shared and sector-neutral; the Communications Sector adds its own datasets, adapters, content, pages and simulation models.

## Shape of the system

```
Browser ──► Next.js (apps/web, port 3000) ──/api/* rewrite──► FastAPI (apps/api, port 8000) ──► PostgreSQL or SQLite
              server components fetch the API;                 routers: public / interactive / private
              client components call /api through the rewrite  services: ingestion, analytics, knowledge-graph, simulation, research
```

The browser only ever talks to the web origin; Next.js proxies `/api/*` to the API. That keeps cookies first-party, lets the Content-Security-Policy stay at `connect-src 'self'`, and means there is one public hostname.

## Backend

| Package | Responsibility |
|---|---|
| `packages/sector-core` | Settings (`ATLAS_*` env, `ATLAS_SECTOR=communications` by default), SQLAlchemy models (51 tables, 4 views), engine/session, **publication workflow** (`publication.py`), **disclosure rules** (`disclosure.py`), sector registry (`sectors.py`: all 16 sectors, with full `SectorConfig`s for Chemical and Communications) |
| `services/ingestion` | Adapters registered per sector (`ADAPTERS.get("communications")`): `cbp` (County Business Patterns), `bls` (CES employment, PPI, CPI), `acs` (American Community Survey table B28002), `complaints`, `form477`, `csric` (FCC Open Data), `openalex`. Each has a pure `parse_*` function and a `fetch()` that returns a `Snapshot`. `core.py` validates records and loads a snapshot as an immutable dataset version |
| `services/analytics` | Observation queries with provenance (`observations.py`), assessment scoring (`assessment.py`) |
| `services/knowledge-graph` | Builds graph nodes and edges from published content at seed time; every edge carries source, evidence, confidence and review date |
| `services/simulation` | Four seeded models of fictional networks — backup power during a commercial power outage (Monte Carlo), call surge and congestion (system dynamics), route diversity (network science), storm restoration backlog (discrete-event) — plus one-at-a-time sensitivity over defensive levers |
| `services/research` | In-process TF-IDF search index over published content (including CSRIC best practices); the assistant (request screening → retrieval → extractive answer, or a generated answer when an API key is configured) |
| `apps/api` | FastAPI app, routers, auth/session/CSRF/rate-limit dependencies, the `atlas` CLI, the idempotent seed loader |

### Data model in one paragraph

Reference content (industries, spectrum bands, technologies, controls, regulations, CSRIC best practices, courses, …) lives in typed tables that share a `PublishMixin` (`status`, `classification`, `last_verified`, `source_refs`). All statistics live in **one fact table**, `statistical_observations`: metric × entity × region × period → value, with unit, suppression status, quality flag, coverage note, and foreign keys to the **dataset version** and **source** it came from. Loading new data creates a new `dataset_versions` row; nothing is updated in place, and public queries serve the latest *published* version of each dataset. Migration `0002_communications_tables` adds `spectrum_bands` and `best_practices`. The four SQL views (`economic_indicators`, `production_statistics`, `trade_statistics`, `environmental_statistics`) are part of the shared platform schema; for Communications only `economic_indicators` is populated, because its metric domains are `economic`, `adoption`, `availability` and `consumer`. See `DATA_DICTIONARY.md`.

### Why one fact table

It makes provenance uniform (every number answers "what, where, when, from whom, which version, with what caveats" the same way), makes "missing" a first-class state (NULL value + suppression status), and lets a new dataset appear across the dashboard, atlas, explorers and CSV export without new endpoints. It also lets the API keep programs apart: the region history in the atlas is keyed by metric, entity **and dataset**, so County Business Patterns and BLS employment can never be spliced into one line.

### Public / private separation

- Public routers apply `public_filter(Model)` (`status == 'published'` and a public classification) to every query and run responses through `scrub()`, which strips a deny-list of field names (coordinates, addresses, and similar) as defence in depth.
- Private data (`user_profiles`, `user_sessions`, `private_assessments`, `assessment_responses`, `saved_views`) is only reachable through `routers/private.py`, always filtered by the session's user id. The search index, knowledge graph, exports and assistant are built exclusively from published public tables and cannot reach private tables.
- Shared collections store *paths*, validated against an allow-list of public routes on write and again on read.

### Ingestion pipeline

Source discovery (registry YAML) → ingestion (rate-limited download with retries and checksums) → validation (known metric, permitted region and entity type, unit, sign, duplicates, missing-vs-suppressed) → normalisation → aggregation (the FCC adapters push `$select … $group` to the FCC server, so individual consumer complaints — which carry a city and ZIP code — are never downloaded) → disclosure review (state complaint cells below the minimum cell size are suppressed) → storage as a new version (`validated`) → review queue → publication by an administrator. Snapshots committed in `data/seeds/snapshots/` are loaded as published by `atlas seed`, so a fresh clone works offline.

## Frontend

- **Next.js App Router**, React server components for data pages, client components for explorers. All pages render on request (`dynamic = "force-dynamic"`) with a 30-second fetch cache, so the build needs no API and no statistic is baked into a build.
- `packages/ui` — primitives (cards, badges, callouts, tables, provenance card with Verified / Derived / Unverified badges, states). `packages/visualizations` — `EChart` (theme-aware, table view, CSV/SVG/PNG export) with a log-frequency `spectrumOption`, `ChoroplethMap` (MapLibre with a bundled state geometry: no tile server, no external requests), `GraphView` (Cytoscape). `packages/types` — API contracts.
- `src/lib/nav.ts` is the single source of truth for the 7 groups and 36 modules (sidebar, breadcrumbs, browse pages, command palette, tests), plus tools (CSRIC best practices, assistant, self-assessment).
- Shareable state lives in the URL (`useUrlState`); guest bookmarks, course progress and guest assessments live in `localStorage` and never leave the browser.
- Generic content modules are built from two components: `Library` (searchable, faceted list) and `ContentDetailPage` (sections, sources, related records from the knowledge graph).

### Route map (sector-specific modules)

| Route | Module | Backed by |
|---|---|---|
| `/overview` | National overview: 20 KPIs in economy, broadband adoption, broadband availability and consumer groups | CBP, BLS, ACS, Form 477, FCC complaints |
| `/spectrum`, `/spectrum/[slug]` | Spectrum encyclopedia, log-frequency charts | `spectrum_bands` (32) |
| `/broadband` | Adoption (ACS) beside availability (Form 477), never merged | ACS B28002, Form 477 |
| `/consumer` | FCC informal complaints by issue type and state | FCC complaints |
| `/availability` | State availability map and table | Form 477 |
| `/statistics`, `/economy` | Adoption explorer; establishments, employment, payroll, prices | ACS; CBP, BLS |
| `/network-reliability` | Reliability engineering topics and diagrams | `safety_controls` (15) |
| `/best-practices` | Searchable FCC CSRIC best practices | `best_practices` (1,127) |
| `/segments/[slug]` | Wireline, wireless, satellite, cable, broadcasting, undersea cables, Internet core, public safety | `segments` (8) |

The remaining modules (ecosystem, atlas, graph, cross-sector, industries, facilities, organisations, critical inputs, supply chain, technology, cyber, cyber defense, physical security, incidents, regulations, emergency, resilience, simulation, research, emerging technologies, academy, reports, collections, assistant, assessment, data, admin) use the shared components with Communications content.

## Compatibility with the 16-sector platform

Sector identity is data, not code. `sector_core/sectors.py` holds the registry of all 16 CISA sectors, each with a stable slug and a platform number, and a `SectorConfig` per implemented sector; `ATLAS_SECTOR` selects the primary one. Rules that keep the two atlases mergeable:

- **Shared keys.** Sector slugs, NAICS codes (`industry:<code>`), CSF functions and regulation slugs such as `nist-csf-2` are identical across atlases, so a unified graph can join them.
- **Shared schema.** The Chemical tables (`chemicals`, `chemical_families`, `chemical_identifiers`) stay in the schema and the code paths that use them are kept, guarded by content type; they are empty here. Communications tables are additive (migration `0002`).
- **Sector-registered adapters.** `atlas_ingestion.ADAPTERS` maps sector → adapters, so a unified deployment can load each sector's sources without name clashes.
- **Directional cross-sector edges.** `relationships.yaml` records `to_sector` / `from_sector` dependencies, so the same edge reads correctly from either sector's point of view.
- **Dataset-scoped series.** Every observation keeps its dataset, so two sectors' CBP extracts can coexist without being merged.

## Technology choices and deviations from the brief

The original Communications specification file (`Communications-Atlas-Claude-Code.md`) was not available in the repository when this version was built; the Chemical Atlas was used as the architectural, visual and functional blueprint, as requested.

Used: Next.js, React, TypeScript, Tailwind, Lucide, ECharts, Cytoscape, MapLibre, FastAPI, Pydantic, SQLAlchemy, Alembic, PostgreSQL/SQLite, Docker Compose, GitHub Actions, Pytest, Vitest, Playwright.

Deliberately not used (yet), and why:

| Option | Decision |
|---|---|
| shadcn/ui, TanStack Table, React Flow, D3 | A small in-house kit (`packages/ui`) and ECharts cover the current needs with fewer dependencies |
| Redis, Celery/queue | Ingestion is a CLI command; the rate limiter is in-process. Needed only when the API runs as several processes |
| pgvector / embeddings | Search and retrieval use an in-process TF-IDF index, which works with no API key and no extension |
| Neo4j | The graph (551 nodes, 3,260 edges) is stored relationally and served by Cytoscape |
| PostGIS, DuckDB, Polars | State-level choropleths need no spatial database; data volumes are small |
| 3Dmol | Retained in the shared UI kit for the Chemical Atlas; no Communications page uses it |

These are recorded as pending options in `IMPLEMENTATION_PLAN.md`, not as completed work.
