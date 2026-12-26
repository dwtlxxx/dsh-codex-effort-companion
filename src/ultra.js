/* Inlined into src/client.js at the __CXC_ULTRA_JS__ marker by scripts/build.mjs. */

const ULTRA_STOP_ID = '__cxc_ultra__';
const ULTRA_NAME = 'Ultra';
const ULTRA_ROUTE = '/dsh-codex-effort-companion/ultra';
const ULTRA_STORAGE_KEY = 'dsh-codex-effort-companion.ultra.v1';
const ULTRA_HEARTBEAT_MS = 30000;
const DEFAULT_ULTRA_FLASH_TEXT = '更快消耗使用额度';

/** Synthetic Ultra exists only when the real `max` id exists and no native `ultra` does. */
function ultraBaseFor(reasoning) {
  const efforts = Array.isArray(reasoning?.efforts) ? reasoning.efforts : [];
  const ids = efforts.map(effort => String(effort?.id ?? '').trim().toLowerCase());
  if (ids.includes('ultra')) return null; // never shadow a real provider effort
  return ids.includes('max') ? 'max' : null;
}

function ultraModeKey(sessionId, selection) {
  if (!sessionId || !selection) return '';
  return `${sessionId}\0${selection.provider}\0${selection.model}`;
}

/**
 * Approaching the synthetic Ultra from Max is deliberately heavy: the first
 * part of the normally-spaced gap moves only a little, then tension releases as
 * the pointer nears the right edge. All real effort positions below Max stay
 * linear. The function is monotonic, so pulling back always works.
 */
function applyUltraResistance(fraction, stops) {
  const value = Math.max(0, Math.min(1, fraction));
  const ultraIndex = Array.isArray(stops) ? stops.findIndex(stop => stop?.ultra === true) : -1;
  if (ultraIndex < 1 || stops.length < 2) return value;
  const hinge = (ultraIndex - 1) / (stops.length - 1);
  if (value <= hinge) return value;
  const t = (value - hinge) / (1 - hinge);
  return hinge + (1 - hinge) * Math.pow(t, 2.25);
}

function prefersReducedMotion() {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches === true;
  } catch { return false; }
}

function readUltraFlag(key) {
  if (!key) return false;
  try {
    const raw = window.localStorage.getItem(ULTRA_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) && list.includes(key);
  } catch { return false; }
}

function writeUltraFlag(key, on) {
  if (!key) return false;
  try {
    const raw = window.localStorage.getItem(ULTRA_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : [];
    const next = on ? (list.includes(key) ? list : [...list, key]) : list.filter(item => item !== key);
    if (next.length) window.localStorage.setItem(ULTRA_STORAGE_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(ULTRA_STORAGE_KEY);
    return true;
  } catch { return false; }
}

/** Tell the host whether this session currently has the Ultra instruction on. */
async function postUltraMode(sessionId, on) {
  if (!sessionId) return false;
  try {
    const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
    const url = /^(?:https?|dsh-app):/.test(origin) ? origin + ULTRA_ROUTE : ULTRA_ROUTE;
    const response = await window.fetch(url, {
      method: 'POST', cache: 'no-store', credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId, ultra: on === true })
    });
    return Boolean(response?.ok);
  } catch { return false; }
}

/** Live values for the client-side Ultra entrance effect (plugin-page Config). */
async function fetchUltraSettings() {
  try {
    const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
    const url = /^(?:https?|dsh-app):/.test(origin) ? origin + ULTRA_ROUTE : ULTRA_ROUTE;
    const response = await window.fetch(url, { method: 'GET', cache: 'no-store', credentials: 'same-origin' });
    if (!response?.ok) return null;
    const data = await response.json();
    if (!data || data.ok !== true) return null;
    return {
      enabled: data.ultraFlash !== false,
      text: typeof data.ultraFlashText === 'string' && data.ultraFlashText.trim() ? data.ultraFlashText.trim() : DEFAULT_ULTRA_FLASH_TEXT
    };
  } catch { return null; }
}
