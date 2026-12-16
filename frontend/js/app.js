/**
 * HUST Pathfinder 2027 — Application Controller, State & Interactive Widgets
 */

import { api } from './api.js';
import {
  STARTER_PROMPTS,
  escapeHtml,
  fmtScore,
  getTierCode,
} from './utils.js';
import {
  renderAdvisorChatMessages,
  renderCareerTab,
  renderConverterTab,
  renderExploreTab,
  renderMajorDrawerContent,
  renderPredictTab,
  renderWishlistTab,
} from './views.js';

const STORAGE_KEY = 'hust_pathfinder_state_v1';

const state = {
  activeTab: 'predict',
  theme: 'light',
  profile: {
    score: 25.5,
    exam_block: 'A00',
    method: 'THPT',
    raw_method_score: null,
  },
  predictFilters: {
    region: '',
    category: '',
    max_tuition: 0,
    tier: 'ALL',
  },
  predictData: null,

  converter: {
    method: 'THPT',
    raw_score: 24.0,
    exam_block: 'A00',
    region_code: 'KV1',
    policy_code: 'NONE',
    ielts_band: '',
    use_subjects: false,
    subject_scores: [8.0, 8.0, 8.0],
  },
  converterResult: null,

  careerSubTab: 'riasec',
  careerStep: 0,
  careerQuestions: null,
  careerAnswers: {},
  careerFilters: {
    region: '',
    max_tuition: '',
  },
  careerResult: null,

  wishlistIds: [],
  wishlistData: null,

  compareIds: [],
  compareData: null,

  exploreFilters: {
    q: '',
    region: '',
    category: '',
    exam_block: '',
    type: '',
    tier: '',
    max_tuition: '',
    sort_by: 'predicted_desc',
    viewMode: 'universities',
  },
  exploreData: null,
  expandedUnis: new Set(),

  advisorMessages: [],
  advisorFollowUps: [],
  floatingAdvisorOpen: false,

  activeDrawerMajorId: null,
  activeDrawerDetail: null,

  loading: {
    predict: false,
    converter: false,
    career: false,
    wishlist: false,
    compare: false,
    explore: false,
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
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.theme === 'dark' || saved.theme === 'light') state.theme = saved.theme;
    if (saved.profile && typeof saved.profile.score === 'number') {
      state.profile = { ...state.profile, ...saved.profile };
    }
    if (saved.converter) state.converter = { ...state.converter, ...saved.converter };
    if (Array.isArray(saved.wishlistIds)) state.wishlistIds = saved.wishlistIds.slice(0, 20);
    if (Array.isArray(saved.compareIds)) state.compareIds = saved.compareIds.slice(0, 3);
    if (saved.careerAnswers && typeof saved.careerAnswers === 'object') {
      state.careerAnswers = saved.careerAnswers;
    }
    if (saved.careerResult) state.careerResult = saved.careerResult;
  } catch {
    // Ignore corrupted storage
  }
}

function savePersistedState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      profile: state.profile,
      converter: state.converter,
      wishlistIds: state.wishlistIds,
      compareIds: state.compareIds,
      careerAnswers: state.careerAnswers,
      careerResult: state.careerResult,
    }));
  } catch {
    // Ignore storage quota errors
  }
}

function showToast(message) {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2800);
}

/* ============================================================================
   Theme & Persistent Header Chrome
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
  const wlBadge = document.getElementById('wishlist-count-badge');
  if (wlBadge) {
    wlBadge.textContent = String(state.wishlistIds.length);
  }
  const quickBlock = document.getElementById('quick-block-select');
  const quickScore = document.getElementById('quick-score-input');
  if (quickBlock) quickBlock.value = state.profile.exam_block;
  if (quickScore) quickScore.value = fmtScore(state.profile.score);

  const advisorCtx = document.getElementById('floating-advisor-ctx');
  if (advisorCtx) {
    advisorCtx.textContent = `${state.profile.exam_block} · ${fmtScore(state.profile.score)} điểm · ${state.wishlistIds.length} NV`;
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
}

/* ============================================================================
   Data Fetchers
   ============================================================================ */
