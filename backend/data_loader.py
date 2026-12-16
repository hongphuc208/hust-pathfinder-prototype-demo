"""Data loading and Vietnamese text normalization utilities for HUST Pathfinder."""

from __future__ import annotations

import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = Path(__file__).resolve().parent / "data"

CANONICAL_CATEGORIES = [
    "CNTT & AI",
    "Kỹ thuật & Bán dẫn",
    "Kinh tế & Quản trị",
    "Tài chính - Ngân hàng",
    "Y - Dược",
    "Ngôn ngữ & Truyền thông",
    "Sư phạm & Xã hội",
    "Luật & Hành chính",
    "Logistics & Chuỗi cung ứng",
]

CANONICAL_REGIONS = ["Bắc", "Trung", "Nam"]


def normalize_vi(text: str | None) -> str:
    """Normalize Vietnamese text by removing diacritics, turning đ/Đ -> d, and lowercasing."""
    if not text:
        return ""
    replaced = text.replace("đ", "d").replace("Đ", "D")
    decomposed = unicodedata.normalize("NFD", replaced)
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    cleaned = re.sub(r"\s+", " ", stripped).strip().lower()
    return cleaned


def _read_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


class DataStore:
    """Immutable in-memory store for HUST Pathfinder admissions datasets."""

    def __init__(self, data_dir: Path = DATA_DIR) -> None:
        self.data_dir = data_dir
        self.universities: list[dict[str, Any]] = _read_json(data_dir / "universities.json")
        self.exam_metadata: dict[str, Any] = _read_json(data_dir / "exam_metadata.json")
        self.career_assessment: dict[str, Any] = _read_json(data_dir / "career_assessment.json")

        self.universities_by_id: dict[str, dict[str, Any]] = {}
        self.majors_by_id: dict[str, tuple[dict[str, Any], dict[str, Any]]] = {}
        self.all_majors: list[tuple[dict[str, Any], dict[str, Any]]] = []

        # Precomputed normalized search strings for fast diacritic-insensitive matching
        self.uni_search_index: dict[str, str] = {}
        self.major_search_index: dict[str, str] = {}

        for uni in self.universities:
            uid = str(uni["id"]).upper()
            self.universities_by_id[uid] = uni
            self.uni_search_index[uid] = normalize_vi(
                " ".join(
                    [
                        str(uni.get("id", "")),
                        str(uni.get("code", "")),
                        str(uni.get("name", "")),
                        str(uni.get("short_name", "")),
                        str(uni.get("city", "")),
                        str(uni.get("region", "")),
                        str(uni.get("highlights", "")),
                    ]
                )
            )
            for major in uni.get("majors", []):
                mid = str(major["major_id"])
                self.majors_by_id[mid] = (major, uni)
                self.all_majors.append((major, uni))
                career_str = " ".join(major.get("career_paths", []))
                self.major_search_index[mid] = normalize_vi(
                    " ".join(
                        [
                            mid,
                            str(major.get("major_code", "")),
                            str(major.get("name", "")),
                            str(major.get("category", "")),
                            career_str,
                        ]
                    )
                )

        # Derive canonical filter lists from loaded data
        found_cats = {m["category"] for m, _ in self.all_majors}
        self.categories: list[str] = [c for c in CANONICAL_CATEGORIES if c in found_cats]
        for c in sorted(found_cats):
            if c not in self.categories:
                self.categories.append(c)

        found_regions = {u["region"] for u in self.universities}
        self.regions: list[str] = [r for r in CANONICAL_REGIONS if r in found_regions]
        for r in sorted(found_regions):
            if r not in self.regions:
                self.regions.append(r)

        self.types: list[str] = sorted({str(u["type"]) for u in self.universities})

        tier_order = ["Top 1", "Top 2", "Top 3", "Tiêu chuẩn"]
        found_tiers = {str(u["tier"]) for u in self.universities}
        self.tiers: list[str] = [t for t in tier_order if t in found_tiers]
        for t in sorted(found_tiers):
            if t not in self.tiers:
                self.tiers.append(t)

    def get_university(self, uni_id: str) -> dict[str, Any] | None:
        return self.universities_by_id.get(uni_id.strip().upper())

    def get_major(self, major_id: str) -> tuple[dict[str, Any], dict[str, Any]] | None:
        direct = self.majors_by_id.get(major_id)
        if direct is not None:
            return direct
        target = major_id.strip().upper()
        for mid, pair in self.majors_by_id.items():
            if mid.upper() == target:
                return pair
        return None


@lru_cache(maxsize=1)
def get_store() -> DataStore:
    """Return cached singleton DataStore loaded from backend/data/*.json."""
    return DataStore()
