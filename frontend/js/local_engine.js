/**
 * HUST Pathfinder 2027 — Browser-Side Admission Prediction & Counseling Engine
 * Pure ES Module port of backend/data_loader.py & backend/engine/*.py
 * Enables 24/7 static hosting (GitHub Pages) with exact 1:1 parity with FastAPI.
 */

const CANONICAL_CATEGORIES = [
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

const CANONICAL_REGIONS = ['Bắc', 'Trung', 'Nam'];
const RIASEC_ORDER = ['R', 'I', 'A', 'S', 'E', 'C'];
const BAND_ORDER = { LOW: 0, MID: 1, HIGH: 2 };
const SUPPORTED_METHODS = new Set(['THPT', 'HSA', 'V-ACT', 'TSA', 'HOC_BA']);
const RECENCY_WEIGHTS_5 = [0.06, 0.10, 0.16, 0.26, 0.42];
const RECENCY_WEIGHTS_4 = [0.10, 0.15, 0.30, 0.45];

const ALT_METHOD_FIELDS = {
  HSA: ['dgnl_hsa_cutoff', 150.0, 'ĐGNL ĐHQGHN (HSA 2026)', 3.0],
  'V-ACT': ['dgnl_vact_cutoff', 1200.0, 'ĐGNL ĐHQG TP.HCM (V-ACT 2026)', 25.0],
  TSA: ['dgtd_tsa_cutoff', 100.0, 'ĐGTD Bách khoa HN (TSA 2026)', 2.0],
};

const CATEGORY_KEYWORDS = {
  'CNTT & AI': [
    'cntt', 'cong nghe thong tin', 'khoa hoc may tinh', 'tri tue nhan tao',
    'ai', 'phan mem', 'du lieu', 'an toan thong tin', 'data', 'it', 'lap trinh',
  ],
  'Kỹ thuật & Bán dẫn': [
    'ky thuat', 'ban dan', 'vi mach', 'tu dong hoa', 'co khi', 'co dien tu',
    'dien tu', 'vien thong', 'xay dung', 'o to', 'chip', 'nano', 'robot',
  ],
  'Kinh tế & Quản trị': [
    'kinh te', 'quan tri', 'marketing', 'kinh doanh', 'thuong mai', 'qtkt', 'qtkd',
  ],
  'Tài chính - Ngân hàng': [
    'tai chinh', 'ngan hang', 'ke toan', 'kiem toan', 'fintech', 'chung khoan',
  ],
  'Y - Dược': [
    'y khoa', 'bac si', 'duoc', 'rang ham mat', 'dieu duong', 'y te', 'y duoc', 'benh vien',
  ],
  'Ngôn ngữ & Truyền thông': [
    'ngon ngu', 'truyen thong', 'bao chi', 'quan he quoc te', 'tieng anh', 'tieng trung',
    'tieng nhat', 'tieng han', 'da phuong tien',
  ],
  'Sư phạm & Xã hội': [
    'su pham', 'giao vien', 'tam ly', 'xa hoi', 'giao duc',
  ],
  'Luật & Hành chính': [
    'luat', 'phap ly', 'hanh chinh', 'toa an', 'luat su',
  ],
  'Logistics & Chuỗi cung ứng': [
    'logistics', 'chuoi cung ung', 'xuat nhap khau', 'hang hai', 'cang bien', 'van tai',
  ],
};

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

function fmtSigned(val, decimals = 2) {
  const n = Number(val);
  return `${n >= 0 ? '+' : ''}${n.toFixed(decimals)}`;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------------------------------------------------------------------------
// Store & Lazy Dataset Loader
// ---------------------------------------------------------------------------

let storePromise = null;
let cachedStore = null;

function buildStore(universities, examMetadata, careerAssessment) {
  const universitiesById = new Map();
  const majorsById = new Map();
  const majorsUpperMap = new Map();
  const allMajors = [];
  const uniSearchIndex = new Map();
  const majorSearchIndex = new Map();

  for (const uni of universities) {
    const uid = String(uni.id).toUpperCase();
    universitiesById.set(uid, uni);
    uniSearchIndex.set(
      uid,
      normalizeVi(
        [
          uni.id || '',
          uni.code || '',
          uni.name || '',
          uni.short_name || '',
          uni.city || '',
          uni.region || '',
          uni.highlights || '',
        ].join(' ')
      )
    );

    for (const major of uni.majors || []) {
      const mid = String(major.major_id);
      const pair = [major, uni];
      majorsById.set(mid, pair);
      majorsUpperMap.set(mid.toUpperCase(), pair);
      allMajors.push(pair);

      majorSearchIndex.set(
        mid,
        normalizeVi(
          [
            mid,
            major.major_code || '',
            major.name || '',
            major.category || '',
            (major.career_paths || []).join(' '),
          ].join(' ')
        )
      );
    }
  }

  const foundCats = new Set(allMajors.map(([m]) => m.category));
  const categories = CANONICAL_CATEGORIES.filter((c) => foundCats.has(c));
  for (const c of [...foundCats].sort()) {
    if (!categories.includes(c)) categories.push(c);
  }

  const foundRegions = new Set(universities.map((u) => u.region));
  const regions = CANONICAL_REGIONS.filter((r) => foundRegions.has(r));
  for (const r of [...foundRegions].sort()) {
    if (!regions.includes(r)) regions.push(r);
  }

  const types = [...new Set(universities.map((u) => String(u.type)))].sort();
  const tierOrder = ['Top 1', 'Top 2', 'Top 3', 'Tiêu chuẩn'];
  const foundTiers = new Set(universities.map((u) => String(u.tier)));
  const tiers = tierOrder.filter((t) => foundTiers.has(t));
  for (const t of [...foundTiers].sort()) {
    if (!tiers.includes(t)) tiers.push(t);
  }

  return {
    universities,
    exam_metadata: examMetadata,
    career_assessment: careerAssessment,
    universitiesById,
    majorsById,
    majorsUpperMap,
    allMajors,
    uniSearchIndex,
    majorSearchIndex,
    categories,
    regions,
    types,
    tiers,
    getUniversity(uniId) {
      return universitiesById.get(String(uniId || '').trim().toUpperCase()) || null;
    },
    getMajor(majorId) {
      const key = String(majorId || '');
      return majorsById.get(key) || majorsUpperMap.get(key.trim().toUpperCase()) || null;
    },
  };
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
// Score Conversion & MOET Priority Engine
// ---------------------------------------------------------------------------

function piecewiseLinearInterp(x, xs, ys, zeroOrigin = true) {
  if (!xs.length || xs.length !== ys.length) {
    throw new Error('Anchor lists xs and ys must be non-empty and of equal length.');
  }
  if (x <= xs[0]) {
    if (zeroOrigin && xs[0] > 0) {
      if (x <= 0) return 0.0;
      return (x / xs[0]) * ys[0];
    }
    return ys[0];
  }
  if (x >= xs[xs.length - 1]) {
    return ys[ys.length - 1];
  }
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    if (x0 <= x && x <= x1) {
      if (x1 === x0) return ys[i];
      const ratio = (x - x0) / (x1 - x0);
      return ys[i] + ratio * (ys[i + 1] - ys[i]);
    }
  }
  return ys[ys.length - 1];
}

function lookupIeltsBand(ieltsBand, examMetadata) {
  if (ieltsBand === null || ieltsBand === undefined) return null;
  const bands = examMetadata.conversion_curves.IELTS.bands;
  const bVal = Number(ieltsBand);
  if (bVal < bands[0].band) {
    return {
      eligible: false,
      band: roundN(bVal, 1),
      label: bVal.toFixed(1),
      english_10: null,
      bonus_30: 0.0,
      note: 'Chứng chỉ IELTS dưới 5.0 thường chưa đủ ngưỡng quy đổi điểm Tiếng Anh xét tuyển đại học.',
      no_double_counting_note:
        'Theo Thông tư 06/2026/TT-BGDĐT: Chứng chỉ ngoại ngữ không tính lặp (chỉ quy đổi môn Tiếng Anh HOẶC cộng khuyến khích tối đa 1,5/30; tổng điểm cộng <= 3,0/30).',
    };
  }
  let matched = bands[0];
  for (const row of bands) {
    if (bVal >= row.band) matched = row;
    else break;
  }
  return {
    eligible: true,
    band: roundN(bVal, 1),
    label: matched.label,
    english_10: Number(matched.english_10),
    bonus_30: Number(matched.bonus_30),
    note: matched.note,
    no_double_counting_note:
      'Theo Thông tư 06/2026/TT-BGDĐT: Chứng chỉ ngoại ngữ không được tính lặp — chỉ chọn quy đổi điểm môn Tiếng Anh HOẶC cộng điểm khuyến khích tối đa 1,5/30 (tổng mọi điểm cộng toàn hồ sơ <= 3,0/30).',
  };
}

function computePercentile(score30, examBlock, ds) {
  const blocks = ds.exam_metadata.exam_blocks;
  let blockKey = String(examBlock || 'A00').trim().toUpperCase();
  if (!blocks[blockKey]) blockKey = 'A00';
  const blockData = blocks[blockKey];
  const anchors = blockData.percentile_anchors;
  const xs = anchors.map((a) => Number(a.score));
  const ys = anchors.map((a) => Number(a.percentile));

  const s = clamp(Number(score30), 0.0, 30.0);
  let pct;
  if (s < xs[0]) {
    pct = 0.1 + (s / xs[0]) * Math.max(0.0, ys[0] - 0.1);
  } else {
    pct = piecewiseLinearInterp(s, xs, ys, false);
  }

  const percentile_rank = roundN(clamp(pct, 0.1, 100.0), 2);
  const top_percent = roundN(Math.max(0.1, 100.0 - percentile_rank), 1);

  return {
    exam_block: blockKey,
    percentile_rank,
    top_percent,
    candidate_count: blockData.candidate_count ?? null,
    mean: blockData.mean,
    std: blockData.std,
    median: blockData.median ?? blockData.mean,
    top_30_count: blockData.top_30_count ?? 0,
    highlight_2026: blockData.highlight_2026 || '',
    provenance: blockData.provenance || 'official_2026',
    anchors,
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
  const scaleMin = Number(curve.scale_min ?? 0.0);
  const scaleMax = Number(curve.scale_max);
  const s = clamp(Number(rawScore), scaleMin, scaleMax);
  const anchors = curve.anchors;
  const xs = anchors.map((a) => Number(a.raw));
  const ys = anchors.map((a) => Number(a.thpt_30));
  return roundN(clamp(piecewiseLinearInterp(s, xs, ys, true), 0.0, 30.0), 2);
}

function score30ToCurve(method, score30, curves) {
  const curve = curves[method];
  const anchors = curve.anchors;
  const xs = anchors.map((a) => Number(a.thpt_30));
  const ys = anchors.map((a) => Number(a.raw));
  const s = clamp(Number(score30), 0.0, 30.0);
  let val = piecewiseLinearInterp(s, xs, ys, true);
  val = clamp(val, 0.0, Number(curve.scale_max));
  if (method === 'HSA' || method === 'V-ACT') return roundN(val, 1);
  return roundN(val, 2);
}

function convertScoreSync(
  {
    method = 'THPT',
    raw_score = 24.0,
    exam_block = 'A00',
    region_code = 'KV3',
    policy_code = 'NONE',
    ielts_band = null,
    subject_scores = null,
  } = {},
  ds
) {
  const curves = ds.exam_metadata.conversion_curves;
  const blocks = ds.exam_metadata.exam_blocks;
  const reg2026 = ds.exam_metadata.priority_rules?.regulation_2026 || {};

  const methodKey = String(method || 'THPT').trim().toUpperCase();
  if (!SUPPORTED_METHODS.has(methodKey)) {
    throw new Error(`Phương thức không hợp lệ: ${method}`);
  }

  let blockKey = String(exam_block || 'A00').trim().toUpperCase();
  if (!blocks[blockKey]) blockKey = 'A00';
  const blockInfo = blocks[blockKey];
  const subjects = blockInfo.subjects;

  const ieltsInfo = lookupIeltsBand(ielts_band, ds.exam_metadata);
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
        const convertedEng = Number(ieltsInfo.english_10);
        if (convertedEng > cleanSubs[engIdx]) {
          gain = roundN(convertedEng - cleanSubs[engIdx], 2);
          cleanSubs[engIdx] = convertedEng;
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
  const finalScore = priority.final_score;
  const pctInfo = computePercentile(finalScore, blockKey, ds);

  const block_stats_2026 = {
    candidate_count: pctInfo.candidate_count,
    mean: pctInfo.mean,
    median: pctInfo.median,
    std: pctInfo.std,
    top_30_count: pctInfo.top_30_count,
  };

  const equivalents = {
    thpt: roundN(convertedBase30, 2),
    hsa: methodKey === 'HSA' ? roundN(effectiveRawInput, 1) : score30ToCurve('HSA', convertedBase30, curves),
    vact: methodKey === 'V-ACT' ? roundN(effectiveRawInput, 1) : score30ToCurve('V-ACT', convertedBase30, curves),
    tsa: methodKey === 'TSA' ? roundN(effectiveRawInput, 2) : score30ToCurve('TSA', convertedBase30, curves),
  };

  let hoc_ba_floor_warning = null;
  if (methodKey === 'HOC_BA') {
    const officialFloor = Number(reg2026.hoc_ba_official_floor_2026 ?? 15.0);
    const safeFloor = Number(reg2026.hoc_ba_min_thpt_score ?? 16.0);
    hoc_ba_floor_warning =
      `Lưu ý Thông tư 06/2026/TT-BGDĐT: Xét tuyển Học bạ bắt buộc dùng kết quả cả 6 học kỳ THPT ` +
      `(có Toán hoặc Ngữ văn chiếm >= 1/3 trọng số) VÀ thí sinh phải đạt ngưỡng sàn tổng 3 môn thi ` +
      `tốt nghiệp THPT tối thiểu ${officialFloor.toFixed(1)}/30 theo văn bản ban hành chính thức ` +
      `(mốc tham khảo an toàn: ${safeFloor.toFixed(1)}/30).`;
  }

  const parts = [];
  if (methodKey === 'THPT') {
    parts.push(`Tổng điểm 3 môn gốc (${blockKey}): ${convertedBase30.toFixed(2)}/30.`);
  } else {
    const curveName = curves[methodKey].name;
    parts.push(
      `Điểm ${curveName} (${Number(effectiveRawInput)}/${Math.trunc(Number(curves[methodKey].scale_max))}) ` +
        `quy đổi bách phân vị tương đương ${convertedBase30.toFixed(2)}/30 theo phổ điểm THPT 2026.`
    );
  }

  if (ieltsApplied && ieltsApplied.eligible) {
    const maxFlBonus = Number(reg2026.max_foreign_lang_bonus_30 ?? 1.5);
    const maxTotalBonus = Number(reg2026.max_certificate_bonus_30 ?? 3.0);
    if (ieltsApplied.applied_to_english) {
      parts.push(
        `Đã quy đổi IELTS ${ieltsApplied.label} thành ${ieltsApplied.english_10.toFixed(1)} điểm Tiếng Anh ` +
          `(+${ieltsApplied.english_gain.toFixed(2)}đ so với điểm gốc ${ieltsApplied.original_english.toFixed(2)}). ` +
          `Theo Thông tư 06/2026/TT-BGDĐT, chứng chỉ ngoại ngữ không được tính lặp (đã quy đổi môn Tiếng Anh sẽ không cộng thêm điểm khuyến khích; tổng điểm cộng <= ${maxTotalBonus.toFixed(1)}/30).`
      );
    } else {
      parts.push(
        `Tham chiếu IELTS ${ieltsApplied.label} (Thông tư 06/2026/TT-BGDĐT): chọn quy đổi ${ieltsApplied.english_10.toFixed(1)}đ Tiếng Anh ` +
          `HOẶC cộng điểm khuyến khích tối đa +${Math.min(ieltsApplied.bonus_30, maxFlBonus).toFixed(2)}đ (trần chứng chỉ ngoại ngữ ${maxFlBonus.toFixed(1)}/30, không tính lặp, tổng điểm cộng toàn hồ sơ <= ${maxTotalBonus.toFixed(1)}/30).`
      );
    }
  }

  if (priority.raw_bonus > 0) {
    if (priority.is_tapered) {
      parts.push(
        `Điểm ưu tiên gốc ${priority.raw_bonus.toFixed(2)}đ (${priority.region_code}/${priority.policy_code}) ` +
          `giảm tuyến tính theo quy chế Bộ GD&ĐT (từ ngưỡng 22,5đ) với hệ số ` +
          `(30 - ${convertedBase30.toFixed(2)})/7,5 = ${priority.taper_ratio.toFixed(4)}, ` +
          `thực nhận +${priority.effective_bonus.toFixed(2)}đ (giảm ${priority.tapered_loss.toFixed(2)}đ).`
      );
    } else {
      parts.push(
        `Tổng điểm dưới 22,5 nên giữ nguyên 100% điểm ưu tiên +${priority.effective_bonus.toFixed(2)}đ ` +
          `(${priority.region_code}/${priority.policy_code}).`
      );
    }
  } else {
    parts.push('Không có điểm ưu tiên khu vực/đối tượng.');
  }

  parts.push(
    `Điểm xét tuyển cuối cùng: ${finalScore.toFixed(2)}/30 — ước tính thuộc Top ${pctInfo.top_percent.toFixed(1)}% toàn quốc khối ${blockKey} theo Phổ điểm THPT 2026 (TB ${pctInfo.mean.toFixed(2)}đ).`
  );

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
    final_score: finalScore,
    percentile_rank: pctInfo.percentile_rank,
    top_percent: pctInfo.top_percent,
    block_stats_2026,
    equivalents,
    ielts_applied: ieltsApplied,
    hoc_ba_floor_warning,
    explanation_vi: parts.join(' '),
  };
}

// ---------------------------------------------------------------------------
// 2027 Cutoff Forecast & Probability Engine
// ---------------------------------------------------------------------------

function forecastMajor2027(major) {
  const history = [...(major.history || [])].sort((a, b) => Number(a.year) - Number(b.year));
  let cutoffs = history.map((item) => Number(item.cutoff));
  if (!cutoffs.length) cutoffs = [22.0];

  const byYear = new Map(history.map((item) => [Number(item.year), item]));
  const cutoff2026 = byYear.has(2026)
    ? roundN(Number(byYear.get(2026).cutoff), 2)
    : roundN(cutoffs[cutoffs.length - 1], 2);

  let cutoff2025;
  if (byYear.has(2025)) {
    cutoff2025 = roundN(Number(byYear.get(2025).cutoff), 2);
  } else if (cutoffs.length >= 2) {
    cutoff2025 = roundN(cutoffs[cutoffs.length - 2], 2);
  } else {
    cutoff2025 = cutoff2026;
  }

  const quota2026 = byYear.has(2026)
    ? Math.trunc(Number(byYear.get(2026).quota ?? major.quota_2026 ?? 100))
    : Math.trunc(Number(major.quota_2026 ?? 100));
  const quota2027 = Math.trunc(Number(major.quota_2027 ?? quota2026));

  const n = cutoffs.length;
  let weights;
  if (n === 5) weights = RECENCY_WEIGHTS_5;
  else if (n === 4) weights = RECENCY_WEIGHTS_4;
  else {
    const rawW = Array.from({ length: n }, (_, i) => i + 1);
    const totalW = rawW.reduce((a, b) => a + b, 0);
    weights = rawW.map((w) => w / totalW);
  }

  const ts = Array.from({ length: n }, (_, i) => i);
  const tBar = weights.reduce((acc, w, i) => acc + w * ts[i], 0);
  const yBar = weights.reduce((acc, w, i) => acc + w * cutoffs[i], 0);
  const varT = weights.reduce((acc, w, i) => acc + w * ((ts[i] - tBar) ** 2), 0);

  let slope = 0.0;
  if (varT > 1e-9) {
    const covTY = weights.reduce((acc, w, i) => acc + w * (ts[i] - tBar) * (cutoffs[i] - yBar), 0);
    slope = clamp(covTY / varT, -1.2, 1.2);
  }

  const yHatLast = yBar + slope * (ts[ts.length - 1] - tBar);
  const weightedBaseline = 0.5 * yHatLast + 0.5 * cutoff2026;

  const quotaRatio = (quota2027 - quota2026) / Math.max(quota2026, 1);
  const quotaAdj = clamp(-0.8 * quotaRatio, -0.35, 0.35);

  const predictedRaw = weightedBaseline + 0.45 * slope + quotaAdj;
  const predicted2027 = roundN(clamp(predictedRaw, 14.0, 29.85), 2);

  let mae = 0.35;
  if (cutoffs.length >= 2) {
    let sumAbs = 0;
    for (let i = 1; i < cutoffs.length; i++) {
      sumAbs += Math.abs(cutoffs[i] - cutoffs[i - 1]);
    }
    mae = sumAbs / (cutoffs.length - 1);
  }

  const halfWidth = roundN(clamp(Math.max(0.25, 0.85 * mae), 0.25, 1.10), 2);
  const ciLow = roundN(Math.max(14.0, predicted2027 - halfWidth), 2);
  const ciHigh = roundN(Math.min(30.0, predicted2027 + halfWidth), 2);

  let confidenceLevel = 'Thận trọng';
  if (halfWidth <= 0.35) confidenceLevel = 'Rất cao';
  else if (halfWidth <= 0.65) confidenceLevel = 'Trung bình';

  const trendDelta = roundN(predicted2027 - cutoff2026, 2);

  return {
    cutoff_2025: cutoff2025,
    cutoff_2026: cutoff2026,
    predicted_2027: predicted2027,
    ci_low: ciLow,
    ci_high: ciHigh,
    half_width: halfWidth,
    mae: roundN(mae, 3),
    confidence_level: confidenceLevel,
    trend_delta: trendDelta,
    quota_2026: quota2026,
    quota_2027: quota2027,
    quota_adj: roundN(quotaAdj, 3),
    history,
  };
}

function classifyProbability(probabilityPct) {
  if (probabilityPct >= 70.0) return ['An toàn', 'HIGH'];
  if (probabilityPct >= 40.0) return ['Vừa sức', 'MID'];
  return ['Thử thách', 'LOW'];
}

function computeAdmissionProbability(studentScore, predicted2027, halfWidth) {
  const margin = roundN(Number(studentScore) - Number(predicted2027), 2);
  const sigma = Math.max(0.45, Number(halfWidth) * 1.15);
  const rawProb = 1.0 / (1.0 + Math.exp((-1.65 * margin) / sigma));
  const probabilityPct = roundN(clamp(rawProb * 100.0, 2.0, 98.0), 1);
  const [tier, tierCode] = classifyProbability(probabilityPct);
  return {
    margin,
    sigma: roundN(sigma, 3),
    probability_pct: probabilityPct,
    tier,
    tier_code: tierCode,
  };
}

function evaluateAltMethod(major, method, rawMethodScore) {
  if (!method || rawMethodScore === null || rawMethodScore === undefined) return null;
  const mKey = String(method).trim().toUpperCase();
  if (!ALT_METHOD_FIELDS[mKey]) return null;
  const [fieldName, scaleMax, labelName, closeBand] = ALT_METHOD_FIELDS[mKey];
  const cutoff = major[fieldName];
  if (cutoff === null || cutoff === undefined) {
    return {
      method: mKey,
      method_name: labelName,
      student_raw: Number(rawMethodScore),
      major_cutoff: null,
      diff: null,
      status: 'Chưa công bố',
      label: `Ngành chưa áp dụng hoặc chưa công bố ngưỡng ${mKey}.`,
    };
  }
  const studentVal = clamp(Number(rawMethodScore), 0.0, scaleMax);
  const cutoffVal = Number(cutoff);
  const diff = roundN(studentVal - cutoffVal, 2);
  let status;
  let label;
  if (diff >= 0) {
    status = 'Đạt ngưỡng';
    label = `Cao hơn ngưỡng ${mKey} 2026 (+${diff} điểm so với mốc ${cutoffVal}).`;
  } else if (Math.abs(diff) <= closeBand) {
    status = 'Sát ngưỡng';
    label = `Cận dưới ngưỡng ${mKey} 2026 (${diff} điểm so với mốc ${cutoffVal}), còn cơ hội cạnh tranh.`;
  } else {
    status = 'Chưa đạt';
    label = `Thấp hơn ngưỡng ${mKey} 2026 (${diff} điểm so với mốc ${cutoffVal}).`;
  }

  return {
    method: mKey,
    method_name: labelName,
    student_raw: roundN(studentVal, 2),
    major_cutoff: cutoffVal,
    diff,
    status,
    label,
  };
}

function buildRationale(forecast, prob = null) {
  const delta = forecast.trend_delta;
  let trendText;
  if (delta >= 0.15) {
    trendText = `xu hướng tăng nhẹ (+${delta.toFixed(2)}đ so với điểm chuẩn 2026 là ${forecast.cutoff_2026.toFixed(2)})`;
  } else if (delta <= -0.15) {
    trendText = `xu hướng giảm nhẹ (${delta.toFixed(2)}đ so với điểm chuẩn 2026 là ${forecast.cutoff_2026.toFixed(2)})`;
  } else {
    trendText = `xu hướng ổn định (${fmtSigned(delta, 2)}đ so với điểm chuẩn 2026 là ${forecast.cutoff_2026.toFixed(2)})`;
  }

  const q26 = forecast.quota_2026;
  const q27 = forecast.quota_2027;
  let quotaText;
  if (q27 > q26) quotaText = `chỉ tiêu 2026 → 2027 tăng (${q26} → ${q27})`;
  else if (q27 < q26) quotaText = `chỉ tiêu 2026 → 2027 giảm (${q26} → ${q27})`;
  else quotaText = `chỉ tiêu 2026 → 2027 giữ ổn định (${q27})`;

  if (!prob) {
    return (
      `Dự báo 2027 đạt ${forecast.predicted_2027.toFixed(2)}đ ` +
      `(khoảng [${forecast.ci_low.toFixed(2)} – ${forecast.ci_high.toFixed(2)}], độ tin cậy ${forecast.confidence_level.toLowerCase()}), ` +
      `${trendText}, ${quotaText}.`
    );
  }

  const margin = prob.margin;
  const sign = margin >= 0 ? '+' : '';
  let stance;
  if (prob.tier_code === 'HIGH') stance = 'lợi thế an toàn rõ rệt';
  else if (prob.tier_code === 'MID') stance = 'nằm trong vùng cạnh tranh vừa sức';
  else stance = 'mang tính thử thách, nên đặt ở nhóm NV đầu nếu yêu thích';

  return (
    `Điểm của bạn chênh ${sign}${margin.toFixed(2)}đ so với dự báo 2027 (${forecast.predicted_2027.toFixed(2)}đ, ` +
    `biên độ [${forecast.ci_low.toFixed(2)} – ${forecast.ci_high.toFixed(2)}]): ${stance} (${prob.tier} · ${prob.probability_pct.toFixed(1)}%). ` +
    `Ngành có ${trendText}, ${quotaText}, độ tin cậy dự báo: ${forecast.confidence_level}.`
  );
}

function enrichMajor(major, uni, studentScore = null, method = 'THPT', rawMethodScore = null) {
  const forecast = forecastMajor2027(major);
  const prob =
    studentScore !== null && studentScore !== undefined
      ? computeAdmissionProbability(studentScore, forecast.predicted_2027, forecast.half_width)
      : null;
  const altStatus = evaluateAltMethod(major, method, rawMethodScore);
  const rationale = buildRationale(forecast, prob);

  return {
    major_id: major.major_id,
    major_code: major.major_code,
    major_name: major.name,
    name: major.name,
    uni_id: uni.id,
    university_code: uni.code,
    university_name: uni.name,
    university_short_name: uni.short_name,
    city: uni.city,
    region: uni.region,
    university_type: uni.type,
    university_tier: uni.tier,
    website: uni.website || '',
    data_source_2026: uni.data_source_2026 || '',
    cutoff_2026_provenance: major.cutoff_2026_provenance || 'calibrated_2026',
    category: major.category,
    exam_blocks: major.exam_blocks,
    quota_2026: forecast.quota_2026,
    quota_2027: forecast.quota_2027,
    tuition_m: Number(major.tuition_m),
    cutoff_2025: forecast.cutoff_2025,
    cutoff_2026: forecast.cutoff_2026,
    predicted_2027: forecast.predicted_2027,
    ci_low: forecast.ci_low,
    ci_high: forecast.ci_high,
    half_width: forecast.half_width,
    confidence_level: forecast.confidence_level,
    trend_delta: forecast.trend_delta,
    margin: prob ? prob.margin : null,
    probability_pct: prob ? prob.probability_pct : null,
    tier: prob ? prob.tier : null,
    tier_code: prob ? prob.tier_code : null,
    history: forecast.history,
    dgnl_hsa_cutoff: major.dgnl_hsa_cutoff ?? null,
    dgnl_vact_cutoff: major.dgnl_vact_cutoff ?? null,
    dgtd_tsa_cutoff: major.dgtd_tsa_cutoff ?? null,
    holland_codes: major.holland_codes || [],
    career_paths: major.career_paths || [],
    avg_starting_salary_m: major.avg_starting_salary_m || '',
    demand_trend: major.demand_trend || '',
    rationale,
    alt_method_status: altStatus,
  };
}

function predictAdmissionsSync(
  {
    score = 25.5,
    exam_block = 'A00',
    region = null,
    category = null,
    max_tuition = null,
    method = 'THPT',
    raw_method_score = null,
    limit = 60,
  } = {},
  ds
) {
  const studentScore = roundN(clamp(Number(score), 0.0, 30.0), 2);
  let blockKey = String(exam_block || 'A00').trim().toUpperCase();
  if (!ds.exam_metadata.exam_blocks[blockKey]) blockKey = 'A00';

  const rNormRaw = normalizeVi(region);
  const regionNorm = region && !['', 'all', 'tat ca', 'toan quoc'].includes(rNormRaw) ? rNormRaw : '';
  const cNormRaw = normalizeVi(category);
  const catNorm = category && !['', 'all', 'tat ca'].includes(cNormRaw) ? cNormRaw : '';

  const allPredictions = [];
  for (const [major, uni] of ds.allMajors) {
    if (blockKey && !(major.exam_blocks || []).includes(blockKey)) continue;
    if (regionNorm && normalizeVi(uni.region || '') !== regionNorm) continue;
    if (catNorm && normalizeVi(major.category || '') !== catNorm) continue;
    if (max_tuition !== null && max_tuition !== undefined && Number(major.tuition_m || 0) > Number(max_tuition)) continue;

    allPredictions.push(enrichMajor(major, uni, studentScore, method, raw_method_score));
  }

  const safeCount = allPredictions.filter((x) => x.tier_code === 'HIGH').length;
  const matchCount = allPredictions.filter((x) => x.tier_code === 'MID').length;
  const reachCount = allPredictions.filter((x) => x.tier_code === 'LOW').length;

  allPredictions.sort((a, b) => {
    const d1 = Math.abs(Number(a.margin ?? 0)) - Math.abs(Number(b.margin ?? 0));
    if (d1 !== 0) return d1;
    const d2 = Number(b.predicted_2027) - Number(a.predicted_2027);
    if (d2 !== 0) return d2;
    return a.major_id.localeCompare(b.major_id);
  });

  const cap = Math.max(1, Math.min(Math.trunc(Number(limit || 60)), 200));
  const pctInfo = computePercentile(studentScore, blockKey, ds);

  return {
    student_score: studentScore,
    exam_block: blockKey,
    percentile_rank: pctInfo.percentile_rank,
    top_percent: pctInfo.top_percent,
    distribution: {
      candidate_count: pctInfo.candidate_count,
      mean: pctInfo.mean,
      std: pctInfo.std,
      median: pctInfo.median,
      top_30_count: pctInfo.top_30_count,
      highlight_2026: pctInfo.highlight_2026,
      provenance: pctInfo.provenance,
      anchors: pctInfo.anchors,
    },
    summary: {
      total: allPredictions.length,
      safe_count: safeCount,
      match_count: matchCount,
      reach_count: reachCount,
    },
    predictions: allPredictions.slice(0, cap),
  };
}

function computeScoreSensitivity(major, baseScore) {
  const forecast = forecastMajor2027(major);
  return [-1.0, -0.5, 0.0, 0.5, 1.0].map((delta) => {
    const testScore = roundN(clamp(Number(baseScore) + delta, 0.0, 30.0), 2);
    const prob = computeAdmissionProbability(testScore, forecast.predicted_2027, forecast.half_width);
    return {
      delta,
      score: testScore,
      margin: prob.margin,
      probability_pct: prob.probability_pct,
      tier: prob.tier,
      tier_code: prob.tier_code,
    };
  });
}

// ---------------------------------------------------------------------------
// Counselor Engine (Holland RIASEC, NV Optimizer, Local AI Advisor)
// ---------------------------------------------------------------------------

function isPedagogyMajor(item) {
  const nameNorm = normalizeVi(item.major_name || '');
  return nameNorm.includes('su pham') || nameNorm.includes('giao duc');
}

function assessCareerSync(
  { answers = {}, score = null, exam_block = 'A00', region = null, max_tuition = null } = {},
  ds
) {
  const assessment = ds.career_assessment;
  const questions = assessment.questions;
  const profiles = assessment.profiles;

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
    val = clamp(val, 1.0, 5.0);
    dimBuckets[dim].push([val, weight]);
  });

  const riasecScores = {};
  for (const dim of RIASEC_ORDER) {
    const items = dimBuckets[dim];
    if (items.length) {
      const wSum = items.reduce((s, [, w]) => s + w, 0);
      const avg = items.reduce((s, [v, w]) => s + v * w, 0) / Math.max(wSum, 1e-9);
      riasecScores[dim] = roundN(((avg - 1.0) / 4.0) * 100.0, 1);
    } else {
      riasecScores[dim] = 50.0;
    }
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

  let blockKey = String(exam_block || '').trim().toUpperCase();
  if (blockKey && !ds.exam_metadata.exam_blocks[blockKey]) blockKey = '';
  const rNormRaw = normalizeVi(region);
  const regionNorm = region && !['', 'all', 'tat ca', 'toan quoc'].includes(rNormRaw) ? rNormRaw : '';

  let candidates = ds.allMajors.filter(([m]) => !blockKey || (m.exam_blocks || []).includes(blockKey));
  if (candidates.length < 6) candidates = ds.allMajors;

  const scoredMajors = [];
  for (const [major, uni] of candidates) {
    const enriched = enrichMajor(major, uni, score);
    const mCodes = (major.holland_codes || [])
      .map((c) => String(c).toUpperCase())
      .filter((c) => c in riasecScores);

    let hollandMatchPct = 50.0;
    if (mCodes.length) {
      const baseH =
        mCodes.length === 1
          ? riasecScores[mCodes[0]]
          : 0.65 * riasecScores[mCodes[0]] + 0.35 * riasecScores[mCodes[1]];
      let bonus = 0.0;
      if (mCodes[0] === topCodes[0]) bonus += 10.0;
      else if (topCodes.includes(mCodes[0])) bonus += 6.0;
      else if (top3Codes.includes(mCodes[0])) bonus += 3.0;
      if (mCodes.length > 1 && top3Codes.includes(mCodes[1])) bonus += 4.0;
      if (primaryCats.has(major.category)) bonus += 6.0;
      else if (secondaryCats.has(major.category)) bonus += 3.0;
      hollandMatchPct = roundN(clamp(baseH * 0.88 + bonus, 10.0, 100.0), 1);
    }

    let feasibilityPct = 75.0;
    if (score !== null && score !== undefined && enriched.probability_pct !== null) {
      const prob = Number(enriched.probability_pct);
      if (prob >= 55.0 && prob <= 90.0) feasibilityPct = 95.0 + (prob - 55.0) * (5.0 / 35.0);
      else if (prob > 90.0) feasibilityPct = 92.0 - (prob - 90.0) * 0.5;
      else if (prob >= 40.0) feasibilityPct = 78.0 + (prob - 40.0) * (17.0 / 15.0);
      else feasibilityPct = 20.0 + (prob / 40.0) * 58.0;
      feasibilityPct = roundN(clamp(feasibilityPct, 15.0, 100.0), 1);
    }

    let regionScore = 100.0;
    if (regionNorm && normalizeVi(uni.region || '') !== regionNorm) regionScore = 35.0;

    let budgetScore = 100.0;
    if (max_tuition !== null && max_tuition !== undefined && Number(max_tuition) > 0) {
      const tuition = Number(major.tuition_m || 0);
      if (tuition > Number(max_tuition)) {
        const overRatio = (tuition - Number(max_tuition)) / Math.max(Number(max_tuition), 1.0);
        budgetScore = clamp(100.0 - overRatio * 120.0, 10.0, 90.0);
      }
    }

    const prefScore = 0.5 * regionScore + 0.5 * budgetScore;
    const careerFitScore = roundN(
      clamp(0.50 * hollandMatchPct + 0.30 * feasibilityPct + 0.20 * prefScore, 0.0, 100.0),
      1
    );

    enriched.holland_match_pct = hollandMatchPct;
    enriched.feasibility_pct = feasibilityPct;
    enriched.career_fit_score = careerFitScore;
    scoredMajors.push(enriched);
  }

  scoredMajors.sort((a, b) => {
    if (b.career_fit_score !== a.career_fit_score) return b.career_fit_score - a.career_fit_score;
    if (b.holland_match_pct !== a.holland_match_pct) return b.holland_match_pct - a.holland_match_pct;
    return b.predicted_2027 - a.predicted_2027;
  });

  return {
    riasec_scores: riasecScores,
    top_codes: topCodes,
    primary_profile: primaryProfile,
    secondary_profile: secondaryProfile,
    recommended_majors: scoredMajors.slice(0, 15),
  };
}

function computePortfolioProbability(probsPct) {
  if (!probsPct.length) return 0.0;
  const probs = probsPct.map((p) => clamp(p / 100.0, 0.0, 0.99));
  const maxP = Math.max(...probs);
  let removed = false;
  let prodFailOthers = 1.0;
  for (const p of probs) {
    if (!removed && p === maxP) {
      removed = true;
      continue;
    }
    prodFailOthers *= 1.0 - p;
  }
  const overall = maxP + 0.55 * (1.0 - maxP) * (1.0 - prodFailOthers);
  return roundN(Math.min(99.0, overall * 100.0), 1);
}

function optimizeWishlistSync({ score = 25.5, exam_block = 'A00', major_ids = [] } = {}, ds) {
  const reg2026 = ds.exam_metadata.priority_rules?.regulation_2026 || {};
  const maxWishes = Math.trunc(Number(reg2026.max_wishes ?? 15));
  const pedagogyMaxRank = Math.trunc(Number(reg2026.pedagogy_max_wish_rank ?? 5));

  const studentScore = roundN(clamp(Number(score), 0.0, 30.0), 2);
  let blockKey = String(exam_block || 'A00').trim().toUpperCase();
  if (!ds.exam_metadata.exam_blocks[blockKey]) blockKey = 'A00';

  const seen = new Set();
  const currentItems = [];
  for (const mid of major_ids || []) {
    const pair = ds.getMajor(mid);
    if (!pair) continue;
    const [major, uni] = pair;
    const realId = major.major_id;
    if (seen.has(realId)) continue;
    seen.add(realId);
    const enriched = enrichMajor(major, uni, studentScore);
    enriched.supports_exam_block = (major.exam_blocks || []).includes(blockKey);
    currentItems.push(enriched);
  }

  const current_order = currentItems.map((item, idx) => ({ ...item, nv_order: idx + 1 }));
  const sortedItems = [...currentItems].sort((a, b) => {
    const ba = BAND_ORDER[String(a.tier_code)] ?? 1;
    const bb = BAND_ORDER[String(b.tier_code)] ?? 1;
    if (ba !== bb) return ba - bb;
    if (b.predicted_2027 !== a.predicted_2027) return b.predicted_2027 - a.predicted_2027;
    if (b.cutoff_2026 !== a.cutoff_2026) return b.cutoff_2026 - a.cutoff_2026;
    return a.major_id.localeCompare(b.major_id);
  });
  const optimized_order = sortedItems.map((item, idx) => ({ ...item, nv_order: idx + 1 }));

  const is_already_optimal =
    current_order.map((m) => m.major_id).join('|') === optimized_order.map((m) => m.major_id).join('|');

  const safeCount = current_order.filter((m) => m.tier_code === 'HIGH').length;
  const matchCount = current_order.filter((m) => m.tier_code === 'MID').length;
  const reachCount = current_order.filter((m) => m.tier_code === 'LOW').length;

  const overallProb = computePortfolioProbability(current_order.map((m) => Number(m.probability_pct)));

  let riskLevel = 'Cân bằng';
  if (!current_order.length) riskLevel = 'Chưa có nguyện vọng';
  else if (safeCount === 0 && matchCount === 0) riskLevel = 'Rủi ro rất cao';
  else if (safeCount === 0) riskLevel = 'Rủi ro cao';
  else if (overallProb >= 85.0 && safeCount >= 1) riskLevel = 'An toàn tốt';

  const warnings = [];
  if (!current_order.length) {
    warnings.push(
      `Danh sách nguyện vọng đang trống. Hãy thêm ít nhất 3–6 ngành (tối đa ${maxWishes} NV theo Thông tư 06/2026/TT-BGDĐT, kết hợp Thử thách, Vừa sức và An toàn) để tối ưu thứ tự lọc ảo.`
    );
  } else {
    if (current_order.length > maxWishes) {
      warnings.push(
        `Vượt trần nguyện vọng Thông tư 06/2026/TT-BGDĐT: Bạn đang chọn ${current_order.length} nguyện vọng, ` +
          `vượt mức tối đa ${maxWishes} nguyện vọng được phép đăng ký trên hệ thống Bộ GD&ĐT. Hãy lọc bỏ bớt để còn <= ${maxWishes} NV.`
      );
    }
    const latePedagogy = current_order
      .filter((m) => isPedagogyMajor(m) && m.nv_order > pedagogyMaxRank)
      .map((m) => `${m.major_name} (NV${m.nv_order})`);
    if (latePedagogy.length) {
      warnings.push(
        `Lưu ý quy chế Sư phạm (Thông tư 06/2026/TT-BGDĐT): Các ngành đào tạo giáo viên chỉ được xét tuyển từ NV1 đến NV${pedagogyMaxRank}. ` +
          `Cần đưa lên nhóm NV1–NV${pedagogyMaxRank}: ${latePedagogy.slice(0, 3).join(', ')}.`
      );
    }
    if (safeCount === 0) {
      warnings.push(
        'Nguy cơ trượt toàn bộ: Danh sách hiện chưa có nguyện vọng An toàn nào (xác suất >= 70%). ' +
          'Bạn nên bổ sung ít nhất 1–2 ngành An toàn ở cuối danh sách làm chốt chặn.'
      );
    }

    let hasBandInversion = false;
    let seenBandMax = -1;
    for (const item of current_order) {
      const b = BAND_ORDER[String(item.tier_code)] ?? 1;
      if (b < seenBandMax) {
        hasBandInversion = true;
        break;
      }
      seenBandMax = Math.max(seenBandMax, b);
    }
    if (hasBandInversion) {
      warnings.push(
        "Thứ tự chưa tối ưu theo thuật toán lọc ảo Bộ GD&ĐT: Có nguyện vọng An toàn/Vừa sức đang xếp trước nguyện vọng Thử thách hoặc điểm cao hơn. " +
          "Nếu đỗ NV trên, hệ thống sẽ dừng ngay và không xét các NV bên dưới — hãy nhấn 'Tối ưu thứ tự NV'."
      );
    } else if (!is_already_optimal) {
      warnings.push(
        'Thứ tự trong cùng nhóm nguy cơ có thể tối ưu thêm bằng cách đưa ngành có điểm dự báo 2027 cao hơn lên trước.'
      );
    }

    if (current_order.length >= 3 && reachCount === current_order.length) {
      warnings.push(
        'Phân bổ lệch: 100% nguyện vọng đang thuộc nhóm Thử thách (< 40%). Cần bổ sung ngay ngành Vừa sức và An toàn.'
      );
    }
    const uniqueUnis = new Set(current_order.map((m) => m.uni_id));
    if (current_order.length >= 3 && uniqueUnis.size === 1) {
      warnings.push(
        'Độ đa dạng trường thấp: Tất cả nguyện vọng đang tập trung vào 1 trường duy nhất. Nên mở rộng thêm 1–2 trường tương đương để giảm rủi ro biến động điểm chuẩn cục bộ.'
      );
    }
    const unsupported = current_order.filter((m) => !m.supports_exam_block).map((m) => m.major_name);
    if (unsupported.length) {
      warnings.push(
        `Lưu ý tổ hợp ${blockKey}: Có ${unsupported.length} ngành trong danh sách không xét tuyển bằng khối ${blockKey} (${unsupported.slice(0, 2).join(', ')}).`
      );
    }
  }

  const preferredCats = new Set(current_order.map((m) => m.category));
  const preferredRegions = new Set(current_order.map((m) => m.region));
  let suggested_safe_additions = [];
  if (safeCount < 2) {
    const candidates = [];
    for (const [major, uni] of ds.allMajors) {
      if (seen.has(major.major_id)) continue;
      if (blockKey && !(major.exam_blocks || []).includes(blockKey)) continue;
      const enriched = enrichMajor(major, uni, studentScore);
      if (enriched.tier_code !== 'HIGH') continue;
      let relevance = 0;
      if (preferredCats.has(major.category)) relevance += 2;
      if (preferredRegions.has(uni.region)) relevance += 1;
      candidates.push({ relevance, pred: Number(enriched.predicted_2027), enriched });
    }
    candidates.sort((a, b) => {
      if (b.relevance !== a.relevance) return b.relevance - a.relevance;
      if (b.pred !== a.pred) return b.pred - a.pred;
      return a.enriched.major_id.localeCompare(b.enriched.major_id);
    });
    suggested_safe_additions = candidates.slice(0, 5).map((c) => c.enriched);
  }

  return {
    student_score: studentScore,
    exam_block: blockKey,
    current_order,
    optimized_order,
    is_already_optimal,
    portfolio_metrics: {
      total: current_order.length,
      safe_count: safeCount,
      match_count: matchCount,
      reach_count: reachCount,
      overall_admission_prob_pct: overallProb,
      risk_level: riskLevel,
    },
    warnings,
    suggested_safe_additions,
  };
}

function extractScoreFromMessage(msgNorm) {
  let cleaned = msgNorm.replace(/ielts\s*\d(?:[.,]\d)?/g, ' ');
  cleaned = cleaned.replace(/thong tu\s*\d+\/\d+/g, ' ');
  cleaned = cleaned.replace(/\b20[12]\d\b/g, ' ');
  cleaned = cleaned.replace(/\b\d+\s*(?:nguyen vong|nv)\b/g, ' ');
  const re = /\b(1[4-9]|2[0-9]|30)(?:[.,](\d{1,2}))?\b/g;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const val = Number(m[2] ? `${m[1]}.${m[2]}` : m[1]);
    if (val >= 14.0 && val <= 30.0) return roundN(val, 2);
  }
  return null;
}

function extractExamBlock(msgNorm, validBlocks) {
  const re = /\b([abcd]\d{2})\b/g;
  let m;
  while ((m = re.exec(msgNorm)) !== null) {
    const cand = m[1].toUpperCase();
    if (validBlocks.has(cand)) return cand;
  }
  return null;
}

function extractRegion(msgNorm) {
  if (['mien bac', 'ha noi', 'hai phong', 'ngoai bac', 'phia bac'].some((k) => msgNorm.includes(k))) return 'Bắc';
  if (['mien trung', 'da nang', 'hue', 'vinh', 'quy nhon'].some((k) => msgNorm.includes(k))) return 'Trung';
  if (['mien nam', 'tp.hcm', 'tphcm', 'tp hcm', 'sai gon', 'ho chi minh', 'can tho'].some((k) => msgNorm.includes(k))) return 'Nam';
  return null;
}

function extractCategory(msgNorm) {
  let bestCat = null;
  let bestHits = 0;
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    const hits = kws.filter((kw) => msgNorm.includes(kw)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestCat = cat;
    }
  }
  return bestCat;
}

