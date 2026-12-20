"""Synthetic, educational resilience models.

Every model here runs on fictional, abstract communications systems. Nothing references a real network,
site, company, cable or location, and no model searches for "best" things to disrupt: disruptions are
exogenous random events, and the only levers offered to the user are defensive (backup power, refuelling,
capacity, public messaging, route diversity, mutual aid and staffing).
"""
from __future__ import annotations

import math
from typing import Any

import networkx as nx
import numpy as np
import simpy
from pydantic import BaseModel, Field


def _band(a: np.ndarray) -> dict[str, list[float]]:
    """Percentile band across runs (axis 0) for each time step."""
    p5, p50, p95 = np.percentile(a, [5, 50, 95], axis=0)
    return {"p5": np.round(p5, 2).tolist(), "p50": np.round(p50, 2).tolist(), "p95": np.round(p95, 2).tolist(),
            "mean": np.round(a.mean(axis=0), 2).tolist()}


def _stat(a: np.ndarray, digits: int = 3) -> dict[str, float]:
    return {"mean": round(float(a.mean()), digits), "p5": round(float(np.percentile(a, 5)), digits),
            "p95": round(float(np.percentile(a, 95)), digits)}


# --------------------------------------------------------------------------- 1. Monte Carlo backup power
class BackupPowerParams(BaseModel):
    horizon_hours: int = Field(120, ge=24, le=336, title="Horizon (hours)")
    runs: int = Field(300, ge=50, le=2000, title="Monte Carlo runs")
    sites: int = Field(40, ge=10, le=120, title="Fictional sites in the cluster")
    outage_hours_mean: float = Field(36, ge=1, le=240, title="Average commercial power outage (hours)")
    outage_spread: float = Field(0.6, ge=0.1, le=1.5, title="Uncertainty in outage length (lognormal sigma)")
    battery_hours: float = Field(4, ge=0, le=24, title="Battery reserve per site (hours)")
    generator_share: float = Field(0.4, ge=0, le=1, title="Share of sites with a fixed generator")
    fuel_hours: float = Field(48, ge=4, le=168, title="Generator fuel on site (hours)")
    refuel_visits_per_day: float = Field(8, ge=0, le=60, title="Refuelling visits possible per day")
    portable_generators: int = Field(4, ge=0, le=40, title="Portable generators that can be deployed")
    mobilisation_hours: float = Field(12, ge=1, le=72, title="Time to mobilise portable generators (hours)")


def backup_power(p: BackupPowerParams, seed: int) -> dict[str, Any]:
    """Share of fictional sites in service while commercial power is out. Hourly steps, vectorised across runs and sites."""
    rng = np.random.default_rng(seed)
    n, S, T = p.runs, p.sites, p.horizon_hours
    mu = math.log(p.outage_hours_mean) - p.outage_spread**2 / 2
    region = rng.lognormal(mu, p.outage_spread, size=(n, 1))
    restore = np.maximum(1.0, region * rng.uniform(0.6, 1.4, size=(n, S)))     # site-by-site restoration of commercial power
    has_gen = rng.random((n, S)) < p.generator_share
    battery = np.full((n, S), float(p.battery_hours))
    fuel = np.where(has_gen, float(p.fuel_hours), 0.0)
    portable = np.zeros((n, S), dtype=bool)
    visits_per_hour = p.refuel_visits_per_day / 24.0
    visit_credit = np.zeros(n)
    up_hist = np.empty((n, T))
    for t in range(T):
        grid = t >= restore
        gen_running = ~grid & has_gen & (fuel > 0)
        fuel = np.where(gen_running, fuel - 1.0, fuel)
        on_battery = ~grid & ~gen_running & ~portable & (battery > 0)
        battery = np.where(on_battery, battery - 1.0, np.where(grid, np.minimum(p.battery_hours, battery + 0.5), battery))
        up = grid | gen_running | portable | on_battery
        # Refuelling: each run has a budget of visits; the lowest-fuel generator sites still without grid power go first.
        visit_credit += visits_per_hour
        k = np.floor(visit_credit).astype(int)
        visit_credit -= k
        if k.max() > 0:
            need = np.where(has_gen & ~grid, fuel, np.inf)
            order = np.argsort(need, axis=1)
            rank = np.empty_like(order)
            np.put_along_axis(rank, order, np.arange(S)[None, :].repeat(n, 0), axis=1)
            chosen = (rank < k[:, None]) & np.isfinite(need)
            fuel = np.where(chosen, float(p.fuel_hours), fuel)
        # Portable generators arrive after mobilisation and go to sites that are down.
        if t >= p.mobilisation_hours and p.portable_generators:
            portable &= ~grid
            free = p.portable_generators - portable.sum(axis=1)
            down = ~up & ~grid
            rank_down = np.cumsum(down, axis=1)
            portable |= down & (rank_down <= free[:, None])
            up = up | portable
        up_hist[:, t] = up.mean(axis=1)
    avail = up_hist.mean(axis=1)
    min_up = up_hist.min(axis=1)
    return {
        "time": list(range(T)),
        "time_label": "Hour",
        "series": {"share_of_sites_in_service": _band(up_hist * 100)},
        "summary": {
            "site_availability_pct": _stat(avail * 100, 2),
            "lowest_share_in_service_pct": _stat(min_up * 100, 1),
            "probability_some_site_goes_dark": round(float((min_up < 1).mean()), 3),
            "commercial_outage_hours": _stat(region[:, 0], 1),
        },
        "headline": {"label": "Average share of sites in service over the event", "value": round(float(avail.mean()) * 100, 1), "unit": "%"},
        "units": "percent of fictional sites in service",
    }


