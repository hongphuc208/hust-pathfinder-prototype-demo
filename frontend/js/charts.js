/**
 * HUST Pathfinder — Prototype v1 High-DPI Inline SVG Charts (2022–2026 Actuals + Admin Charts)
 * Zero external chart library dependencies.
 */

import { escapeHtml, fmtInt, fmtScore } from './utils.js';

const RIASEC_LABELS = {
  R: 'R · Kỹ thuật',
  I: 'I · Nghiên cứu',
  A: 'A · Nghệ thuật',
  S: 'S · Xã hội',
  E: 'E · Quản lý',
  C: 'C · Nghiệp vụ',
};

/**
 * 1. Single-Major Historical Cutoff Chart (2022–2026 only — NO 2027* or CI band).
 * Fixes Known Issue #8: legend swatch matches dashed line color (--chart-student)
 * and student score label dynamically avoids colliding with year data labels.
 */
export function renderCutoffTrendChart({
  history = [],
  student_score = null,
  width = 520,
  height = 240,
} = {}) {
  const sorted = [...history]
    .filter((h) => Number(h.year) >= 2022 && Number(h.year) <= 2026)
    .sort((a, b) => Number(a.year) - Number(b.year));

  if (!sorted.length) {
    return '<div class="sub-well">Chưa có dữ liệu lịch sử điểm chuẩn 2022–2026.</div>';
  }

  const years = sorted.map((h) => Number(h.year));
  const values = sorted.map((h) => Number(h.cutoff));
  const hasStudent = student_score !== null && student_score !== undefined && !Number.isNaN(Number(student_score));
  if (hasStudent) values.push(Number(student_score));

  const minVal = Math.max(12, Math.floor((Math.min(...values) - 0.9) * 2) / 2);
  const maxVal = Math.min(30.4, Math.ceil((Math.max(...values) + 0.9) * 2) / 2);
  const pad = { top: 28, right: 34, bottom: 32, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xForIdx = (i) => pad.left + (i / Math.max(years.length - 1, 1)) * plotW;
  const yForVal = (v) => pad.top + ((maxVal - v) / Math.max(maxVal - minVal, 0.5)) * plotH;

  // Grid lines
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

  // X-axis year labels
  const xLabelsSvg = years.map((yr, i) => `
    <text x="${xForIdx(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${yr === 2026 ? '800' : '600'}" fill="${yr === 2026 ? 'var(--color-primary)' : 'var(--color-text-muted)'}">${yr}</text>
  `).join('');

  // Actual line & points
  const actualPts = sorted.map((h, i) => ({
    x: xForIdx(i),
    y: yForVal(Number(h.cutoff)),
    year: Number(h.year),
    val: Number(h.cutoff),
  }));
  const actualPath = actualPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  // Student score horizontal reference line with anti-overlap badge placement
  let studentSvg = '';
  if (hasStudent) {
    const s = Number(student_score);
    const ys = yForVal(s);
    const badgeW = 114;
    const badgeH = 18;
    // Try right side first, then left side, and check collision against year point labels (y - 9)
    const collides = (bx, by) => actualPts.some((p) => {
      const lblX = p.x;
      const lblY = p.y - 10;
      const hOverlap = lblX > bx - 24 && lblX < bx + badgeW + 24;
      const vOverlap = Math.abs(lblY - (by + badgeH / 2)) < 16;
      return hOverlap && vOverlap;
    });

    const rightX = width - pad.right - badgeW;
    const leftX = pad.left + 4;
    const candidateYs = [
      ys - badgeH - 4,
      ys + 5,
      ys - badgeH - 18,
      ys + 18,
    ].map((cy) => Math.max(4, Math.min(pad.top + plotH - badgeH - 2, cy)));

    let chosenX = rightX;
    let chosenY = candidateYs[0];
    outer: for (const cy of candidateYs) {
      for (const cx of [rightX, leftX]) {
        if (!collides(cx, cy)) {
          chosenX = cx;
          chosenY = cy;
          break outer;
        }
      }
    }

    studentSvg = `
      <line x1="${pad.left}" y1="${ys.toFixed(1)}" x2="${width - pad.right}" y2="${ys.toFixed(1)}" stroke="var(--chart-student)" stroke-width="2" stroke-dasharray="5 4"/>
      <rect x="${chosenX.toFixed(1)}" y="${chosenY.toFixed(1)}" width="${badgeW}" height="${badgeH}" rx="5" fill="var(--chart-student)"/>
      <text x="${(chosenX + badgeW / 2).toFixed(1)}" y="${(chosenY + 12.5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFFFFF" class="tabular">Điểm bạn: ${fmtScore(s)}</text>
    `;
  }

  const dotsSvg = actualPts.map((p) => `
    <g>
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.year === 2026 ? 5 : 4.2}" fill="var(--color-primary)" stroke="var(--color-bg-surface)" stroke-width="2">
        <title>Năm ${p.year}: ${fmtScore(p.val)} điểm</title>
      </circle>
      <text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="${p.year === 2026 ? '800' : '700'}" fill="var(--color-secondary)" class="tabular">${fmtScore(p.val)}</text>
    </g>
  `).join('');

  return `
    <div class="chart-container">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ điểm chuẩn thực tế 2022–2026">
        ${gridSvg}
        ${xLabelsSvg}
        <path d="${actualPath}" fill="none" stroke="var(--color-primary)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
        ${dotsSvg}
        ${studentSvg}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:var(--color-primary);"></span>Điểm chuẩn thực tế 2022–2026</span>
        ${hasStudent ? '<span class="legend-item"><span class="legend-swatch" style="background:var(--chart-student);"></span>Mức điểm của bạn</span>' : ''}
      </div>
    </div>
  `;
}

/**
 * 2. Overlaid Multi-Major Comparison Chart (2–3 HUST Majors across 2022–2026 ONLY).
 * Fixes Known Issue #9: high-contrast 3-line palette (#dc2626, #f59e0b, var(--chart-series-3))
 * and vertical anti-overlap offset for close 2026 end labels.
 */
export function renderMultiMajorTrendChart({
  years = [2022, 2023, 2024, 2025, 2026],
  majors = [],
  student_score = null,
  width = 680,
  height = 265,
} = {}) {
  if (!majors.length) return '';

  const palette = ['#dc2626', '#f59e0b', 'var(--chart-series-3)'];
  const actualYears = years.filter((y) => Number(y) <= 2026);
  const allVals = [];
  majors.forEach((m) => {
    const series = Array.isArray(m.cutoff_series) && m.cutoff_series.length
      ? m.cutoff_series.slice(0, actualYears.length)
      : (m.history || []).filter((h) => Number(h.year) <= 2026).map((h) => Number(h.cutoff));
    series.forEach((v) => {
      if (v !== null && v !== undefined) allVals.push(Number(v));
    });
  });
  const hasStudent = student_score !== null && student_score !== undefined && !Number.isNaN(Number(student_score));
  if (hasStudent) allVals.push(Number(student_score));
  if (!allVals.length) return '';

  const minVal = Math.max(12, Math.floor((Math.min(...allVals) - 0.8) * 2) / 2);
  const maxVal = Math.min(30.4, Math.ceil((Math.max(...allVals) + 0.8) * 2) / 2);
  const pad = { top: 24, right: 64, bottom: 32, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xForYear = (yr) => {
    const idx = actualYears.indexOf(Number(yr));
    const pos = idx >= 0 ? idx : 0;
    return pad.left + (pos / Math.max(actualYears.length - 1, 1)) * plotW;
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

  const xLabels = actualYears.map((yr) => `
    <text x="${xForYear(yr).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${yr === 2026 ? '800' : '600'}" fill="${yr === 2026 ? 'var(--color-primary)' : 'var(--color-text-muted)'}">${yr}</text>
  `).join('');

  // Collect end labels first to apply vertical anti-overlap offset if < 0.35 apart
  const endLabels = [];
  let seriesSvg = '';
  const legendItems = [];

  majors.forEach((m, idx) => {
    const color = palette[idx % palette.length];
    const shortTag = m.short_code || m.major_id;
    const labelName = `${shortTag} · ${m.major_name || m.name || ''}`;
    legendItems.push({ color, label: labelName });

    let actualPts = [];
    if (Array.isArray(m.cutoff_series) && m.cutoff_series.length >= actualYears.length) {
      actualYears.forEach((yr, i) => {
        const val = m.cutoff_series[i];
        if (val !== null && val !== undefined) {
          actualPts.push({ x: xForYear(yr), y: yForVal(Number(val)), year: yr, val: Number(val) });
        }
      });
    } else {
      actualPts = [...(m.history || [])]
        .filter((h) => Number(h.year) <= 2026)
        .sort((a, b) => Number(a.year) - Number(b.year))
        .map((h) => ({ x: xForYear(h.year), y: yForVal(Number(h.cutoff)), year: Number(h.year), val: Number(h.cutoff) }));
    }

    const path = actualPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    seriesSvg += `<path d="${path}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    actualPts.forEach((p) => {
      seriesSvg += `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.year === 2026 ? 4.8 : 3.9}" fill="${color}" stroke="var(--color-bg-surface)" stroke-width="1.8">
          <title>${escapeHtml(labelName)} (${p.year}): ${fmtScore(p.val)}</title>
        </circle>
      `;
    });

    if (actualPts.length) {
      const last = actualPts[actualPts.length - 1];
      endLabels.push({ x: last.x + 8, y: last.y + 4, rawVal: last.val, color, text: `${shortTag}: ${fmtScore(last.val)}` });
    }
  });

  // Sort end labels by Y and push apart if closer than 14px
  endLabels.sort((a, b) => a.y - b.y);
  for (let i = 1; i < endLabels.length; i++) {
    if (endLabels[i].y - endLabels[i - 1].y < 14) {
      const mid = (endLabels[i].y + endLabels[i - 1].y) / 2;
      endLabels[i - 1].y = mid - 8;
      endLabels[i].y = mid + 8;
    }
  }
  const endLabelsSvg = endLabels.map((l) => `
    <text x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}" font-size="10.2" font-weight="700" fill="${l.color}" class="tabular">${escapeHtml(l.text)}</text>
  `).join('');

  let studentLine = '';
  if (hasStudent) {
    const ys = yForVal(Number(student_score));
    studentLine = `
      <line x1="${pad.left}" y1="${ys.toFixed(1)}" x2="${width - pad.right}" y2="${ys.toFixed(1)}" stroke="var(--chart-student)" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="${pad.left + 6}" y="${Math.max(14, ys - 6).toFixed(1)}" font-size="10.5" font-weight="700" fill="var(--chart-student)" class="tabular">Điểm của bạn: ${fmtScore(student_score)}</text>
    `;
  }

  return `
    <div class="chart-container">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ so sánh điểm chuẩn 2022–2026">
        ${gridSvg}
        ${xLabels}
        ${seriesSvg}
        ${endLabelsSvg}
        ${studentLine}
      </svg>
      <div class="chart-legend">
        ${legendItems.map((l) => `<span class="legend-item"><span class="legend-swatch" style="background:${l.color};"></span>${escapeHtml(l.label)}</span>`).join('')}
        ${hasStudent ? '<span class="legend-item"><span class="legend-swatch" style="background:var(--chart-student);"></span>Điểm của bạn</span>' : ''}
      </div>
    </div>
  `;
}

/**
 * 3. 6-Axis Holland RIASEC Radar Chart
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
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="var(--color-accent)" stroke="var(--color-bg-surface)" stroke-width="1.8">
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
 * 4. Admin Bar Chart (C81): Top 6 HUST Majors Searched & Compared
 */
export function renderAdminBarChart(items = [], width = 520, height = 240) {
  if (!items.length) return '';
  const maxVal = Math.max(...items.map((x) => Number(x.count)), 100);
  const pad = { top: 28, right: 16, bottom: 42, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const stepW = plotW / items.length;
  const barW = Math.min(48, stepW * 0.62);

  let gridSvg = '';
  for (let t = 0; t <= 4; t++) {
    const v = Math.round((maxVal * t) / 4);
    const y = pad.top + plotH - (t / 4) * plotH;
    gridSvg += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-dasharray="3 3"/>
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--color-text-muted)" class="tabular">${fmtInt(v)}</text>
    `;
  }

  const barsSvg = items.map((item, idx) => {
    const cx = pad.left + idx * stepW + stepW / 2;
    const h = (Number(item.count) / maxVal) * plotH;
    const x = cx - barW / 2;
    const y = pad.top + plotH - h;
    return `
      <g>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, h).toFixed(1)}" rx="6" fill="${item.color || '#dc2626'}">
          <title>${escapeHtml(item.code)} — ${escapeHtml(item.name)}: ${fmtInt(item.count)} lượt</title>
        </rect>
        <text x="${cx.toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--color-secondary)" class="tabular">${fmtInt(item.count)}</text>
        <text x="${cx.toFixed(1)}" y="${height - 16}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--color-secondary)">${escapeHtml(item.code)}</text>
      </g>
    `;
  }).join('');

  return `
    <div class="chart-container">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ Top 6 ngành HUST được tra cứu nhiều nhất">
        ${gridSvg}
        ${barsSvg}
      </svg>
    </div>
  `;
}

/**
 * 5. Admin Topics Chart (C82): Top 5 AI Chatbot Topics (Donut + Horizontal Breakdown)
 */
export function renderAdminTopicsChart(topics = []) {
  if (!topics.length) return '';
  return `
    <div class="topic-list">
      ${topics.map((t) => `
        <div class="topic-row">
          <div class="topic-row-head">
            <span><strong>${escapeHtml(t.topic)}</strong></span>
            <span class="tabular" style="color:var(--color-text-muted);white-space:nowrap;">${fmtInt(t.count)} lượt · <strong>${Number(t.percent).toFixed(1)}%</strong></span>
          </div>
          <div class="topic-bar-track">
            <div class="topic-bar-fill" style="width:${Math.max(4, Math.min(100, Number(t.percent) * 3.1)).toFixed(1)}%;background:${escapeHtml(t.color || '#dc2626')};"></div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
