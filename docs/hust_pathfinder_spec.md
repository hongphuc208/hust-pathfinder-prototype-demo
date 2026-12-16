# HUST Pathfinder 2027 — Product Architecture, Design System & Technical Specification

> **Document Owner**: `@scout`  
> **Target Project**: `d:\Antigravity_prj\HUST_Pathfinder`  
> **Brand Identity**: **HUST Pathfinder** — Nền tảng Dự đoán Điểm chuẩn Đại học 2027 & Tư vấn Tuyển sinh Thông minh (HUST Crimson Red `#C8102E` & Crisp White `#FFFFFF`)  
> **Data Cycle**: **5-Year History (`2022–2026`, Official August 2026 Cutoffs & 2026 THPT/ĐGNL Distributions + Thông tư 06/2026/TT-BGDĐT) → 2027 Forecast** (see [`docs/data_2026_sources.md`](./data_2026_sources.md))  
> **Consumers**: `backend` (FastAPI/Python scoring, prediction & advisory APIs), `frontend` (SPA UI), `dataset` (schema alignment)

---

## 0. Provenance & Benchmark Note

- **Functional Benchmark**: The initial product workflow structure (equipercentile-inspired cutoff forecasting with MAE intervals, 3-tier `HIGH / MID / LOW` admission odds, multi-method scoring, nationwide university explorer, and contextual AI advisory chat) was benchmarked against public information on `zpath.vn` (`[Web-Searched]`; live browser inspection was unavailable in the worker toolset and no HTTP scraping was performed).
- **Platform Architecture & Visual Identity (`[Designed]` for `HUST_Pathfinder`)**: All visual design tokens (HUST Crimson Red `#C8102E` & Crisp White `#FFFFFF` Light/Dark palette, warm terracotta `#EA580C` reach-tier warnings, `Be Vietnam Pro` typography), 5-year (`2022–2026`) → `2027` forecasting engine, official 2026 THPT/HSA/V-ACT/TSA distributions, Thông tư 06/2026/TT-BGDĐT compliance rules, Holland RIASEC career counseling, NV1..NVn virtual filtering optimizer, and REST API/UI contracts are architected specifically for **HUST Pathfinder 2027**.

---

## 1. Product Vision, Workflows & Visual Design System

### 1.1 Product Vision & Brand Identity
- **Positioning**: **HUST Pathfinder** is a Vietnamese EdTech admissions and career counseling platform designed for high school students (học sinh THPT / Gen Z) and parents to replace guesswork (*"chọn đại đại"*) with a disciplined, data-driven university admission and career roadmap rooted in HUST's academic rigor.
- **Tone & Voice**: Authoritative, analytical, modern Vietnamese — transparent prediction intervals, verifiable 2026 source citations, clear risk labels, zero vague promises.
- **Target Audience**:
  1. **Grade 12 Students**: Fast multi-method score conversion, realistic 2027 cutoff forecasts, admission probability checks, and optimal NV1..NV15 ordering under MOET virtual filtering.
  2. **Grade 10–11 Students**: Holland RIASEC career discovery, major exploration, and subject-block planning under the 2+2 THPT graduation exam structure (Toán, Văn + 2 elective subjects).
  3. **Parents (Phụ huynh)**: Tuition transparency, university reputation/tier, safety nets, and post-graduation career/salary prospects.

### 1.2 Core Capabilities & Workflows
1. **Equipercentile-Inspired 2027 Cutoff Prediction**:
   - Forecasts 2027 cutoffs from 5-year historical trajectories (`2022–2026`) and `quota_2027` elasticity.
   - Displays a **predicted interval** (`Cận dưới – Cận trên`) derived from historical backtest MAE (Mean Absolute Error) and a **Confidence Level** badge (*Rất cao / Trung bình / Thận trọng*).
2. **Multi-Method Scoring Engine & 3-Tier Probability Matrix**:
   - Computes MOET diminishing priority scores (`>= 22.5`), IELTS conversion (enforcing Thông tư 06/2026 no-double-counting), and percentile conversion for HSA (`/150`), V-ACT (`/1200`), TSA (`/100`), and 6-semester Học bạ (`/30`).
   - Classifies admission odds into three clear tiers:
     - **HIGH (`>= 70%`)** — *An toàn* (Safe)
     - **MID (`40% – 69.9%`)** — *Vừa sức* (Target / Match)
     - **LOW (`< 40%`)** — *Thử thách* (Reach / Risky)
3. **UniMap (Nationwide University & Major Explorer)**:
   - Instant Vietnamese diacritic-insensitive search and multi-facet filtering across 35 universities and 170 majors spanning North (`Bắc`), Central (`Trung`), and South (`Nam`) Vietnam.
4. **Cố vấn AI HUST Pathfinder (Grounded Advisory Chatbot)**:
   - 24/7 contextual virtual advisor answering questions on majors, universities, study roadmaps, Thông tư 06/2026 regulations, career outlook, and NV strategy grounded strictly in `backend/data/*.json`.
5. **Holland RIASEC + Score Career Guidance**:
   - Combines the 18-item Holland RIASEC personality assessment (`backend/data/career_assessment.json`) with academic score, tuition budget, and preferred region to recommend best-fit majors and career roadmaps.

