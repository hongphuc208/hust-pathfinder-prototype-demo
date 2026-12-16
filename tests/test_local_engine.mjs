import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { localEngine } from '../frontend/js/local_engine.js';
import * as charts from '../frontend/js/charts.js';
import * as views from '../frontend/js/views.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function main() {
  // 1. Health & Metadata
  const health = await localEngine.getHealth();
  assert.equal(health.status, 'ok');
  assert.equal(health.universities_count, 35);
  assert.equal(health.majors_count, 170);
  assert.equal(health.academic_year, 2027);
  assert.equal(health.reference_exam_year, 2026);
  assert.equal(health.mode, 'static');

  const meta = await localEngine.getMetadata();
  assert.equal(meta.academic_year, 2027);
  assert.equal(meta.exam_blocks.A00.mean, 19.41);
  assert.equal(meta.exam_blocks.C00.mean, 17.23);

  // 2. MOET Priority Taper Edge Cases
  const c1 = await localEngine.convertScore({ method: 'THPT', raw_score: 21.0, region_code: 'KV1', policy_code: 'NONE' });
  assert.equal(c1.effective_bonus, 0.75);
  assert.equal(c1.final_score, 21.75);

  const c2 = await localEngine.convertScore({ method: 'THPT', raw_score: 24.0, region_code: 'KV1', policy_code: 'NONE' });
  assert.equal(c2.effective_bonus, 0.60);
  assert.equal(c2.final_score, 24.60);

  const c3 = await localEngine.convertScore({ method: 'THPT', raw_score: 27.0, region_code: 'KV1', policy_code: 'UT1' });
  assert.equal(c3.effective_bonus, 1.10);
  assert.equal(c3.final_score, 28.10);

  const c4 = await localEngine.convertScore({ method: 'THPT', raw_score: 30.0, region_code: 'KV1', policy_code: 'UT1' });
  assert.equal(c4.effective_bonus, 0.00);
  assert.equal(c4.final_score, 30.00);

  // 3. HOC_BA floor warning + IELTS replacement
  const hb = await localEngine.convertScore({ method: 'HOC_BA', raw_score: 27.0, exam_block: 'D01' });
  assert.equal(hb.converted_base_30, 24.80);
  assert.ok(hb.hoc_ba_floor_warning && hb.hoc_ba_floor_warning.includes('Thông tư 06/2026'));

  const ieltsRes = await localEngine.convertScore({
    method: 'THPT',
    raw_score: 24.0,
    exam_block: 'A01',
    ielts_band: 7.0,
    subject_scores: [8.5, 8.5, 7.0],
  });
  assert.equal(ieltsRes.converted_base_30, 27.0);
  assert.equal(ieltsRes.ielts_applied.applied_to_english, true);

  // 4. Predict 2027 & 2026 Official Anchors
  const pred = await localEngine.predict({ score: 25.5, exam_block: 'A00', limit: 200 });
  assert.equal(pred.summary.total, 135);
  assert.equal(pred.summary.safe_count, 74);
  assert.equal(pred.summary.match_count, 5);
  assert.equal(pred.summary.reach_count, 56);
  assert.equal(pred.predictions.length, 135);

  const bkaIt1 = await localEngine.getMajorDetail('BKA-IT1', { student_score: 25.5, exam_block: 'A00' });
  assert.equal(bkaIt1.cutoff_2026, 29.27);
  assert.equal(bkaIt1.cutoff_2026_provenance, 'official_2026');
  assert.equal(bkaIt1.history.length, 5);
  assert.equal(bkaIt1.sensitivity.length, 5);

  const bkaE10 = await localEngine.getMajorDetail('BKA-IT-E10', { student_score: 25.5, exam_block: 'A00' });
  assert.equal(bkaE10.cutoff_2026, 29.54);

  const khaAud = await localEngine.getMajorDetail('KHA-AUD', { student_score: 25.5, exam_block: 'A00' });
  assert.equal(khaAud.cutoff_2026, 28.84);

  // 5. Vietnamese Diacritic-Insensitive Search
  const unis = await localEngine.getUniversities({ q: 'bach khoa' });
  const codes = new Set(unis.universities.map((u) => u.code));
  assert.ok(codes.has('BKA') && codes.has('QSB') && codes.has('DDK'));

  // 6. Career Assessment
  const qs = await localEngine.getCareerQuestions();
  assert.equal(qs.questions.length, 18);
  const ans = {};
  qs.questions.forEach((q) => {
    ans[q.id] = q.dimension === 'I' ? 5 : (q.dimension === 'R' ? 4 : 2);
  });
  const career = await localEngine.assessCareer({ answers: ans, score: 25.5, exam_block: 'A00' });
  assert.deepEqual(career.top_codes, ['I', 'R']);
  assert.equal(career.recommended_majors.length, 15);

  // 7. Wishlist Optimize (>15 NV & Sư phạm > NV5)
  const wish = await localEngine.optimizeWishlist({
    score: 25.5,
    exam_block: 'A00',
    major_ids: ['BKA-IT1', 'SPH-SPT'],
  });
  assert.equal(wish.optimized_order.length, 2);
  assert.ok(wish.warnings.some((w) => w.includes('An toàn')));

  // 8. Compare 6-Year & AI Advisor
  const cmp = await localEngine.compareMajors({ major_ids: ['BKA-IT1', 'QHI-CN1'], score: 25.5, exam_block: 'A00' });
  assert.deepEqual(cmp.years, [2022, 2023, 2024, 2025, 2026, 2027]);
  assert.equal(cmp.majors[0].cutoff_series.length, 6);

  const chat = await localEngine.chatAdvisor({ message: 'Thông tư 06/2026 xét Học bạ và IELTS thế nào?', context: { score: 25.5, exam_block: 'A00' } });
  assert.ok(chat.reply_markdown.includes('Thông tư 06/2026'));

  // 9. Smoke Render SVG Charts & Views (0 NaN/undefined)
  const trendSvg = charts.renderCutoffTrendChart({
    history: bkaIt1.history,
    predicted_2027: bkaIt1.predicted_2027,
    ci_low: bkaIt1.ci_low,
    ci_high: bkaIt1.ci_high,
    student_score: 25.5,
  });
  assert.ok(trendSvg.includes('2027*') && !trendSvg.includes('NaN') && !trendSvg.includes('undefined'));

  const cmpSvg = charts.renderMultiMajorTrendChart({ years: cmp.years, majors: cmp.majors, student_score: 25.5 });
  assert.ok(cmpSvg.includes('2027*') && !cmpSvg.includes('NaN') && !cmpSvg.includes('undefined'));

  const bellSvg = charts.renderScoreDistributionChart({
    mean: pred.distribution.mean,
    std: pred.distribution.std,
    candidate_count: pred.distribution.candidate_count,
    top_30_count: pred.distribution.top_30_count,
    student_score: 25.5,
    top_percent: pred.top_percent,
    exam_block: 'A00',
  });
  assert.ok(bellSvg.includes('175.200') && !bellSvg.includes('NaN'));

  const radarSvg = charts.renderRiasecRadarChart(career.riasec_scores);
  assert.ok(radarSvg.includes('<polygon') && !radarSvg.includes('NaN'));

  const gaugeSvg = charts.renderProbabilityGauge({ probability_pct: 74.5 });
  assert.ok(gaugeSvg.includes('74.5%') && !gaugeSvg.includes('NaN'));

  const state = {
    activeTab: 'predict',
    theme: 'light',
    profile: { score: 25.5, exam_block: 'A00', method: 'THPT', raw_method_score: null },
    predictFilters: { region: '', category: '', max_tuition: 0, tier: 'ALL' },
    predictData: pred,
    converter: { method: 'THPT', raw_score: 24.0, exam_block: 'A00', region_code: 'KV1', policy_code: 'NONE', ielts_band: '', use_subjects: false, subject_scores: [8.0, 8.0, 8.0] },
    converterResult: c2,
    careerSubTab: 'riasec',
    careerStep: 0,
    careerQuestions: qs,
    careerAnswers: ans,
    careerFilters: { region: '', max_tuition: '' },
    careerResult: career,
    wishlistIds: ['BKA-IT1'],
    wishlistData: wish,
    compareIds: ['BKA-IT1', 'QHI-CN1'],
    compareData: cmp,
    exploreFilters: { q: '', region: '', category: '', exam_block: '', type: '', tier: '', max_tuition: '', sort_by: 'predicted_desc', viewMode: 'universities' },
    exploreData: unis,
    expandedUnis: new Set(['BKA']),
    advisorMessages: [{ role: 'assistant', text: chat.reply_markdown, referenced_majors: chat.referenced_majors }],
    advisorFollowUps: chat.follow_up_prompts,
    metadata: meta,
    loading: { predict: false, converter: false, career: false, wishlist: false, compare: false, explore: false, advisor: false, drawer: false },
    errors: { predict: null, converter: null, career: null, wishlist: null, compare: null, explore: null },
  };
  const rendered = [
    views.renderPredictTab(state),
    views.renderConverterTab(state),
    views.renderCareerTab(state),
    views.renderWishlistTab(state),
    views.renderExploreTab(state),
    views.renderMajorDrawerContent(bkaIt1, state),
  ];
  rendered.forEach((html, i) => {
    assert.ok(html.length > 200, `Rendered view ${i} too short`);
    assert.ok(!html.includes('NaN') && !html.includes('>undefined<'), `View ${i} leaked NaN/undefined`);
  });

  // 10. Confirm JSON byte parity between backend/data and frontend/data
  for (const fn of ['universities.json', 'exam_metadata.json', 'career_assessment.json']) {
    const b = await fs.readFile(path.join(rootDir, 'backend', 'data', fn), 'utf-8');
    const f = await fs.readFile(path.join(rootDir, 'frontend', 'data', fn), 'utf-8');
    assert.equal(f, b, `Dataset mismatch: ${fn}`);
  }

  console.log('ALL LOCAL ENGINE & PARITY CHECKS PASSED (10/10 suites)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
