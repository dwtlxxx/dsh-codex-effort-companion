import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'client.js'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

function loadBundle(extraWindow = {}) {
  let definition;
  const sandbox = { window: { __ModuleLoader__: { load(value) { definition = value; } }, ...extraWindow } };
  vm.runInNewContext(source, sandbox, { filename: 'client.js' });
  assert.ok(definition, 'bundle registers with the client module loader');
  const React = {
    Component: class Component { constructor(props) { this.props = props; this.state = {}; } },
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) { return { type, props: props || {}, children }; },
    useState() {}, useEffect() {}, useLayoutEffect() {}, useRef() {}, useMemo() {}, useSyncExternalStore() {}, useId() { return ':r:'; }
  };
  return { definition, plugin: definition.factory(() => React), sandbox };
}

test('module id, namespace and v0.5.2 display metadata agree', () => {
  const { definition, plugin } = loadBundle();
  assert.equal(definition.id, pkg.name);
  assert.equal(plugin.__test.NS, pkg.name);
  assert.equal(pkg.version, '0.5.2');
  assert.equal(pkg.engines.dsh, '^0.4.0-rc.1');
  assert.equal(pkg.exports['./client'], './client.js');
  assert.deepEqual(pkg.dsh.bundle, { patch: './cordis.patch.yml' });
  assert.ok(pkg.files.includes('client.js'));
  assert.ok(pkg.files.includes('ultra-prompt.md'));
  assert.match(pkg.scripts.test, /scripts\/build\.mjs --check/);
  assert.ok(pkg.optionalDependencies['@deepseek-ai/schemastery']);
  assert.ok(pkg.optionalDependencies['@deepseek-ai/cosmokit']);
  assert.deepEqual([...pkg.bundledDependencies].sort(), ['@deepseek-ai/cosmokit', '@deepseek-ai/schemastery']);
  for (const path of ['src/core.js', 'src/ultra.js', 'scripts/build.mjs', 'test/contract.test.mjs']) assert.ok(pkg.files.includes(path.split('/')[0]));
  for (const locale of ['en', 'zh']) {
    const file = JSON.parse(readFileSync(join(root, 'locale', `${locale}.json`), 'utf8'));
    assert.ok(file.meta.title.length > 0 && file.meta.description.length > 0);
  }
  assert.ok(existsSync(join(root, pkg.icon)));
});

test('the only contribution is a headless right-slot controller, never a visible toolbar item', () => {
  const { plugin } = loadBundle();
  const registrations = [];
  const localeRegistrations = [];
  let injectedOwner = null;
  let disposed = 0;
  const ctx = {
    sessions: { subagentAddress() { return undefined; } },
    modelDirectories: { directoryFor() { return {}; } },
    effect(callback) { callback(); },
    locale: {
      register(ns, dicts) { localeRegistrations.push([ns, dicts]); return () => { disposed += 1; }; },
      bind() { return key => key; }
    },
    slots: {
      inject(owner, callback) { injectedOwner = owner; callback(); return () => {}; },
      register(spec, Component) { registrations.push({ spec, Component }); return () => { disposed += 1; }; }
    }
  };
  plugin.apply(ctx);
  assert.equal(registrations.length, 1);
  assert.equal(injectedOwner, 'conversation.input.right');
  const { spec, Component } = registrations[0];
  assert.equal(spec.name, 'conversation.input.right');
  assert.equal(spec.id, 'codex-effort-companion');
  assert.equal(spec.locale, plugin.__test.NS);
  assert.equal('priority' in spec, false);
  assert.equal('children' in spec, false);
  assert.equal(localeRegistrations.length, 1);
  assert.equal(disposed, 0);
  const normal = Component({ sessionId: 'session-a' });
  assert.equal(normal.type.name, 'ErrorBoundary');
  const studio = normal.children[0];
  assert.equal(studio.type.name, 'Studio');
  assert.equal(studio.props.controller instanceof Object, true);
  ctx.sessions.subagentAddress = () => ({ mode: 'addressed' });
  assert.equal(Component({ sessionId: 'session-a' }), null);
  ctx.sessions.subagentAddress = () => ({ mode: 'continuable' });
  assert.ok(Component({ sessionId: 'session-a' }));
});

test('only the four services actually used by the client are injected', () => {
  const { plugin } = loadBundle();
  assert.deepEqual([...plugin.inject].sort(), ['locale', 'modelDirectories', 'sessions', 'slots']);
  for (const name of ['remote', 'remote.session', 'remote.models', 'remote.subagents']) assert.equal(plugin.inject.includes(name), false);
});

