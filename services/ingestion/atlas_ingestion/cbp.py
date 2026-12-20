"""Census County Business Patterns: communications industries by state, from the official bulk "complete" files.

The Census Data API now requires a key, so this adapter uses the keyless bulk downloads instead.

Classification vintages matter here. CBP 2017-2023 are tabulated on NAICS 2017 (checked in the files). NAICS
2022 moved broadcasting from 515 to 516 and renumbered the carrier industries (5173 -> 5171, 517311 -> 517111,
517312 -> 517112, 5179 -> 5178). When CBP adopts NAICS 2022 each code is stored under its own key with its own
vintage in the coverage note; codes from different vintages are never merged into one series.
"""
from __future__ import annotations

import csv
import io
import zipfile
from datetime import date

from sector_core.settings import get_settings

from .core import ObservationRecord, Snapshot, download, http_client, sha256_file
from .regions import STATE_FIPS

BASE = "https://www2.census.gov/programs-surveys/cbp/datasets/{year}/cbp{yy}{geo}.zip"
# Verified by reading the files: the 2017-2023 complete files all use NAICS 2017 codes (515, 5173, 5179 ...).
# Later years are expected to move to NAICS 2022; the parser then switches code lists.
NAICS_VINTAGE = {y: "NAICS 2017" for y in range(2017, 2024)}
# Codes extracted per vintage (code -> title as published in that vintage).
INDUSTRIES_BY_VINTAGE: dict[str, dict[str, str]] = {
    "NAICS 2017": {
        "515": "Broadcasting (except Internet)",
        "5151": "Radio and television broadcasting",
        "5152": "Cable and other subscription programming",
        "517": "Telecommunications",
        "5173": "Wired and wireless telecommunications carriers",
        "5174": "Satellite telecommunications",
        "5179": "Other telecommunications",
        "517311": "Wired telecommunications carriers",
        "517312": "Wireless telecommunications carriers (except satellite)",
        "518": "Data processing, hosting, and related services",
    },
    "NAICS 2022": {
        "516": "Broadcasting and content providers",
        "517": "Telecommunications",
        "5171": "Wired and wireless telecommunications (except satellite)",
        "5174": "Satellite telecommunications",
        "5178": "All other telecommunications",
        "517111": "Wired telecommunications carriers",
        "517112": "Wireless telecommunications carriers (except satellite)",
        "518": "Computing infrastructure providers, data processing, web hosting, and related services",
    },
}
# Hook for codes whose meaning changes between vintages while the number stays the same: such a code would get a
# vintage-qualified key so it can never be charted as one series. None of the extracted codes needs it today
# (NAICS 2017 5173 became NAICS 2022 5171; the numbers differ).
KEY_OVERRIDES: dict[tuple[str, str], str] = {}
INDUSTRIES = {code: title for vintage in INDUSTRIES_BY_VINTAGE.values() for code, title in vintage.items()}
NOISE = {"G": "noise infusion under 2%", "H": "noise infusion 2% to under 5%", "J": "noise infusion 5% or more",
         "D": "withheld by source", "S": "withheld by source (quality)", "N": "not available"}


def _clean(code: str) -> str:
    return code.replace("/", "").replace("-", "").strip()


def parse_cbp(text: str, year: int, national: bool) -> list[ObservationRecord]:
    """Parse one CBP complete file into observation records (pure function; unit-tested)."""
    reader = csv.DictReader(io.StringIO(text))
    reader.fieldnames = [f.lower() for f in (reader.fieldnames or [])]
    vintage = NAICS_VINTAGE.get(year, "NAICS 2022")
    industries = INDUSTRIES_BY_VINTAGE[vintage]
    cov = f"County Business Patterns {year}, {vintage} basis, all legal forms of organization"
    out: list[ObservationRecord] = []
    present: set[tuple[str, str]] = set()
    for row in reader:
        code = _clean(row["naics"])
        if code not in industries or row.get("lfo", "-") != "-":
            continue
        region = "US" if national else row["fipstate"].zfill(2)
        if region != "US" and region not in STATE_FIPS:
            continue
        present.add((region, code))
        common = dict(entity_type="industry", entity_key=f"naics:{KEY_OVERRIDES.get((vintage, code), code)}", entity_label=industries[code],
                      region_code=region, period=str(year), coverage=cov)

        def flag(col: str) -> str | None:
            f = (row.get(col) or "").strip()
            return f"{f}: {NOISE.get(f, 'source flag')}" if f else None

        def num(col: str) -> float | None:
            v = (row.get(col) or "").strip()
            return float(v) if v not in ("", "N", "D") else None

        out.append(ObservationRecord(metric="establishments", value=num("est"), unit="establishments", **common))
        for metric, col, fcol, unit, scale in (("employment", "emp", "emp_nf", "employees", 1), ("annual-payroll", "ap", "ap_nf", "USD", 1000)):
            f = (row.get(fcol) or "").strip()
            v = num(col)
            withheld = f in ("D", "S") or v is None or (v == 0 and f in ("D", "S", "N"))
            out.append(ObservationRecord(
                metric=metric, unit=unit, quality_flag=flag(fcol),
                value=None if withheld else v * scale,
                suppression_status="suppressed_by_source" if withheld else "none", **common))
    if not national:
        # CBP omits cells with fewer than three establishments. Record them as suppressed - never as zero.
        for fips in STATE_FIPS:
            for code, label in industries.items():
                if (fips, code) not in present:
                    for metric, unit in (("establishments", "establishments"), ("employment", "employees"), ("annual-payroll", "USD")):
                        out.append(ObservationRecord(
                            metric=metric, unit=unit, entity_type="industry", entity_key=f"naics:{KEY_OVERRIDES.get((vintage, code), code)}", entity_label=label,
                            region_code=fips, period=str(year), value=None, suppression_status="suppressed_by_source",
                            note="No row published for this state and industry: either no establishments or fewer than three (withheld by Census). The file does not distinguish the two.",
                            coverage=cov))
    return out


def fetch(years: tuple[int, ...] = (2017, 2018, 2019, 2020, 2021, 2022, 2023)) -> Snapshot:
    raw = get_settings().raw_dir / "cbp"
    snap = Snapshot(dataset="census-cbp-communications", adapter="cbp", version_label=date.today().isoformat(), retrieved_at=date.today())
    with http_client() as client:
        for year in years:
            for geo, national in (("us", True), ("st", False)):
                url = BASE.format(year=year, yy=str(year)[2:], geo=geo)
                path = download(client, url, raw / f"cbp{year}{geo}.zip")
                snap.source_urls.append(url)
                snap.raw_checksums[path.name] = sha256_file(path)
                with zipfile.ZipFile(path) as zf:
                    text = zf.read(zf.namelist()[0]).decode("latin-1")
                snap.records.extend(parse_cbp(text, year, national))
    snap.notes.append("Extracted broadcasting (515), telecommunications (517) and its industry groups and carrier industries, and 518. "
                      "Payroll converted from $1,000 to dollars. All years 2017-2023 are on a NAICS 2017 basis.")
    return snap
