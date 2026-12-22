import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { APP_CONFIG, computeMatchDelta, getMatchTier } from '../frontend/js/config.js';
import { ADMIN_MOCK_DATA, HUST_MENTORS, ROADMAP_DATA } from '../frontend/js/hust_proto_data.js';
import { localEngine } from '../frontend/js/local_engine.js';
import * as charts from '../frontend/js/charts.js';
import * as views from '../frontend/js/views.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const FORBIDDEN_UI_STRINGS = [
  '35 trường',
  '170 ngành',
  'Toàn quốc',
  'Dự đoán 2027',
  'Thông tư 06/2026',
  '15 NV',
  'HSA',
  'V-ACT',
  'Học bạ',
  '2027*',
  'UniMap',
  'Xác suất đỗ',
  '+ Thêm NV',
];

async function main() {
  // 1. Config flag sanity
  assert.equal(APP_CONFIG.DEMO_SCOPE, 'HUST_ONLY');
  assert.equal(APP_CONFIG.TARGET_SCHOOL_CODE, 'BKA');
  assert.equal(APP_CONFIG.APP_BADGE, 'Prototype v1');
  assert.equal(APP_CONFIG.SHOW_2027_PREDICTION, false);
  assert.equal(APP_CONFIG.SHOW_NATIONAL_DIST, false);
  assert.equal(APP_CONFIG.SHOW_15_WISHLIST, false);

  // 2. Canonical delta & tier helper
  assert.equal(computeMatchDelta(25.56, 25.55).deltaLabel, '+0.01 đ');
  assert.equal(getMatchTier(1.0).key, 'above');
  assert.equal(getMatchTier(0.99).key, 'near');
  assert.equal(getMatchTier(-0.5).key, 'near');
  assert.equal(getMatchTier(-0.51).key, 'below');

  // 3. HUST-only adapter (10 BKA majors, raw 35-school JSON intact on disk)
  const rawUnis = JSON.parse(await fs.readFile(path.join(rootDir, 'backend/data/universities.json'), 'utf-8'));
  assert.equal(rawUnis.length, 35, 'Original 35-school dataset must remain intact!');

  const health = await localEngine.getHealth();
  assert.equal(health.universities_count, 1);
  assert.equal(health.majors_count, 10);

  const allRes = await localEngine.getUniversities({ student_score: 25.5 });
  assert.equal(allRes.total_universities, 1);
  assert.equal(allRes.total_majors, 10);
  const shortCodes = allRes.majors.map((m) => m.short_code);
  for (const required of ['IT1', 'IT2', 'IT-E10', 'ET1', 'EE1', 'EE2', 'MS2', 'ME1', 'EM-E14', 'EM2']) {
    assert.ok(shortCodes.includes(required), `Missing HUST major ${required}`);
  }

  // 4. Default A01 · 25.50 has all 3 KPI tiers non-zero
  const pred = await localEngine.predict({ score: 25.5, exam_block: 'A01', q: '' });
  assert.ok(pred.summary.above_count >= 1, 'above_count should be >= 1');
  assert.ok(pred.summary.near_count >= 1, 'near_count should be >= 1');
  assert.ok(pred.summary.below_count >= 1, 'below_count should be >= 1');

  // Diacritic-insensitive search
  const searchIt1 = await localEngine.predict({ score: 25.5, exam_block: 'A01', q: 'khoa hoc may tinh' });
  assert.ok(searchIt1.predictions.some((m) => m.short_code === 'IT1'));

  // 5. Converter (HUST-only: THPT / TSA / IELTS / MOET Taper 22.50)
  const c1 = await localEngine.convertScore({ method: 'THPT', raw_score: 21.0, region_code: 'KV1', policy_code: 'NONE', exam_block: 'A01' });
  assert.equal(c1.final_score, 21.75);
  assert.deepEqual(Object.keys(c1.equivalents).sort(), ['thpt', 'tsa']);

  const c2 = await localEngine.convertScore({ method: 'THPT', raw_score: 24.0, region_code: 'KV1', policy_code: 'NONE', exam_block: 'A01' });
  assert.equal(c2.effective_bonus, 0.60);
  assert.equal(c2.final_score, 24.60);

  const cTsa = await localEngine.convertScore({ method: 'TSA', raw_score: 75.0, region_code: 'KV3', policy_code: 'NONE', exam_block: 'A01' });
  assert.equal(cTsa.method, 'TSA');
  assert.equal(cTsa.equivalents.tsa, 75.0);

  // Fallback hidden method (HSA -> THPT)
  const cFallback = await localEngine.convertScore({ method: 'HSA', raw_score: 100, region_code: 'KV3', policy_code: 'NONE', exam_block: 'A01' });
  assert.equal(cFallback.method, 'THPT');

  // 6. Compare 2–3 majors across 2022–2026 ONLY
  const cmp = await localEngine.compareMajors({ major_ids: ['IT1', 'IT2', 'ET1'], score: 25.5, exam_block: 'A01' });
  assert.deepEqual(cmp.years, [2022, 2023, 2024, 2025, 2026]);
  assert.equal(cmp.majors.length, 3);
  assert.equal(cmp.majors[0].cutoff_series.length, 5);

  // 7. Roadmap data completeness: IT1, IT2, ET1 × 8 HK × 3 C52 fields + seniorTip
  for (const code of ['IT1', 'IT2', 'ET1']) {
    const m = ROADMAP_DATA.majors[code];
    assert.ok(m, `Missing roadmap ${code}`);
    assert.equal(m.semesters.length, 8);
    m.semesters.forEach((s) => {
      assert.ok(s.courses.length >= 2);
      s.courses.forEach((course) => {
        assert.ok(course.whatItTeaches && course.difficulty >= 1 && course.careerApp && course.seniorTip);
      });
    });
  }

  // 8. Mentors & Admin seed data
  assert.equal(HUST_MENTORS.length, 3);
  assert.equal(ADMIN_MOCK_DATA.initialLeads.length, 2);
  assert.equal(ADMIN_MOCK_DATA.initialLeads.filter((l) => l.status === 'Chờ xử lý').length, 1);

  // 9. Career Holland (HUST-only top 3) & AI Advisor (C12.2 footer)
  const qs = await localEngine.getCareerQuestions();
  const ans = {};
  qs.questions.forEach((q) => { ans[q.id] = q.dimension === 'I' ? 5 : (q.dimension === 'R' ? 4 : 2); });
  const career = await localEngine.assessCareer({ answers: ans, score: 25.5, exam_block: 'A01' });
  assert.equal(career.recommended_majors.length, 3);
  assert.ok(career.recommended_majors.every((m) => m.university_code === 'BKA'));

  const chat = await localEngine.chatAdvisor({ message: 'Phân biệt nhanh IT1, IT2 và IT-E10 tại HUST', context: { score: 25.5, exam_block: 'A01' } });
  assert.ok(chat.reply_markdown.includes(APP_CONFIG.DISCLAIMER_C12_2));

  // 10. Render all 6 tabs + drawer + modals + HTML shell & check ZERO forbidden strings / NaN / undefined
  const detail = await localEngine.getMajorDetail('BKA-IT1', { student_score: 25.5 });
  const state = {
    activeTab: 'predict',
    theme: 'dark',
    profile: { score: 25.5, exam_block: 'A01', method: 'THPT' },
    allHustMajors: allRes.majors,
    predictFilters: { q: '', category: '', max_tuition: 0, tier: 'ALL' },
    predictData: pred,
    converter: { method: 'THPT', raw_score: 24.0, exam_block: 'A01', region_code: 'KV1', policy_code: 'NONE', ielts_band: '7.0', use_subjects: false, subject_scores: [8, 8, 8] },
    converterResult: c2,
    roadmapMajor: 'IT1',
    roadmapCatFilter: 'ALL',
    compareIds: ['IT1', 'IT2', 'ET1'],
    compareData: cmp,
    careerSubTab: 'ai',
    careerStep: 0,
    careerQuestions: qs,
    careerAnswers: ans,
    careerResult: career,
    advisorMessages: [{ role: 'assistant', text: chat.reply_markdown, referenced_majors: chat.referenced_majors }],
    advisorFollowUps: chat.follow_up_prompts,
    leadForm: { fullName: '', phone: '', majorCode: 'IT1', question: '', consent: false },
    adminLeads: ADMIN_MOCK_DATA.initialLeads,
    adminFilters: { status: 'ALL', q: '' },
    loading: { predict: false, converter: false, career: false, compare: false, advisor: false },
    errors: {},
  };

  const indexHtml = await fs.readFile(path.join(rootDir, 'frontend/index.html'), 'utf-8');
  const renderedAll = [
    ['index.html', indexHtml],
    ['#predict', views.renderPredictTab(state)],
    ['#converter', views.renderConverterTab(state)],
    ['#roadmap', views.renderRoadmapTab(state)],
    ['#compare', views.renderCompareTab(state)],
    ['#career-ai', views.renderCareerTab(state)],
    ['#career-holland', views.renderCareerTab({ ...state, careerSubTab: 'holland' })],
    ['#admin', views.renderAdminTab(state)],
    ['drawer', views.renderMajorDrawerContent(detail, state)],
    ['course-modal', views.renderCourseModalContent(ROADMAP_DATA.majors.IT1.semesters[0].courses[0], ROADMAP_DATA.majors.IT1, 'Học kỳ 1')],
    ['import-modal', views.renderAdminImportModalBody('diem_chuan_hust_2026.csv')],
    ['chart-trend', charts.renderCutoffTrendChart({ history: detail.history, student_score: 25.5 })],
    ['chart-multi', charts.renderMultiMajorTrendChart({ years: cmp.years, majors: cmp.majors, student_score: 25.5 })],
    ['chart-admin-bar', charts.renderAdminBarChart(ADMIN_MOCK_DATA.topSearchedMajors)],
    ['chart-admin-topics', charts.renderAdminTopicsChart(ADMIN_MOCK_DATA.topAiTopics)],
  ];

  for (const [label, html] of renderedAll) {
    assert.ok(html.length > 100, `${label} rendered too short`);
    assert.ok(!html.includes('NaN'), `${label} contains NaN`);
    assert.ok(!html.includes('>undefined<'), `${label} contains undefined`);
    for (const forbidden of FORBIDDEN_UI_STRINGS) {
      assert.ok(!html.includes(forbidden), `FORBIDDEN string "${forbidden}" found in ${label}`);
    }
  }

  // Verify C32 table has 7 criteria rows & C12.2 disclaimer appears on key views
  assert.equal((views.renderCompareTab(state).match(/<tr[\s>]/g) || []).length, 8, '1 header + 7 C32 rows');
  assert.ok(views.renderPredictTab(state).includes(APP_CONFIG.DISCLAIMER_C12_2));
  assert.ok(views.renderCareerTab(state).includes(APP_CONFIG.DISCLAIMER_C12_2));
  assert.ok(indexHtml.includes('Prototype v1'));
  assert.ok(indexHtml.includes('ai-widget-send-btn'));
  assert.ok(indexHtml.includes('step="0.01"'));

  // Verify CSS brace balance
  const css = await fs.readFile(path.join(rootDir, 'frontend/css/styles.css'), 'utf-8');
  const opens = (css.match(/\{/g) || []).length;
  const closes = (css.match(/\}/g) || []).length;
  assert.equal(opens, closes, `CSS brace mismatch: ${opens} != ${closes}`);

  console.log(`ALL PROTOTYPE v1 ACCEPTANCE CHECKS PASSED (${renderedAll.length} views/charts, 0 forbidden strings, CSS braces ${opens}/${closes})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
