"""Holland RIASEC Career Assessment, Bộ GD&ĐT Nguyện vọng Optimizer (Thông tư 06/2026), and Grounded Local AI Advisor."""

from __future__ import annotations

import re
from typing import Any

from backend.data_loader import DataStore, get_store, normalize_vi
from backend.engine.predictor import enrich_major
from backend.engine.score_converter import calculate_moet_priority, clamp, convert_score, lookup_ielts_band

RIASEC_ORDER = ("R", "I", "A", "S", "E", "C")
BAND_ORDER = {"LOW": 0, "MID": 1, "HIGH": 2}

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "CNTT & AI": [
        "cntt", "cong nghe thong tin", "khoa hoc may tinh", "tri tue nhan tao",
        "ai", "phan mem", "du lieu", "an toan thong tin", "data", "it", "lap trinh",
    ],
    "Kỹ thuật & Bán dẫn": [
        "ky thuat", "ban dan", "vi mach", "tu dong hoa", "co khi", "co dien tu",
        "dien tu", "vien thong", "xay dung", "o to", "chip", "nano", "robot",
    ],
    "Kinh tế & Quản trị": [
        "kinh te", "quan tri", "marketing", "kinh doanh", "thuong mai", "qtkt", "qtkd",
    ],
    "Tài chính - Ngân hàng": [
        "tai chinh", "ngan hang", "ke toan", "kiem toan", "fintech", "chung khoan",
    ],
    "Y - Dược": [
        "y khoa", "bac si", "duoc", "rang ham mat", "dieu duong", "y te", "y duoc", "benh vien",
    ],
    "Ngôn ngữ & Truyền thông": [
        "ngon ngu", "truyen thong", "bao chi", "quan he quoc te", "tieng anh", "tieng trung",
        "tieng nhat", "tieng han", "da phuong tien",
    ],
    "Sư phạm & Xã hội": [
        "su pham", "giao vien", "tam ly", "xa hoi", "giao duc",
    ],
    "Luật & Hành chính": [
        "luat", "phap ly", "hanh chinh", "toa an", "luat su",
    ],
    "Logistics & Chuỗi cung ứng": [
        "logistics", "chuoi cung ung", "xuat nhap khau", "hang hai", "cang bien", "van tai",
    ],
}


def _is_pedagogy_major(item: dict[str, Any]) -> bool:
    """Detect Sư phạm (teacher-training) programs subject to Thông tư 06/2026 NV1–NV5 cap."""
    name_norm = normalize_vi(item.get("major_name", ""))
    return "su pham" in name_norm or "giao duc" in name_norm


