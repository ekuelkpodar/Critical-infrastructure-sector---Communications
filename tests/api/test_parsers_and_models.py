"""Ingestion parsers (pure functions), simulations and assessment scoring."""
from atlas_analytics.assessment import score
from atlas_ingestion.acs import LINES, TableChanged, check_shells, parse_b28002
from atlas_ingestion.bls import SERIES, parse_bls
from atlas_ingestion.cbp import parse_cbp
from atlas_ingestion.fcc import parse_complaints, parse_csric, parse_form477
from atlas_simulation.models import MODELS, parameter_schema, run_model, sensitivity

CBP = """fipstate,naics,lfo,emp_nf,emp,qp1_nf,qp1,ap_nf,ap,est
48,517///,-,G,52000,G,1,G,6000000,3100
48,5174//,-,D,0,D,0,D,0,40
48,517///,C,G,100,G,1,G,1,5
48,311///,-,G,5,G,1,G,1,9
"""


def test_cbp_parser_keeps_telecom_totals_and_marks_withheld_cells_missing():
    rows = parse_cbp(CBP, 2023, national=False)
    assert rows and all(r.entity_key.split(":")[1][:3] in ("515", "517", "518") for r in rows)   # food manufacturing (311) is ignored
    tx = [r for r in rows if r.region_code == "48"]
    est = [r for r in tx if r.metric == "establishments" and r.entity_key == "naics:517"]
    assert len(est) == 1 and est[0].value == 3100          # the legal-form sub-row (lfo=C) is not double counted
    emp = [r for r in tx if r.metric == "employment" and r.entity_key == "naics:5174"]
    assert emp and emp[0].value is None and emp[0].suppression_status == "suppressed_by_source"   # withheld is missing, never zero
    absent = [r for r in rows if r.region_code == "01"]
    assert absent and all(r.value is None and r.suppression_status == "suppressed_by_source" for r in absent)


def _acs_row(geo: str, values: dict[str, str]) -> str:
    cols = [f"B28002_{k}{line}" for line in LINES for k in ("E", "M")]
    vals = [values.get(c, "") for c in cols]
    return "|".join(["GEO_ID", *cols]), "|".join([geo, *vals])


def test_acs_parser_derives_shares_keeps_moe_and_skips_substate_rows():
    head, us = _acs_row("0100000US", {"B28002_E001": "1000", "B28002_M001": "10", "B28002_E004": "900", "B28002_M004": "12", "B28002_E013": "-"})
    _, county = _acs_row("0500000US48201", {"B28002_E001": "50"})
    rows = parse_b28002("\n".join([head, us, county]), 2024)
    assert rows and {r.region_code for r in rows} == {"US"}              # finer than state is never loaded
    share = next(r for r in rows if r.metric == "share-households-broadband")
    assert share.value == 90.0 and share.verification_status == "derived"
    count = next(r for r in rows if r.metric == "households-broadband-any")
    assert count.quality_flag == "90% MOE ±12"
    none = next(r for r in rows if r.metric == "households-no-internet")
    assert none.value is None and none.suppression_status == "not_available"           # a dash is missing, not zero
    assert next(r for r in rows if r.metric == "share-households-no-internet").value is None


def test_acs_table_shell_check_refuses_relabelled_lines():
    shell = "Table ID|Unique ID|Label\n" + "\n".join(f"B28002|B28002_{k}|{v[2]}" for k, v in LINES.items())
    check_shells(shell)
    try:
        check_shells(shell.replace("Satellite Internet service", "Satellite"))
        raise AssertionError("expected TableChanged")
    except TableChanged:
        pass


def test_complaints_parser_suppresses_small_state_cells_and_keeps_national_totals():
    rows = parse_complaints([{"state": "TX", "issue_type": "Internet", "y": "2024", "count": "500"},
                             {"state": "VT", "issue_type": "Internet", "y": "2024", "count": "3"},
                             {"state": "", "issue_type": "Internet", "y": "2024", "count": "7"},
                             {"state": "TX", "issue_type": "Unknown", "y": "2024", "count": "99"}], min_cell=10)
    get = {(r.region_code, r.entity_key, r.period): r for r in rows}
    assert get[("48", "complaints:internet", "2024")].value == 500
    vt = get[("50", "complaints:internet", "2024")]
    assert vt.value is None and vt.suppression_status == "suppressed_by_platform"
    assert get[("US", "complaints:internet", "2024")].value == 510       # blank locations count nationally
    assert get[("US", "complaints:all", "2024")].value == 510            # unknown issue types are ignored


def test_form477_parser_counts_population_with_any_provider():
    rows = parse_form477([{"type": "state", "id": "6", "tech": "acfow", "speed": "25", "has_0": "10", "has_1": "30", "has_2": "40", "has_3more": "20"},
                          {"type": "state", "id": "6", "tech": "acfow", "speed": "25", "has_0": "0", "has_1": "0", "has_2": "0", "has_3more": "100"},
                          {"type": "state", "id": "6", "tech": "s", "speed": "25", "has_0": "1", "has_1": "1", "has_2": "1", "has_3more": "1"},
                          {"type": "county", "id": "06001", "tech": "acfow", "speed": "25", "has_0": "1", "has_1": "1", "has_2": "1", "has_3more": "1"}])
    assert {r.region_code for r in rows} == {"06"}
    pop = next(r for r in rows if r.metric == "population-fixed-25-3")
    share = next(r for r in rows if r.metric == "share-population-fixed-25-3")
    assert pop.value == 190 and share.value == 95.0 and share.verification_status == "derived"


