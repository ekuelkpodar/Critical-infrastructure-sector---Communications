# Disclosure policy

The Atlas exists for education, network reliability, defensive cybersecurity and resilience. It must never become a tool for reconnaissance or attack planning. Public availability of a source does not make every combination of its data appropriate to republish; this policy describes what the platform publishes, what it refuses to hold, and how that is enforced.

## What the Atlas publishes

- National, regional and state-level statistics from public sources, with source suppression preserved.
- Educational descriptions of industries, spectrum bands, generic facility *types* (central offices, cell sites, landing stations as categories), technologies, threat *categories*, defensive controls, CSRIC best practices, reliability practices, regulations and documented incidents.
- Relationships between **categories** (industries, sectors, materials), each labelled with its evidence status.
- Synthetic simulations of fictional systems.

## What the Atlas does not hold or publish

- Locations, coordinates or addresses of real facilities; any map layer below state level.
- Locations or routes of real cables, landing stations, data centres, exchanges, towers, central offices or transmitter sites; licence-holder or transmitter databases tied to a place.
- Site layouts, network topology or diagrams, peering or routing details of real networks, device configurations, credentials, or connectivity information.
- Outage reports filed confidentially with regulators (for example FCC NORS) or any reconstruction of them.
- Assessments, rankings or labels of the security or safety weaknesses of real organisations or facilities.
- Supplier–customer relationships between named companies or sites.
- Exploit or bypass techniques, jamming, spoofing, interception, SIM-swap, DDoS or route-hijack methods, or procedures for causing outages or equipment failure.
- Users' private assessment results.

## Enforcement in the system

| Control | Where |
|---|---|
| Regions restricted to nation / region / state; other codes rejected at load | `atlas_ingestion.core.validate_records`, database check constraint |
| Observation entities restricted to industries, series, service and complaint categories, broadband tiers and similar — no facility, licence or site entity type | `sector_core.disclosure.ALLOWED_OBSERVATION_ENTITIES` |
| Record-level source data (FCC complaints carry city and ZIP) aggregated on the source server; individual records never downloaded | `atlas_ingestion.fcc` |
| Minimum cell size of 3 reporting units for platform aggregates such as state complaint counts (`ATLAS_MIN_CELL_SIZE`) | `sector_core.disclosure.cell_is_disclosable` |
| Source suppression flags preserved; suppressed values are NULL | loader + API |
| Only `published` records with a public classification are served | `public_filter` on every public query |
| Deny-list of sensitive field names stripped from all public responses | `sector_core.disclosure.scrub` |
| Nothing is published automatically; an administrator approves each dataset version | review queue |
| Shared collections limited to an allow-list of public routes | `routers/private.py` |
| Assistant declines offensive (jamming, spoofing, interception, SIM swap, DDoS, route hijack), targeting (locating cables or landing stations) and prompt-injection requests; answers only from published content | `atlas_research.assistant` |
| Simulations accept only bounded abstract parameters; sensitivity limited to defensive levers | `atlas_simulation.models` |

Automated tests in `tests/api` cover each of these.

## Reviewing new data or content

Before approving anything in the review queue, a reviewer should ask: Does it stay at or above state level? Could it be combined with other Atlas data to profile a specific site? Does it preserve the source's suppression? Does it describe how to defend rather than how to attack? Is every claim sourced and dated? If any answer is unsatisfactory, reject it; rejected versions are retained but can never be published.

## Reporting a concern

If you believe something in the Atlas could enable harm, or reveals information about a specific facility or organisation, report it to the maintainers privately (see `SECURITY.md`). Content of concern is withdrawn first and assessed second.
