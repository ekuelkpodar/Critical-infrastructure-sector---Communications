# Seed content format

Each file in this directory is YAML with this shape:

```yaml
table: <table name>            # see list below
sources:                       # OPTIONAL extra sources not already in ../sources.yaml
  - {slug: some-slug, name: "...", publisher: "...", url: "https://...", license: "...", access_method: manual}
items:
  - slug: kebab-case-unique-within-table
    name: Display name
    category: Grouping label used for filters
    summary: One or two plain-language sentences a beginner can follow.
    details:                   # ordered mapping; values are a string or a list of strings
      some_field: text
      other_field: [item, item]
    sources: [source-slug, ...]          # at least one; slugs from ../sources.yaml or this file's `sources`
    related: ["control:network-segmentation", "GUIDED_BY regulation:nist-csf-2"]
    last_verified: 2026-12-14
    # plus table-specific top-level fields listed below
```

`related` entries are knowledge-graph keys `<prefix>:<slug>`, optionally preceded by a relationship
type (default `RELATED_TO`). Allowed types: BELONGS_TO, CLASSIFIED_AS, USED_IN, PRODUCES_CATEGORY,
DEPENDS_ON_CATEGORY, SUPPLIES_CATEGORY, RELATED_TO, REGULATED_BY, GUIDED_BY, PROTECTED_BY,
MITIGATED_BY, ASSOCIATED_WITH, REPORTED_BY, STUDIED_IN, DOCUMENTED_IN, LOCATED_IN_REGION.

Key prefixes: `technology:` `threat:` `control:` `safety:` `guidance:` `facility:` `regulation:`
`incident:` `band:` (spectrum band) `industry:<naics code>` `category:` (ecosystem category)
`org:` `sector:` `material:` `course:` `segment:` `source:`. `practice:<number>` keys are created by the
CSRIC best-practice snapshot, not by YAML. The shared platform schema also accepts `chemical:` and `family:`
(used by the Chemical Atlas); no Communications content uses them.
A key that points at a slug that does not exist is reported by the loader and dropped.

## Tables and their fields

| table | file | prefix | top-level extras | `details` keys (in order) |
|---|---|---|---|---|
| technologies | technologies.yaml | technology | — | layer (access / transport / core / services / operations / cross), what_it_does, why_it_matters, role_in_networks, related_systems[], reliability_considerations, defensive_practices[], standards_and_resources[]; emerging technologies (category "Emerging technologies") add maturity, opportunities[], open_questions[] |
| spectrum_bands | spectrum_bands.yaml | band | low_hz, high_hz (band edges in hertz, from the ITU Radio Regulations or the U.S. Table of Allocations), itu_designation, allocation_authority | frequency_range, propagation, primary_services[], us_allocation_notes, critical_infrastructure_role, interference_and_resilience, standards_and_resources[] |
| threat_categories | threats.yaml | threat | — | business_consequences[], defensive_principles[], prevention[], detection[], incident_response[], recovery[], workforce_education[], guidance[] |
| security_controls | controls.yaml | control | — | csf_function, objective, threats_addressed[] (threat slugs), description, implementation_considerations[], roles[], evidence[], verification[], standards[], limitations, network_operations_note (how to apply the control without disrupting live service) |
| safety_controls | safety.yaml | safety | — | what_it_is, why_it_matters, key_elements[], common_pitfalls[], related_requirements[] (shown as Network Reliability topics at `/network-reliability`) |
| guidance_topics | guidance.yaml | guidance | module (physical-security / emergency-preparedness / resilience) | principles[], checklist[], training_points[] |
| facility_types | facility_types.yaml | facility | — | purpose, economic_role, services_supported[], resource_requirements[], workforce_roles[], network_functions[], environmental_considerations, reliability_practices[], cybersecurity_requirements[], regulations[] (regulation slugs), resilience_opportunities[]. Generic types only, never a real site |
| regulatory_documents | regulations.yaml | regulation | issuing_authority, jurisdiction, doc_type (law / regulation / proposed_rule / voluntary_standard / guidance / program), publication_date, revision_date, effective_date, legal_status, official_url, versions[] ({label, date, change_summary}) | scope, applicability, relevant_controls[] |
| incidents | incidents.yaml | incident | date, incident_category, investigation_status, official_url, lessons[] ({lesson, kind: reliability_lesson / defensive_recommendation, evidence_status: verified / preliminary / unverified}) | documented_facts[], consequences, findings[], unknowns[], remediation |
| materials | materials.yaml | material | — | what_it_is, role_in_communications_sector, typical_sources[], dependent_systems[], resilience_considerations (shown as Critical Inputs; includes non-physical inputs such as spectrum, power and timing) |
| segments | segments.yaml | segment | naics[] (codes) | what_it_is, why_it_matters, major_services[], value_chain[], key_technologies[], trends[], resilience_considerations, sections[] (optional extra `Heading :: paragraph` strings) |
| organizations | organizations.yaml | org | website, hq_country, org_type, parent (org slug) | industry_categories[], services_or_products[], role_in_sector, research_areas[], security_and_resilience_commitments, educational_resources[]. Public facts only: no network details |
| industry_categories | ecosystem.yaml | category | crosswalk[] ({system, code, title, note}) | role, examples[], relationship_to_core_naics |
| learning_courses | courses.yaml | course | level (beginner / intermediate / advanced), modules[] ({slug, title, body[] paragraphs, key_terms[] ({term, definition}), see_also[] (app routes)}), quiz[] ({q, options[], answer (0-based index), explain}) | objectives[], further_reading[] |
| assessment_templates | assessment_templates.yaml | — | — | disclaimer, scale, domains[] (13 domains of 4 practices) |

CSRIC best practices are not YAML: `atlas ingest csric` writes `data/seeds/snapshots/fcc-csric-best-practices/<date>.json`,
which `atlas seed` applies to the `best_practices` table (number, network types, industry roles, keywords, retired flag).

Dates are ISO `YYYY-MM-DD` (or `YYYY` when only the year is certain); use `null` when unknown.
Never invent statistics, citations, frequencies, CFR sections, standard numbers or URLs. Omit what you cannot support.
