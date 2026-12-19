"""Ingestion adapters, registered per sector so the unified platform can select them with ATLAS_SECTOR."""
from __future__ import annotations

from collections.abc import Callable


def _communications() -> dict[str, Callable]:
    from . import acs, bls, cbp, fcc, openalex
    return {"cbp": cbp.fetch, "bls": bls.fetch, "acs": acs.fetch, "complaints": fcc.fetch_complaints,
            "form477": fcc.fetch_form477, "csric": fcc.fetch_csric, "openalex": openalex.fetch}


class _Registry(dict):
    """Lazy sector -> {adapter name -> fetch()} mapping. The Chemical adapters live in the Chemical Atlas repository."""

    def get(self, sector, default=None):  # type: ignore[override]
        loaders = {"communications": _communications}
        return loaders[sector]() if sector in loaders else default


ADAPTERS = _Registry()