async function fetchPredict() {
  state.loading.predict = true;
  state.errors.predict = null;
  renderActiveTab();
  try {
    const payload = {
      score: Number(state.profile.score),
      exam_block: state.profile.exam_block,
      region: state.predictFilters.region || null,
      category: state.predictFilters.category || null,
      max_tuition: state.predictFilters.max_tuition > 0 ? Number(state.predictFilters.max_tuition) : null,
      method: state.profile.method || 'THPT',
      raw_method_score: state.profile.raw_method_score,
      limit: 200,
    };
    state.predictData = await api.predict(payload);
  } catch (err) {
    state.errors.predict = err.message || 'Không thể tải dữ liệu dự đoán 2027.';
  } finally {
    state.loading.predict = false;
    renderActiveTab();
  }
}

async function fetchConverter() {
  state.loading.converter = true;
  state.errors.converter = null;
  renderActiveTab();
  try {
    const c = state.converter;
    const body = {
      method: c.method,
      raw_score: Number(c.raw_score),
      exam_block: c.exam_block,
      region_code: c.region_code,
      policy_code: c.policy_code,
      ielts_band: c.ielts_band ? Number(c.ielts_band) : null,
      subject_scores: (c.use_subjects && (c.method === 'THPT' || c.method === 'HOC_BA'))
        ? c.subject_scores.map(Number)
        : null,
    };
    state.converterResult = await api.convertScore(body);
  } catch (err) {
    state.errors.converter = err.message || 'Không thể quy đổi điểm.';
  } finally {
    state.loading.converter = false;
    renderActiveTab();
  }
}

async function ensureCareerQuestions() {
  if (state.careerQuestions) return;
  try {
    state.careerQuestions = await api.getCareerQuestions();
    renderActiveTab();
  } catch (err) {
    state.errors.career = err.message;
    renderActiveTab();
  }
}

async function submitCareerAssessment() {
  const questions = state.careerQuestions?.questions || [];
  if (!questions.length) return;

  // Fill any unanswered items with neutral 3 so user isn't blocked if they submit early
  const completed = {};
  questions.forEach((q) => {
    completed[q.id] = Number(state.careerAnswers[q.id] || 3);
  });
  state.careerAnswers = completed;

  state.loading.career = true;
  state.errors.career = null;
  renderActiveTab();
  try {
    state.careerResult = await api.assessCareer({
      answers: completed,
      score: Number(state.profile.score),
      exam_block: state.profile.exam_block,
      region: state.careerFilters.region || null,
      max_tuition: state.careerFilters.max_tuition ? Number(state.careerFilters.max_tuition) : null,
    });
    savePersistedState();
    showToast(`Hoàn tất phân tích Holland: ${(state.careerResult.top_codes || []).join(' - ')}`);
  } catch (err) {
    state.errors.career = err.message || 'Không thể phân tích trắc nghiệm Holland.';
  } finally {
    state.loading.career = false;
    renderActiveTab();
  }
}

async function fetchWishlist() {
  if (!state.wishlistIds.length) {
    state.wishlistData = null;
    renderActiveTab();
    return;
  }
  state.loading.wishlist = true;
  state.errors.wishlist = null;
  renderActiveTab();
  try {
    state.wishlistData = await api.optimizeWishlist({
      score: Number(state.profile.score),
      exam_block: state.profile.exam_block,
      major_ids: state.wishlistIds,
    });
  } catch (err) {
    state.errors.wishlist = err.message || 'Không thể tối ưu nguyện vọng.';
  } finally {
    state.loading.wishlist = false;
    renderActiveTab();
  }
}

async function fetchCompare() {
  if (state.compareIds.length < 2) {
    state.compareData = null;
    renderActiveTab();
    return;
  }
  state.loading.compare = true;
  try {
    state.compareData = await api.compareMajors({
      major_ids: state.compareIds,
      score: Number(state.profile.score),
      exam_block: state.profile.exam_block,
    });
  } catch (err) {
    showToast(err.message || 'Không thể so sánh ngành.');
  } finally {
    state.loading.compare = false;
    renderActiveTab();
  }
}

