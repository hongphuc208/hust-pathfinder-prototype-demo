/**
 * HUST Pathfinder 2027 — Formatting, Escaping & Semantic Badge Utilities
 */

export const EXAM_BLOCKS = [
  { code: 'A00', label: 'A00 — Toán, Vật lý, Hóa học', subjects: ['Toán', 'Vật lý', 'Hóa học'], hasEnglish: false },
  { code: 'A01', label: 'A01 — Toán, Vật lý, Tiếng Anh', subjects: ['Toán', 'Vật lý', 'Tiếng Anh'], hasEnglish: true },
  { code: 'B00', label: 'B00 — Toán, Hóa học, Sinh học', subjects: ['Toán', 'Hóa học', 'Sinh học'], hasEnglish: false },
  { code: 'C00', label: 'C00 — Ngữ văn, Lịch sử, Địa lý', subjects: ['Ngữ văn', 'Lịch sử', 'Địa lý'], hasEnglish: false },
  { code: 'D01', label: 'D01 — Toán, Ngữ văn, Tiếng Anh', subjects: ['Toán', 'Ngữ văn', 'Tiếng Anh'], hasEnglish: true },
  { code: 'D07', label: 'D07 — Toán, Hóa học, Tiếng Anh', subjects: ['Toán', 'Hóa học', 'Tiếng Anh'], hasEnglish: true },
  { code: 'A02', label: 'A02 — Toán, Vật lý, Sinh học', subjects: ['Toán', 'Vật lý', 'Sinh học'], hasEnglish: false },
  { code: 'D14', label: 'D14 — Ngữ văn, Lịch sử, Tiếng Anh', subjects: ['Ngữ văn', 'Lịch sử', 'Tiếng Anh'], hasEnglish: true },
];

export const STANDARD_CATEGORIES = [
  'CNTT & AI',
  'Kỹ thuật & Bán dẫn',
  'Kinh tế & Quản trị',
  'Tài chính - Ngân hàng',
  'Y - Dược',
  'Ngôn ngữ & Truyền thông',
  'Sư phạm & Xã hội',
  'Luật & Hành chính',
  'Logistics & Chuỗi cung ứng',
];

export const REGIONS = [
  { value: '', label: 'Toàn quốc' },
  { value: 'Bắc', label: 'Miền Bắc' },
  { value: 'Trung', label: 'Miền Trung' },
  { value: 'Nam', label: 'Miền Nam' },
];

export const STARTER_PROMPTS = [
  '26.5 điểm A00 năm 2027 nên chọn ngành CNTT trường nào?',
  'Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?',
  'Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027',
  'So sánh điểm chuẩn 2026 và học phí HUST vs UET',
];

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fmtScore(num, digits = 2) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
  return Number(num).toFixed(digits);
}

export function fmtPct(num, digits = 1) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
  return `${Number(num).toFixed(digits)}%`;
}

export function fmtTuition(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
  const v = Number(num);
  return v === 0 ? 'Miễn học phí' : `${v.toFixed(1)} tr/năm`;
}

export function fmtInt(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
  return Number(num).toLocaleString('vi-VN');
}

export function provenanceBadgeHtml(provenance) {
  if (!provenance) return '';
  if (provenance === 'official_2026') {
    return '<span class="badge badge-official" title="Điểm chuẩn 2026 công bố chính thức bởi nhà trường / báo chí">Công bố 2026</span>';
  }
  return '<span class="badge badge-calibrated" title="Điểm chuẩn 2026 quy đổi/hiệu chỉnh về thang 30 THPT">Hiệu chỉnh 2026</span>';
}

export function getTierCode(item) {
  if (item?.tier_code) return item.tier_code;
  const p = Number(item?.probability_pct ?? -1);
  if (p >= 70) return 'HIGH';
  if (p >= 40) return 'MID';
  if (p >= 0) return 'LOW';
  return 'NONE';
}