function findMentionedUniversities(msgNorm, ds) {
  const matched = [];
  const seen = new Set();
  for (const uni of ds.universities) {
    const uid = uni.id;
    const tCode = normalizeVi(uni.code);
    const tShort = normalizeVi(uni.short_name);
    const tName = normalizeVi(uni.name);
    const shortClean = tShort ? tName.replace(/^(dai hoc|hoc vien)\s+/, '').trim() : '';

    let hit = false;
    if (tCode && new RegExp(`\\b${escapeRegExp(tCode)}\\b`).test(msgNorm)) hit = true;
    else if (tShort && tShort.length >= 2 && new RegExp(`\\b${escapeRegExp(tShort)}\\b`).test(msgNorm)) hit = true;
    else if (shortClean && shortClean.length >= 5 && msgNorm.includes(shortClean)) hit = true;

    if (hit && !seen.has(uid)) {
      seen.add(uid);
      matched.push(uni);
    }
  }
  if (!matched.length && msgNorm.includes('bach khoa')) {
    for (const code of ['BKA', 'QSB', 'DDK']) {
      const u = ds.getUniversity(code);
      if (u) matched.push(u);
    }
  }
  return matched;
}

function advisorChatSync({ message = '', context = {} } = {}, ds) {
  const ctx = context || {};
  const msgNorm = normalizeVi(message);
  const reg2026 = ds.exam_metadata.priority_rules?.regulation_2026 || {};
  const validBlocks = new Set(Object.keys(ds.exam_metadata.exam_blocks));

  const msgScore = extractScoreFromMessage(msgNorm);
  const ctxScore = ctx.score;
  let effectiveScore = msgScore !== null ? msgScore : (ctxScore !== null && ctxScore !== undefined ? Number(ctxScore) : 25.5);
  effectiveScore = roundN(clamp(effectiveScore, 14.0, 30.0), 2);

  let examBlock = extractExamBlock(msgNorm, validBlocks) || String(ctx.exam_block || 'A00').toUpperCase();
  if (!validBlocks.has(examBlock)) examBlock = 'A00';

  let region = extractRegion(msgNorm) || ctx.region || null;
  if (region && ['', 'all', 'tat ca', 'toan quoc'].includes(normalizeVi(String(region)))) {
    region = null;
  }

  const maxTuition = ctx.max_tuition ?? null;
  const topHolland = (ctx.top_holland_codes || [])
    .map((c) => String(c).toUpperCase())
    .filter((c) => RIASEC_ORDER.includes(c));
  const wishlistIds = [...(ctx.wishlist_ids || [])];

  const category = extractCategory(msgNorm);
  const mentionedUnis = findMentionedUniversities(msgNorm, ds);
  let referencedMajors = [];
  let followUps = [];

  // Intent 0: Thông tư 06/2026/TT-BGDĐT
  if (['thong tu 06', '06/2026', 'quy che moi', 'quy che 2026', 'quy che 2027'].some((k) => msgNorm.includes(k))) {
    const officialFloor = Number(reg2026.hoc_ba_official_floor_2026 ?? 15.0);
    const safeFloor = Number(reg2026.hoc_ba_min_thpt_score ?? 16.0);
    const maxMethods = Math.trunc(Number(reg2026.max_admission_methods ?? 5));
    const maxWishes = Math.trunc(Number(reg2026.max_wishes ?? 15));
    const pedRank = Math.trunc(Number(reg2026.pedagogy_max_wish_rank ?? 5));
    const maxFl = Number(reg2026.max_foreign_lang_bonus_30 ?? 1.5);
    const maxTotal = Number(reg2026.max_certificate_bonus_30 ?? 3.0);

    const reply =
      '### Điểm mới cốt lõi trong Thông tư 06/2026/TT-BGDĐT (áp dụng tuyển sinh 2026–2027)\n\n' +
      '- **Quy đổi bách phân vị bắt buộc**: Mọi phương thức/tổ hợp (THPT, ĐGNL HSA/V-ACT, ĐGTD TSA, Học bạ) phải quy đổi tương đương về cùng thang điểm dựa trên phân vị.\n' +
      `- **Siết xét Học bạ THPT**: Bắt buộc dùng đủ **6 học kỳ** (Toán hoặc Ngữ văn chiếm \`>= 1/3\` trọng số) và thí sinh phải đạt ngưỡng sàn 3 môn thi tốt nghiệp THPT tối thiểu **\`${officialFloor.toFixed(1)}/30\`** (văn bản ban hành chính thức; mốc tham khảo an toàn **\`${safeFloor.toFixed(1)}/30\`**).\n` +
      `- **Giới hạn nguyện vọng & phương thức**: Mỗi trường tối đa **\`${maxMethods}\` phương thức** xét tuyển; thí sinh đăng ký tối đa **\`${maxWishes}\` nguyện vọng** (riêng ngành **Sư phạm** chỉ xét trong phạm vi **\`NV1 – NV${pedRank}\`**).\n` +
      `- **Chứng chỉ ngoại ngữ (IELTS...) không tính lặp**: Chỉ chọn quy đổi điểm môn Tiếng Anh **HOẶC** cộng điểm khuyến khích tối đa **\`${maxFl.toFixed(1)}/30\`**; tổng mọi điểm cộng toàn hồ sơ không vượt quá **\`${maxTotal.toFixed(1)}/30\`**.\n` +
      '- **Điểm ưu tiên khu vực/đối tượng**: Giữ nguyên công thức giảm tuyến tính từ mốc `22,5/30` (`[(30 - điểm)/7,5] × ưu tiên gốc`).';

    return {
      reply_markdown: reply,
      referenced_majors: [],
      follow_up_prompts: [
        `${effectiveScore.toFixed(2)} điểm khối ${examBlock} năm 2027 nên chọn trường nào?`,
        'Điểm ưu tiên KV1 trên 22.5 tính thế nào?',
        'Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027',
      ],
    };
  }

  // Intent 1: MOET Priority Rules
  if (['uu tien', 'kv1', 'kv2', 'ut1', 'ut2', '22.5', '22,5', 'cong diem khu vuc'].some((k) => msgNorm.includes(k))) {
    let regionCode = 'KV1';
    for (const rc of ['KV2-NT', 'KV1', 'KV2', 'KV3']) {
      if (msgNorm.includes(normalizeVi(rc))) {
        regionCode = rc;
        break;
      }
    }
    let policyCode = 'NONE';
    for (const pc of ['UT1', 'UT2']) {
      if (msgNorm.includes(normalizeVi(pc))) {
        policyCode = pc;
        break;
      }
    }
    const sampleScore = msgScore !== null ? msgScore : (ctxScore !== null && ctxScore !== undefined ? Number(ctxScore) : 24.0);
    const calc = calculateMoetPriority(sampleScore, regionCode, policyCode, ds);

    const reply =
      `### Quy tắc tính điểm ưu tiên Bộ GD&ĐT (giữ nguyên theo Thông tư 06/2026/TT-BGDĐT)\n\n` +
      `- **Dưới 22,5 điểm**: Giữ nguyên **100%** điểm ưu tiên khu vực + đối tượng.\n` +
      `- **Từ 22,5 điểm trở lên**: Áp dụng công thức giảm tuyến tính:\n` +
      `  \`Điểm ưu tiên thực nhận = [(30 - Tổng điểm 3 môn) / 7,5] × Mức ưu tiên quy định\`\n\n` +
      `**Mức ưu tiên gốc theo quy chế**:\n` +
      `- Khu vực: \`KV1 (+0,75)\` · \`KV2-NT (+0,50)\` · \`KV2 (+0,25)\` · \`KV3 (0,00)\`\n` +
      `- Đối tượng: \`UT1 (+2,00)\` · \`UT2 (+1,00)\`\n\n` +
      `**Ví dụ tính ngay cho mức ${sampleScore.toFixed(2)} điểm (${calc.region_code} + ${calc.policy_code})**:\n` +
      `- Ưu tiên gốc: \`+${calc.raw_bonus.toFixed(2)}đ\`\n` +
      `- Hệ số giảm: \`${calc.taper_ratio.toFixed(4)}\` → Thực nhận: **\`+${calc.effective_bonus.toFixed(2)}đ\`** (giảm \`${calc.tapered_loss.toFixed(2)}đ\`)\n` +
      `- **Điểm xét tuyển cuối cùng: \`${calc.final_score.toFixed(2)}/30\`**.`;

    return {
      reply_markdown: reply,
      referenced_majors: [],
      follow_up_prompts: [
        `${calc.final_score.toFixed(2)} điểm khối ${examBlock} năm 2027 nên chọn ngành nào?`,
        'Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?',
        'Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027',
      ],
    };
  }

  // Intent 2: IELTS / HSA / V-ACT / TSA / Học bạ conversion
  if (['ielts', 'hsa', 'v-act', 'vact', 'tsa', 'dgnl', 'dgtd', 'danh gia nang luc', 'danh gia tu duy', 'hoc ba', 'quy doi'].some((k) => msgNorm.includes(k))) {
    const lines = ['### Bảng quy đổi điểm đa phương thức (Phổ điểm 2026 & Thông tư 06/2026/TT-BGDĐT)\n'];
    const ieltsM = msgNorm.match(/ielts\s*(\d(?:[.,]\d)?)/);
    if (ieltsM || msgNorm.includes('ielts')) {
      const band = ieltsM ? Number(ieltsM[1].replace(',', '.')) : 6.5;
      const info = lookupIeltsBand(band, ds.exam_metadata);
      if (info && info.eligible) {
        lines.push(
          `- **IELTS ${info.label}**: Quy đổi **\`${info.english_10.toFixed(1)}/10\`** môn Tiếng Anh ` +
            `**HOẶC** cộng điểm khuyến khích tối đa **\`+${info.bonus_30.toFixed(2)}đ\`** (không tính lặp theo Thông tư 06/2026; tổng điểm cộng \`<= 3,0/30\`). *${info.note}*`
        );
      } else {
        lines.push('- Chứng chỉ IELTS từ **5.0 trở lên** mới bắt đầu được quy đổi 8,0 điểm Tiếng Anh tại nhiều trường.');
      }
    }

    const hsaM = msgNorm.match(/(?:hsa|dgnl ha noi)\s*(\d{2,3}(?:[.,]\d)?)/);
    const vactM = msgNorm.match(/(?:v-?act|dgnl tphcm|dgnl tp hcm)\s*(\d{3,4})/);
    const tsaM = msgNorm.match(/(?:tsa|dgtd)\s*(\d{2,3}(?:[.,]\d)?)/);

    if (hsaM) {
      const rawV = Number(hsaM[1].replace(',', '.'));
      const conv = convertScoreSync({ method: 'HSA', raw_score: rawV, exam_block: examBlock }, ds);
      lines.push(
        `- **ĐGNL ĐHQGHN (HSA 2026) ${rawV}/150** ≈ **\`${conv.converted_base_30.toFixed(2)}/30\`** THPT 2026 ` +
          `(Top \`${conv.top_percent.toFixed(1)}%\` khối ${examBlock}).`
      );
      effectiveScore = conv.final_score;
    } else if (vactM) {
      const rawV = Number(vactM[1]);
      const conv = convertScoreSync({ method: 'V-ACT', raw_score: rawV, exam_block: examBlock }, ds);
      lines.push(
        `- **ĐGNL ĐHQG TP.HCM (V-ACT 2026) ${rawV}/1200** ≈ **\`${conv.converted_base_30.toFixed(2)}/30\`** THPT 2026 ` +
          `(Top \`${conv.top_percent.toFixed(1)}%\` khối ${examBlock}).`
      );
      effectiveScore = conv.final_score;
    } else if (tsaM) {
      const rawV = Number(tsaM[1].replace(',', '.'));
      const conv = convertScoreSync({ method: 'TSA', raw_score: rawV, exam_block: examBlock }, ds);
      lines.push(
        `- **ĐGTD Bách khoa HN (TSA 2026) ${rawV}/100** ≈ **\`${conv.converted_base_30.toFixed(2)}/30\`** THPT 2026 ` +
          `(Top \`${conv.top_percent.toFixed(1)}%\` khối ${examBlock}).`
      );
      effectiveScore = conv.final_score;
    } else {
      const conv = convertScoreSync({ method: 'THPT', raw_score: effectiveScore, exam_block: examBlock }, ds);
      const eq = conv.equivalents;
      lines.push(
        `- Với mặt bằng **\`${effectiveScore.toFixed(2)}/30\` THPT 2026**, mức quy đổi bách phân vị tương đương là:\n` +
          `  - **HSA 2026 (ĐHQGHN, TB 79,39/150)**: \`~${eq.hsa.toFixed(1)}/150\`\n` +
          `  - **V-ACT 2026 (ĐHQG TP.HCM, TB 681/1200)**: \`~${eq.vact.toFixed(1)}/1200\`\n` +
          `  - **TSA 2026 (ĐH Bách khoa HN, TB 54,96/100)**: \`~${eq.tsa.toFixed(2)}/100\``
      );
      lines.push(
        '- **Xét Học bạ THPT (Thông tư 06/2026)**: Bắt buộc dùng đủ **6 học kỳ** (Toán/Văn `>= 1/3` trọng số) kèm sàn thi tốt nghiệp THPT **`15,0/30`** chính thức (`16,0/30` mốc an toàn); ví dụ 27,0 học bạ quy đổi tương đương `~24,8` điểm THPT 2026.'
      );
    }

    lines.push('\nBạn có thể mở tab **Quy đổi Điểm** để tính chính xác kèm điểm ưu tiên khu vực & đối tượng.');
    return {
      reply_markdown: lines.join('\n'),
      referenced_majors: [],
      follow_up_prompts: [
        `${effectiveScore.toFixed(2)} điểm khối ${examBlock} năm 2027 nên chọn trường nào?`,
        'Điểm ưu tiên KV1 trên 22.5 tính thế nào?',
        'So sánh điểm chuẩn 2026 và dự báo 2027 của HUST vs UET',
      ],
    };
  }

  // Intent 3: Compare 2+ universities
  if (mentionedUnis.length >= 2 && ['so sanh', 'vs', 'hay', 'khac nhau', 'nen chon'].some((k) => msgNorm.includes(k))) {
    const uPair = mentionedUnis.slice(0, 3);
    const lines = [`### So sánh nhanh 2026–2027: ${uPair.map((u) => u.short_name).join(' vs ')}\n`];
    for (const u of uPair) {
      let uMajors = u.majors || [];
      if (category) {
        const catM = uMajors.filter((m) => m.category === category);
        if (catM.length) uMajors = catM;
      }
      const enrichedList = uMajors
        .map((m) => enrichMajor(m, u, effectiveScore))
        .sort((a, b) => b.predicted_2027 - a.predicted_2027);
      const c26Min = Math.min(...enrichedList.map((x) => x.cutoff_2026));
      const c26Max = Math.max(...enrichedList.map((x) => x.cutoff_2026));
      const p27Min = Math.min(...enrichedList.map((x) => x.predicted_2027));
      const p27Max = Math.max(...enrichedList.map((x) => x.predicted_2027));
      lines.push(
        `- **${u.name} (${u.short_name} · ${u.code})** — ${u.city} (${u.type}, ${u.tier}):\n` +
          `  - Học phí tham khảo: **\`${u.tuition_min_m} – ${u.tuition_max_m} triệu/năm\`**\n` +
          `  - Điểm chuẩn chính thức 2026: **\`${c26Min.toFixed(2)} – ${c26Max.toFixed(2)}\`** → Dự báo 2027: **\`${p27Min.toFixed(2)} – ${p27Max.toFixed(2)}\`**\n` +
          `  - Điểm nổi bật: ${u.highlights}`
      );
      referencedMajors.push(...enrichedList.slice(0, 2));
    }
    lines.push(
      `\nVới mức điểm **\`${effectiveScore.toFixed(2)}\`**, bạn có thể nhấn **So sánh** trên từng ngành bên dưới để xem biểu đồ điểm chuẩn 6 năm \`2022–2027\` chồng lớp.`
    );
    return {
      reply_markdown: lines.join('\n'),
      referenced_majors: referencedMajors.slice(0, 6),
      follow_up_prompts: [
        `Với ${effectiveScore.toFixed(2)} điểm khối ${examBlock}, ngành nào ở ${uPair[0].short_name} vừa sức 2027?`,
        'Chiến lược xếp tối đa 15 nguyện vọng chống trượt 2027',
        'Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?',
      ],
    };
  }

  // Intent 4: Wishlist ordering strategy
  if (['nguyen vong', 'xep nv', 'loc ao', 'truot', 'chien luoc', 'wishlist'].some((k) => msgNorm.includes(k))) {
    const maxWishes = Math.trunc(Number(reg2026.max_wishes ?? 15));
    const pedRank = Math.trunc(Number(reg2026.pedagogy_max_wish_rank ?? 5));
    const lines = [
      '### Chiến lược sắp xếp Nguyện vọng 2027 (Lọc ảo Bộ GD&ĐT & Thông tư 06/2026)\n',
      `Hệ thống lọc ảo duyệt **tuần tự từ NV1 trở xuống** (trúng tuyển 01 NV cao nhất và dừng xét NV dưới). Theo Thông tư 06/2026/TT-BGDĐT, thí sinh được đăng ký tối đa **\`${maxWishes}\` nguyện vọng** (riêng ngành **Sư phạm** chỉ xét trong **\`NV1–NV${pedRank}\`**). Công thức 3 tầng chuẩn HUST Pathfinder:\n`,
      '1. **Tầng 1 — Mơ ước / Thử thách (NV1–NV2, xác suất < 40%)**: Đặt ngành yêu thích nhất, dự báo 2027 cao hơn điểm của bạn `0,5 – 1,5đ`.\n',
      '2. **Tầng 2 — Mục tiêu / Vừa sức (NV3–NV5, xác suất 40% – 69,9%)**: Trọng tâm thực tế, chênh lệch khoảng `±0,5đ` so với dự báo 2027.\n',
      '3. **Tầng 3 — An toàn / Chốt chặn (NV6+, xác suất ≥ 70%)**: Bắt buộc có ít nhất **1–2 ngành** thấp hơn điểm của bạn `≥ 1,0đ` để đảm bảo không trượt toàn bộ.\n',
    ];

    if (wishlistIds.length) {
      const opt = optimizeWishlistSync({ score: effectiveScore, exam_block: examBlock, major_ids: wishlistIds }, ds);
      const pm = opt.portfolio_metrics;
      lines.push(
        `**Đánh giá nhanh danh sách ${pm.total} NV hiện tại của bạn (${effectiveScore.toFixed(2)}đ · ${examBlock})**:\n` +
          `- Phân bổ: **\`${pm.reach_count} Thử thách\`** · **\`${pm.match_count} Vừa sức\`** · **\`${pm.safe_count} An toàn\`**\n` +
          `- Xác suất đỗ ít nhất 1 NV: **\`${pm.overall_admission_prob_pct.toFixed(1)}%\`** (${pm.risk_level})`
      );
      for (const w of opt.warnings.slice(0, 2)) lines.push(`- ⚠️ ${w}`);
      referencedMajors = (opt.suggested_safe_additions.length ? opt.suggested_safe_additions : opt.optimized_order).slice(0, 4);
    } else {
      const pool = ds.allMajors
        .filter(([m, u]) => (m.exam_blocks || []).includes(examBlock) && (!region || normalizeVi(u.region) === normalizeVi(String(region))))
        .map(([m, u]) => enrichMajor(m, u, effectiveScore));
      const reaches = pool.filter((x) => x.tier_code === 'LOW').sort((a, b) => Math.abs(a.margin) - Math.abs(b.margin)).slice(0, 2);
      const matches = pool.filter((x) => x.tier_code === 'MID').sort((a, b) => Math.abs(a.margin) - Math.abs(b.margin)).slice(0, 2);
      const safes = pool.filter((x) => x.tier_code === 'HIGH').sort((a, b) => b.predicted_2027 - a.predicted_2027).slice(0, 2);
      referencedMajors = [...reaches, ...matches, ...safes];
      lines.push(
        `**Gợi ý khung NV mẫu 2027 cho mức \`${effectiveScore.toFixed(2)}đ\` khối \`${examBlock}\`**: ` +
          `Đã chọn sẵn ${referencedMajors.length} ngành phân tầng Thử thách → Vừa sức → An toàn bên dưới để bạn bấm **+ Thêm NV** ngay.`
      );
    }

    return {
      reply_markdown: lines.join('\n'),
      referenced_majors: referencedMajors.slice(0, 6),
      follow_up_prompts: [
        `Với ${effectiveScore.toFixed(2)}đ khối ${examBlock}, nhóm ngành An toàn 2027 tốt nhất là gì?`,
        'Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?',
        'Điểm ưu tiên KV1 trên 22.5 tính thế nào?',
      ],
    };
  }

  // Intent 5 & Default
  const uniIdsFilter = new Set(mentionedUnis.map((u) => u.id));
  let pool = [];
  for (const [major, uni] of ds.allMajors) {
    if (uniIdsFilter.size && !uniIdsFilter.has(uni.id)) continue;
    if (!uniIdsFilter.size && !(major.exam_blocks || []).includes(examBlock)) continue;
    if (region && !uniIdsFilter.size && normalizeVi(uni.region) !== normalizeVi(String(region))) continue;
    if (category && major.category !== category) continue;
    if (maxTuition !== null && maxTuition !== undefined && Number(major.tuition_m) > Number(maxTuition)) continue;
    pool.push(enrichMajor(major, uni, effectiveScore));
  }

  if (!pool.length && (category || region || maxTuition !== null)) {
    for (const [major, uni] of ds.allMajors) {
      if (uniIdsFilter.size && !uniIdsFilter.has(uni.id)) continue;
      if (category && major.category !== category) continue;
      pool.push(enrichMajor(major, uni, effectiveScore));
    }
  }

  if (topHolland.length) {
    pool.sort((a, b) => {
      const ha = a.holland_codes.some((c) => topHolland.includes(c)) ? 1 : 0;
      const hb = b.holland_codes.some((c) => topHolland.includes(c)) ? 1 : 0;
      if (hb !== ha) return hb - ha;
      const d1 = Math.abs(Number(a.margin ?? 0)) - Math.abs(Number(b.margin ?? 0));
      if (d1 !== 0) return d1;
      return Number(b.predicted_2027) - Number(a.predicted_2027);
    });
  } else {
    pool.sort((a, b) => {
      const d1 = Math.abs(Number(a.margin ?? 0)) - Math.abs(Number(b.margin ?? 0));
      if (d1 !== 0) return d1;
      return Number(b.predicted_2027) - Number(a.predicted_2027);
    });
  }

  const topPicks = pool.slice(0, 6);
  const scopeParts = [`mức điểm **\`${effectiveScore.toFixed(2)}\`**`, `khối **\`${examBlock}\`**`];
  if (category) scopeParts.push(`nhóm ngành **\`${category}\`**`);
  if (mentionedUnis.length) scopeParts.push(`trường **\`${mentionedUnis.slice(0, 3).map((u) => u.short_name).join(', ')}\`**`);
  if (region && !mentionedUnis.length) scopeParts.push(`khu vực **Miền ${region}**`);
  if (topHolland.length) scopeParts.push(`mã Holland **\`${topHolland.slice(0, 2).join('-')}\`**`);

  const lines = [`### Gợi ý tuyển sinh HUST Pathfinder 2027 dựa trên ${scopeParts.join(', ')}\n`];
  if (!topPicks.length) {
    lines.push('Hiện chưa tìm thấy ngành khớp chính xác toàn bộ bộ lọc. Bạn hãy thử mở rộng khu vực, mức học phí hoặc đổi khối thi.');
  } else {
    const safeN = pool.filter((x) => x.tier_code === 'HIGH').length;
    const matchN = pool.filter((x) => x.tier_code === 'MID').length;
    const reachN = pool.filter((x) => x.tier_code === 'LOW').length;
    lines.push(
      `Dựa trên chuỗi điểm chuẩn thực tế \`2022–2026\`, hệ thống lọc được **${pool.length} ngành phù hợp** (\`${safeN} An toàn\` · \`${matchN} Vừa sức\` · \`${reachN} Thử thách\`). ` +
        `Dưới đây là ${topPicks.length} lựa chọn sát điểm của bạn nhất cho kỳ tuyển sinh 2027:\n`
    );
    topPicks.forEach((m, idx) => {
      lines.push(
        `${idx + 1}. **${m.major_name}** — *${m.university_name} (${m.university_short_name})*\n` +
          `   - Điểm chuẩn 2026: \`${m.cutoff_2026.toFixed(2)}\` → Dự báo 2027: **\`${m.predicted_2027.toFixed(2)}\`** ` +
          `\`[${m.ci_low.toFixed(2)}–${m.ci_high.toFixed(2)}]\` · Xác suất: **\`${m.probability_pct.toFixed(1)}%\` (${m.tier})**\n` +
          `   - Học phí: \`${m.tuition_m.toFixed(1)} tr/năm\` · Lương khởi điểm: \`${m.avg_starting_salary_m}\` · Nhu cầu: \`${m.demand_trend}\``
      );
    });
  }

  return {
    reply_markdown: lines.join('\n'),
    referenced_majors: topPicks,
    follow_up_prompts: [
      `Chiến lược xếp tối đa 15 nguyện vọng cho mức ${effectiveScore.toFixed(2)}đ khối ${examBlock}`,
      'Quy chế mới Thông tư 06/2026 xét Học bạ và IELTS có gì mới?',
      'So sánh HUST và UET về điểm chuẩn 2026 và dự báo 2027',
    ],
  };
}