# --------------------------------------------------------------------------- 2. System dynamics: call surge and retries
class TrafficSurgeParams(BaseModel):
    horizon_hours: int = Field(48, ge=12, le=168, title="Horizon (hours)")
    surge_multiplier: float = Field(4, ge=1, le=12, title="Peak demand after the event (x normal)")
    surge_decay_hours: float = Field(6, ge=1, le=48, title="Time for the surge to fade (hours)")
    event_hour: int = Field(4, ge=1, le=48, title="Hour of the event")
    capacity_margin: float = Field(0.3, ge=0, le=3, title="Capacity above normal busy-hour demand (share)")
    retry_share: float = Field(0.6, ge=0, le=0.95, title="Share of blocked attempts that are retried")
    retry_delay_hours: float = Field(0.25, ge=0.05, le=4, title="Average time before a retry (hours)")
    text_shift: float = Field(0.2, ge=0, le=0.8, title="Share of demand shifted to text and data by public messaging")
    temporary_capacity: float = Field(0.5, ge=0, le=3, title="Temporary capacity that can be added (share of normal)")
    deployment_hours: float = Field(12, ge=1, le=72, title="Time to deploy temporary capacity (hours)")


def traffic_surge(p: TrafficSurgeParams, seed: int) -> dict[str, Any]:
    dt, base = 0.05, 100.0
    steps = int(p.horizon_hours / dt)
    retrying = 0.0
    t_out, offered_out, carried_out, blocked_out, retry_out = [], [], [], [], []
    blocked_total = offered_total = 0.0
    peak_block = 0.0
    every = int(round(0.25 / dt))
    for i in range(steps):
        t = i * dt
        since = t - p.event_hour
        surge = (p.surge_multiplier - 1) * math.exp(-since / p.surge_decay_hours) if since >= 0 else 0.0
        fresh = base * (1 + surge * (1 - p.text_shift))
        capacity = base * (1 + p.capacity_margin) + (base * p.temporary_capacity if since >= p.deployment_hours else 0.0)
        returning = retrying / p.retry_delay_hours
        offered = fresh + returning
        carried = min(offered, capacity)
        blocked = offered - carried
        retrying += (blocked * p.retry_share - returning) * dt
        blocked_total += blocked * dt
        offered_total += offered * dt
        share = blocked / offered if offered else 0.0
        peak_block = max(peak_block, share)
        if i % every == 0:
            t_out.append(round(t, 2)); offered_out.append(round(offered, 2)); carried_out.append(round(carried, 2))
            blocked_out.append(round(share * 100, 2)); retry_out.append(round(returning, 2))
    return {
        "time": t_out,
        "time_label": "Hour",
        "series": {"offered_attempts": {"mean": offered_out}, "carried_attempts": {"mean": carried_out},
                   "blocked_share_pct": {"mean": blocked_out}, "retry_attempts": {"mean": retry_out}},
        "summary": {
            "peak_blocked_share_pct": round(peak_block * 100, 1),
            "attempts_blocked_share_pct": round(blocked_total / offered_total * 100, 2) if offered_total else 0.0,
            "peak_offered_vs_normal": round(max(offered_out) / base, 2),
            "hours_above_5pct_blocking": round(sum(1 for b in blocked_out if b > 5) * 0.25, 2),
        },
        "headline": {"label": "Peak share of call attempts blocked", "value": round(peak_block * 100, 1), "unit": "%"},
        "units": "abstract attempts per hour (normal busy hour = 100)",
        "deterministic": True,
    }


