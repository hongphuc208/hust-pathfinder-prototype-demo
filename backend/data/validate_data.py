# -*- coding: utf-8 -*-
"""Validation suite for HUST_Pathfinder backend/data/*.json datasets (2022-2026 history -> 2027 forecast)."""
import json
import sys
from collections import Counter
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent

ALLOWED_REGIONS = {"Bắc", "Trung", "Nam"}
ALLOWED_CATEGORIES = {
    "CNTT & AI",
    "Kỹ thuật & Bán dẫn",
    "Kinh tế & Quản trị",
    "Tài chính - Ngân hàng",
    "Y - Dược",
    "Ngôn ngữ & Truyền thông",
    "Sư phạm & Xã hội",
    "Luật & Hành chính",
    "Logistics & Chuỗi cung ứng",
}
REQUIRED_BLOCKS = {"A00", "A01", "B00", "C00", "D01", "D07", "A02", "D14"}
RIASEC_CODES = {"R", "I", "A", "S", "E", "C"}
ALLOWED_PROVENANCE = {"official_2026", "calibrated_2026"}
REQUIRED_CORE_UNIS = {
    "BKA", "QHI", "KHA", "NTH", "YHB", "SPH", "BVH", "FPT", "LPH", "HTC",
    "NHB", "XDA", "DCN", "TMA", "QSB", "QST", "QSC", "QSK", "KSA", "YDS",
    "SPK", "DTT", "MBS", "DDK", "DDQ", "DHH", "TDV", "TCT", "HHA", "PKA",
}

UNI_REQUIRED_KEYS = {
    "id", "code", "name", "short_name", "region", "city", "type", "tier",
    "tuition_min_m", "tuition_max_m", "website", "highlights", "data_source_2026", "majors",
}
MAJOR_REQUIRED_KEYS = {
    "major_id", "major_code", "name", "category", "exam_blocks",
    "quota_2026", "quota_2027", "tuition_m", "history", "cutoff_2026_provenance",
    "dgnl_hsa_cutoff", "dgnl_vact_cutoff", "dgtd_tsa_cutoff",
    "holland_codes", "career_paths", "avg_starting_salary_m", "demand_trend",
}


def load_json_utf8(filename: str):
    path = DATA_DIR / filename
    assert path.exists(), f"Missing required data file: {path}"
    raw = path.read_text(encoding="utf-8")
    return json.loads(raw)