### 1.3 Visual Design System — HUST Crimson Red (`#C8102E`) & Crisp White (`#FFFFFF`)

The **HUST Pathfinder** visual system pairs **HUST Crimson Red (`#C8102E`)** academic heritage with **Crisp White (`#FFFFFF`)** cards and warm off-white surfaces (`#FAF8F8`) for maximum clarity across dense cutoff tables and 5-year trend charts. Low-odds (`Thử thách`) status badges deliberately use **warm terracotta (`#EA580C`)** rather than crimson red so brand identity never collides with risk warnings.

#### Theme Strategy
- **Default**: **Light Mode** — Crisp White cards (`#FFFFFF`) over subtle warm-neutral canvas (`#FAF8F8`) for high legibility on desktop and mobile.
- **Optional Toggle**: **Dark Mode** (`data-theme="dark"`) — Deep charcoal-obsidian surfaces with luminous crimson accents for late-night study sessions.

#### Exact Color Palette Hex Tokens

| Token Name | Light Mode Hex | Dark Mode Hex | Usage |
| :--- | :--- | :--- | :--- |
| `--color-primary` | `#C8102E` | `#EF4444` | Primary CTA buttons, active tab indicator, HUST brand mark (`hustGrad`), primary chart line |
| `--color-primary-hover` | `#A50D26` | `#F87171` | Primary button hover, active link emphasis |
| `--color-primary-soft` | `#FEF2F2` | `#450A0A` | Active pills, selected card tint, crimson info callout background |
| `--color-accent` | `#991B1B` | `#DC2626` | Deep HUST Crimson accent, Cố vấn AI HUST Pathfinder badge, Holland RIASEC radar fill, 2027 forecast dashed line |
| `--color-accent-soft` | `#FFF1F2` | `#3B0A14` | AI prompt chips, RIASEC result highlight banner |
| `--color-accent-teal` | `#0F766E` | `#2DD4BF` | Secondary chart comparison line, ĐGNL/ĐGTD conversion highlights |
| `--color-secondary` | `#18181B` | `#FAFAFA` | Primary headings, university names, high-contrast KPI numbers |
| `--color-text-body` | `#3F3F46` | `#D4D4D8` | Body paragraphs, table cells, descriptions |
| `--color-text-muted` | `#71717A` | `#A1A1AA` | Labels, secondary metadata, chart axis ticks, captions |
| `--color-bg-canvas` | `#FAF8F8` | `#0C0A0C` | Main application page background |
| `--color-bg-surface` | `#FFFFFF` | `#141214` | Primary cards, modals, table containers, top navbar |
| `--color-bg-subtle` | `#F4F0F0` | `#1E1A1D` | Input backgrounds, nested stat wells, striped table headers |
| `--color-border` | `#E7E2E2` | `#2E272B` | Card borders, table dividers, navbar bottom hairline |
| `--color-border-strong` | `#D6CECE` | `#443B40` | Form input borders, hover card outlines |

#### Semantic Status Badges (`HIGH / MID / LOW` System — Non-Clashing Palette)

| Status | Vietnamese Label | Condition | Text Hex | Surface Hex | Border Hex | Gauge/Bar Hex |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Safe (`HIGH`)** | `An toàn` | Probability `>= 70%` | `#047857` | `#ECFDF5` | `#A7F3D0` | `#10B981` |
| **Match (`MID`)** | `Vừa sức` | `40% <= Probability < 70%` | `#B45309` | `#FFFBEB` | `#FDE68A` | `#F59E0B` |
| **Reach (`LOW`)** | `Thử thách` | Probability `< 40%` | `#C2410C` | `#FFF7ED` | `#FDBA74` | `#EA580C` |
| **Confidence High** | `Độ tin cậy cao` | Backtest half-width `<= 0.35` | `#0F766E` | `#F0FDFA` | `#99F6E4` | `#14B8A6` |
| **Confidence Caution** | `Thận trọng` | Backtest half-width `> 0.65` | `#9A3412` | `#FFF7ED` | `#FED7AA` | `#EA580C` |

> **Why Terracotta (`#EA580C`) for `Thử thách`?** Using warm burnt orange/terracotta for `LOW` probability badges ensures immediate visual separation from **HUST Crimson Red (`#C8102E`)** brand buttons, active tabs, and logos.

#### Typography (Optimized for Vietnamese Diacritics)
- **Primary Sans**: `'Be Vietnam Pro', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif`  
  *(Load `Be Vietnam Pro` weights `400, 500, 600, 700, 800` via Google Fonts with `vietnamese` subset so stacked diacritics like `ữ`, `ệ`, `ổ`, `ưởng` render crisply without vertical clipping.)*
- **Numeric / Tabular**: `font-variant-numeric: tabular-nums;` on all scores (`29.27`), deltas (`+0.35`), percentages (`74%`), and tuition (`32.0 tr/năm`).
- **Type Scale**:
  - Display / Hero H1: `32px` (mobile `24px`), weight `800`, line-height `1.2`, tracking `-0.02em`
  - Section H2: `22px`, weight `700`, line-height `1.3`
  - Card Title H3: `16px`, weight `600`, line-height `1.4`
  - Body: `14px`–`15px`, weight `400`, line-height `1.55`
  - KPI Stat Value: `24px`–`28px`, weight `700`, `tabular-nums`
  - Badge / Pill: `12px`, weight `600`, line-height `1`