# --------------------------------------------------------------------------- 3. Network redundancy
class NetworkRedundancyParams(BaseModel):
    suppliers: int = Field(3, ge=2, le=8, title="Fictional core sites")
    plants: int = Field(6, ge=2, le=10, title="Fictional aggregation hubs")
    hubs: int = Field(8, ge=2, le=12, title="Fictional access offices")
    customers: int = Field(20, ge=4, le=40, title="Fictional service areas")
    redundancy: float = Field(0.3, ge=0, le=1, title="Route diversity (probability of an extra diverse link per node)")
    trials: int = Field(200, ge=50, le=1000, title="Random trials per failure level")


def _layered_network(rng: np.random.Generator, p: NetworkRedundancyParams, extra: float) -> nx.DiGraph:
    g = nx.DiGraph()
    layers = [("S", "Core site", p.suppliers), ("P", "Aggregation hub", p.plants), ("H", "Access office", p.hubs), ("C", "Service area", p.customers)]
    names: list[list[str]] = []
    for li, (prefix, label, count) in enumerate(layers):
        row = [f"{prefix}{i + 1}" for i in range(count)]
        names.append(row)
        for i, nid in enumerate(row):
            g.add_node(nid, layer=li, label=f"{label} {i + 1}")
    for li in range(1, 4):
        for nid in names[li]:
            upstream = names[li - 1]
            first = upstream[int(rng.integers(len(upstream)))]
            g.add_edge(first, nid, base=True)
            for other in upstream:
                if other != first and rng.random() < extra / max(1, len(upstream) - 1) * 2:
                    g.add_edge(other, nid, base=False)
    for li in range(3):  # every upstream node feeds at least one downstream node
        for nid in names[li]:
            if g.out_degree(nid) == 0:
                g.add_edge(nid, names[li + 1][int(rng.integers(len(names[li + 1])))], base=True)
    return g


def _served_curve(rng: np.random.Generator, g: nx.DiGraph, fractions: np.ndarray, trials: int) -> np.ndarray:
    edges = list(g.edges())
    suppliers = [n for n, d in g.nodes(data=True) if d["layer"] == 0]
    customers = [n for n, d in g.nodes(data=True) if d["layer"] == 3]
    out = np.empty((trials, len(fractions)))
    for fi, f in enumerate(fractions):
        k = int(round(f * len(edges)))
        for tr in range(trials):
            keep = np.ones(len(edges), dtype=bool)
            if k:
                keep[rng.choice(len(edges), size=k, replace=False)] = False  # random, independent interruptions
            h = nx.DiGraph()
            h.add_nodes_from(g.nodes())
            h.add_edges_from(e for e, kp in zip(edges, keep) if kp)
            reach: set[str] = set()
            for s in suppliers:
                reach |= nx.descendants(h, s)
            out[tr, fi] = sum(c in reach for c in customers) / len(customers)
    return out


def network_redundancy(p: NetworkRedundancyParams, seed: int) -> dict[str, Any]:
    rng = np.random.default_rng(seed)
    base = _layered_network(np.random.default_rng(seed), p, 0.0)
    redundant = _layered_network(np.random.default_rng(seed), p, p.redundancy)  # same seed: same backbone
    fractions = np.round(np.linspace(0, 0.6, 13), 2)
    cb = _served_curve(rng, base, fractions, p.trials)
    cr = _served_curve(rng, redundant, fractions, p.trials)
    at30 = int(np.argmin(np.abs(fractions - 0.3)))
    return {
        "time": fractions.tolist(),
        "time_label": "Share of links cut at random",
        "series": {"baseline": _band(cb), "with_redundancy": _band(cr)},
        "network": {
            "nodes": [{"id": n, "label": d["label"], "layer": d["layer"]} for n, d in redundant.nodes(data=True)],
            "edges": [{"source": a, "target": b, "added": not d["base"]} for a, b, d in redundant.edges(data=True)],
        },
        "summary": {
            "links_baseline": base.number_of_edges(), "links_with_redundancy": redundant.number_of_edges(),
            "areas_connected_at_30pct_baseline": _stat(cb[:, at30]), "areas_connected_at_30pct_with_redundancy": _stat(cr[:, at30]),
            "improvement_at_30pct_points": round(float((cr[:, at30].mean() - cb[:, at30].mean()) * 100), 1),
        },
        "headline": {"label": "Service areas still connected when 30% of links are cut (with diverse routes)", "value": round(float(cr[:, at30].mean()) * 100, 1), "unit": "%"},
        "units": "share of fictional service areas with at least one remaining path to a core site",
    }


