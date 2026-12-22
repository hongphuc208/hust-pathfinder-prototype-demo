/**
 * HUST Pathfinder — Centralized Prototype v1 Configuration & Canonical Match Logic
 * Synchronized with Midterm Report Group 11 (TDCN&TKKT).
 */

export const APP_CONFIG = {
  DEMO_SCOPE: 'HUST_ONLY', // "HUST_ONLY" | "ALL_SCHOOLS"
  TARGET_SCHOOL_CODE: 'BKA',
  APP_BADGE: 'Prototype v1',
  DATA_YEARS: [2022, 2023, 2024, 2025, 2026],
  CUTOFF_BASE_YEAR: 2026,
  SHOW_2027_PREDICTION: false,
  SHOW_NATIONAL_DIST: false,
  SHOW_15_WISHLIST: false,
  DISCLAIMER_C12_2: 'Thông tin tham khảo hỗ trợ định hướng — Nguồn: Đề án tuyển sinh HUST',
  LEAD_STORAGE_KEY: 'hust_pf_v1_leads',
  COMPARE_STORAGE_KEY: 'hust_pf_v1_compare',
  STATE_STORAGE_KEY: 'hust_pf_v1_state',
  MAX_COMPARE: 3,
  DEFAULT_BLOCK: 'A01',
  DEFAULT_SCORE: 25.5,
  DEFAULT_COMPARE_CODES: ['IT1', 'IT2'],
  DEFAULT_ROADMAP_MAJOR: 'IT1',
  ROADMAP_SUPPORTED_CODES: ['IT1', 'IT2', 'ET1'],
};

/**
 * Single canonical delta calculation used everywhere (Card, KPI, Drawer, Compare, AI).
 */
export function computeMatchDelta(userScore, cutoff2026) {
  const u = Number(userScore);
  const c = Number(cutoff2026);
  if (Number.isNaN(u) || Number.isNaN(c)) {
    return { deltaNum: 0, deltaFixed: '0.00', deltaLabel: '0.00 đ' };
  }
  const deltaNum = Math.round((u - c) * 100) / 100;
  const deltaFixed = deltaNum.toFixed(2);
  const deltaLabel = `${deltaNum > 0 ? '+' : ''}${deltaFixed} đ`;
  return { deltaNum, deltaFixed, deltaLabel };
}

/**
 * Canonical 3-tier match badge classification vs 2026 cutoff.
 */
export function getMatchTier(delta) {
  const d = Number(delta);
  if (d >= 1.0) return { key: 'above', label: 'Cao hơn chuẩn', badgeClass: 'tier-safe' };
  if (d >= -0.5) return { key: 'near', label: 'Xấp xỉ chuẩn', badgeClass: 'tier-fit' };
  return { key: 'below', label: 'Dưới chuẩn', badgeClass: 'tier-reach' };
}