#### Navigation, Hero & Card Geometry
- **Top Navigation Bar**: Sticky `64px` height, crisp white glass `rgba(255, 255, 255, 0.94)` + `backdrop-filter: blur(12px)`, bottom border `1px solid #E7E2E2`, top `3px` HUST Crimson accent bar (`#C8102E`).
  - Left: **HUST Pathfinder** logo mark (SVG gradient `hustGrad` from `#C8102E` to `#991B1B` compass/shield mark + bold wordmark + `2027` crimson badge).
  - Center: **5 Primary Tabs** (icons + concise Vietnamese labels, active underline `#C8102E`).
  - Right: **Persistent Score Pill** (e.g., `A00 · 26.25 đ` — clickable to quick-edit) + **Wishlist/NV Counter Badge** (`NV (4)`) + optional Theme toggle.
- **Action-First Compact Hero** (on Tab 1):
  - Clean crimson-tinted white gradient backdrop (`linear-gradient(135deg, #FEF2F2 0%, #FFFFFF 60%, #FAF8F8 100%)`), concise value headline (*"Dự đoán điểm chuẩn 2027 & Tối ưu nguyện vọng đại học bằng dữ liệu 2022–2026"*), immediately paired with the **Quick Score Input Card** so users get live predictions within 10 seconds.
- **Card System**:
  - `border-radius: 16px` (cards), `12px` (nested panels/inputs), `9999px` (pills/badges).
  - Surface: Crisp White (`#FFFFFF`), `1px solid #E7E2E2`, elevation `0 1px 2px rgba(24, 24, 27, 0.05)`; interactive hover: `0 8px 24px -4px rgba(200, 16, 46, 0.10)` + `border-color: #FCA5A5`.
  - Generous internal padding (`20px` desktop, `16px` mobile) with clear visual hierarchy: Header (University + Major + Tier Badge + Provenance Tag) → Core Metric Strip (2026 Cutoff | 2027 Predicted `[Low–High]` | Win Probability Gauge) → Metadata Tags (Block, Tuition, Region) → Action Row (`Chi tiết & Biểu đồ`, `+ Thêm NV`, `So sánh`).

---

## 2. Feature Blueprint for `HUST_Pathfinder`

All 5 modules below align directly with the dataset schemas in `backend/data/universities.json`, `backend/data/exam_metadata.json`, and `backend/data/career_assessment.json`.

### Module 1: Dự đoán Điểm chuẩn 2027 & Xác suất Đỗ (Prediction & Probability Engine)
**Goal**: Given a student's effective 30-point score, exam block, and optional preferences (region, category, max tuition), forecast **2027** cutoffs from **5-year historical data (`2022–2026`)**, compute admission probability %, classify risk (`An toàn / Vừa sức / Thử thách`), show `official_2026` vs `calibrated_2026` provenance, and display 5-year + 2027 cutoff trends.

#### Mathematical & Domain Specification (`backend`)
1. **Multi-Year 2027 Cutoff Forecast** (from `major.history` spanning `2022–2026` + `quota_2027`):
   - Compute recency-weighted trend slope across 2022–2026 (higher weights on 2025 and 2026, e.g., `[0.06, 0.10, 0.16, 0.28, 0.40]`).
   - Apply **Quota Elasticity Adjustment**: if `quota_2027` expands relative to `quota_2026`, nudge cutoff slightly down (capped within `[-0.35, +0.35]`):  
     `quota_adj = clamp(-0.8 * ((quota_2027 - quota_2026) / max(quota_2026, 1)), -0.35, 0.35)`
   - Combine weighted baseline + damped trend (`0.45 * slope`) + `quota_adj`, clamped to `[14.0, 29.85]`, rounded to 2 decimals.
2. **Confidence Interval & Reliability Badge** (backtest MAE):
   - Compute historical volatility `hist_std = stdev(cutoffs_2022_2026)` and mean absolute year-over-year delta `mae = mean(|c_t - c_{t-1}|)`.
   - Half-width: `half_width = round(clamp(max(0.25, 0.85 * mae), 0.25, 1.10), 2)`.
   - `ci_low = max(14.0, round(predicted_2027 - half_width, 2))`
   - `ci_high = min(30.0, round(predicted_2027 + half_width, 2))`
   - `confidence_level`:
     - `"Rất cao"` if `half_width <= 0.35`
     - `"Trung bình"` if `0.35 < half_width <= 0.65`
     - `"Thận trọng"` if `half_width > 0.65`
3. **Admission Probability % & Tier Badge**:
   - Let `margin = student_score - predicted_2027`.
   - Logistic probability scaled by major volatility `sigma = max(0.45, half_width * 1.15)`:
     `raw_prob = 1 / (1 + exp(-1.65 * margin / sigma))`
     `probability_pct = round(clamp(raw_prob * 100, 2.0, 98.0), 1)`
   - Tier classification (`HIGH / MID / LOW`):
     - `probability_pct >= 70.0` → `tier = "An toàn"`, `tier_code = "HIGH"`
     - `40.0 <= probability_pct < 70.0` → `tier = "Vừa sức"`, `tier_code = "MID"`
     - `probability_pct < 40.0` → `tier = "Thử thách"`, `tier_code = "LOW"`