async function fetchExplore() {
  state.loading.explore = true;
  state.errors.explore = null;
  try {
    const f = state.exploreFilters;
    state.exploreData = await api.getUniversities({
      q: f.q.trim() || null,
      region: f.region || null,
      category: f.category || null,
      exam_block: f.exam_block || null,
      type: f.type || null,
      tier: f.tier || null,
      max_tuition: f.max_tuition ? Number(f.max_tuition) : null,
      sort_by: f.sort_by || 'predicted_desc',
      student_score: Number(state.profile.score),
    });
    // Auto-expand first university when searching
    if (f.q.trim() && state.exploreData?.universities?.length) {
      state.expandedUnis.add(state.exploreData.universities[0].id);
    }
  } catch (err) {
    state.errors.explore = err.message || 'Không thể tra cứu danh sách trường.';
  } finally {
    state.loading.explore = false;
    renderExplorePreservingFocus();
  }
}

function renderExplorePreservingFocus() {
  const activeEl = document.activeElement;
  const wasSearchFocused = activeEl && activeEl.id === 'explore-search-input';
  const selStart = wasSearchFocused ? activeEl.selectionStart : null;
  const selEnd = wasSearchFocused ? activeEl.selectionEnd : null;

  renderActiveTab();

  if (wasSearchFocused) {
    const nextInput = document.getElementById('explore-search-input');
    if (nextInput) {
      nextInput.focus();
      if (selStart !== null && selEnd !== null) {
        nextInput.setSelectionRange(selStart, selEnd);
      }
    }
  }
}

/* ============================================================================
   Major Detail Drawer & Floating AI Advisor
   ============================================================================ */
async function openMajorDrawer(majorId) {
  state.activeDrawerMajorId = majorId;
  state.activeDrawerDetail = null;
  const backdrop = document.getElementById('major-drawer-backdrop');
  const drawer = document.getElementById('major-drawer');
  const title = document.getElementById('major-drawer-title');
  const uni = document.getElementById('major-drawer-uni');
  const body = document.getElementById('major-drawer-body');

  if (!drawer || !backdrop || !body) return;
  backdrop.hidden = false;
  drawer.hidden = false;
  title.textContent = 'Đang tải chi tiết ngành...';
  uni.textContent = '';
  body.innerHTML = '<div class="loading-box">Đang tải dữ liệu lịch sử 2022–2026 &amp; dự đoán 2027...</div>';

  try {
    const detail = await api.getMajorDetail(majorId, {
      student_score: Number(state.profile.score),
      exam_block: state.profile.exam_block,
    });
    state.activeDrawerDetail = detail;
    const m = detail.major || detail;
    const u = detail.university || {};
    uni.textContent = `${u.code || m.university_code || ''} · ${u.name || m.university_name || ''}`;
    title.textContent = m.major_name || m.name || majorId;
    body.innerHTML = renderMajorDrawerContent(detail, state);
  } catch (err) {
    body.innerHTML = `<div class="warning-banner">${escapeHtml(err.message)}</div>`;
  }
}

function closeMajorDrawer() {
  state.activeDrawerMajorId = null;
  state.activeDrawerDetail = null;
  const backdrop = document.getElementById('major-drawer-backdrop');
  const drawer = document.getElementById('major-drawer');
  if (backdrop) backdrop.hidden = true;
  if (drawer) drawer.hidden = true;
}

function refreshOpenDrawer() {
  if (!state.activeDrawerDetail) return;
  const body = document.getElementById('major-drawer-body');
  if (body) body.innerHTML = renderMajorDrawerContent(state.activeDrawerDetail, state);
}

