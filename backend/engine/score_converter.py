"""Multi-method score conversion, MOET diminishing priority formula, Thông tư 06/2026 compliance, and 2026 national percentile engine."""

from __future__ import annotations

from typing import Any

from backend.data_loader import DataStore, get_store

SUPPORTED_METHODS = {"THPT", "HSA", "V-ACT", "TSA", "HOC_BA"}


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def piecewise_linear_interp(
    x: float,
    xs: list[float],
    ys: list[float],
    zero_origin: bool = True,
) -> float:
    """Monotonic piecewise linear interpolation over sorted (xs, ys) anchor points."""
    if not xs or not ys or len(xs) != len(ys):
        raise ValueError("Anchor lists xs and ys must be non-empty and of equal length.")

    if x <= xs[0]:
        if zero_origin and xs[0] > 0:
            if x <= 0:
                return 0.0
            return (x / xs[0]) * ys[0]
        return ys[0]

    if x >= xs[-1]:
        return ys[-1]

    for i in range(len(xs) - 1):
        x0, x1 = xs[i], xs[i + 1]
        if x0 <= x <= x1:
            if x1 == x0:
                return ys[i]
            ratio = (x - x0) / (x1 - x0)
            return ys[i] + ratio * (ys[i + 1] - ys[i])

    return ys[-1]


def lookup_ielts_band(ielts_band: float | None, exam_metadata: dict[str, Any]) -> dict[str, Any] | None:
    """Look up IELTS conversion row from exam_metadata.json (Thông tư 06/2026/TT-BGDĐT compliant)."""
    if ielts_band is None:
        return None
    bands = exam_metadata["conversion_curves"]["IELTS"]["bands"]
    if ielts_band < bands[0]["band"]:
        return {
            "eligible": False,
            "band": round(float(ielts_band), 1),
            "label": f"{ielts_band:.1f}",
            "english_10": None,
            "bonus_30": 0.0,
            "note": "Chứng chỉ IELTS dưới 5.0 thường chưa đủ ngưỡng quy đổi điểm Tiếng Anh xét tuyển đại học.",
            "no_double_counting_note": (
                "Theo Thông tư 06/2026/TT-BGDĐT: Chứng chỉ ngoại ngữ không tính lặp "
                "(chỉ quy đổi môn Tiếng Anh HOẶC cộng khuyến khích tối đa 1,5/30; tổng điểm cộng <= 3,0/30)."
            ),
        }
    matched = bands[0]
    for row in bands:
        if ielts_band >= row["band"]:
            matched = row
        else:
            break
    return {
        "eligible": True,
        "band": round(float(ielts_band), 1),
        "label": matched["label"],
        "english_10": float(matched["english_10"]),
        "bonus_30": float(matched["bonus_30"]),
        "note": matched["note"],
        "no_double_counting_note": (
            "Theo Thông tư 06/2026/TT-BGDĐT: Chứng chỉ ngoại ngữ không được tính lặp — "
            "chỉ chọn quy đổi điểm môn Tiếng Anh HOẶC cộng điểm khuyến khích tối đa 1,5/30 "
            "(tổng mọi điểm cộng toàn hồ sơ <= 3,0/30)."
        ),
    }


def compute_percentile(score_30: float, exam_block: str, store: DataStore | None = None) -> dict[str, Any]:
    """Interpolate 2026 national percentile rank and top_percent for a 30-pt score in a given exam block."""
    ds = store or get_store()
    blocks = ds.exam_metadata["exam_blocks"]
    block_key = (exam_block or "A00").strip().upper()
    if block_key not in blocks:
        block_key = "A00"
    block_data = blocks[block_key]
    anchors = block_data["percentile_anchors"]
    xs = [float(a["score"]) for a in anchors]
    ys = [float(a["percentile"]) for a in anchors]

    s = clamp(float(score_30), 0.0, 30.0)
    if s < xs[0]:
        pct = 0.1 + (s / xs[0]) * max(0.0, ys[0] - 0.1)
    else:
        pct = piecewise_linear_interp(s, xs, ys, zero_origin=False)

    percentile_rank = round(clamp(pct, 0.1, 100.0), 2)
    top_percent = round(max(0.1, 100.0 - percentile_rank), 1)
    return {
        "exam_block": block_key,
        "percentile_rank": percentile_rank,
        "top_percent": top_percent,
        "candidate_count": block_data.get("candidate_count"),
        "mean": block_data["mean"],
        "std": block_data["std"],
        "median": block_data.get("median", block_data["mean"]),
        "top_30_count": block_data.get("top_30_count", 0),
        "highlight_2026": block_data.get("highlight_2026", ""),
        "provenance": block_data.get("provenance", "official_2026"),
        "anchors": anchors,
    }


