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
    const CSS = '__CXC_INLINE_CSS__';
    const SELECT_DARK = snapshot => snapshot?.active?.colorScheme === 'dark';
    /* __CXC_ULTRA_JS__ */
    const zh = {
      effort: '推理强度', reset: '恢复默认', retry: '重试', providerDefault: '提供方默认',
      failed: '调整失败', unavailable: '此会话不能调整强度'
    };
    const en = {
      effort: 'Reasoning effort', reset: 'Reset', retry: 'Retry', providerDefault: 'Provider default',
      failed: 'Could not change effort', unavailable: 'Effort is unavailable for this session'
    };

    /* __CXC_CORE_JS__ */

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