function renderFloatingAdvisor() {
  const msgContainer = document.getElementById('floating-advisor-messages');
  const promptContainer = document.getElementById('floating-advisor-prompts');
  if (msgContainer) {
    msgContainer.innerHTML = renderAdvisorChatMessages(state.advisorMessages, state);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }
  if (promptContainer) {
    const prompts = state.advisorFollowUps.length ? state.advisorFollowUps : STARTER_PROMPTS.slice(0, 3);
    promptContainer.innerHTML = prompts.map((p) => `
      <button type="button" class="prompt-chip" data-advisor-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>
    `).join('');
  }
}

async function sendAdvisorMessage(text) {
  const clean = text.trim();
  if (!clean || state.loading.advisor) return;

  state.advisorMessages.push({ role: 'user', text: clean });
  state.loading.advisor = true;
  renderFloatingAdvisor();
  if (state.activeTab === 'career' && state.careerSubTab === 'advisor') {
    renderActiveTab();
  }

  try {
    const res = await api.chatAdvisor({
      message: clean,
      context: {
        score: Number(state.profile.score),
        exam_block: state.profile.exam_block,
        region: state.predictFilters.region || null,
        max_tuition: state.predictFilters.max_tuition > 0 ? Number(state.predictFilters.max_tuition) : null,
        top_holland_codes: state.careerResult?.top_codes || [],
        wishlist_ids: state.wishlistIds,
      },
    });
    state.advisorMessages.push({
      role: 'ai',
      text: res.reply_markdown || 'Cố vấn AI HUST Pathfinder đã tiếp nhận câu hỏi của bạn.',
      referenced_majors: res.referenced_majors || [],
    });
    if (Array.isArray(res.follow_up_prompts) && res.follow_up_prompts.length) {
      state.advisorFollowUps = res.follow_up_prompts;
    }
  } catch (err) {
    state.advisorMessages.push({
      role: 'ai',
      text: `Xin lỗi, hiện không thể kết nối tới Cố vấn AI: ${err.message}`,
      referenced_majors: [],
    });
  } finally {
    state.loading.advisor = false;
    renderFloatingAdvisor();
    if (state.activeTab === 'career' && state.careerSubTab === 'advisor') {
      renderActiveTab();
      const box = document.getElementById('tab-advisor-messages');
      if (box) box.scrollTop = box.scrollHeight;
    }
  }
}

/* ============================================================================
   Wishlist, Compare & Tab Switching Actions
   ============================================================================ */
function toggleWishlist(majorId) {
  const idx = state.wishlistIds.indexOf(majorId);
  if (idx >= 0) {
    state.wishlistIds.splice(idx, 1);
    showToast('Đã xóa khỏi danh sách Nguyện vọng');
  } else {
    state.wishlistIds.push(majorId);
    showToast(`Đã thêm vào Nguyện vọng (NV${state.wishlistIds.length})`);
  }
  savePersistedState();
  syncChrome();
  renderFloatingAdvisor();
  refreshOpenDrawer();
  if (state.activeTab === 'wishlist') {
    fetchWishlist();
  } else {
    renderActiveTab();
  }
}

function toggleCompare(majorId) {
  const idx = state.compareIds.indexOf(majorId);
  if (idx >= 0) {
    state.compareIds.splice(idx, 1);
    showToast(`Đã bỏ khỏi danh sách So sánh (${state.compareIds.length}/3)`);
  } else {
    if (state.compareIds.length >= 3) {
      showToast('Chỉ so sánh tối đa 3 ngành cùng lúc — hãy bỏ bớt 1 ngành');
      return;
    }
    state.compareIds.push(majorId);
    showToast(`Đã thêm vào So sánh (${state.compareIds.length}/3)`);
  }
  savePersistedState();
  refreshOpenDrawer();
  if (state.activeTab === 'wishlist') {
    fetchCompare();
  } else {
    renderActiveTab();
  }
}