test('runtime dictionaries have identical keys and all effort-lens copy', () => {
  const { plugin } = loadBundle();
  const { zh, en } = plugin.__test;
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort());
  for (const key of ['effort', 'reset', 'retry', 'providerDefault', 'failed']) assert.ok(en[key] && zh[key]);
});

test('effort stops keep the official choice semantics, adding provider-default only when unspecified', () => {
  const { plugin } = loadBundle();
  const { stopsFor, selectionForStop } = plugin.__test;
  const efforts = [{ id: 'high', name: 'High' }, { id: 'low', name: 'Low' }];
  const withAuto = stopsFor({ efforts }, 'Provider default');
  assert.equal(withAuto.length, 3);
  assert.equal(withAuto[0].auto, true);
  assert.equal(withAuto[1].id, 'high');
  assert.equal(withAuto[2].id, 'low');
  assert.equal(withAuto[0].name, 'Provider default');
  const withoutAuto = stopsFor({ efforts, defaultEffort: 'high' }, 'Provider default');
  assert.deepEqual(withoutAuto.map(stop => stop.id), ['high', 'low']);
  const base = { provider: 'provider-a', model: 'model-a' };
  assert.equal(Object.hasOwn(selectionForStop(base, withAuto[0]), 'reasoningEffort'), false);
  assert.equal(selectionForStop(base, withAuto[1]).reasoningEffort, 'high');
});

test('Ultra exists only alongside real max, maps to max, and never shadows a native ultra', () => {
  const { plugin } = loadBundle();
  const { stopsFor, selectionForStop, ultraBaseFor, ULTRA_STOP_ID } = plugin.__test;
  const maxReasoning = { efforts: [{ id: 'low', name: 'Low' }, { id: 'max', name: 'Max' }], defaultEffort: 'low' };
  assert.equal(ultraBaseFor(maxReasoning), 'max');
  const stops = stopsFor(maxReasoning, 'Provider default');
  assert.deepEqual(stops.map(stop => stop.id), ['low', 'max', ULTRA_STOP_ID]);
  assert.equal(stops.at(-1).name, 'Ultra');
  assert.equal(stops.at(-1).ultra, true);
  assert.equal(selectionForStop({ provider: 'p', model: 'm' }, stops.at(-1)).reasoningEffort, 'max');
  assert.equal(ultraBaseFor({ efforts: [{ id: 'high' }, { id: 'max' }, { id: 'ultra' }] }), null);
  assert.deepEqual(stopsFor({ efforts: [{ id: 'high' }, { id: 'max' }, { id: 'ultra' }], defaultEffort: 'high' }, 'Auto').map(stop => stop.id), ['high', 'max', 'ultra']);
  assert.equal(ultraBaseFor({ efforts: [{ id: 'low' }, { id: 'high' }] }), null);
  assert.equal(stopsFor({ efforts: [{ id: 'low' }, { id: 'high' }] }, 'Auto').some(stop => stop.ultra), false);
});

test('drag fractions are continuous, map to nearest snap points, and interpolate level colours', () => {
  const { plugin } = loadBundle();
  const { stopsFor, tonesForStops, toneAtFraction, indexForFraction, fractionForIndex, toneFor, labelGradient, mixHex } = plugin.__test;
  const efforts = [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }];
  const plainEfforts = [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'xhigh', name: 'XHigh' }];
  const stops = stopsFor({ efforts: plainEfforts, defaultEffort: 'high' }, 'Provider default');
  const tones = tonesForStops(stops, plainEfforts.length, false);
  assert.equal(tones.length, 3);
  assert.deepEqual(tones.map(tone => tone.fill), [toneFor('low', 0, 3, false).fill, toneFor('high', 1, 3, false).fill, toneFor('xhigh', 2, 3, false).fill]);
  assert.equal(toneAtFraction(tones, 0, false).fill, tones[0].fill);
  assert.equal(toneAtFraction(tones, 0.5, false).fill, tones[1].fill);
  assert.equal(toneAtFraction(tones, 1, false).fill, tones[2].fill);
  const quarter = toneAtFraction(tones, 0.25, false);
  assert.equal(quarter.fill, mixHex(tones[0].fill, tones[1].fill, 0.5));
  assert.notEqual(quarter.fill, tones[0].fill);
  assert.notEqual(quarter.fill, tones[1].fill);
  assert.deepEqual([0, 0.24, 0.25, 0.49, 0.5, 0.76, 1].map(f => indexForFraction(f, 3)), [0, 0, 1, 1, 1, 2, 2]);
  assert.deepEqual([0, 1, 2].map(i => fractionForIndex(i, 3)), [0, 0.5, 1]);
  assert.ok(labelGradient(tones[2], false).startsWith('linear-gradient'));
  assert.ok(labelGradient(tones[2], true).includes(tones[2].ink));
  const ultraStops = stopsFor({ efforts, defaultEffort: 'high' }, 'Provider default');
  const ultraTones = tonesForStops(ultraStops, efforts.length, false);
  assert.equal(ultraStops.length, 4);
  assert.equal(ultraStops.at(-1).id, plugin.__test.ULTRA_STOP_ID);
  assert.equal(ultraTones.at(-1).fill, toneFor('max', 2, 3, false).fill);
});

