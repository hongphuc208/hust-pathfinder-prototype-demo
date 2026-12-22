/**
 * HUST Pathfinder — Browser-Side Data Adapter, Scoring, Comparison, Career & AI Advisor Engine
 * Preserves full 35-school JSON files intact; filters to HUST (BKA) at runtime via APP_CONFIG.DEMO_SCOPE.
 */

import { APP_CONFIG, computeMatchDelta, getMatchTier } from './config.js';
import {
  HUST_COMPARE_META,
  HUST_STARTER_PROMPTS,
  HUST_SUPPLEMENTARY_MAJORS,
  extractShortCode,
} from './hust_proto_data.js';

const RIASEC_ORDER = ['R', 'I', 'A', 'S', 'E', 'C'];
const HUST_SUPPORTED_METHODS = new Set(['THPT', 'TSA']);
const ALL_SUPPORTED_METHODS = new Set(['THPT', 'HSA', 'V-ACT', 'TSA', 'HOC_BA']);

export function normalizeVi(text) {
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

function clamp(val, low, high) {
  return Math.max(low, Math.min(high, val));
}

function roundN(val, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((Number(val) + Number.EPSILON * Math.sign(val || 1)) * factor) / factor;
}

// ---------------------------------------------------------------------------
// Store & Filtered Data Adapter (preserves full 35-school dataset on disk)
// ---------------------------------------------------------------------------

let storePromise = null;
let cachedStore = null;

function applyScopeFilter(rawUniversities) {
  if (APP_CONFIG.DEMO_SCOPE !== 'HUST_ONLY') {
    return rawUniversities;
  }
  const target = APP_CONFIG.TARGET_SCHOOL_CODE.toUpperCase();
  return rawUniversities
    .filter((u) => String(u.code || u.id).toUpperCase() === target)
    .map((uni) => {
      const existingIds = new Set((uni.majors || []).map((m) => m.major_id));
      const extras = HUST_SUPPLEMENTARY_MAJORS.filter((m) => !existingIds.has(m.major_id));
      return {
        ...uni,
        majors: [...(uni.majors || []), ...extras],
      };
    });
}

function buildStore(rawUniversities, examMetadata, careerAssessment) {
  const universities = applyScopeFilter(rawUniversities);
  const universitiesById = new Map();
  const majorsById = new Map();
  const majorsByShortCode = new Map();
  const allMajors = [];
  const majorSearchIndex = new Map();

  for (const uni of universities) {
    const uid = String(uni.id).toUpperCase();
    universitiesById.set(uid, uni);

    for (const major of uni.majors || []) {
      const shortCode = extractShortCode(major);
      const mid = String(major.major_id);
      const pair = [major, uni];
      majorsById.set(mid, pair);
      majorsById.set(mid.toUpperCase(), pair);
      majorsByShortCode.set(shortCode.toUpperCase(), pair);
      allMajors.push(pair);

      majorSearchIndex.set(
        mid,
        normalizeVi(
          [
            mid,
            shortCode,
            major.major_code || '',
            major.name || '',
            major.category || '',
            (major.career_paths || []).join(' '),
            HUST_COMPARE_META[shortCode]?.keyDifference || '',
          ].join(' ')
        )
      );
    }
  }

  const categories = [...new Set(allMajors.map(([m]) => m.category))].sort((a, b) => a.localeCompare(b, 'vi'));
  const examBlocksPresent = [...new Set(allMajors.flatMap(([m]) => m.exam_blocks || []))];

  return {
    rawUniversitiesCount: rawUniversities.length,
    universities,
    exam_metadata: examMetadata,
    career_assessment: careerAssessment,
    universitiesById,
    majorsById,
    majorsByShortCode,
    allMajors,
    majorSearchIndex,
    categories,
    examBlocksPresent,
    getUniversity(uniId) {
      return universitiesById.get(String(uniId || '').trim().toUpperCase()) || null;
    },
    getMajor(idOrCode) {
      const key = String(idOrCode || '').trim();
      if (!key) return null;
      return (
        majorsById.get(key) ||
        majorsById.get(key.toUpperCase()) ||
        majorsByShortCode.get(key.toUpperCase()) ||
        null
      );
    },
  };
}

export async function getActiveSchools() {
  const ds = await getStore();
  return ds.universities;
}

export async function getActiveMajors() {
  const ds = await getStore();
  return ds.allMajors.map(([major, uni]) => enrichMajor(major, uni));
}

export function setStaticData({ universities, exam_metadata, career_assessment }) {
  cachedStore = buildStore(universities, exam_metadata, career_assessment);
  storePromise = Promise.resolve(cachedStore);
  return cachedStore;
}

async function fetchJsonRelative(filename) {
  const url = new URL(`../data/${filename}`, import.meta.url);
  if (url.protocol === 'file:' && typeof process !== 'undefined' && process.versions?.node) {
    const fs = await import('node:fs/promises');
    const text = await fs.readFile(url, 'utf-8');
    return JSON.parse(text);
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Không thể tải dữ liệu tĩnh ${filename} (${res.status})`);
  }
  return res.json();
}

async function getStore() {
  if (cachedStore) return cachedStore;
  if (!storePromise) {
    storePromise = Promise.all([
      fetchJsonRelative('universities.json'),
      fetchJsonRelative('exam_metadata.json'),
      fetchJsonRelative('career_assessment.json'),
    ]).then(([universities, examMetadata, careerAssessment]) => {
      cachedStore = buildStore(universities, examMetadata, careerAssessment);
      return cachedStore;
    });
  }
  return storePromise;
}

// ---------------------------------------------------------------------------
// Major Enrichment (Canonical 2022–2026 Actuals + Match Delta)
// ---------------------------------------------------------------------------

function enrichMajor(major, uni, studentScore = null) {
  const history = [...(major.history || [])]
    .filter((h) => APP_CONFIG.DATA_YEARS.includes(Number(h.year)))
    .sort((a, b) => Number(a.year) - Number(b.year));
  const byYear = new Map(history.map((h) => [Number(h.year), h]));
  const cutoff2026 = byYear.has(2026)
    ? roundN(Number(byYear.get(2026).cutoff), 2)
    : roundN(Number(history[history.length - 1]?.cutoff ?? 25.0), 2);
  const cutoff2025 = byYear.has(2025)
    ? roundN(Number(byYear.get(2025).cutoff), 2)
    : cutoff2026;
  const quota2026 = byYear.has(2026)
    ? Math.trunc(Number(byYear.get(2026).quota ?? major.quota_2026 ?? 100))
    : Math.trunc(Number(major.quota_2026 ?? 100));

  const shortCode = extractShortCode(major);
  const hasScore = studentScore !== null && studentScore !== undefined && !Number.isNaN(Number(studentScore));
  const deltaObj = hasScore ? computeMatchDelta(studentScore, cutoff2026) : null;
  const tierObj = deltaObj ? getMatchTier(deltaObj.deltaNum) : null;

  return {
    major_id: major.major_id,
    short_code: shortCode,
    major_code: major.major_code,
    major_name: major.name,
    name: major.name,
    uni_id: uni.id,
    university_code: uni.code,
    university_name: uni.name,
    university_short_name: uni.short_name,
    city: uni.city,
    region: uni.region,
    website: uni.website || 'https://hust.edu.vn',
    data_source_2026: 'Đề án tuyển sinh ĐH Bách khoa Hà Nội (BKA / HUST) — Điểm chuẩn 2022–2026',
    cutoff_2026_provenance: major.cutoff_2026_provenance || 'calibrated_2026',
    category: major.category,
    exam_blocks: major.exam_blocks || ['A00', 'A01'],
    quota_2026: quota2026,
    tuition_m: Number(major.tuition_m),
    cutoff_2025: cutoff2025,
    cutoff_2026: cutoff2026,
    yoy_delta: roundN(cutoff2026 - cutoff2025, 2),
    history,
    dgtd_tsa_cutoff: major.dgtd_tsa_cutoff ?? null,
    holland_codes: major.holland_codes || [],
    career_paths: major.career_paths || [],
    avg_starting_salary_m: major.avg_starting_salary_m || '',
    demand_trend: major.demand_trend || '',
    has_roadmap: APP_CONFIG.ROADMAP_SUPPORTED_CODES.includes(shortCode),
    student_score: hasScore ? roundN(Number(studentScore), 2) : null,
    delta_2026: deltaObj ? deltaObj.deltaNum : null,
    delta_fixed: deltaObj ? deltaObj.deltaFixed : null,
    delta_label: deltaObj ? deltaObj.deltaLabel : null,
    match_tier: tierObj,
  };
}

// ---------------------------------------------------------------------------
// Score Conversion (HUST: THPT /30, TSA /100, IELTS 5.5–8.0+, MOET Taper 22.50)
// ---------------------------------------------------------------------------

function piecewiseLinearInterp(x, xs, ys, zeroOrigin = true) {
  if (x <= xs[0]) {
    if (zeroOrigin && xs[0] > 0) return x <= 0 ? 0.0 : (x / xs[0]) * ys[0];
    return ys[0];
  }
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    if (x0 <= x && x <= x1) {
      if (x1 === x0) return ys[i];
      return ys[i] + ((x - x0) / (x1 - x0)) * (ys[i + 1] - ys[i]);
    }
  }
  return ys[ys.length - 1];
}

function lookupIeltsBandHust(ieltsBand, examMetadata) {
  if (ieltsBand === null || ieltsBand === undefined || ieltsBand === '') return null;
  const bVal = Number(ieltsBand);
  if (Number.isNaN(bVal) || bVal <= 0) return null;
  const bands = examMetadata.conversion_curves.IELTS.bands;
  if (bVal < 5.5) {
    return {
      eligible: false,
      band: roundN(bVal, 1),
      label: bVal.toFixed(1),
      english_10: null,
      bonus_30: 0.0,
      note: 'Chứng chỉ IELTS cần đạt từ 5.5 trở lên theo bảng quy đổi tham khảo HUST.',
      no_double_counting_note: 'Chỉ quy đổi điểm Tiếng Anh HOẶC cộng điểm khuyến khích — không cộng lặp; tổng điểm cộng <= 3.0/30.',
    };
  }
  let matched = bands.find((b) => b.band >= 5.5) || bands[0];
  for (const row of bands) {
    if (row.band < 5.5) continue;
    if (bVal >= row.band) matched = row;
    else break;
  }
  const label = bVal >= 8.0 ? '8.0+' : matched.label;
  return {
    eligible: true,
    band: roundN(bVal, 1),
    label,
    english_10: Number(matched.english_10),
    bonus_30: Number(Math.min(1.5, matched.bonus_30)),
    note: matched.note,
    no_double_counting_note: 'Chỉ quy đổi điểm Tiếng Anh HOẶC cộng điểm khuyến khích — không cộng lặp; tổng điểm cộng <= 3.0/30.',
  };
}

function calculateMoetPriority(rawScore, regionCode = 'KV3', policyCode = 'NONE', ds) {
  const rules = ds.exam_metadata.priority_rules;
  const threshold = Number(rules.taper_threshold ?? 22.5);
  const maxScore = Number(rules.max_score ?? 30.0);
  const denom = Number(rules.taper_denominator ?? 7.5);
  const regions = rules.regions;
  const policies = rules.policy_groups;

  const rKey = String(regionCode || 'KV3').trim().toUpperCase();
  const pKey = String(policyCode || 'NONE').trim().toUpperCase();
  const regionBonus = Number((regions[rKey] || regions.KV3).bonus);
  const policyBonus = Number((policies[pKey] || policies.NONE).bonus);

  const baseScore = clamp(Number(rawScore), 0.0, maxScore);
  const rawBonus = roundN(regionBonus + policyBonus, 2);

  let taperRatio;
  let effectiveBonus;
  if (baseScore < threshold) {
    taperRatio = 1.0;
    effectiveBonus = roundN(rawBonus, 2);
  } else {
    taperRatio = Math.max(0.0, (maxScore - baseScore) / denom);
    effectiveBonus = roundN(taperRatio * rawBonus, 2);
  }

  const taperedLoss = roundN(Math.max(0.0, rawBonus - effectiveBonus), 2);
  const finalScore = roundN(Math.min(maxScore, baseScore + effectiveBonus), 2);

  return {
    region_code: regions[rKey] ? rKey : 'KV3',
    policy_code: policies[pKey] ? pKey : 'NONE',
    region_bonus: regionBonus,
    policy_bonus: policyBonus,
    raw_bonus: rawBonus,
    taper_ratio: roundN(taperRatio, 4),
    effective_bonus: effectiveBonus,
    tapered_loss: taperedLoss,
    final_score: finalScore,
    is_tapered: baseScore >= threshold && rawBonus > 0,
  };
}

function curveTo30(method, rawScore, curves) {
  const curve = curves[method];
  const s = clamp(Number(rawScore), Number(curve.scale_min ?? 0), Number(curve.scale_max));
  const xs = curve.anchors.map((a) => Number(a.raw));
  const ys = curve.anchors.map((a) => Number(a.thpt_30));
  return roundN(clamp(piecewiseLinearInterp(s, xs, ys, true), 0.0, 30.0), 2);
}

function score30ToCurve(method, score30, curves) {
  const curve = curves[method];
  const xs = curve.anchors.map((a) => Number(a.thpt_30));
  const ys = curve.anchors.map((a) => Number(a.raw));
  return roundN(clamp(piecewiseLinearInterp(clamp(Number(score30), 0, 30), xs, ys, true), 0, Number(curve.scale_max)), 2);
}

function convertScoreSync(
  {
    method = 'THPT',
    raw_score = 24.0,
    exam_block = 'A01',
    region_code = 'KV3',
    policy_code = 'NONE',
    ielts_band = null,
    subject_scores = null,
  } = {},
  ds
) {
  const curves = ds.exam_metadata.conversion_curves;
  const blocks = ds.exam_metadata.exam_blocks;
  const isHustOnly = APP_CONFIG.DEMO_SCOPE === 'HUST_ONLY';
  const allowed = isHustOnly ? HUST_SUPPORTED_METHODS : ALL_SUPPORTED_METHODS;

  let methodKey = String(method || 'THPT').trim().toUpperCase();
  if (!allowed.has(methodKey)) methodKey = 'THPT';

  let blockKey = String(exam_block || 'A01').trim().toUpperCase();
  if (!blocks[blockKey]) blockKey = 'A01';
  const subjects = blocks[blockKey].subjects;

  const ieltsInfo = lookupIeltsBandHust(ielts_band, ds.exam_metadata);
  let ieltsApplied = null;
  let effectiveRawInput = Number(raw_score);
  let convertedBase30;

  if (methodKey === 'THPT') {
    if (Array.isArray(subject_scores) && subject_scores.length === 3) {
      const cleanSubs = subject_scores.map((v) => clamp(Number(v), 0.0, 10.0));
      let replacedEnglish = false;
      let originalEnglish = null;
      let gain = 0.0;
      if (ieltsInfo && ieltsInfo.eligible && subjects.includes('Tiếng Anh')) {
        const engIdx = subjects.indexOf('Tiếng Anh');
        originalEnglish = cleanSubs[engIdx];
        if (Number(ieltsInfo.english_10) > cleanSubs[engIdx]) {
          gain = roundN(Number(ieltsInfo.english_10) - cleanSubs[engIdx], 2);
          cleanSubs[engIdx] = Number(ieltsInfo.english_10);
          replacedEnglish = true;
        }
      }
      effectiveRawInput = roundN(Math.min(30.0, cleanSubs[0] + cleanSubs[1] + cleanSubs[2]), 2);
      if (ieltsInfo) {
        ieltsApplied = {
          ...ieltsInfo,
          applied_to_english: replacedEnglish,
          original_english: originalEnglish,
          english_gain: gain,
          block_has_english: subjects.includes('Tiếng Anh'),
        };
      }
    } else {
      effectiveRawInput = roundN(clamp(effectiveRawInput, 0.0, 30.0), 2);
      if (ieltsInfo) {
        ieltsApplied = {
          ...ieltsInfo,
          applied_to_english: false,
          original_english: null,
          english_gain: 0.0,
          block_has_english: subjects.includes('Tiếng Anh'),
        };
      }
    }
    convertedBase30 = effectiveRawInput;
  } else {
    const scaleMax = Number(curves[methodKey].scale_max);
    effectiveRawInput = roundN(clamp(effectiveRawInput, 0.0, scaleMax), 2);
    convertedBase30 = curveTo30(methodKey, effectiveRawInput, curves);
    if (ieltsInfo) {
      ieltsApplied = {
        ...ieltsInfo,
        applied_to_english: false,
        original_english: null,
        english_gain: 0.0,
        block_has_english: subjects.includes('Tiếng Anh'),
      };
    }
  }

  const priority = calculateMoetPriority(convertedBase30, region_code, policy_code, ds);
  const equivalents = {
    thpt: roundN(convertedBase30, 2),
    tsa: methodKey === 'TSA' ? roundN(effectiveRawInput, 2) : score30ToCurve('TSA', convertedBase30, curves),
  };

  const parts = [];
  if (methodKey === 'THPT') {
    parts.push(`Tổng điểm 3 môn gốc (${blockKey}): ${convertedBase30.toFixed(2)}/30.`);
  } else {
    parts.push(`Điểm ĐGTD TSA Bách khoa (${effectiveRawInput}/100) quy đổi tham chiếu tương đương ${convertedBase30.toFixed(2)}/30 theo thang THPT.`);
  }

  if (ieltsApplied && ieltsApplied.eligible) {
    if (ieltsApplied.applied_to_english) {
      parts.push(
        `Đã quy đổi IELTS ${ieltsApplied.label} thành ${ieltsApplied.english_10.toFixed(1)} điểm Tiếng Anh (+${ieltsApplied.english_gain.toFixed(2)} đ so với điểm gốc ${ieltsApplied.original_english.toFixed(2)}). Không cộng lặp điểm khuyến khích (tổng điểm cộng <= 3.0/30).`
      );
    } else {
      parts.push(
        `Tham chiếu IELTS ${ieltsApplied.label}: chỉ quy đổi ${ieltsApplied.english_10.toFixed(1)} điểm Tiếng Anh HOẶC cộng điểm khuyến khích tối đa +${ieltsApplied.bonus_30.toFixed(2)} đ — không cộng lặp; tổng điểm cộng <= 3.0/30.`
      );
    }
  }

  if (priority.raw_bonus > 0) {
    if (priority.is_tapered) {
      parts.push(
        `Điểm ưu tiên gốc ${priority.raw_bonus.toFixed(2)} đ (${priority.region_code}/${priority.policy_code}) áp dụng công thức giảm tuyến tính từ mốc 22.50: ((30 - ${convertedBase30.toFixed(2)}) / 7.5) × ${priority.raw_bonus.toFixed(2)} = +${priority.effective_bonus.toFixed(2)} đ (giảm ${priority.tapered_loss.toFixed(2)} đ).`
      );
    } else {
      parts.push(`Điểm gốc dưới 22.50 nên giữ nguyên 100% ưu tiên +${priority.effective_bonus.toFixed(2)} đ (${priority.region_code}/${priority.policy_code}).`);
    }
  } else {
    parts.push('Không có điểm ưu tiên khu vực/đối tượng.');
  }
  parts.push(`Điểm xét tuyển tham khảo cuối cùng: ${priority.final_score.toFixed(2)}/30.`);

  return {
    method: methodKey,
    exam_block: blockKey,
    raw_score: effectiveRawInput,
    converted_base_30: convertedBase30,
    region_code: priority.region_code,
    policy_code: priority.policy_code,
    raw_bonus: priority.raw_bonus,
    taper_ratio: priority.taper_ratio,
    effective_bonus: priority.effective_bonus,
    tapered_loss: priority.tapered_loss,
    final_score: priority.final_score,
    equivalents,
    ielts_applied: ieltsApplied,
    explanation_vi: parts.join(' '),
  };
}

// ---------------------------------------------------------------------------
// HUST Lookup & Match Engine (#predict -> "Tra cứu & Gợi ý")
// ---------------------------------------------------------------------------

function predictHustSync(
  {
    score = APP_CONFIG.DEFAULT_SCORE,
    exam_block = APP_CONFIG.DEFAULT_BLOCK,
    q = '',
    category = null,
    max_tuition = null,
  } = {},
  ds
) {
  const studentScore = roundN(clamp(Number(score), 10.0, 30.0), 2);
  let blockKey = String(exam_block || APP_CONFIG.DEFAULT_BLOCK).trim().toUpperCase();
  if (!ds.exam_metadata.exam_blocks[blockKey]) blockKey = 'A01';

  const qNorm = normalizeVi(q);
  const qTokens = qNorm ? qNorm.split(' ').filter(Boolean) : [];
  const catNorm = category && !['', 'all', 'tat ca'].includes(normalizeVi(category)) ? normalizeVi(category) : '';

  const allPredictions = [];
  for (const [major, uni] of ds.allMajors) {
    if (blockKey && !(major.exam_blocks || []).includes(blockKey)) continue;
    if (catNorm && normalizeVi(major.category || '') !== catNorm) continue;
    if (max_tuition !== null && max_tuition !== undefined && Number(max_tuition) > 0 && Number(major.tuition_m || 0) > Number(max_tuition)) {
      continue;
    }
    if (qTokens.length) {
      const idxText = ds.majorSearchIndex.get(String(major.major_id)) || '';
      if (!qTokens.every((tok) => idxText.includes(tok))) continue;
    }
    allPredictions.push(enrichMajor(major, uni, studentScore));
  }

  // Sort closest to student's score first
  allPredictions.sort((a, b) => {
    const d1 = Math.abs(Number(a.delta_2026 ?? 0)) - Math.abs(Number(b.delta_2026 ?? 0));
    if (d1 !== 0) return d1;
    return Number(b.cutoff_2026) - Number(a.cutoff_2026);
  });

  const aboveCount = allPredictions.filter((m) => m.match_tier?.key === 'above').length;
  const nearCount = allPredictions.filter((m) => m.match_tier?.key === 'near').length;
  const belowCount = allPredictions.filter((m) => m.match_tier?.key === 'below').length;

  return {
    student_score: studentScore,
    exam_block: blockKey,
    total_hust_majors: ds.allMajors.length,
    categories: ds.categories,
    summary: {
      total: allPredictions.length,
      above_count: aboveCount,
      near_count: nearCount,
      below_count: belowCount,
    },
    predictions: allPredictions,
  };
}

// ---------------------------------------------------------------------------
// Holland RIASEC Career Assessment (HUST-Only)
// ---------------------------------------------------------------------------

function assessCareerSync({ answers = {}, score = null, exam_block = 'A01', max_tuition = null } = {}, ds) {
  const { questions, profiles } = ds.career_assessment;
  const ansUpper = {};
  for (const [k, v] of Object.entries(answers || {})) {
    ansUpper[String(k).trim().toUpperCase()] = Number(v);
  }

  const dimBuckets = { R: [], I: [], A: [], S: [], E: [], C: [] };
  questions.forEach((q, idx) => {
    const qid = String(q.id).toUpperCase();
    const dim = String(q.dimension).toUpperCase();
    const weight = Number(q.weight ?? 1.0);
    let val = null;
    for (const key of [qid, `Q${idx + 1}`, String(idx + 1)]) {
      if (key in ansUpper) {
        val = ansUpper[key];
        break;
      }
    }
    if (val === null || Number.isNaN(val)) val = 3.0;
    dimBuckets[dim].push([clamp(val, 1.0, 5.0), weight]);
  });

  const riasecScores = {};
  for (const dim of RIASEC_ORDER) {
    const items = dimBuckets[dim];
    const wSum = items.reduce((s, [, w]) => s + w, 0);
    const avg = items.length ? items.reduce((s, [v, w]) => s + v * w, 0) / Math.max(wSum, 1e-9) : 3.0;
    riasecScores[dim] = roundN(((avg - 1.0) / 4.0) * 100.0, 1);
  }

  const rankedDims = [...RIASEC_ORDER].sort((a, b) => {
    if (riasecScores[b] !== riasecScores[a]) return riasecScores[b] - riasecScores[a];
    return RIASEC_ORDER.indexOf(a) - RIASEC_ORDER.indexOf(b);
  });

  const topCodes = rankedDims.slice(0, 2);
  const top3Codes = rankedDims.slice(0, 3);
  const primaryProfile = profiles[topCodes[0]];
  const secondaryProfile = profiles[topCodes[1]];
  const primaryCats = new Set(primaryProfile.recommended_categories || []);
  const secondaryCats = new Set(secondaryProfile.recommended_categories || []);

  const scoredMajors = ds.allMajors.map(([major, uni]) => {
    const enriched = enrichMajor(major, uni, score);
    const mCodes = (major.holland_codes || []).map((c) => String(c).toUpperCase()).filter((c) => c in riasecScores);

    let hollandMatch = 50.0;
    if (mCodes.length) {
      const baseH = mCodes.length === 1
        ? riasecScores[mCodes[0]]
        : 0.65 * riasecScores[mCodes[0]] + 0.35 * riasecScores[mCodes[1]];
      let bonus = 0.0;
      if (mCodes[0] === topCodes[0]) bonus += 10.0;
      else if (topCodes.includes(mCodes[0])) bonus += 6.0;
      if (mCodes.length > 1 && top3Codes.includes(mCodes[1])) bonus += 4.0;
      if (primaryCats.has(major.category)) bonus += 6.0;
      else if (secondaryCats.has(major.category)) bonus += 3.0;
      hollandMatch = roundN(clamp(baseH * 0.88 + bonus, 10.0, 100.0), 1);
    }

    let scoreFit = 75.0;
    if (enriched.delta_2026 !== null) {
      const d = enriched.delta_2026;
      if (d >= 0) scoreFit = roundN(clamp(92 - Math.max(0, d - 2) * 3, 70, 98), 1);
      else scoreFit = roundN(clamp(82 + d * 14, 25, 82), 1);
    }

    let budgetFit = 100.0;
    if (max_tuition !== null && max_tuition !== undefined && Number(max_tuition) > 0 && Number(major.tuition_m) > Number(max_tuition)) {
      budgetFit = clamp(100 - ((Number(major.tuition_m) - Number(max_tuition)) / Number(max_tuition)) * 110, 20, 90);
    }

    const fitScore = roundN(clamp(0.55 * hollandMatch + 0.30 * scoreFit + 0.15 * budgetFit, 0, 100), 1);
    return {
      ...enriched,
      holland_match_pct: hollandMatch,
      career_fit_score: fitScore,
    };
  });

  scoredMajors.sort((a, b) => {
    if (b.career_fit_score !== a.career_fit_score) return b.career_fit_score - a.career_fit_score;
    return b.holland_match_pct - a.holland_match_pct;
  });

  return {
    riasec_scores: riasecScores,
    top_codes: topCodes,
    primary_profile: primaryProfile,
    secondary_profile: secondaryProfile,
    recommended_majors: scoredMajors.slice(0, 3),
  };
}

// ---------------------------------------------------------------------------
// Grounded HUST-Only AI Advisor (C41–C43, C12.2)
// ---------------------------------------------------------------------------

function extractScore(msgNorm) {
  let cleaned = msgNorm.replace(/ielts\s*\d(?:[.,]\d)?/g, ' ');
  cleaned = cleaned.replace(/\b20[12]\d\b/g, ' ');
  const m = cleaned.match(/\b(1[4-9]|2[0-9]|30)(?:[.,](\d{1,2}))?\b/);
  if (!m) return null;
  const val = Number(m[2] ? `${m[1]}.${m[2]}` : m[1]);
  return val >= 14.0 && val <= 30.0 ? roundN(val, 2) : null;
}

function advisorChatSync({ message = '', context = {} } = {}, ds) {
  const ctx = context || {};
  const msgNorm = normalizeVi(message);
  const blockMatch = msgNorm.match(/\b([ad]\d{2})\b/);
  const blockKey = (blockMatch ? blockMatch[1].toUpperCase() : String(ctx.exam_block || 'A01').toUpperCase());
  const effectiveScore = extractScore(msgNorm) ?? roundN(clamp(Number(ctx.score ?? APP_CONFIG.DEFAULT_SCORE), 10, 30), 2);
  const topHolland = Array.isArray(ctx.top_holland_codes) ? ctx.top_holland_codes.filter(Boolean) : [];
  const sourceFooter = `\n\n*${APP_CONFIG.DISCLAIMER_C12_2}.*`;

  // Intent 1: Distinguish IT1, IT2, IT-E10
  if ((msgNorm.includes('it1') && (msgNorm.includes('it2') || msgNorm.includes('it-e10'))) || msgNorm.includes('phan biet')) {
    const picks = ['IT1', 'IT2', 'IT-E10']
      .map((c) => ds.getMajor(c))
      .filter(Boolean)
      .map(([m, u]) => enrichMajor(m, u, effectiveScore));
    const reply =
      '### Phân biệt nhanh IT1, IT2 và IT-E10 tại HUST\n\n' +
      '- **IT1 — Khoa học Máy tính** *(Chuẩn 2026: **29.27 đ** · ~32 tr/năm)*: Thuần phần mềm, thuật toán, AI/ML, hệ thống phân tán và Backend/Cloud. Hợp nếu bạn thích code, tối ưu và bài toán dữ liệu.\n' +
      '- **IT2 — Kỹ thuật Máy tính** *(Tham chiếu 2026: **28.72 đ** · ~32 tr/năm)*: Lai **phần cứng – phần mềm** (thêm mạch số, vi xử lý, RTOS, FPGA/Verilog, IoT). Hợp nếu bạn thích bo mạch, firmware, robot & chip.\n' +
      '- **IT-E10 — KH Dữ liệu & Trí tuệ nhân tạo** *(Chuẩn 2026: **29.54 đ** · ~45 tr/năm)*: Hệ **Elitech giảng dạy bằng tiếng Anh**, chuyên sâu AI/ML nghiên cứu, dữ liệu lớn và trao đổi quốc tế.\n\n' +
      'Bạn có thể bấm nút **Xem lộ trình 4 năm** ở tab *Lộ trình 4 năm* để soi chi tiết từng môn học kỳ 1–8 của IT1 và IT2!' +
      sourceFooter;
    return {
      reply_markdown: reply,
      referenced_majors: picks,
      follow_up_prompts: HUST_STARTER_PROMPTS.filter((p) => !p.includes('Phân biệt')),
    };
  }

  // Intent 2: TSA & IELTS / Priority Taper
  if (['tsa', 'ielts', 'quy doi', 'uu tien', 'kv1', 'kv2', 'ut1', 'ut2', '22.5', '22,5'].some((k) => msgNorm.includes(k))) {
    const conv = convertScoreSync({ method: 'THPT', raw_score: effectiveScore, exam_block: blockKey }, ds);
    const reply =
      '### Quy đổi TSA, IELTS 5.5–8.0+ & Điểm ưu tiên tại HUST\n\n' +
      `- **THPT Thang 30 <-> ĐGTD TSA (/100)**: Với mức **\`${effectiveScore.toFixed(2)}/30\`**, điểm TSA tham chiếu tương đương khoảng **\`${conv.equivalents.tsa.toFixed(2)}/100\`**.\n` +
      '- **Chứng chỉ IELTS (5.5 – 8.0+)**: Chỉ dùng để **quy đổi điểm môn Tiếng Anh** *(VD: 5.5→8.5, 6.0→9.0, 6.5→9.5, 7.0+→10.0)* **HOẶC** cộng điểm khuyến khích — **không cộng lặp**; tổng điểm cộng tối đa `<= 3.0/30`.\n' +
      '- **Ưu tiên KV/ĐT giảm dần từ 22.50**: Từ mức điểm gốc `>= 22.50`, áp dụng công thức:\n' +
      '  `Ưu_tiên_thực_nhận = ((30 - Điểm_gốc) / 7.5) × Tổng_ưu_tiên`.\n\n' +
      'Mở tab **Quy đổi điểm** để tính chi tiết từng bước và đẩy thẳng điểm sang trang gợi ý ngành HUST.' +
      sourceFooter;
    return {
      reply_markdown: reply,
      referenced_majors: [],
      follow_up_prompts: [
        `Điểm ${blockKey} ${effectiveScore.toFixed(2)} hợp với ngành HUST nào?`,
        'Phân biệt nhanh IT1, IT2 và IT-E10 tại HUST',
        'Học phí và cơ hội học bổng tại Bách khoa?',
      ],
    };
  }

  // Intent 3: Tuition & Scholarships
  if (['hoc phi', 'hoc bong', 'chi phi', 'elitech', 'mien giam'].some((k) => msgNorm.includes(k))) {
    const picks = ['IT1', 'IT-E10', 'ET1', 'EM-E14']
      .map((c) => ds.getMajor(c))
      .filter(Boolean)
      .map(([m, u]) => enrichMajor(m, u, effectiveScore));
    const reply =
      '### Học phí & Cơ hội học bổng tham khảo tại HUST\n\n' +
      '- **Chương trình Chuẩn (IT1, IT2, ET1, EE1, EE2, ME1, EM2)**: Khoảng **`26 – 32 triệu đồng/năm`** tùy nhóm ngành.\n' +
      '- **Chương trình Tiên tiến / Elitech (IT-E10, EM-E14)**: Khoảng **`38 – 45 triệu đồng/năm`**, giảng dạy tăng cường bằng tiếng Anh và học sâu cùng lab doanh nghiệp.\n' +
      '- **Cơ hội học bổng**:\n' +
      '  - Học bổng Khuyến khích học tập (KKHT) HUST theo GPA & điểm rèn luyện từng kỳ (tới 100–120% học phí).\n' +
      '  - Học bổng doanh nghiệp đồng hành (Viettel, Samsung, FPT, VNG, Renesas, Bosch, Siemens...).\n' +
      '  - Học bổng tài năng / trao đổi quốc tế và hỗ trợ chứng chỉ nghề nghiệp (AWS, Altium, Linux, Google).' +
      sourceFooter;
    return {
      reply_markdown: reply,
      referenced_majors: picks,
      follow_up_prompts: [
        'Phân biệt nhanh IT1, IT2 và IT-E10 tại HUST',
        `Điểm ${blockKey} ${effectiveScore.toFixed(2)} hợp với ngành HUST nào?`,
        'Quy đổi TSA & cộng điểm IELTS 5.5–8.0+ ra sao?',
      ],
    };
  }

  // Default: Score-based HUST Major Suggestions (NO 2027, NO probability %)
  const pred = predictHustSync({ score: effectiveScore, exam_block: blockKey }, ds);
  const topList = pred.predictions.slice(0, 5);
  const lines = [
    `### Gợi ý ngành HUST phù hợp với mức \`${effectiveScore.toFixed(2)} đ\` (Khối \`${blockKey}\`)\n`,
    `Đối chiếu trực tiếp với điểm chuẩn thực tế 2026 tại ĐHBK Hà Nội: **${pred.summary.above_count} Cao hơn chuẩn** · **${pred.summary.near_count} Xấp xỉ chuẩn** · **${pred.summary.below_count} Dưới chuẩn**` +
      (topHolland.length ? ` (mã Holland hiện tại: **\`${topHolland.slice(0, 2).join('-')}\`**)` : '') +
      '.\n',
  ];
  topList.forEach((m, idx) => {
    lines.push(
      `${idx + 1}. **${m.major_name}** (\`${m.short_code}\`) — Chuẩn 2026: **\`${m.cutoff_2026.toFixed(2)} đ\`** · Chênh lệch: **\`${m.delta_label}\`** (*${m.match_tier.label}*) · Học phí: \`${m.tuition_m.toFixed(1)} tr/năm\``
    );
  });
  lines.push(
    '\nNếu muốn được Ban Tuyển sinh HUST hoặc Mentor khóa trên tư vấn sâu hơn, hãy điền nhanh **Form đăng ký tư vấn 1-Click** ngay cột bên phải!'
  );
  return {
    reply_markdown: lines.join('\n') + sourceFooter,
    referenced_majors: topList,
    follow_up_prompts: [
      'Phân biệt nhanh IT1, IT2 và IT-E10 tại HUST',
      'Quy đổi TSA & cộng điểm IELTS 5.5–8.0+ ra sao?',
      'Học phí và cơ hội học bổng tại Bách khoa?',
    ],
  };
}

// ---------------------------------------------------------------------------
// Public Engine API
// ---------------------------------------------------------------------------

export const localEngine = {
  async getHealth() {
    const ds = await getStore();
    return {
      status: 'ok',
      scope: APP_CONFIG.DEMO_SCOPE,
      school_code: APP_CONFIG.TARGET_SCHOOL_CODE,
      universities_count: ds.universities.length,
      majors_count: ds.allMajors.length,
      badge: APP_CONFIG.APP_BADGE,
      mode: 'static',
    };
  },

  async getMetadata() {
    const ds = await getStore();
    const meta = ds.exam_metadata;
    return {
      scope: APP_CONFIG.DEMO_SCOPE,
      school_code: APP_CONFIG.TARGET_SCHOOL_CODE,
      exam_blocks: meta.exam_blocks,
      exam_blocks_present: ds.examBlocksPresent,
      priority_rules: meta.priority_rules,
      conversion_curves: meta.conversion_curves,
      categories: ds.categories,
      stats: {
        universities_count: ds.universities.length,
        majors_count: ds.allMajors.length,
      },
    };
  },

  async getUniversities(params = {}) {
    const ds = await getStore();
    const sScore = params.student_score !== null && params.student_score !== undefined ? Number(params.student_score) : null;
    const majors = ds.allMajors.map(([m, u]) => enrichMajor(m, u, sScore));
    return {
      total_universities: ds.universities.length,
      total_majors: majors.length,
      universities: ds.universities.map(({ majors: _omit, ...rest }) => ({ ...rest, majors })),
      majors,
    };
  },

  async getUniversity(uniId) {
    const ds = await getStore();
    const uni = ds.getUniversity(uniId || APP_CONFIG.TARGET_SCHOOL_CODE);
    if (!uni) throw new Error('Không tìm thấy dữ liệu trường HUST.');
    const majors = (uni.majors || []).map((m) => enrichMajor(m, uni));
    const { majors: _omit, ...rest } = uni;
    return { ...rest, majors_count: majors.length, majors };
  },

  async getMajorDetail(majorId, { student_score = null } = {}) {
    const ds = await getStore();
    const pair = ds.getMajor(majorId);
    if (!pair) throw new Error(`Không tìm thấy ngành với mã '${majorId}'.`);
    const [major, uni] = pair;
    const sScore = student_score !== null && student_score !== undefined ? Number(student_score) : null;
    const enriched = enrichMajor(major, uni, sScore);

    // Similar HUST majors only
    const alternatives = ds.allMajors
      .filter(([m]) => m.major_id !== major.major_id)
      .map(([m, u]) => enrichMajor(m, u, sScore))
      .sort((a, b) => {
        const sameCatA = a.category === major.category ? 0 : 1;
        const sameCatB = b.category === major.category ? 0 : 1;
        if (sameCatA !== sameCatB) return sameCatA - sameCatB;
        return Math.abs(a.cutoff_2026 - enriched.cutoff_2026) - Math.abs(b.cutoff_2026 - enriched.cutoff_2026);
      })
      .slice(0, 4);

    const { majors: _omit, ...uniSummary } = uni;
    return {
      ...enriched,
      university: uniSummary,
      alternatives,
    };
  },

  async convertScore(body) {
    const ds = await getStore();
    return convertScoreSync(body, ds);
  },

  async predict(body) {
    const ds = await getStore();
    return predictHustSync(body, ds);
  },

  async getCareerQuestions() {
    const ds = await getStore();
    const ca = ds.career_assessment;
    return {
      assessment_name: ca.assessment_name || 'Trắc nghiệm Holland RIASEC — HUST Pathfinder',
      version: ca.version || '2027.1',
      scale: ca.scale,
      questions: ca.questions,
    };
  },

  async assessCareer(body) {
    const ds = await getStore();
    return assessCareerSync(body, ds);
  },

  async compareMajors(body) {
    const ds = await getStore();
    const years = [...APP_CONFIG.DATA_YEARS]; // [2022, 2023, 2024, 2025, 2026]
    const seen = new Set();
    const compared = [];
    const sScore = body?.score !== null && body?.score !== undefined ? Number(body.score) : null;

    for (const mid of body?.major_ids || []) {
      const pair = ds.getMajor(mid);
      if (!pair) continue;
      const [major, uni] = pair;
      if (seen.has(major.major_id)) continue;
      seen.add(major.major_id);
      const enriched = enrichMajor(major, uni, sScore);
      const histByYear = new Map(enriched.history.map((h) => [Number(h.year), Number(h.cutoff)]));
      enriched.cutoff_series = years.map((yr) => histByYear.get(yr) ?? null);
      compared.push(enriched);
    }

    if (!compared.length) {
      throw new Error('Vui lòng chọn ít nhất 1 ngành HUST để so sánh.');
    }

    return {
      years,
      exam_block: String(body?.exam_block || 'A01').trim().toUpperCase(),
      student_score: sScore,
      majors: compared,
    };
  },

  async chatAdvisor(body) {
    const ds = await getStore();
    return advisorChatSync(body, ds);
  },
};