async function seedSampleWishlist() {
  if (!state.predictData?.predictions?.length) {
    await fetchPredict();
  }
  const preds = state.predictData?.predictions || [];
  if (!preds.length) {
    showToast('Không có đủ dữ liệu để tạo bộ nguyện vọng mẫu.');
    return;
  }
  const reaches = preds.filter((p) => getTierCode(p) === 'LOW').slice(0, 1);
  const matches = preds.filter((p) => getTierCode(p) === 'MID').slice(0, 2);
  const safes = preds.filter((p) => getTierCode(p) === 'HIGH').slice(0, 2);
  let picked = [...reaches, ...matches, ...safes].map((p) => p.major_id);
  if (picked.length < 5) {
    for (const p of preds) {
      if (!picked.includes(p.major_id)) picked.push(p.major_id);
      if (picked.length >= 5) break;
    }
  }
  state.wishlistIds = picked;
  savePersistedState();
  syncChrome();
  showToast(`Đã tạo nhanh bộ ${picked.length} nguyện vọng mẫu theo mức điểm ${fmtScore(state.profile.score)}`);
  switchTab('wishlist');
}

async function seedSampleCompare() {
  if (!state.predictData?.predictions?.length) {
    await fetchPredict();
  }
  const preds = state.predictData?.predictions || [];
  const sample = preds.slice(0, 3).map((p) => p.major_id);
  if (sample.length >= 2) {
    state.compareIds = sample;
    savePersistedState();
    await fetchCompare();
  }
}

function updateStudentProfile({ score, exam_block, method = 'THPT', raw_method_score = null }) {
  const clamped = Math.max(10, Math.min(30, Number(score)));
  state.profile.score = Number(clamped.toFixed(2));
  if (exam_block) state.profile.exam_block = exam_block;
  state.profile.method = method;
  state.profile.raw_method_score = raw_method_score;
  savePersistedState();
  syncChrome();
}

function switchTab(tab) {
  const validTabs = ['predict', 'converter', 'career', 'wishlist', 'explore'];
  if (!validTabs.includes(tab)) return;
  state.activeTab = tab;
  if (window.location.hash !== `#${tab}`) {
    history.replaceState(null, '', `#${tab}`);
  }
  syncChrome();
  renderActiveTab();

  if (tab === 'predict' && !state.predictData) fetchPredict();
  if (tab === 'converter' && !state.converterResult) fetchConverter();
  if (tab === 'career') {
    ensureCareerQuestions();
    if (state.careerSubTab === 'advisor') {
      const box = document.getElementById('tab-advisor-messages');
      if (box) box.scrollTop = box.scrollHeight;
    }
  }
  if (tab === 'wishlist') {
    if (state.wishlistIds.length) fetchWishlist();
    if (state.compareIds.length >= 2) fetchCompare();
  }
  if (tab === 'explore' && !state.exploreData) fetchExplore();
}