def assess_career(
    answers: dict[str, float | int],
    score: float | None = None,
    exam_block: str = "A00",
    region: str | None = None,
    max_tuition: float | None = None,
    store: DataStore | None = None,
) -> dict[str, Any]:
    """
    Score Holland RIASEC 18-item quiz (0..100 per dimension) and rank recommended majors
    by composite Career-Fit Score: 50% Holland overlap + 30% Score feasibility + 20% Budget/Region match.
    """
    ds = store or get_store()
    assessment = ds.career_assessment
    questions = assessment["questions"]
    profiles = assessment["profiles"]

    ans_upper = {str(k).strip().upper(): float(v) for k, v in (answers or {}).items()}
    dim_buckets: dict[str, list[tuple[float, float]]] = {d: [] for d in RIASEC_ORDER}

    for idx, q in enumerate(questions, start=1):
        qid = str(q["id"]).upper()
        dim = str(q["dimension"]).upper()
        weight = float(q.get("weight", 1.0))

        val: float | None = None
        for candidate_key in (qid, f"Q{idx}", str(idx)):
            if candidate_key in ans_upper:
                val = ans_upper[candidate_key]
                break
        if val is None:
            val = 3.0
        val = clamp(val, 1.0, 5.0)
        dim_buckets[dim].append((val, weight))

    riasec_scores: dict[str, float] = {}
    for dim in RIASEC_ORDER:
        items = dim_buckets[dim]
        if items:
            w_sum = sum(w for _, w in items)
            avg = sum(v * w for v, w in items) / max(w_sum, 1e-9)
            normalized = round(((avg - 1.0) / 4.0) * 100.0, 1)
        else:
            normalized = 50.0
        riasec_scores[dim] = normalized

    ranked_dims = sorted(
        RIASEC_ORDER,
        key=lambda d: (-riasec_scores[d], RIASEC_ORDER.index(d)),
    )
    top_codes = ranked_dims[:2]
    top3_codes = ranked_dims[:3]
    primary_profile = profiles[top_codes[0]]
    secondary_profile = profiles[top_codes[1]]
    primary_cats = set(primary_profile.get("recommended_categories", []))
    secondary_cats = set(secondary_profile.get("recommended_categories", []))

    block_key = (exam_block or "").strip().upper()
    if block_key and block_key not in ds.exam_metadata["exam_blocks"]:
        block_key = ""
    region_norm = normalize_vi(region) if region and normalize_vi(region) not in ("", "all", "tat ca", "toan quoc") else ""

    candidates = [
        (m, u) for m, u in ds.all_majors
        if not block_key or block_key in m.get("exam_blocks", [])
    ]
    if len(candidates) < 6:
        candidates = list(ds.all_majors)

    scored_majors: list[dict[str, Any]] = []
    for major, uni in candidates:
        enriched = enrich_major(major, uni, student_score=score)
        m_codes = [c.upper() for c in major.get("holland_codes", []) if c.upper() in riasec_scores]

        if m_codes:
            if len(m_codes) == 1:
                base_h = riasec_scores[m_codes[0]]
            else:
                base_h = 0.65 * riasec_scores[m_codes[0]] + 0.35 * riasec_scores[m_codes[1]]
            bonus = 0.0
            if m_codes[0] == top_codes[0]:
                bonus += 10.0
            elif m_codes[0] in top_codes:
                bonus += 6.0
            elif m_codes[0] in top3_codes:
                bonus += 3.0
            if len(m_codes) > 1 and m_codes[1] in top3_codes:
                bonus += 4.0
            if major["category"] in primary_cats:
                bonus += 6.0
            elif major["category"] in secondary_cats:
                bonus += 3.0
            holland_match_pct = round(clamp(base_h * 0.88 + bonus, 10.0, 100.0), 1)
        else:
            holland_match_pct = 50.0

        if score is not None and enriched["probability_pct"] is not None:
            prob = float(enriched["probability_pct"])
            if 55.0 <= prob <= 90.0:
                feasibility_pct = 95.0 + (prob - 55.0) * (5.0 / 35.0)
            elif prob > 90.0:
                feasibility_pct = 92.0 - (prob - 90.0) * 0.5
            elif prob >= 40.0:
                feasibility_pct = 78.0 + (prob - 40.0) * (17.0 / 15.0)
            else:
                feasibility_pct = 20.0 + (prob / 40.0) * 58.0
            feasibility_pct = round(clamp(feasibility_pct, 15.0, 100.0), 1)
        else:
            feasibility_pct = 75.0

        region_score = 100.0
        if region_norm and normalize_vi(uni.get("region", "")) != region_norm:
            region_score = 35.0

        budget_score = 100.0
        if max_tuition is not None and float(max_tuition) > 0:
            tuition = float(major.get("tuition_m", 0.0))
            if tuition > float(max_tuition):
                over_ratio = (tuition - float(max_tuition)) / max(float(max_tuition), 1.0)
                budget_score = clamp(100.0 - over_ratio * 120.0, 10.0, 90.0)

        pref_score = 0.5 * region_score + 0.5 * budget_score
        career_fit_score = round(
            clamp(0.50 * holland_match_pct + 0.30 * feasibility_pct + 0.20 * pref_score, 0.0, 100.0),
            1,
        )

        enriched["holland_match_pct"] = holland_match_pct
        enriched["feasibility_pct"] = feasibility_pct
        enriched["career_fit_score"] = career_fit_score
        scored_majors.append(enriched)

    scored_majors.sort(
        key=lambda item: (
            -item["career_fit_score"],
            -item["holland_match_pct"],
            -item["predicted_2027"],
        )
    )

    return {
        "riasec_scores": riasec_scores,
        "top_codes": top_codes,
        "primary_profile": primary_profile,
        "secondary_profile": secondary_profile,
        "recommended_majors": scored_majors[:15],
    }


def _compute_portfolio_probability(probs_pct: list[float]) -> float:
    """
    Conservative correlated portfolio admission probability:
    max_p + 0.55 * (1 - max_p) * (1 - prod(1 - p_i for others)), capped at 99.0%.
    """
    if not probs_pct:
        return 0.0
    probs = [clamp(p / 100.0, 0.0, 0.99) for p in probs_pct]
    max_p = max(probs)
    removed = False
    prod_fail_others = 1.0
    for p in probs:
        if not removed and p == max_p:
            removed = True
            continue
        prod_fail_others *= (1.0 - p)
    overall = max_p + 0.55 * (1.0 - max_p) * (1.0 - prod_fail_others)
    return round(min(99.0, overall * 100.0), 1)


