/**
 * HUST Pathfinder 2027 — Dual-Mode API Client
 * Automatically uses live FastAPI (/api/v1/*) when available on localhost/backend host,
 * and seamlessly uses the built-in browser engine (local_engine.js) on GitHub Pages / static hosting.
 */

import { localEngine } from './local_engine.js';

const API_BASE = '/api/v1';

let backendProbePromise = null;

function isStaticOnlyHost() {
  if (typeof window === 'undefined' || !window.location) return false;
  const host = window.location.hostname || '';
  const proto = window.location.protocol || '';
  return proto === 'file:' || host.endsWith('.github.io');
}

async function hasLiveBackend() {
  if (isStaticOnlyHost()) return false;
  if (!backendProbePromise) {
    backendProbePromise = (async () => {
      try {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 1200) : null;
        const res = await fetch(`${API_BASE}/health`, {
          headers: { Accept: 'application/json' },
          signal: controller ? controller.signal : undefined,
        });
        if (timer) clearTimeout(timer);
        if (!res.ok) return false;
        const data = await res.json();
        return data?.status === 'ok';
      } catch {
        return false;
      }
    })();
  }
  return backendProbePromise;
}

async function request(path, options = {}) {
  const config = {
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(`${API_BASE}${path}`, config);
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detail = payload?.detail
      ? (typeof payload.detail === 'string' ? payload.detail : JSON.stringify(payload.detail))
      : `Lỗi kết nối máy chủ (${response.status})`;
    throw new Error(detail);
  }
  return payload;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

async function dualCall(remoteFn, localFn) {
  if (await hasLiveBackend()) {
    try {
      return await remoteFn();
    } catch {
      return localFn();
    }
  }
  return localFn();
}

export const api = {
  getHealth() {
    return dualCall(() => request('/health'), () => localEngine.getHealth());
  },

  getMetadata() {
    return dualCall(() => request('/metadata'), () => localEngine.getMetadata());
  },

  getUniversities(params = {}) {
    return dualCall(
      () => request(`/universities${buildQuery(params)}`),
      () => localEngine.getUniversities(params)
    );
  },

  getUniversity(uniId) {
    return dualCall(
      () => request(`/universities/${encodeURIComponent(uniId)}`),
      () => localEngine.getUniversity(uniId)
    );
  },

  getMajorDetail(majorId, { student_score = null, exam_block = null } = {}) {
    return dualCall(
      () => request(`/majors/${encodeURIComponent(majorId)}${buildQuery({ student_score, exam_block })}`),
      () => localEngine.getMajorDetail(majorId, { student_score, exam_block })
    );
  },

  convertScore(body) {
    return dualCall(
      () => request('/score/convert', { method: 'POST', body: JSON.stringify(body) }),
      () => localEngine.convertScore(body)
    );
  },

  predict(body) {
    return dualCall(
      () => request('/predict', { method: 'POST', body: JSON.stringify(body) }),
      () => localEngine.predict(body)
    );
  },

  getCareerQuestions() {
    return dualCall(() => request('/career/questions'), () => localEngine.getCareerQuestions());
  },

  assessCareer(body) {
    return dualCall(
      () => request('/career/assess', { method: 'POST', body: JSON.stringify(body) }),
      () => localEngine.assessCareer(body)
    );
  },

  optimizeWishlist(body) {
    return dualCall(
      () => request('/wishlist/optimize', { method: 'POST', body: JSON.stringify(body) }),
      () => localEngine.optimizeWishlist(body)
    );
  },

  compareMajors(body) {
    return dualCall(
      () => request('/compare', { method: 'POST', body: JSON.stringify(body) }),
      () => localEngine.compareMajors(body)
    );
  },

  chatAdvisor(body) {
    return dualCall(
      () => request('/advisor/chat', { method: 'POST', body: JSON.stringify(body) }),
      () => localEngine.chatAdvisor(body)
    );
  },
};
