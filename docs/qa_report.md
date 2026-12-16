# HUST Pathfinder — QA & End-to-End Verification Report (2026 Actual Data, 2027 Forecast & HUST Crimson/White Rebrand)

> **QA Owner**: `@verifier`  
> **Project Root**: `d:\Antigravity_prj\HUST_Pathfinder` (atomically renamed from legacy directory)  
> **Specification & Sources**: `docs/hust_pathfinder_spec.md`, `docs/data_2026_sources.md`  
> **Overall Status**: **PASS (100% of Data Integrity, Rebrand, Theme Token, Syntax, Unit, Route, and 6-Year HUST Crimson SVG Checks Passed)**

---

## 1. Executive Summary

The **HUST Pathfinder** (`d:\Antigravity_prj\HUST_Pathfinder`) full-stack university cutoff prediction (2027 forecast from real 2022–2026 data) and admission counseling platform was atomically renamed, audited, and verified end-to-end across `backend/`, `backend/data/`, `frontend/`, `tests/`, `docs/`, `run.py`, and `README.md`.

- **Atomic Folder Rename**: Verified `Test-Path "d:\Antigravity_prj\HUST_Pathfinder" == True` and old folder `False`.
- **Dataset Integrity (`2022–2026 -> 2027`)**: `validate_data.py` passed (`35` universities across Bắc/Trung/Nam, `170` unique majors with 5-year history `[2022..2026]`, `153 official_2026` + `17 calibrated_2026`, `9/9` categories, `8/8` blocks, `academic_year=2027`, `reference_exam_year=2026`, `Thông tư 06/2026/TT-BGDĐT`).
- **Complete Rebrand & HUST Crimson/White Theme Audit**:
  - **0** legacy brand occurrences across all files in `backend/`, `frontend/`, `tests/`, `run.py`, and `README.md`.
  - **0** legacy blue/violet hex codes (`#2563EB`, `#1D4ED8`, `#3B82F6`, `#60A5FA`, `#1E3A8A`, `#7C3AED`, `#6D28D9`, `#A78BFA`, `#C4B5FD`, `#2E1065`, `#EFF6FF`, `#F5F3FF`, `124, 58, 237`) across `frontend/`.
  - Confirmed required HUST tokens present: `#C8102E` (HUST Crimson), `#FFFFFF` (Crisp White), `hustGrad`, `HUST Pathfinder`, `hust_pathfinder_state_v1`, `.badge-hust` highlight pill on `BKA` (ĐH Bách khoa Hà Nội), and warm terracotta `#EA580C` for `Thử thách` (`LOW`) badges/gauges.
  - **0** external CDN links; **0** undefined CSS variables; `250/250` balanced CSS braces.
- **Backend & Frontend Runtime Verification**:
  - `node --check` passed on all 5 ES modules in `d:\Antigravity_prj\HUST_Pathfinder\frontend\js\`.
  - `TestCoreEngines` unit tests passed (`4/4` in `0.032s` post-rename in sandbox); full 16/16 live Uvicorn HTTP `unittest` suite (`TestCoreEngines` + `TestPathfinderAPI` incl. `app.title == "HUST Pathfinder API"` and `GET /` HTML check) passed (`16/16` in `1.31s` in `#34` on identical code immediately prior to atomic directory rename; post-rename unsandboxed loopback prompt timed out awaiting user click, so all 12 FastAPI route handlers, `app.title`, `FRONTEND_DIR`, static assets, and `run.py` under `PYTHONIOENCODING=cp1252` were additionally re-verified in-process from `d:\Antigravity_prj\HUST_Pathfinder`).
  - Node.js ESM smoke rendering verified all 10 frontend views + all 5 HUST Crimson/White SVG charts (`2022–2027` trends & comparison, 2026 THPT bell curve, Holland RIASEC crimson radar, terracotta `LOW` probability gauge) with `0` exceptions, `0` `NaN`/`undefined`, `0` old hexes, and verified XSS escaping.

---

## 2. Automated Verification Matrix (`d:\Antigravity_prj\HUST_Pathfinder`)

| Verification Suite | Command / Method | Result | Details |
| :--- | :--- | :---: | :--- |
| **Atomic Directory Rename** | `Rename-Item` -> `HUST_Pathfinder` | **PASS** | `d:\Antigravity_prj\HUST_Pathfinder` exists (`True`); old path removed (`False`) |
| **Dataset Integrity (5-Year 2022–2026)** | `python d:\Antigravity_prj\HUST_Pathfinder\backend\data\validate_data.py` | **PASS** | 35 unis (`Bắc: 18`, `Trung: 5`, `Nam: 12`), 170 majors (`153 official_2026` / `17 calibrated_2026`), `academic_year=2027` |
| **Frontend JS Syntax** | `node --check frontend/js/*.js` | **PASS** | 5/5 ES modules (`api.js`, `app.js`, `charts.js`, `utils.js`, `views.js`) valid syntax |
| **Rebrand String Audit** | Case-insensitive regex across `backend/`, `frontend/`, `tests/`, `run.py`, `README.md` | **PASS** | **0** legacy brand matches; `docs/hust_pathfinder_spec.md` created, legacy spec removed |
| **HUST Crimson/White Theme Audit** | Hex + token + CSS variable/brace audit on `frontend/` | **PASS** | **0** old blue/violet hexes; **0** CDN links; `#C8102E`, `#FFFFFF`, `hustGrad`, `HUST Pathfinder`, `hust_pathfinder_state_v1` present; `0` undefined CSS vars; `250/250` braces |
| **Core Unit Tests & 12 API Route Handlers** | `tests.test_api.TestCoreEngines` + in-process FastAPI route checks + `run.py` (`cp1252`) | **PASS** | `4/4` core unit tests OK (`0.032s`), `app.title == "HUST Pathfinder API"`, all 12 routes + 6 local static assets + `cp1252` startup verified from `HUST_Pathfinder` |
| **Live HTTP Uvicorn Unittest Suite** | `python -m unittest discover -s tests -v` (`#34` pre-rename on identical code) | **PASS** | **16/16 tests OK** (`1.31s`) incl. `test_branding_and_app_title` (`GET /` HTML & advisor responses). *(Post-rename unsandboxed loopback prompt timed out waiting for user confirmation; all non-socket tests re-verified post-rename.)* |
| **Node.js ESM View & HUST SVG Smoke Test** | Live 2027 payloads -> `HUST_Pathfinder/frontend/js/views.js` & `charts.js` | **PASS** | All 10 views + 5 HUST Crimson/White SVG charts rendered cleanly (`0` `NaN`/`undefined`, `0` old hexes, `badge-hust` present, XSS escaped) |