4. **National Percentile Rank (Official 2026 THPT Distributions)**:
   - Interpolate `student_score` against the selected `exam_block`'s **2026** percentile anchor table in `exam_metadata.json` (`A00` mean `19.41`, `D01` `19.01`, `A01` `18.41`, `C00` `17.23`, `B00` `16.69`, plus `D07, A02, D14`) to display *"Ước tính thuộc Top X.X% toàn quốc khối {block} (theo Phổ điểm THPT 2026)"*.
5. **5-Year (`2022–2026`) + 2027 Projection Chart**:
   - Interactive SVG line/area chart plotting 2022, 2023, 2024, 2025, 2026 actual cutoffs (solid `#C8102E`), 2026→2027 predicted segment (dashed `#991B1B`), shaded `[ci_low, ci_high]` soft-crimson confidence band, and a horizontal reference line for the student's score (emerald if above prediction, amber if within CI, terracotta `#EA580C` if below).

---

### Module 2: Quy đổi Điểm Đa phương thức & Điểm Ưu tiên Bộ GD&ĐT (Score Converter)
**Goal**: Accurately compute a student's official MOET admission score across all major Vietnamese admission pathways and convert alternative exams to an equivalent 30-point scale for unified prediction.

#### Official MOET Diminishing Priority Formula & Thông tư 06/2026/TT-BGDĐT Rules
- **Key Thông tư 06/2026/TT-BGDĐT Compliance Banner** (effective `15/02/2026`, details in [`docs/data_2026_sources.md`](./data_2026_sources.md)):
  - **Quy đổi bách phân vị bắt buộc** giữa các phương thức và tổ hợp xét tuyển.
  - **Xét Học bạ THPT**: Bắt buộc dùng **6 học kỳ** (lớp 10–12), tổ hợp $\ge 3$ môn có Toán hoặc Văn $\ge 1/3$ trọng số, và đạt ngưỡng sàn thi tốt nghiệp THPT (**15,0/30** theo văn bản chính thức; dự thảo từng đề xuất 16,0/30).
  - **Tối đa 5 phương thức tuyển sinh** / trường (không tính xét tuyển thẳng); **tối đa 15 nguyện vọng** (Sư phạm chỉ xét NV1–NV5).
  - **Chứng chỉ ngoại ngữ (IELTS...)**: Không được quy đổi điểm môn Tiếng Anh đồng thời cộng điểm khuyến khích; điểm cộng chứng chỉ ngoại ngữ tối đa **1,5/30**, tổng điểm cộng toàn hồ sơ **$\le 3,0/30$** (10% thang 30).
- **Inputs**:
  - `raw_score` (3-subject total, `0.00–30.00`)
  - `region_code`: `KV1 (+0.75)`, `KV2-NT (+0.50)`, `KV2 (+0.25)`, `KV3 (0.00)`
  - `policy_code`: `UT1 (+2.00)`, `UT2 (+1.00)`, `NONE (0.00)`
- **Calculation**:
  - `raw_bonus = region_bonus + policy_bonus` (max `2.75`)
  - If `raw_score < 22.5`:
    - `effective_bonus = raw_bonus`
    - `taper_ratio = 1.0`
  - If `raw_score >= 22.5`:
    - `taper_ratio = max(0.0, (30.0 - raw_score) / 7.5)`
    - `effective_bonus = round(taper_ratio * raw_bonus, 2)`
  - `tapered_loss = round(raw_bonus - effective_bonus, 2)`
  - `final_score = round(min(30.0, raw_score + effective_bonus), 2)`
- **Transparency UX**: Display a live step-by-step formula breakdown card showing: *Tổng 3 môn gốc* + *Ưu tiên ban đầu* → *Hệ số giảm tuyến tính* (with visual progress bar from `22.5` to `30.0`) → *Điểm ưu tiên thực nhận* = **Điểm xét tuyển cuối cùng**.

#### Multi-Method Conversion Pathways (backed by 2026 Distributions in `exam_metadata.json`)
1. **Thi Tốt nghiệp THPT (Standard 3-Subject Blocks)**:
   - Supports `A00`, `A01`, `B00`, `C00`, `D01`, `D07`, `A02`, `D14` with dynamic Vietnamese subject inputs (e.g., `A00`: Toán, Vật lí, Hóa học).
   - **IELTS Conversion Toggle** (for English-bearing blocks `A01, D01, D07, D14`): Select IELTS band (`5.0`–`8.5+`) to substitute the English score **or** apply capped certificate bonus (enforcing Thông tư 06/2026 no-double-counting rule).
2. **ĐGNL ĐHQG Hà Nội (HSA 2026 — Thang 150, mean `79.39`, max `133`)**:
   - Input `0–150` → piecewise-linear percentile interpolation via `exam_metadata.json` to equivalent `/30` score + direct badge comparison against each major's `dgnl_hsa_cutoff`.
