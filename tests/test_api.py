"""Comprehensive unit and live HTTP integration tests for HUST Pathfinder 2027 backend."""

from __future__ import annotations

import json
import socket
import sys
import threading
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import uvicorn  # noqa: E402

from backend.data_loader import get_store, normalize_vi  # noqa: E402
from backend.engine.predictor import classify_probability  # noqa: E402
from backend.engine.score_converter import calculate_moet_priority, convert_score  # noqa: E402
from backend.main import app  # noqa: E402


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


class TestCoreEngines(unittest.TestCase):
    """Direct unit tests for normalization, MOET priority rules, 2026 official anchors, and probability tiers."""

    def test_normalize_vi(self) -> None:
        self.assertEqual(normalize_vi("Đại học Bách khoa Hà Nội"), "dai hoc bach khoa ha noi")
        self.assertEqual(normalize_vi("ĐHQG TP.HCM — Kỹ thuật"), "dhqg tp.hcm — ky thuat")
        self.assertEqual(normalize_vi("  BÁCH   KHOA  "), "bach khoa")

    def test_moet_diminishing_priority_edge_cases(self) -> None:
        # 1. Below 22.5: no taper
        c1 = calculate_moet_priority(21.0, region_code="KV1", policy_code="NONE")
        self.assertEqual(c1["taper_ratio"], 1.0)
        self.assertEqual(c1["effective_bonus"], 0.75)
        self.assertEqual(c1["tapered_loss"], 0.0)
        self.assertEqual(c1["final_score"], 21.75)

        # 2. 24.0 + KV1 (0.75) -> ((30 - 24) / 7.5) * 0.75 = 0.60 -> 24.60
        c2 = calculate_moet_priority(24.0, region_code="KV1", policy_code="NONE")
        self.assertAlmostEqual(c2["taper_ratio"], 0.8, places=4)
        self.assertEqual(c2["effective_bonus"], 0.60)
        self.assertEqual(c2["tapered_loss"], 0.15)
        self.assertEqual(c2["final_score"], 24.60)

        # 3. 27.0 + KV1 + UT1 (2.75) -> ((30 - 27) / 7.5) * 2.75 = 1.10 -> 28.10
        c3 = calculate_moet_priority(27.0, region_code="KV1", policy_code="UT1")
        self.assertAlmostEqual(c3["taper_ratio"], 0.4, places=4)
        self.assertEqual(c3["raw_bonus"], 2.75)
        self.assertEqual(c3["effective_bonus"], 1.10)
        self.assertEqual(c3["tapered_loss"], 1.65)
        self.assertEqual(c3["final_score"], 28.10)

        # 4. 30.0 + any bonus -> 0.00 -> 30.00
        c4 = calculate_moet_priority(30.0, region_code="KV1", policy_code="UT1")
        self.assertEqual(c4["taper_ratio"], 0.0)
        self.assertEqual(c4["effective_bonus"], 0.0)
        self.assertEqual(c4["final_score"], 30.00)

    def test_tier_thresholds(self) -> None:
        self.assertEqual(classify_probability(70.0), ("An toàn", "HIGH"))
        self.assertEqual(classify_probability(95.2), ("An toàn", "HIGH"))
        self.assertEqual(classify_probability(69.9), ("Vừa sức", "MID"))
        self.assertEqual(classify_probability(40.0), ("Vừa sức", "MID"))
        self.assertEqual(classify_probability(39.9), ("Thử thách", "LOW"))
        self.assertEqual(classify_probability(5.0), ("Thử thách", "LOW"))

    def test_ielts_subject_replacement_and_no_double_counting(self) -> None:
        res = convert_score(
            method="THPT",
            raw_score=24.0,
            exam_block="A01",
            region_code="KV3",
            policy_code="NONE",
            ielts_band=7.0,
            subject_scores=[8.5, 8.5, 7.0],
        )
        self.assertEqual(res["converted_base_30"], 27.0)
        self.assertEqual(res["final_score"], 27.0)
        self.assertTrue(res["ielts_applied"]["applied_to_english"])
        self.assertEqual(res["ielts_applied"]["english_gain"], 3.0)
        self.assertIn("Thông tư 06/2026", res["ielts_applied"]["no_double_counting_note"])
        self.assertIsNone(res["hoc_ba_floor_warning"])


