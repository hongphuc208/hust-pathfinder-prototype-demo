/**
 * HUST Pathfinder 2027 — Modular View Renderers (All 5 Tabs + Detail Drawer)
 * Grounded on 2022–2026 actual cutoffs, 2026 THPT score distributions & Thông tư 06/2026/TT-BGDĐT.
 */

import {
  EXAM_BLOCKS,
  REGIONS,
  STANDARD_CATEGORIES,
  STARTER_PROMPTS,
  confidenceBadgeHtml,
  escapeHtml,
  fmtInt,
  fmtPct,
  fmtScore,
  fmtTuition,
  getTierCode,
  probabilityBarHtml,
  provenanceBadgeHtml,
  renderSafeMarkdown,
  tierBadgeHtml,
  trendDeltaHtml,
} from './utils.js';
import {
  renderCutoffTrendChart,
  renderMultiMajorTrendChart,
  renderProbabilityGauge,
  renderRiasecRadarChart,
  renderScoreDistributionChart,
} from './charts.js';

function hustBadgeHtml(uniCode) {
  return String(uniCode || '').toUpperCase() === 'BKA'
    ? '<span class="badge badge-hust" title="Đại học Bách khoa Hà Nội">HUST</span>'
    : '';
}

function actionButtonsHtml(majorId, state, { compact = false } = {}) {
  const inWishlist = state.wishlistIds.includes(majorId);
  const inCompare = state.compareIds.includes(majorId);
  const sizeCls = compact ? 'btn-xs' : 'btn-sm';
  return `
    <button type="button" class="btn btn-outline ${sizeCls}" data-action="open-major" data-major-id="${escapeHtml(majorId)}">Chi tiết &amp; Biểu đồ</button>
    <button type="button" class="btn ${inWishlist ? 'btn-in-list' : 'btn-soft'} ${sizeCls}" data-action="toggle-wishlist" data-major-id="${escapeHtml(majorId)}">${inWishlist ? '✓ Đã thêm NV' : '+ Thêm NV'}</button>
    <button type="button" class="btn ${inCompare ? 'btn-in-compare' : 'btn-ghost'} ${sizeCls}" data-action="toggle-compare" data-major-id="${escapeHtml(majorId)}">${inCompare ? '✓ Đang so sánh' : 'So sánh'}</button>
  `;
}

/* ============================================================================
   TAB 1: DỰ ĐOÁN 2027 (predict)
   ============================================================================ */