/* ============================================================================
   Tab Rendering & Per-Tab Event Binding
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
  } else if (state.activeTab === 'career') {
    panel.innerHTML = renderCareerTab(state);
    bindCareerEvents(panel);
  } else if (state.activeTab === 'wishlist') {
    panel.innerHTML = renderWishlistTab(state);
    bindWishlistEvents(panel);
  } else if (state.activeTab === 'explore') {
    panel.innerHTML = renderExploreTab(state);
    bindExploreEvents(panel);
  }
}

function bindPredictEvents(panel) {
  const form = panel.querySelector('#predict-form');
  const range = panel.querySelector('#pred-tuition-range');
  const rangeLabel = panel.querySelector('#pred-tuition-label');
  if (range && rangeLabel) {
    range.addEventListener('input', () => {
      const v = Number(range.value);
      rangeLabel.textContent = v > 0 ? `${v} tr/năm` : 'Không giới hạn';
    });
  }
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const score = Number(panel.querySelector('#pred-score-input').value);
      const block = panel.querySelector('#pred-block-select').value;
      state.predictFilters.region = panel.querySelector('#pred-region-select').value;
      state.predictFilters.category = panel.querySelector('#pred-category-select').value;
      state.predictFilters.max_tuition = Number(panel.querySelector('#pred-tuition-range').value || 0);
      updateStudentProfile({ score, exam_block: block });
      fetchPredict();
    });
  }
  panel.querySelectorAll('[data-pred-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.predictFilters.tier = btn.dataset.predTier;
      renderActiveTab();
    });
  });
  const resetBtn = panel.querySelector('[data-action="reset-predict-filters"]');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.predictFilters = { region: '', category: '', max_tuition: 0, tier: 'ALL' };
      fetchPredict();
    });
  }
}

function bindConverterEvents(panel) {
  panel.querySelectorAll('[data-conv-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const method = btn.dataset.convMethod;
      state.converter.method = method;
      const defaults = { THPT: 24.0, HSA: 100, 'V-ACT': 850, TSA: 72, HOC_BA: 27.0 };
      state.converter.raw_score = defaults[method] ?? 24.0;
      if (method !== 'THPT' && method !== 'HOC_BA') state.converter.use_subjects = false;
      savePersistedState();
      fetchConverter();
    });
  });

  const useSubj = panel.querySelector('#conv-use-subjects');
  if (useSubj) {
    useSubj.addEventListener('change', () => {
      state.converter.use_subjects = useSubj.checked;
      if (useSubj.checked) {
        const sum = state.converter.subject_scores.reduce((a, b) => a + Number(b || 0), 0);
        state.converter.raw_score = Number(sum.toFixed(2));
      }
      renderActiveTab();
    });
  }

  panel.querySelectorAll('.conv-subj-input').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.dataset.subjIdx);
      state.converter.subject_scores[idx] = Number(inp.value || 0);
      const sum = state.converter.subject_scores.reduce((a, b) => a + Number(b || 0), 0);
      state.converter.raw_score = Number(Math.min(30, sum).toFixed(2));
      const rawInp = panel.querySelector('#conv-raw-score');
      if (rawInp) rawInp.value = String(state.converter.raw_score);
    });
  });

  const blockSel = panel.querySelector('#conv-block');
  if (blockSel) {
    blockSel.addEventListener('change', () => {
      state.converter.exam_block = blockSel.value;
      renderActiveTab();
    });
  }

  const form = panel.querySelector('#converter-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      state.converter.exam_block = panel.querySelector('#conv-block').value;
      state.converter.raw_score = Number(panel.querySelector('#conv-raw-score').value);
      state.converter.region_code = panel.querySelector('#conv-region').value;
      state.converter.policy_code = panel.querySelector('#conv-policy').value;
      state.converter.ielts_band = panel.querySelector('#conv-ielts').value;
      savePersistedState();
      fetchConverter();
    });
  }

  const applyBtn = panel.querySelector('#apply-converted-score-btn');
  if (applyBtn && state.converterResult) {
    applyBtn.addEventListener('click', () => {
      const method = state.converter.method;
      updateStudentProfile({
        score: state.converterResult.final_score,
        exam_block: state.converter.exam_block,
        method,
        raw_method_score: ['HSA', 'V-ACT', 'TSA'].includes(method) ? Number(state.converter.raw_score) : null,
      });
      showToast(`Đã áp dụng ${fmtScore(state.profile.score)} điểm (${state.profile.exam_block}) để Dự đoán 2027`);
      state.predictData = null;
      switchTab('predict');
    });
  }
}

function bindCareerEvents(panel) {
  panel.querySelectorAll('[data-career-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.careerSubTab = btn.dataset.careerSubtab;
      renderActiveTab();
    });
  });

  const regionSel = panel.querySelector('#career-region-select');
  if (regionSel) {
    regionSel.addEventListener('change', () => {
      state.careerFilters.region = regionSel.value;
    });
  }
  const tuitionInp = panel.querySelector('#career-max-tuition');
  if (tuitionInp) {
    tuitionInp.addEventListener('input', () => {
      state.careerFilters.max_tuition = tuitionInp.value;
    });
  }

  panel.querySelectorAll('[data-q-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.careerAnswers[btn.dataset.qId] = Number(btn.dataset.qVal);
      savePersistedState();
      renderActiveTab();
    });
  });

  const prevBtn = panel.querySelector('#career-prev-step');
  if (prevBtn) prevBtn.addEventListener('click', () => { state.careerStep = Math.max(0, state.careerStep - 1); renderActiveTab(); });

  const nextBtn = panel.querySelector('#career-next-step');
  if (nextBtn) nextBtn.addEventListener('click', () => { state.careerStep = Math.min(2, state.careerStep + 1); renderActiveTab(); });

  const demoBtn = panel.querySelector('#career-fill-demo-btn');
  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      const demo = {
        R1: 4, R2: 5, R3: 4,
        I1: 5, I2: 5, I3: 5,
        A1: 2, A2: 3, A3: 2,
        S1: 3, S2: 2, S3: 3,
        E1: 4, E2: 4, E3: 3,
        C1: 3, C2: 4, C3: 3,
      };
      state.careerAnswers = demo;
      state.careerStep = 2;
      savePersistedState();
      submitCareerAssessment();
    });
  }

  const resetBtn = panel.querySelector('#career-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.careerAnswers = {};
      state.careerResult = null;
      state.careerStep = 0;
      savePersistedState();
      renderActiveTab();
    });
  }

  const submitBtn = panel.querySelector('#career-submit-btn');
  if (submitBtn) submitBtn.addEventListener('click', submitCareerAssessment);

  const tabChatForm = panel.querySelector('#tab-advisor-form');
  if (tabChatForm) {
    tabChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = panel.querySelector('#tab-advisor-input');
      if (!inp) return;
      const msg = inp.value;
      inp.value = '';
      sendAdvisorMessage(msg);
    });
  }
}

function bindWishlistEvents(panel) {
  const optBtn = panel.querySelector('#optimize-wishlist-btn');
  if (optBtn) {
    optBtn.addEventListener('click', () => {
      const optimized = state.wishlistData?.optimized_order;
      if (optimized?.length) {
        state.wishlistIds = optimized.map((item) => item.major_id);
        savePersistedState();
        showToast('Đã sắp xếp tối ưu NV1..NVn theo thuật toán lọc ảo Bộ GD&ĐT!');
        fetchWishlist();
      }
    });
  }

  panel.querySelectorAll('[data-nv-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.nvIdx);
      const dir = btn.dataset.nvMove;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= state.wishlistIds.length) return;
      const copy = [...state.wishlistIds];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      state.wishlistIds = copy;
      savePersistedState();
      fetchWishlist();
    });
  });

  const clearWl = panel.querySelector('#clear-wishlist-btn');
  if (clearWl) {
    clearWl.addEventListener('click', () => {
      state.wishlistIds = [];
      state.wishlistData = null;
      savePersistedState();
      syncChrome();
      renderActiveTab();
    });
  }

  const printBtn = panel.querySelector('#print-wishlist-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  const seedCmp = panel.querySelector('#seed-compare-btn');
  if (seedCmp) seedCmp.addEventListener('click', seedSampleCompare);

  const clearCmp = panel.querySelector('#clear-compare-btn');
  if (clearCmp) {
    clearCmp.addEventListener('click', () => {
      state.compareIds = [];
      state.compareData = null;
      savePersistedState();
      renderActiveTab();
    });
  }
}

function bindExploreEvents(panel) {
  panel.querySelectorAll('[data-explore-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.exploreFilters.viewMode = btn.dataset.exploreMode;
      renderActiveTab();
    });
  });

  panel.querySelectorAll('[data-explore-region]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.exploreFilters.region = btn.dataset.exploreRegion;
      fetchExplore();
    });
  });

  const searchInp = panel.querySelector('#explore-search-input');
  if (searchInp) {
    searchInp.addEventListener('input', () => {
      state.exploreFilters.q = searchInp.value;
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(fetchExplore, 220);
    });
  }

  const bindSelect = (selector, key) => {
    const el = panel.querySelector(selector);
    if (!el) return;
    el.addEventListener('change', () => {
      state.exploreFilters[key] = el.value;
      fetchExplore();
    });
  };
  bindSelect('#explore-category-select', 'category');
  bindSelect('#explore-block-select', 'exam_block');
  bindSelect('#explore-type-select', 'type');
  bindSelect('#explore-tier-select', 'tier');
  bindSelect('#explore-sort-select', 'sort_by');

  const tuitionInp = panel.querySelector('#explore-max-tuition');
  if (tuitionInp) {
    tuitionInp.addEventListener('change', () => {
      state.exploreFilters.max_tuition = tuitionInp.value;
      fetchExplore();
    });
  }

  const resetBtn = panel.querySelector('#explore-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.exploreFilters = {
        ...state.exploreFilters,
        q: '',
        region: '',
        category: '',
        exam_block: '',
        type: '',
        tier: '',
        max_tuition: '',
        sort_by: 'predicted_desc',
      };
      fetchExplore();
    });
  }

  panel.querySelectorAll('[data-toggle-uni]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleUni;
      if (state.expandedUnis.has(id)) state.expandedUnis.delete(id);
      else state.expandedUnis.add(id);
      renderActiveTab();
    });
  });
}

/* ============================================================================
   Global Delegated Listeners & Boot
   ============================================================================ */
