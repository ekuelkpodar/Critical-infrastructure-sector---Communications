"""The 16 U.S. critical infrastructure sectors and the per-sector configuration object.

Adding a sector to the platform means: add a SectorConfig, add seed files under data/seeds/<sector>/,
and (optionally) sector-specific adapters. Models, API routers and UI shells are shared.
"""
from __future__ import annotations

from dataclasses import dataclass

# (slug, name, Sector Risk Management Agency) as listed by CISA.
SECTORS: list[tuple[str, str, str]] = [
    ("chemical", "Chemical", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("commercial-facilities", "Commercial Facilities", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("communications", "Communications", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("critical-manufacturing", "Critical Manufacturing", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("dams", "Dams", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("defense-industrial-base", "Defense Industrial Base", "Department of Defense"),
    ("emergency-services", "Emergency Services", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("energy", "Energy", "Department of Energy"),
    ("financial-services", "Financial Services", "Department of the Treasury"),
    ("food-and-agriculture", "Food and Agriculture", "Department of Agriculture and Department of Health and Human Services"),
    ("government-services-and-facilities", "Government Services and Facilities", "General Services Administration and Federal Protective Service (DHS)"),
    ("healthcare-and-public-health", "Healthcare and Public Health", "Department of Health and Human Services"),
    ("information-technology", "Information Technology", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("nuclear", "Nuclear Reactors, Materials, and Waste", "Cybersecurity and Infrastructure Security Agency (DHS)"),
    ("transportation-systems", "Transportation Systems", "Department of Homeland Security and Department of Transportation"),
    ("water-and-wastewater", "Water and Wastewater Systems", "Environmental Protection Agency"),
]


@dataclass(frozen=True)
class SectorConfig:
    slug: str
    name: str
    number: int
    classification_roots: tuple[str, ...]   # roots in the statistical classification (NAICS)
    description: str


CHEMICAL = SectorConfig(
    slug="chemical",
    name="Chemical",
    number=1,
    classification_roots=("325",),
    description=(
        "The Chemical Sector manufactures, stores, uses and transports chemicals that other industries and "
        "everyday life depend on. NAICS 325 (Chemical Manufacturing) is its main statistical footprint, but the "
        "critical infrastructure sector is broader: it also includes distribution, storage, transport and end users "
        "that are classified elsewhere in official statistics."
    ),
)

COMMUNICATIONS = SectorConfig(
    slug="communications",
    name="Communications",
    number=3,
    classification_roots=("515", "516", "517", "518"),
    description=(
        "The Communications Sector provides the wireline, wireless, satellite, cable and broadcasting networks that "
        "carry voice, video and data for every other sector, including 911 and emergency alerting. NAICS 517 "
        "(Telecommunications) is its main statistical footprint, with broadcasting (515 under NAICS 2017, 516 under "
        "NAICS 2022) and computing infrastructure and data processing (518) alongside it. The critical infrastructure "
        "sector is broader than these codes: it also depends on equipment manufacturing, network construction, "
        "undersea cables, Internet exchange points, spectrum and electric power that official statistics classify "
        "elsewhere. The Sector Risk Management Agency is CISA."
    ),
)

# Every sector implemented so far. The unified platform selects one with ATLAS_SECTOR; the schema,
# workflow, disclosure layer, graph builder, search and UI kit are shared by all of them.
SECTOR_CONFIGS: dict[str, SectorConfig] = {CHEMICAL.slug: CHEMICAL, COMMUNICATIONS.slug: COMMUNICATIONS}


def sector_number(slug: str) -> int:
    """Position of a sector in the CISA list (1-16); Communications is Sector 03."""
    return next(i for i, (s, _, _) in enumerate(SECTORS, start=1) if s == slug)
