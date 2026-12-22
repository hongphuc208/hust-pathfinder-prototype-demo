/**
 * HUST Pathfinder — Prototype v1 View Renderers
 * Tabs: #predict | #converter | #roadmap | #compare | #career | #admin
 * Plus: MajorDetailDrawer, CourseDetailModal (C52), AdminImportModal (C71)
 */

import { APP_CONFIG, computeMatchDelta, getMatchTier } from './config.js';
import {
  ADMIN_MOCK_DATA,
  HUST_MENTORS,
  ROADMAP_DATA,
  extractShortCode,
  getCompareMeta,
} from './hust_proto_data.js';
import {
  renderAdminBarChart,
  renderAdminTopicsChart,
  renderCutoffTrendChart,
  renderMultiMajorTrendChart,
  renderRiasecRadarChart,
} from './charts.js';
import {
  HUST_EXAM_BLOCKS,
  IELTS_OPTIONS_HUST,
  STARTER_PROMPTS,
  deltaBarHtml,
  escapeHtml,
  fmtInt,
  fmtScore,
  fmtTuition,
  matchTierBadgeHtml,
  provenanceBadgeHtml,
  renderSafeMarkdown,
  renderStars,
} from './utils.js';

const HUST_MAJOR_CODES_FOR_LEAD = ['IT1', 'IT2', 'IT-E10', 'ET1', 'EE1', 'EE2', 'Khác'];

function renderDisclaimerBanner() {
  return `
    <div class="disclaimer-c12" role="note">
      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="var(--color-primary)" stroke-width="1.9" style="flex-shrink:0;"><circle cx="10" cy="10" r="8"/><path d="M10 9v5M10 6.5h.01"/></svg>
      <span><strong>${escapeHtml(APP_CONFIG.DISCLAIMER_C12_2)}</strong> · So sánh trực tiếp với điểm chuẩn thực tế 2022–2026 (BKA / HUST).</span>
    </div>
  `;
}

function renderCardActions(item, state, compact = false) {
  const shortCode = item.short_code || extractShortCode(item);
  const inCompare = state.compareIds.includes(shortCode) || state.compareIds.includes(item.major_id);
  const sizeCls = compact ? 'btn-xs' : 'btn-sm';
  return `
    <button type="button" class="btn btn-outline ${sizeCls}" data-action="open-major" data-major-id="${escapeHtml(item.major_id)}">Chi tiết &amp; Biểu đồ</button>
    <button type="button" class="btn ${inCompare ? 'btn-in-compare' : 'btn-soft'} ${sizeCls}" data-action="toggle-compare" data-major-id="${escapeHtml(shortCode)}">${inCompare ? '✓ Đã chọn' : '+ So sánh'}</button>
  `;
}

/* ============================================================================
   TAB 1: TRA CỨU & GỢI Ý (#predict)
   ============================================================================ */