def test_csric_parser_flags_retired_practices_and_keeps_text_verbatim():
    out = parse_csric([{"number": "12-9-0501", "description": "Network Operators should do X. More text.", "keywords": "Cyber Security; Network Design",
                        "network_type_s": "Wireless; Wireline", "industry_role_s": "Network Operator"},
                       {"number": "12-8-0010", "description": "Retired - Old practice text.", "keywords": ""},
                       {"number": "", "description": "no number"}])
    assert [p["number"] for p in out] == ["12-8-0010", "12-9-0501"]
    old, cur = out
    assert old["retired"] is True and old["description"] == "Old practice text."
    assert cur["retired"] is False and cur["title"] == "Network Operators should do X." and cur["keywords"] == ["Cyber Security", "Network Design"]
    assert cur["description"] == "Network Operators should do X. More text."


def test_bls_parser_ignores_unknown_series_and_missing_values():
    sid = next(iter(SERIES))
    payload = {"status": "REQUEST_SUCCEEDED", "message": [], "Results": {"series": [
        {"seriesID": sid, "data": [{"year": "2026", "period": "M10", "value": "377.385", "footnotes": [{}]}, {"year": "2026", "period": "M09", "value": "-", "footnotes": [{}]},
                                   {"year": "2026", "period": "M13", "value": "370.0", "footnotes": [{}]}]},
        {"seriesID": "UNKNOWN", "data": [{"year": "2026", "period": "M10", "value": "1", "footnotes": [{}]}]}]}}
    records, _ = parse_bls(payload)
    assert {r.period for r in records if r.value is not None} == {"2026-10"}
    assert all(r.value is None or r.value > 0 for r in records)


def test_every_simulation_is_reproducible_and_labelled_synthetic():
    for slug in MODELS:
        a, b, c = run_model(slug, {}, 7), run_model(slug, {}, 7), run_model(slug, {}, 8)
        assert a["series"] == b["series"] and a["summary"] == b["summary"], slug
        assert a["synthetic"] is True and "synthetic" in a["notice"].lower()
        assert a["seed"] == 7 and a["headline"]["label"]
        if slug != "traffic-surge":                    # the system-dynamics model is deterministic
            assert a["series"] != c["series"], slug


def test_simulation_parameters_are_bounded_and_levers_are_defensive():
    import pytest
    for slug in MODELS:
        schema = parameter_schema(slug)
        assert schema and all(p["min"] <= p["default"] <= p["max"] for p in schema)
        with pytest.raises(Exception):
            run_model(slug, {schema[0]["name"]: schema[0]["max"] * 1000 + 1e9}, 1)
        s = sensitivity(slug, {}, 3)
        levers = {p["name"] for p in schema if p["lever"]}
        assert {r["parameter"] for r in s["rows"]} <= levers and s["rows"]


def test_more_backup_power_does_not_reduce_site_availability():
    low = run_model("backup-power", {"battery_hours": 0, "generator_share": 0.1}, 11)["headline"]["value"]
    high = run_model("backup-power", {"battery_hours": 12, "generator_share": 0.9}, 11)["headline"]["value"]
    assert high >= low


def test_more_capacity_does_not_increase_blocking():
    low = run_model("traffic-surge", {"capacity_margin": 0.1}, 1)["headline"]["value"]
    high = run_model("traffic-surge", {"capacity_margin": 2.5}, 1)["headline"]["value"]
    assert high <= low


TEMPLATE = {"scale": [{"level": i, "name": n} for i, n in enumerate(["Not assessed", "Initial", "Developing", "Defined", "Managed", "Continuously improving"])],
            "disclaimer": "educational", "domains": [
                {"key": "a", "name": "A", "practices": [{"key": "a1", "text": "A1", "evidence": "doc"}, {"key": "a2", "text": "A2"}]},
                {"key": "b", "name": "B", "practices": [{"key": "b1", "text": "B1"}]}]}


def test_assessment_scoring_treats_unrated_as_missing_not_zero():
    r = score(TEMPLATE, {"a1": {"level": 4, "evidence_checked": True}, "ghost": {"level": 5}})
    a, b = r["domains"]
    assert a["average"] == 4 and a["assessed"] == 1          # a2 is unrated and excluded, not averaged in as 0
    assert b["average"] is None and b["level_name"] == "Not assessed"
    assert r["overall"] == 4 and r["completion"]["assessed"] == 1 and r["completion"]["practices"] == 3
    empty = score(TEMPLATE, {})
    assert empty["overall"] is None and all(not v for v in empty["roadmap"].values())


def test_assessment_roadmap_prioritises_lowest_practices():
    r = score(TEMPLATE, {"a1": {"level": 1}, "a2": {"level": 2}, "b1": {"level": 3}})
    assert [x["practice"] for x in r["roadmap"]["Now"]] == ["A1"]
    assert [x["practice"] for x in r["roadmap"]["Next"]] == ["A2"]
    assert [x["practice"] for x in r["roadmap"]["Later"]] == ["B1"]