function bindGlobalEvents() {
  // Delegated actions across tabs, drawers, and advisor chips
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

    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      const majorId = actionEl.dataset.majorId;
      if (action === 'open-major' && majorId) openMajorDrawer(majorId);
      else if (action === 'toggle-wishlist' && majorId) toggleWishlist(majorId);
      else if (action === 'toggle-compare' && majorId) toggleCompare(majorId);
      else if (action === 'seed-sample-wishlist') seedSampleWishlist();
      return;
    }

    const promptBtn = e.target.closest('[data-advisor-prompt]');
    if (promptBtn) {
      sendAdvisorMessage(promptBtn.dataset.advisorPrompt);
      return;
    }
  });

  // Theme toggle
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
  document.getElementById('quick-score-apply')?.addEventListener('click', () => {
    const block = document.getElementById('quick-block-select')?.value;
    const score = Number(document.getElementById('quick-score-input')?.value);
    if (Number.isNaN(score) || score < 10 || score > 30) {
      showToast('Vui lòng nhập điểm hợp lệ từ 10.00 đến 30.00');
      return;
    }
    updateStudentProfile({ score, exam_block: block });
    if (popover) popover.hidden = true;
    showToast(`Đã cập nhật hồ sơ: ${block} · ${fmtScore(score)} điểm`);
    state.predictData = null;
    if (state.activeTab === 'predict') fetchPredict();
    else if (state.activeTab === 'wishlist') {
      if (state.wishlistIds.length) fetchWishlist();
      if (state.compareIds.length >= 2) fetchCompare();
    } else if (state.activeTab === 'explore') fetchExplore();
    else renderActiveTab();
  });
  document.getElementById('quick-go-converter')?.addEventListener('click', () => {
    if (popover) popover.hidden = true;
    switchTab('converter');
  });

  // Major Detail Drawer close
  document.getElementById('major-drawer-close')?.addEventListener('click', closeMajorDrawer);
  document.getElementById('major-drawer-backdrop')?.addEventListener('click', closeMajorDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMajorDrawer();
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

  const hashTab = window.location.hash.replace('#', '');
  if (['predict', 'converter', 'career', 'wishlist', 'explore'].includes(hashTab)) {
    state.activeTab = hashTab;
  }

  syncChrome();
  renderFloatingAdvisor();
  renderActiveTab();

  // Load health stats for footer asynchronously
  api.getHealth().then((h) => {
    const el = document.getElementById('footer-stats');
    if (el && h) {
      el.textContent = `${h.universities_count || 35} trường đại học · ${h.majors_count || 170} ngành đào tạo · Dữ liệu 2022–2026 & Dự đoán 2027 · Thông tư 06/2026/TT-BGDĐT`;
    }
  }).catch(() => {});

  // Immediately hydrate active tab (Tab 1 predict fires immediately with pre-seeded A00 · 25.50!)
  switchTab(state.activeTab);
}

init();
