/**
 * HUST Pathfinder — Formatting, Escaping & Canonical HUST Match Badge Utilities (Prototype v1)
 */

import { computeMatchDelta, getMatchTier } from './config.js';
import { HUST_STARTER_PROMPTS } from './hust_proto_data.js';

export const HUST_EXAM_BLOCKS = [
  { code: 'A00', label: 'A00 — Toán, Vật lý, Hóa học', subjects: ['Toán', 'Vật lý', 'Hóa học'], hasEnglish: false },
  { code: 'A01', label: 'A01 — Toán, Vật lý, Tiếng Anh', subjects: ['Toán', 'Vật lý', 'Tiếng Anh'], hasEnglish: true },
  { code: 'D01', label: 'D01 — Toán, Ngữ văn, Tiếng Anh', subjects: ['Toán', 'Ngữ văn', 'Tiếng Anh'], hasEnglish: true },
  { code: 'D07', label: 'D07 — Toán, Hóa học, Tiếng Anh', subjects: ['Toán', 'Hóa học', 'Tiếng Anh'], hasEnglish: true },
];

// Keep alias for any shared references
export const EXAM_BLOCKS = HUST_EXAM_BLOCKS;

export const STARTER_PROMPTS = HUST_STARTER_PROMPTS;

export const IELTS_OPTIONS_HUST = [
  { value: '', label: 'Không sử dụng' },
  { value: '5.5', label: 'IELTS 5.5' },
  { value: '6.0', label: 'IELTS 6.0' },
  { value: '6.5', label: 'IELTS 6.5' },
  { value: '7.0', label: 'IELTS 7.0' },
  { value: '7.5', label: 'IELTS 7.5' },
  { value: '8.0', label: 'IELTS 8.0+' },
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
    return '<span class="badge badge-official" title="Điểm chuẩn 2026 công bố theo Đề án tuyển sinh HUST">Công bố 2026</span>';
  }
  return '<span class="badge badge-calibrated" title="Số liệu tham chiếu hiệu chỉnh cho Prototype v1">Tham chiếu 2026</span>';
}

export function matchTierBadgeHtml(deltaOrItem) {
  let delta = deltaOrItem;
  if (deltaOrItem && typeof deltaOrItem === 'object') {
    delta = deltaOrItem.delta_2026 ?? computeMatchDelta(deltaOrItem.student_score, deltaOrItem.cutoff_2026).deltaNum;
  }
  const tier = getMatchTier(delta);
  return `<span class="badge ${tier.badgeClass}">${escapeHtml(tier.label)}</span>`;
}

/**
 * Horizontal visual diff bar (NO probability %) centered around 2026 cutoff.
 */
export function deltaBarHtml(userScore, cutoff2026) {
  const { deltaNum, deltaLabel } = computeMatchDelta(userScore, cutoff2026);
  const tier = getMatchTier(deltaNum);
  // Map [-4.0 .. +4.0] -> [4% .. 96%]
  const fillPct = Math.max(4, Math.min(96, ((deltaNum + 4.0) / 8.0) * 100));
  const fillCls = tier.key === 'above' ? 'prob-fill-high' : tier.key === 'near' ? 'prob-fill-mid' : 'prob-fill-low';

  return `
    <div class="prob-bar-wrap">
      <div class="prob-bar-head">
        <span>So với chuẩn 2026: <strong class="tabular ${tier.badgeClass}-text">${escapeHtml(deltaLabel)}</strong></span>
        <span class="metric-sub tabular">Chuẩn: ${fmtScore(cutoff2026)}</span>
      </div>
      <div class="prob-track prob-track-delta" role="meter" aria-valuenow="${deltaNum}" aria-valuemin="-4" aria-valuemax="4" title="Mốc giữa là bằng điểm chuẩn 2026">
        <div class="prob-fill ${fillCls}" style="width: ${fillPct.toFixed(1)}%"></div>
        <span class="delta-mid-tick" aria-hidden="true"></span>
      </div>
    </div>
  `;
}

export function normalizeTextVi(text) {
  if (!text) return '';
  return String(text)
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function getNowTimestampVi() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function renderStars(difficulty = 3) {
  const val = Math.max(1, Math.min(5, Math.round(Number(difficulty) || 3)));
  return '★'.repeat(val) + '☆'.repeat(5 - val);
}

/**
 * XSS-safe lightweight markdown renderer for HUST Pathfinder AI Advisor replies.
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
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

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
      html += `<div class="md-h3">${formatInline(trimmed.replace(/^###\s+/, ''))}</div>`;
    } else if (/^##\s+/.test(trimmed)) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<div class="md-h2">${formatInline(trimmed.replace(/^##\s+/, ''))}</div>`;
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