export function renderPredictTab(state) {
  const data = state.predictData;
  const f = state.predictFilters;
  const allPreds = data?.predictions || [];
  const filteredPreds = f.tier === 'ALL'
    ? allPreds
    : allPreds.filter((p) => p.match_tier?.key === f.tier);

  const aboveCount = allPreds.filter((p) => p.match_tier?.key === 'above').length;
  const nearCount = allPreds.filter((p) => p.match_tier?.key === 'near').length;
  const belowCount = allPreds.filter((p) => p.match_tier?.key === 'below').length;
  const totalHust = data?.total_hust_majors ?? allPreds.length;
  const categories = data?.categories || [];

  return `
    <div class="hero-banner">
      <div class="hero-top">
        <div>
          <span class="hero-eyebrow">Đại học Bách khoa Hà Nội (BKA / HUST) · Prototype v1</span>
          <h1>Tra cứu &amp; Gợi ý Ngành HUST theo Điểm chuẩn 2026</h1>
          <p class="hero-desc">Đối chiếu minh bạch điểm xét tuyển của bạn với <strong>điểm chuẩn thực tế 2022–2026</strong>, lọc nhanh theo tên ngành, mã ngành, nhóm ngành và học phí.</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-tab-jump="converter">Quy đổi TSA / Ưu tiên →</button>
      </div>

      <form class="quick-input-card" id="predict-form" novalidate>
        <div class="predict-search-grid">
          <label class="field-label">
            <span>Tìm nhanh ngành / mã ngành</span>
            <input type="search" id="pred-search-input" class="input-control" placeholder="VD: khoa hoc may tinh, IT1, ET1..." value="${escapeHtml(f.q || '')}" />
          </label>
          <label class="field-label">
            <span>Khối xét tuyển</span>
            <select id="pred-block-select" class="input-control">
              ${HUST_EXAM_BLOCKS.map((b) => `<option value="${b.code}" ${state.profile.exam_block === b.code ? 'selected' : ''}>${b.code}</option>`).join('')}
            </select>
          </label>
          <label class="field-label">
            <span>Điểm xét tuyển (/30)</span>
            <input type="number" id="pred-score-input" class="input-control tabular" min="10" max="30" step="0.01" value="${escapeHtml(fmtScore(state.profile.score))}" />
          </label>
          <label class="field-label">
            <span>Nhóm ngành HUST</span>
            <select id="pred-category-select" class="input-control">
              <option value="">Tất cả nhóm ngành</option>
              ${categories.map((c) => `<option value="${escapeHtml(c)}" ${f.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </label>
          <label class="field-label">
            <span>Học phí tối đa: <strong class="tabular" id="pred-tuition-label">${f.max_tuition > 0 ? `${f.max_tuition} tr/năm` : 'Không giới hạn'}</strong></span>
            <input type="range" id="pred-tuition-range" class="range-control" min="0" max="120" step="5" value="${f.max_tuition || 0}" />
          </label>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="submit" class="btn btn-primary btn-sm" style="white-space:nowrap;">Áp dụng</button>
            <button type="button" class="btn btn-ghost btn-sm" id="pred-reset-btn" style="white-space:nowrap;">Đặt lại bộ lọc</button>
          </div>
        </div>
        <!-- Preserved hidden select to avoid null-pointer issues in legacy hooks -->
        <select id="pred-region-select" hidden aria-hidden="true"><option value=""></option></select>
        <div class="field-error-msg" id="pred-score-error" ${state.errors.predict ? '' : 'hidden'}>${escapeHtml(state.errors.predict || '')}</div>
      </form>
    </div>

    ${renderDisclaimerBanner()}

    <div class="kpi-strip">
      <div class="kpi-card kpi-safe">
        <span class="kpi-label">Cao hơn chuẩn (&Delta; &ge; +1.0 đ)</span>
        <span class="kpi-value tabular">${aboveCount}</span>
        <span class="kpi-hint">Vượt điểm chuẩn 2026 từ 1 điểm</span>
      </div>
      <div class="kpi-card kpi-match">
        <span class="kpi-label">Xấp xỉ chuẩn (-0.5 &le; &Delta; &lt; +1.0)</span>
        <span class="kpi-value tabular">${nearCount}</span>
        <span class="kpi-hint">Sát ngưỡng điểm chuẩn 2026</span>
      </div>
      <div class="kpi-card kpi-reach">
        <span class="kpi-label">Dưới chuẩn (&Delta; &lt; -0.5 đ)</span>
        <span class="kpi-value tabular">${belowCount}</span>
        <span class="kpi-hint">Thấp hơn chuẩn 2026 trên 0.5 điểm</span>
      </div>
      <div class="kpi-card kpi-info">
        <span class="kpi-label">Tổng ngành HUST đang lọc</span>
        <span class="kpi-value tabular">${allPreds.length} / ${totalHust}</span>
        <span class="kpi-hint">ĐH Bách khoa Hà Nội (BKA)</span>
      </div>
    </div>

    <div class="results-toolbar">
      <div class="filter-pills" role="group" aria-label="Lọc theo mức chênh lệch">
        <button type="button" class="pill-btn ${f.tier === 'ALL' ? 'active' : ''}" data-tier-filter="ALL">Tất cả (${allPreds.length})</button>
        <button type="button" class="pill-btn ${f.tier === 'above' ? 'active' : ''}" data-tier-filter="above">Cao hơn chuẩn (${aboveCount})</button>
        <button type="button" class="pill-btn ${f.tier === 'near' ? 'active' : ''}" data-tier-filter="near">Xấp xỉ chuẩn (${nearCount})</button>
        <button type="button" class="pill-btn ${f.tier === 'below' ? 'active' : ''}" data-tier-filter="below">Dưới chuẩn (${belowCount})</button>
      </div>
      <div class="metric-sub">Hiển thị <strong>${filteredPreds.length}</strong> ngành HUST · Khối <strong>${escapeHtml(state.profile.exam_block)}</strong> · Điểm <strong>${fmtScore(state.profile.score)} đ</strong></div>
    </div>

    ${filteredPreds.length === 0 ? `
      <div class="empty-state">
        <h3>Không tìm thấy ngành HUST phù hợp bộ lọc</h3>
        <p class="metric-sub">Thử xóa từ khóa tìm kiếm, chọn "Tất cả nhóm ngành" hoặc tăng mức học phí tối đa.</p>
        <button type="button" class="btn btn-primary btn-sm" id="pred-empty-reset-btn">Đặt lại bộ lọc</button>
      </div>
    ` : `
      <div class="prediction-grid">
        ${filteredPreds.map((item) => {
          const shortCode = item.short_code || extractShortCode(item);
          const tier = getMatchTier(item.delta_2026);
          return `
            <article class="card major-card prediction-card">
              <div class="card-head">
                <div class="card-head-left">
                  <div class="uni-row">
                    <span class="badge-hust">BKA · HUST</span>
                    <span class="major-short-pill">${escapeHtml(shortCode)}</span>
                    ${provenanceBadgeHtml(item.cutoff_2026_provenance)}
                  </div>
                  <h3 class="major-title">${escapeHtml(item.major_name)}</h3>
                </div>
                ${matchTierBadgeHtml(item.delta_2026)}
              </div>

              <div class="metric-strip">
                <div class="metric-cell">
                  <span class="metric-label">Chuẩn 2026</span>
                  <span class="metric-val tabular">${fmtScore(item.cutoff_2026)} đ</span>
                </div>
                <div class="metric-cell">
                  <span class="metric-label">Chênh lệch</span>
                  <span class="metric-val tabular ${tier.badgeClass}-text">${escapeHtml(item.delta_label)}</span>
                </div>
                <div class="metric-cell">
                  <span class="metric-label">Chỉ tiêu</span>
                  <span class="metric-val tabular">${escapeHtml(item.quota_2026)} SV</span>
                </div>
              </div>

              ${deltaBarHtml(state.profile.score, item.cutoff_2026)}

              <div class="tag-row">
                <span class="meta-tag">${escapeHtml(item.category)}</span>
                <span class="meta-tag tabular">Học phí: ${fmtTuition(item.tuition_m)}</span>
                <span class="meta-tag">Tổ hợp: ${(item.exam_blocks || []).join(', ')}</span>
              </div>

              <div class="card-actions">
                ${renderCardActions(item, state, true)}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;
}

/* ============================================================================
   MAJOR DETAIL SLIDE-OVER DRAWER (2022–2026 Only + "Xem lộ trình 4 năm ->")
   ============================================================================ */
export function renderMajorDrawerContent(detail, state) {
  if (!detail) return '<div class="sub-well">Đang tải chi tiết ngành HUST...</div>';
  const shortCode = detail.short_code || extractShortCode(detail);
  const { deltaNum, deltaLabel } = computeMatchDelta(state.profile.score, detail.cutoff_2026);
  const tier = getMatchTier(deltaNum);
  const meta = getCompareMeta(detail);
  const hasRoadmap = APP_CONFIG.ROADMAP_SUPPORTED_CODES.includes(shortCode);

  return `
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
      <span class="badge-hust">BKA · HUST</span>
      <span class="major-short-pill">${escapeHtml(shortCode)}</span>
      <span class="badge ${tier.badgeClass}">${escapeHtml(tier.label)}</span>
      ${provenanceBadgeHtml(detail.cutoff_2026_provenance)}
    </div>

    <div class="metric-strip" style="margin-top:12px;">
      <div class="metric-cell">
        <span class="metric-label">Chuẩn 2026</span>
        <span class="metric-val tabular">${fmtScore(detail.cutoff_2026)} đ</span>
      </div>
      <div class="metric-cell">
        <span class="metric-label">Điểm của bạn</span>
        <span class="metric-val tabular">${fmtScore(state.profile.score)} đ</span>
      </div>
      <div class="metric-cell">
        <span class="metric-label">Chênh lệch &Delta;</span>
        <span class="metric-val tabular ${tier.badgeClass}-text">${escapeHtml(deltaLabel)}</span>
      </div>
    </div>

    <div class="card-actions" style="margin-top:10px;padding-top:0;flex-wrap:wrap;">
      <button type="button" class="btn btn-primary btn-sm" data-drawer-roadmap="${escapeHtml(shortCode)}">
        ${hasRoadmap ? `Xem lộ trình 4 năm (${escapeHtml(shortCode)}) →` : 'Xem lộ trình mẫu (IT1/IT2/ET1) →'}
      </button>
      <button type="button" class="btn ${state.compareIds.includes(shortCode) ? 'btn-in-compare' : 'btn-outline'} btn-sm" data-action="toggle-compare" data-major-id="${escapeHtml(shortCode)}">
        ${state.compareIds.includes(shortCode) ? '✓ Đã chọn so sánh' : '+ So sánh'}
      </button>
    </div>

    <div class="drawer-section">
      <h3>Biểu đồ điểm chuẩn thực tế 2022–2026</h3>
      ${renderCutoffTrendChart({
        history: detail.history,
        student_score: state.profile.score,
      })}
    </div>

    <div class="drawer-section">
      <h3>Thông tin tuyển sinh HUST</h3>
      <div class="formula-steps">
        <div class="formula-step"><span>Mã ngành tuyển sinh</span><strong class="tabular">${escapeHtml(detail.major_code)} (${escapeHtml(shortCode)})</strong></div>
        <div class="formula-step"><span>Tổ hợp xét tuyển</span><strong>${escapeHtml((detail.exam_blocks || []).join(', '))}</strong></div>
        <div class="formula-step"><span>Chỉ tiêu tham khảo</span><strong class="tabular">${escapeHtml(detail.quota_2026)} SV</strong></div>
        <div class="formula-step"><span>Học phí dự kiến / năm</span><strong class="tabular">${fmtTuition(detail.tuition_m)}</strong></div>
        ${detail.dgtd_tsa_cutoff ? `<div class="formula-step"><span>Ngưỡng ĐGTD TSA tham khảo</span><strong class="tabular">${escapeHtml(detail.dgtd_tsa_cutoff)} / 100</strong></div>` : ''}
        <div class="formula-step"><span>Lương khởi điểm tham khảo</span><strong>${escapeHtml(meta.salary)}</strong></div>
        <div class="formula-step"><span>Mã Holland phù hợp</span><strong>${escapeHtml((detail.holland_codes || []).join(' · '))}</strong></div>
        <div class="formula-step"><span>Nguồn số liệu</span><span style="text-align:right;font-size:0.82rem;">${escapeHtml(detail.data_source_2026)}</span></div>
      </div>
      <div style="margin-top:10px;font-size:0.86rem;">
        <strong>Cơ hội nghề nghiệp:</strong> ${escapeHtml((detail.career_paths || []).join(' · '))}
      </div>
      <div style="margin-top:8px;">
        <a href="https://hust.edu.vn" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-xs">Cổng thông tin tuyển sinh HUST ↗</a>
      </div>
    </div>

    ${Array.isArray(detail.alternatives) && detail.alternatives.length ? `
      <div class="drawer-section">
        <h3>Ngành HUST tương tự</h3>
        <div class="alt-list">
          ${detail.alternatives.map((a) => `
            <button type="button" class="alt-item-btn" data-action="open-major" data-major-id="${escapeHtml(a.major_id)}">
              <div>
                <strong>${escapeHtml(a.short_code)} · ${escapeHtml(a.major_name)}</strong>
                <div class="metric-sub">${escapeHtml(a.category)} · ${fmtTuition(a.tuition_m)}</div>
              </div>
              <div style="text-align:right;">
                <div class="tabular"><strong>${fmtScore(a.cutoff_2026)} đ</strong></div>
                <div class="metric-sub">${escapeHtml(a.delta_label || '')}</div>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

/* ============================================================================
   TAB 2: QUY ĐỔI ĐIỂM (#converter — HUST ONLY: THPT, TSA, IELTS 5.5–8.0+, Taper)
   ============================================================================ */
export function renderConverterTab(state) {
  const c = state.converter;
  const res = state.converterResult;
  const blockObj = HUST_EXAM_BLOCKS.find((b) => b.code === c.exam_block) || HUST_EXAM_BLOCKS[1];
  const activeMethod = c.method === 'TSA' ? 'TSA' : 'THPT';
  const taperPct = res ? Math.round((res.taper_ratio || 0) * 100) : 100;

  return `
    <div class="page-head">
      <h1>Quy đổi điểm &amp; Tính điểm ưu tiên HUST</h1>
      <p class="metric-sub">Quy tắc quy đổi tham khảo — Đề án tuyển sinh HUST (Prototype v1): Hỗ trợ THPT thang 30, ĐGTD TSA (/100), IELTS 5.5–8.0+ và ưu tiên giảm dần từ mốc 22.50.</p>
    </div>

    <div class="disclaimer-c12">
      <div>
        <strong>Quy tắc quy đổi tham khảo — Đề án tuyển sinh HUST (Prototype v1):</strong>
        Chỉ quy đổi điểm môn Tiếng Anh từ <strong>IELTS (5.5–8.0+)</strong> <em>HOẶC</em> cộng điểm khuyến khích — <strong>không cộng lặp</strong>; tổng điểm cộng không vượt quá <strong>3.0/30</strong>. Điểm ưu tiên khu vực/đối tượng giảm tuyến tính từ ngưỡng <strong>22.50 điểm</strong>.
      </div>
    </div>

    <div class="two-col-layout">
      <div class="card">
        <h3 style="margin-bottom:12px;">Chọn phương thức xét tuyển HUST</h3>
        <div class="method-tabs" style="grid-template-columns:repeat(2,1fr);margin-bottom:14px;">
          <button type="button" class="method-tab ${activeMethod === 'THPT' ? 'active' : ''}" data-conv-method="THPT">
            <strong>THPT Thang 30</strong>
            <span class="metric-sub">Tổng 3 môn hoặc nhập lẻ</span>
          </button>
          <button type="button" class="method-tab ${activeMethod === 'TSA' ? 'active' : ''}" data-conv-method="TSA">
            <strong>ĐGTD TSA Bách khoa</strong>
            <span class="metric-sub">Thang điểm /100</span>
          </button>
        </div>

        <form id="converter-form" class="stack-md" novalidate>
          <div class="form-grid-2">
            <label class="field-label">
              <span>Khối tổ hợp tham chiếu</span>
              <select id="conv-block-select" class="input-control">
                ${HUST_EXAM_BLOCKS.map((b) => `<option value="${b.code}" ${c.exam_block === b.code ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
              </select>
            </label>
            <label class="field-label">
              <span>Chứng chỉ IELTS Academic (5.5–8.0+)</span>
              <select id="conv-ielts-select" class="input-control">
                ${IELTS_OPTIONS_HUST.map((o) => `<option value="${o.value}" ${String(c.ielts_band || '') === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
              </select>
            </label>
          </div>

          ${activeMethod === 'THPT' ? `
            <label class="lead-consent-row">
              <input type="checkbox" id="conv-use-subjects" ${c.use_subjects ? 'checked' : ''} />
              <span>Dùng điểm 3 môn riêng lẻ (tự động quy đổi điểm Tiếng Anh bằng IELTS nếu cao hơn)</span>
            </label>
            ${c.use_subjects ? `
              <div class="form-grid-3">
                ${blockObj.subjects.map((sub, i) => `
                  <label class="field-label">
                    <span>${escapeHtml(sub)} (/10)</span>
                    <input type="number" class="input-control tabular" data-subject-idx="${i}" min="0" max="10" step="0.25" value="${escapeHtml(c.subject_scores[i] ?? 8.0)}" />
                  </label>
                `).join('')}
              </div>
            ` : `
              <label class="field-label">
                <span>Tổng điểm 3 môn gốc (${escapeHtml(blockObj.code)}, thang 30)</span>
                <input type="number" id="conv-raw-score" class="input-control tabular" min="0" max="30" step="0.01" value="${escapeHtml(c.raw_score)}" />
              </label>
            `}
          ` : `
            <label class="field-label">
              <span>Điểm Đánh giá tư duy TSA (thang 100)</span>
              <input type="number" id="conv-raw-score" class="input-control tabular" min="0" max="100" step="0.1" value="${escapeHtml(c.raw_score)}" />
            </label>
          `}

          <div class="form-grid-2">
            <label class="field-label">
              <span>Khu vực ưu tiên</span>
              <select id="conv-region-select" class="input-control">
                <option value="KV1" ${c.region_code === 'KV1' ? 'selected' : ''}>KV1 (+0.75 đ)</option>
                <option value="KV2-NT" ${c.region_code === 'KV2-NT' ? 'selected' : ''}>KV2-NT (+0.50 đ)</option>
                <option value="KV2" ${c.region_code === 'KV2' ? 'selected' : ''}>KV2 (+0.25 đ)</option>
                <option value="KV3" ${c.region_code === 'KV3' ? 'selected' : ''}>KV3 (+0.00 đ)</option>
              </select>
            </label>
            <label class="field-label">
              <span>Đối tượng ưu tiên</span>
              <select id="conv-policy-select" class="input-control">
                <option value="NONE" ${c.policy_code === 'NONE' ? 'selected' : ''}>Không (0.00 đ)</option>
                <option value="UT2" ${c.policy_code === 'UT2' ? 'selected' : ''}>UT2 — ĐT 05–07 (+1.00 đ)</option>
                <option value="UT1" ${c.policy_code === 'UT1' ? 'selected' : ''}>UT1 — ĐT 01–04 (+2.00 đ)</option>
              </select>
            </label>
          </div>

          <button type="submit" class="btn btn-primary">Tính điểm &amp; Quy đổi</button>
        </form>
      </div>

      <div class="card">
        <h3 style="margin-bottom:12px;">Kết quả quy đổi tham khảo</h3>
        ${res ? `
          <div class="result-highlight">
            <span class="metric-label">Điểm xét tuyển tham khảo cuối cùng</span>
            <div class="result-big-score tabular">${fmtScore(res.final_score)} <span>/ 30</span></div>
            <div class="metric-sub">Quy đổi từ ${activeMethod === 'TSA' ? `TSA ${fmtScore(res.raw_score, 1)}/100` : `THPT ${fmtScore(res.converted_base_30)}/30`}</div>
          </div>

          <div class="formula-steps" style="margin-top:14px;">
            <div class="formula-step"><span>1. Điểm gốc quy về thang 30</span><strong class="tabular">${fmtScore(res.converted_base_30)} đ</strong></div>
            <div class="formula-step"><span>2. Tổng ưu tiên gốc (${escapeHtml(res.region_code)} / ${escapeHtml(res.policy_code)})</span><strong class="tabular">+${fmtScore(res.raw_bonus)} đ</strong></div>
            <div class="formula-step"><span>3. Công thức giảm tuyến tính từ 22.50</span><strong class="tabular">${res.converted_base_30 >= 22.5 ? `((30 - ${fmtScore(res.converted_base_30)}) / 7.5) × ${fmtScore(res.raw_bonus)}` : 'Giữ nguyên 100%'}</strong></div>
            <div class="formula-step"><span>4. Ưu tiên thực nhận (hệ số ${taperPct}%)</span><strong class="tabular" style="color:var(--color-primary);">+${fmtScore(res.effective_bonus)} đ</strong></div>
          </div>

          <h4 style="margin:16px 0 8px;">Bảng quy đổi tương đương (THPT &harr; TSA)</h4>
          <div class="equiv-grid" style="grid-template-columns:repeat(2,1fr);">
            <div class="equiv-card">
              <span class="metric-label">THPT Thang 30</span>
              <strong class="tabular">${fmtScore(res.equivalents.thpt)} / 30</strong>
            </div>
            <div class="equiv-card">
              <span class="metric-label">ĐGTD TSA Bách khoa</span>
              <strong class="tabular">${fmtScore(res.equivalents.tsa, 2)} / 100</strong>
            </div>
          </div>

          <div class="sub-well" style="margin-top:12px;font-size:0.84rem;">${escapeHtml(res.explanation_vi)}</div>

          <button type="button" class="btn btn-primary" style="width:100%;margin-top:14px;" id="conv-apply-predict-btn">
            Dùng điểm này để Gợi ý ngành HUST →
          </button>
        ` : '<div class="sub-well">Nhấn "Tính điểm &amp; Quy đổi" để xem kết quả chi tiết.</div>'}
      </div>
    </div>
  `;
}

/* ============================================================================
   TAB 3: LỘ TRÌNH 4 NĂM (#roadmap — IT1, IT2, ET1 × 8 HK, C51–C52)
   ============================================================================ */
export function renderRoadmapTab(state) {
  const selectedCode = ROADMAP_DATA.majors[state.roadmapMajor] ? state.roadmapMajor : 'IT1';
  const major = ROADMAP_DATA.majors[selectedCode];
  const categories = ROADMAP_DATA.meta.categories;
  const activeCatFilter = state.roadmapCatFilter || 'ALL';

  const byYear = [1, 2, 3, 4].map((yr) => ({
    year: yr,
    semesters: major.semesters.filter((s) => s.year === yr),
  }));

  const majorLookup = (state.allHustMajors || []).find((m) => m.short_code === selectedCode);

  return `
    <div class="page-head">
      <h1>Mô phỏng Lộ trình học tập 4 năm (HUST)</h1>
      <p class="metric-sub">${escapeHtml(ROADMAP_DATA.meta.sourceNote)}</p>
    </div>

    <div class="roadmap-selector" role="tablist" aria-label="Chọn ngành mô phỏng lộ trình">
      ${['IT1', 'IT2', 'ET1'].map((code) => {
        const m = ROADMAP_DATA.majors[code];
        const info = (state.allHustMajors || []).find((x) => x.short_code === code);
        return `
          <button type="button" class="roadmap-major-btn ${selectedCode === code ? 'active' : ''}" data-roadmap-major="${code}">
            <span class="roadmap-major-code">${code} · ${escapeHtml(m.holland)}</span>
            <span class="roadmap-major-name">${escapeHtml(m.name)}</span>
            <span class="roadmap-major-meta">${escapeHtml(m.totalCredits)} TC · ${escapeHtml(m.duration)}${info ? ` · Chuẩn 2026: ${fmtScore(info.cutoff_2026)} đ` : ''}</span>
          </button>
        `;
      }).join('')}
    </div>

    <div class="roadmap-legend" role="group" aria-label="Lọc theo khối kiến thức">
      <button type="button" class="legend-pill-btn ${activeCatFilter === 'ALL' ? 'active' : ''}" data-roadmap-cat="ALL">Tất cả khối kiến thức</button>
      ${Object.entries(categories).map(([key, cat]) => `
        <button type="button" class="legend-pill-btn ${activeCatFilter === key ? 'active' : ''}" data-roadmap-cat="${key}">
          <span class="legend-dot" style="background:${cat.color};"></span>
          <span>${escapeHtml(cat.label)}</span>
        </button>
      `).join('')}
    </div>

    <div class="senior-callout">
      <div class="senior-callout-title">Góc nhìn thực tế từ sinh viên khóa trước — ${escapeHtml(major.code)} (${escapeHtml(major.name)})</div>
      <p>${escapeHtml(major.seniorOverview)}</p>
      <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:12px;font-size:0.8rem;color:var(--color-text-muted);">
        <span>Đơn vị: <strong>${escapeHtml(major.school)}</strong></span>
        <span>Tổng tín chỉ: <strong>${escapeHtml(major.totalCredits)} TC</strong></span>
        ${majorLookup ? `<span>Điểm chuẩn 2026: <strong class="tabular">${fmtScore(majorLookup.cutoff_2026)} đ</strong></span>` : ''}
        <span>Bấm vào từng môn học để xem đủ <strong>3 giải đáp C52</strong></span>
      </div>
    </div>

    <div class="roadmap-grid">
      ${byYear.map((yrObj) => `
        <div class="roadmap-year-col">
          <div class="roadmap-year-header">
            <span>Năm ${yrObj.year}</span>
            <span>HK${yrObj.semesters[0]?.semester}–HK${yrObj.semesters[1]?.semester}</span>
          </div>
          ${yrObj.semesters.map((sem) => `
            <div class="semester-box">
              <div class="semester-title">
                <span>${escapeHtml(sem.title)}</span>
                <span class="tabular">${sem.courses.reduce((sum, c) => sum + c.credits, 0)} TC</span>
              </div>
              ${sem.courses.map((course) => {
                const cat = categories[course.category] || { color: '#64748b', label: course.category };
                const dimmed = activeCatFilter !== 'ALL' && activeCatFilter !== course.category;
                return `
                  <button type="button" class="course-chip ${dimmed ? 'dimmed' : ''}" style="--course-cat-color:${cat.color};" data-course-code="${escapeHtml(course.code)}" data-course-major="${selectedCode}" data-course-sem="${sem.semester}">
                    <span class="course-chip-top">
                      <span class="course-code">${escapeHtml(course.code)}</span>
                      <span class="course-tc tabular">${course.credits} TC · ${renderStars(course.difficulty)}</span>
                    </span>
                    <span class="course-name">${escapeHtml(course.name)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          `).join('')}
        </div>
      `).join('')}
    </div>
  `;
}

export function renderCourseModalContent(course, major, semesterTitle) {
  const cat = ROADMAP_DATA.meta.categories[course.category] || { label: course.category, color: '#dc2626' };
  return `
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
      <span class="badge" style="background:${cat.color}20;color:${cat.color};border:1px solid ${cat.color}55;">${escapeHtml(cat.label)}</span>
      <span class="meta-tag tabular">${course.credits} tín chỉ</span>
      <span class="meta-tag">${escapeHtml(semesterTitle)} · ${escapeHtml(major.code)}</span>
    </div>

    <div class="c52-block">
      <div class="c52-label">1. Môn này học gì?</div>
      <p style="margin:0;font-size:0.92rem;">${escapeHtml(course.whatItTeaches)}</p>
    </div>

    <div class="c52-block">
      <div class="c52-label">2. Độ khó thực tế</div>
      <div style="font-size:1rem;font-weight:700;color:#d97706;margin-bottom:4px;">${renderStars(course.difficulty)} <span style="font-size:0.84rem;color:var(--color-text-muted);">(${course.difficulty}/5)</span></div>
      <p style="margin:0;font-size:0.9rem;">${escapeHtml(course.difficultyNote)}</p>
    </div>

    <div class="c52-block">
      <div class="c52-label">3. Ứng dụng vào nghề gì?</div>
      <p style="margin:0;font-size:0.92rem;">${escapeHtml(course.careerApp)}</p>
    </div>

    <div class="senior-callout" style="margin-bottom:0;">
      <div class="senior-callout-title">Góc nhìn thực tế từ sinh viên khóa trước</div>
      <p>${escapeHtml(course.seniorTip)}</p>
    </div>
  `;
}

/* ============================================================================
   TAB 4: SO SÁNH NGÀNH (#compare — 7 Criteria C32 + Auto-Highlight C33)
   ============================================================================ */
export function renderCompareTab(state) {
  const allMajors = state.allHustMajors || [];
  const cmp = state.compareData;
  const majors = cmp?.majors || [];
  const availableToAdd = allMajors.filter((m) => !state.compareIds.includes(m.short_code));

  // Compute C33 highlight thresholds
  const cutoffs26 = majors.map((m) => Number(m.cutoff_2026));
  const cutoffSpread = cutoffs26.length >= 2 ? Math.max(...cutoffs26) - Math.min(...cutoffs26) : 0;
  const highlightCutoff = cutoffSpread >= 1.0;

  const tuitions = majors.map((m) => Number(m.tuition_m));
  const tuitionSpreadPct = tuitions.length >= 2 && Math.min(...tuitions) > 0
    ? (Math.max(...tuitions) - Math.min(...tuitions)) / Math.min(...tuitions)
    : 0;
  const highlightTuition = tuitionSpreadPct >= 0.2;

  const metas = majors.map((m) => getCompareMeta(m));
  const creditNums = metas.map((mt) => Number(mt.creditsNum || 132));
  const highlightCredits = creditNums.length >= 2 && (Math.max(...creditNums) - Math.min(...creditNums) >= 3);
  const highlightKeyDiff = majors.length >= 2;

  const rows = [
    {
      label: '1. Điểm chuẩn lịch sử (2022–2026)',
      diff: highlightCutoff,
      diffNote: highlightCutoff ? `Chênh ${cutoffSpread.toFixed(2)} đ` : '',
      render: (m) => {
        const histLine = (m.history || [])
          .filter((h) => Number(h.year) <= 2026)
          .sort((a, b) => a.year - b.year)
          .map((h) => `<span class="tabular" style="display:inline-block;margin-right:8px;font-size:0.8rem;">${h.year}: <strong>${fmtScore(h.cutoff)}</strong></span>`)
          .join('');
        const { deltaLabel } = computeMatchDelta(state.profile.score, m.cutoff_2026);
        return `
          <div style="font-size:1rem;font-weight:800;color:var(--color-primary);" class="tabular">2026: ${fmtScore(m.cutoff_2026)} đ</div>
          <div class="metric-sub" style="margin:3px 0 6px;">So với bạn (${fmtScore(state.profile.score)}): <strong>${escapeHtml(deltaLabel)}</strong></div>
          <div>${histLine}</div>
        `;
      },
    },
    {
      label: '2. Học phí dự kiến / năm',
      diff: highlightTuition,
      diffNote: highlightTuition ? `Chênh ${(tuitionSpreadPct * 100).toFixed(0)}%` : '',
      render: (m) => `<strong class="tabular">${fmtTuition(m.tuition_m)}</strong><div class="metric-sub">Tham khảo Đề án HUST</div>`,
    },
    {
      label: '3. Tín chỉ đại cương / chuyên ngành',
      diff: highlightCredits,
      diffNote: highlightCredits ? 'Khác hệ đào tạo' : '',
      render: (_m, i) => escapeHtml(metas[i].credits),
    },
    {
      label: '4. Điểm khác biệt chính',
      diff: highlightKeyDiff,
      diffNote: highlightKeyDiff ? 'Trọng tâm CTĐT' : '',
      render: (_m, i) => escapeHtml(metas[i].keyDifference),
    },
    {
      label: '5. Vị trí việc làm tiêu biểu',
      diff: false,
      render: (_m, i) => escapeHtml(metas[i].jobs),
    },
    {
      label: '6. Mức lương khởi điểm tham khảo',
      diff: false,
      render: (_m, i) => `<strong>${escapeHtml(metas[i].salary)}</strong>`,
    },
    {
      label: '7. Cơ hội học bổng / Chứng chỉ',
      diff: false,
      render: (_m, i) => escapeHtml(metas[i].scholarship),
    },
  ];

  return `
    <div class="page-head">
      <h1>So sánh song song ngành HUST (2–3 ngành)</h1>
      <p class="metric-sub">Đối chiếu trực diện 7 tiêu chí cốt lõi &amp; biểu đồ điểm chuẩn thực tế 2022–2026, tự động làm nổi bật các khác biệt lớn.</p>
    </div>

    ${renderDisclaimerBanner()}

    <div class="card" style="margin-bottom:16px;">
      <div class="compare-toolbar">
        <div class="compare-slots">
          <strong style="font-size:0.86rem;">Đang chọn (${state.compareIds.length}/${APP_CONFIG.MAX_COMPARE}):</strong>
          ${state.compareIds.map((code) => `
            <span class="compare-selected-chip">
              <span>${escapeHtml(code)}</span>
              <button type="button" class="compare-chip-remove" data-remove-compare="${escapeHtml(code)}" aria-label="Gỡ ${escapeHtml(code)}">&times;</button>
            </span>
          `).join('')}
          ${state.compareIds.length < APP_CONFIG.MAX_COMPARE && availableToAdd.length ? `
            <select id="compare-add-select" class="input-control" style="width:auto;min-width:210px;">
              <option value="">+ Thêm ngành HUST...</option>
              ${availableToAdd.map((m) => `<option value="${escapeHtml(m.short_code)}">${escapeHtml(m.short_code)} — ${escapeHtml(m.major_name)}</option>`).join('')}
            </select>
          ` : ''}
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="compare-print-btn">In / Xuất bảng so sánh</button>
      </div>
    </div>

    ${majors.length === 0 ? `
      <div class="empty-state">
        <h3>Chưa có ngành nào trong bảng so sánh</h3>
        <p class="metric-sub">Hãy chọn tối đa 3 ngành HUST ở thanh công cụ phía trên để đối chiếu ngay.</p>
      </div>
    ` : `
      <div class="card" style="margin-bottom:16px;">
        <h3 style="margin-bottom:10px;">Biểu đồ xu hướng điểm chuẩn thực tế 2022–2026</h3>
        ${renderMultiMajorTrendChart({
          years: APP_CONFIG.DATA_YEARS,
          majors,
          student_score: state.profile.score,
        })}
      </div>

      <div class="compare-table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th class="compare-sticky-col">Tiêu chí so sánh (C32)</th>
              ${majors.map((m) => `
                <th>
                  <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                    <span class="badge-hust">BKA</span>
                    <span class="major-short-pill">${escapeHtml(m.short_code)}</span>
                  </div>
                  <div style="font-size:0.95rem;">${escapeHtml(m.major_name)}</div>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map((row) => `
              <tr class="${row.diff ? 'diff-highlight' : ''}">
                <td class="compare-sticky-col">
                  <strong>${escapeHtml(row.label)}</strong>
                  ${row.diff ? `<br/><span class="diff-badge">Khác biệt lớn${row.diffNote ? ` · ${escapeHtml(row.diffNote)}` : ''}</span>` : ''}
                </td>
                ${majors.map((m, idx) => `<td>${row.render(m, idx)}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `}
  `;
}

/* ============================================================================
   TAB 5: AI & HƯỚNG NGHIỆP (#career)
   Sub-tab 1 (default): "Cố vấn AI HUST" (+ Form 1-Click C44)
   Sub-tab 2: "Hướng nghiệp & Mentor HUST" (Holland 18 câu + 3 Mentors C62)
   ============================================================================ */
export function renderAdvisorChatMessages(messages = []) {
  if (!messages.length) {
    return `
      <div class="advisor-msg assistant">
        <div class="advisor-bubble">
          Xin chào! Mình là <strong>Cố vấn AI HUST Pathfinder</strong>. Hãy hỏi về phân biệt <strong>IT1 / IT2 / IT-E10</strong>, đối chiếu điểm chuẩn <strong>2022–2026</strong>, quy đổi <strong>TSA &amp; IELTS 5.5–8.0+</strong> hoặc học phí &amp; học bổng tại Bách khoa Hà Nội.
        </div>
      </div>
    `;
  }
  return messages.map((msg) => {
    const isUser = msg.role === 'user';
    return `
      <div class="advisor-msg ${isUser ? 'user' : 'assistant'}">
        <div class="advisor-bubble">
          ${isUser ? escapeHtml(msg.text) : renderSafeMarkdown(msg.text)}
          ${!isUser && Array.isArray(msg.referenced_majors) && msg.referenced_majors.length ? `
            <div class="advisor-ref-list">
              ${msg.referenced_majors.map((m) => `
                <button type="button" class="advisor-ref-chip" data-action="open-major" data-major-id="${escapeHtml(m.major_id)}">
                  <strong>${escapeHtml(m.short_code || extractShortCode(m))}</strong> · ${fmtScore(m.cutoff_2026)} đ
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

export function renderCareerTab(state) {
  const sub = state.careerSubTab === 'holland' ? 'holland' : 'ai';

  return `
    <div class="page-head">
      <h1>Cố vấn AI &amp; Hướng nghiệp HUST</h1>
      <p class="metric-sub">Trợ lý hỏi-đáp tuyển sinh Bách khoa Hà Nội, đăng ký tư vấn 1-Click gửi thẳng tới Ban Tuyển sinh, trắc nghiệm Holland &amp; Mentor khóa trên.</p>
    </div>

    <div class="subtab-bar" role="tablist">
      <button type="button" class="subtab-btn ${sub === 'ai' ? 'active' : ''}" data-career-subtab="ai">Cố vấn AI HUST</button>
      <button type="button" class="subtab-btn ${sub === 'holland' ? 'active' : ''}" data-career-subtab="holland">Hướng nghiệp &amp; Mentor HUST</button>
    </div>

    ${sub === 'ai' ? renderCareerAiSubTab(state) : renderCareerHollandSubTab(state)}
  `;
}

function renderCareerAiSubTab(state) {
  const prompts = state.advisorFollowUps.length ? state.advisorFollowUps : STARTER_PROMPTS;
  const topHolland = state.careerResult?.top_codes?.length ? state.careerResult.top_codes.join('-') : 'Chưa làm';
  const lf = state.leadForm;

  return `
    ${renderDisclaimerBanner()}

    <div class="advisor-panel-layout">
      <div class="card advisor-chat-card">
        <div class="advisor-messages advisor-messages-full" id="inline-advisor-messages">
          ${renderAdvisorChatMessages(state.advisorMessages)}
        </div>
        <div class="advisor-prompts" style="padding:8px 0;">
          ${prompts.map((p) => `<button type="button" class="prompt-chip" data-advisor-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('')}
        </div>
        <form class="advisor-input-bar" id="inline-advisor-form" style="padding:0;">
          <input type="text" id="inline-advisor-input" class="input-control" placeholder="Hỏi về IT1/IT2/IT-E10, điểm chuẩn 2026, TSA, học bổng..." autocomplete="off" />
          <button type="submit" class="btn btn-sm btn-crimson-solid" ${state.loading.advisor ? 'disabled' : ''}>Gửi câu hỏi</button>
        </form>
      </div>

      <div>
        <div class="card">
          <h3 style="margin-bottom:8px;">Ngữ cảnh đang gửi tới AI</h3>
          <div class="formula-steps">
            <div class="formula-step"><span>Khối xét tuyển</span><strong>${escapeHtml(state.profile.exam_block)}</strong></div>
            <div class="formula-step"><span>Điểm hiện tại</span><strong class="tabular">${fmtScore(state.profile.score)} đ</strong></div>
            <div class="formula-step"><span>Mã Holland</span><strong>${escapeHtml(topHolland)}</strong></div>
          </div>
        </div>

        <div class="lead-form-card" id="lead-form-section">
          <h3 style="margin-bottom:4px;">Đăng ký tư vấn 1-Click (C44)</h3>
          <p class="metric-sub" style="margin-bottom:12px;">Gửi trực tiếp tới bảng quản trị <strong>Ban Tuyển sinh (Demo)</strong> để kiểm thử luồng xử lý LIVE.</p>
          <form id="lead-form" class="stack-sm" novalidate>
            <label class="field-label">
              <span>Họ và tên <span style="color:#dc2626;">*</span></span>
              <input type="text" id="lead-name-input" class="input-control" placeholder="VD: Nguyễn Văn An" value="${escapeHtml(lf.fullName || '')}" />
            </label>
            <label class="field-label">
              <span>Số điện thoại <span style="color:#dc2626;">*</span></span>
              <input type="tel" id="lead-phone-input" class="input-control tabular" placeholder="VD: 0912345678" value="${escapeHtml(lf.phone || '')}" />
            </label>
            <label class="field-label">
              <span>Ngành HUST quan tâm</span>
              <select id="lead-major-select" class="input-control">
                ${HUST_MAJOR_CODES_FOR_LEAD.map((c) => `<option value="${c}" ${lf.majorCode === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </label>
            <label class="field-label">
              <span>Nội dung câu hỏi</span>
              <textarea id="lead-question-input" class="input-control" rows="3" placeholder="Câu hỏi cần Ban Tuyển sinh / Mentor giải đáp...">${escapeHtml(lf.question || '')}</textarea>
            </label>
            <label class="lead-consent-row">
              <input type="checkbox" id="lead-consent-check" ${lf.consent ? 'checked' : ''} />
              <span>Tôi đồng ý gửi thông tin liên hệ để nhận tư vấn tuyển sinh HUST (mô phỏng Prototype v1).</span>
            </label>
            <div class="field-error-msg" id="lead-form-error" ${state.errors.lead ? '' : 'hidden'}>${escapeHtml(state.errors.lead || '')}</div>
            <button type="submit" class="btn btn-crimson-solid" style="width:100%;">Gửi yêu cầu tư vấn</button>
          </form>
        </div>
      </div>
    </div>
  `;
}

function renderCareerHollandSubTab(state) {
  const qData = state.careerQuestions;
  const questions = qData?.questions || [];
  const scale = qData?.scale || [
    { value: 1, label: 'Rất không đúng' },
    { value: 2, label: 'Ít đúng' },
    { value: 3, label: 'Trung lập' },
    { value: 4, label: 'Khá đúng' },
    { value: 5, label: 'Rất đúng' },
  ];
  const step = state.careerStep || 0;
  const pageSize = 6;
  const totalSteps = Math.max(1, Math.ceil(questions.length / pageSize));
  const slice = questions.slice(step * pageSize, (step + 1) * pageSize);
  const answeredCount = questions.filter((q) => state.careerAnswers[q.id] !== undefined).length;
  const res = state.careerResult;

  return `
    <div class="card" style="margin-bottom:18px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
        <div>
          <h3>Trắc nghiệm Holland RIASEC (18 câu — C61)</h3>
          <div class="metric-sub">Bước ${step + 1}/${totalSteps} · Đã trả lời <strong class="tabular">${answeredCount}/${questions.length}</strong> câu</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-soft btn-sm" id="career-demo-btn">Điền nhanh mẫu thử</button>
          <button type="button" class="btn btn-ghost btn-sm" id="career-reset-btn">Làm lại</button>
        </div>
      </div>

      <div class="prob-track" style="margin-bottom:16px;">
        <div class="prob-fill prob-fill-high" style="width:${questions.length ? (answeredCount / questions.length) * 100 : 0}%;background:var(--color-primary);"></div>
      </div>

      <div class="stack-md">
        ${slice.map((q) => `
          <div class="quiz-item">
            <div class="quiz-statement"><strong>${escapeHtml(q.id)}</strong> · ${escapeHtml(q.statement)}</div>
            <div class="likert-row">
              ${scale.map((opt) => {
                const selected = Number(state.careerAnswers[q.id]) === Number(opt.value);
                return `
                  <button type="button" class="likert-btn ${selected ? 'selected' : ''}" data-quiz-id="${escapeHtml(q.id)}" data-quiz-val="${opt.value}">
                    <strong>${opt.value}</strong>
                    <span>${escapeHtml(opt.label)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap;">
        <button type="button" class="btn btn-outline btn-sm" id="career-prev-btn" ${step === 0 ? 'disabled' : ''}>← Trước</button>
        ${step < totalSteps - 1
          ? '<button type="button" class="btn btn-primary btn-sm" id="career-next-btn">Tiếp theo →</button>'
          : '<button type="button" class="btn btn-crimson-solid btn-sm" id="career-submit-btn">Xem kết quả &amp; Gợi ý ngành HUST</button>'
        }
      </div>
    </div>

    ${res ? `
      <div class="career-result-top" style="margin-bottom:18px;">
        <div class="card">
          <h3 style="margin-bottom:8px;">Biểu đồ Radar Holland RIASEC</h3>
          ${renderRiasecRadarChart(res.riasec_scores)}
        </div>
        <div class="card">
          <span class="hero-eyebrow">Mã nổi trội: ${(res.top_codes || []).join(' - ')}</span>
          <h2 style="margin:6px 0;">${escapeHtml(res.primary_profile?.name_vi || '')}</h2>
          <p style="margin:0 0 12px;font-size:0.9rem;">${escapeHtml(res.primary_profile?.summary || '')}</p>
          <h4 style="margin-bottom:8px;">Top 3 ngành HUST phù hợp nhất</h4>
          <div class="stack-sm">
            ${(res.recommended_majors || []).map((m) => `
              <div class="sub-well" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <strong>${escapeHtml(m.short_code)} · ${escapeHtml(m.major_name)}</strong>
                  <div class="metric-sub tabular">Chuẩn 2026: ${fmtScore(m.cutoff_2026)} đ · Độ hợp: <strong>${Number(m.career_fit_score).toFixed(1)}%</strong></div>
                </div>
                <div style="display:flex;gap:6px;">
                  ${m.has_roadmap ? `<button type="button" class="btn btn-outline btn-xs" data-drawer-roadmap="${escapeHtml(m.short_code)}">Xem lộ trình →</button>` : ''}
                  <button type="button" class="btn btn-soft btn-xs" data-action="toggle-compare" data-major-id="${escapeHtml(m.short_code)}">${state.compareIds.includes(m.short_code) ? '✓ Đã chọn' : '+ So sánh'}</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    ` : ''}

    <div class="card">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <h3>Mentor sinh viên khóa trên HUST (C62)</h3>
          <p class="metric-sub">Chọn Mentor đúng ngành để gửi câu hỏi tham vấn thực tế về môn học, đồ án và định hướng nghề nghiệp.</p>
        </div>
        <span class="badge badge-calibrated">Hồ sơ Mentor minh họa — Prototype v1</span>
      </div>

      <div class="mentor-grid">
        ${HUST_MENTORS.map((mt) => `
          <article class="mentor-card">
            <div class="mentor-head">
              <span class="mentor-avatar" style="background:${mt.avatarColor};">${escapeHtml(mt.initials)}</span>
              <div>
                <div style="display:flex;align-items:center;gap:6px;">
                  <strong>${escapeHtml(mt.name)}</strong>
                  <span class="major-short-pill">${escapeHtml(mt.majorCode)}</span>
                </div>
                <div class="metric-sub">${escapeHtml(mt.role)}</div>
              </div>
            </div>
            <div style="font-size:0.84rem;">
              <div><strong>Định hướng:</strong> ${escapeHtml(mt.focus)}</div>
              <div style="margin-top:4px;"><strong>Gợi ý chủ đề:</strong> <em>"${escapeHtml(mt.topic)}"</em></div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" style="margin-top:auto;" data-mentor-ask="${escapeHtml(mt.id)}">Gửi câu hỏi tham vấn</button>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

/* ============================================================================
   ADMIN MODE: BAN TUYỂN SINH HUST (DEMO) (#admin — C71–C72, C81–C82)
   ============================================================================ */
export function renderAdminTab(state) {
  const leads = state.adminLeads || [];
  const pendingCount = leads.filter((l) => l.status === 'Chờ xử lý').length;
  const fStatus = state.adminFilters?.status || 'ALL';
  const fSearch = (state.adminFilters?.q || '').trim().toLowerCase();

  const filteredLeads = leads.filter((l) => {
    if (fStatus !== 'ALL' && l.status !== fStatus) return false;
    if (fSearch) {
      const hay = `${l.fullName} ${l.phone} ${l.majorCode} ${l.question}`.toLowerCase();
      if (!hay.includes(fSearch)) return false;
    }
    return true;
  });

  const statusCls = (st) => st === 'Chờ xử lý' ? 'status-pending' : st === 'Đang liên hệ' ? 'status-contacting' : 'status-done';

  return `
    <div class="admin-banner">
      <div>
        <span class="badge-hust" style="margin-bottom:6px;display:inline-flex;">Dữ liệu mô phỏng — Prototype v1 (Quản trị Ban Tuyển sinh HUST)</span>
        <h1>Dashboard Ban Tuyển sinh HUST (Demo)</h1>
        <p class="metric-sub">Theo dõi nhu cầu tra cứu, thống kê chủ đề Chatbot AI và xử lý LIVE yêu cầu tư vấn từ thí sinh.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary btn-sm" id="admin-open-import-btn">Nhập dữ liệu CSV / PDF quy chế (Demo)</button>
        <button type="button" class="btn btn-outline btn-sm" data-tab-jump="predict">← Quay lại giao diện Thí sinh</button>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-card">
        <span class="kpi-label">Lượt tra cứu 7 ngày</span>
        <span class="kpi-value tabular">${fmtInt(ADMIN_MOCK_DATA.kpis.views7Days)}</span>
        <span class="kpi-hint">${escapeHtml(ADMIN_MOCK_DATA.kpis.viewsTrend)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Câu hỏi Chatbot AI</span>
        <span class="kpi-value tabular">${fmtInt(ADMIN_MOCK_DATA.kpis.aiQuestions)}</span>
        <span class="kpi-hint">${escapeHtml(ADMIN_MOCK_DATA.kpis.aiTrend)}</span>
      </div>
      <div class="kpi-card kpi-safe">
        <span class="kpi-label">Tỷ lệ tự giải đáp FAQ</span>
        <span class="kpi-value tabular">${ADMIN_MOCK_DATA.kpis.faqAutoResolveRate.toFixed(1)}%</span>
        <span class="kpi-hint">${escapeHtml(ADMIN_MOCK_DATA.kpis.faqTargetNote)}</span>
      </div>
      <div class="kpi-card kpi-match">
        <span class="kpi-label">Yêu cầu chờ tư vấn</span>
        <span class="kpi-value tabular" id="admin-pending-kpi">${pendingCount}</span>
        <span class="kpi-hint">Cập nhật LIVE từ Form C44</span>
      </div>
    </div>

    <div class="admin-charts-grid">
      <div class="card">
        <h3 style="margin-bottom:10px;">Top 6 ngành HUST được tra cứu &amp; so sánh nhiều nhất (C81)</h3>
        ${renderAdminBarChart(ADMIN_MOCK_DATA.topSearchedMajors)}
      </div>
      <div class="card">
        <h3 style="margin-bottom:10px;">Top 5 chủ đề thí sinh hỏi Chatbot AI (C82)</h3>
        ${renderAdminTopicsChart(ADMIN_MOCK_DATA.topAiTopics)}
      </div>
    </div>

    <div class="card">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <div>
          <h3>Quản lý yêu cầu tư vấn (CRM Leads — C72)</h3>
          <span class="metric-sub">Tổng <strong>${leads.length}</strong> yêu cầu · Đang hiển thị <strong>${filteredLeads.length}</strong></span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input type="search" id="admin-lead-search" class="input-control" style="width:210px;" placeholder="Tìm tên, SĐT, mã ngành..." value="${escapeHtml(state.adminFilters?.q || '')}" />
          <select id="admin-lead-status-filter" class="input-control" style="width:auto;">
            <option value="ALL" ${fStatus === 'ALL' ? 'selected' : ''}>Tất cả trạng thái</option>
            <option value="Chờ xử lý" ${fStatus === 'Chờ xử lý' ? 'selected' : ''}>Chờ xử lý</option>
            <option value="Đang liên hệ" ${fStatus === 'Đang liên hệ' ? 'selected' : ''}>Đang liên hệ</option>
            <option value="Đã tư vấn xong" ${fStatus === 'Đã tư vấn xong' ? 'selected' : ''}>Đã tư vấn xong</option>
          </select>
        </div>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>SĐT</th>
              <th>Ngành quan tâm</th>
              <th>Câu hỏi / Ngữ cảnh</th>
              <th>Thời gian</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            ${filteredLeads.length === 0 ? `
              <tr><td colspan="6" style="text-align:center;color:var(--color-text-muted);padding:20px;">Không có yêu cầu nào khớp bộ lọc.</td></tr>
            ` : filteredLeads.map((l) => `
              <tr>
                <td><strong>${escapeHtml(l.fullName)}</strong><div class="metric-sub">${escapeHtml(l.id)}</div></td>
                <td class="tabular">${escapeHtml(l.phone)}</td>
                <td><span class="major-short-pill">${escapeHtml(l.majorCode)}</span></td>
                <td style="max-width:340px;">
                  <div>${escapeHtml(l.question)}</div>
                  ${l.context ? `<div class="metric-sub" style="margin-top:3px;">${escapeHtml(l.context)}</div>` : ''}
                </td>
                <td class="tabular" style="white-space:nowrap;">${escapeHtml(l.createdAt)}</td>
                <td>
                  <select class="status-select ${statusCls(l.status)}" data-lead-status="${escapeHtml(l.id)}" aria-label="Cập nhật trạng thái ${escapeHtml(l.fullName)}">
                    <option value="Chờ xử lý" ${l.status === 'Chờ xử lý' ? 'selected' : ''}>Chờ xử lý</option>
                    <option value="Đang liên hệ" ${l.status === 'Đang liên hệ' ? 'selected' : ''}>Đang liên hệ</option>
                    <option value="Đã tư vấn xong" ${l.status === 'Đã tư vấn xong' ? 'selected' : ''}>Đã tư vấn xong</option>
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderAdminImportModalBody(importFileName = '') {
  return `
    <label class="dropzone-mock" for="admin-import-file">
      <div style="font-weight:700;color:var(--color-secondary);margin-bottom:4px;">Kéo thả hoặc chọn file (.csv, .xlsx, .pdf)</div>
      <div class="metric-sub">Chế độ mô phỏng Prototype v1 — không gửi dữ liệu lên máy chủ</div>
      <input type="file" id="admin-import-file" accept=".csv,.xlsx,.pdf" hidden />
    </label>
    <div style="display:flex;justify-content:center;">
      <button type="button" class="btn btn-soft btn-sm" id="admin-use-sample-file">Dùng file mẫu Demo (diem_chuan_hust_2026.csv)</button>
    </div>
    ${importFileName ? `
      <div class="c52-block">
        <div class="c52-label">Xem trước dữ liệu (${escapeHtml(importFileName)})</div>
        <table class="admin-table" style="min-width:0;margin-top:6px;">
          <thead><tr><th>Mã</th><th>Tên ngành</th><th>Chuẩn 2026</th></tr></thead>
          <tbody>
            <tr><td><strong>IT1</strong></td><td>Khoa học Máy tính</td><td class="tabular">29.27</td></tr>
            <tr><td><strong>IT2</strong></td><td>Kỹ thuật Máy tính</td><td class="tabular">28.72</td></tr>
            <tr><td><strong>ET1</strong></td><td>Kỹ thuật Điện tử - Viễn thông</td><td class="tabular">28.57</td></tr>
          </tbody>
        </table>
        <div class="metric-sub" style="margin-top:8px;">Sẵn sàng cập nhật điểm chuẩn &amp; tri thức HUST (chức năng mock — sẽ nối API Back-end ở bản hoàn thiện).</div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-primary btn-sm" id="admin-confirm-import-btn">Xác nhận mô phỏng</button>
      </div>
    ` : ''}
  `;
}
