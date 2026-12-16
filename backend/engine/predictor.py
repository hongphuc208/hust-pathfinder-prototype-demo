"""2027 Cutoff Forecast (from 5-year 2022–2026 actuals), Backtest MAE Confidence Interval, and HUST Pathfinder 3-Tier Admission Probability Engine."""

from __future__ import annotations

import math
from typing import Any

from backend.data_loader import DataStore, get_store, normalize_vi
from backend.engine.score_converter import clamp, compute_percentile

RECENCY_WEIGHTS_5 = (0.06, 0.10, 0.16, 0.26, 0.42)
RECENCY_WEIGHTS_4 = (0.10, 0.15, 0.30, 0.45)

ALT_METHOD_FIELDS = {
    "HSA": ("dgnl_hsa_cutoff", 150.0, "ĐGNL ĐHQGHN (HSA 2026)", 3.0),
    "V-ACT": ("dgnl_vact_cutoff", 1200.0, "ĐGNL ĐHQG TP.HCM (V-ACT 2026)", 25.0),
    "TSA": ("dgtd_tsa_cutoff", 100.0, "ĐGTD Bách khoa HN (TSA 2026)", 2.0),
}


def forecast_major_2027(major: dict[str, Any]) -> dict[str, Any]:
    """
    Forecast 2027 cutoff score and MAE-calibrated confidence interval from 5-year 2022–2026 history + quota_2027.
    Uses recency weights (0.06, 0.10, 0.16, 0.26, 0.42) and quota elasticity (quota_2027 vs quota_2026).
    """
    history = sorted(major.get("history", []), key=lambda item: int(item["year"]))
    cutoffs = [float(item["cutoff"]) for item in history]
    if not cutoffs:
        cutoffs = [22.0]

    by_year = {int(item["year"]): item for item in history}
    cutoff_2026 = round(float(by_year[2026]["cutoff"]), 2) if 2026 in by_year else round(cutoffs[-1], 2)
    if 2025 in by_year:
        cutoff_2025 = round(float(by_year[2025]["cutoff"]), 2)
    elif len(cutoffs) >= 2:
        cutoff_2025 = round(cutoffs[-2], 2)
    else:
        cutoff_2025 = cutoff_2026

    quota_2026 = int(
        by_year[2026].get("quota", major.get("quota_2026", 100))
        if 2026 in by_year
        else major.get("quota_2026", 100)
    )
    quota_2027 = int(major.get("quota_2027", quota_2026))

    n = len(cutoffs)
    if n == 5:
        weights = list(RECENCY_WEIGHTS_5)
    elif n == 4:
        weights = list(RECENCY_WEIGHTS_4)
    else:
        raw_w = [i + 1 for i in range(n)]
        total_w = float(sum(raw_w))
        weights = [w / total_w for w in raw_w]

    # Weighted linear regression baseline & recency-weighted slope across 2022..2026
    ts = [float(i) for i in range(n)]
    t_bar = sum(w * t for w, t in zip(weights, ts))
    y_bar = sum(w * y for w, y in zip(weights, cutoffs))
    var_t = sum(w * ((t - t_bar) ** 2) for w, t in zip(weights, ts))
    if var_t > 1e-9:
        cov_ty = sum(w * (t - t_bar) * (y - y_bar) for w, t, y in zip(weights, ts, cutoffs))
        slope = clamp(cov_ty / var_t, -1.2, 1.2)
    else:
        slope = 0.0

    # De-noised 2026 anchor blended with actual 2026 cutoff, plus damped trend (0.45 * slope)
    y_hat_last = y_bar + slope * (ts[-1] - t_bar)
    weighted_baseline = 0.5 * y_hat_last + 0.5 * cutoff_2026

    # Quota elasticity adjustment (quota_2027 vs quota_2026), capped in [-0.35, 0.35]
    quota_ratio = (quota_2027 - quota_2026) / max(quota_2026, 1)
    quota_adj = clamp(-0.8 * quota_ratio, -0.35, 0.35)

    predicted_raw = weighted_baseline + 0.45 * slope + quota_adj
    predicted_2027 = round(clamp(predicted_raw, 14.0, 29.85), 2)

    # Historical YoY MAE and confidence interval half-width
    if len(cutoffs) >= 2:
        yoy_abs = [abs(cutoffs[i] - cutoffs[i - 1]) for i in range(1, len(cutoffs))]
        mae = sum(yoy_abs) / len(yoy_abs)
    else:
        mae = 0.35

    half_width = round(clamp(max(0.25, 0.85 * mae), 0.25, 1.10), 2)
    ci_low = round(max(14.0, predicted_2027 - half_width), 2)
    ci_high = round(min(30.0, predicted_2027 + half_width), 2)

    if half_width <= 0.35:
        confidence_level = "Rất cao"
    elif half_width <= 0.65:
        confidence_level = "Trung bình"
    else:
        confidence_level = "Thận trọng"

    trend_delta = round(predicted_2027 - cutoff_2026, 2)

    return {
        "cutoff_2025": cutoff_2025,
        "cutoff_2026": cutoff_2026,
        "predicted_2027": predicted_2027,
        "ci_low": ci_low,
        "ci_high": ci_high,
        "half_width": half_width,
        "mae": round(mae, 3),
        "confidence_level": confidence_level,
        "trend_delta": trend_delta,
        "quota_2026": quota_2026,
        "quota_2027": quota_2027,
        "quota_adj": round(quota_adj, 3),
        "history": history,
    }