def calculate_moet_priority(
    raw_score: float,
    region_code: str = "KV3",
    policy_code: str = "NONE",
    store: DataStore | None = None,
) -> dict[str, Any]:
    """Compute official MOET diminishing priority bonus (taper threshold = 22.5 / 30.0)."""
    ds = store or get_store()
    rules = ds.exam_metadata["priority_rules"]
    threshold = float(rules.get("taper_threshold", 22.5))
    max_score = float(rules.get("max_score", 30.0))
    denom = float(rules.get("taper_denominator", 7.5))

    regions = rules["regions"]
    policies = rules["policy_groups"]

    r_key = (region_code or "KV3").strip().upper()
    p_key = (policy_code or "NONE").strip().upper()

    region_bonus = float(regions.get(r_key, regions["KV3"])["bonus"])
    policy_bonus = float(policies.get(p_key, policies["NONE"])["bonus"])

    base_score = clamp(float(raw_score), 0.0, max_score)
    raw_bonus = round(region_bonus + policy_bonus, 2)

    if base_score < threshold:
        taper_ratio = 1.0
        effective_bonus = round(raw_bonus, 2)
    else:
        taper_ratio = max(0.0, (max_score - base_score) / denom)
        effective_bonus = round(taper_ratio * raw_bonus, 2)

    tapered_loss = round(max(0.0, raw_bonus - effective_bonus), 2)
    final_score = round(min(max_score, base_score + effective_bonus), 2)

    return {
        "region_code": r_key if r_key in regions else "KV3",
        "policy_code": p_key if p_key in policies else "NONE",
        "region_bonus": region_bonus,
        "policy_bonus": policy_bonus,
        "raw_bonus": raw_bonus,
        "taper_ratio": round(taper_ratio, 4),
        "effective_bonus": effective_bonus,
        "tapered_loss": tapered_loss,
        "final_score": final_score,
        "is_tapered": base_score >= threshold and raw_bonus > 0,
    }


def _curve_to_30(method: str, raw_score: float, curves: dict[str, Any]) -> float:
    curve = curves[method]
    scale_min = float(curve.get("scale_min", 0.0))
    scale_max = float(curve["scale_max"])
    s = clamp(float(raw_score), scale_min, scale_max)
    anchors = curve["anchors"]
    xs = [float(a["raw"]) for a in anchors]
    ys = [float(a["thpt_30"]) for a in anchors]
    return round(clamp(piecewise_linear_interp(s, xs, ys, zero_origin=True), 0.0, 30.0), 2)


def _30_to_curve(method: str, score_30: float, curves: dict[str, Any]) -> float:
    curve = curves[method]
    anchors = curve["anchors"]
    xs = [float(a["thpt_30"]) for a in anchors]
    ys = [float(a["raw"]) for a in anchors]
    s = clamp(float(score_30), 0.0, 30.0)
    val = piecewise_linear_interp(s, xs, ys, zero_origin=True)
    scale_max = float(curve["scale_max"])
    val = clamp(val, 0.0, scale_max)
    if method in ("HSA", "V-ACT"):
        return round(val, 1)
    return round(val, 2)