def optimize_wishlist(
    score: float,
    exam_block: str = "A00",
    major_ids: list[str] | None = None,
    store: DataStore | None = None,
) -> dict[str, Any]:
    """
    Analyze and optimize a student's NV1..NVn wishlist according to Bộ GD&ĐT sequential virtual filtering
    and Thông tư 06/2026/TT-BGDĐT (max 15 wishes, Sư phạm within NV1–NV5):
    Thử thách (LOW) first -> Vừa sức (MID) middle -> An toàn (HIGH) last,
    ordered by descending predicted_2027 within each band.
    """
    ds = store or get_store()
    reg_2026 = ds.exam_metadata.get("priority_rules", {}).get("regulation_2026", {})
    max_wishes = int(reg_2026.get("max_wishes", 15))
    pedagogy_max_rank = int(reg_2026.get("pedagogy_max_wish_rank", 5))

    student_score = round(clamp(float(score), 0.0, 30.0), 2)
    block_key = (exam_block or "A00").strip().upper()
    if block_key not in ds.exam_metadata["exam_blocks"]:
        block_key = "A00"

    seen: set[str] = set()
    current_items: list[dict[str, Any]] = []
    for mid in (major_ids or []):
        pair = ds.get_major(mid)
        if not pair:
            continue
        major, uni = pair
        real_id = major["major_id"]
        if real_id in seen:
            continue
        seen.add(real_id)
        enriched = enrich_major(major, uni, student_score=student_score)
        enriched["supports_exam_block"] = block_key in major.get("exam_blocks", [])
        current_items.append(enriched)

    current_order = [
        {**item, "nv_order": idx}
        for idx, item in enumerate(current_items, start=1)
    ]

    sorted_items = sorted(
        current_items,
        key=lambda item: (
            BAND_ORDER.get(str(item["tier_code"]), 1),
            -float(item["predicted_2027"]),
            -float(item["cutoff_2026"]),
            item["major_id"],
        ),
    )
    optimized_order = [
        {**item, "nv_order": idx}
        for idx, item in enumerate(sorted_items, start=1)
    ]

    is_already_optimal = [m["major_id"] for m in current_order] == [m["major_id"] for m in optimized_order]

    safe_count = sum(1 for m in current_order if m["tier_code"] == "HIGH")
    match_count = sum(1 for m in current_order if m["tier_code"] == "MID")
    reach_count = sum(1 for m in current_order if m["tier_code"] == "LOW")

    overall_prob = _compute_portfolio_probability([float(m["probability_pct"]) for m in current_order])

    if not current_order:
        risk_level = "Chưa có nguyện vọng"
    elif safe_count == 0 and match_count == 0:
        risk_level = "Rủi ro rất cao"
    elif safe_count == 0:
        risk_level = "Rủi ro cao"
    elif overall_prob >= 85.0 and safe_count >= 1:
        risk_level = "An toàn tốt"
    else:
        risk_level = "Cân bằng"

    warnings: list[str] = []
    if not current_order:
        warnings.append(
            f"Danh sách nguyện vọng đang trống. Hãy thêm ít nhất 3–6 ngành (tối đa {max_wishes} NV theo Thông tư 06/2026/TT-BGDĐT, kết hợp Thử thách, Vừa sức và An toàn) để tối ưu thứ tự lọc ảo."
        )
    else:
        if len(current_order) > max_wishes:
            warnings.append(
                f"Vượt trần nguyện vọng Thông tư 06/2026/TT-BGDĐT: Bạn đang chọn {len(current_order)} nguyện vọng, "
                f"vượt mức tối đa {max_wishes} nguyện vọng được phép đăng ký trên hệ thống Bộ GD&ĐT. Hãy lọc bỏ bớt để còn <= {max_wishes} NV."
            )

        late_pedagogy = [
            f"{m['major_name']} (NV{m['nv_order']})"
            for m in current_order
            if _is_pedagogy_major(m) and m["nv_order"] > pedagogy_max_rank
        ]
        if late_pedagogy:
            warnings.append(
                f"Lưu ý quy chế Sư phạm (Thông tư 06/2026/TT-BGDĐT): Các ngành đào tạo giáo viên chỉ được xét tuyển từ NV1 đến NV{pedagogy_max_rank}. "
                f"Cần đưa lên nhóm NV1–NV{pedagogy_max_rank}: {', '.join(late_pedagogy[:3])}."
            )

        if safe_count == 0:
            warnings.append(
                "Nguy cơ trượt toàn bộ: Danh sách hiện chưa có nguyện vọng An toàn nào (xác suất >= 70%). "
                "Bạn nên bổ sung ít nhất 1–2 ngành An toàn ở cuối danh sách làm chốt chặn."
            )

        has_band_inversion = False
        seen_band_max = -1
        for item in current_order:
            b = BAND_ORDER.get(str(item["tier_code"]), 1)
            if b < seen_band_max:
                has_band_inversion = True
                break
            seen_band_max = max(seen_band_max, b)

        if has_band_inversion:
            warnings.append(
                "Thứ tự chưa tối ưu theo thuật toán lọc ảo Bộ GD&ĐT: Có nguyện vọng An toàn/Vừa sức đang xếp trước nguyện vọng Thử thách hoặc điểm cao hơn. "
                "Nếu đỗ NV trên, hệ thống sẽ dừng ngay và không xét các NV bên dưới — hãy nhấn 'Tối ưu thứ tự NV'."
            )
        elif not is_already_optimal:
            warnings.append(
                "Thứ tự trong cùng nhóm nguy cơ có thể tối ưu thêm bằng cách đưa ngành có điểm dự báo 2027 cao hơn lên trước."
            )

        if len(current_order) >= 3 and reach_count == len(current_order):
            warnings.append(
                "Phân bổ lệch: 100% nguyện vọng đang thuộc nhóm Thử thách (< 40%). Cần bổ sung ngay ngành Vừa sức và An toàn."
            )

        unique_unis = {m["uni_id"] for m in current_order}
        if len(current_order) >= 3 and len(unique_unis) == 1:
            warnings.append(
                "Độ đa dạng trường thấp: Tất cả nguyện vọng đang tập trung vào 1 trường duy nhất. Nên mở rộng thêm 1–2 trường tương đương để giảm rủi ro biến động điểm chuẩn cục bộ."
            )

        unsupported = [m["major_name"] for m in current_order if not m["supports_exam_block"]]
        if unsupported:
            warnings.append(
                f"Lưu ý tổ hợp {block_key}: Có {len(unsupported)} ngành trong danh sách không xét tuyển bằng khối {block_key} ({', '.join(unsupported[:2])})."
            )

    preferred_cats = {m["category"] for m in current_order}
    preferred_regions = {m["region"] for m in current_order}
    suggested_safe_additions: list[dict[str, Any]] = []

    if safe_count < 2:
        safe_candidates: list[tuple[int, float, dict[str, Any]]] = []
        for major, uni in ds.all_majors:
            if major["major_id"] in seen:
                continue
            if block_key and block_key not in major.get("exam_blocks", []):
                continue
            enriched = enrich_major(major, uni, student_score=student_score)
            if enriched["tier_code"] != "HIGH":
                continue
            relevance = 0
            if major["category"] in preferred_cats:
                relevance += 2
            if uni["region"] in preferred_regions:
                relevance += 1
            safe_candidates.append((relevance, float(enriched["predicted_2027"]), enriched))

        safe_candidates.sort(key=lambda t: (-t[0], -t[1], t[2]["major_id"]))
        suggested_safe_additions = [item[2] for item in safe_candidates[:5]]

    return {
        "student_score": student_score,
        "exam_block": block_key,
        "current_order": current_order,
        "optimized_order": optimized_order,
        "is_already_optimal": is_already_optimal,
        "portfolio_metrics": {
            "total": len(current_order),
            "safe_count": safe_count,
            "match_count": match_count,
            "reach_count": reach_count,
            "overall_admission_prob_pct": overall_prob,
            "risk_level": risk_level,
        },
        "warnings": warnings,
        "suggested_safe_additions": suggested_safe_additions,
    }


