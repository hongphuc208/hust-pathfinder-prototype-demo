/**
 * HUST Pathfinder — Prototype v1 Application Controller, Hash Router & Global State
 */

import { api } from './api.js';
import { APP_CONFIG } from './config.js';
import { ADMIN_MOCK_DATA, HUST_MENTORS, ROADMAP_DATA, extractShortCode } from './hust_proto_data.js';
import { STARTER_PROMPTS, escapeHtml, fmtScore, getNowTimestampVi } from './utils.js';
import {
  renderAdminImportModalBody,
  renderAdminTab,
  renderAdvisorChatMessages,
  renderCareerTab,
  renderCompareTab,
  renderConverterTab,
  renderCourseModalContent,
  renderMajorDrawerContent,
  renderPredictTab,
  renderRoadmapTab,
} from './views.js';

const VALID_TABS = new Set(['predict', 'converter', 'roadmap', 'compare', 'career', 'admin']);

const state = {
  activeTab: 'predict',
  theme: 'light',
  profile: {
    score: APP_CONFIG.DEFAULT_SCORE,
    exam_block: APP_CONFIG.DEFAULT_BLOCK,
    method: 'THPT',
  },
  allHustMajors: [],

  predictFilters: {
    q: '',
    category: '',
    max_tuition: 0,
    tier: 'ALL',
  },
  predictData: null,

  converter: {
    method: 'THPT',
    raw_score: 25.5,
    exam_block: 'A01',
    region_code: 'KV1',
    policy_code: 'NONE',
    ielts_band: '',
    use_subjects: false,
    subject_scores: [8.5, 8.5, 8.5],
  },
  converterResult: null,

  roadmapMajor: APP_CONFIG.DEFAULT_ROADMAP_MAJOR,
  roadmapCatFilter: 'ALL',

  compareIds: [...APP_CONFIG.DEFAULT_COMPARE_CODES],
  compareData: null,

  careerSubTab: 'ai', // Default sub-tab per Spec 1.6 & P1.3
  careerStep: 0,
  careerQuestions: null,
  careerAnswers: {},
  careerResult: null,

  advisorMessages: [],
  advisorFollowUps: [],
  floatingAdvisorOpen: false,

  leadForm: {
    fullName: '',
    phone: '',
    majorCode: 'IT1',
    question: '',
    consent: false,
  },

  adminLeads: [],
  adminFilters: {
    status: 'ALL',
    q: '',
  },
  adminImportFileName: '',

  activeDrawerMajorId: null,
  activeDrawerDetail: null,

  loading: {
    predict: false,
    converter: false,
    career: false,
    compare: false,
    advisor: false,
  },
  errors: {},
};

let searchDebounceTimer = null;

/* ============================================================================
   Persistence & Toast Helpers
   ============================================================================ */
function loadPersistedState() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.STATE_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.theme === 'dark' || saved.theme === 'light') state.theme = saved.theme;
      if (saved.profile && typeof saved.profile.score === 'number') {
        state.profile = { ...state.profile, ...saved.profile };
      }
      if (saved.converter) {
        const safeMethod = saved.converter.method === 'TSA' ? 'TSA' : 'THPT';
        state.converter = { ...state.converter, ...saved.converter, method: safeMethod };
      }
      if (saved.roadmapMajor && ROADMAP_DATA.majors[saved.roadmapMajor]) {
        state.roadmapMajor = saved.roadmapMajor;
      }
      if (saved.careerAnswers && typeof saved.careerAnswers === 'object') {
        state.careerAnswers = saved.careerAnswers;
      }
      if (saved.careerResult) state.careerResult = saved.careerResult;
    }

    const rawCompare = localStorage.getItem(APP_CONFIG.COMPARE_STORAGE_KEY);
    if (rawCompare) {
      const parsed = JSON.parse(rawCompare);
      if (Array.isArray(parsed)) {
        state.compareIds = parsed.slice(0, APP_CONFIG.MAX_COMPARE);
      }
    } else {
      state.compareIds = [...APP_CONFIG.DEFAULT_COMPARE_CODES];
    }

    const rawLeads = localStorage.getItem(APP_CONFIG.LEAD_STORAGE_KEY);
    if (rawLeads) {
      const parsed = JSON.parse(rawLeads);
      if (Array.isArray(parsed) && parsed.length) {
        state.adminLeads = parsed;
      } else {
        state.adminLeads = ADMIN_MOCK_DATA.initialLeads.map((l) => ({ ...l }));
      }
    } else {
      state.adminLeads = ADMIN_MOCK_DATA.initialLeads.map((l) => ({ ...l }));
    }
  } catch {
    state.compareIds = [...APP_CONFIG.DEFAULT_COMPARE_CODES];
    state.adminLeads = ADMIN_MOCK_DATA.initialLeads.map((l) => ({ ...l }));
  }
}