def validate_exam_metadata() -> dict:
    meta = load_json_utf8("exam_metadata.json")
    assert isinstance(meta, dict), "exam_metadata.json must be a JSON object"
    assert meta.get("metadata_version") == "2027.1", f"Expected metadata_version 2027.1, got {meta.get('metadata_version')}"
    assert meta.get("academic_year") == 2027, f"Expected academic_year 2027, got {meta.get('academic_year')}"
    assert meta.get("reference_exam_year") == 2026, f"Expected reference_exam_year 2026, got {meta.get('reference_exam_year')}"
    assert isinstance(meta.get("sources"), list) and len(meta["sources"]) >= 2, "Missing sources citation list"

    blocks = meta.get("exam_blocks")
    assert isinstance(blocks, dict), "exam_blocks must be a dict"
    missing_blocks = REQUIRED_BLOCKS - set(blocks.keys())
    assert not missing_blocks, f"Missing exam blocks: {missing_blocks}"

    expected_2026_means = {
        "A00": 19.41,
        "D01": 19.01,
        "A01": 18.41,
        "C00": 17.23,
        "B00": 16.69,
    }
    for code, b in blocks.items():
        assert b.get("code") == code
        assert isinstance(b.get("subjects"), list) and len(b["subjects"]) == 3
        assert isinstance(b.get("candidate_count"), int) and b["candidate_count"] > 0, f"{code}: candidate_count missing"
        assert isinstance(b.get("mean"), (int, float)) and 15.0 <= b["mean"] <= 26.0
        assert isinstance(b.get("std"), (int, float)) and 1.5 <= b["std"] <= 6.0
        assert isinstance(b.get("median"), (int, float)) and 14.0 <= b["median"] <= 26.0
        if code in expected_2026_means:
            assert abs(b["mean"] - expected_2026_means[code]) < 1e-6, (
                f"{code}: expected 2026 mean {expected_2026_means[code]}, got {b['mean']}"
            )
        anchors = b.get("percentile_anchors")
        assert isinstance(anchors, list) and len(anchors) >= 10
        assert anchors[0]["score"] == 14.0 and anchors[-1]["score"] == 30.0
        for prev, curr in zip(anchors, anchors[1:]):
            assert curr["score"] > prev["score"], f"{code}: scores not strictly increasing"
            assert curr["percentile"] >= prev["percentile"], f"{code}: percentiles decrease"

    pr = meta.get("priority_rules")
    assert isinstance(pr, dict), "priority_rules missing"
    assert pr.get("taper_threshold") == 22.5, "taper_threshold must be 22.5"
    reg = pr.get("regulation_2026")
    assert isinstance(reg, dict), "priority_rules.regulation_2026 missing"
    assert reg.get("circular") == "Thông tư 06/2026/TT-BGDĐT"
    assert reg.get("hoc_ba_min_thpt_score") == 16.0
    assert reg.get("max_admission_methods") == 5
    assert reg.get("max_certificate_bonus_30") == 3.0
    assert reg.get("mandatory_percentile_equating") is True
    assert isinstance(reg.get("summary_vi"), str) and len(reg["summary_vi"]) > 30

    expected_regions = {"KV1": 0.75, "KV2-NT": 0.5, "KV2": 0.25, "KV3": 0.0}
    for rcode, expected_bonus in expected_regions.items():
        assert rcode in pr["regions"], f"Missing priority region {rcode}"
        assert abs(pr["regions"][rcode]["bonus"] - expected_bonus) < 1e-9

    expected_policies = {"UT1": 2.0, "UT2": 1.0, "NONE": 0.0}
    for pcode, expected_bonus in expected_policies.items():
        assert pcode in pr["policy_groups"], f"Missing policy group {pcode}"
        assert abs(pr["policy_groups"][pcode]["bonus"] - expected_bonus) < 1e-9

    curves = meta.get("conversion_curves")
    assert isinstance(curves, dict), "conversion_curves missing"
    for cname in ("HSA", "V-ACT", "TSA", "HOC_BA"):
        assert cname in curves, f"Missing conversion curve {cname}"
        anchors = curves[cname].get("anchors")
        assert isinstance(anchors, list) and len(anchors) >= 8
        for prev, curr in zip(anchors, anchors[1:]):
            assert curr["raw"] > prev["raw"], f"{cname}: raw anchors not increasing"
            assert curr["thpt_30"] >= prev["thpt_30"], f"{cname}: thpt_30 anchors decrease"
            assert 14.0 <= curr["thpt_30"] <= 30.0

    ielts = curves.get("IELTS")
    assert isinstance(ielts, dict) and isinstance(ielts.get("bands"), list)
    bands = [b["band"] for b in ielts["bands"]]
    assert 5.0 in bands and 8.5 in bands, "IELTS bands must span 5.0 to 8.5+"
    for b in ielts["bands"]:
        assert 0.0 <= b["english_10"] <= 10.0
        assert 0.0 <= b["bonus_30"] <= 3.0

    return meta


