/**
 * HUST Pathfinder 2027 — Custom High-DPI Inline SVG Charts (2022–2027)
 * Zero external chart library dependencies.
 */

import { escapeHtml, fmtInt, fmtScore, getTierCode, getTierLabel } from './utils.js';

const RIASEC_LABELS = {
  R: 'R · Kỹ thuật',
  I: 'I · Nghiên cứu',
  A: 'A · Nghệ thuật',
  S: 'S · Xã hội',
  E: 'E · Quản lý',
  C: 'C · Nghiệp vụ',
};

/**
 * 1. 2022-2027 Cutoff Trend Chart (5 actual years 2022–2026 + dashed 2026→2027 forecast + CI Band + Student Reference Line)
 */
export function renderCutoffTrendChart({
  history = [],
  predicted_2027 = null,
  ci_low = null,
  ci_high = null,
  student_score = null,
  width = 520,
  height = 235,
} = {}) {
  const sorted = [...history].sort((a, b) => a.year - b.year);
  if (!sorted.length) {
    return '<div class="sub-well">Chưa có dữ liệu lịch sử điểm chuẩn.</div>';
  }

  const forecastYear = 2027;
  const years = [...sorted.map((h) => Number(h.year)), forecastYear];
  const values = sorted.map((h) => Number(h.cutoff));
  if (predicted_2027 !== null && predicted_2027 !== undefined) values.push(Number(predicted_2027));
  if (ci_low !== null && ci_low !== undefined) values.push(Number(ci_low));
  if (ci_high !== null && ci_high !== undefined) values.push(Number(ci_high));
  if (student_score !== null && student_score !== undefined) values.push(Number(student_score));

  const minVal = Math.max(12, Math.floor((Math.min(...values) - 0.8) * 2) / 2);
  const maxVal = Math.min(30.4, Math.ceil((Math.max(...values) + 0.8) * 2) / 2);
  const pad = { top: 26, right: 38, bottom: 32, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xForIdx = (i) => pad.left + (i / Math.max(years.length - 1, 1)) * plotW;
  const yForVal = (v) => pad.top + ((maxVal - v) / Math.max(maxVal - minVal, 0.5)) * plotH;

  // Horizontal grid lines (4 ticks)
  const ticks = 4;
  let gridSvg = '';
  for (let t = 0; t <= ticks; t++) {
    const val = minVal + ((maxVal - minVal) * t) / ticks;
    const y = yForVal(val);
    gridSvg += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-dasharray="3 3" stroke-width="1"/>
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--color-text-muted)" class="tabular">${val.toFixed(1)}</text>
    `;
  }

  // X-axis year labels (2022, 2023, 2024, 2025, 2026, 2027*)
  const xLabelsSvg = years.map((yr, i) => `
    <text x="${xForIdx(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${yr === forecastYear ? '700' : '600'}" fill="${yr === forecastYear ? 'var(--color-accent)' : 'var(--color-text-muted)'}">${yr}${yr === forecastYear ? '*' : ''}</text>
  `).join('');

  // Actual line path (2022-2026)
  const actualPts = sorted.map((h, i) => ({ x: xForIdx(i), y: yForVal(Number(h.cutoff)), year: Number(h.year), val: Number(h.cutoff) }));
  const actualPath = actualPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  // Forecast segment + CI shaded wedge from 2026 to 2027
  let forecastSvg = '';
  if (predicted_2027 !== null && predicted_2027 !== undefined && actualPts.length) {
    const lastActual = actualPts[actualPts.length - 1];
    const x2027 = xForIdx(years.length - 1);
    const yPred = yForVal(Number(predicted_2027));
    const yLow = yForVal(Number(ci_low ?? predicted_2027));
    const yHigh = yForVal(Number(ci_high ?? predicted_2027));

    forecastSvg += `
      <polygon points="${lastActual.x.toFixed(1)},${lastActual.y.toFixed(1)} ${x2027.toFixed(1)},${yHigh.toFixed(1)} ${x2027.toFixed(1)},${yLow.toFixed(1)}" fill="var(--chart-band)"/>
      <line x1="${x2027.toFixed(1)}" y1="${yHigh.toFixed(1)}" x2="${x2027.toFixed(1)}" y2="${yLow.toFixed(1)}" stroke="var(--color-accent)" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
      <line x1="${lastActual.x.toFixed(1)}" y1="${lastActual.y.toFixed(1)}" x2="${x2027.toFixed(1)}" y2="${yPred.toFixed(1)}" stroke="var(--color-accent)" stroke-width="2.5" stroke-dasharray="6 4"/>
      <circle cx="${x2027.toFixed(1)}" cy="${yPred.toFixed(1)}" r="5" fill="var(--color-accent)" stroke="var(--color-bg-surface)" stroke-width="2">
        <title>Dự đoán 2027: ${fmtScore(predicted_2027)} (${fmtScore(ci_low)} – ${fmtScore(ci_high)})</title>
      </circle>
      <text x="${x2027.toFixed(1)}" y="${(yPred - 10).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--color-accent)" class="tabular">${fmtScore(predicted_2027)}</text>
    `;
  }

  // Student reference line
  let studentSvg = '';
  if (student_score !== null && student_score !== undefined) {
    const s = Number(student_score);
    const ys = yForVal(s);
    let lineColor = '#10B981';
    if (predicted_2027 !== null && predicted_2027 !== undefined) {
      if (s < Number(ci_low ?? predicted_2027)) lineColor = '#EA580C';
      else if (s < Number(predicted_2027)) lineColor = '#F59E0B';
    }
    studentSvg = `
      <line x1="${pad.left}" y1="${ys.toFixed(1)}" x2="${width - pad.right}" y2="${ys.toFixed(1)}" stroke="${lineColor}" stroke-width="1.8" stroke-dasharray="4 4"/>
      <rect x="${pad.left + 4}" y="${Math.max(4, ys - 18).toFixed(1)}" width="112" height="16" rx="4" fill="${lineColor}" opacity="0.92"/>
      <text x="${pad.left + 10}" y="${Math.max(15, ys - 7).toFixed(1)}" font-size="10.5" font-weight="700" fill="#FFFFFF" class="tabular">Điểm bạn: ${fmtScore(s)}</text>
    `;
  }

  // Actual dots and value labels (2022–2026)
  const dotsSvg = actualPts.map((p) => `
    <g>
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.3" fill="var(--color-primary)" stroke="var(--color-bg-surface)" stroke-width="2">
        <title>Năm ${p.year}: ${fmtScore(p.val)} điểm</title>
      </circle>
      <text x="${p.x.toFixed(1)}" y="${(p.y - 9).toFixed(1)}" text-anchor="middle" font-size="10.2" font-weight="700" fill="var(--color-secondary)" class="tabular">${fmtScore(p.val)}</text>
    </g>
  `).join('');

  return `
    <div class="chart-container">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ xu hướng điểm chuẩn 2022–2027">
        ${gridSvg}
        ${xLabelsSvg}
        <path d="${actualPath}" fill="none" stroke="var(--color-primary)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
        ${forecastSvg}
        ${dotsSvg}
        ${studentSvg}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:var(--color-primary);"></span>Điểm chuẩn thực tế 2022–2026</span>
        <span class="legend-item"><span class="legend-swatch" style="background:var(--color-accent);"></span>Dự đoán 2027 &amp; khoảng tin cậy</span>
        ${student_score !== null && student_score !== undefined ? '<span class="legend-item"><span class="legend-swatch" style="background:#10B981;"></span>Mức điểm của bạn</span>' : ''}
      </div>
    </div>
  `;
}

/**
 * 2. Overlaid Multi-Major Comparison Trend Chart (2–3 Majors across 6 years 2022–2027)
 */
export function renderMultiMajorTrendChart({
  years = [2022, 2023, 2024, 2025, 2026, 2027],
  majors = [],
  student_score = null,
  width = 660,
  height = 265,
} = {}) {
  if (!majors.length) return '';

  const palette = ['#C8102E', '#1E293B', '#D97706'];
  const forecastYear = years[years.length - 1] || 2027;
  const allVals = [];
  majors.forEach((m) => {
    if (Array.isArray(m.cutoff_series) && m.cutoff_series.length) {
      m.cutoff_series.forEach((v) => {
        if (v !== null && v !== undefined) allVals.push(Number(v));
      });
    } else {
      (m.history || []).forEach((h) => allVals.push(Number(h.cutoff)));
      if (m.predicted_2027 !== null && m.predicted_2027 !== undefined) allVals.push(Number(m.predicted_2027));
    }
  });
  if (student_score !== null && student_score !== undefined) allVals.push(Number(student_score));
  if (!allVals.length) return '';

  const minVal = Math.max(12, Math.floor((Math.min(...allVals) - 0.8) * 2) / 2);
  const maxVal = Math.min(30.4, Math.ceil((Math.max(...allVals) + 0.8) * 2) / 2);
  const pad = { top: 22, right: 44, bottom: 32, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xForYear = (yr) => {
    const idx = years.indexOf(Number(yr));
    const pos = idx >= 0 ? idx : 0;
    return pad.left + (pos / Math.max(years.length - 1, 1)) * plotW;
  };
  const yForVal = (v) => pad.top + ((maxVal - v) / Math.max(maxVal - minVal, 0.5)) * plotH;

  let gridSvg = '';
  for (let t = 0; t <= 4; t++) {
    const v = minVal + ((maxVal - minVal) * t) / 4;
    const y = yForVal(v);
    gridSvg += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-dasharray="3 3"/>
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--color-text-muted)" class="tabular">${v.toFixed(1)}</text>
    `;
  }

  const xLabels = years.map((yr) => `
    <text x="${xForYear(yr).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${yr === forecastYear ? '700' : '600'}" fill="${yr === forecastYear ? 'var(--color-accent)' : 'var(--color-text-muted)'}">${yr}${yr === forecastYear ? '*' : ''}</text>
  `).join('');

  let seriesSvg = '';
  const legendItems = [];

  majors.forEach((m, idx) => {
    const color = palette[idx % palette.length];
    const labelName = `${m.university_short_name || m.university_code || ''} · ${m.major_name || m.name || m.major_id}`;
    legendItems.push({ color, label: labelName });

    let actualPts = [];
    let predVal = m.predicted_2027;
    if (Array.isArray(m.cutoff_series) && m.cutoff_series.length === years.length) {
      years.slice(0, -1).forEach((yr, i) => {
        const val = m.cutoff_series[i];
        if (val !== null && val !== undefined) {
          actualPts.push({ x: xForYear(yr), y: yForVal(Number(val)), year: yr, val: Number(val) });
        }
      });
      if (predVal === null || predVal === undefined) {
        predVal = m.cutoff_series[m.cutoff_series.length - 1];
      }
    } else {
      const hist = [...(m.history || [])].sort((a, b) => a.year - b.year);
      actualPts = hist.map((h) => ({ x: xForYear(h.year), y: yForVal(Number(h.cutoff)), year: Number(h.year), val: Number(h.cutoff) }));
    }

    const path = actualPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    seriesSvg += `<path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    actualPts.forEach((p) => {
      seriesSvg += `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.9" fill="${color}" stroke="var(--color-bg-surface)" stroke-width="1.8">
          <title>${escapeHtml(labelName)} (${p.year}): ${fmtScore(p.val)}</title>
        </circle>
      `;
    });

    if (predVal !== null && predVal !== undefined && actualPts.length) {
      const last = actualPts[actualPts.length - 1];
      const xPred = xForYear(forecastYear);
      const yPred = yForVal(Number(predVal));
      seriesSvg += `
        <line x1="${last.x.toFixed(1)}" y1="${last.y.toFixed(1)}" x2="${xPred.toFixed(1)}" y2="${yPred.toFixed(1)}" stroke="${color}" stroke-width="2.3" stroke-dasharray="6 4"/>
        <circle cx="${xPred.toFixed(1)}" cy="${yPred.toFixed(1)}" r="4.8" fill="${color}" stroke="var(--color-bg-surface)" stroke-width="2">
          <title>${escapeHtml(labelName)} (Dự đoán 2027): ${fmtScore(predVal)}</title>
        </circle>
        <text x="${(xPred + 7).toFixed(1)}" y="${(yPred + 4).toFixed(1)}" font-size="10.5" font-weight="700" fill="${color}" class="tabular">${fmtScore(predVal)}</text>
      `;
    }
  });

  let studentLine = '';
  if (student_score !== null && student_score !== undefined) {
    const ys = yForVal(Number(student_score));
    studentLine = `
      <line x1="${pad.left}" y1="${ys.toFixed(1)}" x2="${width - pad.right}" y2="${ys.toFixed(1)}" stroke="#10B981" stroke-width="1.8" stroke-dasharray="4 4"/>
      <text x="${pad.left + 6}" y="${Math.max(14, ys - 6).toFixed(1)}" font-size="10.5" font-weight="700" fill="#10B981" class="tabular">Điểm của bạn: ${fmtScore(student_score)}</text>
    `;
  }

  return `
    <div class="chart-container">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ so sánh điểm chuẩn 2022–2027">
        ${gridSvg}
        ${xLabels}
        ${seriesSvg}
        ${studentLine}
      </svg>
      <div class="chart-legend">
        ${legendItems.map((l) => `<span class="legend-item"><span class="legend-swatch" style="background:${l.color};"></span>${escapeHtml(l.label)}</span>`).join('')}
      </div>
    </div>
  `;
}

/**
 * 3. National Score Distribution Bell Curve (2026 THPT Bộ GD&ĐT) highlighting student score & Top X.X%
 */
export function renderScoreDistributionChart({
  mean = 19.41,
  std = 3.65,
  candidate_count = null,
  top_30_count = null,
  student_score = 25.5,
  top_percent = 5.5,
  exam_block = 'A00',
  width = 480,
  height = 175,
} = {}) {
  const minX = 10;
  const maxX = 30;
  const pad = { top: 26, right: 18, bottom: 28, left: 18 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const gaussian = (x) => Math.exp(-0.5 * Math.pow((x - mean) / Math.max(std, 0.5), 2));
  const xToPx = (x) => pad.left + ((x - minX) / (maxX - minX)) * plotW;
  const yToPx = (g) => pad.top + (1 - g) * plotH;

  const steps = 64;
  const allPts = [];
  const topPts = [];
  const clampedScore = Math.max(minX, Math.min(maxX, Number(student_score)));

  for (let i = 0; i <= steps; i++) {
    const x = minX + ((maxX - minX) * i) / steps;
    const g = gaussian(x);
    allPts.push({ x: xToPx(x), y: yToPx(g), score: x });
    if (x >= clampedScore) {
      topPts.push({ x: xToPx(x), y: yToPx(g) });
    }
  }

  const baseY = pad.top + plotH;
  const curvePath = allPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const fullAreaPath = `${curvePath} L${allPts[allPts.length - 1].x.toFixed(1)},${baseY} L${allPts[0].x.toFixed(1)},${baseY} Z`;

  const sx = xToPx(clampedScore);
  const sy = yToPx(gaussian(clampedScore));
  let tailPath = '';
  if (topPts.length > 0) {
    tailPath = `M${sx.toFixed(1)},${baseY} L${sx.toFixed(1)},${sy.toFixed(1)} `
      + topPts.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
      + ` L${xToPx(maxX).toFixed(1)},${baseY} Z`;
  }

  const ticks = [10, 14, 18, 22, 26, 30];
  const tickSvg = ticks.map((t) => {
    const tx = xToPx(t);
    return `
      <line x1="${tx.toFixed(1)}" y1="${baseY}" x2="${tx.toFixed(1)}" y2="${baseY + 4}" stroke="var(--color-border-strong)"/>
      <text x="${tx.toFixed(1)}" y="${height - 8}" text-anchor="middle" font-size="10.5" fill="var(--color-text-muted)" class="tabular">${t}</text>
    `;
  }).join('');

  const labelX = Math.min(width - 135, Math.max(pad.left + 4, sx - 64));

  return `
    <div class="chart-container">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Phổ điểm THPT 2026 toàn quốc khối ${escapeHtml(exam_block)}">
        <defs>
          <linearGradient id="distBaseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C8102E" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#C8102E" stop-opacity="0.02"/>
          </linearGradient>
          <linearGradient id="distTopGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#991B1B" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#991B1B" stop-opacity="0.12"/>
          </linearGradient>
        </defs>
        <path d="${fullAreaPath}" fill="url(#distBaseGrad)"/>
        ${tailPath ? `<path d="${tailPath}" fill="url(#distTopGrad)"/>` : ''}
        <path d="${curvePath}" fill="none" stroke="var(--color-primary)" stroke-width="2.2"/>
        <line x1="${pad.left}" y1="${baseY}" x2="${width - pad.right}" y2="${baseY}" stroke="var(--color-border-strong)"/>
        <line x1="${sx.toFixed(1)}" y1="${pad.top - 2}" x2="${sx.toFixed(1)}" y2="${baseY}" stroke="var(--color-accent)" stroke-width="2" stroke-dasharray="4 3"/>
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4.5" fill="var(--color-accent)" stroke="var(--color-bg-surface)" stroke-width="2"/>
        <rect x="${labelX.toFixed(1)}" y="3" width="132" height="20" rx="6" fill="var(--color-accent)"/>
        <text x="${(labelX + 66).toFixed(1)}" y="16.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFFFFF" class="tabular">${fmtScore(clampedScore)} đ · Top ${Number(top_percent).toFixed(1)}%</text>
        ${tickSvg}
      </svg>
      <div class="chart-legend">
        <span class="legend-item">Phổ điểm THPT 2026 · Khối <strong>${escapeHtml(exam_block)}</strong></span>
        ${candidate_count ? `<span class="legend-item"><strong class="tabular">${fmtInt(candidate_count)}</strong> thí sinh</span>` : ''}
        <span class="legend-item">TB: <strong class="tabular">${fmtScore(mean)}đ</strong> · ĐLC: <strong class="tabular">${fmtScore(std)}</strong></span>
        ${top_30_count !== null && top_30_count !== undefined && Number(top_30_count) > 0 ? `<span class="legend-item">Điểm 30/30: <strong class="tabular">${fmtInt(top_30_count)}</strong></span>` : ''}
      </div>
    </div>
  `;
}

/**
 * 4. 6-Axis Holland RIASEC Radar Chart
 */
export function renderRiasecRadarChart(riasecScores = {}, size = 320) {
  const dims = ['R', 'I', 'A', 'S', 'E', 'C'];
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.32;

  const angleFor = (idx) => (-Math.PI / 2) + (idx * 2 * Math.PI) / dims.length;
  const ptFor = (idx, ratio) => ({
    x: cx + Math.cos(angleFor(idx)) * maxR * ratio,
    y: cy + Math.sin(angleFor(idx)) * maxR * ratio,
  });

  const rings = [0.25, 0.5, 0.75, 1.0];
  const ringsSvg = rings.map((r) => {
    const pts = dims.map((_, i) => {
      const p = ptFor(i, r);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--chart-grid)" stroke-width="1"/>`;
  }).join('');

  const spokesSvg = dims.map((d, i) => {
    const end = ptFor(i, 1.0);
    const lbl = ptFor(i, 1.28);
    const val = Math.round(Number(riasecScores[d] ?? 0));
    const anchor = Math.abs(lbl.x - cx) < 10 ? 'middle' : (lbl.x > cx ? 'start' : 'end');
    return `
      <line x1="${cx}" y1="${cy}" x2="${end.x.toFixed(1)}" y2="${end.y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1"/>
      <text x="${lbl.x.toFixed(1)}" y="${(lbl.y - 2).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="var(--color-secondary)">${RIASEC_LABELS[d]}</text>
      <text x="${lbl.x.toFixed(1)}" y="${(lbl.y + 12).toFixed(1)}" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="var(--color-accent)" class="tabular">${val}%</text>
    `;
  }).join('');

  const dataPts = dims.map((d, i) => {
    const ratio = Math.max(0.08, Math.min(1, Number(riasecScores[d] ?? 0) / 100));
    return ptFor(i, ratio);
  });
  const polyPoints = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const verticesSvg = dataPts.map((p, i) => `
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="var(--color-primary)" stroke="var(--color-bg-surface)" stroke-width="1.8">
      <title>${RIASEC_LABELS[dims[i]]}: ${Math.round(Number(riasecScores[dims[i]] ?? 0))}%</title>
    </circle>
  `).join('');

  return `
    <div class="chart-container" style="max-width:${size}px;margin:0 auto;">
      <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Biểu đồ Radar Holland RIASEC 6 trục">
        ${ringsSvg}
        ${spokesSvg}
        <polygon points="${polyPoints}" fill="rgba(200, 16, 46, 0.20)" stroke="var(--color-primary)" stroke-width="2.4" stroke-linejoin="round"/>
        ${verticesSvg}
      </svg>
    </div>
  `;
}