# Backwards-compatible alias
forecast_major_2026 = forecast_major_2027


def classify_probability(probability_pct: float) -> tuple[str, str]:
    """Map admission probability % to HUST Pathfinder 3-tier classification."""
    if probability_pct >= 70.0:
        return "An toàn", "HIGH"
    if probability_pct >= 40.0:
        return "Vừa sức", "MID"
    return "Thử thách", "LOW"


def compute_admission_probability(
    student_score: float,
    predicted_2027: float,
    half_width: float,
) -> dict[str, Any]:
    """Logistic admission probability calibrated by major forecast volatility."""
    margin = round(float(student_score) - float(predicted_2027), 2)
    sigma = max(0.45, float(half_width) * 1.15)
    raw_prob = 1.0 / (1.0 + math.exp(-1.65 * margin / sigma))
    probability_pct = round(clamp(raw_prob * 100.0, 2.0, 98.0), 1)
    tier, tier_code = classify_probability(probability_pct)
    return {
        "margin": margin,
        "sigma": round(sigma, 3),
        "probability_pct": probability_pct,
        "tier": tier,
        "tier_code": tier_code,
    }


def evaluate_alt_method(
    major: dict[str, Any],
    method: str | None,
    raw_method_score: float | None,
) -> dict[str, Any] | None:
    """Direct comparison against major's 2026 HSA / V-ACT / TSA cutoff when applicable."""
    if not method or raw_method_score is None:
        return None
    m_key = method.strip().upper()
    if m_key not in ALT_METHOD_FIELDS:
        return None
    field_name, scale_max, label_name, close_band = ALT_METHOD_FIELDS[m_key]
    cutoff = major.get(field_name)
    if cutoff is None:
        return {
            "method": m_key,
            "method_name": label_name,
            "student_raw": float(raw_method_score),
            "major_cutoff": None,
            "diff": None,
            "status": "Chưa công bố",
            "label": f"Ngành chưa áp dụng hoặc chưa công bố ngưỡng {m_key}.",
        }

    student_val = clamp(float(raw_method_score), 0.0, scale_max)
    cutoff_val = float(cutoff)
    diff = round(student_val - cutoff_val, 2)
    if diff >= 0:
        status = "Đạt ngưỡng"
        summary = f"Cao hơn ngưỡng {m_key} 2026 (+{diff:g} điểm so với mốc {cutoff_val:g})."
    elif abs(diff) <= close_band:
        status = "Sát ngưỡng"
        summary = f"Cận dưới ngưỡng {m_key} 2026 ({diff:g} điểm so với mốc {cutoff_val:g}), còn cơ hội cạnh tranh."
    else:
        status = "Chưa đạt"
        summary = f"Thấp hơn ngưỡng {m_key} 2026 ({diff:g} điểm so với mốc {cutoff_val:g})."

    return {
        "method": m_key,
        "method_name": label_name,
        "student_raw": round(student_val, 2),
        "major_cutoff": cutoff_val,
        "diff": diff,
        "status": status,
        "label": summary,
    }


