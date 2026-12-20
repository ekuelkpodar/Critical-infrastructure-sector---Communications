# Changelog

## 0.1.0 — 2026-12-19 (unreleased)

First working version of the Communications Intelligence Atlas (Sector 03), built on the Chemical Intelligence Atlas platform.

### Added
- Communications sector configuration (Sector 03 of 16, NAICS 515/516, 517, 518), default `ATLAS_SECTOR=communications`, per-sector ingestion registry.
- Migration `0002_communications_tables`: `spectrum_bands` and `best_practices`.
- Ingestion adapters: County Business Patterns (keyless bulk files), BLS CES/PPI/CPI, ACS table B28002 (with table-shell checks), FCC consumer complaints (server-side aggregation), FCC Form 477 availability, FCC CSRIC best practices, OpenAlex. Snapshots committed for all seven; 20,304 observations.
- Source registry of 84 sources, 8 datasets and 26 metrics; taxonomy of 28 NAICS codes across both NAICS vintages.
- Content: 32 spectrum bands, 8 segments, 12 ecosystem categories, 13 generic facility types, 14 critical inputs, 43 technologies, 20 threat categories, 48 controls, 15 network-reliability topics, 30 guidance topics, 12 incident case studies (42 lessons), 24 regulatory documents (82 versions), 60 organisations, 24 courses (63 lessons, 113 quiz questions), a 52-practice self-assessment; knowledge graph of 551 nodes and 3,260 edges with four guided paths.
- New pages: spectrum encyclopedia with log-frequency charts, broadband intelligence, consumer intelligence, broadband availability, CSRIC best practices explorer, network reliability diagrams; all shared modules re-written for the sector.
- Simulation models: backup power (Monte Carlo), call surge (system dynamics); route diversity and storm restoration adapted from the shared models.
- Assistant screening for jamming, spoofing, interception, SIM swap, DDoS, route hijacking and cable/landing-station targeting.
- "Derived by the Atlas" badge for derived values; `percent` (share) and `percent-change` (signed change) units kept distinct.
- Tests: 87 API tests (SQLite and PostgreSQL 16), 12 unit tests, 94 end-to-end, accessibility and mobile tests.

### Fixed during verification
- Atlas region history could join CBP and BLS employment into one line; history is now keyed by dataset.
- Shares were formatted with a "+" sign; long chart category labels were clipped; ITU band axis labels overlapped.
- Outage-lifecycle diagram text overflowed its boxes; replaced by an accessible ordered list.
- Stale CISA National Coordinating Center URL.
- Self-assessment roadmap links did not match the Communications domains (one pointed at a removed route); all 13 domains now link to an existing page, enforced by a test.