function savePersistedState() {
  try {
    localStorage.setItem(APP_CONFIG.STATE_STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      profile: state.profile,
      converter: state.converter,
      roadmapMajor: state.roadmapMajor,
      careerAnswers: state.careerAnswers,
      careerResult: state.careerResult,
    }));
    localStorage.setItem(APP_CONFIG.COMPARE_STORAGE_KEY, JSON.stringify(state.compareIds));
    localStorage.setItem(APP_CONFIG.LEAD_STORAGE_KEY, JSON.stringify(state.adminLeads));
  } catch {
    // Ignore storage quota errors
  }
}

function saveLeadsOnly() {
  try {
    localStorage.setItem(APP_CONFIG.LEAD_STORAGE_KEY, JSON.stringify(state.adminLeads));
  } catch {
    // Ignore
  }
}

function showToast(message, actionLink = null) {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = escapeHtml(message);
  if (actionLink?.label && actionLink?.tab) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = 'margin-left:8px;background:none;border:none;color:#fca5a5;font-weight:700;cursor:pointer;text-decoration:underline;padding:0;';
    btn.textContent = actionLink.label;
    btn.addEventListener('click', () => {
      switchTab(actionLink.tab);
      el.remove();
    });
    el.appendChild(btn);
  }
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

/* ============================================================================
   Theme, Chrome, Floating Compare Bar & FAB Visibility (Issues #6, #7)
   ============================================================================ */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const sun = document.getElementById('theme-icon-sun');
  const moon = document.getElementById('theme-icon-moon');
  if (sun && moon) {
    sun.hidden = state.theme === 'light';
    moon.hidden = state.theme === 'dark';
  }
}

function syncChrome() {
  const pillText = document.getElementById('score-pill-text');
  if (pillText) {
    pillText.textContent = `${state.profile.exam_block} · ${fmtScore(state.profile.score)} đ`;
  }

  const pendingCount = state.adminLeads.filter((l) => l.status === 'Chờ xử lý').length;
  const pendingBadge = document.getElementById('admin-pending-badge');
  if (pendingBadge) {
    pendingBadge.textContent = String(pendingCount);
    pendingBadge.hidden = pendingCount === 0;
  }

  const adminBtn = document.getElementById('global-admin-btn');
  if (adminBtn) adminBtn.classList.toggle('active', state.activeTab === 'admin');

  const quickBlock = document.getElementById('quick-block-select');
  const quickScore = document.getElementById('quick-score-input');
  if (quickBlock) quickBlock.value = state.profile.exam_block;
  if (quickScore) quickScore.value = fmtScore(state.profile.score);

  const advisorCtx = document.getElementById('floating-advisor-ctx');
  if (advisorCtx) {
    const holland = state.careerResult?.top_codes?.length ? state.careerResult.top_codes.join('-') : 'Chưa làm';
    advisorCtx.textContent = `${state.profile.exam_block} · ${fmtScore(state.profile.score)} đ · Holland: ${holland}`;
  }

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    if (btn.classList.contains('nav-tab') || btn.classList.contains('mobile-nav-btn')) {
      btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
    }
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const isActive = panel.dataset.panel === state.activeTab;
    panel.hidden = !isActive;
    panel.classList.toggle('active', isActive);
  });

  // Issue #7: Hide FAB on #admin or #career when AI sub-tab is active
  const fabWrap = document.getElementById('floating-advisor');
  if (fabWrap) {
    const hideFab = state.activeTab === 'admin' || (state.activeTab === 'career' && state.careerSubTab === 'ai');
    fabWrap.hidden = hideFab;
    if (hideFab && state.floatingAdvisorOpen) {
      state.floatingAdvisorOpen = false;
      const fabDrawer = document.getElementById('floating-advisor-drawer');
      const fabToggle = document.getElementById('floating-advisor-toggle');
      if (fabDrawer) fabDrawer.hidden = true;
      if (fabToggle) fabToggle.setAttribute('aria-expanded', 'false');
    }
  }

  renderFloatingCompareBar();
}

function renderFloatingCompareBar() {
  const bar = document.getElementById('floating-compare-bar');
  if (!bar) return;
  const shouldShow = state.compareIds.length >= 1 && state.activeTab !== 'compare' && state.activeTab !== 'admin';
  bar.hidden = !shouldShow;
  if (!shouldShow) return;

  bar.innerHTML = `
    <span class="compare-bar-text">Đang chọn so sánh: <strong>${escapeHtml(state.compareIds.join(', '))}</strong> (${state.compareIds.length}/${APP_CONFIG.MAX_COMPARE})</span>
    <button type="button" class="compare-bar-clear" id="compare-bar-clear-btn">Xóa</button>
    <button type="button" class="compare-bar-go" id="compare-bar-go-btn">So sánh ngay (${state.compareIds.length}/${APP_CONFIG.MAX_COMPARE}) →</button>
  `;
  bar.querySelector('#compare-bar-clear-btn')?.addEventListener('click', () => {
    state.compareIds = [];
    state.compareData = null;
    savePersistedState();
    syncChrome();
    renderActiveTab();
  });
  bar.querySelector('#compare-bar-go-btn')?.addEventListener('click', () => {
    switchTab('compare');
  });
}

