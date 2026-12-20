"""FCC Open Data (Socrata) adapters: consumer complaints, Form 477 broadband deployment, CSRIC best practices.

All three use the public SODA API on opendata.fcc.gov and need no key. Aggregation is pushed to the server
($select ... $group) so that individual complaint records - which carry a city, ZIP code and an approximate
location - are never downloaded, let alone stored. Only state and national totals reach this platform.
"""
from __future__ import annotations

import re
from collections import defaultdict
from datetime import date

from sector_core.settings import get_settings

from .core import ObservationRecord, RateLimiter, Snapshot, http_client, request_with_retry
from .regions import STATE_FIPS

SODA = "https://opendata.fcc.gov/resource/{id}.json"
COMPLAINTS_ID = "3xyp-aqkj"
FORM477_AREA_ID = "xvwq-qtaj"
CSRIC_ID = "qb45-rw2t"

ABBREV_TO_FIPS = {ab: fips for fips, (ab, _, _) in STATE_FIPS.items()}

# --------------------------------------------------------------------------- consumer complaints
COMPLAINT_TYPES = {"Phone": "phone", "Internet": "internet", "TV": "tv", "Radio": "radio", "Emergency": "emergency", "Accessibility": "accessibility"}
COMPLAINT_YEARS = tuple(range(2015, 2026))   # complete calendar years only (2014 is partial; the current year is year-to-date)


def parse_complaints(rows: list[dict], min_cell: int) -> list[ObservationRecord]:
    """Turn server-side aggregates (state, issue_type, year, count) into observations (pure; unit-tested).

    State cells below the platform's minimum cell size are suppressed. National totals include complaints
    with no or a non-state location (territories, blank), so states do not sum exactly to the nation.
    """
    by: dict[tuple[str, str, str], int] = defaultdict(int)
    for r in rows:
        kind = COMPLAINT_TYPES.get(r.get("issue_type") or "")
        year = str(r.get("y") or "")
        if not kind or not year.isdigit() or int(year) not in COMPLAINT_YEARS:
            continue
        n = int(float(r.get("count") or 0))
        by[("US", kind, year)] += n
        by[("US", "all", year)] += n
        fips = ABBREV_TO_FIPS.get((r.get("state") or "").strip().upper())
        if fips:
            by[(fips, kind, year)] += n
            by[(fips, "all", year)] += n
    labels = {v: k for k, v in COMPLAINT_TYPES.items()} | {"all": "All issue types"}
    out: list[ObservationRecord] = []
    cov = "FCC Consumer and Governmental Affairs Bureau informal complaints, by date created and issue type"
    for year in map(str, COMPLAINT_YEARS):
        for kind in [*COMPLAINT_TYPES.values(), "all"]:
            for region in ["US", *STATE_FIPS]:
                n = by.get((region, kind, year), 0)
                small = region != "US" and n < min_cell
                out.append(ObservationRecord(
                    metric="consumer-complaints", entity_type="complaint_category", entity_key=f"complaints:{kind}",
                    entity_label=labels[kind], region_code=region, period=year, unit="complaints",
                    value=None if small else float(n), suppression_status="suppressed_by_platform" if small else "none",
                    coverage=cov, note="Complaints are allegations filed by consumers and are not verified by the FCC."
                    + (" Cell below the platform minimum and suppressed." if small else "")))
    return out


def fetch_complaints() -> Snapshot:
    snap = Snapshot(dataset="fcc-consumer-complaints", adapter="fcc_complaints", version_label=date.today().isoformat(),
                    retrieved_at=date.today(), source_urls=[SODA.format(id=COMPLAINTS_ID)])
    params = {"$select": "state, issue_type, date_extract_y(date_created) AS y, count(*) AS count",
              "$group": "state, issue_type, y", "$limit": "100000"}
    with http_client(300) as client:
        rows = request_with_retry(client, "GET", SODA.format(id=COMPLAINTS_ID), params=params).json()
    snap.records = parse_complaints(rows, get_settings().min_cell_size)
    snap.notes.append("Aggregated on the FCC server by state, issue type and year; no individual complaint was downloaded.")
    snap.notes.append(f"Years {COMPLAINT_YEARS[0]}-{COMPLAINT_YEARS[-1]} (complete years). The FCC dataset is updated continuously, so counts can change.")
    return snap


# --------------------------------------------------------------------------- Form 477 deployment (June 2021)
# speed column -> (metric suffix, label). Pairings are documented on the dataset (download/upload Mbps).
SPEEDS = {"25": ("25-3", "25/3 Mbps"), "100": ("100-10", "100/10 Mbps"), "1000": ("1000-100", "1000/100 Mbps")}
TECH = "acfow"   # ADSL, cable, fiber, other wireline, fixed wireless: terrestrial fixed, satellite excluded


