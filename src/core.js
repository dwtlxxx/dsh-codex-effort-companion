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
