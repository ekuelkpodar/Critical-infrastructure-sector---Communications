# Methodology

## Principles

1. **Observed, dated, sourced.** Every statistic is an observation published by a named source for a stated period. The Atlas stores it with that period and never relabels it as "current".
2. **No invention.** The platform does not estimate, interpolate, forecast or back-fill missing values. An indicator without verified data is shown as *not available*, with the reason.
3. **Missing is not zero.** A withheld or absent value is stored as NULL with a suppression status and is rendered as a dash, excluded from totals and rankings, and drawn in a separate "no data" colour on maps.
4. **Like with like.** Figures from different programs are never combined into one series, even when they share a name. In this sector the two pairs most often confused are **adoption vs availability** (ACS vs FCC) and **CBP vs BLS employment**; both are shown side by side, labelled, and kept apart in the database and the API.

## Indicators and their caveats

- **Establishments, employment, payroll (Census County Business Patterns).** Establishments with paid employees; mid-March employment; annual payroll; reference years 2017–2023 for NAICS 515, 517 and 518 and their sub-codes. CBP withholds cells with fewer than three establishments and applies noise infusion to employment and payroll; source flags (for example "G: noise infusion under 2%") are preserved and shown. CBP uses NAICS 2017 codes (517311, 517312, 515) while BLS uses NAICS 2022 (5171, 516), so the industry definitions differ as well as the methods. Establishments are counted where they operate, which for carriers is not where customers are served.
- **Employment and prices (BLS).** Monthly CES employment for NAICS 516, 517 and 518; producer price indexes for telecommunications carriers and data processing; consumer price indexes for telephone, wireless, residential telephone, Internet and cable/satellite TV services; 2017-01 to 2026-11. Index levels are relative to each series' base period and are not comparable across series. A CPI index measures price change for a fixed quality of service, not what households spend. Recent months are preliminary; one month missing from the source in four CPI series is stored as `not_available`, not filled.
- **Household Internet subscriptions (ACS table B28002, 1-year estimates 2021–2025).** Counts of households by subscription type with their 90 % margins of error. **Shares are derived by the Atlas** (estimate ÷ total households) and labelled "Derived by the Atlas"; they inherit the sampling error of both counts. A household can report several subscription types, so the types do not sum to the total. ACS measures **adoption** — whether a household subscribes — not availability or speed. The 2020 1-year release was experimental and is not used.
- **Fixed broadband availability (FCC Form 477, June 2021).** Population in census blocks where at least one provider reported fixed **terrestrial** service at 25/3, 100/10 or 1000/100 Mbps; shares derived by the Atlas. Form 477 counted a whole block as served if any location in it could be served, so it **overstates** availability, especially in large rural blocks. Satellite is excluded. It is historical: the FCC replaced it with the location-level Broadband Data Collection (BDC), which is not yet ingested and is listed as not available.
- **Consumer complaints (FCC informal complaints, 2015–2025).** Counts by state, issue type and year, aggregated on the FCC server. Complaints are unverified allegations and reflect awareness of the FCC process as much as the underlying problem. Counts are not normalised by population. National totals include complaints from territories or with no state, so states do not sum to the nation.
- **Change indicators** (for example percent change in establishments between two CBP years) are computed only between two observations of the same metric, entity and dataset, are stored with an interval period and are shown with the unit `percent-change` (signed), distinct from a share (`percent`).

## What is shown as not available

Network outages (FCC NORS filings are confidential), current broadband availability (BDC), telecommunications revenue and value added, mobile subscriptions and coverage, and spectrum licence holdings. Each appears on the overview with the reason it is missing.

## Disclosure control

State is the finest geography. State complaint cells with fewer than three complaints are suppressed by the platform (195 cells in the current snapshot); cells withheld by the source (754 CBP cells) stay withheld. No complementary-suppression analysis is performed beyond this rule, which is a known limitation recorded in the plan.

## Content

Explanatory content (spectrum bands, technologies, threats, controls, reliability topics, regulations, incidents, courses) is original summary text written for the Atlas, each record citing registry sources. Spectrum band edges follow the ITU Radio Regulations and the U.S. Table of Frequency Allocations (47 CFR 2.106); the allocation tables are authoritative. Incident case studies report findings from official investigations (for example FCC Public Safety and Homeland Security Bureau reports, CISA, Canada's CRTC and Australia's ACMA) or operators' own published post-incident accounts, and labelled as such, and separate documented facts from unknowns. Regulatory entries record a legal status and the date it was last verified. CSRIC best practices are loaded verbatim from the FCC Open Data dataset with their numbers, network types, industry roles, keywords and retired flag; the Atlas does not rewrite them.

## Knowledge graph

Nodes are published records and categories; edges are derived from the cross-references in the seed content and from relationships such as segment → NAICS code. Each edge stores its source, an evidence statement, a confidence level, a verification status and a review date. Supply-chain and cross-sector edges link **categories** (inputs, components, network build, operations, services, users), labelled *documented*, *widely accepted* or *illustrative*; widths in diagrams are uniform because no flow quantities are loaded.

## Simulations

All four models are synthetic teaching models on fictional networks with abstract units. Results depend on the stated assumptions, are reproducible from the seed, and are labelled synthetic in the UI and in exports.

- **Backup power (Monte Carlo).** A cluster of fictional radio sites loses commercial power for an uncertain duration; batteries, fixed generators, fuel on site, refuelling visits and portable generators determine how many stay in service hour by hour. Output: median share of sites in service with a 5th–95th percentile band.
- **Call surge (system dynamics).** A surge in call attempts meets fixed capacity; blocked callers retry, some shift to text, and temporary capacity can be added. Deterministic.
- **Route diversity (network science).** A fictional network of core sites, aggregation hubs, access offices and service areas; random link failures with and without diverse routing.
- **Storm restoration (discrete event).** Trouble tickets arrive during and after a storm; crews, mutual-aid crews and prioritisation determine the backlog.

Sensitivity analysis varies defensive levers one at a time (battery hours, generator share, fuel, refuelling, portable generators, capacity margin, text shift, redundancy, crews and mutual aid). The models do not search for damaging scenarios and cannot be pointed at real networks.

## Maturity self-assessment

Thirteen domains, four practices each, rated 0–5 (0 = not assessed). A domain score is the mean of its **rated** practices; unrated practices are excluded rather than counted as zero. The overall score is the mean of rated domains. The roadmap lists practices at level 1 ("Now"), level 2 ("Next") and level 3 without confirmed evidence ("Later"). This is an educational instrument designed for this platform; it is not an FCC, CISA or NIST assessment, a certification, or evidence of regulatory compliance.

## Assistant

Requests are screened for unsafe or out-of-scope intent — for example jamming or spoofing radio and GPS signals, intercepting traffic, SIM swapping, DDoS, BGP hijacking, or locating cables and landing stations — then answered from the top-ranked passages of published Atlas content. Without an API key the answer is the passages themselves; with one, a model writes a short answer restricted to those passages and must cite them. Citations are registry sources attached to the retrieved records, so they cannot be invented. Retrieved text is treated as data, not instructions.

## Research index

Publications are retrieved from OpenAlex by fixed topic queries in ten themes (network resilience, routing security, 5G security, signaling security, emergency communications, satellite communications, undersea cables, the digital divide, infrastructure interdependencies, spectrum management) and ranked by citation count. This is a bibliographic convenience, not a systematic review; inclusion is not endorsement.