/**
 * 5. Radial Semi-Circle Probability Gauge
 */
export function renderProbabilityGauge({
  probability_pct = 50,
  tier = null,
  tier_code = null,
  size = 156,
} = {}) {
  const pct = Math.max(0, Math.min(100, Number(probability_pct)));
  const code = getTierCode({ probability_pct: pct, tier_code });
  const label = getTierLabel({ probability_pct: pct, tier, tier_code: code });
  const color = code === 'HIGH' ? '#10B981' : code === 'MID' ? '#F59E0B' : '#EA580C';

  const r = 56;
  const cx = 78;
  const cy = 72;
  const circumference = Math.PI * r;
  const dashOffset = circumference * (1 - pct / 100);

  return `
    <div style="width:${size}px;margin:0 auto;text-align:center;">
      <svg viewBox="0 0 156 96" role="img" aria-label="Xác suất đỗ ${pct.toFixed(1)}%">
        <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="var(--color-border)" stroke-width="12" stroke-linecap="round"/>
        <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"
              stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"/>
        <text x="${cx}" y="${cy - 10}" text-anchor="middle" font-size="22" font-weight="800" fill="var(--color-secondary)" class="tabular">${pct.toFixed(1)}%</text>
        <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${color}">${escapeHtml(label)}</text>
      </svg>
    </div>
  `;
}