export function renderPredictTab(state) {
  const data = state.predictData;
  const f = state.predictFilters;
  const preds = data?.predictions || [];
  const filteredPreds = f.tier === 'ALL'
    ? preds
    : preds.filter((p) => getTierCode(p) === f.tier);

  const predsSafeCount = preds.filter((p) => getTierCode(p) === 'HIGH').length;
  const predsMatchCount = preds.filter((p) => getTierCode(p) === 'MID').length;
  const predsReachCount = preds.filter((p) => getTierCode(p) === 'LOW').length;
  const safeCount = data?.summary?.safe_count ?? predsSafeCount;
  const matchCount = data?.summary?.match_count ?? predsMatchCount;
  const reachCount = data?.summary?.reach_count ?? predsReachCount;
  const topPct = data?.top_percent ?? 0;

  const dist = data?.distribution || {};
  const distMean = dist.mean ?? 19.41;
  const distStd = dist.std ?? 3.65;
  const distCandidates = dist.candidate_count ?? null;
  const distTop30 = dist.top_30_count ?? null;

  return `
    <div class="hero-banner">
      <div class="hero-top">
        <div>
          <span class="hero-eyebrow">HUST Pathfinder Engine · 2027</span>
          <h1>Dự đoán Điểm chuẩn Đại học 2027 &amp; Tối ưu Nguyện vọng</h1>
          <p class="hero-desc">Dự báo 2027 dựa trên <strong>Điểm chuẩn chính thức 2026</strong> (chuỗi 5 năm 2022–2026), <strong>Phổ điểm THPT 2026 Bộ GD&amp;ĐT</strong>, chỉ tiêu 2027 và quy chế <strong>Thông tư 06/2026/TT-BGDĐT</strong>.</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-tab-jump="converter">Tính điểm ưu tiên / ĐGNL →</button>
      </div>

      <form class="quick-input-card" id="predict-form">
        <div class="quick-input-grid">
          <label class="field-label">
            <span>Điểm xét tuyển (/30)</span>
            <input type="number" id="pred-score-input" class="input-control tabular" min="10" max="30" step="0.05" value="${escapeHtml(state.profile.score)}" required />
          </label>
          <label class="field-label">
            <span>Khối thi</span>
            <select id="pred-block-select" class="input-control">
              ${EXAM_BLOCKS.map((b) => `<option value="${b.code}" ${state.profile.exam_block === b.code ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
            </select>
          </label>
          <label class="field-label">
            <span>Khu vực</span>
            <select id="pred-region-select" class="input-control">
              ${REGIONS.map((r) => `<option value="${r.value}" ${f.region === r.value ? 'selected' : ''}>${escapeHtml(r.label)}</option>`).join('')}
            </select>
          </label>
          <label class="field-label">
            <span>Nhóm ngành</span>
            <select id="pred-category-select" class="input-control">
              <option value="">Tất cả nhóm ngành</option>
              ${STANDARD_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${f.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </label>
          <label class="field-label">
            <span>Học phí tối đa: <strong class="tabular" id="pred-tuition-label">${f.max_tuition ? `${f.max_tuition} tr/năm` : 'Không giới hạn'}</strong></span>
            <input type="range" id="pred-tuition-range" class="range-control" min="0" max="120" step="5" value="${f.max_tuition || 0}" />
          </label>
          <button type="submit" class="btn btn-primary" ${state.loading.predict ? 'disabled' : ''}>${state.loading.predict ? 'Đang tính...' : 'Dự đoán 2027'}</button>
        </div>
      </form>
    </div>

    ${state.errors.predict ? `<div class="warning-banner">${escapeHtml(state.errors.predict)}</div>` : ''}

    <div class="kpi-strip">
      <div class="kpi-card kpi-safe">
        <span class="kpi-label">Ngành An toàn (&ge; 70%)</span>
        <span class="kpi-value tabular">${safeCount}</span>
        <span class="kpi-hint">Nên xếp làm NV chốt chặn cuối</span>
      </div>
      <div class="kpi-card kpi-match">
        <span class="kpi-label">Ngành Vừa sức (40–69.9%)</span>
        <span class="kpi-value tabular">${matchCount}</span>
        <span class="kpi-hint">Trọng tâm cạnh tranh hợp lý</span>
      </div>
      <div class="kpi-card kpi-reach">
        <span class="kpi-label">Ngành Thử thách (&lt; 40%)</span>
        <span class="kpi-value tabular">${reachCount}</span>
        <span class="kpi-hint">Xếp ở NV1–NV2 cho ngành mơ ước</span>
      </div>
      <div class="kpi-card kpi-rank">
        <span class="kpi-label">Xếp hạng phổ điểm 2026 (${escapeHtml(state.profile.exam_block)})</span>
        <span class="kpi-value tabular">Top ${Number(topPct).toFixed(1)}%</span>
        <span class="kpi-hint">Phân vị đạt ${fmtPct(data?.percentile_rank ?? 0)} thí sinh</span>
      </div>
    </div>

    ${data ? `
      <div class="predict-overview-row">
        <div class="card">
          <div class="section-header" style="margin-bottom:8px;">
            <div>
              <h3>Phổ điểm THPT 2026 Bộ GD&amp;ĐT — Khối ${escapeHtml(data.exam_block || state.profile.exam_block)}</h3>
              <p class="section-subtitle" style="margin:2px 0 0;">
                ${distCandidates ? `<strong class="tabular">${fmtInt(distCandidates)}</strong> thí sinh · ` : ''}TB <strong class="tabular">${fmtScore(distMean)}đ</strong> · Điểm của bạn (<strong class="tabular">${fmtScore(data.student_score)}đ</strong>) thuộc <strong>Top ${Number(topPct).toFixed(1)}%</strong>
              </p>
            </div>
            <span class="badge badge-official">Phổ điểm 2026</span>
          </div>
          ${renderScoreDistributionChart({
            mean: distMean,
            std: distStd,
            candidate_count: distCandidates,
            top_30_count: distTop30,
            student_score: data.student_score ?? state.profile.score,
            top_percent: topPct,
            exam_block: data.exam_block || state.profile.exam_block,
          })}
        </div>

        <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
          <div>
            <h3>Chiến lược xét tuyển 2027 theo Thông tư 06/2026</h3>
            <p class="section-subtitle">Hồ sơ <strong>${escapeHtml(state.profile.exam_block)} · ${fmtScore(state.profile.score)} điểm</strong>:</p>
            <ul style="margin:10px 0 0 18px;padding:0;font-size:0.88rem;display:flex;flex-direction:column;gap:6px;">
              <li>Đăng ký <strong>tối đa 15 nguyện vọng</strong> (ngành Sư phạm bắt buộc đặt trong <strong>NV1–NV5</strong>).</li>
              <li>Xếp <strong>1–2 ngành Thử thách</strong> (NV1–NV2) → <strong>2–3 ngành Vừa sức</strong> → <strong>1–2 ngành An toàn (&ge;70%)</strong> chốt chặn cuối.</li>
              <li>Tất cả phương thức quy đổi bắt buộc về thang bách phân vị thống nhất 30 điểm.</li>
            </ul>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-soft btn-sm" data-action="seed-sample-wishlist">Tạo nhanh bộ 5 NV mẫu</button>
            <button type="button" class="btn btn-outline btn-sm" data-tab-jump="wishlist">Mở Tối ưu NV (${state.wishlistIds.length})</button>
          </div>
        </div>
      </div>
    ` : ''}

    <div class="results-toolbar">
      <div class="filter-pills" id="predict-tier-pills">
        <button type="button" class="filter-pill ${f.tier === 'ALL' ? 'active' : ''}" data-pred-tier="ALL">Tất cả (${preds.length})</button>
        <button type="button" class="filter-pill pill-high ${f.tier === 'HIGH' ? 'active' : ''}" data-pred-tier="HIGH">An toàn (${predsSafeCount})</button>
        <button type="button" class="filter-pill pill-mid ${f.tier === 'MID' ? 'active' : ''}" data-pred-tier="MID">Vừa sức (${predsMatchCount})</button>
        <button type="button" class="filter-pill pill-low ${f.tier === 'LOW' ? 'active' : ''}" data-pred-tier="LOW">Thử thách (${predsReachCount})</button>
      </div>
      <div class="section-subtitle" style="margin:0;">Hiển thị <strong class="tabular">${filteredPreds.length}</strong> ngành phù hợp</div>
    </div>

    ${state.loading.predict && !preds.length ? '<div class="loading-box">Đang chạy mô hình dự đoán điểm chuẩn 2027...</div>' : ''}

    ${!state.loading.predict && !filteredPreds.length ? `
      <div class="empty-state">
        <h3>Không có ngành nào khớp bộ lọc hiện tại</h3>
        <p>Thử nới lỏng giới hạn học phí, đổi khu vực về Toàn quốc hoặc chọn lại mức lọc "Tất cả".</p>
        <button type="button" class="btn btn-primary btn-sm" data-action="reset-predict-filters">Đặt lại bộ lọc</button>
      </div>
    ` : `
      <div class="prediction-grid">
        ${filteredPreds.map((item) => `
          <article class="card card-interactive pred-card">
            <div class="pred-card-head">
              <div>
                <div class="pred-uni-line">
                  ${hustBadgeHtml(item.university_code)}
                  <span>${escapeHtml(item.university_code)}</span>
                  <span>·</span>
                  <span>${escapeHtml(item.university_name)}</span>
                </div>
                <h3 class="pred-major-name">${escapeHtml(item.major_name)}</h3>
              </div>
              ${tierBadgeHtml(item)}
            </div>

            <div class="pred-metrics-row">
              <div class="metric-box">
                <span class="metric-label">Chuẩn 2026</span>
                <span class="metric-val tabular">${fmtScore(item.cutoff_2026)}</span>
                <span class="metric-sub">Chỉ tiêu 2027: ${escapeHtml(item.quota_2027)}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">Dự đoán 2027</span>
                <span class="metric-val tabular">${fmtScore(item.predicted_2027)} ${trendDeltaHtml(item.trend_delta)}</span>
                <span class="metric-sub tabular">Khoảng [${fmtScore(item.ci_low)} – ${fmtScore(item.ci_high)}]</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">Độ ổn định</span>
                <div style="margin-top:3px;">${confidenceBadgeHtml(item.confidence_level)}</div>
              </div>
            </div>

            ${probabilityBarHtml(item)}

            <div class="meta-tags">
              ${provenanceBadgeHtml(item.cutoff_2026_provenance)}
              <span class="badge badge-neutral">${escapeHtml(item.category)}</span>
              <span class="badge badge-neutral">Miền ${escapeHtml(item.region)} · ${escapeHtml(item.city)}</span>
              <span class="badge badge-neutral tabular">${fmtTuition(item.tuition_m)}</span>
              ${item.alt_method_status ? `<span class="badge badge-accent" title="${escapeHtml(typeof item.alt_method_status === 'object' ? (item.alt_method_status.label || '') : '')}">${escapeHtml(typeof item.alt_method_status === 'object' ? `${item.alt_method_status.method}: ${item.alt_method_status.status}` : item.alt_method_status)}</span>` : ''}
            </div>

            <div class="pred-card-actions">
              ${actionButtonsHtml(item.major_id, state)}
            </div>
          </article>
        `).join('')}
      </div>
    `}
  `;
}

/* ============================================================================
   TAB 2: QUY ĐỔI ĐIỂM (converter)
   ============================================================================ */
export function renderConverterTab(state) {
  const c = state.converter;
  const res = state.converterResult;
  const blockObj = EXAM_BLOCKS.find((b) => b.code === c.exam_block) || EXAM_BLOCKS[0];

  const methods = [
    { id: 'THPT', name: 'THPT', scale: 'Thang 30' },
    { id: 'HSA', name: 'ĐGNL HSA', scale: 'ĐHQGHN /150' },
    { id: 'V-ACT', name: 'ĐGNL V-ACT', scale: 'ĐHQG-HCM /1200' },
    { id: 'TSA', name: 'ĐGTD TSA', scale: 'Bách khoa /100' },
    { id: 'HOC_BA', name: 'Học bạ', scale: '6 HK /30' },
  ];

  const maxMap = { THPT: 30, HSA: 150, 'V-ACT': 1200, TSA: 100, HOC_BA: 30 };
  const stepMap = { THPT: 0.05, HSA: 1, 'V-ACT': 5, TSA: 0.5, HOC_BA: 0.1 };

  const base30 = Number(res?.converted_base_30 ?? 0);
  const taperPct = base30 <= 22.5 ? 0 : Math.min(100, ((base30 - 22.5) / 7.5) * 100);
  const taperRatioPct = Math.round(Number(res?.taper_ratio ?? 1) * 100);
  const blockStats = res?.block_stats_2026 || null;

  return `
    <div class="section-header">
      <div>
        <h1>Quy đổi Điểm Đa phương thức &amp; Ưu tiên Bộ GD&amp;ĐT</h1>
        <p class="section-subtitle">Áp dụng chính xác công thức giảm dần điểm ưu tiên từ mốc <strong>22.50 điểm</strong>, phổ điểm THPT 2026 và quy định mới <strong>Thông tư 06/2026/TT-BGDĐT</strong>.</p>
      </div>
    </div>

    <div class="info-banner">
      <div style="font-size:1.15rem;line-height:1;">📋</div>
      <div>
        <strong>Quy chế mới 2026 (Thông tư 06/2026/TT-BGDĐT):</strong> Bắt buộc quy đổi bách phân vị tương đương giữa tối đa <strong>5 phương thức</strong>; xét <strong>Học bạ</strong> phải dùng đủ 6 học kỳ (Toán hoặc Văn &ge; 1/3 trọng số) kèm sàn 3 môn thi tốt nghiệp THPT tối thiểu <strong>15.0/30</strong> (mốc tham khảo an toàn <strong>16.0/30</strong>); chứng chỉ ngoại ngữ (IELTS) chỉ quy đổi điểm Tiếng Anh <em>hoặc</em> cộng khuyến khích (&le; <strong>1.5/30</strong>, không cộng lặp, tổng điểm cộng &le; <strong>3.0/30</strong>); đăng ký tối đa <strong>15 NV</strong> (Sư phạm NV1–NV5).
      </div>
    </div>

    <div class="two-col-layout">
      <div class="card">
        <h3 style="margin-bottom:12px;">1. Chọn phương thức xét tuyển</h3>
        <div class="method-tabs" id="conv-method-tabs">
          ${methods.map((m) => `
            <button type="button" class="method-btn ${c.method === m.id ? 'active' : ''}" data-conv-method="${m.id}">
              <strong>${m.name}</strong>
              <span>${m.scale}</span>
            </button>
          `).join('')}
        </div>

        <form id="converter-form" style="display:flex;flex-direction:column;gap:14px;">
          <div class="form-grid-2">
            <label class="field-label">
              <span>Khối tổ hợp tham chiếu</span>
              <select id="conv-block" class="input-control">
                ${EXAM_BLOCKS.map((b) => `<option value="${b.code}" ${c.exam_block === b.code ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
              </select>
            </label>

            <label class="field-label">
              <span>Điểm thô (${escapeHtml(c.method)} / ${maxMap[c.method]})</span>
              <input type="number" id="conv-raw-score" class="input-control tabular" min="0" max="${maxMap[c.method]}" step="${stepMap[c.method]}" value="${escapeHtml(c.raw_score)}" required />
            </label>
          </div>

          ${(c.method === 'THPT' || c.method === 'HOC_BA') ? `
            <div class="sub-well">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-size:0.8rem;font-weight:700;color:var(--color-secondary);">Hoặc nhập chi tiết 3 môn khối ${escapeHtml(blockObj.code)}</span>
                <label style="font-size:0.78rem;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
                  <input type="checkbox" id="conv-use-subjects" ${c.use_subjects ? 'checked' : ''} /> Dùng điểm 3 môn
                </label>
              </div>
              <div class="form-grid-3">
                ${blockObj.subjects.map((subj, idx) => `
                  <label class="field-label">
                    <span>${escapeHtml(subj)} (/10)</span>
                    <input type="number" class="input-control tabular conv-subj-input" data-subj-idx="${idx}" min="0" max="10" step="0.1" value="${escapeHtml(c.subject_scores[idx])}" ${c.use_subjects ? '' : 'disabled'} />
                  </label>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="form-grid-2">
            <label class="field-label">
              <span>Khu vực ưu tiên (Bộ GD&amp;ĐT)</span>
              <select id="conv-region" class="input-control">
                <option value="KV1" ${c.region_code === 'KV1' ? 'selected' : ''}>KV1 (+0.75 điểm)</option>
                <option value="KV2-NT" ${c.region_code === 'KV2-NT' ? 'selected' : ''}>KV2-NT (+0.50 điểm)</option>
                <option value="KV2" ${c.region_code === 'KV2' ? 'selected' : ''}>KV2 (+0.25 điểm)</option>
                <option value="KV3" ${c.region_code === 'KV3' ? 'selected' : ''}>KV3 (+0.00 điểm)</option>
              </select>
            </label>

            <label class="field-label">
              <span>Đối tượng ưu tiên</span>
              <select id="conv-policy" class="input-control">
                <option value="NONE" ${c.policy_code === 'NONE' ? 'selected' : ''}>Không thuộc đối tượng (0.00)</option>
                <option value="UT2" ${c.policy_code === 'UT2' ? 'selected' : ''}>Nhóm UT2 — Đối tượng 05–07 (+1.00)</option>
                <option value="UT1" ${c.policy_code === 'UT1' ? 'selected' : ''}>Nhóm UT1 — Đối tượng 01–04 (+2.00)</option>
              </select>
            </label>
          </div>

          <label class="field-label">
            <span>Chứng chỉ IELTS Academic (tùy chọn — theo Thông tư 06/2026 không cộng lặp)</span>
            <select id="conv-ielts" class="input-control">
              <option value="" ${!c.ielts_band ? 'selected' : ''}>Không sử dụng IELTS</option>
              ${[5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5].map((band) => `<option value="${band}" ${Number(c.ielts_band) === band ? 'selected' : ''}>IELTS ${band === 8.5 ? '8.5+' : band.toFixed(1)}</option>`).join('')}
            </select>
          </label>

          <button type="submit" class="btn btn-primary" ${state.loading.converter ? 'disabled' : ''}>${state.loading.converter ? 'Đang quy đổi...' : 'Tính điểm xét tuyển'}</button>
        </form>
      </div>

      <div class="card">
        ${state.errors.converter ? `<div class="warning-banner">${escapeHtml(state.errors.converter)}</div>` : ''}
        ${res?.hoc_ba_floor_warning ? `<div class="caution-banner">⚠️ ${escapeHtml(res.hoc_ba_floor_warning)}</div>` : ''}
        ${res ? `
          <div class="converter-hero-score">
            <div>
              <div style="font-size:0.78rem;font-weight:700;color:var(--color-text-muted);text-transform:uppercase;">Điểm xét tuyển cuối cùng</div>
              <div class="final-score-big tabular">${fmtScore(res.final_score)} <span style="font-size:1rem;font-weight:600;color:var(--color-text-muted);">/ 30</span></div>
              <div style="font-size:0.82rem;color:var(--color-accent);font-weight:700;margin-top:4px;">
                Ước tính Top ${Number(res.top_percent ?? 0).toFixed(1)}% phổ điểm THPT 2026 (${escapeHtml(c.exam_block)})
              </div>
              ${blockStats ? `<div class="metric-sub tabular" style="margin-top:2px;">Phổ điểm 2026 khối ${escapeHtml(c.exam_block)}: ${blockStats.candidate_count ? `${fmtInt(blockStats.candidate_count)} thí sinh · ` : ''}TB ${fmtScore(blockStats.mean)}đ</div>` : ''}
            </div>
            <button type="button" class="btn btn-primary" id="apply-converted-score-btn">Dùng điểm này để Dự đoán 2027 →</button>
          </div>

          <h3 style="margin-bottom:6px;">Diễn giải công thức giảm dần ưu tiên Bộ GD&amp;ĐT</h3>
          <p class="section-subtitle" style="margin-top:0;">Từ mốc 22.50 trở lên: <code>Ưu tiên thực nhận = ((30 - Điểm gốc) / 7.5) × Tổng ưu tiên</code></p>

          <div class="taper-meter">
            <div style="display:flex;justify-content:space-between;font-size:0.76rem;color:var(--color-text-muted);">
              <span>22.50 (Giữ 100%)</span>
              <span>Hiện tại: <strong class="tabular">${taperRatioPct}%</strong> mức ưu tiên</span>
              <span>30.00 (Còn 0%)</span>
            </div>
            <div class="taper-bar">
              <div class="taper-marker" style="left:${taperPct.toFixed(1)}%;"></div>
            </div>
          </div>

          <div class="formula-steps">
            <div class="formula-step">
              <span>Điểm quy đổi thang 30 (chưa cộng ưu tiên)</span>
              <strong class="tabular">${fmtScore(res.converted_base_30)} đ</strong>
            </div>
            <div class="formula-step">
              <span>Tổng điểm ưu tiên gốc (Khu vực + Đối tượng)</span>
              <strong class="tabular">+${fmtScore(res.raw_bonus)} đ</strong>
            </div>
            <div class="formula-step">
              <span>Hệ số giảm tuyến tính (Taper Ratio)</span>
              <strong class="tabular">${(Number(res.taper_ratio ?? 1) * 100).toFixed(1)}%</strong>
            </div>
            <div class="formula-step">
              <span>Điểm ưu tiên bị giảm trừ (trên 22.50)</span>
              <strong class="tabular" style="color:var(--reach-text);">-${fmtScore(res.tapered_loss)} đ</strong>
            </div>
            <div class="formula-step" style="background:var(--safe-surface);border:1px solid var(--safe-border);">
              <span style="color:var(--safe-text);font-weight:700;">Điểm ưu tiên thực nhận</span>
              <strong class="tabular" style="color:var(--safe-text);">+${fmtScore(res.effective_bonus)} đ</strong>
            </div>
          </div>

          ${res.ielts_applied ? `
            <div class="sub-well" style="margin-top:12px;">
              <strong style="color:var(--color-accent);">IELTS ${escapeHtml(res.ielts_applied.label || res.ielts_applied.band)}:</strong>
              ${res.ielts_applied.english_10 !== null && res.ielts_applied.english_10 !== undefined
                ? `Quy đổi <strong>${fmtScore(res.ielts_applied.english_10, 1)}</strong> điểm Tiếng Anh · Điểm cộng tham khảo (Thông tư 06/2026 không cộng lặp, trần chứng chỉ &le;1.5đ): <strong>+${fmtScore(res.ielts_applied.bonus_30)}</strong>.`
                : 'Chưa đủ ngưỡng quy đổi điểm Tiếng Anh.'}
              ${res.ielts_applied.note ? `<div class="metric-sub" style="margin-top:4px;">${escapeHtml(res.ielts_applied.note)}</div>` : ''}
            </div>
          ` : ''}

          ${res.explanation_vi ? `<p style="font-size:0.84rem;color:var(--color-text-muted);margin:12px 0 0;">${escapeHtml(res.explanation_vi)}</p>` : ''}

          <div style="margin-top:16px;">
            <h3>Bảng quy đổi tương đương đa phương thức (Phổ điểm 2026)</h3>
            <div class="equiv-grid">
              <div class="equiv-box">
                <div class="equiv-name">THPT /30</div>
                <div class="equiv-val tabular">${fmtScore(res.equivalents?.thpt)}</div>
              </div>
              <div class="equiv-box">
                <div class="equiv-name">ĐGNL HSA /150</div>
                <div class="equiv-val tabular">${fmtScore(res.equivalents?.hsa, 1)}</div>
              </div>
              <div class="equiv-box">
                <div class="equiv-name">V-ACT /1200</div>
                <div class="equiv-val tabular">${fmtScore(res.equivalents?.vact, 0)}</div>
              </div>
              <div class="equiv-box">
                <div class="equiv-name">ĐGTD TSA /100</div>
                <div class="equiv-val tabular">${fmtScore(res.equivalents?.tsa, 1)}</div>
              </div>
            </div>
          </div>
        ` : '<div class="loading-box">Nhập điểm và nhấn "Tính điểm xét tuyển" để xem kết quả chi tiết.</div>'}
      </div>
    </div>
  `;
}

/* ============================================================================
   TAB 3: HƯỚNG NGHIỆP & AI (career)
   ============================================================================ */
function renderAdvisorChatMessages(messages, state) {
  if (!messages.length) {
    return `
      <div class="chat-msg chat-msg-ai">
        <strong>Xin chào! Tôi là Cố vấn AI HUST Pathfinder 2027.</strong><br/>
        Tôi đã đồng bộ hồ sơ hiện tại của bạn (<strong>${escapeHtml(state.profile.exam_block)} · ${fmtScore(state.profile.score)} điểm</strong>) cùng dữ liệu điểm chuẩn 2022–2026 và <strong>Thông tư 06/2026/TT-BGDĐT</strong>. Hãy chọn một câu hỏi gợi ý bên dưới hoặc đặt câu hỏi bất kỳ nhé!
      </div>
    `;
  }
  return messages.map((m) => {
    if (m.role === 'user') {
      return `<div class="chat-msg chat-msg-user">${escapeHtml(m.text)}</div>`;
    }
    const refs = m.referenced_majors || [];
    return `
      <div class="chat-msg chat-msg-ai">
        <div>${renderSafeMarkdown(m.text)}</div>
        ${refs.length ? `
          <div class="chat-ref-cards">
            ${refs.map((r) => {
              const inWl = state.wishlistIds.includes(r.major_id);
              return `
                <div class="chat-ref-chip">
                  <span><strong>${escapeHtml(r.university_code || '')}</strong> · ${escapeHtml(r.major_name || r.name || r.major_id)}</span>
                  <button type="button" class="btn btn-outline btn-xs" data-action="open-major" data-major-id="${escapeHtml(r.major_id)}">Chi tiết</button>
                  <button type="button" class="btn ${inWl ? 'btn-in-list' : 'btn-soft'} btn-xs" data-action="toggle-wishlist" data-major-id="${escapeHtml(r.major_id)}">${inWl ? '✓ NV' : '+ NV'}</button>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

export function renderCareerTab(state) {
  const sub = state.careerSubTab;
  const qData = state.careerQuestions;
  const questions = qData?.questions || [];
  const scale = qData?.scale || [
    { value: 1, label: 'Không đúng' },
    { value: 2, label: 'Ít đúng' },
    { value: 3, label: 'Trung lập' },
    { value: 4, label: 'Khá đúng' },
    { value: 5, label: 'Rất đúng' },
  ];
  const answers = state.careerAnswers;
  const answeredCount = Object.keys(answers).length;
  const totalQ = questions.length || 18;
  const step = state.careerStep;
  const pageItems = questions.slice(step * 6, step * 6 + 6);
  const assess = state.careerResult;

  return `
    <div class="section-header">
      <div>
        <h1>Định hướng Nghề nghiệp Holland RIASEC &amp; Cố vấn AI HUST Pathfinder</h1>
        <p class="section-subtitle">Kết hợp sở thích nghề nghiệp, mức điểm thực tế <strong>${fmtScore(state.profile.score)} (${escapeHtml(state.profile.exam_block)})</strong> và dự báo điểm chuẩn 2027 để tìm ngành phù hợp nhất đến 2030.</p>
      </div>
      <div class="subtab-bar">
        <button type="button" class="subtab-btn ${sub === 'riasec' ? 'active' : ''}" data-career-subtab="riasec">Trắc nghiệm Holland (18 câu)</button>
        <button type="button" class="subtab-btn ${sub === 'advisor' ? 'active' : ''}" data-career-subtab="advisor">Cố vấn AI HUST Pathfinder</button>
      </div>
    </div>

    ${sub === 'riasec' ? `
      <div class="card" style="margin-bottom:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h3>Trắc nghiệm Holland RIASEC — Bước ${step + 1}/3</h3>
            <span class="section-subtitle">Đã hoàn thành <strong class="tabular">${answeredCount}/${totalQ}</strong> câu hỏi</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-soft btn-sm" id="career-fill-demo-btn">Điền nhanh mẫu thử (Công nghệ - Phân tích)</button>
            <button type="button" class="btn btn-ghost btn-sm" id="career-reset-btn">Làm lại</button>
          </div>
        </div>

        <div class="quiz-progress-track">
          <div class="quiz-progress-fill" style="width:${Math.round((answeredCount / Math.max(totalQ, 1)) * 100)}%;"></div>
        </div>

        <div class="sub-well" style="margin-bottom:16px;">
          <div class="form-grid-3">
            <label class="field-label">
              <span>Khu vực ưu tiên</span>
              <select id="career-region-select" class="input-control">
                ${REGIONS.map((r) => `<option value="${r.value}" ${state.careerFilters.region === r.value ? 'selected' : ''}>${escapeHtml(r.label)}</option>`).join('')}
              </select>
            </label>
            <label class="field-label">
              <span>Học phí tối đa (triệu/năm)</span>
              <input type="number" id="career-max-tuition" class="input-control tabular" min="0" max="150" step="5" placeholder="Không giới hạn" value="${escapeHtml(state.careerFilters.max_tuition || '')}" />
            </label>
            <div class="field-label">
              <span>Điểm &amp; Khối áp dụng</span>
              <div class="input-control tabular" style="background:var(--color-bg-surface);font-weight:700;">${escapeHtml(state.profile.exam_block)} · ${fmtScore(state.profile.score)} điểm</div>
            </div>
          </div>
        </div>

        ${!questions.length ? '<div class="loading-box">Đang tải bộ 18 câu hỏi Holland RIASEC...</div>' : `
          <div>
            ${pageItems.map((q, idx) => {
              const globalNum = step * 6 + idx + 1;
              const selectedVal = answers[q.id];
              return `
                <div class="quiz-item-card">
                  <div class="quiz-question-text"><span class="badge badge-accent" style="margin-right:6px;">Câu ${globalNum}</span> ${escapeHtml(q.statement)}</div>
                  <div class="likert-row">
                    ${scale.map((s) => `
                      <button type="button" class="likert-btn ${Number(selectedVal) === Number(s.value) ? 'selected' : ''}" data-q-id="${escapeHtml(q.id)}" data-q-val="${s.value}">
                        <span class="likert-num">${s.value}</span>
                        <span>${escapeHtml(s.label)}</span>
                      </button>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;flex-wrap:wrap;gap:10px;">
            <button type="button" class="btn btn-outline" id="career-prev-step" ${step === 0 ? 'disabled' : ''}>← Bước trước</button>
            <div style="display:flex;gap:8px;">
              ${step < 2 ? `<button type="button" class="btn btn-primary" id="career-next-step">Bước tiếp theo →</button>` : ''}
              <button type="button" class="btn btn-accent" id="career-submit-btn" ${state.loading.career ? 'disabled' : ''}>${state.loading.career ? 'Đang phân tích...' : 'Xem kết quả &amp; Ngành phù hợp'}</button>
            </div>
          </div>
        `}
      </div>

      ${state.errors.career ? `<div class="warning-banner">${escapeHtml(state.errors.career)}</div>` : ''}

      ${assess ? `
        <div class="career-result-top">
          <div class="card">
            <h3 style="margin-bottom:8px;">Hồ sơ Radar Holland RIASEC</h3>
            ${renderRiasecRadarChart(assess.riasec_scores || {})}
            <div style="text-align:center;margin-top:8px;">
              <span class="badge badge-accent">Mã Holland nổi bật: ${escapeHtml((assess.top_codes || []).join(' - '))}</span>
            </div>
          </div>

          <div class="card">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <span class="badge badge-accent">Nhóm chính: ${escapeHtml(assess.primary_profile?.code || '')}</span>
              ${assess.secondary_profile ? `<span class="badge badge-neutral">Nhóm phụ: ${escapeHtml(assess.secondary_profile.code || '')} · ${escapeHtml(assess.secondary_profile.name_vi || '')}</span>` : ''}
            </div>
            <h2>${escapeHtml(assess.primary_profile?.name_vi || 'Kết quả phân tích nghề nghiệp')}</h2>
            <p style="margin:8px 0 12px;font-size:0.92rem;">${escapeHtml(assess.primary_profile?.summary || '')}</p>

            ${(assess.primary_profile?.strengths || []).length ? `
              <div style="margin-bottom:12px;">
                <strong style="font-size:0.86rem;color:var(--color-secondary);">Điểm mạnh cốt lõi:</strong>
                <div class="meta-tags" style="margin-top:6px;">
                  ${assess.primary_profile.strengths.map((s) => `<span class="badge badge-high">${escapeHtml(s)}</span>`).join('')}
                </div>
              </div>
            ` : ''}

            ${assess.primary_profile?.future_outlook_2030 ? `
              <div class="sub-well">
                <strong style="font-size:0.84rem;color:var(--color-accent);">Triển vọng thị trường 2026–2030:</strong>
                <p style="margin:4px 0 0;font-size:0.86rem;">${escapeHtml(assess.primary_profile.future_outlook_2030)}</p>
              </div>
            ` : ''}
          </div>
        </div>

        ${(assess.primary_profile?.roadmap_steps || []).length ? `
          <div class="card" style="margin-bottom:20px;">
            <h3>Lộ trình phát triển sự nghiệp chuẩn bị đến 2030</h3>
            <div class="roadmap-grid">
              ${assess.primary_profile.roadmap_steps.map((rs) => `
                <div class="roadmap-step">
                  <div class="roadmap-stage">${escapeHtml(rs.stage)}</div>
                  <strong style="display:block;font-size:0.9rem;color:var(--color-secondary);margin-bottom:6px;">${escapeHtml(rs.title)}</strong>
                  <ul style="margin:0 0 0 16px;padding:0;font-size:0.82rem;display:flex;flex-direction:column;gap:4px;">
                    ${(rs.actions || []).map((act) => `<li>${escapeHtml(act)}</li>`).join('')}
                  </ul>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="section-header">
          <div>
            <h2>Top ngành đại học phù hợp nhất với bạn (Dự báo 2027)</h2>
            <p class="section-subtitle">Xếp hạng theo điểm Career-Fit tổng hợp (50% Holland + 30% Khả năng đỗ 2027 + 20% Học phí &amp; Khu vực)</p>
          </div>
        </div>

        <div class="prediction-grid">
          ${(assess.recommended_majors || []).map((m) => `
            <article class="card card-interactive pred-card">
              <div class="pred-card-head">
                <div>
                  <div class="pred-uni-line">
                    ${hustBadgeHtml(m.university_code)}
                    <span>${escapeHtml(m.university_code)}</span> · <span>${escapeHtml(m.university_name)}</span>
                  </div>
                  <h3 class="pred-major-name">${escapeHtml(m.major_name || m.name)}</h3>
                </div>
                <span class="badge badge-accent tabular">Fit ${Math.round(Number(m.career_fit_score ?? 0))}/100</span>
              </div>

              <div class="pred-metrics-row">
                <div class="metric-box">
                  <span class="metric-label">Dự đoán 2027</span>
                  <span class="metric-val tabular">${fmtScore(m.predicted_2027)}</span>
                  <span class="metric-sub">Chuẩn 2026: ${fmtScore(m.cutoff_2026)}</span>
                </div>
                <div class="metric-box">
                  <span class="metric-label">Xác suất đỗ 2027</span>
                  <span class="metric-val tabular">${fmtPct(m.probability_pct)}</span>
                  <div style="margin-top:2px;">${tierBadgeHtml(m)}</div>
                </div>
                <div class="metric-box">
                  <span class="metric-label">Thu nhập khởi điểm</span>
                  <span class="metric-sub" style="font-weight:700;color:var(--color-secondary);margin-top:2px;">${escapeHtml(m.avg_starting_salary_m || '—')}</span>
                  <span class="metric-sub">Học phí: ${fmtTuition(m.tuition_m)}</span>
                </div>
              </div>

              ${(m.career_paths || []).length ? `
                <div class="meta-tags">
                  ${m.career_paths.map((cp) => `<span class="badge badge-neutral">${escapeHtml(cp)}</span>`).join('')}
                </div>
              ` : ''}

              <div class="pred-card-actions">
                ${actionButtonsHtml(m.major_id, state)}
              </div>
            </article>
          `).join('')}
        </div>
      ` : ''}
    ` : `
      <div class="advisor-panel-layout">
        <div class="chat-box">
          <div class="advisor-drawer-head">
            <div class="advisor-title-group">
              <span class="advisor-badge-dot"></span>
              <div>
                <strong>Cố vấn AI HUST Pathfinder — Tư vấn Tuyển sinh 2027</strong>
                <div class="advisor-subtitle">Trả lời trực tiếp từ dữ liệu 2022–2026 (35 trường · 170 ngành) &amp; Thông tư 06/2026/TT-BGDĐT</div>
              </div>
            </div>
          </div>
          <div class="advisor-messages" id="tab-advisor-messages">
            ${renderAdvisorChatMessages(state.advisorMessages, state)}
          </div>
          <div class="advisor-prompts">
            ${(state.advisorFollowUps.length ? state.advisorFollowUps : STARTER_PROMPTS).map((p) => `
              <button type="button" class="prompt-chip" data-advisor-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>
            `).join('')}
          </div>
          <form class="advisor-input-bar" id="tab-advisor-form">
            <input type="text" id="tab-advisor-input" class="input-control" placeholder="Đặt câu hỏi về điểm chuẩn 2026, dự báo 2027, Thông tư 06/2026..." autocomplete="off" />
            <button type="submit" class="btn btn-accent" ${state.loading.advisor ? 'disabled' : ''}>${state.loading.advisor ? 'Đang trả lời...' : 'Gửi câu hỏi'}</button>
          </form>
        </div>

        <div class="card">
          <h3 style="margin-bottom:10px;">Ngữ cảnh đang gửi tới AI</h3>
          <div class="formula-steps" style="margin-top:0;">
            <div class="formula-step"><span>Khối thi</span><strong>${escapeHtml(state.profile.exam_block)}</strong></div>
            <div class="formula-step"><span>Điểm xét tuyển</span><strong class="tabular">${fmtScore(state.profile.score)} đ</strong></div>
            <div class="formula-step"><span>Mã Holland</span><strong>${escapeHtml((state.careerResult?.top_codes || []).join(' - ') || 'Chưa làm')}</strong></div>
            <div class="formula-step"><span>Số nguyện vọng</span><strong class="tabular">${state.wishlistIds.length} NV</strong></div>
          </div>
          <p class="section-subtitle" style="margin-top:12px;">Mọi câu trả lời đều dựa trên hồ sơ điểm trên, dữ liệu điểm chuẩn 2022–2026 và Thông tư 06/2026/TT-BGDĐT.</p>
        </div>
      </div>
    `}
  `;
}

/* ============================================================================
   TAB 4: TỐI ƯU NGUYỆN VỌNG & SO SÁNH (wishlist)
   ============================================================================ */
export function renderWishlistTab(state) {
  const opt = state.wishlistData;
  const currentList = opt?.current_order || [];
  const metrics = opt?.portfolio_metrics;
  const warnings = opt?.warnings || [];
  const suggestions = opt?.suggested_safe_additions || [];
  const cmp = state.compareData;

  return `
    <div class="section-header">
      <div>
        <h1>Tối ưu Danh sách Nguyện vọng 2027 &amp; So sánh Ngành</h1>
        <p class="section-subtitle">Sắp xếp NV1..NV15 đúng thuật toán lọc ảo Bộ GD&amp;ĐT (Thông tư 06/2026) cho hồ sơ <strong>${escapeHtml(state.profile.exam_block)} · ${fmtScore(state.profile.score)} điểm</strong>.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-outline btn-sm" id="print-wishlist-btn">In / Xuất kế hoạch NV</button>
        ${state.wishlistIds.length ? `<button type="button" class="btn btn-ghost btn-sm" id="clear-wishlist-btn">Xóa danh sách</button>` : ''}
      </div>
    </div>

    <div class="info-banner">
      <div style="font-size:1.15rem;line-height:1;">💡</div>
      <div>
        <strong>Nguyên tắc Lọc ảo &amp; Thông tư 06/2026/TT-BGDĐT:</strong> Đăng ký <strong>tối đa 15 nguyện vọng</strong> (các ngành Sư phạm chỉ xét từ <strong>NV1 đến NV5</strong>). Hệ thống xét tuần tự từ <strong>NV1</strong> xuống — khi trúng tuyển 1 NV sẽ dừng ngay. Luôn xếp <strong>Thử thách (Mơ ước)</strong> ở NV1–NV2 → <strong>Vừa sức</strong> ở giữa → <strong>An toàn (&ge;70%)</strong> ở cuối!
      </div>
    </div>

    ${state.errors.wishlist ? `<div class="warning-banner">${escapeHtml(state.errors.wishlist)}</div>` : ''}

    ${!state.wishlistIds.length ? `
      <div class="empty-state" style="margin-bottom:24px;">
        <h3>Chưa có nguyện vọng nào trong danh sách</h3>
        <p>Hãy nhấn <strong>+ Thêm NV</strong> ở bất kỳ ngành nào hoặc tạo nhanh bộ 5 nguyện vọng mẫu cân bằng theo mức điểm ${fmtScore(state.profile.score)} của bạn.</p>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-action="seed-sample-wishlist">Tạo nhanh bộ 5 NV mẫu theo điểm của bạn</button>
          <button type="button" class="btn btn-outline" data-tab-jump="predict">Xem danh sách Dự đoán 2027</button>
        </div>
      </div>
    ` : `
      <div class="two-col-layout" style="margin-bottom:28px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
            <h3>Danh sách nguyện vọng hiện tại (${state.wishlistIds.length}/15)</h3>
            <button type="button" class="btn btn-primary btn-sm" id="optimize-wishlist-btn" ${opt?.is_already_optimal ? 'disabled' : ''}>
              ${opt?.is_already_optimal ? '✓ Thứ tự đã tối ưu' : '✨ Tối ưu thứ tự NV tự động'}
            </button>
          </div>

          ${state.loading.wishlist && !currentList.length ? '<div class="loading-box">Đang phân tích danh sách nguyện vọng...</div>' : ''}

          ${currentList.map((item, idx) => `
            <div class="nv-item">
              <div class="nv-rank-badge tabular">NV${idx + 1}</div>
              <div>
                <div class="pred-uni-line">${escapeHtml(item.university_code)} · ${escapeHtml(item.university_name)}</div>
                <div style="font-weight:700;color:var(--color-secondary);">${escapeHtml(item.major_name || item.name)}</div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;">
                  ${tierBadgeHtml(item)}
                  <span class="metric-sub tabular">Chuẩn 2026: <strong>${fmtScore(item.cutoff_2026)}</strong></span>
                  <span class="metric-sub tabular">Dự đoán 2027: <strong>${fmtScore(item.predicted_2027)}</strong></span>
                  <span class="metric-sub tabular">Xác suất: <strong>${fmtPct(item.probability_pct)}</strong></span>
                  <span class="metric-sub tabular">${fmtTuition(item.tuition_m)}</span>
                </div>
              </div>
              <div class="nv-controls">
                <button type="button" class="btn btn-outline btn-xs" data-nv-move="up" data-nv-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Đẩy lên">↑</button>
                <button type="button" class="btn btn-outline btn-xs" data-nv-move="down" data-nv-idx="${idx}" ${idx === currentList.length - 1 ? 'disabled' : ''} title="Đẩy xuống">↓</button>
                <button type="button" class="btn btn-ghost btn-xs" data-action="open-major" data-major-id="${escapeHtml(item.major_id)}">Chi tiết</button>
                <button type="button" class="btn btn-ghost btn-xs" data-action="toggle-wishlist" data-major-id="${escapeHtml(item.major_id)}" title="Xóa khỏi NV">&times;</button>
              </div>
            </div>
          `).join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          ${metrics ? `
            <div class="card">
              <h3 style="margin-bottom:10px;">Sức khỏe bộ Nguyện vọng</h3>
              ${renderProbabilityGauge({
                probability_pct: metrics.overall_admission_prob_pct,
                tier: metrics.risk_level || 'Xác suất đỗ ít nhất 1 NV',
                tier_code: metrics.overall_admission_prob_pct >= 75 ? 'HIGH' : metrics.overall_admission_prob_pct >= 45 ? 'MID' : 'LOW',
              })}
              <div style="text-align:center;font-size:0.82rem;color:var(--color-text-muted);margin-bottom:12px;">
                Xác suất trúng tuyển ít nhất 1 nguyện vọng · Mức rủi ro: <strong>${escapeHtml(metrics.risk_level)}</strong>
              </div>

              <div class="form-grid-3" style="margin-bottom:14px;">
                <div class="sub-well" style="text-align:center;">
                  <div class="metric-label">Thử thách</div>
                  <div class="metric-val tabular" style="color:var(--reach-text);">${metrics.reach_count}</div>
                </div>
                <div class="sub-well" style="text-align:center;">
                  <div class="metric-label">Vừa sức</div>
                  <div class="metric-val tabular" style="color:var(--match-text);">${metrics.match_count}</div>
                </div>
                <div class="sub-well" style="text-align:center;">
                  <div class="metric-label">An toàn</div>
                  <div class="metric-val tabular" style="color:var(--safe-text);">${metrics.safe_count}</div>
                </div>
              </div>

              ${warnings.map((w) => `<div class="warning-banner">⚠️ ${escapeHtml(w)}</div>`).join('')}
              ${!warnings.length && opt?.is_already_optimal ? `
                <div class="sub-well" style="background:var(--safe-surface);border-color:var(--safe-border);color:var(--safe-text);font-weight:600;font-size:0.86rem;">
                  ✓ Bộ nguyện vọng của bạn đang cân bằng tốt và đúng thứ tự lọc ảo Bộ GD&amp;ĐT!
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${suggestions.length ? `
            <div class="card">
              <h3 style="margin-bottom:6px;">Gợi ý ngành An toàn bổ sung</h3>
              <p class="section-subtitle" style="margin:0 0 10px;">Thêm ít nhất 1 ngành chốt chặn bên dưới để bảo vệ kết quả trúng tuyển:</p>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${suggestions.map((s) => `
                  <div class="sub-well" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                    <div>
                      <div style="font-size:0.78rem;font-weight:700;color:var(--color-primary);">${escapeHtml(s.university_code)} · ${escapeHtml(s.university_name)}</div>
                      <div style="font-weight:700;font-size:0.88rem;color:var(--color-secondary);">${escapeHtml(s.major_name || s.name)}</div>
                      <div class="metric-sub tabular">Dự đoán 2027: ${fmtScore(s.predicted_2027)} · Xác suất ${fmtPct(s.probability_pct)}</div>
                    </div>
                    <button type="button" class="btn btn-soft btn-xs" data-action="toggle-wishlist" data-major-id="${escapeHtml(s.major_id)}">+ Thêm nhanh</button>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `}

    <!-- Side-by-Side Comparison Section -->
    <div class="card" id="compare-section">
      <div class="section-header">
        <div>
          <h2>So sánh Ngành song song (2–3 ngành · 2022–2027)</h2>
          <p class="section-subtitle">Đối chiếu điểm chuẩn thực tế 2022–2026, dự đoán 2027, học phí, chỉ tiêu 2027, ngưỡng ĐGNL/ĐGTD và triển vọng nghề nghiệp.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${state.compareIds.length < 2 ? `<button type="button" class="btn btn-soft btn-sm" id="seed-compare-btn">Chọn nhanh 3 ngành tiêu biểu</button>` : ''}
          ${state.compareIds.length ? `<button type="button" class="btn btn-ghost btn-sm" id="clear-compare-btn">Xóa so sánh (${state.compareIds.length}/3)</button>` : ''}
        </div>
      </div>

      ${state.compareIds.length < 2 ? `
        <div class="sub-well" style="text-align:center;padding:24px;">
          Đang chọn <strong>${state.compareIds.length}/3</strong> ngành. Nhấn nút <strong>So sánh</strong> ở ít nhất 2 ngành trên Tab Dự đoán / UniMap hoặc nhấn <em>"Chọn nhanh 3 ngành tiêu biểu"</em> để xem bảng so sánh và biểu đồ 6 năm 2022–2027.
        </div>
      ` : cmp?.majors?.length ? `
        <div style="margin-bottom:20px;">
          <h3 style="margin-bottom:8px;">Biểu đồ so sánh điểm chuẩn 2022–2027</h3>
          ${renderMultiMajorTrendChart({
            years: cmp.years || [2022, 2023, 2024, 2025, 2026, 2027],
            majors: cmp.majors,
            student_score: state.profile.score,
          })}
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tiêu chí so sánh</th>
                ${cmp.majors.map((m) => `
                  <th>
                    <div style="font-size:0.75rem;color:var(--color-primary);">${escapeHtml(m.university_code)} · ${escapeHtml(m.university_short_name || '')}</div>
                    <div>${escapeHtml(m.major_name || m.name)}</div>
                    <button type="button" class="btn btn-ghost btn-xs" style="margin-top:4px;padding:2px 6px;" data-action="toggle-compare" data-major-id="${escapeHtml(m.major_id)}">Bỏ chọn</button>
                  </th>
                `).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Trường &amp; Khu vực</strong></td>
                ${cmp.majors.map((m) => `<td>${escapeHtml(m.university_name)}<div class="metric-sub">Miền ${escapeHtml(m.region)} · ${escapeHtml(m.city)} (${escapeHtml(m.university_tier || '')})</div></td>`).join('')}
              </tr>
              <tr>
                <td><strong>Điểm chuẩn 2026</strong></td>
                ${cmp.majors.map((m) => `<td class="tabular"><strong>${fmtScore(m.cutoff_2026)}</strong> <div style="margin-top:4px;">${provenanceBadgeHtml(m.cutoff_2026_provenance)}</div></td>`).join('')}
              </tr>
              <tr>
                <td><strong>Dự đoán 2027 &amp; Khoảng CI</strong></td>
                ${cmp.majors.map((m) => `<td class="tabular"><strong>${fmtScore(m.predicted_2027)}</strong> ${trendDeltaHtml(m.trend_delta)}<div class="metric-sub">[${fmtScore(m.ci_low)} – ${fmtScore(m.ci_high)}] · ${escapeHtml(m.confidence_level || '')}</div></td>`).join('')}
              </tr>
              <tr>
                <td><strong>Xác suất đỗ 2027 của bạn</strong></td>
                ${cmp.majors.map((m) => `<td>${tierBadgeHtml(m)} <strong class="tabular" style="margin-left:4px;">${fmtPct(m.probability_pct)}</strong></td>`).join('')}
              </tr>
              <tr>
                <td><strong>Học phí &amp; Chỉ tiêu 2027</strong></td>
                ${cmp.majors.map((m) => `<td class="tabular">${fmtTuition(m.tuition_m)}<div class="metric-sub">Chỉ tiêu 2027: ${escapeHtml(m.quota_2027)}</div></td>`).join('')}
              </tr>
              <tr>
                <td><strong>Tổ hợp xét tuyển</strong></td>
                ${cmp.majors.map((m) => `<td>${(m.exam_blocks || []).map((b) => `<span class="badge badge-neutral" style="margin:2px;">${escapeHtml(b)}</span>`).join('')}</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Ngưỡng HSA / V-ACT / TSA</strong></td>
                ${cmp.majors.map((m) => `<td class="tabular">HSA: ${m.dgnl_hsa_cutoff ?? '—'} · V-ACT: ${m.dgnl_vact_cutoff ?? '—'} · TSA: ${m.dgtd_tsa_cutoff ?? '—'}</td>`).join('')}
              </tr>
              <tr>
                <td><strong>Mã Holland &amp; Lương khởi điểm</strong></td>
                ${cmp.majors.map((m) => `<td><span class="badge badge-accent">${escapeHtml((m.holland_codes || []).join(', '))}</span><div class="metric-sub" style="margin-top:4px;">${escapeHtml(m.avg_starting_salary_m || '—')} · ${escapeHtml(m.demand_trend || '')}</div></td>`).join('')}
              </tr>
              <tr>
                <td><strong>Vị trí nghề nghiệp</strong></td>
                ${cmp.majors.map((m) => `<td>${escapeHtml((m.career_paths || []).join(', '))}</td>`).join('')}
              </tr>
            </tbody>
          </table>
        </div>
      ` : '<div class="loading-box">Đang tải bảng so sánh ngành...</div>'}
    </div>
  `;
}

/* ============================================================================
   TAB 5: TRA CỨU UNIMAP (explore)
   ============================================================================ */
export function renderExploreTab(state) {
  const f = state.exploreFilters;
  const data = state.exploreData;
  const universities = data?.universities || [];
  const majors = data?.majors || [];

  return `
    <div class="section-header">
      <div>
        <h1>Tra cứu Trường &amp; Ngành Toàn quốc (UniMap 2027)</h1>
        <p class="section-subtitle">Tìm kiếm không dấu nhanh chóng theo tên trường, mã trường, mã ngành hoặc tên ngành kèm nguồn công bố điểm chuẩn 2026.</p>
      </div>
      <div class="subtab-bar">
        <button type="button" class="subtab-btn ${f.viewMode === 'universities' ? 'active' : ''}" data-explore-mode="universities">Theo Trường (${universities.length})</button>
        <button type="button" class="subtab-btn ${f.viewMode === 'majors' ? 'active' : ''}" data-explore-mode="majors">Theo Ngành (${majors.length})</button>
      </div>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="unimap-filters">
        <label class="field-label">
          <span>Tìm kiếm (gõ không dấu, vd: bach khoa, cntt, BKA...)</span>
          <input type="search" id="explore-search-input" class="input-control" placeholder="Nhập tên trường, ngành, mã trường..." value="${escapeHtml(f.q)}" />
        </label>
        <label class="field-label">
          <span>Nhóm ngành</span>
          <select id="explore-category-select" class="input-control">
            <option value="">Tất cả nhóm ngành</option>
            ${STANDARD_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${f.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </label>
        <label class="field-label">
          <span>Khối thi</span>
          <select id="explore-block-select" class="input-control">
            <option value="">Tất cả khối thi</option>
            ${EXAM_BLOCKS.map((b) => `<option value="${b.code}" ${f.exam_block === b.code ? 'selected' : ''}>${b.code}</option>`).join('')}
          </select>
        </label>
        <label class="field-label">
          <span>Loại hình / Hạng</span>
          <select id="explore-type-select" class="input-control">
            <option value="">Tất cả loại hình</option>
            <option value="Công lập" ${f.type === 'Công lập' ? 'selected' : ''}>Công lập</option>
            <option value="Công lập tự chủ" ${f.type === 'Công lập tự chủ' ? 'selected' : ''}>Công lập tự chủ</option>
            <option value="Tư thục" ${f.type === 'Tư thục' ? 'selected' : ''}>Tư thục</option>
          </select>
        </label>
        <label class="field-label">
          <span>Sắp xếp ngành</span>
          <select id="explore-sort-select" class="input-control">
            <option value="predicted_desc" ${f.sort_by === 'predicted_desc' ? 'selected' : ''}>Dự đoán 2027 cao → thấp</option>
            <option value="predicted_asc" ${f.sort_by === 'predicted_asc' ? 'selected' : ''}>Dự đoán 2027 thấp → cao</option>
            <option value="cutoff_desc" ${f.sort_by === 'cutoff_desc' ? 'selected' : ''}>Chuẩn 2026 cao → thấp</option>
            <option value="probability_desc" ${f.sort_by === 'probability_desc' ? 'selected' : ''}>Xác suất đỗ cao nhất</option>
            <option value="tuition_asc" ${f.sort_by === 'tuition_asc' ? 'selected' : ''}>Học phí thấp → cao</option>
            <option value="quota_desc" ${f.sort_by === 'quota_desc' ? 'selected' : ''}>Chỉ tiêu 2027 nhiều nhất</option>
          </select>
        </label>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div class="filter-pills">
          ${REGIONS.map((r) => `
            <button type="button" class="filter-pill ${f.region === r.value ? 'active' : ''}" data-explore-region="${r.value}">${escapeHtml(r.label)}</button>
          `).join('')}
        </div>

        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <select id="explore-tier-select" class="input-control" style="width:auto;padding:6px 10px;font-size:0.82rem;">
            <option value="">Tất cả phân hạng</option>
            <option value="Top 1" ${f.tier === 'Top 1' ? 'selected' : ''}>Top 1</option>
            <option value="Top 2" ${f.tier === 'Top 2' ? 'selected' : ''}>Top 2</option>
            <option value="Top 3" ${f.tier === 'Top 3' ? 'selected' : ''}>Top 3</option>
          </select>
          <input type="number" id="explore-max-tuition" class="input-control tabular" style="width:145px;padding:6px 10px;font-size:0.82rem;" min="0" max="150" step="5" placeholder="Học phí tối đa (tr)" value="${escapeHtml(f.max_tuition)}" />
          <button type="button" class="btn btn-ghost btn-xs" id="explore-reset-btn">Đặt lại</button>
        </div>
      </div>
    </div>

    ${state.errors.explore ? `<div class="warning-banner">${escapeHtml(state.errors.explore)}</div>` : ''}
    ${state.loading.explore && !data ? '<div class="loading-box">Đang tải danh bạ trường đại học toàn quốc...</div>' : ''}

    ${f.viewMode === 'universities' ? `
      ${!universities.length && !state.loading.explore ? `
        <div class="empty-state">
          <h3>Không tìm thấy trường đại học phù hợp</h3>
          <p>Thử từ khóa khác (ví dụ: "bach khoa", "kinh te", "y duoc") hoặc bỏ bớt bộ lọc.</p>
        </div>
      ` : universities.map((u) => {
        const isOpen = state.expandedUnis.has(u.id);
        return `
          <article class="card uni-card">
            <div class="uni-card-summary">
              <div style="display:flex;gap:12px;align-items:flex-start;">
                <span class="uni-code-tag">${escapeHtml(u.code)}</span>
                <div>
                  <h3 style="font-size:1.05rem;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${hustBadgeHtml(u.code)}<span>${escapeHtml(u.name)}</span> <span style="color:var(--color-text-muted);font-weight:600;">(${escapeHtml(u.short_name)})</span></h3>
                  <div class="meta-tags" style="margin-top:6px;">
                    <span class="badge badge-neutral">Miền ${escapeHtml(u.region)} · ${escapeHtml(u.city)}</span>
                    <span class="badge badge-neutral">${escapeHtml(u.type)}</span>
                    <span class="badge badge-accent">${escapeHtml(u.tier)}</span>
                    <span class="badge badge-neutral tabular">Học phí: ${u.tuition_min_m}–${u.tuition_max_m} tr/năm</span>
                  </div>
                  <p style="margin:8px 0 0;font-size:0.86rem;color:var(--color-text-muted);">${escapeHtml(u.highlights)}</p>
                  ${u.data_source_2026 ? `<div class="source-citation"><strong>Nguồn 2026:</strong> <span>${escapeHtml(u.data_source_2026)}</span></div>` : ''}
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                <button type="button" class="btn btn-outline btn-sm" data-toggle-uni="${escapeHtml(u.id)}">
                  ${isOpen ? 'Thu gọn' : `Xem ${u.majors?.length || 0} ngành`}
                </button>
              </div>
            </div>

            ${isOpen ? `
              <div class="uni-majors-list">
                ${(u.majors || []).map((m) => `
                  <div class="uni-major-row">
                    <div>
                      <div style="font-weight:700;color:var(--color-secondary);font-size:0.9rem;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span>${escapeHtml(m.major_name || m.name)}</span>
                        ${provenanceBadgeHtml(m.cutoff_2026_provenance)}
                      </div>
                      <div class="metric-sub">${escapeHtml(m.major_code)} · ${escapeHtml(m.category)} · Khối: ${(m.exam_blocks || []).join(', ')}</div>
                    </div>
                    <div class="tabular" style="font-size:0.84rem;">
                      <span class="metric-sub">Chuẩn 2026:</span> <strong>${fmtScore(m.cutoff_2026)}</strong><br/>
                      <span class="metric-sub">Dự đoán 2027:</span> <strong style="color:var(--color-accent);">${fmtScore(m.predicted_2027)}</strong>
                    </div>
                    <div>
                      ${m.probability_pct !== undefined && m.probability_pct !== null ? `${tierBadgeHtml(m)} <span class="metric-sub tabular">${fmtPct(m.probability_pct)}</span>` : confidenceBadgeHtml(m.confidence_level)}
                    </div>
                    <div class="metric-sub tabular">${fmtTuition(m.tuition_m)}<br/>CT 2027: ${escapeHtml(m.quota_2027)}</div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      ${actionButtonsHtml(m.major_id, state, { compact: true })}
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </article>
        `;
      }).join('')}
    ` : `
      ${!majors.length && !state.loading.explore ? `
        <div class="empty-state">
          <h3>Không tìm thấy ngành đào tạo phù hợp</h3>
          <p>Hãy thử mở rộng bộ lọc khối thi, khu vực hoặc từ khóa tìm kiếm.</p>
        </div>
      ` : `
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Trường &amp; Ngành</th>
                <th>Tổ hợp</th>
                <th>Chuẩn 2026</th>
                <th>Dự đoán 2027</th>
                <th>Xác suất (${fmtScore(state.profile.score)})</th>
                <th>Học phí &amp; CT 2027</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${majors.map((m) => `
                <tr>
                  <td>
                    <div style="font-size:0.76rem;font-weight:700;color:var(--color-primary);display:flex;align-items:center;gap:5px;flex-wrap:wrap;">${hustBadgeHtml(m.university_code)}<span>${escapeHtml(m.university_code)} · ${escapeHtml(m.university_name)}</span></div>
                    <div style="font-weight:700;color:var(--color-secondary);">${escapeHtml(m.major_name || m.name)}</div>
                    <div class="metric-sub" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px;">
                      <span>${escapeHtml(m.category)} · Miền ${escapeHtml(m.region)}</span>
                      ${provenanceBadgeHtml(m.cutoff_2026_provenance)}
                    </div>
                  </td>
                  <td>${escapeHtml((m.exam_blocks || []).join(', '))}</td>
                  <td class="tabular"><strong>${fmtScore(m.cutoff_2026)}</strong></td>
                  <td class="tabular"><strong>${fmtScore(m.predicted_2027)}</strong> ${trendDeltaHtml(m.trend_delta)}<div class="metric-sub">[${fmtScore(m.ci_low)}–${fmtScore(m.ci_high)}]</div></td>
                  <td>${m.probability_pct !== undefined && m.probability_pct !== null ? `${tierBadgeHtml(m)} <div class="metric-sub tabular" style="margin-top:3px;">${fmtPct(m.probability_pct)}</div>` : '—'}</td>
                  <td class="tabular">${fmtTuition(m.tuition_m)}<div class="metric-sub">CT 2027: ${escapeHtml(m.quota_2027)}</div></td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      ${actionButtonsHtml(m.major_id, state, { compact: true })}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    `}
  `;
}

/* ============================================================================
   MAJOR DETAIL SLIDE-OVER DRAWER
   ============================================================================ */
export function renderMajorDrawerContent(detail, state) {
  if (!detail) return '<div class="loading-box">Đang tải dữ liệu chi tiết ngành học...</div>';
  const m = detail.major || detail;
  const u = detail.university || {};
  const sensitivity = detail.sensitivity || detail.score_sensitivity || [];
  const alternatives = detail.alternatives || [];
  const source2026 = m.data_source_2026 || u.data_source_2026 || '';

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        ${tierBadgeHtml(m)}
        ${confidenceBadgeHtml(m.confidence_level)}
        ${provenanceBadgeHtml(m.cutoff_2026_provenance)}
        <span class="badge badge-neutral">${escapeHtml(m.category)}</span>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" class="btn ${state.wishlistIds.includes(m.major_id) ? 'btn-in-list' : 'btn-primary'} btn-sm" data-action="toggle-wishlist" data-major-id="${escapeHtml(m.major_id)}">
          ${state.wishlistIds.includes(m.major_id) ? '✓ Đã trong NV' : '+ Thêm vào NV'}
        </button>
        <button type="button" class="btn ${state.compareIds.includes(m.major_id) ? 'btn-in-compare' : 'btn-outline'} btn-sm" data-action="toggle-compare" data-major-id="${escapeHtml(m.major_id)}">
          ${state.compareIds.includes(m.major_id) ? '✓ So sánh' : 'So sánh'}
        </button>
      </div>
    </div>

    <div class="card" style="padding:14px;">
      <div class="form-grid-3">
        <div class="metric-box">
          <span class="metric-label">Chuẩn 2026</span>
          <span class="metric-val tabular">${fmtScore(m.cutoff_2026)}</span>
        </div>
        <div class="metric-box">
          <span class="metric-label">Dự đoán 2027</span>
          <span class="metric-val tabular">${fmtScore(m.predicted_2027)} ${trendDeltaHtml(m.trend_delta)}</span>
          <span class="metric-sub tabular">[${fmtScore(m.ci_low)} – ${fmtScore(m.ci_high)}]</span>
        </div>
        <div class="metric-box">
          <span class="metric-label">Xác suất (${fmtScore(state.profile.score)} đ)</span>
          <span class="metric-val tabular">${fmtPct(m.probability_pct)}</span>
        </div>
      </div>
      ${m.rationale ? `<p style="margin:10px 0 0;font-size:0.84rem;color:var(--color-text-muted);">${escapeHtml(m.rationale)}</p>` : ''}
    </div>

    <div class="card" style="padding:14px;">
      <h3 style="margin-bottom:8px;">Biểu đồ Điểm chuẩn 2022–2026 &amp; Dự đoán 2027</h3>
      ${renderCutoffTrendChart({
        history: m.history || [],
        predicted_2027: m.predicted_2027,
        ci_low: m.ci_low,
        ci_high: m.ci_high,
        student_score: state.profile.score,
      })}
    </div>

    ${sensitivity.length ? `
      <div class="card" style="padding:14px;">
        <h3 style="margin-bottom:8px;">Độ nhạy xác suất 2027 theo mức điểm của bạn</h3>
        <div style="display:grid;grid-template-columns:repeat(${sensitivity.length}, 1fr);gap:6px;">
          ${sensitivity.map((s) => `
            <div class="sub-well" style="padding:8px 6px;text-align:center;">
              <div class="metric-sub tabular">${Number(s.delta) >= 0 ? `+${s.delta}` : s.delta}</div>
              <div style="font-weight:800;font-size:0.88rem;color:var(--color-secondary);" class="tabular">${fmtScore(s.score)}</div>
              <div class="metric-sub tabular" style="font-weight:700;">${fmtPct(s.probability_pct, 0)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div class="card" style="padding:14px;">
      <h3 style="margin-bottom:8px;">Thông tin tuyển sinh &amp; Nguồn dữ liệu 2026</h3>
      <div class="formula-steps" style="margin-top:0;">
        <div class="formula-step"><span>Mã ngành</span><strong class="tabular">${escapeHtml(m.major_code)}</strong></div>
        <div class="formula-step"><span>Tổ hợp xét tuyển</span><strong>${escapeHtml((m.exam_blocks || []).join(', '))}</strong></div>
        <div class="formula-step"><span>Chỉ tiêu 2027 / Học phí</span><strong class="tabular">${escapeHtml(m.quota_2027)} SV · ${fmtTuition(m.tuition_m)}</strong></div>
        <div class="formula-step"><span>Ngưỡng tham chiếu ĐGNL / ĐGTD</span><strong class="tabular">HSA ${m.dgnl_hsa_cutoff ?? '—'} · V-ACT ${m.dgnl_vact_cutoff ?? '—'} · TSA ${m.dgtd_tsa_cutoff ?? '—'}</strong></div>
        <div class="formula-step"><span>Thu nhập khởi điểm &amp; Nhu cầu</span><strong>${escapeHtml(m.avg_starting_salary_m || '—')} (${escapeHtml(m.demand_trend || '')})</strong></div>
        <div class="formula-step"><span>Mã Holland phù hợp</span><strong>${escapeHtml((m.holland_codes || []).join(' - '))}</strong></div>
      </div>
      ${source2026 ? `
        <div class="sub-well" style="margin-top:10px;font-size:0.8rem;">
          <strong style="color:var(--color-secondary);">Nguồn công bố điểm chuẩn 2026:</strong> ${escapeHtml(source2026)}
        </div>
      ` : ''}
      ${(m.career_paths || []).length ? `
        <div style="margin-top:10px;">
          <div class="metric-label" style="margin-bottom:5px;">Cơ hội nghề nghiệp:</div>
          <div class="meta-tags">${m.career_paths.map((cp) => `<span class="badge badge-neutral">${escapeHtml(cp)}</span>`).join('')}</div>
        </div>
      ` : ''}
      ${u.website ? `<div style="margin-top:10px;font-size:0.84rem;">Website trường: <a href="${escapeHtml(u.website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(u.website)} ↗</a></div>` : ''}
    </div>

    ${alternatives.length ? `
      <div class="card" style="padding:14px;">
        <h3 style="margin-bottom:8px;">Ngành tương tự / phương án dự phòng</h3>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${alternatives.map((a) => `
            <div class="sub-well" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div style="font-size:0.75rem;font-weight:700;color:var(--color-primary);">${escapeHtml(a.university_code)} · ${escapeHtml(a.university_name)}</div>
                <div style="font-weight:700;font-size:0.86rem;color:var(--color-secondary);">${escapeHtml(a.major_name || a.name)}</div>
                <div class="metric-sub tabular">Dự đoán 2027: ${fmtScore(a.predicted_2027)} · ${fmtPct(a.probability_pct)}</div>
              </div>
              <button type="button" class="btn btn-outline btn-xs" data-action="open-major" data-major-id="${escapeHtml(a.major_id)}">Xem</button>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

export { renderAdvisorChatMessages };
