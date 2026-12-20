"""OpenAlex works metadata for the Research Intelligence module (communications-sector themes)."""
from __future__ import annotations

from datetime import date

from sector_core.settings import get_settings

from .core import RateLimiter, Snapshot, http_client, request_with_retry

API = "https://api.openalex.org/works"
# Boolean title-and-abstract searches with quoted phrases (plain multi-word searches matched too loosely).
QUERIES = {
    "Network resilience": '("telecommunication network" OR "communication network") AND (resilience OR survivability)',
    "Routing security": '"BGP" AND (hijack OR security OR RPKI)',
    "5G security": '"5G" AND (security OR privacy) AND network',
    "Signaling security": '("SS7" OR "Diameter" OR "signaling") AND "mobile network" AND security',
    "Emergency communications": '("emergency communication" OR "public safety communication" OR "disaster communication")',
    "Satellite communications": '"satellite" AND ("communication network" OR "satellite network") AND (security OR resilience)',
    "Undersea cables": '("submarine cable" OR "undersea cable" OR "subsea cable")',
    "Broadband and the digital divide": '"digital divide" AND broadband',
    "Infrastructure interdependencies": '"critical infrastructure" AND (interdependency OR interdependencies) AND (telecommunication OR communication)',
    "Spectrum management": '("spectrum sharing" OR "dynamic spectrum access") AND (wireless OR radio)',
}
FIELDS = "id,doi,title,publication_year,cited_by_count,primary_location,authorships,open_access,topics,type"


def parse_work(w: dict, theme: str, query: str) -> dict | None:
    if not w.get("title") or not w.get("id"):
        return None
    loc = w.get("primary_location") or {}
    return {
        "openalex_id": w["id"].rsplit("/", 1)[-1], "doi": w.get("doi"), "title": w["title"], "year": w.get("publication_year"),
        "venue": ((loc.get("source") or {}).get("display_name")), "cited_by_count": w.get("cited_by_count"),
        "authors": [a["author"]["display_name"] for a in (w.get("authorships") or [])[:8] if a.get("author", {}).get("display_name")],
        "topics": [t["display_name"] for t in (w.get("topics") or [])[:3]],
        "is_open_access": (w.get("open_access") or {}).get("is_oa"),
        "url": w.get("doi") or w["id"], "theme": theme, "query": query,
    }


def fetch(per_query: int = 15) -> Snapshot:
    snap = Snapshot(dataset="openalex-communications-works", adapter="openalex", version_label=date.today().isoformat(),
                    retrieved_at=date.today(), source_urls=[API])
    key = get_settings().openalex_api_key
    limiter = RateLimiter(2)
    works: dict[str, dict] = {}
    with http_client(60) as client:
        for theme, q in QUERIES.items():
            limiter.wait()
            params = {"per-page": per_query, "select": FIELDS, "sort": "cited_by_count:desc",
                      "filter": f"title_and_abstract.search:{q},type:article|review|book-chapter,from_publication_date:2005-01-01"}
            if key:
                params["api_key"] = key
            try:
                data = request_with_retry(client, "GET", API, params=params, retries=2).json()
            except Exception as exc:  # budget exhausted or network issue: keep what we have, record the gap
                snap.notes.append(f"{theme}: request failed ({type(exc).__name__})")
                continue
            for w in data.get("results", []):
                rec = parse_work(w, theme, q)
                if rec and rec["openalex_id"] not in works:
                    works[rec["openalex_id"]] = rec
    snap.extra["works"] = list(works.values())
    snap.notes.append("Ranked by citation count within each fixed query; inclusion is automated and not an endorsement.")
    return snap