/* ============================================================================
   Routing (with legacy redirects + scroll-to-top fix — Issue #2)
   ============================================================================ */
function resolveRouteFromHash() {
  const raw = (window.location.hash || '').replace(/^#/, '').trim().toLowerCase();
  if (raw === 'wishlist') {
    window.location.replace('#compare');
    return 'compare';
  }
  if (raw === 'explore') {
    window.location.replace('#predict');
    return 'predict';
  }
  if (VALID_TABS.has(raw)) return raw;
  return 'predict';
}

function switchTab(tab) {
  let target = tab;
  if (target === 'wishlist') target = 'compare';
  if (target === 'explore') target = 'predict';
  if (!VALID_TABS.has(target)) target = 'predict';

  state.activeTab = target;
  if (window.location.hash !== `#${target}`) {
    history.replaceState(null, '', `#${target}`);
  }
  syncChrome();
  renderActiveTab();

  // Issue #2: Always scroll cleanly to top when switching tabs
  window.scrollTo({ top: 0, behavior: 'auto' });

  if (target === 'predict' && !state.predictData) fetchPredict();
  if (target === 'converter' && !state.converterResult) fetchConverter();
  if (target === 'compare') fetchCompare();
  if (target === 'career' && state.careerSubTab === 'holland') ensureCareerQuestions();
}

/* ============================================================================
   Data Fetchers
   ============================================================================ */
async function loadAllHustMajors() {
  try {
    const res = await api.getUniversities({ student_score: state.profile.score });
    state.allHustMajors = res.majors || [];
  } catch {
    state.allHustMajors = [];
  }
}

async function fetchPredict() {
  state.loading.predict = true;
  renderActiveTab();
  try {
    state.predictData = await api.predict({
      score: Number(state.profile.score),
      exam_block: state.profile.exam_block,
      q: state.predictFilters.q || '',
      category: state.predictFilters.category || null,
      max_tuition: state.predictFilters.max_tuition > 0 ? Number(state.predictFilters.max_tuition) : null,
    });
  } catch (err) {
    state.errors.predict = err.message || 'Không thể tải danh sách ngành HUST.';
  } finally {
    state.loading.predict = false;
    renderActiveTab();
  }
}

async function fetchConverter() {
  state.loading.converter = true;
  renderActiveTab();
  try {
    const c = state.converter;
    state.converterResult = await api.convertScore({
      method: c.method === 'TSA' ? 'TSA' : 'THPT',
      raw_score: Number(c.raw_score),
      exam_block: c.exam_block,
      region_code: c.region_code,
      policy_code: c.policy_code,
      ielts_band: c.ielts_band ? Number(c.ielts_band) : null,
      subject_scores: (c.use_subjects && c.method === 'THPT') ? c.subject_scores.map(Number) : null,
    });
  } catch (err) {
    showToast(err.message || 'Không thể quy đổi điểm.');
  } finally {
    state.loading.converter = false;
    renderActiveTab();
  }
}

async function fetchCompare() {
  if (!state.compareIds.length) {
    state.compareData = { years: APP_CONFIG.DATA_YEARS, majors: [] };
    renderActiveTab();
    return;
  }
  state.loading.compare = true;
  try {
    state.compareData = await api.compareMajors({
      major_ids: state.compareIds,
      score: state.profile.score,
      exam_block: state.profile.exam_block,
    });
  } catch {
    state.compareData = { years: APP_CONFIG.DATA_YEARS, majors: [] };
  } finally {
    state.loading.compare = false;
    renderActiveTab();
  }
}

async function ensureCareerQuestions() {
  if (state.careerQuestions) return;
  try {
    state.careerQuestions = await api.getCareerQuestions();
    renderActiveTab();
  } catch (err) {
    showToast(err.message || 'Không tải được bộ câu hỏi Holland.');
  }
}

async function submitCareerAssessment() {
  try {
    state.careerResult = await api.assessCareer({
      answers: state.careerAnswers,
      score: state.profile.score,
      exam_block: state.profile.exam_block,
    });
    savePersistedState();
    syncChrome();
    renderActiveTab();
    showToast(`Hoàn thành! Mã Holland nổi trội: ${(state.careerResult.top_codes || []).join('-')}`);
  } catch (err) {
    showToast(err.message || 'Không thể chấm kết quả hướng nghiệp.');
  }
}

/* ============================================================================
   Compare, Drawer, Course Modal, Admin Import Modal & AI Advisor
   ============================================================================ */
function toggleCompare(shortCodeOrId) {
  const code = String(shortCodeOrId || '').replace(/^BKA-/, '');
  const idx = state.compareIds.indexOf(code);
  if (idx >= 0) {
    state.compareIds.splice(idx, 1);
    showToast(`Đã gỡ ${code} khỏi danh sách so sánh`);
  } else {
    if (state.compareIds.length >= APP_CONFIG.MAX_COMPARE) {
      showToast(`Tối đa so sánh ${APP_CONFIG.MAX_COMPARE} ngành HUST cùng lúc.`);
      return;
    }
    state.compareIds.push(code);
    showToast(`Đã thêm ${code} vào so sánh (${state.compareIds.length}/${APP_CONFIG.MAX_COMPARE})`, {
      label: 'Xem bảng →',
      tab: 'compare',
    });
  }
  savePersistedState();
  syncChrome();
  if (state.activeTab === 'compare') fetchCompare();
  else {
    renderActiveTab();
    if (state.activeDrawerDetail) {
      const body = document.getElementById('major-drawer-body');
      if (body) body.innerHTML = renderMajorDrawerContent(state.activeDrawerDetail, state);
    }
  }
}

async function openMajorDrawer(majorId) {
  const backdrop = document.getElementById('major-drawer-backdrop');
  const drawer = document.getElementById('major-drawer');
  const uniEl = document.getElementById('major-drawer-uni');
  const titleEl = document.getElementById('major-drawer-title');
  const bodyEl = document.getElementById('major-drawer-body');
  if (!drawer || !backdrop || !bodyEl) return;

  backdrop.hidden = false;
  drawer.hidden = false;
  bodyEl.innerHTML = '<div class="sub-well">Đang tải chi tiết ngành HUST...</div>';

  try {
    const detail = await api.getMajorDetail(majorId, {
      student_score: state.profile.score,
      exam_block: state.profile.exam_block,
    });
    state.activeDrawerMajorId = detail.major_id;
    state.activeDrawerDetail = detail;
    if (uniEl) uniEl.textContent = 'Đại học Bách khoa Hà Nội (BKA / HUST)';
    if (titleEl) titleEl.textContent = detail.major_name;
    bodyEl.innerHTML = renderMajorDrawerContent(detail, state);
  } catch (err) {
    bodyEl.innerHTML = `<div class="warning-banner">${escapeHtml(err.message)}</div>`;
  }
}

function closeMajorDrawer() {
  const backdrop = document.getElementById('major-drawer-backdrop');
  const drawer = document.getElementById('major-drawer');
  if (backdrop) backdrop.hidden = true;
  if (drawer) drawer.hidden = true;
  state.activeDrawerMajorId = null;
  state.activeDrawerDetail = null;
}

function openCourseModal(majorCode, semNum, courseCode) {
  const major = ROADMAP_DATA.majors[majorCode];
  if (!major) return;
  const sem = major.semesters.find((s) => Number(s.semester) === Number(semNum));
  const course = sem?.courses.find((c) => c.code === courseCode);
  if (!course) return;

  const backdrop = document.getElementById('course-modal-backdrop');
  const modal = document.getElementById('course-modal');
  const meta = document.getElementById('course-modal-meta');
  const title = document.getElementById('course-modal-title');
  const body = document.getElementById('course-modal-body');
  if (!modal || !backdrop || !body) return;

  if (meta) meta.textContent = `${course.code} · ${major.code} (${major.name})`;
  if (title) title.textContent = course.name;
  body.innerHTML = renderCourseModalContent(course, major, sem.title);
  backdrop.hidden = false;
  modal.hidden = false;
}

function closeCourseModal() {
  const backdrop = document.getElementById('course-modal-backdrop');
  const modal = document.getElementById('course-modal');
  if (backdrop) backdrop.hidden = true;
  if (modal) modal.hidden = true;
}

function openAdminImportModal() {
  const backdrop = document.getElementById('admin-import-backdrop');
  const modal = document.getElementById('admin-import-modal');
  const body = document.getElementById('admin-import-body');
  if (!modal || !backdrop || !body) return;

  body.innerHTML = renderAdminImportModalBody(state.adminImportFileName);
  bindAdminImportModalEvents();
  backdrop.hidden = false;
  modal.hidden = false;
}

function closeAdminImportModal() {
  const backdrop = document.getElementById('admin-import-backdrop');
  const modal = document.getElementById('admin-import-modal');
  if (backdrop) backdrop.hidden = true;
  if (modal) modal.hidden = true;
}

function bindAdminImportModalEvents() {
  const body = document.getElementById('admin-import-body');
  if (!body) return;

  body.querySelector('#admin-import-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.adminImportFileName = file.name;
    body.innerHTML = renderAdminImportModalBody(state.adminImportFileName);
    bindAdminImportModalEvents();
  });

  body.querySelector('#admin-use-sample-file')?.addEventListener('click', () => {
    state.adminImportFileName = 'diem_chuan_hust_2026.csv';
    body.innerHTML = renderAdminImportModalBody(state.adminImportFileName);
    bindAdminImportModalEvents();
  });

  body.querySelector('#admin-confirm-import-btn')?.addEventListener('click', () => {
    const name = state.adminImportFileName || 'diem_chuan_hust_2026.csv';
    state.adminImportFileName = '';
    closeAdminImportModal();
    showToast(`Đã mô phỏng nhập dữ liệu thành công từ "${name}" (Prototype v1).`);
  });
}

