# Communications Intelligence Atlas

**Understanding, Visualizing and Protecting America's Communications Critical Infrastructure** · Applied Insight · Sector 03 of the 16 U.S. critical infrastructure sectors

A working web application for learning about the U.S. Communications Sector: the wireline, wireless, satellite, cable and broadcasting networks that carry voice, video and data for every other sector, including 911 and emergency alerting. It covers the industries and where they are concentrated (at state level), the radio spectrum, broadband adoption and availability, how the sector depends on and supports the other fifteen sectors, and how operators keep networks reliable, secure and resilient. It is built for students, engineers, defenders, researchers and policymakers.

It is deliberately **not** a network map or a reconnaissance tool: there are no cable routes, tower or landing-station locations, network topology, routing details or security assessments of real organisations anywhere in it. See [DISCLOSURE_POLICY.md](DISCLOSURE_POLICY.md).

It shares its architecture, design system and codebase with the [Chemical Intelligence Atlas](https://github.com/ekuelkpodar/Critical-infrastructure-sector---Chemical) (Sector 01), so that both can join the planned unified 16-sector Critical Infrastructure Intelligence platform.

![National overview: KPI cards with period, scope, source and verification date](docs/screenshots/overview.png)

## Screenshots

All screenshots are of the running application with the data committed in this repository. Regenerate them with `node scripts/capture-screenshots.mjs` while the app is running.

| | |
|---|---|
| **Spectrum encyclopedia** — 32 bands on a logarithmic frequency axis, from VLF to millimetre wave.<br>![Spectrum encyclopedia](docs/screenshots/spectrum.png) | **Broadband intelligence** — household adoption (Census ACS) beside availability (FCC Form 477), never merged.<br>![Broadband intelligence](docs/screenshots/broadband.png) |
| **Geographic atlas** — state-level choropleth, ranking and accessible table. No site locations.<br>![Geographic atlas](docs/screenshots/atlas.png) | **Knowledge graph** — guided paths such as "How a call reaches 911"; every relationship carries its source.<br>![Knowledge graph](docs/screenshots/graph.png) |
| **CSRIC best practices** — 1,127 FCC CSRIC practices, searchable by network type, role and keyword.<br>![CSRIC best practices](docs/screenshots/best-practices.png) | **Network reliability** — redundancy vs diversity, layers of protection, the outage lifecycle.<br>![Network reliability](docs/screenshots/network-reliability.png) |
| **Cyber defense library** — 48 defensive controls by NIST CSF 2.0 function, each with a note on applying it without disrupting live service.<br>![Cyber defense control library](docs/screenshots/cyber-defense.png) | **Simulation laboratory** — backup power, call surge, route diversity and storm restoration on fictional networks.<br>![Simulation laboratory](docs/screenshots/simulation.png) |
| **Supply chain** — from critical inputs and components to network build, operations, services and users.<br>![Supply chain](docs/screenshots/supply-chain.png) | **Regulatory library** — each entry carries a legal status and the date it was verified.<br>![Regulatory library](docs/screenshots/regulations.png) |
| **Maturity self-assessment** — private, 13 domains, radar profile and improvement roadmap.<br>![Security maturity self-assessment](docs/screenshots/assessment.png) | **Learning academy** — 24 courses with quizzes and progress tracking.<br>![Learning academy](docs/screenshots/academy.png) |

Light and dark themes are both supported ([overview in the light theme](docs/screenshots/overview-light.png)).

## What is in it

| Area | Modules |
|---|---|
| Explore | National overview (20 KPIs with full provenance), industry ecosystem, state-level geographic atlas, knowledge graph, cross-sector dependencies |
| Industry | Communications industries (NAICS 515/516, 517, 518), spectrum encyclopedia, broadband intelligence, wireline, wireless, satellite, cable and broadcasting segments (plus undersea cables, Internet core and public safety communications profiles), network facility taxonomy (generic types), corporate ecosystem |
| Intelligence | Supply chain (category level), critical inputs (spectrum, power, timing, fiber, semiconductors…), adoption statistics, consumer intelligence (complaints and prices), economy, broadband availability |
| Security and reliability | Network technology, cyber threat categories, 48 defensive controls, physical security, network reliability, incident case studies, regulations (with current legal status), emergency preparedness, resilience |
| Research and simulation | Four synthetic simulation models with sensitivity analysis, research index (OpenAlex), emerging technologies (Open RAN, direct-to-device satellite, post-quantum cryptography…) |
| Learn | 24 courses with quizzes, reports and shareable collections |
| Tools | CSRIC best practices explorer, Communications Intelligence Assistant (cited, works without an API key), private maturity self-assessment |
| Data and administration | Source registry, datasets, pipeline, review queue, roles, audit log |

Real data loaded today: Census County Business Patterns (2017–2023), BLS employment and price indexes (2017–2026), Census ACS household Internet subscriptions (2021–2025), FCC Form 477 broadband availability (June 2021), FCC consumer complaints (2015–2025), FCC CSRIC best practices and OpenAlex publications — 20,304 dated observations. What is **not** loaded (network outages, current FCC Broadband Data Collection, revenue, mobile subscriptions, licence holdings) is listed in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) and shown in the app as "not available" rather than estimated.