// ---------------------------------------------------------------------------
// Public Local Engine API (mirrors /api/v1/* 1:1)
// ---------------------------------------------------------------------------

export const localEngine = {
  async getHealth() {
    const ds = await getStore();
    return {
      status: 'ok',
      universities_count: ds.universities.length,
      majors_count: ds.allMajors.length,
      version: '2.0.0',
      academic_year: ds.exam_metadata.academic_year ?? 2027,
      reference_exam_year: ds.exam_metadata.reference_exam_year ?? 2026,
      mode: 'static',
    };
  },

  async getMetadata() {
    const ds = await getStore();
    const meta = ds.exam_metadata;
    const priorityRules = meta.priority_rules || {};
    return {
      metadata_version: meta.metadata_version || '2027.1',
      academic_year: meta.academic_year ?? 2027,
      reference_exam_year: meta.reference_exam_year ?? 2026,
      source_note: meta.source_note || '',
      sources: meta.sources || [],
      regulation_2026: priorityRules.regulation_2026 || {},
      exam_blocks: meta.exam_blocks,
      priority_rules: priorityRules,
      conversion_curves: meta.conversion_curves,
      categories: ds.categories,
      regions: ds.regions,
      types: ds.types,
      tiers: ds.tiers,
      stats: {
        universities_count: ds.universities.length,
        majors_count: ds.allMajors.length,
      },
    };
  },

  async getUniversities(params = {}) {
    const ds = await getStore();
    const {
      q = null,
      region = null,
      type = null,
      tier = null,
      category = null,
      exam_block = null,
      min_cutoff = null,
      max_cutoff = null,
      max_tuition = null,
      sort_by = 'predicted_desc',
      student_score = null,
    } = params;

    const qNorm = normalizeVi(q);
    const qTokens = qNorm ? qNorm.split(' ').filter(Boolean) : [];
    const rNormRaw = normalizeVi(region);
    const regionNorm = region && !['', 'all', 'tat ca', 'toan quoc'].includes(rNormRaw) ? rNormRaw : '';
    const tNormRaw = normalizeVi(type);
    const typeNorm = type && !['', 'all', 'tat ca'].includes(tNormRaw) ? tNormRaw : '';
    const tierNormRaw = normalizeVi(tier);
    const tierNorm = tier && !['', 'all', 'tat ca'].includes(tierNormRaw) ? tierNormRaw : '';
    const cNormRaw = normalizeVi(category);
    const catNorm = category && !['', 'all', 'tat ca'].includes(cNormRaw) ? cNormRaw : '';
    let blockKey = String(exam_block || '').trim().toUpperCase();
    if (['', 'ALL', 'TẤT CẢ'].includes(blockKey)) blockKey = '';

    const sScore = student_score !== null && student_score !== undefined && student_score !== '' ? Number(student_score) : null;
    const minCut = min_cutoff !== null && min_cutoff !== undefined && min_cutoff !== '' ? Number(min_cutoff) : null;
    const maxCut = max_cutoff !== null && max_cutoff !== undefined && max_cutoff !== '' ? Number(max_cutoff) : null;
    const maxTuit = max_tuition !== null && max_tuition !== undefined && max_tuition !== '' ? Number(max_tuition) : null;

    const filteredUniversities = [];
    const filteredMajors = [];

    for (const uni of ds.universities) {
      if (regionNorm && normalizeVi(uni.region || '') !== regionNorm) continue;
      if (typeNorm && normalizeVi(uni.type || '') !== typeNorm) continue;
      if (tierNorm && normalizeVi(uni.tier || '') !== tierNorm) continue;

      const uid = String(uni.id).toUpperCase();
      const uniText = ds.uniSearchIndex.get(uid) || '';
      const uniMatchesQ = qTokens.length > 0 && qTokens.every((tok) => uniText.includes(tok));

      const matchedUniMajors = [];
      for (const major of uni.majors || []) {
        const mid = String(major.major_id);
        if (qTokens.length && !uniMatchesQ) {
          const combined = `${uniText} ${ds.majorSearchIndex.get(mid) || ''}`;
          if (!qTokens.every((tok) => combined.includes(tok))) continue;
        }
        if (catNorm && normalizeVi(major.category || '') !== catNorm) continue;
        if (blockKey && !(major.exam_blocks || []).includes(blockKey)) continue;
        if (maxTuit !== null && Number(major.tuition_m || 0) > maxTuit) continue;

        const enriched = enrichMajor(major, uni, sScore);
        const refCutoff = enriched.predicted_2027;
        if (minCut !== null && refCutoff < minCut) continue;
        if (maxCut !== null && refCutoff > maxCut) continue;

        matchedUniMajors.push(enriched);
        filteredMajors.push(enriched);
      }

      if (matchedUniMajors.length) {
        const { majors: _omit, ...rest } = uni;
        filteredUniversities.push({
          ...rest,
          majors_count: matchedUniMajors.length,
          min_predicted_2027: Math.min(...matchedUniMajors.map((m) => m.predicted_2027)),
          max_predicted_2027: Math.max(...matchedUniMajors.map((m) => m.predicted_2027)),
          majors: matchedUniMajors,
        });
      }
    }

    const sortKey = String(sort_by || 'predicted_desc').trim().toLowerCase();
    filteredMajors.sort((a, b) => {
      if (sortKey === 'predicted_asc') return a.predicted_2027 - b.predicted_2027 || a.major_id.localeCompare(b.major_id);
      if (sortKey === 'cutoff_desc') return b.cutoff_2026 - a.cutoff_2026 || a.major_id.localeCompare(b.major_id);
      if (sortKey === 'cutoff_asc') return a.cutoff_2026 - b.cutoff_2026 || a.major_id.localeCompare(b.major_id);
      if (sortKey === 'probability_desc') {
        const pa = a.probability_pct ?? -1.0;
        const pb = b.probability_pct ?? -1.0;
        return pb - pa || b.predicted_2027 - a.predicted_2027;
      }
      if (sortKey === 'tuition_asc') return a.tuition_m - b.tuition_m || b.predicted_2027 - a.predicted_2027;
      if (sortKey === 'tuition_desc') return b.tuition_m - a.tuition_m || b.predicted_2027 - a.predicted_2027;
      if (sortKey === 'quota_desc') return b.quota_2027 - a.quota_2027 || b.predicted_2027 - a.predicted_2027;
      if (sortKey === 'name_asc') return normalizeVi(a.major_name).localeCompare(normalizeVi(b.major_name)) || a.major_id.localeCompare(b.major_id);
      return b.predicted_2027 - a.predicted_2027 || a.major_id.localeCompare(b.major_id);
    });

    return {
      total_universities: filteredUniversities.length,
      total_majors: filteredMajors.length,
      universities: filteredUniversities,
      majors: filteredMajors,
    };
  },

  async getUniversity(uniId) {
    const ds = await getStore();
    const uni = ds.getUniversity(uniId);
    if (!uni) throw new Error(`Không tìm thấy trường với mã '${uniId}'.`);
    const enrichedMajors = (uni.majors || [])
      .map((m) => enrichMajor(m, uni))
      .sort((a, b) => b.predicted_2027 - a.predicted_2027 || a.major_id.localeCompare(b.major_id));
    const { majors: _omit, ...rest } = uni;
    return {
      ...rest,
      majors_count: enrichedMajors.length,
      majors: enrichedMajors,
    };
  },

  async getMajorDetail(majorId, { student_score = null, exam_block = null } = {}) {
    const ds = await getStore();
    const pair = ds.getMajor(majorId);
    if (!pair) throw new Error(`Không tìm thấy ngành với mã '${majorId}'.`);
    const [major, uni] = pair;
    const sScore = student_score !== null && student_score !== undefined && student_score !== '' ? Number(student_score) : null;
    const enriched = enrichMajor(major, uni, sScore);
    const baseScore = sScore !== null ? sScore : enriched.predicted_2027;
    const sensitivity = computeScoreSensitivity(major, baseScore);

    const blockKey = String(exam_block || '').trim().toUpperCase();
    const majorBlocks = new Set(major.exam_blocks || []);
    const altCandidates = [];

    for (const [otherM, otherU] of ds.allMajors) {
      if (otherM.major_id === major.major_id) continue;
      if (otherM.category !== major.category) continue;
      const otherEnriched = enrichMajor(otherM, otherU, sScore);
      const diff = otherEnriched.predicted_2027 - enriched.predicted_2027;
      if (diff > 1.0) continue;

      let scoreRank = 0;
      if (blockKey && (otherM.exam_blocks || []).includes(blockKey)) scoreRank += 3;
      else if ([...majorBlocks].some((b) => (otherM.exam_blocks || []).includes(b))) scoreRank += 2;
      if (otherU.region === uni.region) scoreRank += 2;
      if (diff >= -2.5 && diff <= -0.1) scoreRank += 2;

      altCandidates.push({ scoreRank, dist: Math.abs(diff + 0.8), item: otherEnriched });
    }

    altCandidates.sort((a, b) => {
      if (b.scoreRank !== a.scoreRank) return b.scoreRank - a.scoreRank;
      if (a.dist !== b.dist) return a.dist - b.dist;
      return a.item.major_id.localeCompare(b.item.major_id);
    });

    const { majors: _omit, ...uniSummary } = uni;
    return {
      ...enriched,
      university: uniSummary,
      sensitivity,
      alternatives: altCandidates.slice(0, 5).map((c) => c.item),
    };
  },

  async convertScore(body) {
    const ds = await getStore();
    return convertScoreSync(body, ds);
  },

  async predict(body) {
    const ds = await getStore();
    return predictAdmissionsSync(body, ds);
  },

  async getCareerQuestions() {
    const ds = await getStore();
    const ca = ds.career_assessment;
    return {
      assessment_name: ca.assessment_name || 'Trắc nghiệm Holland RIASEC',
      version: ca.version || '2027.1',
      scale: ca.scale,
      questions: ca.questions,
    };
  },

  async assessCareer(body) {
    const ds = await getStore();
    return assessCareerSync(body, ds);
  },

  async optimizeWishlist(body) {
    const ds = await getStore();
    return optimizeWishlistSync(body, ds);
  },

  async compareMajors(body) {
    const ds = await getStore();
    const years = [2022, 2023, 2024, 2025, 2026, 2027];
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
      enriched.cutoff_series = [
        histByYear.get(2022) ?? null,
        histByYear.get(2023) ?? null,
        histByYear.get(2024) ?? null,
        histByYear.get(2025) ?? null,
        histByYear.get(2026) ?? null,
        enriched.predicted_2027,
      ];
      enriched.university_highlights = uni.highlights || '';
      compared.push(enriched);
    }

    if (!compared.length) {
      throw new Error('Không tìm thấy mã ngành hợp lệ để so sánh.');
    }

    return {
      years,
      exam_block: String(body?.exam_block || 'A00').trim().toUpperCase(),
      student_score: sScore,
      majors: compared,
    };
  },

  async chatAdvisor(body) {
    const ds = await getStore();
    return advisorChatSync(body, ds);
  },
};