3. **ĐGNL ĐHQG TP.HCM (V-ACT 2026 — Thang 1200, mean `~681`, max `1139`)**:
   - Input `0–1200` → piecewise-linear percentile interpolation to equivalent `/30` score + direct comparison against `dgnl_vact_cutoff`.
4. **ĐGTD ĐH Bách khoa Hà Nội (TSA 2026 — Thang 100, mean `54.96`, max `98.98`)**:
   - Input `0–100` → piecewise-linear percentile interpolation to equivalent `/30` score + direct comparison against `dgtd_tsa_cutoff`.
5. **Xét Học bạ THPT (6 Học kỳ — Thang 30)**:
   - Input 3-subject 6-semester average (`0–30`) → applies `HOC_BA` equivalency curve from `exam_metadata.json` and surfaces the Thông tư 06/2026 mandatory THPT floor warning.
- **One-Click Carry-Over**: Button **"Dùng điểm này để Dự đoán 2027 →"** updates the global student score state and navigates directly to Module 1.

---

### Module 3: Tư vấn Tuyển sinh & Định hướng Nghề nghiệp (HUST Pathfinder Career Path + AI Advisor)
**Goal**: Blend Holland RIASEC personality profiling with academic score, budget, and geographic constraints to recommend well-matched majors, full career roadmaps, and instant Vietnamese Q&A counseling.