# --------------------------------------------------------------------------- 4. Discrete-event backlog recovery
class RecoveryQueueParams(BaseModel):
    horizon_days: int = Field(30, ge=10, le=90, title="Horizon (days)")
    orders_per_day: float = Field(20, ge=1, le=100, title="Trouble tickets per day")
    crews: int = Field(3, ge=1, le=12, title="Field repair crews")
    process_hours: float = Field(3.0, ge=0.25, le=24, title="Average repair time per ticket (hours)")
    outage_start_day: int = Field(5, ge=1, le=60, title="Storm arrives on day")
    outage_days: float = Field(3, ge=0, le=30, title="Days crews cannot work safely")
    workforce_availability: float = Field(1.0, ge=0.3, le=1, title="Crew availability after the storm (share)")
    surge_crews: int = Field(0, ge=0, le=6, title="Mutual-aid crews added during restoration")
    replications: int = Field(30, ge=10, le=200, title="Replications")


def _queue_once(p: RecoveryQueueParams, rng: np.random.Generator) -> tuple[np.ndarray, list[float]]:
    env = simpy.Environment()
    horizon = p.horizon_days * 24.0
    out_start, out_end = p.outage_start_day * 24.0, (p.outage_start_day + p.outage_days) * 24.0
    crews_after = max(1, int(round(p.crews * p.workforce_availability)) + p.surge_crews)
    capacity = max(p.crews, crews_after)
    res = simpy.PriorityResource(env, capacity=capacity)
    backlog = np.zeros(p.horizon_days * 4)  # sampled every six hours
    waits: list[float] = []
    state = {"queue": 0}

    def blocker(start: float, end: float):
        """Occupies one crew slot between start and end (models unavailable capacity)."""
        yield env.timeout(start)
        with res.request(priority=-1) as req:
            yield req
            yield env.timeout(max(0.0, end - env.now))

    for _ in range(capacity):  # outage: every slot is blocked
        if p.outage_days > 0:
            env.process(blocker(out_start, out_end))
    for _ in range(capacity - p.crews):  # before the outage only the normal crews work
        env.process(blocker(0.0, out_start))
    for _ in range(capacity - crews_after):  # after the outage reduced staffing may apply
        env.process(blocker(out_end, horizon))

    def order():
        arrived = env.now
        state["queue"] += 1
        with res.request(priority=0) as req:
            yield req
            waits.append(env.now - arrived)
            yield env.timeout(rng.exponential(p.process_hours))
        state["queue"] -= 1

    def arrivals():
        while True:
            yield env.timeout(rng.exponential(24.0 / p.orders_per_day))
            env.process(order())

    def sampler():
        for i in range(len(backlog)):
            backlog[i] = state["queue"]
            yield env.timeout(6.0)

    env.process(arrivals())
    env.process(sampler())
    env.run(until=horizon)
    return backlog, waits


def recovery_queue(p: RecoveryQueueParams, seed: int) -> dict[str, Any]:
    rng = np.random.default_rng(seed)
    runs, all_waits, clear_days = [], [], []
    end_idx = int((p.outage_start_day + p.outage_days) * 4)
    for _ in range(p.replications):
        backlog, waits = _queue_once(p, rng)
        runs.append(backlog)
        all_waits.extend(waits)
        normal = max(1.0, float(np.percentile(backlog[: max(1, p.outage_start_day * 4)], 90)))
        after = np.nonzero(backlog[end_idx:] <= normal)[0]
        clear_days.append(after[0] / 4 if len(after) else float("nan"))
    arr = np.array(runs)
    waits_a = np.array(all_waits) if all_waits else np.zeros(1)
    clear = np.array(clear_days)
    cleared = clear[~np.isnan(clear)]
    utilisation = p.orders_per_day * p.process_hours / (24.0 * p.crews)
    return {
        "time": [round(i / 4, 2) for i in range(arr.shape[1])],
        "time_label": "Day",
        "series": {"backlog": _band(arr)},
        "summary": {
            "average_wait_hours": round(float(waits_a.mean()), 2), "p95_wait_hours": round(float(np.percentile(waits_a, 95)), 2),
            "peak_backlog": _stat(arr.max(axis=1), 1),
            "days_to_clear_backlog_after_storm": _stat(cleared, 2) if len(cleared) else None,
            "share_of_replications_cleared_within_horizon": round(len(cleared) / len(clear), 3),
            "normal_utilisation": round(utilisation, 2),
        },
        "headline": {"label": "Average days to clear the repair backlog after the storm",
                     "value": round(float(cleared.mean()), 1) if len(cleared) else None, "unit": "days"},
        "units": "trouble tickets open (waiting or in repair)",
    }