def build_rationale(
    forecast: dict[str, Any],
    prob: dict[str, Any] | None = None,
) -> str:
    """Generate concise, human-readable Vietnamese rationale grounded in 2022–2026 actuals & 2027 forecast."""
    delta = forecast["trend_delta"]
    if delta >= 0.15:
        trend_text = f"xu hướng tăng nhẹ (+{delta:.2f}đ so với điểm chuẩn 2026 là {forecast['cutoff_2026']:.2f})"
    elif delta <= -0.15:
        trend_text = f"xu hướng giảm nhẹ ({delta:.2f}đ so với điểm chuẩn 2026 là {forecast['cutoff_2026']:.2f})"
    else:
        trend_text = f"xu hướng ổn định ({delta:+.2f}đ so với điểm chuẩn 2026 là {forecast['cutoff_2026']:.2f})"

    q26 = forecast["quota_2026"]
    q27 = forecast["quota_2027"]
    if q27 > q26:
        quota_text = f"chỉ tiêu 2026 → 2027 tăng ({q26} → {q27})"
    elif q27 < q26:
        quota_text = f"chỉ tiêu 2026 → 2027 giảm ({q26} → {q27})"
    else:
        quota_text = f"chỉ tiêu 2026 → 2027 giữ ổn định ({q27})"

    if prob is None:
        return (
            f"Dự báo 2027 đạt {forecast['predicted_2027']:.2f}đ "
            f"(khoảng [{forecast['ci_low']:.2f} – {forecast['ci_high']:.2f}], độ tin cậy {forecast['confidence_level'].lower()}), "
            f"{trend_text}, {quota_text}."
        )

    margin = prob["margin"]
    sign = "+" if margin >= 0 else ""
    tier = prob["tier"]
    if prob["tier_code"] == "HIGH":
        stance = "lợi thế an toàn rõ rệt"
    elif prob["tier_code"] == "MID":
        stance = "nằm trong vùng cạnh tranh vừa sức"
    else:
        stance = "mang tính thử thách, nên đặt ở nhóm NV đầu nếu yêu thích"

    return (
        f"Điểm của bạn chênh {sign}{margin:.2f}đ so với dự báo 2027 ({forecast['predicted_2027']:.2f}đ, "
        f"biên độ [{forecast['ci_low']:.2f} – {forecast['ci_high']:.2f}]): {stance} ({tier} · {prob['probability_pct']:.1f}%). "
        f"Ngành có {trend_text}, {quota_text}, độ tin cậy dự báo: {forecast['confidence_level']}."
    )


def enrich_major(
    major: dict[str, Any],
    uni: dict[str, Any],
    student_score: float | None = None,
    method: str = "THPT",
    raw_method_score: float | None = None,
) -> dict[str, Any]:
    """Attach 2027 forecast, 2022–2026 provenance, parent university info, and optional probability metrics."""
    forecast = forecast_major_2027(major)
    prob = (
        compute_admission_probability(student_score, forecast["predicted_2027"], forecast["half_width"])
        if student_score is not None
        else None
    )
    alt_status = evaluate_alt_method(major, method, raw_method_score)
    rationale = build_rationale(forecast, prob)

    return {
        "major_id": major["major_id"],
        "major_code": major["major_code"],
        "major_name": major["name"],
        "name": major["name"],
        "uni_id": uni["id"],
        "university_code": uni["code"],
        "university_name": uni["name"],
        "university_short_name": uni["short_name"],
        "city": uni["city"],
        "region": uni["region"],
        "university_type": uni["type"],
        "university_tier": uni["tier"],
        "website": uni.get("website", ""),
        "data_source_2026": uni.get("data_source_2026", ""),
        "cutoff_2026_provenance": major.get("cutoff_2026_provenance", "calibrated_2026"),
        "category": major["category"],
        "exam_blocks": major["exam_blocks"],
        "quota_2026": forecast["quota_2026"],
        "quota_2027": forecast["quota_2027"],
        "tuition_m": float(major["tuition_m"]),
        "cutoff_2025": forecast["cutoff_2025"],
        "cutoff_2026": forecast["cutoff_2026"],
        "predicted_2027": forecast["predicted_2027"],
        "ci_low": forecast["ci_low"],
        "ci_high": forecast["ci_high"],
        "half_width": forecast["half_width"],
        "confidence_level": forecast["confidence_level"],
        "trend_delta": forecast["trend_delta"],
        "margin": prob["margin"] if prob else None,
        "probability_pct": prob["probability_pct"] if prob else None,
        "tier": prob["tier"] if prob else None,
        "tier_code": prob["tier_code"] if prob else None,
        "history": forecast["history"],
        "dgnl_hsa_cutoff": major.get("dgnl_hsa_cutoff"),
        "dgnl_vact_cutoff": major.get("dgnl_vact_cutoff"),
        "dgtd_tsa_cutoff": major.get("dgtd_tsa_cutoff"),
        "holland_codes": major.get("holland_codes", []),
        "career_paths": major.get("career_paths", []),
        "avg_starting_salary_m": major.get("avg_starting_salary_m", ""),
        "demand_trend": major.get("demand_trend", ""),
        "rationale": rationale,
        "alt_method_status": alt_status,
    }