def parse_form477(rows: list[dict]) -> list[ObservationRecord]:
    """Sum population by provider count over urban/rural and tribal/non-tribal parts (pure; unit-tested)."""
    tot: dict[tuple[str, str], list[float]] = defaultdict(lambda: [0.0, 0.0])
    for r in rows:
        if r.get("tech") != TECH or r.get("speed") not in SPEEDS:
            continue
        if r.get("type") == "nation":
            region = "US"
        elif r.get("type") == "state" and str(r.get("id", "")).zfill(2) in STATE_FIPS:
            region = str(r["id"]).zfill(2)
        else:
            continue
        counts = [float(r.get(c) or 0) for c in ("has_0", "has_1", "has_2", "has_3more")]
        acc = tot[(region, r["speed"])]
        acc[0] += sum(counts[1:])
        acc[1] += sum(counts)
    out: list[ObservationRecord] = []
    cov = "FCC Form 477 fixed broadband deployment, June 2021 (Status V1), terrestrial technologies (excludes satellite), 2010 Census blocks"
    for (region, speed), (covered, total) in sorted(tot.items()):
        suffix, label = SPEEDS[speed]
        common = dict(entity_type="broadband_tier", entity_key=f"fixed-terrestrial:{suffix}", entity_label=f"Fixed terrestrial broadband at {label} or faster",
                      region_code=region, period="2021-06", period_type="month", coverage=cov)
        note = ("Form 477 counted a whole census block as served if any location in it could be served, so it overstates availability. "
                "Superseded by the FCC Broadband Data Collection in 2022.")
        out.append(ObservationRecord(metric=f"population-fixed-{suffix}", unit="persons", value=covered, note=note, **common))
        out.append(ObservationRecord(metric=f"share-population-fixed-{suffix}", unit="percent",
                                     value=round(100 * covered / total, 2) if total else None,
                                     suppression_status="none" if total else "not_available",
                                     note="Derived by the Atlas: population with at least one provider / population in the area table. " + note,
                                     verification_status="derived", **common))
    return out


def fetch_form477() -> Snapshot:
    snap = Snapshot(dataset="fcc-form477-availability", adapter="fcc_form477", version_label=date.today().isoformat(),
                    retrieved_at=date.today(), source_urls=[SODA.format(id=FORM477_AREA_ID)])
    params = {"$where": f"type in('state','nation') AND tech='{TECH}' AND speed in('25','100','1000')", "$limit": "50000"}
    with http_client(300) as client:
        rows = request_with_retry(client, "GET", SODA.format(id=FORM477_AREA_ID), params=params).json()
    snap.records = parse_form477(rows)
    snap.notes.append("Historical deployment data (June 2021). Population counts summed over urban/rural and tribal/non-tribal parts of each state.")
    return snap


# --------------------------------------------------------------------------- CSRIC best practices (reference records)
NET_TYPES = ("cable", "internet_data", "satellite", "wireless", "wireline")
ROLES = ("service_provider", "network_operator", "equipment_supplier", "property_manager", "government", "public_safety")
_RETIRED = re.compile(r'^\s*"?retired"?\s*[-:–]\s*', re.I)


def _split(v: str | None) -> list[str]:
    return [x.strip() for x in (v or "").split(";") if x.strip()]


def _title(desc: str) -> str:
    first = re.split(r"(?<=[.!?])\s", desc, maxsplit=1)[0]
    return first if len(first) <= 140 else first[:137].rsplit(" ", 1)[0] + "…"


def parse_csric(rows: list[dict]) -> list[dict]:
    """Normalise CSRIC rows into reference records (pure; unit-tested). Text is kept verbatim."""
    out = []
    for r in rows:
        number, desc = (r.get("number") or "").strip(), (r.get("description") or "").strip()
        if not number or not desc:
            continue
        retired = bool(_RETIRED.match(desc))
        clean = _RETIRED.sub("", desc).strip() if retired else desc
        kws = _split(r.get("keywords"))
        out.append({
            "number": number, "title": _title(clean), "description": clean, "retired": retired,
            "category": kws[0] if kws else None, "keywords": kws,
            "network_types": _split(r.get("network_type_s")) or [t.replace("_", "/").title() for t in NET_TYPES if r.get(t) == "TRUE"],
            "industry_roles": _split(r.get("industry_role_s")) or [t.replace("_", " ").title() for t in ROLES if r.get(t) == "TRUE"],
            "public_safety_and_disaster": r.get("public_safety_and_disaster") == "TRUE",
            "reference": (r.get("reference") or "").strip() or None,
        })
    return sorted(out, key=lambda p: [int(x) if x.isdigit() else x for x in re.split(r"[-.]", p["number"])])


def fetch_csric() -> Snapshot:
    snap = Snapshot(dataset="fcc-csric-best-practices", adapter="fcc_csric", version_label=date.today().isoformat(),
                    retrieved_at=date.today(), source_urls=[SODA.format(id=CSRIC_ID)])
    rows: list[dict] = []
    limiter = RateLimiter(2)
    with http_client(120) as client:
        offset = 0
        while True:
            limiter.wait()
            page = request_with_retry(client, "GET", SODA.format(id=CSRIC_ID), params={"$limit": "1000", "$offset": str(offset), "$order": "number"}).json()
            rows += page
            if len(page) < 1000:
                break
            offset += 1000
    snap.extra["practices"] = parse_csric(rows)
    snap.notes.append("Voluntary best practices as published by the FCC. Practices the dataset marks as retired are kept and flagged.")
    return snap