## Quick start

Requirements: [uv](https://docs.astral.sh/uv/) (it installs Python for you), Node 22 and pnpm.

```bash
pnpm setup        # uv sync, pnpm install, create the database, load seeds and data snapshots
pnpm dev:api      # terminal 1 - API on http://127.0.0.1:8000  (docs at /api/docs)
pnpm dev:web      # terminal 2 - web app on http://localhost:3000
```

No configuration or API keys are needed: the default database is a SQLite file at `data/atlas.db` and all data comes from snapshots committed under `data/seeds/`. To use PostgreSQL or an AI model for the assistant, copy `.env.example` to `.env`.

```bash
ATLAS_DATABASE_URL=postgresql://localhost/atlas uv run atlas migrate && uv run atlas seed
uv run atlas ingest acs        # refresh a dataset: cbp | bls | acs | complaints | form477 | csric | openalex
docker compose up --build      # PostgreSQL + API + web (see infrastructure/README.md for its status)
```

To get an administrator account, set `ATLAS_BOOTSTRAP_ADMIN_EMAIL` before registering with that address, or run `uv run atlas set-role <email> administrator`.

## Tests

```bash
pnpm test:api     # 87 pytest tests: rules, parsers, simulations, API, auth, privacy isolation (SQLite; set ATLAS_TEST_DATABASE_URL to an empty PostgreSQL database)
pnpm test:web     # 12 Vitest unit tests
pnpm test:e2e     # 94 Playwright tests: every route, key flows, axe accessibility (light and dark), mobile
pnpm typecheck && uv run ruff check .
```

## Repository layout

```
apps/api            FastAPI application, CLI (`atlas`), seed loader
apps/web            Next.js application (App Router)
packages/sector-core   settings, database models, publication workflow, disclosure rules, 16-sector registry
packages/ui, types, visualizations   shared React primitives, TypeScript contracts, chart/map/graph components
services/ingestion  source adapters and validation      services/analytics   observation queries, assessment scoring
services/knowledge-graph  graph builder                 services/simulation  simulation models
services/research   search index and assistant
data/seeds          registry, content (YAML) and dated data snapshots      data/synthetic  fictional examples
database/migrations Alembic migrations                   database/schemas    exported PostgreSQL schema
tests/api, tests/e2e    automated tests                  infrastructure      Dockerfiles
docs                design system, screenshots and the GitHub Pages project page (docs/index.html)
```

## Documentation

[ARCHITECTURE.md](ARCHITECTURE.md) · [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) (status of everything, including what is unfinished and what to re-verify) · [METHODOLOGY.md](METHODOLOGY.md) · [DATA_SOURCES.md](DATA_SOURCES.md) · [DATA_DICTIONARY.md](DATA_DICTIONARY.md) · [DISCLOSURE_POLICY.md](DISCLOSURE_POLICY.md) · [SECURITY.md](SECURITY.md) · [PRIVACY.md](PRIVACY.md) · [CONTRIBUTING.md](CONTRIBUTING.md) · [CHANGELOG.md](CHANGELOG.md) · [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)

## Important notices

Educational and research use. Not legal, engineering, security or compliance advice. Statistics are dated observations from the cited sources with the limitations stated beside them; verify against the source before relying on a figure. CSRIC best practices are voluntary. The maturity self-assessment is a platform-specific educational tool, not an FCC, CISA or NIST assessment or a regulatory determination.