#### Sub-Feature 3A: Holland RIASEC Interactive Assessment
- Loads the **18 Vietnamese quiz items** from `backend/data/career_assessment.json` (3 per dimension: `R` Kỹ thuật, `I` Nghiên cứu, `A` Nghệ thuật, `S` Xã hội, `E` Quản lý, `C` Nghiệp vụ).
- Clean 1–5 Likert scale (*Hoàn toàn không đúng* → *Rất đúng với tôi*) presented in 3 bite-sized pages (6 questions/step) with a progress bar and quick-demo preset button (*"Điền nhanh mẫu thử"* for rapid exploration).
- Optional Context Inputs alongside/after quiz: Current Score (auto-filled from global pill), Exam Block, Max Tuition (`triệu/năm`), Preferred Region (`Toàn quốc / Bắc / Trung / Nam`).
- **Result Dashboard**:
  - **6-Axis Radar Chart** of normalized RIASEC scores (`0–100%`) rendered in HUST Crimson (`#C8102E` stroke, soft crimson fill).
  - **Top-2 Holland Code Card** (e.g., `I-R · Nhà Nghiên cứu & Kỹ thuật`) displaying `name_vi`, `summary`, `strengths`, `roadmap_steps`, and `future_outlook_2030`.
  - **Personalized Major Recommendations** ranked by composite **Career-Fit Score (0–100)**:
    - `50%` Holland Code overlap (`major.holland_codes` vs user's top 3 RIASEC dimensions)
    - `30%` Academic Score Feasibility (peaks for `Vừa sức` & `An toàn` majors near student's score)
    - `20%` Budget & Region Match (`tuition_m <= max_budget`, region matches preference)
  - Each recommended major displays `career_paths`, `avg_starting_salary_m`, `demand_trend`, and a one-click **`+ Thêm vào Nguyện vọng`** button.

#### Sub-Feature 3B: Smart Vietnamese Advisory Q&A (Cố vấn AI HUST Pathfinder)
- Accessible both inside Tab 3 ("Cố vấn AI HUST Pathfinder") and as a collapsible floating drawer button across all tabs.
- **Grounded, Zero-Hallucination Local Advisor**: Powered by a backend `/api/advisor/chat` endpoint that parses student intent (score queries, university/major comparisons, IELTS/priority rules, career advice, NV strategy) and grounds answers directly in `universities.json`, `exam_metadata.json`, and `career_assessment.json` + the student's live score & RIASEC profile.
- **Starter Prompt Chips**:
  - *"25.5 điểm khối A00 nên chọn ngành CNTT trường nào?"*
  - *"Điểm ưu tiên KV1 trên 22.5 tính thế nào?"*
  - *"Gợi ý chiến lược xếp 6 nguyện vọng không lo trượt"*
  - *"So sánh học phí và điểm chuẩn HUST vs UET"*
- Responses render structured markdown/cards with clickable major badges (`+ Thêm NV`).

---

### Module 4: Tối ưu Danh sách Nguyện vọng & So sánh Ngành/Trường (NV Optimizer & Comparator)
**Goal**: Prevent students from making fatal ordering mistakes under Bộ GD&ĐT's sequential virtual filtering (*Lọc ảo*) algorithm, and let them compare 2–3 finalist majors side by side.

#### Sub-Feature 4A: Smart NV1..NVn Optimizer
- **Global Persistent Wishlist**: Students can click `+ Thêm NV` from any tab (Prediction, Career Path, UniMap); state persists in `localStorage` (`hust_pathfinder_state_v1`) and syncs cleanly with backend optimization.
- **Bộ GD&ĐT Virtual Filtering Strategy Banner**: Concise visual explainer of why **NV1 must be your dream/reach major** and **final NVs must be safe anchors** (*"Hệ thống xét từ NV1 xuống — đỗ NV trên sẽ dừng ngay, không xét NV dưới"*).
- **One-Click Smart Auto-Sort (`Tối ưu thứ tự NV`)**:
  - Groups wishes into 3 optimal bands:
    1. **Nhóm 1 — Mơ ước / Thử thách (`P < 40%`)**: Placed first (`NV1–NV2`), ordered by descending 2027 predicted cutoff.
    2. **Nhóm 2 — Mục tiêu / Vừa sức (`40% <= P < 70%`)**: Placed middle (`NV3–NV5`), ordered by descending 2027 predicted cutoff.
    3. **Nhóm 3 — An toàn / Chốt chặn (`P >= 70%`)**: Placed last (`NV6+`), ordered by descending cutoff (ensuring the highest-prestige safe option triggers before lower fallbacks).
  - Also checks Thông tư 06/2026 limits: warns if total wishes exceed `15` or if a teacher-training (`Sư phạm`) major is placed after `NV5`.
- **Portfolio Risk & Health Audit**:
  - Shows count breakdown: `X Thử thách · Y Vừa sức · Z An toàn`.
  - Computes **Xác suất đỗ ít nhất 1 nguyện vọng** (conservative correlated-portfolio estimate rather than naive independence: `max_prob + 0.55 * (1 - max_prob) * (1 - Π_{i != max}(1 - P_i))`, capped at `99.0%`).
  - Actionable Vietnamese warnings:
    - *Nguy cơ trượt toàn bộ*: No wish has `probability_pct >= 70%` → recommends adding 1–2 `An toàn` majors.
    - *Thứ tự chưa tối ưu*: An `An toàn` major is ranked above a `Thử thách` or `Vừa sức` major → prompts one-click auto-sort.
    - *Phân bổ lệch*: All wishes are `Thử thách` (`P < 40%`) or too narrow (all within the same single school).
- Manual reorder controls (`↑` / `↓` buttons + remove button + "Thêm nhanh NV An toàn gợi ý" helper).

#### Sub-Feature 4B: Side-by-Side Comparison (2–3 Majors)
- Compare 2 to 3 majors selected via checkboxes/buttons (`So sánh (2/3)`).
- **Comparison Matrix**:
  - University & Region & Tier & `data_source_2026`
  - 2026 Actual Cutoff (`official_2026` / `calibrated_2026`) vs 2027 Predicted Interval `[ci_low – ci_high]`
  - Student's Admission Probability % & Badge (`An toàn / Vừa sức / Thử thách`)
  - Quota 2027 & Annual Tuition (`tuition_m`)
  - Supported Exam Blocks + ĐGNL HSA / V-ACT / ĐGTD TSA thresholds
  - Holland Codes, Starting Salary (`avg_starting_salary_m`), Market Demand (`demand_trend`), Career Paths
- **Overlaid 5-Year (`2022–2026`) + 2027 Trend Chart**: Multi-series chart plotting all 2–3 majors on the same Y-axis (`#C8102E`, `#0F766E`, `#D97706`) alongside the student's score line.

---

### Module 5: Tra cứu Trường & Ngành Toàn quốc (UniMap Explorer)
**Goal**: Fast, comprehensive discovery across all 35 universities and 170 majors spanning North (`Bắc`), Central (`Trung`), and South (`Nam`) Vietnam.

- **Vietnamese Diacritic-Insensitive Instant Search**: Searching `"bach khoa"`, `"kinh te"`, `"cntt"`, `"BKA"`, or `"7480201"` matches immediately by normalizing NFD diacritics (including `đ` → `d`).
- **Multi-Facet Filter Bar**:
  - Region pills: `Tất cả`, `Miền Bắc`, `Miền Trung`, `Miền Nam`
  - Major Category dropdown (strictly matching the 9 standardized categories):
    - `CNTT & AI`, `Kỹ thuật & Bán dẫn`, `Kinh tế & Quản trị`, `Tài chính - Ngân hàng`, `Y - Dược`, `Ngôn ngữ & Truyền thông`, `Sư phạm & Xã hội`, `Luật & Hành chính`, `Logistics & Chuỗi cung ứng`
  - Exam Block filter: `A00, A01, B00, C00, D01, D07, A02, D14`
  - Institution Type (`Công lập`, `Công lập tự chủ`, `Tư thục`) & Tier (`Top 1`, `Top 2`, `Tiêu chuẩn`)
  - Cutoff Range (`min_cutoff`–`max_cutoff`) & Max Tuition (`triệu/năm`)
- **Dual View Modes**:
  1. **Theo Trường (University Cards)**: Displays school code (`BKA`), short name (`HUST`), city/region, type, tier badge, tuition range, highlights, and an expandable list of majors with cutoffs.
  2. **Theo Ngành (Majors Grid/Table)**: Flat sortable list across all majors (sort by `Điểm chuẩn 2026`, `Dự đoán 2027`, `Xác suất đỗ`, `Học phí tăng dần`, `Chỉ tiêu`) with direct `+ Thêm NV` and `So sánh` actions.
- **Major Detail Modal / Drawer**: Click any major anywhere in the app to open a rich detail sheet with its 5-year (`2022–2026`) + 2027 cutoff chart, `data_source_2026` & `cutoff_2026_provenance` citation, quota history, alternative exam cutoffs (HSA/V-ACT/TSA), career paths, salary, and website link.

---

## 3. UI Component & Tab Specification (for `frontend`)

### 3.1 Top-Level Navigation (5 Tabs + Persistent Chrome)

| Tab # | Route / Key | Vietnamese Label | Primary Purpose |
| :---: | :--- | :--- | :--- |
| **1** | `predict` | **Dự đoán 2027** | Quick score entry, 2027 cutoff prediction from 2022–2026 history, probability cards, 5-year chart, 2026 national percentile |
| **2** | `converter` | **Quy đổi Điểm** | MOET diminishing priority (>=22.5) + Thông tư 06/2026 rules + IELTS / HSA / V-ACT / TSA / Học bạ converter |
| **3** | `career` | **Hướng nghiệp & AI** | 18-item Holland RIASEC quiz, Radar chart, career roadmap & Cố vấn AI HUST Pathfinder chat |
| **4** | `wishlist` | **Tối ưu Nguyện vọng** | NV1..NVn virtual filtering auto-sorter (<=15 NV), portfolio health check & 2–3 major side-by-side comparison |
| **5** | `explore` | **Tra cứu UniMap** | Nationwide search & multi-filter directory of 35 universities & 170 majors with 2026 provenance badges |

### 3.2 Shared Persistent Components
1. **`AppHeader`**: Sticky crisp-white navbar with **HUST Pathfinder** logo (`hustGrad` crimson emblem + `2027` badge), 5 tabs, live `StudentScorePill` (`A00 · 26.25 đ`), `WishlistBadge` (`NV (4)`), and Theme toggle.
2. **`MajorDetailDrawer`**: Slide-over modal triggered from any major card/row showing 5-year (`2022–2026`) + 2027 SVG chart, CI band, confidence badge, 2026 source citation, ĐGNL/ĐGTD benchmarks, career paths, and `+ Thêm NV` / `So sánh` toggles.
3. **`FloatingAdvisorWidget`**: Collapsible bottom-right `"Hỏi HUST Pathfinder AI"` button (HUST Crimson `#C8102E`) opening a compact chat drawer with student context pre-attached (also embeddable full-width inside Tab 3).
4. **`TierBadge` & `ProbabilityBar`**: Reusable status indicator strictly using the Section 1.3 hex tokens (`An toàn` emerald `#10B981`, `Vừa sức` amber `#F59E0B`, `Thử thách` terracotta `#EA580C`).

### 3.3 Key Frontend UX & State Rules
- **Single Source of Truth for Student Profile**: Store `{ method, exam_block, raw_score, effective_score, region_code, policy_code, ielts_band, max_tuition, preferred_region, holland_scores, wishlist_ids, compare_ids }` in `localStorage` under key **`hust_pathfinder_state_v1`** so entering a score in Tab 1 or Tab 2 immediately personalizes Tabs 1, 3, 4, and 5.
- **Zero Dead States**:
  - Pre-seed a realistic default demo state (e.g., `A00`, `25.50` điểm) so Tab 1 renders rich predictions immediately on first load without staring at a blank screen.
  - Provide helpful empty states with 1-click CTAs (e.g., in Tab 4 when Wishlist is empty: *"Chưa có nguyện vọng nào — Chọn nhanh bộ NV mẫu theo điểm của bạn"*).
- **Responsive Layout**:
  - Desktop (`>= 1024px`): Max container width `1280px`, 2-column split (filter/input sidebar `320px–360px` + results grid) or 3-column card grid.
  - Tablet/Mobile (`< 768px`): Single-column stacked cards, horizontal scrollable filter chips, bottom fixed tab bar.
- **UTF-8 Vietnamese UI**: All labels, tooltips, chart legends, and error states must be in clean, natural Vietnamese with proper diacritics.

---

## 4. Backend API Specification (`HUST Pathfinder API`)

All endpoints return UTF-8 JSON (`application/json; charset=utf-8`) and load data cleanly from `backend/data/*.json` (`app.title = "HUST Pathfinder API"`).

| Endpoint | Method | Purpose & Key Fields |
| :--- | :---: | :--- |
| `/api/health` | `GET` | Health check + loaded counts (`universities_count`, `majors_count`, `version`). |
| `/api/metadata` | `GET` | Returns `exam_metadata.json` (2026 exam blocks, MOET priority tables, Thông tư 06/2026 rules, conversion curves, IELTS table) + list of standardized categories & regions. |
| `/api/universities` | `GET` | UniMap search & filter. Query params: `q`, `region`, `type`, `tier`, `category`, `exam_block`, `min_cutoff`, `max_cutoff`, `max_tuition`, `sort_by`. Returns filtered universities (`data_source_2026`) + enriched majors (including `cutoff_2026`, `cutoff_2026_provenance`, `predicted_2027`, `ci_low`, `ci_high`, `confidence_level`). |
| `/api/majors/{major_id}` | `GET` | Full detail for one major including parent university metadata (`data_source_2026`), 5-year `history` (`2022–2026`), 2027 prediction metrics, optional `student_score` query param for live probability. |
| `/api/score/convert` | `POST` | Computes MOET diminishing priority (`raw_bonus`, `taper_ratio`, `effective_bonus`, `tapered_loss`, `final_score`) + Thông tư 06/2026 compliance flags and multi-method conversion (`THPT`, `HSA`, `V-ACT`, `TSA`, `HOC_BA`, optional `ielts_band`) + 2026 `percentile_rank` for the chosen exam block. |
| `/api/predict` | `POST` | Input: `{ score, exam_block, region?, category?, max_tuition?, method?, raw_method_score?, limit? }`. Returns `{ academic_year: 2027, reference_exam_year: 2026, percentile_rank, summary: { safe_count, match_count, reach_count }, predictions: [...] }`. Each prediction includes: `major_id`, `university_code`, `university_name`, `major_name`, `category`, `region`, `tuition_m`, `cutoff_2026`, `cutoff_2026_provenance`, `predicted_2027`, `ci_low`, `ci_high`, `confidence_level`, `trend_delta`, `margin`, `probability_pct`, `tier` (`An toàn`/`Vừa sức`/`Thử thách`), `tier_code` (`HIGH`/`MID`/`LOW`), `history`, `alt_method_status`. |
| `/api/career/questions` | `GET` | Returns the 18 Holland RIASEC questions & Likert scale labels from `career_assessment.json`. |
| `/api/career/assess` | `POST` | Input: `{ answers: { item_id: 1..5 }, score?, exam_block?, region?, max_tuition? }`. Returns `{ riasec_scores: { R, I, A, S, E, C }, top_codes: ["I", "R"], primary_profile, secondary_profile, recommended_majors: [...] }` where each major has `career_fit_score`, `holland_match_pct`, `probability_pct`, `tier`, `career_paths`, `avg_starting_salary_m`, `demand_trend`. |
| `/api/wishlist/optimize` | `POST` | Input: `{ score, exam_block, major_ids: [...] }`. Returns `{ current_order: [...], optimized_order: [...], is_already_optimal: bool, portfolio_metrics: { safe_count, match_count, reach_count, overall_admission_prob_pct, risk_level }, warnings: [...], suggested_safe_additions: [...] }`. |
| `/api/compare` | `POST` | Input: `{ major_ids: [2..3 ids], score?, exam_block? }`. Returns normalized side-by-side comparison objects + unified year axis (`2022–2027`) for overlaid trend charting. |
| `/api/advisor/chat` | `POST` | Input: `{ message, context?: { score, exam_block, region, max_tuition, top_holland_codes, wishlist_ids } }`. Returns `{ reply_markdown, referenced_majors: [...], follow_up_prompts: [...] }` grounded strictly in `backend/data/*.json` (2022–2026 official cutoffs + Thông tư 06/2026). |

### Recommended Extra Computed Fields per Major (Backend Helper)
To keep frontend rendering clean and consistent across all 5 tabs, `backend` attaches these derived fields via a shared prediction helper:
- `cutoff_2026: float` and `cutoff_2026_provenance: "official_2026" | "calibrated_2026"`
- `predicted_2027: float` — Recency-weighted 5-year (`2022–2026`) trend + `quota_2027`-adjusted forecast
- `ci_low: float`, `ci_high: float` — Backtest MAE confidence interval
- `confidence_level: "Rất cao" | "Trung bình" | "Thận trọng"` — Prediction stability badge
- `trend_delta: float` — `predicted_2027 - cutoff_2026` (for `↑ +0.35` / `↓ -0.20` pills)
- `probability_pct: float` — `2.0` to `98.0` when `score` is supplied
- `tier: "An toàn" | "Vừa sức" | "Thử thách"` and `tier_code: "HIGH" | "MID" | "LOW"`

---

## 5. End-to-End Verification Checklist (for Downstream QA)

1. **MOET Priority Formula Edge Cases**:
   - `raw_score = 21.0`, `KV1 (+0.75)` → `effective_bonus = 0.75`, `final_score = 21.75` (no taper).
   - `raw_score = 24.0`, `KV1 (+0.75)` → `effective_bonus = ((30 - 24)/7.5) * 0.75 = 0.60`, `final_score = 24.60`.
   - `raw_score = 27.0`, `KV1 + UT1 (+2.75)` → `effective_bonus = ((30 - 27)/7.5) * 2.75 = 1.10`, `final_score = 28.10`.
   - `raw_score = 30.0`, any bonus → `effective_bonus = 0.00`, `final_score = 30.00`.
2. **Tier & Brand Color Consistency**: Brand elements use HUST Crimson Red (`#C8102E`) & Crisp White (`#FFFFFF`); `An toàn` (`>= 70%`) renders emerald `#10B981`; `Vừa sức` (`40–69.9%`) renders amber `#F59E0B`; `Thử thách` (`< 40%`) renders warm terracotta `#EA580C`.
3. **NV Ordering Correctness**: `POST /api/wishlist/optimize` never places an `An toàn` major ahead of a `Thử thách` or `Vừa sức` major, warns whenever `safe_count == 0`, and flags Thông tư 06/2026 limits (`> 15` NV or `Sư phạm` after NV5).
4. **Vietnamese Search & UTF-8**: Searching `"bach khoa"` returns `ĐH Bách khoa Hà Nội` (`BKA`), `ĐH Bách khoa - ĐHQG TP.HCM` (`QSB`), and `ĐH Bách khoa - ĐH Đà Nẵng` (`DDK`) with zero mojibake.
