"""American Community Survey table B28002 (Presence and Types of Internet Subscriptions in Household).

Keyless source: the ACS 1-year table-based Summary File on www2.census.gov (pipe-delimited, one file per
table, estimates and 90% margins of error). Only the nation and state rows (GEO_ID prefixes 0100000US and
0400000US) are read; every finer geography in the file is ignored and never stored.

Before parsing, the adapter checks the line labels in that year's published table shells, so a change to the
table's structure fails loudly instead of silently mislabelling a number.

Shares (percent of households) are *derived* by this platform as estimate / total households. They are stored
as separate metrics with the derivation stated, and carry no margin of error (the Census Bureau does not
publish one for these ratios; computing an approximate one is left to the user with the published MOEs).
"""
from __future__ import annotations

import csv
import io
from datetime import date

from sector_core.settings import get_settings

from .core import ObservationRecord, Snapshot, download, http_client, sha256_file
from .regions import STATE_FIPS

DATA = "https://www2.census.gov/programs-surveys/acs/summary_file/{y}/table-based-SF/data/1YRData/acsdt1y{y}-b28002.dat"
SHELLS = "https://www2.census.gov/programs-surveys/acs/summary_file/{y}/table-based-SF/documentation/ACS{y}1YR_Table_Shells.txt"
# 2020 1-year estimates were released only as experimental tables, so the series starts in 2021.
YEARS = (2021, 2022, 2023, 2024, 2025)

# line -> (metric slug, entity key, label as published in the table shell)
LINES = {
    "001": ("households-total", "acs:households", "Total:"),
    "002": ("households-internet-subscription", "acs:internet-subscription", "With an Internet subscription"),
    "004": ("households-broadband-any", "acs:broadband-any", "Broadband of any type"),
    "005": ("households-cellular-data", "acs:cellular-data", "Cellular data plan"),
    "006": ("households-cellular-only", "acs:cellular-only", "Cellular data plan with no other type of Internet subscription"),
    "007": ("households-fixed-broadband", "acs:fixed-broadband", "Broadband such as cable, fiber optic or DSL"),
    "009": ("households-satellite", "acs:satellite", "Satellite Internet service"),
    "012": ("households-access-without-subscription", "acs:without-subscription", "Internet access without a subscription"),
    "013": ("households-no-internet", "acs:no-internet", "No Internet access"),
}
# Derived shares: metric -> numerator line.
SHARES = {
    "share-households-broadband": "004",
    "share-households-fixed-broadband": "007",
    "share-households-cellular-only": "006",
    "share-households-satellite": "009",
    "share-households-no-internet": "013",
}


class TableChanged(RuntimeError):
    pass


def check_shells(text: str) -> None:
    """Raise if the B28002 line labels differ from what this adapter maps (pure; unit-tested)."""
    labels = {}
    for row in csv.DictReader(io.StringIO(text), delimiter="|"):
        if row.get("Table ID") == "B28002":
            labels[row["Unique ID"].split("_")[-1]] = row["Label"].strip()
    for line, (_, _, expected) in LINES.items():
        if labels.get(line) != expected:
            raise TableChanged(f"B28002 line {line}: expected {expected!r}, table shell says {labels.get(line)!r}")


def _region(geo_id: str) -> str | None:
    if geo_id == "0100000US":
        return "US"
    if geo_id.startswith("0400000US"):
        fips = geo_id[-2:]
        return fips if fips in STATE_FIPS else None   # Puerto Rico (72) is outside the state set used by the atlas
    return None


def parse_b28002(text: str, year: int) -> list[ObservationRecord]:
    """Parse one B28002 summary-file table into nation/state observations (pure function; unit-tested)."""
    out: list[ObservationRecord] = []
    cov = f"ACS {year} 1-year estimates, table B28002, households"
    for row in csv.DictReader(io.StringIO(text), delimiter="|"):
        region = _region(row["GEO_ID"].strip())
        if region is None:
            continue
        est: dict[str, float | None] = {}
        for line, (metric, key, label) in LINES.items():
            raw, moe = (row.get(f"B28002_E{line}") or "").strip(), (row.get(f"B28002_M{line}") or "").strip()
            value = float(raw) if raw not in ("", "-", "N", "null") else None
            est[line] = value
            out.append(ObservationRecord(
                metric=metric, entity_type="household_service", entity_key=key, entity_label=label.rstrip(":"),
                region_code=region, period=str(year), unit="households", value=value,
                suppression_status="none" if value is not None else "not_available",
                quality_flag=f"90% MOE ±{int(float(moe)):,}" if moe not in ("", "-", "N", "null") and value is not None else None,
                coverage=cov, note="Sample-based estimate; compare years and states only with the margins of error in mind."))
        total = est.get("001")
        for metric, line in SHARES.items():
            num = est.get(line)
            ok = total not in (None, 0) and num is not None
            out.append(ObservationRecord(
                metric=metric, entity_type="household_service", entity_key=LINES[line][1], entity_label=LINES[line][2],
                region_code=region, period=str(year), unit="percent",
                value=round(100 * num / total, 2) if ok else None,
                suppression_status="none" if ok else "not_available", coverage=cov,
                note=f"Derived by the Atlas: B28002 line {int(line)} divided by line 1 (total households). No published margin of error.",
                verification_status="derived"))
    return out


def fetch(years: tuple[int, ...] = YEARS) -> Snapshot:
    raw = get_settings().raw_dir / "acs"
    snap = Snapshot(dataset="acs-internet-subscriptions", adapter="acs", version_label=date.today().isoformat(), retrieved_at=date.today())
    with http_client() as client:
        for y in years:
            shells = download(client, SHELLS.format(y=y), raw / f"shells{y}.txt")
            check_shells(shells.read_text(encoding="utf-8-sig", errors="replace"))
            path = download(client, DATA.format(y=y), raw / f"b28002_{y}.dat")
            snap.source_urls += [DATA.format(y=y), SHELLS.format(y=y)]
            snap.raw_checksums[path.name] = sha256_file(path)
            snap.records.extend(parse_b28002(path.read_text(encoding="utf-8-sig", errors="replace"), y))
    snap.notes.append("Nation and state rows only; all finer geographies in the summary file were discarded. Line labels verified against each year's table shells.")
    snap.notes.append("Shares are derived (estimate / total households) and flagged 'derived'; counts keep the published 90% margin of error in quality_flag.")
    return snap
