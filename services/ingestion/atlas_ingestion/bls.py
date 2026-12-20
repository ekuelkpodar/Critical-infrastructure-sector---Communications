"""BLS Public Data API v1 (keyless): employment, producer prices and consumer prices for communications."""
from __future__ import annotations

from datetime import date

from .core import ObservationRecord, Snapshot, http_client, request_with_retry

API = "https://api.bls.gov/publicAPI/v1/timeseries/data/"
# series id -> (metric, entity_type, entity_key, label, unit, scale)
SERIES = {
    "CES5051700001": ("employment", "industry", "naics:517", "Telecommunications", "employees", 1000),
    "CES5051600001": ("employment", "industry", "naics:516", "Broadcasting and content providers", "employees", 1000),
    "CES5051800001": ("employment", "industry", "naics:518", "Computing infrastructure providers, data processing, web hosting, and related services", "employees", 1000),
    "PCU517---517---": ("producer-price-index", "industry", "naics:517", "Telecommunications", "index", 1),
    "PCU517311517311": ("producer-price-index", "industry", "naics:517311", "Wired telecommunications carriers", "index", 1),
    "PCU517312517312": ("producer-price-index", "industry", "naics:517312", "Wireless telecommunications carriers (except satellite)", "index", 1),
    "PCU518210518210": ("producer-price-index", "industry", "naics:518210", "Data processing, hosting, and related services", "index", 1),
    "CUUR0000SEED": ("consumer-price-index", "service_category", "cpi:telephone-services", "Telephone services (CPI-U, U.S. city average)", "index", 1),
    "CUUR0000SEED03": ("consumer-price-index", "service_category", "cpi:wireless-telephone-services", "Wireless telephone services (CPI-U, U.S. city average)", "index", 1),
    "CUUR0000SEED04": ("consumer-price-index", "service_category", "cpi:residential-telephone-services", "Residential telephone services (CPI-U, U.S. city average)", "index", 1),
    "CUUR0000SEEE03": ("consumer-price-index", "service_category", "cpi:internet-services", "Internet services and electronic information providers (CPI-U, U.S. city average)", "index", 1),
    "CUUR0000SERA02": ("consumer-price-index", "service_category", "cpi:cable-satellite-tv", "Cable, satellite, and live streaming television service (CPI-U, U.S. city average)", "index", 1),
}


def parse_bls(payload: dict) -> tuple[list[ObservationRecord], list[str]]:
    records: list[ObservationRecord] = []
    notes: list[str] = [str(x) for x in payload.get("message", [])]
    for series in payload.get("Results", {}).get("series", []):
        sid = series["seriesID"]
        if sid not in SERIES:
            continue
        metric, etype, key, label, unit, scale = SERIES[sid]
        if not series.get("data"):
            notes.append(f"{sid}: no data returned")
        for d in series.get("data", []):
            if not d["period"].startswith("M") or d["period"] == "M13":
                continue
            raw = d["value"].strip()
            codes = [f.get("code") for f in d.get("footnotes", []) if f and f.get("code")]
            texts = [f.get("text", "") for f in d.get("footnotes", []) if f and f.get("text")]
            missing = raw in ("", "-")
            is_ces = sid.startswith("CES")
            records.append(ObservationRecord(
                metric=metric, entity_type=etype, entity_key=key, entity_label=label, region_code="US",
                period=f"{d['year']}-{d['period'][1:]}", period_type="month", unit=unit,
                value=None if missing else float(raw) * scale,
                suppression_status="not_available" if missing else "none",
                quality_flag=("; ".join(texts)[:60] or None) if codes else None,
                coverage=f"BLS series {sid}" + (", seasonally adjusted, all employees, NAICS 2022 basis" if is_ces else ", not seasonally adjusted"),
                verification_status="verified"))
    return records, notes


def fetch(start_year: int | None = None, end_year: int | None = None) -> Snapshot:
    end_year = end_year or date.today().year
    start_year = start_year or end_year - 9  # API v1 returns at most ten years per request
    snap = Snapshot(dataset="bls-communications-series", adapter="bls", version_label=date.today().isoformat(), retrieved_at=date.today(),
                    source_urls=[API + sid for sid in SERIES])
    with http_client(60) as client:
        r = request_with_retry(client, "POST", API, json={"seriesid": list(SERIES), "startyear": str(start_year), "endyear": str(end_year)})
        payload = r.json()
    if payload.get("status") != "REQUEST_SUCCEEDED":
        raise RuntimeError(f"BLS API did not succeed: {payload.get('status')} {payload.get('message')}")
    snap.records, snap.notes = parse_bls(payload)
    snap.notes.append("Employment (CES) converted from thousands to persons. Index series are stored as published.")
    return snap