def _extract_score_from_message(msg_norm: str) -> float | None:
    """Extract a 30-point score from Vietnamese user text without confusing years (2022–2027), Thông tư 06/2026, or IELTS bands."""
    cleaned = re.sub(r"ielts\s*\d(?:[.,]\d)?", " ", msg_norm)
    cleaned = re.sub(r"thong tu\s*\d+/\d+", " ", cleaned)
    cleaned = re.sub(r"\b20[12]\d\b", " ", cleaned)
    cleaned = re.sub(r"\b\d+\s*(?:nguyen vong|nv)\b", " ", cleaned)
    matches = re.findall(r"\b(1[4-9]|2[0-9]|30)(?:[.,](\d{1,2}))?\b", cleaned)
    for whole, frac in matches:
        val = float(f"{whole}.{frac}" if frac else whole)
        if 14.0 <= val <= 30.0:
            return round(val, 2)
    return None


def _extract_exam_block(msg_norm: str, valid_blocks: set[str]) -> str | None:
    for m in re.findall(r"\b([abcd]\d{2})\b", msg_norm):
        cand = m.upper()
        if cand in valid_blocks:
            return cand
    return None


def _extract_region(msg_norm: str) -> str | None:
    if any(k in msg_norm for k in ("mien bac", "ha noi", "hai phong", "ngoai bac", "phia bac")):
        return "Bắc"
    if any(k in msg_norm for k in ("mien trung", "da nang", "hue", "vinh", "quy nhon")):
        return "Trung"
    if any(k in msg_norm for k in ("mien nam", "tp.hcm", "tphcm", "tp hcm", "sai gon", "ho chi minh", "can tho")):
        return "Nam"
    return None


def _extract_category(msg_norm: str) -> str | None:
    best_cat = None
    best_hits = 0
    for cat, kws in CATEGORY_KEYWORDS.items():
        hits = sum(1 for kw in kws if kw in msg_norm)
        if hits > best_hits:
            best_hits = hits
            best_cat = cat
    return best_cat


def _find_mentioned_universities(msg_norm: str, store: DataStore) -> list[dict[str, Any]]:
    matched: list[dict[str, Any]] = []
    seen: set[str] = set()
    for uni in store.universities:
        uid = uni["id"]
        tokens = [
            normalize_vi(uni["code"]),
            normalize_vi(uni["short_name"]),
            normalize_vi(uni["name"]),
        ]
        short_clean = re.sub(r"^(dai hoc|hoc vien)\s+", "", tokens[2]).strip()
        hit = False
        if tokens[0] and re.search(rf"\b{re.escape(tokens[0])}\b", msg_norm):
            hit = True
        elif tokens[1] and len(tokens[1]) >= 2 and re.search(rf"\b{re.escape(tokens[1])}\b", msg_norm):
            hit = True
        elif short_clean and len(short_clean) >= 5 and short_clean in msg_norm:
            hit = True
        if hit and uid not in seen:
            seen.add(uid)
            matched.append(uni)
    if not matched and "bach khoa" in msg_norm:
        for code in ("BKA", "QSB", "DDK"):
            u = store.get_university(code)
            if u:
                matched.append(u)
    return matched