# --------------------------------------------------------------------------- registry and helpers
MODELS: dict[str, tuple[type[BaseModel], Any]] = {
    "backup-power": (BackupPowerParams, backup_power),
    "traffic-surge": (TrafficSurgeParams, traffic_surge),
    "network-redundancy": (NetworkRedundancyParams, network_redundancy),
    "restoration-queue": (RecoveryQueueParams, recovery_queue),
}
# Parameters that are defensive levers (highlighted in the UI and varied by the sensitivity analysis).
LEVERS = {
    "backup-power": ["battery_hours", "generator_share", "fuel_hours", "refuel_visits_per_day", "portable_generators", "mobilisation_hours"],
    "traffic-surge": ["capacity_margin", "text_shift", "temporary_capacity", "deployment_hours"],
    "network-redundancy": ["redundancy"],
    "restoration-queue": ["surge_crews", "workforce_availability", "crews"],
}


def parameter_schema(slug: str) -> list[dict[str, Any]]:
    cls, _ = MODELS[slug]
    out = []
    for name, f in cls.model_fields.items():
        meta = {type(x).__name__: x for x in f.metadata}
        lo = getattr(meta.get("Ge"), "ge", None)
        hi = getattr(meta.get("Le"), "le", None)
        is_int = f.annotation is int
        out.append({"name": name, "title": f.title or name, "type": "integer" if is_int else "number", "default": f.default,
                    "min": lo, "max": hi, "step": 1 if is_int else (0.01 if (hi is not None and hi <= 1) else 0.5),
                    "lever": name in LEVERS.get(slug, [])})
    return out


def run_model(slug: str, params: dict[str, Any], seed: int) -> dict[str, Any]:
    if slug not in MODELS:
        raise KeyError(slug)
    cls, fn = MODELS[slug]
    p = cls(**params)
    result = fn(p, int(seed))
    result.update({"model": slug, "seed": int(seed), "params": p.model_dump(), "synthetic": True,
                   "notice": "Synthetic, illustrative simulation on a fictional system. Not a prediction about any real network, site, company or service."})
    return result


def _headline_number(result: dict[str, Any]) -> float | None:
    return result["headline"]["value"]


def sensitivity(slug: str, params: dict[str, Any], seed: int) -> dict[str, Any]:
    """One-at-a-time sensitivity of the headline result to each defensive lever (low / base / high)."""
    cls, _ = MODELS[slug]
    base_params = cls(**params)
    light = {"runs": 120, "trials": 60, "replications": 12}
    def run(overrides: dict[str, Any]) -> float | None:
        merged = base_params.model_dump() | {k: v for k, v in light.items() if k in cls.model_fields} | overrides
        return _headline_number(run_model(slug, merged, seed))
    base_value = run({})
    rows = []
    for field in parameter_schema(slug):
        if not field["lever"]:
            continue
        name, lo, hi = field["name"], field["min"], field["max"]
        cur = getattr(base_params, name)
        span = (hi - lo) * 0.25
        low_v, high_v = max(lo, cur - span), min(hi, cur + span)
        if field["type"] == "integer":
            low_v, high_v = int(round(low_v)), int(round(high_v))
        rows.append({"parameter": name, "title": field["title"], "low_setting": round(low_v, 3), "high_setting": round(high_v, 3),
                     "low_result": run({name: low_v}), "high_result": run({name: high_v})})
    rows.sort(key=lambda r: -abs((r["high_result"] or 0) - (r["low_result"] or 0)))
    return {"model": slug, "seed": seed, "base_result": base_value, "rows": rows, "synthetic": True,
            "method": "One-at-a-time: each defensive lever is moved a quarter of its allowed range down and up while everything else stays at your settings."}