def validate_career_assessment() -> dict:
    ca = load_json_utf8("career_assessment.json")
    assert isinstance(ca, dict), "career_assessment.json must be a JSON object"
    assert ca.get("version") == "2027.1", f"Expected career_assessment version 2027.1, got {ca.get('version')}"

    scale = ca.get("scale")
    assert isinstance(scale, list) and [s["value"] for s in scale] == [1, 2, 3, 4, 5]

    questions = ca.get("questions")
    assert isinstance(questions, list) and len(questions) == 18, "Must have exactly 18 RIASEC questions"
    dim_counts = Counter()
    seen_qids = set()
    for q in questions:
        assert q["id"] not in seen_qids, f"Duplicate question id: {q['id']}"
        seen_qids.add(q["id"])
        assert q["dimension"] in RIASEC_CODES, f"Invalid RIASEC dimension: {q['dimension']}"
        assert isinstance(q["statement"], str) and len(q["statement"].strip()) > 15
        dim_counts[q["dimension"]] += 1
    for code in RIASEC_CODES:
        assert dim_counts[code] == 3, f"Dimension {code} must have exactly 3 items, got {dim_counts[code]}"

    profiles = ca.get("profiles")
    assert isinstance(profiles, dict) and set(profiles.keys()) == RIASEC_CODES
    required_profile_keys = {
        "name_vi", "summary", "strengths", "recommended_categories",
        "roadmap_steps", "future_outlook_2030",
    }
    for code, prof in profiles.items():
        missing = required_profile_keys - set(prof.keys())
        assert not missing, f"Profile {code} missing keys: {missing}"
        assert isinstance(prof["strengths"], list) and len(prof["strengths"]) >= 3
        assert isinstance(prof["recommended_categories"], list) and len(prof["recommended_categories"]) >= 2
        for cat in prof["recommended_categories"]:
            assert cat in ALLOWED_CATEGORIES, f"Profile {code} has invalid category: {cat}"
        assert isinstance(prof["roadmap_steps"], list) and len(prof["roadmap_steps"]) >= 3
        assert isinstance(prof["future_outlook_2030"], str) and len(prof["future_outlook_2030"]) > 40

    return ca