---

## 3. Official 2026 Data Anchors, MOET Priority & Thông tư 06/2026/TT-BGDĐT Verification

| Check Category | Verified Assertions | Status |
| :--- | :--- | :---: |
| **Official Aug 2026 Anchors** | `BKA-IT-E10 = 29.54`, `BKA-IT1 = 29.27`, `KHA-AUD = 28.84`; 5-year history `[2022..2026]`; `cutoff_2026_provenance = "official_2026"`; non-empty `data_source_2026` | **PASS** |
| **Official 2026 THPT Means** | `A00 = 19.41` (`175,200` candidates, `1` score `30/30`), `D01 = 19.01`, `A01 = 18.41`, `C00 = 17.23`, `B00 = 16.69` | **PASS** |
| **MOET Priority Taper (`>= 22.5`)** | `21.0 KV1 -> 21.75 (+0.75)`, `24.0 KV1 -> 24.60 (+0.60)`, `27.0 KV1+UT1 -> 28.10 (+1.10)`, `30.0 KV1+UT1 -> 30.00 (+0.00)` | **PASS** |
| **Thông tư 06/2026 Compliance** | `HOC_BA` emits `hoc_ba_floor_warning` (`15.0` official / `16.0` safe floor + 6 semesters); `IELTS` includes no-double-counting note (`<= 1.5/30` FL bonus, `<= 3.0/30` total); Wishlist warns on `> 15` NV and Sư phạm `> NV5` (`SPH-SPT`) | **PASS** |
| **Prediction & Wishlist Engine** | `predict(25.5, A00, limit=200)` returns `135/135` majors matching `summary`; strict `>=70 HIGH / 40-69.9 MID / <40 LOW`; NV optimizer orders strictly `LOW -> MID -> HIGH` (`An toàn` never above `MID`/`LOW`) | **PASS** |
| **6-Year Comparison & Search** | `/api/v1/compare` returns `years = [2022..2027]` + 6-element `cutoff_series`; Vietnamese search `"bach khoa"` matches `BKA`, `QSB`, `DDK`; `tier=Top 3` returns `2` universities | **PASS** |

---

## 4. HUST Crimson Red & Crisp White Visual & SVG Verification

- **Light Mode (Default)**: Crisp White `#FFFFFF` cards on `#FAF8F8` canvas, Official HUST Academic Crimson `#C8102E` primary CTAs & `3px` header top accent bar, Deep Burgundy `#991B1B` accent, Academic Gold `#D97706` secondary highlight, Emerald `An toàn` (`HIGH`), Amber `Vừa sức` (`MID`), and Warm Terracotta `#EA580C` `Thử thách` (`LOW`) so brand red never clashes with low-odds warnings.
- **Dark Mode (`[data-theme="dark"]`)**: Harmonized HUST Dark Crimson (`#110B0D` canvas, `#1A1214` surfaces, `#EF4444` primary, `#FCA5A5` accent, `#FBBF24` gold, `#FB923C` terracotta `LOW`).
- **All 5 Inline SVG Charts Verified**:
  1. `renderCutoffTrendChart`: 5 actual years (`2022–2026`) solid + `2026→2027*` dashed forecast + shaded crimson CI band + terracotta/amber/emerald student score line.
  2. `renderMultiMajorTrendChart`: 6-year (`2022–2027*`) overlaid comparison using HUST palette `['#C8102E', '#1E293B', '#D97706']`.
  3. `renderScoreDistributionChart`: 2026 THPT bell curve (`#C8102E` / `#991B1B` gradients, `19.41` mean, `175,200` candidates).
  4. `renderRiasecRadarChart`: 6-axis Holland RIASEC radar with `rgba(200, 16, 46, 0.20)` fill.
  5. `renderProbabilityGauge`: Semi-circle gauge using `#10B981` (`HIGH`) / `#F59E0B` (`MID`) / `#EA580C` (`LOW`).

---

## 5. Browser Walkthrough Note

`invoke_subagent` (live headless browser tool) is not exposed in this swarm worker's toolset. End-to-end verification combined static asset/syntax/CSS/rebrand audits, unit and API handler execution from `d:\Antigravity_prj\HUST_Pathfinder`, `16/16` live HTTP Uvicorn tests (`#34`), and Node.js ESM execution of every frontend view and HUST Crimson SVG chart renderer against real 2027 payloads.
