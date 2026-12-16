"""FastAPI application and canonical /api/v1 REST endpoints for HUST Pathfinder."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend import __version__
from backend.data_loader import PROJECT_ROOT, get_store, normalize_vi
from backend.engine.counselor import advisor_chat, assess_career, optimize_wishlist
from backend.engine.predictor import (
    compute_score_sensitivity,
    enrich_major,
    predict_admissions,
)
from backend.engine.score_converter import convert_score


class UTF8JSONResponse(JSONResponse):
    media_type = "application/json; charset=utf-8"


app = FastAPI(
    title="HUST Pathfinder API",
    description=(
        "Nền tảng dự đoán điểm chuẩn Đại học 2027 dựa trên dữ liệu thực tế 2022–2026, "
        "Phổ điểm thi tốt nghiệp THPT 2026 Bộ GD&ĐT và Thông tư 06/2026/TT-BGDĐT."
    ),
    version=__version__,
    default_response_class=UTF8JSONResponse,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Pydantic Request Models (Pydantic v2 compatible)
# ---------------------------------------------------------------------------

class ScoreConvertRequest(BaseModel):
    method: str = Field(default="THPT", description="THPT | HSA | V-ACT | TSA | HOC_BA")
    raw_score: float = Field(..., ge=0.0, le=1200.0)
    exam_block: str = Field(default="A00")
    region_code: str = Field(default="KV3")
    policy_code: str = Field(default="NONE")
    ielts_band: Optional[float] = Field(default=None, ge=0.0, le=9.0)
    subject_scores: Optional[list[float]] = Field(default=None)


class PredictRequest(BaseModel):
    score: float = Field(..., ge=0.0, le=30.0)
    exam_block: str = Field(default="A00")
    region: Optional[str] = Field(default=None)
    category: Optional[str] = Field(default=None)
    max_tuition: Optional[float] = Field(default=None, ge=0.0)
    method: str = Field(default="THPT")
    raw_method_score: Optional[float] = Field(default=None, ge=0.0, le=1200.0)
    limit: int = Field(default=60, ge=1, le=200)


class CareerAssessRequest(BaseModel):
    answers: dict[str, float] = Field(default_factory=dict)
    score: Optional[float] = Field(default=None, ge=0.0, le=30.0)
    exam_block: str = Field(default="A00")
    region: Optional[str] = Field(default=None)
    max_tuition: Optional[float] = Field(default=None, ge=0.0)


class WishlistOptimizeRequest(BaseModel):
    score: float = Field(..., ge=0.0, le=30.0)
    exam_block: str = Field(default="A00")
    major_ids: list[str] = Field(default_factory=list)


class CompareRequest(BaseModel):
    major_ids: list[str] = Field(..., min_length=1, max_length=6)
    score: Optional[float] = Field(default=None, ge=0.0, le=30.0)
    exam_block: str = Field(default="A00")


class AdvisorChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    context: Optional[dict[str, Any]] = Field(default=None)


# ---------------------------------------------------------------------------
# API v1 Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/v1/health")
def health_check() -> dict[str, Any]:
    store = get_store()
    return {
        "status": "ok",
        "universities_count": len(store.universities),
        "majors_count": len(store.all_majors),
        "academic_year": store.exam_metadata.get("academic_year", 2027),
        "reference_exam_year": store.exam_metadata.get("reference_exam_year", 2026),
        "version": __version__,
    }


@app.get("/api/v1/metadata")
def get_metadata() -> dict[str, Any]:
    store = get_store()
    meta = store.exam_metadata
    return {
        "metadata_version": meta.get("metadata_version", "2027.1"),
        "academic_year": meta.get("academic_year", 2027),
        "reference_exam_year": meta.get("reference_exam_year", 2026),
        "source_note": meta.get("source_note", ""),
        "sources": meta.get("sources", []),
        "regulation_2026": meta.get("priority_rules", {}).get("regulation_2026", {}),
        "exam_blocks": meta["exam_blocks"],
        "priority_rules": meta["priority_rules"],
        "conversion_curves": meta["conversion_curves"],
        "categories": store.categories,
        "regions": store.regions,
        "types": store.types,
        "tiers": store.tiers,
        "stats": {
            "universities_count": len(store.universities),
            "majors_count": len(store.all_majors),
        },
    }


@app.get("/api/v1/universities")
def list_universities(
    q: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    exam_block: Optional[str] = Query(default=None),
    min_cutoff: Optional[float] = Query(default=None, ge=0.0, le=30.0),
    max_cutoff: Optional[float] = Query(default=None, ge=0.0, le=30.0),
    max_tuition: Optional[float] = Query(default=None, ge=0.0),
    sort_by: Optional[str] = Query(default="predicted_desc"),
    student_score: Optional[float] = Query(default=None, ge=0.0, le=30.0),
) -> dict[str, Any]:
    store = get_store()

    q_norm = normalize_vi(q)
    q_tokens = [tok for tok in q_norm.split(" ") if tok] if q_norm else []
    region_norm = normalize_vi(region) if region and normalize_vi(region) not in ("", "all", "tat ca", "toan quoc") else ""
    type_norm = normalize_vi(type) if type and normalize_vi(type) not in ("", "all", "tat ca") else ""
    tier_norm = normalize_vi(tier) if tier and normalize_vi(tier) not in ("", "all", "tat ca") else ""
    cat_norm = normalize_vi(category) if category and normalize_vi(category) not in ("", "all", "tat ca") else ""
    block_key = (exam_block or "").strip().upper()
    if block_key in ("", "ALL", "TẤT CẢ"):
        block_key = ""

    filtered_universities: list[dict[str, Any]] = []
    filtered_majors: list[dict[str, Any]] = []

    for uni in store.universities:
        if region_norm and normalize_vi(uni.get("region", "")) != region_norm:
            continue
        if type_norm and normalize_vi(uni.get("type", "")) != type_norm:
            continue
        if tier_norm and normalize_vi(uni.get("tier", "")) != tier_norm:
            continue

        uid = str(uni["id"]).upper()
        uni_text = store.uni_search_index.get(uid, "")
        uni_matches_q = bool(q_tokens) and all(tok in uni_text for tok in q_tokens)

        matched_uni_majors: list[dict[str, Any]] = []
        for major in uni.get("majors", []):
            mid = str(major["major_id"])
            if q_tokens and not uni_matches_q:
                combined = f"{uni_text} {store.major_search_index.get(mid, '')}"
                if not all(tok in combined for tok in q_tokens):
                    continue

            if cat_norm and normalize_vi(major.get("category", "")) != cat_norm:
                continue
            if block_key and block_key not in major.get("exam_blocks", []):
                continue
            if max_tuition is not None and float(major.get("tuition_m", 0.0)) > float(max_tuition):
                continue

            enriched = enrich_major(major, uni, student_score=student_score)
            ref_cutoff = enriched["predicted_2027"]
            if min_cutoff is not None and ref_cutoff < float(min_cutoff):
                continue
            if max_cutoff is not None and ref_cutoff > float(max_cutoff):
                continue

            matched_uni_majors.append(enriched)
            filtered_majors.append(enriched)

        if matched_uni_majors:
            uni_copy = {k: v for k, v in uni.items() if k != "majors"}
            uni_copy["data_source_2026"] = uni.get("data_source_2026", "")
            uni_copy["majors_count"] = len(matched_uni_majors)
            uni_copy["min_predicted_2027"] = min(m["predicted_2027"] for m in matched_uni_majors)
            uni_copy["max_predicted_2027"] = max(m["predicted_2027"] for m in matched_uni_majors)
            uni_copy["majors"] = matched_uni_majors
            filtered_universities.append(uni_copy)

    # Sort flattened majors list
    sort_key = (sort_by or "predicted_desc").strip().lower()
    if sort_key == "predicted_asc":
        filtered_majors.sort(key=lambda m: (m["predicted_2027"], m["major_id"]))
    elif sort_key == "cutoff_desc":
        filtered_majors.sort(key=lambda m: (-m["cutoff_2026"], m["major_id"]))
    elif sort_key == "cutoff_asc":
        filtered_majors.sort(key=lambda m: (m["cutoff_2026"], m["major_id"]))
    elif sort_key == "probability_desc":
        filtered_majors.sort(key=lambda m: (-(m["probability_pct"] if m["probability_pct"] is not None else -1.0), -m["predicted_2027"]))
    elif sort_key == "tuition_asc":
        filtered_majors.sort(key=lambda m: (m["tuition_m"], -m["predicted_2027"]))
    elif sort_key == "tuition_desc":
        filtered_majors.sort(key=lambda m: (-m["tuition_m"], -m["predicted_2027"]))
    elif sort_key == "quota_desc":
        filtered_majors.sort(key=lambda m: (-m["quota_2027"], -m["predicted_2027"]))
    elif sort_key == "name_asc":
        filtered_majors.sort(key=lambda m: (normalize_vi(m["major_name"]), m["major_id"]))
    else:
        filtered_majors.sort(key=lambda m: (-m["predicted_2027"], m["major_id"]))

    return {
        "total_universities": len(filtered_universities),
        "total_majors": len(filtered_majors),
        "universities": filtered_universities,
        "majors": filtered_majors,
    }


@app.get("/api/v1/universities/{uni_id}")
def get_university_detail(
    uni_id: str,
    student_score: Optional[float] = Query(default=None, ge=0.0, le=30.0),
) -> dict[str, Any]:
    store = get_store()
    uni = store.get_university(uni_id)
    if not uni:
        raise HTTPException(status_code=404, detail=f"Không tìm thấy trường với mã '{uni_id}'.")

    enriched_majors = [enrich_major(m, uni, student_score=student_score) for m in uni.get("majors", [])]
    enriched_majors.sort(key=lambda m: (-m["predicted_2027"], m["major_id"]))

    result = {k: v for k, v in uni.items() if k != "majors"}
    result["data_source_2026"] = uni.get("data_source_2026", "")
    result["majors_count"] = len(enriched_majors)
    result["min_predicted_2027"] = min((m["predicted_2027"] for m in enriched_majors), default=None)
    result["max_predicted_2027"] = max((m["predicted_2027"] for m in enriched_majors), default=None)
    result["majors"] = enriched_majors
    return result


@app.get("/api/v1/majors/{major_id}")
def get_major_detail(
    major_id: str,
    student_score: Optional[float] = Query(default=None, ge=0.0, le=30.0),
    exam_block: Optional[str] = Query(default=None),
) -> dict[str, Any]:
    store = get_store()
    pair = store.get_major(major_id)
    if not pair:
        raise HTTPException(status_code=404, detail=f"Không tìm thấy ngành với mã '{major_id}'.")

    major, uni = pair
    enriched = enrich_major(major, uni, student_score=student_score)

    base_score = student_score if student_score is not None else enriched["predicted_2027"]
    sensitivity = compute_score_sensitivity(major, base_score=base_score)

    block_key = (exam_block or "").strip().upper()
    major_blocks = set(major.get("exam_blocks", []))

    alt_candidates: list[tuple[int, float, dict[str, Any]]] = []
    for other_m, other_u in store.all_majors:
        if other_m["major_id"] == major["major_id"]:
            continue
        if other_m["category"] != major["category"]:
            continue
        other_enriched = enrich_major(other_m, other_u, student_score=student_score)
        diff = other_enriched["predicted_2027"] - enriched["predicted_2027"]
        if diff > 1.0:
            continue

        score_rank = 0
        if block_key and block_key in other_m.get("exam_blocks", []):
            score_rank += 3
        elif major_blocks.intersection(other_m.get("exam_blocks", [])):
            score_rank += 2
        if other_u["region"] == uni["region"]:
            score_rank += 2
        if -2.5 <= diff <= -0.1:
            score_rank += 2

        alt_candidates.append((score_rank, abs(diff + 0.8), other_enriched))

    alt_candidates.sort(key=lambda t: (-t[0], t[1], t[2]["major_id"]))
    alternatives = [item[2] for item in alt_candidates[:5]]

    uni_summary = {k: v for k, v in uni.items() if k != "majors"}
    return {
        **enriched,
        "university": uni_summary,
        "sensitivity": sensitivity,
        "alternatives": alternatives,
    }


@app.post("/api/v1/score/convert")
def api_convert_score(payload: ScoreConvertRequest) -> dict[str, Any]:
    try:
        return convert_score(
            method=payload.method,
            raw_score=payload.raw_score,
            exam_block=payload.exam_block,
            region_code=payload.region_code,
            policy_code=payload.policy_code,
            ielts_band=payload.ielts_band,
            subject_scores=payload.subject_scores,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/v1/predict")
def api_predict(payload: PredictRequest) -> dict[str, Any]:
    return predict_admissions(
        score=payload.score,
        exam_block=payload.exam_block,
        region=payload.region,
        category=payload.category,
        max_tuition=payload.max_tuition,
        method=payload.method,
        raw_method_score=payload.raw_method_score,
        limit=payload.limit,
    )


@app.get("/api/v1/career/questions")
def get_career_questions() -> dict[str, Any]:
    store = get_store()
    ca = store.career_assessment
    return {
        "assessment_name": ca.get("assessment_name", "Trắc nghiệm Holland RIASEC"),
        "version": ca.get("version", "2027.1"),
        "scale": ca["scale"],
        "questions": ca["questions"],
    }


@app.post("/api/v1/career/assess")
def api_career_assess(payload: CareerAssessRequest) -> dict[str, Any]:
    return assess_career(
        answers=payload.answers,
        score=payload.score,
        exam_block=payload.exam_block,
        region=payload.region,
        max_tuition=payload.max_tuition,
    )


@app.post("/api/v1/wishlist/optimize")
def api_wishlist_optimize(payload: WishlistOptimizeRequest) -> dict[str, Any]:
    return optimize_wishlist(
        score=payload.score,
        exam_block=payload.exam_block,
        major_ids=payload.major_ids,
    )


@app.post("/api/v1/compare")
def api_compare(payload: CompareRequest) -> dict[str, Any]:
    store = get_store()
    years = [2022, 2023, 2024, 2025, 2026, 2027]
    seen: set[str] = set()
    compared: list[dict[str, Any]] = []

    for mid in payload.major_ids:
        pair = store.get_major(mid)
        if not pair:
            continue
        major, uni = pair
        real_id = major["major_id"]
        if real_id in seen:
            continue
        seen.add(real_id)
        enriched = enrich_major(major, uni, student_score=payload.score)
        hist_by_year = {int(h["year"]): float(h["cutoff"]) for h in enriched["history"]}
        cutoff_series = [
            hist_by_year.get(2022),
            hist_by_year.get(2023),
            hist_by_year.get(2024),
            hist_by_year.get(2025),
            hist_by_year.get(2026),
            enriched["predicted_2027"],
        ]
        enriched["cutoff_series"] = cutoff_series
        enriched["university_highlights"] = uni.get("highlights", "")
        compared.append(enriched)

    if not compared:
        raise HTTPException(status_code=404, detail="Không tìm thấy mã ngành hợp lệ để so sánh.")

    return {
        "years": years,
        "exam_block": (payload.exam_block or "A00").strip().upper(),
        "student_score": payload.score,
        "majors": compared,
    }


@app.post("/api/v1/advisor/chat")
def api_advisor_chat(payload: AdvisorChatRequest) -> dict[str, Any]:
    return advisor_chat(message=payload.message, context=payload.context)


# ---------------------------------------------------------------------------
# Static Frontend SPA Mount (mounted AFTER all /api/v1 routes)
# ---------------------------------------------------------------------------

FRONTEND_DIR = PROJECT_ROOT / "frontend"
FRONTEND_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