export function getTierLabel(item) {
  if (item?.tier) return item.tier;
  const code = getTierCode(item);
  if (code === 'HIGH') return 'An toàn';
  if (code === 'MID') return 'Vừa sức';
  if (code === 'LOW') return 'Thử thách';
  return 'Chưa tính';
}

export function tierBadgeHtml(item) {
  const code = getTierCode(item);
  const label = getTierLabel(item);
  const cls = code === 'HIGH' ? 'badge-high' : code === 'MID' ? 'badge-mid' : code === 'LOW' ? 'badge-low' : 'badge-neutral';
  return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
}

export function confidenceBadgeHtml(level) {
  if (!level) return '';
  let cls = 'badge-conf-mid';
  if (level === 'Rất cao') cls = 'badge-conf-high';
  else if (level === 'Thận trọng') cls = 'badge-conf-caution';
  return `<span class="badge ${cls}" title="Độ tin cậy dựa trên sai số lịch sử 2022–2026">Tin cậy: ${escapeHtml(level)}</span>`;
}

export function trendDeltaHtml(delta) {
  if (delta === null || delta === undefined || Number.isNaN(Number(delta))) return '';
  const d = Number(delta);
  if (d > 0.01) return `<span class="trend-up tabular" title="Dự kiến tăng so với điểm chuẩn 2026">↑ +${d.toFixed(2)}</span>`;
  if (d < -0.01) return `<span class="trend-down tabular" title="Dự kiến giảm so với điểm chuẩn 2026">↓ ${d.toFixed(2)}</span>`;
  return `<span class="trend-flat tabular">→ 0.00</span>`;
}

export function probabilityBarHtml(item) {
  const p = Math.max(0, Math.min(100, Number(item?.probability_pct ?? 0)));
  const code = getTierCode(item);
  const fillCls = code === 'HIGH' ? 'prob-fill-high' : code === 'MID' ? 'prob-fill-mid' : 'prob-fill-low';
  const margin = item?.margin;
  const marginText = margin !== null && margin !== undefined
    ? `Chênh lệch: ${Number(margin) >= 0 ? '+' : ''}${Number(margin).toFixed(2)} đ`
    : '';
  return `
    <div class="prob-bar-wrap">
      <div class="prob-bar-head">
        <span>Xác suất đỗ 2027: <strong class="tabular">${fmtPct(p)}</strong></span>
        <span class="metric-sub tabular">${escapeHtml(marginText)}</span>
      </div>
      <div class="prob-track" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100">
        <div class="prob-fill ${fillCls}" style="width: ${p}%"></div>
      </div>
    </div>
  `;
}

/**
 * XSS-safe lightweight markdown renderer for HUST Pathfinder AI Advisor replies.
 * Escapes all HTML first, then converts safe markdown constructs (**bold**, `code`, bullet lists, line breaks).
 */
export function renderSafeMarkdown(text) {
  if (!text) return '';
  const escaped = escapeHtml(text);
  const lines = escaped.split(/\r?\n/);
  let html = '';
  let inList = false;

  const formatInline = (line) => line
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code style="padding:1px 5px;border-radius:5px;background:var(--color-bg-surface);border:1px solid var(--color-border);font-size:0.84em;">$1</code>');

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (/^[-*•]\s+/.test(trimmed)) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += `<li>${formatInline(trimmed.replace(/^[-*•]\s+/, ''))}</li>`;
    } else if (/^###\s+/.test(trimmed)) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<div style="font-weight:700;color:var(--color-secondary);margin:8px 0 4px;">${formatInline(trimmed.replace(/^###\s+/, ''))}</div>`;
    } else if (/^##\s+/.test(trimmed)) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<div style="font-weight:800;color:var(--color-secondary);margin:8px 0 4px;font-size:0.96rem;">${formatInline(trimmed.replace(/^##\s+/, ''))}</div>`;
    } else if (trimmed === '') {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += '<div style="height:6px;"></div>';
    } else {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<p style="margin:0 0 6px;">${formatInline(trimmed)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return html;
}