def convert_score(
    method: str = "THPT",
    raw_score: float = 24.0,
    exam_block: str = "A00",
    region_code: str = "KV3",
    policy_code: str = "NONE",
    ielts_band: float | None = None,
    subject_scores: list[float] | None = None,
    store: DataStore | None = None,
) -> dict[str, Any]:
    """
    Convert any supported Vietnamese admission method score to the unified 30-point scale
    using 2026 equipercentile curves, apply MOET diminishing priority rules & Thông tư 06/2026/TT-BGDĐT checks,
    and return 2026 national percentile + cross-method equivalents.
    """
    ds = store or get_store()
    curves = ds.exam_metadata["conversion_curves"]
    blocks = ds.exam_metadata["exam_blocks"]
    reg_2026 = ds.exam_metadata.get("priority_rules", {}).get("regulation_2026", {})

    method_key = (method or "THPT").strip().upper()
    if method_key not in SUPPORTED_METHODS:
        raise ValueError(f"Phương thức không hợp lệ: {method}. Hỗ trợ: {sorted(SUPPORTED_METHODS)}")

    block_key = (exam_block or "A00").strip().upper()
    if block_key not in blocks:
        block_key = "A00"
    block_info = blocks[block_key]
    subjects = block_info["subjects"]

    ielts_info = lookup_ielts_band(ielts_band, ds.exam_metadata)
    ielts_applied: dict[str, Any] | None = None
    effective_raw_input = float(raw_score)

    if method_key == "THPT":
        if subject_scores is not None and len(subject_scores) == 3:
            clean_subs = [clamp(float(v), 0.0, 10.0) for v in subject_scores]
            replaced_english = False
            original_english = None
            gain = 0.0
            if ielts_info and ielts_info["eligible"] and "Tiếng Anh" in subjects:
                eng_idx = subjects.index("Tiếng Anh")
                original_english = clean_subs[eng_idx]
                converted_eng = float(ielts_info["english_10"])
                if converted_eng > clean_subs[eng_idx]:
                    gain = round(converted_eng - clean_subs[eng_idx], 2)
                    clean_subs[eng_idx] = converted_eng
                    replaced_english = True
            effective_raw_input = round(min(30.0, sum(clean_subs)), 2)
            if ielts_info:
                ielts_applied = {
                    **ielts_info,
                    "applied_to_english": replaced_english,
                    "original_english": original_english,
                    "english_gain": gain,
                    "block_has_english": "Tiếng Anh" in subjects,
                }
        else:
            effective_raw_input = round(clamp(effective_raw_input, 0.0, 30.0), 2)
            if ielts_info:
                ielts_applied = {
                    **ielts_info,
                    "applied_to_english": False,
                    "original_english": None,
                    "english_gain": 0.0,
                    "block_has_english": "Tiếng Anh" in subjects,
                }
        converted_base_30 = effective_raw_input
    else:
        scale_max = float(curves[method_key]["scale_max"])
        effective_raw_input = round(clamp(effective_raw_input, 0.0, scale_max), 2)
        converted_base_30 = _curve_to_30(method_key, effective_raw_input, curves)
        if ielts_info:
            ielts_applied = {
                **ielts_info,
                "applied_to_english": False,
                "original_english": None,
                "english_gain": 0.0,
                "block_has_english": "Tiếng Anh" in subjects,
            }

    priority = calculate_moet_priority(
        raw_score=converted_base_30,
        region_code=region_code,
        policy_code=policy_code,
        store=ds,
    )

    final_score = priority["final_score"]
    pct_info = compute_percentile(final_score, block_key, store=ds)

    block_stats_2026 = {
        "candidate_count": pct_info["candidate_count"],
        "mean": pct_info["mean"],
        "median": pct_info["median"],
        "std": pct_info["std"],
        "top_30_count": pct_info["top_30_count"],
    }

    equivalents = {
        "thpt": round(converted_base_30, 2),
        "hsa": round(effective_raw_input, 1) if method_key == "HSA" else _30_to_curve("HSA", converted_base_30, curves),
        "vact": round(effective_raw_input, 1) if method_key == "V-ACT" else _30_to_curve("V-ACT", converted_base_30, curves),
        "tsa": round(effective_raw_input, 2) if method_key == "TSA" else _30_to_curve("TSA", converted_base_30, curves),
    }

    # Thông tư 06/2026/TT-BGDĐT Học bạ floor warning
    hoc_ba_floor_warning: str | None = None
    if method_key == "HOC_BA":
        official_floor = float(reg_2026.get("hoc_ba_official_floor_2026", 15.0))
        safe_floor = float(reg_2026.get("hoc_ba_min_thpt_score", 16.0))
        hoc_ba_floor_warning = (
            f"Lưu ý Thông tư 06/2026/TT-BGDĐT: Xét tuyển Học bạ bắt buộc dùng kết quả cả 6 học kỳ THPT "
            f"(có Toán hoặc Ngữ văn chiếm >= 1/3 trọng số) VÀ thí sinh phải đạt ngưỡng sàn tổng 3 môn thi "
            f"tốt nghiệp THPT tối thiểu {official_floor:.1f}/30 theo văn bản ban hành chính thức "
            f"(mốc tham khảo an toàn: {safe_floor:.1f}/30)."
        )

    # Build transparent Vietnamese explanation
    parts: list[str] = []
    if method_key == "THPT":
        parts.append(f"Tổng điểm 3 môn gốc ({block_key}): {converted_base_30:.2f}/30.")
    else:
        curve_name = curves[method_key]["name"]
        parts.append(
            f"Điểm {curve_name} ({effective_raw_input:g}/{int(curves[method_key]['scale_max'])}) "
            f"quy đổi bách phân vị tương đương {converted_base_30:.2f}/30 theo phổ điểm THPT 2026."
        )

    if ielts_applied and ielts_applied["eligible"]:
        max_fl_bonus = float(reg_2026.get("max_foreign_lang_bonus_30", 1.5))
        max_total_bonus = float(reg_2026.get("max_certificate_bonus_30", 3.0))
        if ielts_applied["applied_to_english"]:
            parts.append(
                f"Đã quy đổi IELTS {ielts_applied['label']} thành {ielts_applied['english_10']:.1f} điểm Tiếng Anh "
                f"(+{ielts_applied['english_gain']:.2f}đ so với điểm gốc {ielts_applied['original_english']:.2f}). "
                f"Theo Thông tư 06/2026/TT-BGDĐT, chứng chỉ ngoại ngữ không được tính lặp (đã quy đổi môn Tiếng Anh sẽ không cộng thêm điểm khuyến khích; tổng điểm cộng <= {max_total_bonus:.1f}/30)."
            )
        else:
            parts.append(
                f"Tham chiếu IELTS {ielts_applied['label']} (Thông tư 06/2026/TT-BGDĐT): chọn quy đổi {ielts_applied['english_10']:.1f}đ Tiếng Anh "
                f"HOẶC cộng điểm khuyến khích tối đa +{min(ielts_applied['bonus_30'], max_fl_bonus):.2f}đ (trần chứng chỉ ngoại ngữ {max_fl_bonus:.1f}/30, không tính lặp, tổng điểm cộng toàn hồ sơ <= {max_total_bonus:.1f}/30)."
            )

    if priority["raw_bonus"] > 0:
        if priority["is_tapered"]:
            parts.append(
                f"Điểm ưu tiên gốc {priority['raw_bonus']:.2f}đ ({priority['region_code']}/{priority['policy_code']}) "
                f"giảm tuyến tính theo quy chế Bộ GD&ĐT (từ ngưỡng 22,5đ) với hệ số "
                f"(30 - {converted_base_30:.2f})/7,5 = {priority['taper_ratio']:.4f}, "
                f"thực nhận +{priority['effective_bonus']:.2f}đ (giảm {priority['tapered_loss']:.2f}đ)."
            )
        else:
            parts.append(
                f"Tổng điểm dưới 22,5 nên giữ nguyên 100% điểm ưu tiên +{priority['effective_bonus']:.2f}đ "
                f"({priority['region_code']}/{priority['policy_code']})."
            )
    else:
        parts.append("Không có điểm ưu tiên khu vực/đối tượng.")

    parts.append(
        f"Điểm xét tuyển cuối cùng: {final_score:.2f}/30 — ước tính thuộc Top {pct_info['top_percent']:.1f}% toàn quốc khối {block_key} theo Phổ điểm THPT 2026 (TB {pct_info['mean']:.2f}đ)."
    )

    return {
        "method": method_key,
        "exam_block": block_key,
        "raw_score": effective_raw_input,
        "converted_base_30": converted_base_30,
        "region_code": priority["region_code"],
        "policy_code": priority["policy_code"],
        "raw_bonus": priority["raw_bonus"],
        "taper_ratio": priority["taper_ratio"],
        "effective_bonus": priority["effective_bonus"],
        "tapered_loss": priority["tapered_loss"],
        "final_score": final_score,
        "percentile_rank": pct_info["percentile_rank"],
        "top_percent": pct_info["top_percent"],
        "block_stats_2026": block_stats_2026,
        "equivalents": equivalents,
        "ielts_applied": ielts_applied,
        "hoc_ba_floor_warning": hoc_ba_floor_warning,
        "explanation_vi": " ".join(parts),
    }