async function sendAdvisorMessage(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return;

  state.advisorMessages.push({ role: 'user', text });
  // Prefill C44 lead form question automatically with user's latest chat question
  state.leadForm.question = text;
  state.loading.advisor = true;
  renderFloatingAdvisor();
  if (state.activeTab === 'career' && state.careerSubTab === 'ai') renderActiveTab();

  try {
    const res = await api.chatAdvisor({
      message: text,
      context: {
        score: state.profile.score,
        exam_block: state.profile.exam_block,
        top_holland_codes: state.careerResult?.top_codes || [],
      },
    });
    state.advisorMessages.push({
      role: 'assistant',
      text: res.reply_markdown,
      referenced_majors: res.referenced_majors || [],
    });
    state.advisorFollowUps = res.follow_up_prompts || [];
  } catch (err) {
    state.advisorMessages.push({
      role: 'assistant',
      text: `Không thể kết nối cố vấn AI: ${err.message}`,
    });
  } finally {
    state.loading.advisor = false;
    renderFloatingAdvisor();
    if (state.activeTab === 'career' && state.careerSubTab === 'ai') {
      renderActiveTab();
      const box = document.getElementById('inline-advisor-messages');
      if (box) box.scrollTop = box.scrollHeight;
    }
    const fabBox = document.getElementById('floating-advisor-messages');
    if (fabBox) fabBox.scrollTop = fabBox.scrollHeight;
  }
}