def advisor_chat(
    message: str,
    context: dict[str, Any] | None = None,
    store: DataStore | None = None,
) -> dict[str, Any]:
    """
    Grounded, zero-hallucination local Vietnamese admission advisor backed strictly by
    2022–2026 official dataset, 2026 THPT score distributions, Thông tư 06/2026/TT-BGDĐT, and 2027 forecasts.
    """
    ds = store or get_store()
    ctx = context or {}
    msg_norm = normalize_vi(message)
    reg_2026 = ds.exam_metadata.get("priority_rules", {}).get("regulation_2026", {})

    valid_blocks = set(ds.exam_metadata["exam_blocks"].keys())
    msg_score = _extract_score_from_message(msg_norm)
    ctx_score = ctx.get("score")
    effective_score = msg_score if msg_score is not None else (float(ctx_score) if ctx_score is not None else 25.5)
    effective_score = round(clamp(effective_score, 14.0, 30.0), 2)

    exam_block = _extract_exam_block(msg_norm, valid_blocks) or str(ctx.get("exam_block") or "A00").upper()
    if exam_block not in valid_blocks:
        exam_block = "A00"

    region = _extract_region(msg_norm) or ctx.get("region")
    if region and normalize_vi(str(region)) in ("", "all", "tat ca", "toan quoc"):
        region = None

    max_tuition = ctx.get("max_tuition")
    top_holland = [str(c).upper() for c in (ctx.get("top_holland_codes") or []) if str(c).upper() in RIASEC_ORDER]
    wishlist_ids = list(ctx.get("wishlist_ids") or [])

    category = _extract_category(msg_norm)
    mentioned_unis = _find_mentioned_universities(msg_norm, ds)

    referenced_majors: list[dict[str, Any]] = []
    follow_ups: list[str] = []

    # Intent 0: Thông tư 06/2026/TT-BGDĐT & Quy chế mới 2026-2027
    if any(k in msg_norm for k in ("thong tu 06", "06/2026", "quy che moi", "quy che 2026", "quy che 2027")):
        official_floor = float(reg_2026.get("hoc_ba_official_floor_2026", 15.0))
        safe_floor = float(reg_2026.get("hoc_ba_min_thpt_score", 16.0))
        max_methods = int(reg_2026.get("max_admission_methods", 5))
        max_wishes = int(reg_2026.get("max_wishes", 15))
        ped_rank = int(reg_2026.get("pedagogy_max_wish_rank", 5))
        max_fl = float(reg_2026.get("max_foreign_lang_bonus_30", 1.5))
        max_total = float(reg_2026.get("max_certificate_bonus_30", 3.0))

        reply = (
            "### Điểm mới cốt lõi trong Thông tư 06/2026/TT-BGDĐT (áp dụng tuyển sinh 2026–2027)\n\n"
            f"- **Quy đổi bách phân vị bắt buộc**: Mọi phương thức/tổ hợp (THPT, ĐGNL HSA/V-ACT, ĐGTD TSA, Học bạ) phải quy đổi tương đương về cùng thang điểm dựa trên phân vị.\n"
            f"- **Siết xét Học bạ THPT**: Bắt buộc dùng đủ **6 học kỳ** (Toán hoặc Ngữ văn chiếm `>= 1/3` trọng số) và thí sinh phải đạt ngưỡng sàn 3 môn thi tốt nghiệp THPT tối thiểu **`{official_floor:.1f}/30`** (văn bản ban hành chính thức; mốc tham khảo an toàn **`{safe_floor:.1f}/30`**).\n"
            f"- **Giới hạn nguyện vọng & phương thức**: Mỗi trường tối đa **`{max_methods}` phương thức** xét tuyển; thí sinh đăng ký tối đa **`{max_wishes}` nguyện vọng** (riêng ngành **Sư phạm** chỉ xét trong phạm vi **`NV1 – NV{ped_rank}`**).\n"
            f"- **Chứng chỉ ngoại ngữ (IELTS...) không tính lặp**: Chỉ chọn quy đổi điểm môn Tiếng Anh **HOẶC** cộng điểm khuyến khích tối đa **`{max_fl:.1f}/30`**; tổng mọi điểm cộng toàn hồ sơ không vượt quá **`{max_total:.1f}/30`**.\n"
            "- **Điểm ưu tiên khu vực/đối tượng**: Giữ nguyên công thức giảm tuyến tính từ mốc `22,5/30` (`[(30 - điểm)/7,5] × ưu tiên gốc`)."
        )
        follow_ups = [
            f"{effective_score:.2f} điểm khối {exam_block} năm 2027 nên chọn trường nào?",
            "Điểm ưu tiên KV1 trên 22.5 tính thế nào?",
            "Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027",
        ]
        return {
            "reply_markdown": reply,
            "referenced_majors": referenced_majors,
            "follow_up_prompts": follow_ups,
        }

    # Intent 1: MOET Priority Rules (>= 22.5 diminishing bonus)
    if any(k in msg_norm for k in ("uu tien", "kv1", "kv2", "ut1", "ut2", "22.5", "22,5", "cong diem khu vuc")):
        region_code = "KV1"
        for rc in ("KV2-NT", "KV1", "KV2", "KV3"):
            if normalize_vi(rc) in msg_norm:
                region_code = rc
                break
        policy_code = "NONE"
        for pc in ("UT1", "UT2"):
            if normalize_vi(pc) in msg_norm:
                policy_code = pc
                break

        sample_score = msg_score if msg_score is not None else (float(ctx_score) if ctx_score is not None else 24.0)
        calc = calculate_moet_priority(sample_score, region_code=region_code, policy_code=policy_code, store=ds)

        reply = (
            f"### Quy tắc tính điểm ưu tiên Bộ GD&ĐT (giữ nguyên theo Thông tư 06/2026/TT-BGDĐT)\n\n"
            f"- **Dưới 22,5 điểm**: Giữ nguyên **100%** điểm ưu tiên khu vực + đối tượng.\n"
            f"- **Từ 22,5 điểm trở lên**: Áp dụng công thức giảm tuyến tính:\n"
            f"  `Điểm ưu tiên thực nhận = [(30 - Tổng điểm 3 môn) / 7,5] × Mức ưu tiên quy định`\n\n"
            f"**Mức ưu tiên gốc theo quy chế**:\n"
            f"- Khu vực: `KV1 (+0,75)` · `KV2-NT (+0,50)` · `KV2 (+0,25)` · `KV3 (0,00)`\n"
            f"- Đối tượng: `UT1 (+2,00)` · `UT2 (+1,00)`\n\n"
            f"**Ví dụ tính ngay cho mức {sample_score:.2f} điểm ({calc['region_code']} + {calc['policy_code']})**:\n"
            f"- Ưu tiên gốc: `+{calc['raw_bonus']:.2f}đ`\n"
            f"- Hệ số giảm: `{calc['taper_ratio']:.4f}` → Thực nhận: **`+{calc['effective_bonus']:.2f}đ`** (giảm `{calc['tapered_loss']:.2f}đ`)\n"
            f"- **Điểm xét tuyển cuối cùng: `{calc['final_score']:.2f}/30`**."
        )
        follow_ups = [
            f"{calc['final_score']:.2f} điểm khối {exam_block} năm 2027 nên chọn ngành nào?",
            "Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?",
            "Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027",
        ]
        return {
            "reply_markdown": reply,
            "referenced_majors": referenced_majors,
            "follow_up_prompts": follow_ups,
        }

    # Intent 2: IELTS / ĐGNL HSA / V-ACT / TSA / Học bạ conversion
    if any(k in msg_norm for k in ("ielts", "hsa", "v-act", "vact", "tsa", "dgnl", "dgtd", "danh gia nang luc", "danh gia tu duy", "hoc ba", "quy doi")):
        lines = ["### Bảng quy đổi điểm đa phương thức (Phổ điểm 2026 & Thông tư 06/2026/TT-BGDĐT)\n"]
        ielts_m = re.search(r"ielts\s*(\d(?:[.,]\d)?)", msg_norm)
        if ielts_m or "ielts" in msg_norm:
            band = float(ielts_m.group(1).replace(",", ".")) if ielts_m else 6.5
            info = lookup_ielts_band(band, ds.exam_metadata)
            if info and info["eligible"]:
                lines.append(
                    f"- **IELTS {info['label']}**: Quy đổi **`{info['english_10']:.1f}/10`** môn Tiếng Anh "
                    f"**HOẶC** cộng điểm khuyến khích tối đa **`+{info['bonus_30']:.2f}đ`** (không tính lặp theo Thông tư 06/2026; tổng điểm cộng `<= 3,0/30`). *{info['note']}*"
                )
            else:
                lines.append("- Chứng chỉ IELTS từ **5.0 trở lên** mới bắt đầu được quy đổi 8,0 điểm Tiếng Anh tại nhiều trường.")

        hsa_m = re.search(r"(?:hsa|dgnl ha noi)\s*(\d{2,3}(?:[.,]\d)?)", msg_norm)
        vact_m = re.search(r"(?:v-?act|dgnl tphcm|dgnl tp hcm)\s*(\d{3,4})", msg_norm)
        tsa_m = re.search(r"(?:tsa|dgtd)\s*(\d{2,3}(?:[.,]\d)?)", msg_norm)

        if hsa_m:
            raw_v = float(hsa_m.group(1).replace(",", "."))
            conv = convert_score(method="HSA", raw_score=raw_v, exam_block=exam_block, store=ds)
            lines.append(
                f"- **ĐGNL ĐHQGHN (HSA 2026) {raw_v:g}/150** ≈ **`{conv['converted_base_30']:.2f}/30`** THPT 2026 "
                f"(Top `{conv['top_percent']:.1f}%` khối {exam_block})."
            )
            effective_score = conv["final_score"]
        elif vact_m:
            raw_v = float(vact_m.group(1))
            conv = convert_score(method="V-ACT", raw_score=raw_v, exam_block=exam_block, store=ds)
            lines.append(
                f"- **ĐGNL ĐHQG TP.HCM (V-ACT 2026) {raw_v:g}/1200** ≈ **`{conv['converted_base_30']:.2f}/30`** THPT 2026 "
                f"(Top `{conv['top_percent']:.1f}%` khối {exam_block})."
            )
            effective_score = conv["final_score"]
        elif tsa_m:
            raw_v = float(tsa_m.group(1).replace(",", "."))
            conv = convert_score(method="TSA", raw_score=raw_v, exam_block=exam_block, store=ds)
            lines.append(
                f"- **ĐGTD Bách khoa HN (TSA 2026) {raw_v:g}/100** ≈ **`{conv['converted_base_30']:.2f}/30`** THPT 2026 "
                f"(Top `{conv['top_percent']:.1f}%` khối {exam_block})."
            )
            effective_score = conv["final_score"]
        else:
            conv = convert_score(method="THPT", raw_score=effective_score, exam_block=exam_block, store=ds)
            eq = conv["equivalents"]
            lines.append(
                f"- Với mặt bằng **`{effective_score:.2f}/30` THPT 2026**, mức quy đổi bách phân vị tương đương là:\n"
                f"  - **HSA 2026 (ĐHQGHN, TB 79,39/150)**: `~{eq['hsa']:.1f}/150`\n"
                f"  - **V-ACT 2026 (ĐHQG TP.HCM, TB 681/1200)**: `~{eq['vact']:.1f}/1200`\n"
                f"  - **TSA 2026 (ĐH Bách khoa HN, TB 54,96/100)**: `~{eq['tsa']:.2f}/100`"
            )
            lines.append(
                "- **Xét Học bạ THPT (Thông tư 06/2026)**: Bắt buộc dùng đủ **6 học kỳ** (Toán/Văn `>= 1/3` trọng số) kèm sàn thi tốt nghiệp THPT **`15,0/30`** chính thức (`16,0/30` mốc an toàn); ví dụ 27,0 học bạ quy đổi tương đương `~24,8` điểm THPT 2026."
            )

        lines.append("\nBạn có thể mở tab **Quy đổi Điểm** để tính chính xác kèm điểm ưu tiên khu vực & đối tượng.")
        follow_ups = [
            f"{effective_score:.2f} điểm khối {exam_block} năm 2027 nên chọn trường nào?",
            "Điểm ưu tiên KV1 trên 22.5 tính thế nào?",
            "So sánh điểm chuẩn 2026 và dự báo 2027 của HUST vs UET",
        ]
        return {
            "reply_markdown": "\n".join(lines),
            "referenced_majors": referenced_majors,
            "follow_up_prompts": follow_ups,
        }

    # Intent 3: Compare 2+ universities mentioned explicitly
    if len(mentioned_unis) >= 2 and any(k in msg_norm for k in ("so sanh", "vs", "hay", "khac nhau", "nen chon")):
        u_pair = mentioned_unis[:3]
        lines = [f"### So sánh nhanh 2026–2027: {' vs '.join(u['short_name'] for u in u_pair)}\n"]
        for u in u_pair:
            u_majors = u.get("majors", [])
            if category:
                cat_m = [m for m in u_majors if m["category"] == category]
                if cat_m:
                    u_majors = cat_m
            enriched_list = [enrich_major(m, u, student_score=effective_score) for m in u_majors]
            enriched_list.sort(key=lambda x: -x["predicted_2027"])
            c26_min = min(x["cutoff_2026"] for x in enriched_list)
            c26_max = max(x["cutoff_2026"] for x in enriched_list)
            p27_min = min(x["predicted_2027"] for x in enriched_list)
            p27_max = max(x["predicted_2027"] for x in enriched_list)
            lines.append(
                f"- **{u['name']} ({u['short_name']} · {u['code']})** — {u['city']} ({u['type']}, {u['tier']}):\n"
                f"  - Học phí tham khảo: **`{u['tuition_min_m']} – {u['tuition_max_m']} triệu/năm`**\n"
                f"  - Điểm chuẩn chính thức 2026: **`{c26_min:.2f} – {c26_max:.2f}`** → Dự báo 2027: **`{p27_min:.2f} – {p27_max:.2f}`**\n"
                f"  - Điểm nổi bật: {u['highlights']}"
            )
            referenced_majors.extend(enriched_list[:2])

        lines.append(
            f"\nVới mức điểm **`{effective_score:.2f}`**, bạn có thể nhấn **So sánh** trên từng ngành bên dưới để xem biểu đồ điểm chuẩn 6 năm `2022–2027` chồng lớp."
        )
        follow_ups = [
            f"Với {effective_score:.2f} điểm khối {exam_block}, ngành nào ở {u_pair[0]['short_name']} vừa sức 2027?",
            "Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027",
            "Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?",
        ]
        return {
            "reply_markdown": "\n".join(lines),
            "referenced_majors": referenced_majors[:6],
            "follow_up_prompts": follow_ups,
        }

    # Intent 4: Wishlist / Nguyện vọng ordering strategy
    if any(k in msg_norm for k in ("nguyen vong", "xep nv", "loc ao", "truot", "chien luoc", "wishlist")):
        max_wishes = int(reg_2026.get("max_wishes", 15))
        ped_rank = int(reg_2026.get("pedagogy_max_wish_rank", 5))
        lines = [
            "### Chiến lược sắp xếp Nguyện vọng 2027 (Lọc ảo Bộ GD&ĐT & Thông tư 06/2026)\n",
            f"Hệ thống lọc ảo duyệt **tuần tự từ NV1 trở xuống** (trúng tuyển 01 NV cao nhất và dừng xét NV dưới). Theo Thông tư 06/2026/TT-BGDĐT, thí sinh được đăng ký tối đa **`{max_wishes}` nguyện vọng** (riêng ngành **Sư phạm** chỉ xét trong **`NV1–NV{ped_rank}`**). Công thức 3 tầng chuẩn HUST Pathfinder:\n",
            "1. **Tầng 1 — Mơ ước / Thử thách (NV1–NV2, xác suất < 40%)**: Đặt ngành yêu thích nhất, dự báo 2027 cao hơn điểm của bạn `0,5 – 1,5đ`.\n",
            "2. **Tầng 2 — Mục tiêu / Vừa sức (NV3–NV5, xác suất 40% – 69,9%)**: Trọng tâm thực tế, chênh lệch khoảng `±0,5đ` so với dự báo 2027.\n",
            "3. **Tầng 3 — An toàn / Chốt chặn (NV6+, xác suất ≥ 70%)**: Bắt buộc có ít nhất **1–2 ngành** thấp hơn điểm của bạn `≥ 1,0đ` để đảm bảo không trượt toàn bộ.\n",
        ]

        if wishlist_ids:
            opt = optimize_wishlist(effective_score, exam_block=exam_block, major_ids=wishlist_ids, store=ds)
            pm = opt["portfolio_metrics"]
            lines.append(
                f"**Đánh giá nhanh danh sách {pm['total']} NV hiện tại của bạn ({effective_score:.2f}đ · {exam_block})**:\n"
                f"- Phân bổ: **`{pm['reach_count']} Thử thách`** · **`{pm['match_count']} Vừa sức`** · **`{pm['safe_count']} An toàn`**\n"
                f"- Xác suất đỗ ít nhất 1 NV: **`{pm['overall_admission_prob_pct']:.1f}%`** ({pm['risk_level']})"
            )
            if opt["warnings"]:
                for w in opt["warnings"][:2]:
                    lines.append(f"- ⚠️ {w}")
            referenced_majors = (opt["suggested_safe_additions"] or opt["optimized_order"])[:4]
        else:
            pool = [
                enrich_major(m, u, student_score=effective_score)
                for m, u in ds.all_majors
                if exam_block in m.get("exam_blocks", [])
                and (not region or normalize_vi(u["region"]) == normalize_vi(str(region)))
            ]
            reaches = sorted([x for x in pool if x["tier_code"] == "LOW"], key=lambda x: abs(x["margin"]))[:2]
            matches = sorted([x for x in pool if x["tier_code"] == "MID"], key=lambda x: abs(x["margin"]))[:2]
            safes = sorted([x for x in pool if x["tier_code"] == "HIGH"], key=lambda x: -x["predicted_2027"])[:2]
            referenced_majors = reaches + matches + safes
            lines.append(
                f"**Gợi ý khung NV mẫu 2027 cho mức `{effective_score:.2f}đ` khối `{exam_block}`**: "
                f"Đã chọn sẵn {len(referenced_majors)} ngành phân tầng Thử thách → Vừa sức → An toàn bên dưới để bạn bấm **+ Thêm NV** ngay."
            )

        follow_ups = [
            f"Với {effective_score:.2f}đ khối {exam_block}, nhóm ngành An toàn 2027 tốt nhất là gì?",
            "Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?",
            "Điểm ưu tiên KV1 trên 22.5 tính thế nào?",
        ]
        return {
            "reply_markdown": "\n".join(lines),
            "referenced_majors": referenced_majors[:6],
            "follow_up_prompts": follow_ups,
        }

    # Intent 5 & Default: Grounded Major/University Recommendation for 2027
    pool = []
    uni_ids_filter = {u["id"] for u in mentioned_unis}

    for major, uni in ds.all_majors:
        if uni_ids_filter and uni["id"] not in uni_ids_filter:
            continue
        if not uni_ids_filter and exam_block not in major.get("exam_blocks", []):
            continue
        if region and not uni_ids_filter and normalize_vi(uni["region"]) != normalize_vi(str(region)):
            continue
        if category and major["category"] != category:
            continue
        if max_tuition is not None and float(major["tuition_m"]) > float(max_tuition):
            continue
        pool.append(enrich_major(major, uni, student_score=effective_score))

    if not pool and (category or region or max_tuition is not None):
        for major, uni in ds.all_majors:
            if uni_ids_filter and uni["id"] not in uni_ids_filter:
                continue
            if category and major["category"] != category:
                continue
            pool.append(enrich_major(major, uni, student_score=effective_score))

    if top_holland:
        pool.sort(
            key=lambda x: (
                -(1 if any(c in top_holland for c in x["holland_codes"]) else 0),
                abs(float(x["margin"] or 0.0)),
                -float(x["predicted_2027"]),
            )
        )
    else:
        pool.sort(key=lambda x: (abs(float(x["margin"] or 0.0)), -float(x["predicted_2027"])))

    top_picks = pool[:6]
    referenced_majors = top_picks

    scope_parts: list[str] = [f"mức điểm **`{effective_score:.2f}`**", f"khối **`{exam_block}`**"]
    if category:
        scope_parts.append(f"nhóm ngành **`{category}`**")
    if mentioned_unis:
        scope_parts.append(f"trường **`{', '.join(u['short_name'] for u in mentioned_unis[:3])}`**")
    if region and not mentioned_unis:
        scope_parts.append(f"khu vực **Miền {region}**")
    if top_holland:
        scope_parts.append(f"mã Holland **`{'-'.join(top_holland[:2])}`**")

    lines = [f"### Gợi ý tuyển sinh HUST Pathfinder 2027 dựa trên {', '.join(scope_parts)}\n"]

    if not top_picks:
        lines.append(
            "Hiện chưa tìm thấy ngành khớp chính xác toàn bộ bộ lọc. Bạn hãy thử mở rộng khu vực, mức học phí hoặc đổi khối thi."
        )
    else:
        safe_n = sum(1 for x in pool if x["tier_code"] == "HIGH")
        match_n = sum(1 for x in pool if x["tier_code"] == "MID")
        reach_n = sum(1 for x in pool if x["tier_code"] == "LOW")
        lines.append(
            f"Dựa trên chuỗi điểm chuẩn thực tế `2022–2026`, hệ thống lọc được **{len(pool)} ngành phù hợp** (`{safe_n} An toàn` · `{match_n} Vừa sức` · `{reach_n} Thử thách`). "
            f"Dưới đây là {len(top_picks)} lựa chọn sát điểm của bạn nhất cho kỳ tuyển sinh 2027:\n"
        )
        for idx, m in enumerate(top_picks, start=1):
            lines.append(
                f"{idx}. **{m['major_name']}** — *{m['university_name']} ({m['university_short_name']})*\n"
                f"   - Điểm chuẩn 2026: `{m['cutoff_2026']:.2f}` → Dự báo 2027: **`{m['predicted_2027']:.2f}`** "
                f"`[{m['ci_low']:.2f}–{m['ci_high']:.2f}]` · Xác suất: **`{m['probability_pct']:.1f}%` ({m['tier']})**\n"
                f"   - Học phí: `{m['tuition_m']:.1f} tr/năm` · Lương khởi điểm: `{m['avg_starting_salary_m']}` · Nhu cầu: `{m['demand_trend']}`"
            )

    follow_ups = [
        f"Chiến lược xếp tối đa 15 nguyện vọng cho mức {effective_score:.2f}đ khối {exam_block}",
        "Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?",
        "So sánh HUST và UET về điểm chuẩn 2026 và dự báo 2027",
    ]
    return {
        "reply_markdown": "\n".join(lines),
        "referenced_majors": referenced_majors,
        "follow_up_prompts": follow_ups,
    }