def predict_admissions(
    score: float,
    exam_block: str = "A00",
    region: str | None = None,
    category: str | None = None,
    max_tuition: float | None = None,
    method: str = "THPT",
    raw_method_score: float | None = None,
    limit: int = 60,
    store: DataStore | None = None,
) -> dict[str, Any]:
    """Run full 2027 prediction across all matching majors for a student profile."""
    ds = store or get_store()
    student_score = round(clamp(float(score), 0.0, 30.0), 2)
    block_key = (exam_block or "A00").strip().upper()
    if block_key not in ds.exam_metadata["exam_blocks"]:
        block_key = "A00"

    region_norm = normalize_vi(region) if region and normalize_vi(region) not in ("", "all", "tat ca", "toan quoc") else ""
    cat_norm = normalize_vi(category) if category and normalize_vi(category) not in ("", "all", "tat ca") else ""

    all_predictions: list[dict[str, Any]] = []
    for major, uni in ds.all_majors:
        if block_key and block_key not in major.get("exam_blocks", []):
            continue
        if region_norm and normalize_vi(uni.get("region", "")) != region_norm:
            continue
        if cat_norm and normalize_vi(major.get("category", "")) != cat_norm:
            continue
        if max_tuition is not None and float(major.get("tuition_m", 0)) > float(max_tuition):
            continue

        enriched = enrich_major(
            major=major,
            uni=uni,
            student_score=student_score,
            method=method,
            raw_method_score=raw_method_score,
        )
        all_predictions.append(enriched)

    safe_count = sum(1 for item in all_predictions if item["tier_code"] == "HIGH")
    match_count = sum(1 for item in all_predictions if item["tier_code"] == "MID")
    reach_count = sum(1 for item in all_predictions if item["tier_code"] == "LOW")

    all_predictions.sort(
        key=lambda item: (
            abs(float(item["margin"] or 0.0)),
            -float(item["predicted_2027"]),
            item["major_id"],
        )
    )

    cap = max(1, min(int(limit or 60), 200))
    pct_info = compute_percentile(student_score, block_key, store=ds)

    return {
        "student_score": student_score,
        "exam_block": block_key,
        "percentile_rank": pct_info["percentile_rank"],
        "top_percent": pct_info["top_percent"],
        "distribution": {
            "candidate_count": pct_info["candidate_count"],
            "mean": pct_info["mean"],
            "std": pct_info["std"],
            "median": pct_info["median"],
            "top_30_count": pct_info["top_30_count"],
            "highlight_2026": pct_info["highlight_2026"],
            "provenance": pct_info["provenance"],
            "anchors": pct_info["anchors"],
        },
        "summary": {
            "total": len(all_predictions),
            "safe_count": safe_count,
            "match_count": match_count,
            "reach_count": reach_count,
        },
        "predictions": all_predictions[:cap],
    }


def compute_score_sensitivity(
    major: dict[str, Any],
    base_score: float,
) -> list[dict[str, Any]]:
    """Compute 2027 admission probability sensitivity across -1.0, -0.5, 0.0, +0.5, +1.0 score shifts."""
    forecast = forecast_major_2027(major)
    results: list[dict[str, Any]] = []
    for delta in (-1.0, -0.5, 0.0, 0.5, 1.0):
        test_score = round(clamp(base_score + delta, 0.0, 30.0), 2)
        prob = compute_admission_probability(test_score, forecast["predicted_2027"], forecast["half_width"])
        results.append(
            {
                "delta": delta,
                "score": test_score,
                "margin": prob["margin"],
                "probability_pct": prob["probability_pct"],
                "tier": prob["tier"],
                "tier_code": prob["tier_code"],
            }
        )
    return results