LEGACY_BRAND_TOKEN = "".join(["z", "path"])


class TestHustPathfinderAPI(unittest.TestCase):
    """End-to-end HTTP integration tests against live in-process Uvicorn server."""

    server: uvicorn.Server
    thread: threading.Thread
    base_url: str

    @classmethod
    def setUpClass(cls) -> None:
        port = _find_free_port()
        cls.base_url = f"http://127.0.0.1:{port}"
        config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="error")
        cls.server = uvicorn.Server(config)
        cls.thread = threading.Thread(target=cls.server.run, daemon=True)
        cls.thread.start()

        deadline = time.time() + 10.0
        last_err: Exception | None = None
        while time.time() < deadline:
            try:
                with urllib.request.urlopen(f"{cls.base_url}/api/v1/health", timeout=1.0) as resp:
                    if resp.status == 200:
                        return
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                time.sleep(0.1)
        raise RuntimeError(f"Failed to start live uvicorn test server: {last_err}")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.should_exit = True
        cls.thread.join(timeout=5.0)

    def _get(self, path: str) -> tuple[int, dict[str, Any], str]:
        url = f"{self.base_url}{path}"
        try:
            with urllib.request.urlopen(url, timeout=5.0) as resp:
                ctype = resp.headers.get("Content-Type", "")
                body = resp.read().decode("utf-8")
                return resp.status, json.loads(body), ctype
        except urllib.error.HTTPError as err:
            ctype = err.headers.get("Content-Type", "") if err.headers else ""
            raw = err.read().decode("utf-8")
            return err.code, json.loads(raw) if raw else {}, ctype

    def _post(self, path: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any], str]:
        url = f"{self.base_url}{path}"
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=data,
            headers={"Content-Type": "application/json; charset=utf-8"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                ctype = resp.headers.get("Content-Type", "")
                body = resp.read().decode("utf-8")
                return resp.status, json.loads(body), ctype
        except urllib.error.HTTPError as err:
            ctype = err.headers.get("Content-Type", "") if err.headers else ""
            raw = err.read().decode("utf-8")
            return err.code, json.loads(raw) if raw else {}, ctype

    def test_branding_and_app_title(self) -> None:
        self.assertEqual(app.title, "HUST Pathfinder API")
        with urllib.request.urlopen(f"{self.base_url}/", timeout=5.0) as resp:
            self.assertEqual(resp.status, 200)
            html = resp.read().decode("utf-8")
        self.assertIn("HUST Pathfinder", html)
        self.assertNotIn(LEGACY_BRAND_TOKEN, html.lower())

    def test_health_and_metadata_2027(self) -> None:
        status, health, ctype = self._get("/api/v1/health")
        self.assertEqual(status, 200)
        self.assertIn("charset=utf-8", ctype.lower())
        self.assertEqual(health["status"], "ok")
        self.assertEqual(health["universities_count"], 35)
        self.assertEqual(health["majors_count"], 170)
        self.assertEqual(health["academic_year"], 2027)
        self.assertEqual(health["reference_exam_year"], 2026)

        status, meta, _ = self._get("/api/v1/metadata")
        self.assertEqual(status, 200)
        for key in (
            "metadata_version",
            "academic_year",
            "reference_exam_year",
            "source_note",
            "sources",
            "regulation_2026",
            "exam_blocks",
            "priority_rules",
            "conversion_curves",
            "categories",
            "regions",
            "types",
            "tiers",
            "stats",
        ):
            self.assertIn(key, meta)
        self.assertEqual(meta["academic_year"], 2027)
        self.assertEqual(meta["reference_exam_year"], 2026)
        self.assertEqual(meta["regions"], ["Bắc", "Trung", "Nam"])
        self.assertEqual(len(meta["categories"]), 9)
        self.assertEqual(meta["regulation_2026"]["circular"], "Thông tư 06/2026/TT-BGDĐT")

        # Verify official 2026 THPT block means
        blocks = meta["exam_blocks"]
        self.assertAlmostEqual(blocks["A00"]["mean"], 19.41, places=2)
        self.assertAlmostEqual(blocks["D01"]["mean"], 19.01, places=2)
        self.assertAlmostEqual(blocks["A01"]["mean"], 18.41, places=2)
        self.assertAlmostEqual(blocks["C00"]["mean"], 17.23, places=2)
        self.assertAlmostEqual(blocks["B00"]["mean"], 16.69, places=2)

    def test_official_2026_cutoffs_and_5year_history(self) -> None:
        # Verify published August 2026 cutoffs for anchor majors
        expected_2026 = {
            "BKA-IT-E10": 29.54,
            "BKA-IT1": 29.27,
            "KHA-AUD": 28.84,
        }
        for mid, exp_cutoff in expected_2026.items():
            status, detail, _ = self._get(f"/api/v1/majors/{mid}?student_score=28.0")
            self.assertEqual(status, 200)
            self.assertEqual([h["year"] for h in detail["history"]], [2022, 2023, 2024, 2025, 2026])
            self.assertAlmostEqual(detail["cutoff_2026"], exp_cutoff, places=2)
            self.assertEqual(detail["cutoff_2026_provenance"], "official_2026")
            self.assertTrue(detail["data_source_2026"])
            self.assertGreater(detail["quota_2027"], 0)
            self.assertGreaterEqual(detail["predicted_2027"], 14.0)
            self.assertLessEqual(detail["predicted_2027"], 30.0)

    def test_universities_search_vietnamese_diacritics(self) -> None:
        q = urllib.parse.quote("bach khoa")
        status, data, _ = self._get(f"/api/v1/universities?q={q}&student_score=26.0")
        self.assertEqual(status, 200)
        codes = {u["code"] for u in data["universities"]}
        self.assertTrue({"BKA", "QSB", "DDK"}.issubset(codes), f"Expected BKA, QSB, DDK in {codes}")
        self.assertGreater(data["total_majors"], 0)

        sample_u = data["universities"][0]
        self.assertIn("min_predicted_2027", sample_u)
        self.assertIn("max_predicted_2027", sample_u)
        self.assertTrue(sample_u["data_source_2026"])

        sample = data["majors"][0]
        for field in (
            "cutoff_2025",
            "cutoff_2026",
            "predicted_2027",
            "quota_2026",
            "quota_2027",
            "ci_low",
            "ci_high",
            "confidence_level",
            "trend_delta",
            "probability_pct",
            "tier",
            "tier_code",
            "data_source_2026",
            "cutoff_2026_provenance",
        ):
            self.assertIn(field, sample)
            self.assertIsNotNone(sample[field])

    def test_universities_multi_filters(self) -> None:
        region = urllib.parse.quote("Nam")
        cat = urllib.parse.quote("CNTT & AI")
        status, data, _ = self._get(
            f"/api/v1/universities?region={region}&category={cat}&exam_block=A00&max_tuition=50&sort_by=tuition_asc"
        )
        self.assertEqual(status, 200)
        self.assertGreater(data["total_majors"], 0)
        tuitions = [m["tuition_m"] for m in data["majors"]]
        self.assertEqual(tuitions, sorted(tuitions))
        for m in data["majors"]:
            self.assertEqual(m["region"], "Nam")
            self.assertEqual(m["category"], "CNTT & AI")
            self.assertIn("A00", m["exam_blocks"])
            self.assertLessEqual(m["tuition_m"], 50.0)

    def test_university_and_major_detail(self) -> None:
        status, uni, _ = self._get("/api/v1/universities/BKA?student_score=27.5")
        self.assertEqual(status, 200)
        self.assertEqual(uni["code"], "BKA")
        self.assertIn("Bách khoa Hà Nội", uni["name"])
        self.assertGreater(len(uni["majors"]), 0)

        first_major_id = uni["majors"][0]["major_id"]
        status, major, _ = self._get(f"/api/v1/majors/{first_major_id}?student_score=27.5&exam_block=A00")
        self.assertEqual(status, 200)
        self.assertEqual(major["major_id"], first_major_id)
        self.assertIn("university", major)
        self.assertEqual(len(major["history"]), 5)
        self.assertEqual(len(major["sensitivity"]), 5)
        self.assertEqual([s["delta"] for s in major["sensitivity"]], [-1.0, -0.5, 0.0, 0.5, 1.0])
        self.assertIsInstance(major["alternatives"], list)
        self.assertGreater(len(major["alternatives"]), 0)

        status_404, _, _ = self._get("/api/v1/majors/NON_EXISTENT_999")
        self.assertEqual(status_404, 404)

    def test_score_convert_endpoint_2026_curves_and_hoc_ba_warning(self) -> None:
        cases = [
            ({"method": "THPT", "raw_score": 21.0, "exam_block": "A00", "region_code": "KV1", "policy_code": "NONE"}, 0.75, 21.75),
            ({"method": "THPT", "raw_score": 24.0, "exam_block": "A00", "region_code": "KV1", "policy_code": "NONE"}, 0.60, 24.60),
            ({"method": "THPT", "raw_score": 27.0, "exam_block": "A00", "region_code": "KV1", "policy_code": "UT1"}, 1.10, 28.10),
            ({"method": "THPT", "raw_score": 30.0, "exam_block": "A00", "region_code": "KV1", "policy_code": "UT1"}, 0.00, 30.00),
        ]
        for body, exp_bonus, exp_final in cases:
            status, res, _ = self._post("/api/v1/score/convert", body)
            self.assertEqual(status, 200)
            self.assertEqual(res["effective_bonus"], exp_bonus)
            self.assertEqual(res["final_score"], exp_final)
            self.assertIsNone(res["hoc_ba_floor_warning"])
            self.assertIn("block_stats_2026", res)
            self.assertAlmostEqual(res["block_stats_2026"]["mean"], 19.41, places=2)
            for k in ("thpt", "hsa", "vact", "tsa"):
                self.assertIn(k, res["equivalents"])

        # 2026 equipercentile conversion anchors
        status, hsa, _ = self._post("/api/v1/score/convert", {"method": "HSA", "raw_score": 100, "exam_block": "A00", "region_code": "KV3", "policy_code": "NONE"})
        self.assertEqual(status, 200)
        self.assertEqual(hsa["converted_base_30"], 24.6)
        self.assertEqual(hsa["equivalents"]["hsa"], 100.0)

        status, vact, _ = self._post("/api/v1/score/convert", {"method": "V-ACT", "raw_score": 900, "exam_block": "A01", "region_code": "KV3", "policy_code": "NONE"})
        self.assertEqual(status, 200)
        self.assertEqual(vact["converted_base_30"], 25.1)

        status, tsa, _ = self._post("/api/v1/score/convert", {"method": "TSA", "raw_score": 75.0, "exam_block": "A00", "region_code": "KV3", "policy_code": "NONE"})
        self.assertEqual(status, 200)
        self.assertEqual(tsa["converted_base_30"], 27.8)

        # HOC_BA triggers Thông tư 06/2026 floor warning
        status, hb, _ = self._post("/api/v1/score/convert", {"method": "HOC_BA", "raw_score": 27.0, "exam_block": "D01", "region_code": "KV3", "policy_code": "NONE"})
        self.assertEqual(status, 200)
        self.assertEqual(hb["converted_base_30"], 24.8)
        self.assertIsNotNone(hb["hoc_ba_floor_warning"])
        self.assertIn("Thông tư 06/2026", hb["hoc_ba_floor_warning"])
        self.assertIn("15.0", hb["hoc_ba_floor_warning"])
        self.assertIn("16.0", hb["hoc_ba_floor_warning"])

    def test_predict_endpoint_2027_and_tiers(self) -> None:
        status, data, _ = self._post(
            "/api/v1/predict",
            {
                "score": 25.5,
                "exam_block": "A00",
                "method": "HSA",
                "raw_method_score": 105,
                "limit": 60,
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(data["student_score"], 25.5)
        self.assertEqual(data["exam_block"], "A00")
        self.assertAlmostEqual(data["distribution"]["mean"], 19.41, places=2)
        self.assertEqual(data["distribution"]["candidate_count"], 175200)
        self.assertEqual(data["distribution"]["top_30_count"], 1)
        self.assertGreater(len(data["predictions"]), 10)

        for item in data["predictions"]:
            p = item["probability_pct"]
            self.assertGreaterEqual(p, 2.0)
            self.assertLessEqual(p, 98.0)
            if p >= 70.0:
                self.assertEqual(item["tier"], "An toàn")
                self.assertEqual(item["tier_code"], "HIGH")
            elif p >= 40.0:
                self.assertEqual(item["tier"], "Vừa sức")
                self.assertEqual(item["tier_code"], "MID")
            else:
                self.assertEqual(item["tier"], "Thử thách")
                self.assertEqual(item["tier_code"], "LOW")

            self.assertEqual(len(item["history"]), 5)
            self.assertLessEqual(item["ci_low"], item["predicted_2027"])
            self.assertLessEqual(item["predicted_2027"], item["ci_high"])
            self.assertIn(item["confidence_level"], ("Rất cao", "Trung bình", "Thận trọng"))
            self.assertIn("2027", item["rationale"])
            self.assertIsNotNone(item["alt_method_status"])

    def test_career_questions_and_assessment(self) -> None:
        status, qdata, _ = self._get("/api/v1/career/questions")
        self.assertEqual(status, 200)
        self.assertIn("HUST Pathfinder", qdata["assessment_name"])
        self.assertNotIn(LEGACY_BRAND_TOKEN, qdata["assessment_name"].lower())
        self.assertEqual(len(qdata["questions"]), 18)
        self.assertEqual(len(qdata["scale"]), 5)

        answers = {}
        for q in qdata["questions"]:
            if q["dimension"] == "I":
                answers[q["id"]] = 5
            elif q["dimension"] == "R":
                answers[q["id"]] = 4
            else:
                answers[q["id"]] = 2

        status, assess, _ = self._post(
            "/api/v1/career/assess",
            {"answers": answers, "score": 26.0, "exam_block": "A00", "region": "Bắc", "max_tuition": 45.0},
        )
        self.assertEqual(status, 200)
        self.assertEqual(assess["top_codes"], ["I", "R"])
        self.assertEqual(assess["riasec_scores"]["I"], 100.0)
        self.assertEqual(assess["riasec_scores"]["R"], 75.0)
        self.assertGreater(len(assess["recommended_majors"]), 5)

        fits = [m["career_fit_score"] for m in assess["recommended_majors"]]
        self.assertEqual(fits, sorted(fits, reverse=True))

    def test_wishlist_optimize_ordering_and_thong_tu_06_warnings(self) -> None:
        _, pred, _ = self._post("/api/v1/predict", {"score": 25.5, "exam_block": "A00", "limit": 170})
        preds = pred["predictions"]
        safes = [m["major_id"] for m in preds if m["tier_code"] == "HIGH"]
        matches = [m["major_id"] for m in preds if m["tier_code"] == "MID"]
        reaches = [m["major_id"] for m in preds if m["tier_code"] == "LOW"]
        self.assertTrue(safes and matches and reaches)

        bad_order = [safes[0], matches[0], reaches[0]]
        status, opt, _ = self._post(
            "/api/v1/wishlist/optimize",
            {"score": 25.5, "exam_block": "A00", "major_ids": bad_order},
        )
        self.assertEqual(status, 200)
        self.assertFalse(opt["is_already_optimal"])
        opt_tiers = [m["tier_code"] for m in opt["optimized_order"]]
        self.assertEqual(opt_tiers, ["LOW", "MID", "HIGH"])
        self.assertTrue(any("lọc ảo" in w.lower() or "thứ tự" in w.lower() for w in opt["warnings"]))

        opt_ids = [m["major_id"] for m in opt["optimized_order"]]
        status, opt2, _ = self._post(
            "/api/v1/wishlist/optimize",
            {"score": 25.5, "exam_block": "A00", "major_ids": opt_ids},
        )
        self.assertEqual(status, 200)
        self.assertTrue(opt2["is_already_optimal"])

        # Zero-safe warning check
        status, opt_risk, _ = self._post(
            "/api/v1/wishlist/optimize",
            {"score": 25.5, "exam_block": "A00", "major_ids": reaches[:3]},
        )
        self.assertEqual(status, 200)
        self.assertEqual(opt_risk["portfolio_metrics"]["safe_count"], 0)
        self.assertTrue(any("An toàn" in w for w in opt_risk["warnings"]))
        self.assertGreater(len(opt_risk["suggested_safe_additions"]), 0)

        # Thông tư 06/2026 > 15 wishes warning check
        many_ids = [m["major_id"] for m in preds[:16]]
        status, opt_16, _ = self._post(
            "/api/v1/wishlist/optimize",
            {"score": 25.5, "exam_block": "A00", "major_ids": many_ids},
        )
        self.assertEqual(status, 200)
        self.assertTrue(
            any("15" in w and "Thông tư 06/2026" in w for w in opt_16["warnings"]),
            f"Expected >15 NV Thông tư 06/2026 warning in {opt_16['warnings']}",
        )

    def test_compare_6_years_2022_to_2027(self) -> None:
        store = get_store()
        ids = [m["major_id"] for m, _ in store.all_majors[:3]]
        status, comp, _ = self._post(
            "/api/v1/compare",
            {"major_ids": ids, "score": 26.5, "exam_block": "A00"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(comp["years"], [2022, 2023, 2024, 2025, 2026, 2027])
        self.assertEqual(len(comp["majors"]), 3)
        for m in comp["majors"]:
            self.assertEqual(len(m["cutoff_series"]), 6)
            self.assertIsNotNone(m["probability_pct"])
            self.assertEqual(m["cutoff_series"][4], m["cutoff_2026"])
            self.assertEqual(m["cutoff_series"][5], m["predicted_2027"])

    def test_advisor_chat_grounded_intents_2027(self) -> None:
        prompts = [
            "Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?",
            "Điểm ưu tiên KV1 trên 22.5 tính thế nào?",
            "26.5 điểm khối A00 năm 2027 nên chọn ngành CNTT trường nào?",
            "So sánh HUST và UET về học phí và điểm chuẩn 2026",
            "Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027",
        ]
        for msg in prompts:
            status, res, _ = self._post(
                "/api/v1/advisor/chat",
                {
                    "message": msg,
                    "context": {"score": 26.5, "exam_block": "A00", "top_holland_codes": ["I", "R"]},
                },
            )
            self.assertEqual(status, 200)
            self.assertTrue(res["reply_markdown"].strip())
            self.assertNotIn(LEGACY_BRAND_TOKEN, res["reply_markdown"].lower())
            self.assertIsInstance(res["referenced_majors"], list)
            self.assertGreater(len(res["follow_up_prompts"]), 0)


if __name__ == "__main__":
    unittest.main()