function renderFloatingAdvisor() {
  const msgEl = document.getElementById('floating-advisor-messages');
  const promptEl = document.getElementById('floating-advisor-prompts');
  if (msgEl) msgEl.innerHTML = renderAdvisorChatMessages(state.advisorMessages);
  if (promptEl) {
    const prompts = state.advisorFollowUps.length ? state.advisorFollowUps : STARTER_PROMPTS;
    promptEl.innerHTML = prompts.slice(0, 3).map((p) => `<button type="button" class="prompt-chip" data-advisor-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('');
  }
}

/* ============================================================================
   Tab Rendering & Event Binding
   ============================================================================ */
function renderActiveTab() {
  const panel = document.getElementById(`panel-${state.activeTab}`);
  if (!panel) return;

  if (state.activeTab === 'predict') {
    panel.innerHTML = renderPredictTab(state);
    bindPredictEvents(panel);
  } else if (state.activeTab === 'converter') {
    panel.innerHTML = renderConverterTab(state);
    bindConverterEvents(panel);
  } else if (state.activeTab === 'roadmap') {
    panel.innerHTML = renderRoadmapTab(state);
    bindRoadmapEvents(panel);
  } else if (state.activeTab === 'compare') {
    panel.innerHTML = renderCompareTab(state);
    bindCompareEvents(panel);
  } else if (state.activeTab === 'career') {
    panel.innerHTML = renderCareerTab(state);
    bindCareerEvents(panel);
  } else if (state.activeTab === 'admin') {
    panel.innerHTML = renderAdminTab(state);
    bindAdminEvents(panel);
  }
}

function bindPredictEvents(panel) {
  const form = panel.querySelector('#predict-form');
  const searchInp = panel.querySelector('#pred-search-input');
  const blockSel = panel.querySelector('#pred-block-select');
  const scoreInp = panel.querySelector('#pred-score-input');
  const catSel = panel.querySelector('#pred-category-select');
  const tuitionRange = panel.querySelector('#pred-tuition-range');
  const tuitionLabel = panel.querySelector('#pred-tuition-label');

  const validateAndApply = () => {
    const val = Number(scoreInp?.value);
    if (Number.isNaN(val) || val < 10 || val > 30) {
      state.errors.predict = 'Vui lòng nhập điểm trong khoảng 10.00 đến 30.00.';
      const errEl = panel.querySelector('#pred-score-error');
      if (errEl) {
        errEl.textContent = state.errors.predict;
        errEl.hidden = false;
      }
      return;
    }
    state.errors.predict = null;
    state.profile.score = Math.round(val * 100) / 100;
    if (blockSel) state.profile.exam_block = blockSel.value;
    if (catSel) state.predictFilters.category = catSel.value;
    if (tuitionRange) state.predictFilters.max_tuition = Number(tuitionRange.value);
    if (searchInp) state.predictFilters.q = searchInp.value;
    savePersistedState();
    syncChrome();
    fetchPredict();
  };

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    validateAndApply();
  });

  searchInp?.addEventListener('input', () => {
    state.predictFilters.q = searchInp.value;
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      fetchPredict();
    }, 180);
  });

  blockSel?.addEventListener('change', validateAndApply);
  catSel?.addEventListener('change', validateAndApply);
  tuitionRange?.addEventListener('input', () => {
    const v = Number(tuitionRange.value);
    if (tuitionLabel) tuitionLabel.textContent = v > 0 ? `${v} tr/năm` : 'Không giới hạn';
  });
  tuitionRange?.addEventListener('change', validateAndApply);

  const doReset = () => {
    state.errors.predict = null;
    state.predictFilters = { q: '', category: '', max_tuition: 0, tier: 'ALL' };
    fetchPredict();
  };
  panel.querySelector('#pred-reset-btn')?.addEventListener('click', doReset);
  panel.querySelector('#pred-empty-reset-btn')?.addEventListener('click', doReset);

  panel.querySelectorAll('[data-tier-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.predictFilters.tier = btn.dataset.tierFilter;
      renderActiveTab();
    });
  });
}

function bindConverterEvents(panel) {
  panel.querySelectorAll('[data-conv-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.convMethod;
      state.converter.method = m;
      state.converter.raw_score = m === 'TSA' ? 75.0 : state.profile.score;
      savePersistedState();
      fetchConverter();
    });
  });

  panel.querySelector('#conv-block-select')?.addEventListener('change', (e) => {
    state.converter.exam_block = e.target.value;
    savePersistedState();
    fetchConverter();
  });
  panel.querySelector('#conv-ielts-select')?.addEventListener('change', (e) => {
    state.converter.ielts_band = e.target.value;
    savePersistedState();
    fetchConverter();
  });
  panel.querySelector('#conv-use-subjects')?.addEventListener('change', (e) => {
    state.converter.use_subjects = e.target.checked;
    savePersistedState();
    renderActiveTab();
  });
  panel.querySelector('#conv-region-select')?.addEventListener('change', (e) => {
    state.converter.region_code = e.target.value;
    savePersistedState();
    fetchConverter();
  });
  panel.querySelector('#conv-policy-select')?.addEventListener('change', (e) => {
    state.converter.policy_code = e.target.value;
    savePersistedState();
    fetchConverter();
  });

  panel.querySelector('#converter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.converter.use_subjects && state.converter.method === 'THPT') {
      const subs = [0, 1, 2].map((i) => Number(panel.querySelector(`[data-subject-idx="${i}"]`)?.value ?? 8));
      state.converter.subject_scores = subs;
      state.converter.raw_score = subs[0] + subs[1] + subs[2];
    } else {
      const rawInp = panel.querySelector('#conv-raw-score');
      if (rawInp) state.converter.raw_score = Number(rawInp.value);
    }
    savePersistedState();
    fetchConverter();
  });

  panel.querySelector('#conv-apply-predict-btn')?.addEventListener('click', () => {
    if (!state.converterResult) return;
    state.profile.score = Number(state.converterResult.final_score);
    state.profile.exam_block = state.converterResult.exam_block;
    state.predictData = null;
    savePersistedState();
    showToast(`Đã áp dụng ${fmtScore(state.profile.score)} đ (${state.profile.exam_block}) sang Gợi ý ngành HUST!`);
    switchTab('predict');
  });
}

function bindRoadmapEvents(panel) {
  panel.querySelectorAll('[data-roadmap-major]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.roadmapMajor = btn.dataset.roadmapMajor;
      savePersistedState();
      renderActiveTab();
    });
  });

  panel.querySelectorAll('[data-roadmap-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.roadmapCatFilter = btn.dataset.roadmapCat;
      renderActiveTab();
    });
  });

  panel.querySelectorAll('[data-course-code]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openCourseModal(btn.dataset.courseMajor, btn.dataset.courseSem, btn.dataset.courseCode);
    });
  });
}

function bindCompareEvents(panel) {
  panel.querySelectorAll('[data-remove-compare]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.removeCompare;
      state.compareIds = state.compareIds.filter((c) => c !== code);
      savePersistedState();
      syncChrome();
      fetchCompare();
    });
  });

  panel.querySelector('#compare-add-select')?.addEventListener('change', (e) => {
    const code = e.target.value;
    if (!code) return;
    if (state.compareIds.length >= APP_CONFIG.MAX_COMPARE) {
      showToast(`Tối đa so sánh ${APP_CONFIG.MAX_COMPARE} ngành.`);
      return;
    }
    if (!state.compareIds.includes(code)) state.compareIds.push(code);
    savePersistedState();
    syncChrome();
    fetchCompare();
  });

  panel.querySelector('#compare-print-btn')?.addEventListener('click', () => {
    window.print();
  });
}

function bindCareerEvents(panel) {
  panel.querySelectorAll('[data-career-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.careerSubTab = btn.dataset.careerSubtab;
      syncChrome();
      if (state.careerSubTab === 'holland') ensureCareerQuestions();
      renderActiveTab();
    });
  });

  if (state.careerSubTab === 'ai') {
    panel.querySelector('#inline-advisor-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = panel.querySelector('#inline-advisor-input');
      if (!inp) return;
      const msg = inp.value;
      inp.value = '';
      sendAdvisorMessage(msg);
    });

    const leadForm = panel.querySelector('#lead-form');
    leadForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fullName = panel.querySelector('#lead-name-input')?.value.trim() || '';
      const phone = (panel.querySelector('#lead-phone-input')?.value || '').replace(/\s+/g, '');
      const majorCode = panel.querySelector('#lead-major-select')?.value || 'IT1';
      const question = panel.querySelector('#lead-question-input')?.value.trim() || '';
      const consent = Boolean(panel.querySelector('#lead-consent-check')?.checked);

      state.leadForm = { fullName, phone, majorCode, question, consent };

      if (!fullName) {
        state.errors.lead = 'Vui lòng nhập họ và tên.';
        renderActiveTab();
        return;
      }
      if (!/^\d{9,11}$/.test(phone)) {
        state.errors.lead = 'Vui lòng nhập số điện thoại hợp lệ (9–11 chữ số).';
        renderActiveTab();
        return;
      }
      if (!consent) {
        state.errors.lead = 'Vui lòng tích chọn đồng ý gửi thông tin liên hệ tư vấn.';
        renderActiveTab();
        return;
      }

      state.errors.lead = null;
      const hollandStr = state.careerResult?.top_codes?.length
        ? `Holland: ${state.careerResult.top_codes.join('-')}`
        : 'Chưa làm Holland';
      const newLead = {
        id: `LEAD-${Date.now().toString().slice(-6)}`,
        fullName,
        phone,
        majorCode,
        question: question || `Tư vấn chi tiết về ngành ${majorCode} tại HUST.`,
        context: `${state.profile.exam_block} · ${fmtScore(state.profile.score)} đ · ${hollandStr}`,
        createdAt: getNowTimestampVi(),
        status: 'Chờ xử lý',
      };
      state.adminLeads.unshift(newLead);
      saveLeadsOnly();
      state.leadForm = { fullName: '', phone: '', majorCode: 'IT1', question: '', consent: false };
      syncChrome();
      renderActiveTab();
      showToast('Đã gửi yêu cầu tư vấn! Xem ngay tại mục Ban Tuyển sinh (Demo).', {
        label: 'Mở Admin →',
        tab: 'admin',
      });
    });
  } else {
    panel.querySelectorAll('[data-quiz-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.careerAnswers[btn.dataset.quizId] = Number(btn.dataset.quizVal);
        savePersistedState();
        renderActiveTab();
      });
    });
    panel.querySelector('#career-prev-btn')?.addEventListener('click', () => {
      state.careerStep = Math.max(0, state.careerStep - 1);
      renderActiveTab();
    });
    panel.querySelector('#career-next-btn')?.addEventListener('click', () => {
      state.careerStep = Math.min(2, state.careerStep + 1);
      renderActiveTab();
    });
    panel.querySelector('#career-demo-btn')?.addEventListener('click', () => {
      const qs = state.careerQuestions?.questions || [];
      qs.forEach((q) => {
        if (q.dimension === 'I') state.careerAnswers[q.id] = 5;
        else if (q.dimension === 'R') state.careerAnswers[q.id] = 4;
        else if (q.dimension === 'C') state.careerAnswers[q.id] = 3;
        else state.careerAnswers[q.id] = 2;
      });
      state.careerStep = 2;
      submitCareerAssessment();
    });
    panel.querySelector('#career-reset-btn')?.addEventListener('click', () => {
      state.careerAnswers = {};
      state.careerResult = null;
      state.careerStep = 0;
      savePersistedState();
      syncChrome();
      renderActiveTab();
    });
    panel.querySelector('#career-submit-btn')?.addEventListener('click', submitCareerAssessment);

    panel.querySelectorAll('[data-mentor-ask]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mentor = HUST_MENTORS.find((m) => m.id === btn.dataset.mentorAsk);
        if (!mentor) return;
        state.leadForm.majorCode = mentor.majorCode;
        state.leadForm.question = mentor.prefillQuestion;
        state.careerSubTab = 'ai';
        syncChrome();
        renderActiveTab();
        setTimeout(() => {
          document.getElementById('lead-form-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          document.getElementById('lead-name-input')?.focus();
        }, 60);
      });
    });
  }
}

function bindAdminEvents(panel) {
  panel.querySelector('#admin-open-import-btn')?.addEventListener('click', openAdminImportModal);

  panel.querySelector('#admin-lead-status-filter')?.addEventListener('change', (e) => {
    state.adminFilters.status = e.target.value;
    renderActiveTab();
  });

  panel.querySelector('#admin-lead-search')?.addEventListener('input', (e) => {
    state.adminFilters.q = e.target.value;
    const caretPos = e.target.selectionStart;
    renderActiveTab();
    const inp = panel.querySelector('#admin-lead-search');
    if (inp) {
      inp.focus();
      try { inp.setSelectionRange(caretPos, caretPos); } catch { /* ignore */ }
    }
  });

  panel.querySelectorAll('[data-lead-status]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const id = sel.dataset.leadStatus;
      const target = state.adminLeads.find((l) => l.id === id);
      if (!target) return;
      target.status = sel.value;
      saveLeadsOnly();
      syncChrome();
      renderActiveTab();
      showToast('Đã cập nhật trạng thái tư vấn');
    });
  });
}

/* ============================================================================
   Global Delegated Events & App Boot
   ============================================================================ */
function bindGlobalEvents() {
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      e.preventDefault();
      switchTab(tabBtn.dataset.tab);
      return;
    }
    const tabJump = e.target.closest('[data-tab-jump]');
    if (tabJump) {
      switchTab(tabJump.dataset.tabJump);
      return;
    }
    const roadmapJump = e.target.closest('[data-drawer-roadmap]');
    if (roadmapJump) {
      const code = roadmapJump.dataset.drawerRoadmap;
      closeMajorDrawer();
      if (APP_CONFIG.ROADMAP_SUPPORTED_CODES.includes(code)) {
        state.roadmapMajor = code;
      } else {
        state.roadmapMajor = 'IT1';
        showToast('Prototype v1 hiện mô phỏng lộ trình chi tiết cho IT1, IT2 và ET1 — mở mẫu IT1.');
      }
      savePersistedState();
      switchTab('roadmap');
      return;
    }
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      const majorId = actionEl.dataset.majorId;
      if (action === 'open-major' && majorId) openMajorDrawer(majorId);
      else if (action === 'toggle-compare' && majorId) toggleCompare(majorId);
      return;
    }
    const promptBtn = e.target.closest('[data-advisor-prompt]');
    if (promptBtn) {
      sendAdvisorMessage(promptBtn.dataset.advisorPrompt);
    }
  });

  window.addEventListener('hashchange', () => {
    const next = resolveRouteFromHash();
    if (next !== state.activeTab) switchTab(next);
  });

  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme();
    savePersistedState();
  });

  // Quick Score Popover
  const scorePill = document.getElementById('global-score-pill');
  const popover = document.getElementById('quick-score-popover');
  scorePill?.addEventListener('click', () => {
    if (popover) popover.hidden = !popover.hidden;
  });
  document.getElementById('close-score-popover')?.addEventListener('click', () => {
    if (popover) popover.hidden = true;
  });
  document.getElementById('quick-score-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const block = document.getElementById('quick-block-select')?.value || 'A01';
    const score = Number(document.getElementById('quick-score-input')?.value);
    const errEl = document.getElementById('quick-score-error');
    if (Number.isNaN(score) || score < 10 || score > 30) {
      if (errEl) {
        errEl.textContent = 'Vui lòng nhập điểm trong khoảng 10.00 đến 30.00.';
        errEl.hidden = false;
      }
      return;
    }
    if (errEl) errEl.hidden = true;
    state.profile.score = Math.round(score * 100) / 100;
    state.profile.exam_block = block;
    state.predictData = null;
    savePersistedState();
    if (popover) popover.hidden = true;
    syncChrome();
    showToast(`Đã cập nhật hồ sơ: ${block} · ${fmtScore(state.profile.score)} đ`);
    if (state.activeTab === 'predict') fetchPredict();
    else if (state.activeTab === 'compare') fetchCompare();
    else renderActiveTab();
  });
  document.getElementById('quick-go-converter')?.addEventListener('click', () => {
    if (popover) popover.hidden = true;
    switchTab('converter');
  });

  // Drawers & Modals close handlers
  document.getElementById('major-drawer-close')?.addEventListener('click', closeMajorDrawer);
  document.getElementById('major-drawer-backdrop')?.addEventListener('click', closeMajorDrawer);
  document.getElementById('course-modal-close')?.addEventListener('click', closeCourseModal);
  document.getElementById('course-modal-backdrop')?.addEventListener('click', closeCourseModal);
  document.getElementById('admin-import-close')?.addEventListener('click', closeAdminImportModal);
  document.getElementById('admin-import-backdrop')?.addEventListener('click', closeAdminImportModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMajorDrawer();
      closeCourseModal();
      closeAdminImportModal();
      if (popover) popover.hidden = true;
    }
  });

  // Floating AI Advisor Drawer
  const fabToggle = document.getElementById('floating-advisor-toggle');
  const fabDrawer = document.getElementById('floating-advisor-drawer');
  const setFabOpen = (open) => {
    state.floatingAdvisorOpen = open;
    if (fabDrawer) fabDrawer.hidden = !open;
    if (fabToggle) fabToggle.setAttribute('aria-expanded', String(open));
    if (open) renderFloatingAdvisor();
  };
  fabToggle?.addEventListener('click', () => setFabOpen(!state.floatingAdvisorOpen));
  document.getElementById('floating-advisor-close')?.addEventListener('click', () => setFabOpen(false));

  document.getElementById('floating-advisor-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('floating-advisor-input');
    if (!inp) return;
    const msg = inp.value;
    inp.value = '';
    sendAdvisorMessage(msg);
  });
}

async function init() {
  loadPersistedState();
  applyTheme();
  bindGlobalEvents();

  await loadAllHustMajors();
  state.activeTab = resolveRouteFromHash();

  syncChrome();
  renderFloatingAdvisor();
  switchTab(state.activeTab);
}

init();
