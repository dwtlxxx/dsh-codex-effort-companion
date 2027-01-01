/**
 * Codex effort companion v0.5 — a focused enhancer for the SHIPPED effort row.
 *
 * The plugin contributes no visible button of its own. A headless slot entry
 * observes the official model menu ([data-model-menu]) and intercepts only its
 * reasoning row. The row is painted with a level-dependent gradient; activating
 * it opens a continuous, elastic effort slider while the official menu stays
 * visible as the "parent" row. Model switching remains entirely official.
 */
window.__ModuleLoader__.load({
  id: 'dsh-codex-effort-companion',
  factory(require) {
    const React = require('react');
    const { useState, useEffect, useLayoutEffect, useRef, useMemo, useSyncExternalStore, useId } = React;
    const h = React.createElement;
    const NS = 'dsh-codex-effort-companion';
    const P = 'cxc';
    const CSS = ".cxc-scope{--cxc-knob: var(--dsw-alias-bg-layer-2, #f8f8f8);--cxc-knob-shadow: rgba(0, 0, 0, .12);--cxc-dot-passed: rgba(255, 255, 255, .58);--cxc-peak: linear-gradient(90deg, #3b83f6 0%, #3d7bf3 16%, #4c75f4 30%, #6473fa 42%, #8d80fc 52%, #a779fe 66%, #9e73fe 76%, #845af9 88%, #7448ee 100%);font-family: var(--dsw-font-family, system-ui, sans-serif);font-size: 14px;line-height: 1.4;color: var(--dsw-alias-label-primary);letter-spacing: 0;}.cxc-scope[data-cxc-dark=\"true\"]{--cxc-knob: #f9fafb;--cxc-knob-shadow: rgba(0, 0, 0, .45);--cxc-dot-passed: #f9fafb;--cxc-peak: linear-gradient(90deg, #3e89ff 0%, #438bff 14%, #518dff 28%, #668bff 40%, #7c8aff 50%, #a084ff 62%, #b085ff 72%, #af8bff 80%, #af95ff 90%, #b296fe 100%);}.cxc-scope *{box-sizing: border-box;}.cxc-card{position: fixed;z-index: 1450;width: 272px;max-width: calc(100vw - 24px);display: flex;flex-direction: column;overflow: hidden;padding: 0;border-radius: 14px;color: var(--dsw-alias-label-primary);background: var(--dsw-specific-menu, var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-2, #f8f8fa)));box-shadow: var(--dsw-elevation-panel, 0 12px 34px rgba(28, 38, 74, .18));border: 1px solid var(--dsw-alias-border-l1, rgba(100, 110, 140, .14));-webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(24px) saturate(140%));backdrop-filter: var(--dsw-menu-backdrop-filter, blur(24px) saturate(140%));animation: cxc-pop .18s cubic-bezier(.2, .8, .2, 1) both;}.cxc-card.cxc-peak{border-color: var(--dsw-alias-border-l2, rgba(145, 78, 246, .28));}.cxc-scope[data-cxc-dark=\"true\"] .cxc-card.cxc-peak{border-color: var(--dsw-alias-border-l1, rgba(255, 255, 255, .14));}@keyframes cxc-pop{from{opacity: 0;transform: translateY(6px) scale(.975);}to{opacity: 1;transform: translateY(0) scale(1);}}.cxc-head{display: flex;align-items: flex-start;gap: 2px;padding: 6px 6px 0;}.cxc-mark{flex: none;width: 28px;height: 28px;margin-top: 4px;display: grid;place-items: center;color: var(--cxc-ink, #4a86ee);pointer-events: none;}.cxc-mark svg{width: 15px;height: 15px;}.cxc-head-copy{flex: 1 1 auto;min-width: 0;display: flex;flex-direction: column;align-items: center;padding: 3px 4px 2px;text-align: center;}.cxc-heading{display: inline-flex;align-items: center;justify-content: center;max-width: 100%;color: var(--cxc-ink, #3989e9);font-size: 14px;font-weight: 500;line-height: 20px;white-space: nowrap;transition: color .22s ease;}.cxc-model-name{display: block;max-width: 100%;color: var(--dsw-alias-label-secondary, #6d7280);font-size: 12px;line-height: 16px;overflow-wrap: anywhere;}.cxc-tool{flex: none;width: 28px;height: 28px;margin-top: 4px;padding: 0;display: grid;place-items: center;border-radius: 8px;color: var(--dsw-alias-label-caption, #747b89);cursor: pointer;user-select: none;}.cxc-tool:hover{background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, .12));color: var(--dsw-alias-label-primary);}.cxc-tool[aria-disabled=\"true\"]{opacity: .35;pointer-events: none;cursor: default;}.cxc-tool svg{width: 16px;height: 16px;}.cxc-body{padding: 7px 12px 13px;}.cxc-rail{position: relative;height: 30px;border-radius: 16px;touch-action: none;cursor: grab;user-select: none;--cxc-pos: 0;}.cxc-rail.dragging{cursor: grabbing;}.cxc-track{position: absolute;left: 0;right: 0;top: 2px;height: 26px;border-radius: 16px;background: var(--cxc-track, #e8e7e8);transition: background .25s ease;}.cxc-fill{position: absolute;left: 0;top: 2px;overflow: hidden;pointer-events: none;height: 26px;width: calc(15px + (100% - 30px) * var(--cxc-pos));border-radius: 16px;background: var(--cxc-fill, #3a83f7);transition: width .44s cubic-bezier(.2, .8, .2, 1), background .25s ease;}.cxc-rail.dragging .cxc-fill{transition: none;}.cxc-rail.peak .cxc-fill{background: var(--cxc-peak);background-size: 155% 100%;animation: cxc-colorflow 3.8s ease-in-out infinite alternate;}.cxc-rail.peak .cxc-fill::before{content: \"\";position: absolute;inset: -10px -40px;pointer-events: none;background: linear-gradient(100deg, transparent 18%, rgba(255, 255, 255, .035) 35%, rgba(255, 255, 255, .26) 48%, rgba(255, 255, 255, .04) 66%, transparent 84%);animation: cxc-shimmer 4.5s ease-in-out infinite alternate;}@keyframes cxc-colorflow{from{background-position: 0 0;}to{background-position: 100% 0;}}@keyframes cxc-shimmer{from{transform: translateX(-45%);}to{transform: translateX(45%);}}.cxc-spark{position: absolute;top: var(--top);left: 0;width: 3px;height: 3px;border-radius: 50%;background: #fff;opacity: 0;pointer-events: none;transform: scale(var(--b, 1));animation: cxc-drift var(--dur, 3s) linear var(--delay, 0s) infinite;will-change: transform, opacity;}@keyframes cxc-drift{0%{transform: translate3d(-8px, 0, 0) scale(var(--b, 1));opacity: 0;}8%{opacity: var(--b, 1);}92%{opacity: var(--b, 1);}100%{transform: translate3d(252px, 0, 0) scale(var(--b, 1));opacity: 0;}}.cxc-dot{position: absolute;z-index: 2;top: 13px;left: calc(15px + (100% - 30px) * var(--tick, 0));width: 4px;height: 4px;margin-left: -2px;border-radius: 50%;pointer-events: none;background: var(--dsw-alias-label-caption, #8d91a6);opacity: .65;transition: background .18s ease, opacity .18s ease;}.cxc-dot.passed{background: var(--cxc-dot-passed);opacity: 1;}.cxc-rail.peak .cxc-dot{opacity: 0;transition: opacity .25s ease;}.cxc-knob{position: absolute;z-index: 3;top: 0;left: calc((100% - 30px) * var(--cxc-pos));width: 30px;height: 30px;border-radius: 50%;pointer-events: none;background: var(--cxc-knob);border: .5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .07));box-shadow: var(--dsw-elevation-panel, 0 4px 12px rgba(20, 30, 60, .15)), 0 1px 3px var(--cxc-knob-shadow);transform: scale(1);transform-origin: 50% 50%;transition: left .52s cubic-bezier(.34, 1.56, .72, 1), transform .34s cubic-bezier(.34, 1.56, .64, 1), box-shadow .22s ease;}.cxc-rail.dragging .cxc-knob{transform: scale(1.16);transition: transform .14s cubic-bezier(.2, .9, .3, 1.2), box-shadow .2s ease;}.cxc-bloom{position: absolute;z-index: 4;top: 15px;left: calc(15px + (100% - 30px) * var(--cxc-pos));width: 0;height: 0;pointer-events: none;}.cxc-halo{position: absolute;left: 0;top: 0;width: 52px;height: 52px;margin: -26px 0 0 -26px;border-radius: 50%;background: radial-gradient(circle, var(--cxc-mote, #c9a9fb) 0%, transparent 66%);opacity: 0;animation: cxc-halo-ring .5s ease-out 1 both;}@keyframes cxc-halo-ring{0%{opacity: .55;transform: scale(.24);}100%{opacity: 0;transform: scale(1.55);}}.cxc-mote{position: absolute;left: 0;top: 0;width: var(--sz, 4px);height: var(--sz, 4px);margin-top: calc(var(--sz, 4px) * -.5);margin-left: calc(var(--sz, 4px) * -.5);border-radius: 50%;background: var(--cxc-mote, #c9a9fb);box-shadow: 0 0 6px var(--cxc-mote, #c9a9fb);opacity: 0;animation: cxc-burst var(--bd, .62s) cubic-bezier(.15, .72, .25, 1) var(--bdel, 0s) 1 both;}@keyframes cxc-burst{0%{opacity: 0;transform: translate(var(--x0, 0px), var(--y0, 0px)) scale(.4);}18%{opacity: var(--bmax, .95);}100%{opacity: 0;transform: translate(var(--x1, 0px), var(--y1, 0px)) scale(.5);}}.cxc-status{display: flex;align-items: flex-start;flex-wrap: wrap;gap: 5px 8px;margin-top: 7px;color: var(--dsw-alias-state-error-primary, #d6464d);font-size: 12px;line-height: 1.45;}.cxc-status-text{flex: 1 1 auto;min-width: 0;overflow-wrap: anywhere;}.cxc-retry{flex: none;padding: 0;color: inherit;font-size: 12px;font-weight: 600;text-decoration: underline;text-underline-offset: 2px;cursor: pointer;}.cxc-sr{position: absolute;width: 1px;height: 1px;padding: 0;overflow: hidden;clip-path: inset(50%);white-space: nowrap;}.cxc-card.cxc-ultra{border-color: rgba(139, 92, 246, .58);box-shadow: 0 0 0 1px rgba(216, 180, 254, .24), 0 0 26px rgba(139, 92, 246, .30), var(--dsw-elevation-panel, 0 12px 34px rgba(28, 38, 74, .18));}.cxc-scope[data-cxc-dark=\"true\"] .cxc-card.cxc-ultra{border-color: rgba(196, 181, 253, .46);box-shadow: 0 0 0 1px rgba(192, 132, 252, .18), 0 0 30px rgba(139, 92, 246, .38), var(--dsw-elevation-panel, 0 12px 34px rgba(0, 0, 0, .4));}.cxc-rail.ultra{isolation: isolate;}.cxc-rail.ultra::before{content: \"\";position: absolute;z-index: 0;inset: -7px -6px;border-radius: 22px;pointer-events: none;background: linear-gradient(95deg, rgba(109, 40, 217, .12), rgba(192, 132, 252, .38) 58%, rgba(245, 208, 254, .72));filter: blur(9px);opacity: .62;animation: cxc-ultra-aura 1.9s ease-in-out infinite alternate;}.cxc-scope[data-cxc-dark=\"true\"] .cxc-rail.ultra::before{background: linear-gradient(95deg, rgba(76, 29, 149, .28), rgba(147, 51, 234, .46) 58%, rgba(233, 213, 255, .66));opacity: .68;}.cxc-rail.ultra .cxc-track{z-index: 1;box-shadow: inset 0 0 0 1px rgba(233, 213, 255, .24);}.cxc-rail.ultra .cxc-fill{z-index: 1;background: linear-gradient(90deg, #4916c9 0%, #7627e8 24%, #9b3cf4 47%, #b65cff 69%, #e7c7ff 100%);background-size: 220% 100%;box-shadow: 0 0 16px rgba(168, 85, 247, .68), inset 0 0 8px rgba(255, 255, 255, .26);animation: cxc-colorflow 2.3s ease-in-out infinite alternate;}.cxc-scope[data-cxc-dark=\"true\"] .cxc-rail.ultra .cxc-fill{background: linear-gradient(90deg, #39168f 0%, #6426db 24%, #9537f2 48%, #b55aff 69%, #efdbff 100%);background-size: 220% 100%;box-shadow: 0 0 20px rgba(168, 85, 247, .80), inset 0 0 9px rgba(255, 255, 255, .30);}.cxc-rail.ultra .cxc-fill::before{inset: -10px -52px;background: linear-gradient(102deg, transparent 24%, rgba(255, 255, 255, .06) 36%, rgba(255, 255, 255, .62) 47%, rgba(255, 255, 255, .12) 55%, transparent 72%);animation: cxc-shimmer 1.75s ease-in-out infinite alternate;}.cxc-rail.ultra .cxc-fill::after{content: \"\";position: absolute;inset: 0;pointer-events: none;background: repeating-linear-gradient(116deg, transparent 0 30px, rgba(255, 255, 255, .16) 33px, rgba(255, 255, 255, .03) 37px, transparent 41px 68px);animation: cxc-energy-sweep 2.8s linear infinite;}.cxc-rail.ultra .cxc-spark{width: 4px;height: 4px;box-shadow: 0 0 8px #fff, 0 0 15px rgba(233, 213, 255, .9);animation-duration: calc(var(--dur, 3s) * .58);}.cxc-ultra-spark{position: absolute;top: var(--top);left: 0;width: 2px;height: 2px;border-radius: 50%;background: #f5edff;box-shadow: 0 0 6px #fff, 0 0 12px #c084fc;opacity: 0;pointer-events: none;transform: scale(var(--b, 1));animation: cxc-drift var(--dur, 1.4s) linear var(--delay, 0s) infinite;will-change: transform, opacity;}.cxc-rail.ultra .cxc-knob{background: radial-gradient(circle at 36% 28%, #ffffff 0 38%, #f0e5ff 68%, #d6bcff 100%);border-color: rgba(221, 201, 255, .94);box-shadow: 0 0 0 3px rgba(192, 132, 252, .20), 0 0 22px rgba(168, 85, 247, .78), 0 4px 14px rgba(76, 29, 149, .36);}.cxc-rail.ultra .cxc-knob::after{content: \"\";position: absolute;inset: -5px;border-radius: 50%;pointer-events: none;border: 1px solid rgba(233, 213, 255, .78);animation: cxc-ultra-ring 1.65s ease-out infinite;}.cxc-rail.dragging.resisting .cxc-knob{transform: scale(1.11) scaleX(.83);}.cxc-rail.dragging.resisting .cxc-fill{box-shadow: 0 0 24px rgba(192, 132, 252, .95), inset 0 0 9px rgba(255, 255, 255, .36);}@keyframes cxc-ultra-aura{from{opacity: .45;transform: scale(.96);}to{opacity: .92;transform: scale(1.035);}}@keyframes cxc-energy-sweep{from{transform: translateX(-28%);}to{transform: translateX(28%);}}@keyframes cxc-ultra-ring{0%{opacity: .88;transform: scale(.82);}100%{opacity: 0;transform: scale(1.32);}}.cxc-flash{display: inline-flex;position: relative;align-items: center;justify-content: center;max-width: 100%;overflow: hidden;font-size: 11px;font-weight: 600;line-height: 20px;letter-spacing: .025em;white-space: nowrap;}.cxc-flash-text{position: relative;z-index: 1;display: block;max-width: 100%;overflow: hidden;text-overflow: ellipsis;white-space: nowrap;color: transparent;-webkit-text-fill-color: transparent;background-image: linear-gradient(102deg, #6d28d9 0%, #a855f7 22%, #e9d5ff 39%, #ffffff 46%, #d8b4fe 54%, #9333ea 70%, #7e22ce 100%);background-size: 220% 100%;-webkit-background-clip: text;background-clip: text;animation: cxc-flash-sweep 1.55s cubic-bezier(.2, .72, .25, 1) both;}.cxc-flash-glow{position: absolute;inset: 0;color: rgba(192, 132, 252, .92);filter: blur(5px);opacity: .6;white-space: nowrap;overflow: hidden;text-overflow: ellipsis;animation: cxc-flash-glow 1.55s ease-out both;}.cxc-scope[data-cxc-dark=\"true\"] .cxc-flash-glow{color: rgba(216, 180, 254, .95);}@keyframes cxc-flash-sweep{0%{background-position: 110% 0;opacity: 0;transform: translateX(12px) scale(.96);}18%{opacity: 1;}56%{background-position: 48% 0;opacity: 1;transform: translateX(0) scale(1.03);}100%{background-position: 0% 0;opacity: 0;transform: translateY(-2px) scale(1);}}@keyframes cxc-flash-glow{0%{opacity: 0;transform: translateX(12px) scale(.96);}24%{opacity: .72;}70%{opacity: .42;}100%{opacity: 0;}}@media (prefers-reduced-motion: reduce){.cxc-scope *, .cxc-scope *::before, .cxc-scope *::after{animation-duration: .01ms !important;animation-iteration-count: 1 !important;transition-duration: .01ms !important;}.cxc-rail.dragging .cxc-knob{transform: scale(1.06);}.cxc-rail.dragging.resisting .cxc-knob{transform: scale(1.06);}.cxc-flash-text{animation: none !important;opacity: 1 !important;transform: none !important;background-position: 50% 0 !important;}.cxc-flash-glow{display: none !important;}}";
    const SELECT_DARK = snapshot => snapshot?.active?.colorScheme === 'dark';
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
    const zh = {
      effort: '推理强度', reset: '恢复默认', retry: '重试', providerDefault: '提供方默认',
      failed: '调整失败', unavailable: '此会话不能调整强度'
    };
    const en = {
      effort: 'Reasoning effort', reset: 'Reset', retry: 'Retry', providerDefault: 'Provider default',
      failed: 'Could not change effort', unavailable: 'Effort is unavailable for this session'
    };

    /**
 * Pure palette, selection, decoration and official-row bridge helpers.
 * Inlined at __CXC_CORE_JS__ in src/client.js by scripts/build.mjs.
 */
    /* ---------- palette and continuous spectral interpolation ---------- */
    const FILL_LIGHT = { off: '#8a8a8f', minimal: '#4a8ef8', low: '#3a83f7', medium: '#4a72f2', high: '#5f5ce8', xhigh: '#7b48e8', max: '#914ef6' };
    const INK_LIGHT = { off: '#707073', minimal: '#2b62bd', low: '#2f6fd0', medium: '#3a55b8', high: '#4a3fc0', xhigh: '#6a35c8', max: '#8b46ee' };
    const FILL_DARK = { off: '#737378', minimal: '#3684ff', low: '#448dff', medium: '#6e90ff', high: '#928fff', xhigh: '#b18dff', max: '#bd91ff' };
    const INK_DARK = { off: '#a9a9ae', minimal: '#73a9ff', low: '#76aafe', medium: '#8ba7ff', high: '#a4a2ff', xhigh: '#bc9cff', max: '#c39bff' };
    const STOPS_LIGHT = ['#4a8ef8', '#4a72f2', '#5f5ce8', '#7b48e8', '#914ef6'];
    const STOPS_DARK = ['#3684ff', '#6e90ff', '#928fff', '#b18dff', '#bd91ff'];
    const INKS_LIGHT = ['#2b62bd', '#3a55b8', '#4a3fc0', '#6a35c8', '#8b46ee'];
    const INKS_DARK = ['#73a9ff', '#8ba7ff', '#a4a2ff', '#bc9cff', '#c39bff'];
    const ALIASES = { none: 'off', mid: 'medium', 'extra-high': 'xhigh', ultra: 'max' };
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const canonical = id => {
      const value = String(id ?? '').toLowerCase().trim();
      return ALIASES[value] || value;
    };
    const isPeakId = id => id === ULTRA_STOP_ID || canonical(id) === 'max';
    function mixHex(a, b, t) {
      const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
      const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
      return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
    }
    function makeTone(fill, ink, dark) {
      return {
        fill, ink, track: mixHex(dark ? '#232324' : '#e8e7e8', fill, 0.22),
        mote: dark ? mixHex(fill, '#ffffff', 0.3) : mixHex(fill, '#3b147d', 0.32)
      };
    }
    function toneFor(id, index, count, dark) {
      if (id === null || id === undefined) return makeTone(dark ? '#72809b' : '#7f8ca4', dark ? '#b8c1d4' : '#566986', dark);
      const key = id === ULTRA_STOP_ID ? 'max' : canonical(id);
      const fills = dark ? FILL_DARK : FILL_LIGHT;
      const inks = dark ? INK_DARK : INK_LIGHT;
      if (fills[key]) return makeTone(fills[key], inks[key], dark);
      const fillStops = dark ? STOPS_DARK : STOPS_LIGHT;
      const inkStops = dark ? INKS_DARK : INKS_LIGHT;
      const i = count > 1 ? Math.round(clamp(index / (count - 1), 0, 1) * (fillStops.length - 1)) : 2;
      return makeTone(fillStops[i], inkStops[i], dark);
    }
    function tonesForStops(stops, effortCount, dark) {
      const autoOffset = stops[0]?.auto ? 1 : 0;
      return stops.map((stop, i) => toneFor(stop.auto ? null : stop.id, i - autoOffset, effortCount, dark));
    }
    /** Continuous colour: the same fraction the pointer is dragging through. */
    function toneAtFraction(tones, fraction, dark) {
      if (!tones.length) return toneFor(null, 0, 1, dark);
      const p = clamp(fraction, 0, 1) * (tones.length - 1);
      const i = Math.floor(p), j = Math.min(tones.length - 1, i + 1), t = p - i;
      if (i === j || t === 0) return tones[i];
      return makeTone(mixHex(tones[i].fill, tones[j].fill, t), mixHex(tones[i].ink, tones[j].ink, t), dark);
    }
    function labelGradient(tone, dark) {
      const end = mixHex(tone.ink, tone.fill, dark ? 0.42 : 0.34);
      return `linear-gradient(102deg, ${tone.ink} 0%, ${mixHex(tone.ink, tone.fill, dark ? 0.2 : 0.14)} 42%, ${end} 100%)`;
    }

    /* ---------- selection rules (same official semantics as v0.1) ---------- */
    function stopsFor(reasoning, providerDefaultLabel) {
      const efforts = Array.isArray(reasoning?.efforts) ? reasoning.efforts : [];
      const stops = efforts.map(effort => ({ ...effort, auto: false }));
      if (reasoning && reasoning.defaultEffort === undefined) stops.unshift({ id: null, name: providerDefaultLabel, auto: true });
      const ultraBase = ultraBaseFor(reasoning);
      if (ultraBase) stops.push({ id: ULTRA_STOP_ID, name: ULTRA_NAME, auto: false, ultra: true, baseId: ultraBase });
      return stops;
    }
    function selectionForStop(base, stop) {
      const out = { provider: base.provider, model: base.model };
      if (stop && !stop.auto) out.reasoningEffort = stop.ultra ? stop.baseId : stop.id;
      return out;
    }
    const indexForFraction = (fraction, count) => count > 0 ? clamp(Math.round(fraction * (count - 1)), 0, count - 1) : -1;
    const fractionForIndex = (index, count) => count > 1 && index >= 0 ? index / (count - 1) : 0;

    /* ---------- deterministic decorative particles ---------- */
    const PHI = 0.6180339887498949;
    const hash01 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    function buildSparkles(count) {
      return Array.from({ length: count }, (_, i) => ({
        key: i, top: (8 + 84 * hash01(i * 13 + 5)).toFixed(1) + '%',
        b: (0.5 + 0.5 * hash01(i * 7 + 3)).toFixed(2),
        dur: (1.6 + 2.4 * hash01(i * 3 + 11)).toFixed(2) + 's',
        delay: (-(i * PHI % 1) * 4).toFixed(2) + 's'
      }));
    }
    function buildUltraSparkles(count) {
      return Array.from({ length: count }, (_, i) => ({
        key: i, top: (7 + 86 * hash01(i * 29 + 71)).toFixed(1) + '%',
        b: (0.72 + 0.28 * hash01(i * 17 + 7)).toFixed(2),
        dur: (0.9 + 1.5 * hash01(i * 23 + 3)).toFixed(2) + 's',
        delay: (-(i * PHI % 1) * 2.4).toFixed(2) + 's'
      }));
    }
    function buildBloom(count) {
      return Array.from({ length: count }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1;
        const tt = hash01(i * 5 + 2);
        const deg = side > 0 ? 108 + 56 * tt : 252 - 56 * tt;
        const angle = deg * Math.PI / 180;
        const near = 9 + 5 * hash01(i * 11 + 7);
        const far = 0.72 + 0.55 * hash01(i * 17 + 3);
        const rx = 34 + 12 * hash01(i * 23 + 13);
        const ry = 20 + 9 * hash01(i * 29 + 19);
        return {
          key: i, x0: (Math.cos(angle) * near).toFixed(1) + 'px', y0: (Math.sin(angle) * near).toFixed(1) + 'px',
          x1: (Math.cos(angle) * rx * far).toFixed(1) + 'px', y1: (Math.sin(angle) * ry * far).toFixed(1) + 'px',
          sz: (3.4 + 2.6 * hash01(i * 31 + 5)).toFixed(1) + 'px',
          bmax: (0.70 + 0.30 * hash01(i * 37 + 23)).toFixed(2),
          bd: (0.6 + 0.3 * hash01(i * 41 + 11)).toFixed(2) + 's',
          bdel: (0.05 * hash01(i * 43 + 17)).toFixed(3) + 's'
        };
      });
    }

    const ICON = {
      reset: 'M3 11a9 9 0 1 1 2.6 7M3 4v7h7',
      spark: 'M12 2.8 14.3 9.7 21.2 12 14.3 14.3 12 21.2 9.7 14.3 2.8 12 9.7 9.7Z'
    };
    function icon(name, cls) {
      const filled = name === 'spark';
      return h('svg', {
        className: cls || undefined, viewBox: '0 0 24 24', 'aria-hidden': true,
        fill: filled ? 'currentColor' : 'none', stroke: filled ? 'none' : 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round'
      }, h('path', { d: ICON[name] || ICON.spark }));
    }

    /* ---------- placement of the floating window ---------- */
    function placePopup(rect, height, viewportWidth, viewportHeight, preferredWidth = 272, gap = 10) {
      const width = Math.min(preferredWidth, Math.max(220, viewportWidth - 24));
      const rectWidth = rect.width ?? (rect.right - rect.left);
      const left = clamp(rect.left + rectWidth / 2 - width / 2, 12, Math.max(12, viewportWidth - width - 12));
      const top = clamp(rect.top - gap - height, 12, Math.max(12, viewportHeight - height - 12));
      return { side: 'top', left, top, width };
    }

    /* ---------- official-row DOM bridge (scoped, reversible, fail-closed) ---------- */
    /** The composer card is the DOM ownership boundary for one Conversation. */
    function composerSessionOf(node) {
      const composer = node && typeof node.closest === 'function' ? node.closest('[data-composer-session]') : null;
      return composer ? composer.getAttribute('data-composer-session') || null : null;
    }

    /** ModelSelect keeps its menu id on the trigger and mirrors it in aria-controls. */
    function menuTrigger(menu) {
      if (!menu || !menu.id || typeof document === 'undefined') return null;
      for (const trigger of document.querySelectorAll('button[aria-haspopup="menu"][aria-controls]')) {
        if (trigger.getAttribute('aria-controls') === menu.id) return trigger;
      }
      return null;
    }

    // Resolution is needed on every paint (including every drag frame), so keep
    // the menu → trigger → composer owner cached per menu. A trigger's
    // aria-controls / composer session is revalidated so a closing or remounted
    // menu cannot keep stale ownership.
    const MENU_OWNER_CACHE = new WeakMap();
    function menuOwner(menu) {
      if (!menu || menu.getAttribute('role') !== 'menu') return null;
      const id = menu.id || '';
      const cached = MENU_OWNER_CACHE.get(menu);
      if (cached && cached.id === id && cached.trigger.isConnected
        && cached.trigger.getAttribute('aria-controls') === id) {
        const owner = composerSessionOf(cached.trigger);
        if (owner === cached.session) return cached.session;
      }
      const trigger = menuTrigger(menu);
      const owner = composerSessionOf(trigger);
      if (!trigger || owner === null) {
        MENU_OWNER_CACHE.delete(menu);
        return null;
      }
      MENU_OWNER_CACHE.set(menu, { id, trigger, session: owner });
      return owner;
    }

    function ownsMenu(menu, sessionId) {
      return sessionId !== undefined && sessionId !== null && menuOwner(menu) === String(sessionId);
    }

    function ownsComposer(node, sessionId) {
      return sessionId !== undefined && sessionId !== null && composerSessionOf(node) === String(sessionId);
    }

    /** Resolve only this Studio's open menu; never fall back to another Conversation. */
    function findOwnedMenu(sessionId, target) {
      if (sessionId === undefined || sessionId === null || !sessionId) return null;
      let menu = null;
      if (target && typeof target.closest === 'function') {
        menu = target.closest('[data-model-menu]');
        if (menu && menu.getAttribute('role') !== 'menu') return null;
      }
      if (!menu) {
        if (typeof document === 'undefined') return null;
        for (const candidate of document.querySelectorAll('[data-model-menu][role="menu"]')) {
          if (ownsMenu(candidate, sessionId)) return candidate;
        }
        return null;
      }
      return menu && ownsMenu(menu, sessionId) ? menu : null;
    }

    function findEffortButton(officialT, target, sessionId) {
      const menu = findOwnedMenu(sessionId, target);
      if (!menu) return null;
      const buttons = [...menu.children].filter(el => el.tagName === 'BUTTON' && el.getAttribute('role') === 'menuitem');
      if (buttons.length < 2) return null;
      const candidates = buttons.slice(1).filter(button => !button.hasAttribute('data-model-menu-pane'));
      let expected = '';
      try { expected = typeof officialT === 'function' ? String(officialT('menu.effort')) : ''; } catch { /* key unavailable */ }
      const byLabel = expected && !expected.startsWith('menu.') ? candidates.find(button => (button.textContent || '').includes(expected)) : undefined;
      const button = byLabel || candidates[0];
      if (!button) return null;
      return target && target.closest ? (button.contains(target) ? button : null) : button;
    }

    function officialValueSpan(button) {
      if (!button) return null;
      const spans = [...button.children].filter(el => el.tagName === 'SPAN');
      return spans.length >= 2 ? spans[1] : null;
    }

    function setSpanLabel(value, label) {
      const first = value.firstChild;
      if (first && first.nodeType === 3) {
        if (first.nodeValue !== label) first.nodeValue = label;
      } else if (first) {
        value.textContent = label;
      } else {
        value.appendChild(document.createTextNode(label));
      }
    }

    const PAINT_CACHE = new WeakMap();
    function paintOfficial(officialT, { tone, dark, open, dialogId, eligible, labelOverride, officialLabel }, sessionId) {
      if (!eligible) return;
      const button = findEffortButton(officialT, undefined, sessionId);
      const value = officialValueSpan(button);
      if (!button || !value) return;
      let cache = PAINT_CACHE.get(button);
      if (!cache) { cache = { controls: null, gradient: null }; PAINT_CACHE.set(button, cache); }
      if (!cache.row) { button.setAttribute('data-cxc-effort-row', ''); cache.row = true; }
      if (!cache.haspopup) { button.setAttribute('aria-haspopup', 'dialog'); cache.haspopup = true; }
      const expanded = open ? 'true' : 'false';
      if (cache.expanded !== expanded) { button.setAttribute('aria-expanded', expanded); cache.expanded = expanded; }
      if (open) {
        if (cache.controls !== dialogId) { button.setAttribute('aria-controls', dialogId); cache.controls = dialogId; }
      } else if (cache.controls !== null) { button.removeAttribute('aria-controls'); cache.controls = null; }
      // During a drag only the gradient changes. The other declarations are
      // written once per official-row node instead of on every pointer frame.
      const gradient = labelGradient(tone, dark);
      const styleMissing = !cache.styled || value.style.backgroundClip !== 'text' || value.style.color !== 'transparent';
      if (cache.gradient !== gradient || styleMissing) {
        value.style.backgroundImage = gradient;
        cache.gradient = gradient;
      }
      if (styleMissing) {
        value.style.backgroundClip = 'text';
        value.style.webkitBackgroundClip = 'text';
        value.style.color = 'transparent';
        value.style.webkitTextFillColor = 'transparent';
        value.style.fontWeight = '620';
        value.style.letterSpacing = '.015em';
        value.style.transition = 'filter .2s ease';
        cache.styled = true;
      }
      if (labelOverride) {
        if (!value.hasAttribute('data-cxc-label-before-ultra')) value.setAttribute('data-cxc-label-before-ultra', officialLabel || 'Max');
        if (value.textContent !== labelOverride) setSpanLabel(value, labelOverride);
      } else if (value.hasAttribute('data-cxc-label-before-ultra')) {
        setSpanLabel(value, officialLabel || value.getAttribute('data-cxc-label-before-ultra') || 'Max');
        value.removeAttribute('data-cxc-label-before-ultra');
      }
    }

    function eraseOfficial(officialT, sessionId) {
      const button = findEffortButton(officialT, undefined, sessionId);
      if (!button) return;
      PAINT_CACHE.delete(button);
      button.removeAttribute('data-cxc-effort-row');
      button.removeAttribute('aria-haspopup');
      button.removeAttribute('aria-expanded');
      button.removeAttribute('aria-controls');
      const value = officialValueSpan(button);
      if (!value) return;
      if (value.hasAttribute('data-cxc-label-before-ultra')) {
        setSpanLabel(value, value.getAttribute('data-cxc-label-before-ultra') || 'Max');
        value.removeAttribute('data-cxc-label-before-ultra');
      }
      for (const key of ['backgroundImage', 'backgroundClip', 'webkitBackgroundClip', 'webkitTextFillColor', 'color', 'fontWeight', 'letterSpacing', 'transition']) value.style[key] = '';
    }

    /** Find the shipped bottom model trigger (never rows inside the model menu). */
    function findModelTrigger(model, sessionId) {
      if (!model || typeof document === 'undefined') return null;
      const names = [model.name, model.id].filter(Boolean).map(String);
      if (!names.length) return null;
      for (const button of document.querySelectorAll('button[type="button"][aria-haspopup="menu"]')) {
        if (button.closest('[data-model-menu]') || button.getAttribute('role') === 'menuitem') continue;
        if (sessionId !== undefined && !ownsComposer(button, sessionId)) continue;
        const text = button.textContent || '';
        if (names.some(name => text.includes(name))) return button;
      }
      return null;
    }

    /** The bundle is an enhancement; a rendering error must never take down the official menu. */
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { failed: false }; }
      static getDerivedStateFromError() { return { failed: true }; }
      componentDidCatch(error) { if (typeof console !== 'undefined') console.error('[dsh-codex-effort-companion] hidden after render error', error); }
      render() { return this.state.failed ? null : this.props.children; }
    }

    /* ---------- session bridge ---------- */
    function makeCompanion(ctx, officialT) {
      return function Companion(props) {
        const { sessionId } = props;
        if (!sessionId) return null;
        let directory;
        try {
          const address = ctx.sessions.subagentAddress(sessionId);
          const available = address === undefined || address.mode === 'continuable';
          if (!available) return null;
          directory = ctx.modelDirectories.directoryFor(sessionId);
        } catch { return null; }
        if (!directory) return null;
        return h(ErrorBoundary, null, h(Studio, { ...props, controller: directory, officialT }));
      };
    }
    function Studio(props) {
      const { controller, t, useTheme, useDocumentPortal, officialT, sessionId } = props;
      const text = typeof t === 'function' ? t : key => en[key] || key;
      const themeReader = typeof useTheme === 'function' ? useTheme : () => false;
      const dark = themeReader(SELECT_DARK) === true;
      const Portal = typeof useDocumentPortal === 'function' ? useDocumentPortal() : null;
      const dialogId = useId();

      const subscribe = useMemo(() => notify => controller.store.subscribe(notify), [controller]);
      // Coalesce the official store's transient selecting/loading updates. Only a
      // settled selection or catalog change should repaint this window; otherwise
      // every commit would toggle our aria/sr chrome and restart its animation.
      const read = useMemo(() => {
        let lastRaw = null, lastValue = null;
        return () => {
          const raw = controller.store.getSnapshot();
          if (raw === lastRaw) return lastValue;
          lastRaw = raw;
          const groups = raw.groups || [];
          const current = raw.current || null;
          const report = raw.status === 'error' ? raw.error || '' : '';
          if (lastValue && lastValue.groups === groups && lastValue.current === current && lastValue.report === report) return lastValue;
          lastValue = { groups, current, report };
          return lastValue;
        };
      }, [controller]);
      const state = useSyncExternalStore(subscribe, read);
      const groups = state.groups || [];
      const selection = state.current;
      const group = selection ? groups.find(g => g.id === selection.provider) : undefined;
      const model = group ? group.models.find(m => m.id === selection.model) : undefined;
      const reasoning = model?.reasoning;
      const efforts = reasoning && Array.isArray(reasoning.efforts) ? reasoning.efforts : [];
      const stops = useMemo(() => stopsFor(reasoning, text('providerDefault')), [reasoning, text]);
      const selectionKey = selection ? `${selection.provider}\0${selection.model}` : '';
      const savedEffort = selection ? selection.reasoningEffort ?? reasoning?.defaultEffort : undefined;
      const officialLabel = stops.find(stop => !stop.auto && stop.id === savedEffort)?.name || (savedEffort === undefined ? text('effort') : String(savedEffort));
      const ultraStopIndex = stops.findIndex(stop => stop.ultra === true);
      const defaultIndex = reasoning?.defaultEffort === undefined ? (stops[0]?.auto ? 0 : -1) : stops.findIndex(stop => stop.id === reasoning.defaultEffort);
      const eligible = Boolean(model && efforts.length > 0);
      const tones = useMemo(() => tonesForStops(stops, efforts.length, dark), [stops, efforts.length, dark]);
      const ultraKey = ultraModeKey(sessionId, selection);

      const [open, setOpen] = useState(false);
      const [position, setPosition] = useState(null);
      const [dragFraction, setDragFraction] = useState(null);
      const [dragging, setDragging] = useState(false);
      const [settleIndex, setSettleIndex] = useState(null);
      const [error, setError] = useState('');
      const [bloom, setBloom] = useState(0);
      const [ultraMode, setUltraMode] = useState(() => ({ key: ultraKey, on: ultraKey ? readUltraFlag(ultraKey) : false }));
      const [flash, setFlash] = useState(0);
      const [ultraLook, setUltraLook] = useState({ enabled: true, text: DEFAULT_ULTRA_FLASH_TEXT });
      const ultraActive = Boolean(ultraMode.on && ultraMode.key === ultraKey && ultraStopIndex >= 0 && canonical(savedEffort) === 'max');
      const committedIndex = ultraActive ? ultraStopIndex : stops.findIndex(stop => stop.auto ? savedEffort === undefined : stop.id === savedEffort);

      const cardRef = useRef(null);
      const railRef = useRef(null);
      const dragPointerRef = useRef(null);
      const dragFrameRef = useRef(null);
      const dragXRef = useRef(0);
      const dragRectRef = useRef(null);
      const timerRef = useRef(null);
      const seqRef = useRef(0);
      const mountedRef = useRef(true);
      const seenRef = useRef(null);
      const ultraSeenRef = useRef(null);
      const lastFailedRef = useRef(null);
      const latest = useRef({});
      const paintFrameRef = useRef(null);
      const ultraQueueRef = useRef(Promise.resolve());
      const sparkNodes = useMemo(() => buildSparkles(22).map(spark => h('i', {
        key: spark.key, className: `${P}-spark`, 'aria-hidden': true,
        style: { top: spark.top, '--b': spark.b, '--dur': spark.dur, '--delay': spark.delay }
      })), []);
      const ultraSparkNodes = useMemo(() => buildUltraSparkles(18).map(spark => h('i', {
        key: spark.key, className: `${P}-ultra-spark`, 'aria-hidden': true,
        style: { top: spark.top, '--b': spark.b, '--dur': spark.dur, '--delay': spark.delay }
      })), []);
      const bloomMotes = useMemo(() => buildBloom(18).map(mote => h('i', {
        key: mote.key, className: `${P}-mote`,
        style: { '--x0': mote.x0, '--y0': mote.y0, '--x1': mote.x1, '--y1': mote.y1, '--sz': mote.sz, '--bmax': mote.bmax, '--bd': mote.bd, '--bdel': mote.bdel }
      })), []);
      const styleNode = useMemo(() => h('style', null, CSS), []);
      const markIcon = useMemo(() => icon('spark'), []);
      const resetIcon = useMemo(() => icon('reset'), []);

      const safeCommitted = committedIndex >= 0 ? committedIndex : 0;
      const shownIndex = dragFraction !== null
        ? indexForFraction(dragFraction, stops.length)
        : settleIndex !== null ? clamp(settleIndex, 0, Math.max(0, stops.length - 1)) : safeCommitted;
      const visualPos = dragFraction !== null ? dragFraction : fractionForIndex(shownIndex, stops.length);
      const visualTone = dragFraction !== null ? toneAtFraction(tones, dragFraction, dark) : (tones[shownIndex] || toneFor(null, 0, 1, dark));
      const shownLabel = stops[shownIndex]?.name || (savedEffort !== undefined ? String(savedEffort) : text('effort'));
      const peak = isPeakId(stops[shownIndex]?.id);
      const ultraVisual = stops[shownIndex]?.ultra === true;
      const ultraHinge = ultraStopIndex > 0 ? fractionForIndex(ultraStopIndex - 1, stops.length) : 1;
      const pushingUltra = dragging && ultraStopIndex > 0 && visualPos > ultraHinge;
      const resistingUltra = pushingUltra && visualPos < 1;
      const ultraSkin = ultraVisual || pushingUltra;
      const flashActive = flash > 0 && ultraLook.enabled && ultraVisual;
      const displayError = error || state.report || '';
      const toneStyle = {
        '--cxc-fill': visualTone.fill, '--cxc-ink': visualTone.ink, '--cxc-track': visualTone.track,
        '--cxc-mote': visualTone.mote
      };

      const clearTimer = () => { if (timerRef.current) clearTimeout(timerRef.current); timerRef.current = null; };
      const cancelDragFrame = () => {
        if (dragFrameRef.current !== null) { cancelAnimationFrame(dragFrameRef.current); dragFrameRef.current = null; }
      };
      const syncUltraHost = on => {
        if (!sessionId) return;
        ultraQueueRef.current = ultraQueueRef.current.catch(() => {}).then(() => postUltraMode(sessionId, on));
      };

      async function commit(next, target) {
        if (!next) return false;
        const seq = ++seqRef.current;
        setError('');
        try {
          const result = await controller.select(next);
          if (seq !== seqRef.current) return false;
          if (result === undefined) throw new Error(text('unavailable'));
          if (!result.ok) throw new Error(result.error?.message || text('failed'));
          lastFailedRef.current = null;
          if (ultraKey) {
            const wantUltra = target?.ultra === true;
            writeUltraFlag(ultraKey, wantUltra);
            setUltraMode(previous => previous.key === ultraKey && previous.on === wantUltra ? previous : { key: ultraKey, on: wantUltra });
          }
          return true;
        } catch (cause) {
          if (seq === seqRef.current && mountedRef.current) {
            lastFailedRef.current = { selection: next, target };
            setError(cause instanceof Error ? cause.message : String(cause));
          }
          return false;
        } finally {
          if (seq === seqRef.current && mountedRef.current) setSettleIndex(null);
        }
      }

      function submitIndex(index, fromKeyboard) {
        if (!selection || index < 0 || index >= stops.length) return;
        if (fromKeyboard) { cancelDragFrame(); setDragFraction(null); setDragging(false); dragPointerRef.current = null; }
        if (index === committedIndex) { setSettleIndex(null); return; }
        setSettleIndex(index);
        void commit(selectionForStop(selection, stops[index]), stops[index]);
      }

      function finishDrag(fraction) {
        if (!selection || !stops.length) return;
        const index = indexForFraction(fraction, stops.length);
        cancelDragFrame(); setDragFraction(null); setDragging(false); dragPointerRef.current = null; dragRectRef.current = null;
        if (index === committedIndex) { setSettleIndex(null); return; }
        setSettleIndex(index);
        void commit(selectionForStop(selection, stops[index]), stops[index]);
      }

      function cancelDrag() {
        cancelDragFrame(); setDragFraction(null); setDragging(false); dragPointerRef.current = null; dragRectRef.current = null; setSettleIndex(null);
      }

      function resetEffort() {
        if (!selection || defaultIndex < 0) return;
        cancelDragFrame(); setDragFraction(null); setDragging(false); dragPointerRef.current = null; dragRectRef.current = null;
        if (defaultIndex === committedIndex) { setSettleIndex(null); return; }
        setSettleIndex(defaultIndex);
        void commit(selectionForStop(selection, stops[defaultIndex]), stops[defaultIndex]);
      }

      function retryFailed() {
        const failed = lastFailedRef.current;
        if (failed) void commit(failed.selection, failed.target);
      }
      function closePopup() { cancelDragFrame(); setDragFraction(null); setDragging(false); dragPointerRef.current = null; dragRectRef.current = null; setOpen(false); }

      // Native handlers on the portaled card read the latest render through this ref.
      latest.current = { open, eligible, stops, shownIndex, visualTone, dark, dialogId, officialLabel, finishDrag, cancelDrag, resetEffort, retryFailed, closePopup, submitIndex };

      const paintNow = () => {
        const current = latest.current;
        const shownStop = current.stops?.[current.shownIndex];
        paintOfficial(officialT, {
          tone: current.visualTone, dark: current.dark, open: current.open, dialogId: current.dialogId,
          eligible: current.eligible,
          labelOverride: shownStop?.ultra ? shownStop.name : null, officialLabel: current.officialLabel
        }, sessionId);
      };
      const schedulePaint = () => {
        if (paintFrameRef.current !== null) return;
        paintFrameRef.current = requestAnimationFrame(() => { paintFrameRef.current = null; paintNow(); });
      };

      function fractionAtX(clientX) {
        const rect = dragRectRef.current || railRef.current?.getBoundingClientRect();
        if (!rect || rect.width <= 30) return 0;
        const raw = clamp((clientX - rect.left - 15) / (rect.width - 30), 0, 1);
        return applyUltraResistance(raw, latest.current.stops || stops);
      }

      useEffect(() => {
        mountedRef.current = true;
        return () => {
          mountedRef.current = false;
          clearTimer();
          cancelDragFrame();
          if (paintFrameRef.current !== null) cancelAnimationFrame(paintFrameRef.current);
        };
      }, [controller]);

      useEffect(() => {
        clearTimer(); cancelDragFrame(); dragPointerRef.current = null; dragRectRef.current = null; setDragFraction(null); setDragging(false); setSettleIndex(null); setFlash(0);
        seqRef.current += 1;
        lastFailedRef.current = null;
        setError('');
      }, [selectionKey]);

      // Read the official plugin-page presentation settings (flash on/off + text).
      useEffect(() => {
        if (!open) return undefined;
        let alive = true;
        void fetchUltraSettings().then(next => {
          if (!alive || !next) return;
          setUltraLook(previous => previous.enabled === next.enabled && previous.text === next.text ? previous : next);
        });
        return () => { alive = false; };
      }, [open]);

      // Official trigger has title={triggerLabel}; that renders the OS-native
      // hover tooltip. The accessible name stays official, only the visual
      // title attribute is suppressed and restored when this session unmounts.
      useEffect(() => {
        const trigger = findModelTrigger(model, sessionId);
        if (!trigger) return undefined;
        let originalTitle = trigger.getAttribute('title');
        if (originalTitle !== null) trigger.removeAttribute('title');
        const observer = new MutationObserver(() => {
          const next = trigger.getAttribute('title');
          if (next === null) return;
          originalTitle = next;
          trigger.removeAttribute('title');
        });
        observer.observe(trigger, { attributes: true, attributeFilter: ['title'] });
        return () => {
          observer.disconnect();
          if (trigger.isConnected && originalTitle !== null) trigger.setAttribute('title', originalTitle);
        };
      }, [model?.name, model?.id, sessionId]);

      // Restore Ultra only for the exact session + provider + model where it was chosen.
      useEffect(() => {
        if (!ultraKey) return;
        setUltraMode(previous => {
          const stored = readUltraFlag(ultraKey);
          if (previous.key === ultraKey && previous.on === stored) return previous;
          return { key: ultraKey, on: stored };
        });
      }, [ultraKey]);

      // Leaving max or losing synthetic-Ultra eligibility switches the instruction off.
      useEffect(() => {
        if (!ultraMode.on || ultraMode.key !== ultraKey) return;
        if (ultraStopIndex >= 0 && canonical(savedEffort) === 'max') return;
        writeUltraFlag(ultraMode.key, false);
        setUltraMode(previous => previous.key === ultraMode.key ? { key: previous.key, on: false } : previous);
      }, [ultraMode.on, ultraMode.key, ultraKey, ultraStopIndex, savedEffort]);

      // Keep the host's per-session prompt flag in lockstep, and heal after a host reload.
      useEffect(() => {
        if (!sessionId || !ultraKey || ultraMode.key !== ultraKey) return;
        syncUltraHost(ultraActive);
      }, [ultraActive, sessionId, ultraMode.key, ultraKey]);
      useEffect(() => {
        if (!ultraActive || !sessionId) return;
        const timer = setInterval(() => syncUltraHost(true), ULTRA_HEARTBEAT_MS);
        return () => clearInterval(timer);
      }, [ultraActive, sessionId]);

      useEffect(() => { if (!eligible) { closePopup(); eraseOfficial(officialT, sessionId); } }, [eligible, officialT, sessionId]);

      // Click capture catches pointer and Enter/Space activation of the official
      // row before React's own detail-pane handler can run.
      useEffect(() => {
        const onClick = event => {
          const current = latest.current;
          if (!current.eligible) return;
          const target = event.target;
          const inMenu = target && typeof target.closest === 'function' && target.closest('[data-model-menu][role="menu"]');
          if (!inMenu) {
            // The official trigger opens the menu after this capture handler; one
            // deferred paint is enough. Ordinary page clicks do zero DOM queries.
            const trigger = target && typeof target.closest === 'function' ? target.closest('button[aria-haspopup="menu"]') : null;
            if (trigger && ownsComposer(trigger, sessionId)) schedulePaint();
            return;
          }
          const button = findEffortButton(officialT, target, sessionId);
          if (button) {
            event.preventDefault();
            event.stopPropagation();
            if (current.open) closePopup();
            else {
              const menu = button.closest('[data-model-menu]');
              setPosition(placePopup((menu || button).getBoundingClientRect(), 128, window.innerWidth, window.innerHeight));
              setError('');
              setOpen(true);
              paintNow();
            }
          }
        };
        document.addEventListener('click', onClick, true);
        return () => {
          document.removeEventListener('click', onClick, true);
          if (paintFrameRef.current !== null) { cancelAnimationFrame(paintFrameRef.current); paintFrameRef.current = null; }
          eraseOfficial(officialT, sessionId);
        };
      }, [officialT, sessionId]);

      // Paint on every render: drag frames, official label refreshes, theme
      // changes, menu reopen and initial HMR activation all pass through here.
      useLayoutEffect(() => { paintNow(); });

      // Follow the official row; if the official menu disappears, so does the popup.
      useLayoutEffect(() => {
        if (!open) return;
        let frame = null;
        const reposition = () => {
          const button = findEffortButton(officialT, undefined, sessionId);
          if (!button) { closePopup(); return; }
          const height = cardRef.current?.offsetHeight || 128;
          const menu = button.closest('[data-model-menu]');
          const next = placePopup((menu || button).getBoundingClientRect(), height, window.innerWidth, window.innerHeight);
          setPosition(previous => previous && previous.side === next.side && previous.left === next.left && previous.top === next.top && previous.width === next.width ? previous : next);
        };
        const scheduleReposition = () => {
          // Scroll or resize can move the rail under an active drag: drop cached
          // geometry and coalesce every trigger into one measurement frame.
          dragRectRef.current = null;
          if (frame !== null) return;
          frame = requestAnimationFrame(() => { frame = null; reposition(); });
        };
        reposition();
        window.addEventListener('resize', scheduleReposition);
        document.addEventListener('scroll', scheduleReposition, true);
        let observer = null;
        if (cardRef.current && typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(scheduleReposition);
          observer.observe(cardRef.current);
        }
        return () => {
          if (frame !== null) cancelAnimationFrame(frame);
          window.removeEventListener('resize', scheduleReposition);
          document.removeEventListener('scroll', scheduleReposition, true);
          observer?.disconnect();
        };
      }, [open, officialT, sessionId]);

      // The popup is anchored to the official menu's lifetime. If that menu is
      // closed from anywhere else, do not leave an orphaned floating window.
      useEffect(() => {
        if (!open) return;
        const guard = setInterval(() => { if (!findEffortButton(officialT, undefined, sessionId)) closePopup(); }, 120);
        return () => clearInterval(guard);
      }, [open, officialT, sessionId]);

      // Keep the official menu alive while interacting with the portal, without
      // moving keyboard focus out of the official menu's React subtree.
      useEffect(() => {
        if (!open || !Portal) return;
        const card = cardRef.current, rail = railRef.current;
        if (!card || !rail) return;
        const stopClose = event => {
          event.stopPropagation();
          // Clicking a non-focusable part of the portal would otherwise blur the
          // official row and close its menu (and this popup with it).
          event.preventDefault();
        };
        const onCardClick = event => {
          const action = event.target?.closest?.('[data-cxc-action]')?.getAttribute('data-cxc-action');
          if (!action) return;
          event.preventDefault(); event.stopPropagation();
          if (action === 'reset') latest.current.resetEffort();
          else if (action === 'retry') latest.current.retryFailed();
        };
        const onPointerDown = event => {
          if (event.button !== undefined && event.button !== 0) return;
          if (!latest.current.eligible) return;
          event.preventDefault(); event.stopPropagation();
          cancelDragFrame();
          dragPointerRef.current = event.pointerId;
          dragXRef.current = event.clientX;
          dragRectRef.current = railRef.current?.getBoundingClientRect() || null;
          setDragging(true);
          setDragFraction(fractionAtX(event.clientX));
        };
        const onPointerMove = event => {
          if (dragPointerRef.current !== event.pointerId) return;
          event.preventDefault();
          dragXRef.current = event.clientX;
          if (dragFrameRef.current !== null) return;
          dragFrameRef.current = requestAnimationFrame(() => {
            dragFrameRef.current = null;
            if (dragPointerRef.current === null) return;
            setDragFraction(fractionAtX(dragXRef.current));
          });
        };
        const onPointerUp = event => {
          if (dragPointerRef.current !== event.pointerId) return;
          event.preventDefault(); event.stopPropagation();
          cancelDragFrame();
          latest.current.finishDrag(fractionAtX(event.clientX));
        };
        const onPointerCancel = event => {
          if (dragPointerRef.current === event.pointerId) { cancelDragFrame(); latest.current.cancelDrag(); }
        };
        const onKeyDown = event => {
          const current = latest.current;
          if (!current.open) return;
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          const key = event.key;
          let action = 'move';
          let next = current.shownIndex;
          if (key === 'Escape') action = 'escape';
          else if (key === 'Tab') action = 'tab';
          else if (key === 'ArrowRight' || key === 'ArrowUp') next++;
          else if (key === 'ArrowLeft' || key === 'ArrowDown') next--;
          else if (key === 'Home') next = 0;
          else if (key === 'End') next = current.stops.length - 1;
          else if (key.toLowerCase() === 'r') action = 'reset';
          else if (key.toLowerCase() === 't') action = 'retry';
          else return;
          if (!findEffortButton(officialT, undefined, sessionId)) return;
          if (action === 'escape') { event.preventDefault(); event.stopPropagation(); latest.current.closePopup(); return; }
          if (action === 'tab') { latest.current.closePopup(); return; }
          if (action === 'reset') { event.preventDefault(); event.stopPropagation(); latest.current.resetEffort(); return; }
          if (action === 'retry') { event.preventDefault(); event.stopPropagation(); latest.current.retryFailed(); return; }
          if (!current.eligible || !current.stops.length) return;
          event.preventDefault(); event.stopPropagation();
          latest.current.submitIndex(clamp(next, 0, current.stops.length - 1), true);
        };
        const onOutsideDown = event => {
          if (cardRef.current?.contains(event.target)) return;
          if (event.target?.closest?.('[data-model-menu][role="menu"]') && findEffortButton(officialT, event.target, sessionId)) return;
          closePopup();
        };
        const onWindowBlur = () => {
          if (dragPointerRef.current === null) return;
          cancelDragFrame();
          latest.current.cancelDrag();
        };
        card.addEventListener('pointerdown', stopClose);
        card.addEventListener('mousedown', stopClose);
        card.addEventListener('click', onCardClick);
        rail.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove, true);
        window.addEventListener('pointerup', onPointerUp, true);
        window.addEventListener('pointercancel', onPointerCancel, true);
        window.addEventListener('blur', onWindowBlur);
        document.addEventListener('keydown', onKeyDown, true);
        document.addEventListener('pointerdown', onOutsideDown, true);
        return () => {
          cancelDragFrame();
          card.removeEventListener('pointerdown', stopClose);
          card.removeEventListener('mousedown', stopClose);
          card.removeEventListener('click', onCardClick);
          rail.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointermove', onPointerMove, true);
          window.removeEventListener('pointerup', onPointerUp, true);
          window.removeEventListener('pointercancel', onPointerCancel, true);
          window.removeEventListener('blur', onWindowBlur);
          document.removeEventListener('keydown', onKeyDown, true);
          document.removeEventListener('pointerdown', onOutsideDown, true);
        };
      }, [open, Portal, officialT, sessionId]);

      // Only a completed landing on the far-right stop celebrates. Opening while
      // already parked there is not an arrival.
      const celebrateIndex = dragFraction === null ? (settleIndex !== null ? settleIndex : safeCommitted) : null;
      useLayoutEffect(() => {
        if (!open) { seenRef.current = null; if (bloom !== 0) setBloom(0); return; }
        if (celebrateIndex === null) return;
        if (seenRef.current === null) { seenRef.current = celebrateIndex; return; }
        const arrived = stops.length > 1 && isPeakId(stops[celebrateIndex]?.id) && !isPeakId(stops[seenRef.current]?.id);
        seenRef.current = celebrateIndex;
        if (arrived) setBloom(n => n + 1);
      }, [open, celebrateIndex, stops.length]);

      // Ultra-only entrance: once the settled value becomes Ultra, play the
      // sweeping flash. Opening while already Ultra does not replay it.
      useLayoutEffect(() => {
        if (!open) {
          ultraSeenRef.current = null;
          clearTimer();
          if (flash !== 0) setFlash(0);
          return;
        }
        const landed = ultraActive && stops[committedIndex]?.ultra === true;
        if (ultraSeenRef.current === null) { ultraSeenRef.current = landed; return; }
        if (landed && !ultraSeenRef.current && ultraLook.enabled && !prefersReducedMotion()) {
          setFlash(n => n + 1);
          clearTimer();
          timerRef.current = setTimeout(() => { timerRef.current = null; if (mountedRef.current) setFlash(0); }, 1800);
        }
        ultraSeenRef.current = landed;
      }, [open, ultraActive, committedIndex, stops, ultraLook.enabled]);

      if (!eligible && !open) return h(React.Fragment, null);

      const dots = stops.map((stop, i) => h('i', {
        key: stop.auto ? '__auto' : stop.id, className: `${P}-dot${i <= shownIndex ? ' passed' : ''}`, 'aria-hidden': true,
        style: { '--tick': stops.length > 1 ? i / (stops.length - 1) : 0 }
      }));
      const header = h('div', { className: `${P}-head` },
        h('span', { className: `${P}-mark`, 'aria-hidden': true }, markIcon),
        h('div', { className: `${P}-head-copy`, title: model?.name || model?.id || '' },
          h('span', { className: `${P}-heading`, 'aria-live': 'polite', 'aria-label': shownLabel }, flashActive
            ? h('span', { key: `flash-${flash}`, className: `${P}-flash`, 'aria-hidden': true },
                h('span', { className: `${P}-flash-glow`, 'aria-hidden': true }, ultraLook.text),
                h('span', { className: `${P}-flash-text` }, ultraLook.text))
            : shownLabel),
          h('span', { className: `${P}-model-name` }, model?.name || model?.id || '')),
        h('span', {
          className: `${P}-tool`, role: 'button', 'data-cxc-action': 'reset', title: text('reset'), 'aria-label': text('reset'), 'aria-keyshortcuts': 'R',
          'aria-disabled': defaultIndex < 0 || (committedIndex === defaultIndex && dragFraction === null && settleIndex === null)
        }, resetIcon));
      const bloomNode = bloom > 0 && seenRef.current !== null
        ? h('div', { key: `bloom-${bloom}`, className: `${P}-bloom`, 'aria-hidden': true }, h('i', { className: `${P}-halo` }), bloomMotes)
        : null;
      const status = displayError ? h('div', { className: `${P}-status`, role: 'alert' },
        h('span', { className: `${P}-status-text` }, displayError),
        lastFailedRef.current ? h('span', { className: `${P}-retry`, role: 'button', 'data-cxc-action': 'retry', 'aria-keyshortcuts': 'T' }, text('retry')) : null) : null;
      const body = h('div', { className: `${P}-body` },
        h('div', {
          ref: railRef, className: `${P}-rail${dragging ? ' dragging' : ''}${peak ? ' peak' : ''}${ultraSkin ? ' ultra' : ''}${resistingUltra ? ' resisting' : ''}`,
          role: 'slider', tabIndex: -1, 'aria-label': text('effort'), 'aria-valuemin': 0, 'aria-valuemax': Math.max(0, stops.length - 1),
          'aria-valuenow': shownIndex, 'aria-valuetext': shownLabel,
          style: { '--cxc-pos': visualPos }
        },
          h('div', { className: `${P}-track`, 'aria-hidden': true }),
          h('div', { className: `${P}-fill`, 'aria-hidden': true }, peak ? sparkNodes : null, ultraSkin ? ultraSparkNodes : null),
          dots, bloomNode,
          h('div', { className: `${P}-knob`, 'aria-hidden': true })),
        status);
      const popup = open && position && Portal
        ? h(Portal, null, h('div', { className: `${P}-scope`, 'data-cxc-dark': dark ? 'true' : undefined, style: toneStyle },
          h('section', {
            ref: cardRef, id: dialogId, role: 'dialog', 'aria-modal': 'false', 'aria-label': text('effort'),
            'data-cxc-session': sessionId,
            className: `${P}-card${peak ? ' cxc-peak' : ''}${ultraVisual ? ' cxc-ultra' : ''}`,
            style: { left: position.left, top: position.top, width: position.width, ...toneStyle }
          }, header, body)))
        : null;
      return h(React.Fragment, null, styleNode, popup);
    }

    const plugin = {
      inject: ['slots', 'modelDirectories', 'sessions', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }));
        let officialT = null;
        try { officialT = ctx.locale.bind('model'); } catch { /* structural fallback remains */ }
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right', id: 'codex-effort-companion', order: 20, locale: NS
        }, makeCompanion(ctx, officialT)));
      }
    };
    Object.defineProperty(plugin, '__test', {
      value: { NS, P, zh, en, stopsFor, selectionForStop, indexForFraction, fractionForIndex, toneFor, tonesForStops, toneAtFraction, labelGradient, buildSparkles, buildUltraSparkles, buildBloom, placePopup, isPeakId, mixHex, ULTRA_STOP_ID, ultraBaseFor, ultraModeKey, readUltraFlag, writeUltraFlag, postUltraMode, fetchUltraSettings, applyUltraResistance, prefersReducedMotion, DEFAULT_ULTRA_FLASH_TEXT, composerSessionOf, menuTrigger, menuOwner, ownsMenu, ownsComposer, findOwnedMenu, findEffortButton, paintOfficial, eraseOfficial, findModelTrigger }
    });
    return plugin;
  }
});