def validate_universities() -> tuple:
    unis = load_json_utf8("universities.json")
    assert isinstance(unis, list), "universities.json must be a JSON list"
    assert len(unis) >= 30, f"Expected >= 30 universities, got {len(unis)}"

    seen_uni_ids = set()
    seen_major_ids = set()
    regions_counter = Counter()
    categories_counter = Counter()
    blocks_counter = Counter()
    provenance_counter = Counter()
    all_cutoffs = []
    cutoffs_2026 = []

    for u in unis:
        missing_u = UNI_REQUIRED_KEYS - set(u.keys())
        assert not missing_u, f"University {u.get('id')} missing keys: {missing_u}"
        uid = u["id"]
        assert uid == u["code"], f"University id != code: {uid} vs {u['code']}"
        assert uid not in seen_uni_ids, f"Duplicate university id: {uid}"
        seen_uni_ids.add(uid)
        assert u["region"] in ALLOWED_REGIONS, f"Invalid region for {uid}: {u['region']}"
        assert u["tuition_min_m"] <= u["tuition_max_m"], f"Invalid tuition range for {uid}"
        assert isinstance(u["data_source_2026"], str) and len(u["data_source_2026"].strip()) >= 10, (
            f"{uid} missing valid data_source_2026"
        )
        assert isinstance(u["majors"], list) and len(u["majors"]) >= 3, f"{uid} has too few majors"
        regions_counter[u["region"]] += 1

        for m in u["majors"]:
            missing_m = MAJOR_REQUIRED_KEYS - set(m.keys())
            assert not missing_m, f"Major {m.get('major_id')} missing keys: {missing_m}"
            mid = m["major_id"]
            assert mid not in seen_major_ids, f"Duplicate major_id: {mid}"
            seen_major_ids.add(mid)
            assert m["category"] in ALLOWED_CATEGORIES, f"Invalid category in {mid}: {m['category']}"
            categories_counter[m["category"]] += 1

            prov = m["cutoff_2026_provenance"]
            assert prov in ALLOWED_PROVENANCE, f"Invalid cutoff_2026_provenance in {mid}: {prov}"
            provenance_counter[prov] += 1

            assert isinstance(m["exam_blocks"], list) and len(m["exam_blocks"]) >= 1
            for blk in m["exam_blocks"]:
                assert blk in REQUIRED_BLOCKS, f"Unknown exam block {blk} in {mid}"
                blocks_counter[blk] += 1

            assert isinstance(m["quota_2026"], int) and m["quota_2026"] > 0
            assert isinstance(m["quota_2027"], int) and m["quota_2027"] > 0
            assert isinstance(m["tuition_m"], (int, float)) and m["tuition_m"] >= 0

            hist = m["history"]
            assert isinstance(hist, list) and len(hist) == 5, f"{mid} must have 5-year history (2022-2026)"
            years = [h["year"] for h in hist]
            assert years == [2022, 2023, 2024, 2025, 2026], f"{mid} history years must be 2022-2026, got {years}"
            assert hist[-1]["quota"] == m["quota_2026"], (
                f"{mid} history[2026].quota ({hist[-1]['quota']}) != quota_2026 ({m['quota_2026']})"
            )
            for h in hist:
                c = h["cutoff"]
                q = h["quota"]
                assert isinstance(c, (int, float)) and 14.0 <= c <= 30.0, f"{mid} cutoff out of range: {c}"
                assert isinstance(q, int) and q > 0, f"{mid} invalid quota in history: {q}"
                all_cutoffs.append(c)
            cutoffs_2026.append(hist[-1]["cutoff"])

            assert 50 <= m["dgnl_hsa_cutoff"] <= 150, f"{mid} HSA cutoff out of range"
            assert 450 <= m["dgnl_vact_cutoff"] <= 1200, f"{mid} V-ACT cutoff out of range"
            assert 35.0 <= m["dgtd_tsa_cutoff"] <= 100.0, f"{mid} TSA cutoff out of range"

            assert isinstance(m["holland_codes"], list) and len(m["holland_codes"]) >= 1
            for hc in m["holland_codes"]:
                assert hc in RIASEC_CODES, f"{mid} invalid holland code: {hc}"
            assert isinstance(m["career_paths"], list) and len(m["career_paths"]) >= 2

    missing_core = REQUIRED_CORE_UNIS - seen_uni_ids
    assert not missing_core, f"Missing required core universities: {missing_core}"
    assert set(regions_counter.keys()) == ALLOWED_REGIONS, "Must cover Bắc, Trung, Nam"
    assert set(categories_counter.keys()) == ALLOWED_CATEGORIES, "Must cover all 9 categories"
    assert set(blocks_counter.keys()) == REQUIRED_BLOCKS, f"Unused exam blocks: {REQUIRED_BLOCKS - set(blocks_counter.keys())}"
    assert len(seen_major_ids) >= 120, f"Expected >= 120 majors, got {len(seen_major_ids)}"

    min_c, max_c = min(all_cutoffs), max(all_cutoffs)
    min_26, max_26 = min(cutoffs_2026), max(cutoffs_2026)
    assert min_c <= 16.5, f"Minimum cutoff too high ({min_c}); need options down to ~16.0"
    assert max_c >= 29.0, f"Maximum cutoff too low ({max_c}); need flagship options up to ~29.7"

    return (
        unis,
        len(seen_major_ids),
        regions_counter,
        categories_counter,
        blocks_counter,
        provenance_counter,
        (min_c, max_c),
        (min_26, max_26),
    )


def main() -> int:
    validate_exam_metadata()
    validate_career_assessment()
    (
        unis,
        total_majors,
        regions,
        categories,
        blocks,
        provenance,
        (min_c, max_c),
        (min_26, max_26),
    ) = validate_universities()

    print("=== HUST_Pathfinder Dataset Validation PASSED (2022-2026 -> 2027) ===")
    print(f"Universities : {len(unis)} (Regions: {dict(regions)})")
    print(f"Total Majors : {total_majors} (Unique major_ids verified)")
    print(f"Provenance   : {dict(provenance)}")
    print(f"Cutoff Range : {min_c:.2f} .. {max_c:.2f} (2026 range: {min_26:.2f} .. {max_26:.2f})")
    print(f"Categories   : {len(categories)}/9 -> {dict(categories)}")
    print(f"Exam Blocks  : {len(blocks)}/8 -> {dict(blocks)}")
    print("Exam Metadata: OK (academic_year=2027, reference_exam_year=2026, 8 blocks, Thông tư 06/2026/TT-BGDĐT)")
    print("RIASEC Data  : OK (version 2027.1, 18 items = 3x6 dimensions, 6 Vietnamese profiles)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