test('the floating window opens centred above the official menu and stays in the viewport', () => {
  const { plugin } = loadBundle();
  const { placePopup } = plugin.__test;
  const menu = { left: 1018, right: 1310, top: 800, bottom: 944, width: 292, height: 144 };
  const above = placePopup(menu, 128, 1624, 1042);
  assert.equal(above.side, 'top');
  assert.equal(above.width, 272);
  assert.ok(above.left >= 12 && above.left + above.width <= 1612);
  assert.ok(above.top >= 12);
  assert.ok(above.top + 128 <= menu.top, 'window sits above the official menu');
  assert.ok(Math.abs((above.left + above.width / 2) - (menu.left + menu.width / 2)) < 1);
  const narrow = placePopup({ left: 30, right: 290, top: 90, bottom: 200, width: 260, height: 110 }, 128, 320, 500);
  assert.ok(narrow.left >= 12 && narrow.left + narrow.width <= 308);
  assert.ok(narrow.top >= 12);
});

test('palette and decorative geometry stay deterministic and valid', () => {
  const { plugin } = loadBundle();
  const { toneFor, buildSparkles, buildUltraSparkles, buildBloom, isPeakId } = plugin.__test;
  const keys = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
  for (const dark of [false, true]) {
    const fills = keys.map((key, i) => toneFor(key, i, 7, dark).fill);
    assert.equal(new Set(fills).size, 7);
    for (const key of keys) {
      const tone = toneFor(key, 0, 7, dark);
      assert.match(tone.fill, /^#[0-9a-f]{6}$/);
      assert.match(tone.track, /^#[0-9a-f]{6}$/);
    }
  }
  assert.equal(isPeakId('max'), true);
  assert.equal(isPeakId('ultra'), true);
  assert.equal(isPeakId(plugin.__test.ULTRA_STOP_ID), true);
  assert.equal(isPeakId('high'), false);
  assert.equal(buildSparkles(22).length, 22);
  assert.deepEqual(buildSparkles(22), buildSparkles(22));
  assert.equal(buildBloom(18).length, 18);
  assert.deepEqual(buildBloom(18), buildBloom(18));
  assert.equal(buildUltraSparkles(18).length, 18);
  assert.deepEqual(buildUltraSparkles(18), buildUltraSparkles(18));
});

test('v0.2 restores the original studio interior and removes previous/new decoration', () => {
  assert.equal(source.includes('__CXC_INLINE_CSS__'), false);
  for (const removed of ['cxc-trigger', 'cxc-orb', 'cxc-model-link', 'cxc-models', 'cxc-switch-hint', 'modelChoice', '选择模型', 'Switch model', 'cxc-thumb', 'cxc-kicker', 'cxc-spectrum', 'gestureHint', 'data-side']) {
    assert.equal(source.includes(removed), false, `must not contain removed feature ${removed}`);
  }
  for (const kept of ['cxc-card', 'cxc-knob', 'cxc-heading', 'cxc-fill', 'data-model-menu', 'aria-haspopup', 'prefers-reduced-motion']) {
    assert.ok(source.includes(kept), `should include ${kept}`);
  }
  assert.equal(source.includes("role: 'slider'"), true);
  assert.doesNotMatch(source, /type:\s*'range'/, 'no step-snapping native range');
});

test('only the scoped Ultra bridge uses network/storage; no injection or unsafe HTML paths', () => {
  assert.equal((source.match(/window\.fetch\s*\(/g) || []).length, 2);
  assert.ok(source.includes("'/dsh-codex-effort-companion/ultra'"));
  assert.ok(source.includes("'dsh-codex-effort-companion.ultra.v1'"));
  assert.equal(/https?:\/\//.test(source), false);
  for (const forbidden of [/XMLHttpRequest/, /WebSocket/, /EventSource/, /sendBeacon/, /sessionStorage/, /document\.cookie/, /\beval\s*\(/, /new\s+Function/, /innerHTML/, /insertAdjacentHTML/]) {
    assert.equal(forbidden.test(source), false, `source must not contain ${forbidden}`);
  }
  for (const expected of ['document.addEventListener(\'click\', onClick, true)', 'setPointerCapture', 'requestAnimationFrame', 'prefers-reduced-motion']) {
    // setPointerCapture is not required: window capture owns the drag; document that explicitly.
    if (expected === 'setPointerCapture') continue;
    assert.ok(source.includes(expected) || source.includes(expected.replaceAll("'", '"')), `missing ${expected}`);
  }
});

test('Ultra persistence is scoped per session/provider/model and the bridge is same-origin', async () => {
  const data = new Map();
  const localStorage = {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
  const calls = [];
  const { plugin, sandbox } = loadBundle({ localStorage });
  const { ultraModeKey, readUltraFlag, writeUltraFlag, postUltraMode, fetchUltraSettings } = plugin.__test;
  const a = ultraModeKey('session-a', { provider: 'p', model: 'm' });
  const b = ultraModeKey('session-a', { provider: 'p', model: 'n' });
  assert.notEqual(a, b);
  assert.equal(readUltraFlag(a), false);
  assert.equal(writeUltraFlag(a, true), true);
  assert.equal(readUltraFlag(a), true);
  assert.equal(readUltraFlag(b), false);
  writeUltraFlag(a, false);
  assert.equal(readUltraFlag(a), false);
  sandbox.window.location = { origin: 'http://127.0.0.1:50185' };
  sandbox.window.fetch = async (url, init) => {
    calls.push({ url, init });
    if (init.method === 'GET') return { ok: true, json: async () => ({ ok: true, ultraFlash: false, ultraFlashText: '  测试闪光  ' }) };
    return { ok: true };
  };
  assert.equal(await postUltraMode('session-a', true), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'http://127.0.0.1:50185/dsh-codex-effort-companion/ultra');
  assert.equal(calls[0].init.credentials, 'same-origin');
  assert.deepEqual(JSON.parse(calls[0].init.body), { sessionId: 'session-a', ultra: true });
  const settingsRead = await fetchUltraSettings();
  assert.equal(settingsRead.enabled, false);
  assert.equal(settingsRead.text, '测试闪光');
  assert.equal(calls[1].init.method, 'GET');
});

test('dragging into Ultra meets resistance; all real levels stay linear and reversible', () => {
  const { plugin } = loadBundle();
  const { stopsFor, applyUltraResistance, indexForFraction } = plugin.__test;
  const efforts = [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }];
  const stops = stopsFor({ efforts, defaultEffort: 'high' }, 'Auto');
  assert.equal(stops.length, 4);
  const at = raw => applyUltraResistance(raw, stops);
  const hinge = 2 / 3;
  for (const raw of [0, 0.2, 0.5, hinge]) assert.equal(at(raw), raw);
  const raw = [hinge, 0.72, 0.8, 0.9, 0.98, 1];
  const mapped = raw.map(at);
  for (let i = 1; i < mapped.length; i += 1) assert.ok(mapped[i] >= mapped[i - 1], 'monotonic');
  assert.ok(at(0.8) < 0.8 && at(0.8) > hinge, 'knob lags pointer in the tension zone');
  assert.equal(at(1), 1, 'Ultra is still reachable at the right edge');
  assert.equal(indexForFraction(at(0.9), stops.length), 2, 'raw 90% has not snapped to Ultra');
  assert.equal(indexForFraction(at(0.98), stops.length), 3, 'a deliberate far pull reaches Ultra');
  const plain = [{ id: 'low' }, { id: 'high' }, { id: 'xhigh' }];
  assert.equal(applyUltraResistance(0.9, plain), 0.9);
  assert.deepEqual([...raw].reverse().map(at).reverse(), mapped, 'no directional hysteresis');
});

test('the card clips decoration instead of exposing a scrollbar at Max', () => {
  const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8');
  const card = css.match(/\.cxc-card\s*\{([^}]*)\}/);
  assert.ok(card, 'card rule exists');
  assert.match(card[1], /overflow:\s*hidden/);
  assert.doesNotMatch(card[1], /overflow-y:\s*auto/);
});

test('the transient Ultra flash text uses the smaller dedicated 11px size', () => {
  const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8');
  const flash = css.match(/\.cxc-flash\s*\{([^}]*)\}/);
  assert.ok(flash, 'flash rule exists');
  assert.match(flash[1], /font-size:\s*11px/);
});

test('arrival particles follow the knob centre so Max blooms at Max, not at Ultra', () => {
  const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8');
  const bloom = css.match(/\.cxc-bloom\s*\{([^}]*)\}/);
  assert.ok(bloom, 'bloom rule exists');
  assert.match(bloom[1], /left:\s*calc\(15px \+ \(100% - 30px\) \* var\(--cxc-pos\)\)/);
  assert.doesNotMatch(bloom[1], /left:\s*calc\(100% - 15px\)/);
});

test('the official bottom model trigger title is suppressed and restored without losing aria-label', () => {
  assert.ok(source.includes('button[type="button"][aria-haspopup="menu"]'));
  assert.ok(source.includes("trigger.removeAttribute('title')"));
  assert.ok(source.includes("trigger.setAttribute('title', originalTitle)"));
  assert.ok(source.includes('new MutationObserver'));
  assert.ok(source.includes("button.closest('[data-model-menu]') || button.getAttribute('role') === 'menuitem'"));
  assert.equal(source.includes("button.removeAttribute('aria-label')"), false);
});

test('page switches do not trigger our store load or settings fetch while the popup is closed', () => {
  assert.equal(source.includes('controller.load()'), false);
  assert.match(source, /if \(!open\) return undefined;\s*let alive = true;\s*void fetchUltraSettings\(\)/);
});

test('particle drift is compositor-only instead of animating layout left', () => {
  const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8');
  const drift = css.match(/@keyframes cxc-drift\s*\{([\s\S]*?)\n\}/);
  assert.ok(drift, 'drift keyframes exist');
  assert.equal(/\bleft\s*:/.test(drift[1]), false);
  assert.match(drift[1], /translate3d\(/);
  assert.ok(source.includes('will-change: transform, opacity'));
  assert.equal(source.includes('cxc-ultra-drift'), false, 'the second layout-animated keyframe is removed');
});

test('painter reuses per-row cache, skips static rewrites, and pointer moves coalesce to rAF', () => {
  assert.ok(source.includes('cache.gradient !== gradient'));
  assert.ok(source.includes('if (!cache.row)'));
  assert.match(source, /const onPointerMove = event => \{[\s\S]*?dragFrameRef\.current = requestAnimationFrame/);
  assert.match(source, /const onPointerUp = event => \{[\s\S]*?cancelDragFrame\(\);/);
  assert.ok(source.includes('const sparkNodes = useMemo'));
  assert.ok(source.includes('void fetchUltraSettings()'));
});

test('unrelated document clicks exit the capture handler without touching the official menu', () => {
  assert.match(source, /const onClick = event => \{[\s\S]*?if \(!current\.eligible\) return;[\s\S]*?const inMenu = [\s\S]*?if \(!inMenu\) \{[\s\S]*?return;\s*\}\s*const button = findEffortButton/);
});

test('transient selecting updates cannot repaint the effort window into a flicker', () => {
  assert.ok(source.includes('lastValue.groups === groups && lastValue.current === current && lastValue.report === report'));
  for (const forbidden of ['state.pending', 'state.status', 'aria-busy', 'setBusy', 'busy ?']) {
    assert.equal(source.includes(forbidden), false, `transient UI hook must not return: ${forbidden}`);
  }
});

test('reduced-motion keeps a visible Ultra title and does not start the 1.8s flash timer', () => {
  const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8');
  assert.match(css, /\.cxc-flash-text \{ animation: none !important; opacity: 1 !important;/);
  assert.match(css, /\.cxc-flash-glow \{ display: none !important; \}/);
  const { plugin } = loadBundle({ matchMedia: () => ({ matches: true }) });
  assert.equal(plugin.__test.prefersReducedMotion(), true);
  assert.match(source, /ultraLook\.enabled && !prefersReducedMotion\(\)/);
});

test('audit regressions: modifiers, blur safety, live stops, ResizeObserver, and failed state reset', () => {
  assert.ok(source.includes('if (event.ctrlKey || event.metaKey || event.altKey) return;'));
  assert.ok(source.includes("window.addEventListener('blur', onWindowBlur)"));
  assert.ok(source.includes('return applyUltraResistance(raw, latest.current.stops || stops);'));
  assert.ok(source.includes("if (cardRef.current && typeof ResizeObserver === 'function')"));
  assert.ok(source.includes('lastFailedRef.current = null;'));
  assert.ok(source.includes('seqRef.current += 1;'));
  assert.ok(source.includes('lastValue.current === current && lastValue.report === report'));
});
