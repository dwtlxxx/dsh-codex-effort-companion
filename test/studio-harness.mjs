/**
 * Minimal DOM + React runtime for exercising two real Studio instances without
 * adding a browser or DOM dependency. It implements only the APIs used by the
 * companion and the installed DSH DOM anchors the ownership bridge reads.
 */
import vm from 'node:vm';

const TEXT = Symbol('text');
const FRAGMENT = Symbol('fragment');

/* ---------- selectors: tag + attribute conditions used by the bridge/tests ---------- */
function matchesSelector(element, selector) {
  if (!element || element.nodeType !== 1) return false;
  return selector.split(',').some(part => {
    const source = part.trim();
    const tag = /^[a-zA-Z][\w-]*/.exec(source);
    if (tag && element.tagName !== tag[0].toUpperCase()) return false;
    const rest = source.slice(tag ? tag[0].length : 0);
    if (rest.replace(/\[[^\]]+\]/g, '').trim() !== '') return false;
    let found = false;
    for (const match of rest.matchAll(/\[([^\]]+)\]/g)) {
      found = true;
      const [namePart, ...valueParts] = match[1].split('=');
      const name = namePart.trim();
      if (!element.hasAttribute(name)) return false;
      if (valueParts.length) {
        const expected = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
        if (element.getAttribute(name) !== expected) return false;
      }
    }
    return Boolean(tag || found);
  });
}

/* ---------- event target helper ---------- */
function addListener(target, type, listener, capture) {
  if (typeof listener !== 'function') return;
  const flag = typeof capture === 'object' && capture !== null ? capture.capture === true : capture === true;
  if (!target._listeners.has(type)) target._listeners.set(type, []);
  const list = target._listeners.get(type);
  if (!list.some(entry => entry.listener === listener && entry.capture === flag)) list.push({ listener, capture: flag });
}

function removeListener(target, type, listener, capture) {
  const flag = typeof capture === 'object' && capture !== null ? capture.capture === true : capture === true;
  const list = target._listeners.get(type);
  if (!list) return;
  const index = list.findIndex(entry => entry.listener === listener && entry.capture === flag);
  if (index >= 0) list.splice(index, 1);
}

function invokeListeners(node, event, capturePhase) {
  const list = node._listeners.get(event.type);
  if (!list) return;
  event.currentTarget = node;
  for (const entry of [...list]) {
    if (entry.capture !== capturePhase) continue;
    entry.listener.call(node, event);
    if (event._immediateStopped) break;
  }
}

function makeEvent(type, init = {}) {
  const event = {
    type, target: null, currentTarget: null, defaultPrevented: false,
    _stopped: false, _immediateStopped: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() { this._stopped = true; },
    stopImmediatePropagation() { this._stopped = true; this._immediateStopped = true; },
    ...init
  };
  return event;
}

/* ---------- minimal DOM ---------- */
class FakeText {
  constructor(ownerDocument, value) {
    this.ownerDocument = ownerDocument;
    this.nodeType = 3;
    this.nodeName = '#text';
    this.parentNode = null;
    this.nodeValue = String(value);
  }
  get textContent() { return this.nodeValue; }
  set textContent(value) { this.nodeValue = String(value); }
  get isConnected() {
    let node = this;
    while (node.parentNode) node = node.parentNode;
    return node === this.ownerDocument;
  }
}

class FakeElement {
  constructor(ownerDocument, tagName) {
    this.ownerDocument = ownerDocument;
    this.nodeType = 1;
    this.tagName = String(tagName).toUpperCase();
    this.nodeName = this.tagName;
    this.parentNode = null;
    this.childNodes = [];
    this.attributes = new Map();
    this.style = {};
    this._listeners = new Map();
    this._rect = null;
    this._offsetHeight = 0;
  }
  get id() { return this.getAttribute('id') || ''; }
  set id(value) { this.setAttribute('id', value); }
  get className() { return this.getAttribute('class') || ''; }
  set className(value) { this.setAttribute('class', value); }
  get children() { return this.childNodes.filter(child => child.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get textContent() { return this.childNodes.map(child => child.textContent).join(''); }
  set textContent(value) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    const text = value === null || value === undefined ? '' : String(value);
    if (text) this.appendChild(this.ownerDocument.createTextNode(text));
  }
  get isConnected() {
    let node = this;
    while (node.parentNode) node = node.parentNode;
    return node === this.ownerDocument;
  }
  get offsetHeight() { return this._offsetHeight; }
  setAttribute(name, value) { this.attributes.set(String(name), String(value)); }
  getAttribute(name) { return this.attributes.has(String(name)) ? this.attributes.get(String(name)) : null; }
  hasAttribute(name) { return this.attributes.has(String(name)); }
  removeAttribute(name) { this.attributes.delete(String(name)); }
  appendChild(child) {
    if (!child) return child;
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }
  removeChild(child) {
    const index = this.childNodes.indexOf(child);
    if (index < 0) return child;
    this.childNodes.splice(index, 1);
    child.parentNode = null;
    return child;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  contains(other) {
    let node = other;
    while (node) {
      if (node === this) return true;
      node = node.parentNode;
    }
    return false;
  }
  matches(selector) { return matchesSelector(this, selector); }
  closest(selector) {
    let node = this;
    while (node && node.nodeType === 1) {
      if (node.matches(selector)) return node;
      node = node.parentNode;
    }
    return null;
  }
  querySelectorAll(selector) {
    const found = [];
    const visit = node => {
      for (const child of node.childNodes) {
        if (child.nodeType !== 1) continue;
        if (child.matches(selector)) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, ...(this._rect || {}) };
  }
  addEventListener(type, listener, capture) { addListener(this, type, listener, capture); }
  removeEventListener(type, listener, capture) { removeListener(this, type, listener, capture); }
}

class FakeDocument extends FakeElement {
  constructor() {
    super(null, '#document');
    this.ownerDocument = this;
    this.nodeType = 9;
    this.tagName = '#DOCUMENT';
    this.nodeName = '#document';
    this.documentElement = new FakeElement(this, 'html');
    this.head = new FakeElement(this, 'head');
    this.body = new FakeElement(this, 'body');
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.appendChild(this.documentElement);
    this.activeElement = this.body;
  }
  createElement(tagName) { return new FakeElement(this, tagName); }
  createTextNode(value) { return new FakeText(this, value); }
  getElementById(id) {
    return this.querySelectorAll('[id]').find(element => element.getAttribute('id') === String(id)) || null;
  }
}

class FakeWindow {
  constructor(document) {
    this.document = document;
    this._listeners = new Map();
    this.innerWidth = 1600;
    this.innerHeight = 1000;
    this.location = { origin: 'http://127.0.0.1:57564' };
    this.localStorage = createStorage();
    this.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    this.fetch = null;
  }
  addEventListener(type, listener, capture) { addListener(this, type, listener, capture); }
  removeEventListener(type, listener, capture) { removeListener(this, type, listener, capture); }
}

function createStorage(initial = new Map()) {
  return {
    getItem(key) { return initial.has(key) ? initial.get(key) : null; },
    setItem(key, value) { initial.set(key, String(value)); },
    removeItem(key) { initial.delete(key); }
  };
}

function dispatchDOM(window, target, type, init = {}) {
  const event = makeEvent(type, { ...init, target });
  const path = [];
  if (target === window) path.push(window);
  else {
    let node = target;
    while (node) {
      path.push(node);
      node = node.parentNode;
    }
    if (target.ownerDocument && path[path.length - 1] === target.ownerDocument) path.push(window);
  }
  for (let i = path.length - 1; i >= 0; i -= 1) {
    invokeListeners(path[i], event, true);
    if (event._stopped) return event;
  }
  for (let i = 0; i < path.length; i += 1) {
    invokeListeners(path[i], event, false);
    if (event._stopped) return event;
  }
  return event;
}

/* ---------- tiny keyed React-compatible hook renderer ---------- */
function createRuntime(document, window) {
  let currentInstance = null;
  let currentRoot = null;
  let hookCursor = 0;
  let idCounter = 0;
  let scheduled = false;
  let committing = false;
  const roots = new Set();

  class Component {
    constructor(props) {
      this.props = props;
      this.state = {};
    }
    setState(partial) {
      const next = typeof partial === 'function' ? partial(this.state, this.props) : partial;
      this.state = { ...this.state, ...next };
      scheduleRender(this._root);
    }
  }

  function flattenChildren(value, output = []) {
    for (const child of value) {
      if (Array.isArray(child)) flattenChildren(child, output);
      else if (child !== null && child !== undefined && typeof child !== 'boolean') output.push(child);
    }
    return output;
  }

  function createElement(type, props, ...children) {
    const flat = flattenChildren(children);
    const nextProps = { ...(props || {}) };
    if (flat.length === 1) nextProps.children = flat[0];
    else if (flat.length > 1) nextProps.children = flat;
    return { type, props: nextProps, children: flat };
  }

  function normalizeVNode(value) {
    if (value === null || value === undefined || typeof value === 'boolean') return null;
    if (typeof value === 'string' || typeof value === 'number') return { type: TEXT, props: {}, children: [], text: String(value) };
    if (Array.isArray(value)) return { type: FRAGMENT, props: {}, children: flattenChildren(value) };
    return value;
  }

  function kindOf(vnode) {
    if (vnode.type === TEXT) return 'text';
    if (vnode.type === FRAGMENT) return 'fragment';
    if (typeof vnode.type === 'string') return 'host';
    if (typeof vnode.type === 'function') return vnode.type.prototype && typeof vnode.type.prototype.render === 'function' ? 'class' : 'function';
    return 'unknown';
  }

  function getKey(vnode) {
    return vnode && vnode.props && vnode.props.key !== undefined && vnode.props.key !== null ? String(vnode.props.key) : null;
  }

  function newInstance(kind, type) {
    return { kind, type, key: null, vnode: null, hooks: [], children: [], nodes: [], dom: null, textNode: null, child: null, component: null, disposed: false, root: null };
  }

  function depsChanged(previous, next) {
    if (previous === undefined || next === undefined || !Array.isArray(previous) || !Array.isArray(next) || previous.length !== next.length) return true;
    for (let i = 0; i < previous.length; i += 1) if (!Object.is(previous[i], next[i])) return true;
    return false;
  }

  function applyProps(dom, props) {
    for (const name of [...dom.attributes.keys()]) dom.removeAttribute(name);
    for (const key of Object.keys(dom.style)) delete dom.style[key];
    if (props.ref && typeof props.ref === 'object') props.ref.current = dom;
    for (const [name, value] of Object.entries(props)) {
      if (name === 'key' || name === 'children' || name === 'ref' || /^on[A-Z]/.test(name)) continue;
      if (name === 'style') { Object.assign(dom.style, value || {}); continue; }
      if (name === 'className') {
        if (value !== undefined && value !== null && value !== false) dom.setAttribute('class', String(value));
        continue;
      }
      if (value === undefined || value === null || value === false) continue;
      const attribute = name === 'tabIndex' ? 'tabindex' : name === 'htmlFor' ? 'for' : name;
      dom.setAttribute(attribute, value === true ? '' : String(value));
    }
  }

  function disposeInstance(instance) {
    if (!instance || instance.disposed) return;
    instance.disposed = true;
    if (instance.kind === 'function' || instance.kind === 'class') {
      for (const hook of instance.hooks) {
        if (hook && hook.kind === 'store' && typeof hook.unsubscribe === 'function') {
          try { hook.unsubscribe(); } catch { /* cleanup */ }
          hook.unsubscribe = null;
        }
        if (hook && typeof hook.cleanup === 'function') {
          const cleanup = hook.cleanup;
          hook.cleanup = null;
          try { cleanup(); } catch { /* cleanup */ }
        }
      }
      disposeInstance(instance.child);
    } else if (instance.kind === 'fragment') {
      for (const child of instance.children) disposeInstance(child);
    } else if (instance.kind === 'host') {
      for (const child of instance.children) disposeInstance(child);
      if (instance.vnode && instance.vnode.props.ref && instance.vnode.props.ref.current === instance.dom) instance.vnode.props.ref.current = null;
      for (const node of instance.nodes) if (node.parentNode) node.parentNode.removeChild(node);
    }
  }

  function renderVNode(input, previousInstance) {
    const vnode = normalizeVNode(input);
    if (!vnode) {
      if (previousInstance) disposeInstance(previousInstance);
      return null;
    }
    const kind = kindOf(vnode);
    const key = getKey(vnode);
    let instance;
    if (previousInstance && previousInstance.kind === kind && previousInstance.type === vnode.type && previousInstance.key === key && !previousInstance.disposed) {
      instance = previousInstance;
    } else {
      if (previousInstance) disposeInstance(previousInstance);
      instance = newInstance(kind, vnode.type);
    }
    instance.root = currentRoot;
    instance.key = key;
    instance.type = vnode.type;
    instance.vnode = vnode;

    if (kind === 'text') {
      if (!instance.textNode) instance.textNode = document.createTextNode(vnode.text);
      else instance.textNode.nodeValue = vnode.text;
      instance.nodes = [instance.textNode];
      return instance;
    }
    if (kind === 'host') {
      if (!instance.dom) instance.dom = document.createElement(vnode.type);
      applyProps(instance.dom, vnode.props);
      const oldChildren = instance.children;
      instance.children = reconcileChildren(vnode.children, oldChildren);
      for (const child of oldChildren) for (const node of child.nodes) if (node.parentNode === instance.dom) instance.dom.removeChild(node);
      for (const child of instance.children) for (const node of child.nodes) if (node.parentNode !== instance.dom) instance.dom.appendChild(node);
      instance.nodes = [instance.dom];
      return instance;
    }
    if (kind === 'fragment') {
      instance.children = reconcileChildren(vnode.children, instance.children);
      instance.nodes = instance.children.flatMap(child => child.nodes);
      return instance;
    }
    if (kind === 'function' || kind === 'class') {
      const oldChild = instance.child;
      if (kind === 'class') {
        if (!instance.component) {
          instance.component = new vnode.type(vnode.props);
          instance.component._root = instance.root;
        } else {
          instance.component.props = vnode.props;
        }
        const rendered = instance.component.render();
        instance.child = renderVNode(rendered, oldChild);
      } else {
        const previousHookInstance = currentInstance;
        const previousCursor = hookCursor;
        currentInstance = instance;
        hookCursor = 0;
        let rendered;
        try { rendered = vnode.type(vnode.props); } finally {
          currentInstance = previousHookInstance;
          hookCursor = previousCursor;
        }
        instance.child = renderVNode(rendered, oldChild);
      }
      instance.nodes = instance.child ? instance.child.nodes : [];
      return instance;
    }
    throw new Error(`Unsupported vnode type: ${String(vnode.type)}`);
  }

  function reconcileChildren(children, oldChildren) {
    const nextVNodes = flattenChildren(children).map(normalizeVNode).filter(Boolean);
    const keyed = new Map();
    for (const child of oldChildren) if (child && child.key !== null) keyed.set(child.key, child);
    const used = new Set();
    const next = [];
    for (let index = 0; index < nextVNodes.length; index += 1) {
      const vnode = nextVNodes[index];
      const key = getKey(vnode);
      const kind = kindOf(vnode);
      let candidate = null;
      if (key !== null) {
        const found = keyed.get(key);
        if (found && !used.has(found) && found.kind === kind && found.type === vnode.type) candidate = found;
      } else {
        const found = oldChildren[index];
        if (found && !used.has(found) && found.key === null && found.kind === kind && found.type === vnode.type) candidate = found;
      }
      const child = renderVNode(vnode, candidate);
      if (child) { next.push(child); used.add(child); }
    }
    for (const child of oldChildren) if (child && !used.has(child)) disposeInstance(child);
    return next;
  }

  function useState(initial) {
    const instance = currentInstance;
    const index = hookCursor++;
    let hook = instance.hooks[index];
    if (!hook) {
      hook = { kind: 'state', value: typeof initial === 'function' ? initial() : initial, set: null };
      hook.set = action => {
        const next = typeof action === 'function' ? action(hook.value) : action;
        if (Object.is(next, hook.value)) return;
        hook.value = next;
        scheduleRender(instance.root);
      };
      instance.hooks[index] = hook;
    }
    return [hook.value, hook.set];
  }

  function useRef(initial) {
    const instance = currentInstance;
    const index = hookCursor++;
    let hook = instance.hooks[index];
    if (!hook) {
      hook = { kind: 'ref', current: initial };
      instance.hooks[index] = hook;
    }
    return hook;
  }

  function useMemo(factory, deps) {
    const instance = currentInstance;
    const index = hookCursor++;
    let hook = instance.hooks[index];
    if (!hook || depsChanged(hook.deps, deps)) {
      hook = { kind: 'memo', value: factory(), deps };
      instance.hooks[index] = hook;
    }
    return hook.value;
  }

  function useAuxEffect(kind, create, deps) {
    const instance = currentInstance;
    const index = hookCursor++;
    let hook = instance.hooks[index];
    if (!hook) {
      hook = { kind, create, deps, pending: true, cleanup: null };
      instance.hooks[index] = hook;
    } else {
      hook.create = create;
      if (deps === undefined || depsChanged(hook.deps, deps)) {
        hook.deps = deps;
        hook.pending = true;
      }
    }
  }

  function useSyncExternalStore(subscribe, getSnapshot) {
    const instance = currentInstance;
    const index = hookCursor++;
    let hook = instance.hooks[index];
    const value = getSnapshot();
    if (!hook) {
      hook = { kind: 'store', subscribe, getSnapshot, dirty: true, unsubscribe: null };
    } else if (hook.subscribe !== subscribe) {
      hook.subscribe = subscribe;
      hook.getSnapshot = getSnapshot;
      hook.dirty = true;
    }
    instance.hooks[index] = hook;
    return value;
  }

  function useId() {
    const instance = currentInstance;
    const index = hookCursor++;
    let hook = instance.hooks[index];
    if (!hook) {
      hook = { kind: 'id', value: `:cxc${++idCounter}:` };
      instance.hooks[index] = hook;
    }
    return hook.value;
  }

  const React = {
    Fragment: FRAGMENT,
    Component,
    createElement,
    useState, useEffect: (create, deps) => useAuxEffect('effect', create, deps),
    useLayoutEffect: (create, deps) => useAuxEffect('layout', create, deps),
    useRef, useMemo, useSyncExternalStore, useId
  };

  function collectComponents(instance, output) {
    if (!instance) return output;
    if (instance.kind === 'function' || instance.kind === 'class') {
      output.push(instance);
      collectComponents(instance.child, output);
    } else if (instance.kind === 'fragment' || instance.kind === 'host') {
      for (const child of instance.children) collectComponents(child, output);
    }
    return output;
  }

  function runEffects(kind) {
    const components = [];
    for (const root of roots) if (root.mounted) collectComponents(root.instance, components);
    for (const instance of components) {
      for (const hook of instance.hooks) {
        if (!hook || hook.kind !== kind || !hook.pending) continue;
        hook.pending = false;
        if (typeof hook.cleanup === 'function') {
          const cleanup = hook.cleanup;
          hook.cleanup = null;
          cleanup();
        }
        const cleanup = hook.create();
        hook.cleanup = typeof cleanup === 'function' ? cleanup : null;
      }
    }
  }

  function commitEffects() {
    const components = [];
    for (const root of roots) if (root.mounted) collectComponents(root.instance, components);
    for (const instance of components) {
      for (const hook of instance.hooks) {
        if (!hook || hook.kind !== 'store' || !hook.dirty) continue;
        if (typeof hook.unsubscribe === 'function') {
          hook.unsubscribe();
          hook.unsubscribe = null;
        }
        const unsubscribe = hook.subscribe(() => scheduleRender(instance.root));
        hook.unsubscribe = typeof unsubscribe === 'function' ? unsubscribe : null;
        hook.dirty = false;
      }
    }
    runEffects('layout');
    runEffects('effect');
  }

  function renderRoot(root) {
    const previousRoot = currentRoot;
    currentRoot = root;
    try {
      root.instance = renderVNode(root.vnode, root.instance);
      root.dom = root.instance ? root.instance.nodes[0] || null : null;
      if (root.dom && root.parent && root.dom.parentNode !== root.parent) root.parent.appendChild(root.dom);
    } finally {
      currentRoot = previousRoot;
    }
  }

  function flushLoop() {
    if (committing) return;
    committing = true;
    try {
      let guard = 0;
      while (guard++ < 50) {
        const dirtyRoots = [...roots].filter(root => root.mounted && root.dirty);
        if (!dirtyRoots.length) break;
        for (const root of dirtyRoots) {
          root.dirty = false;
          renderRoot(root);
        }
        commitEffects();
      }
    } finally {
      committing = false;
    }
    if ([...roots].some(root => root.mounted && root.dirty)) scheduleRender();
  }

  function scheduleRender(root) {
    const targets = root ? [root] : [...roots];
    let marked = false;
    for (const target of targets) {
      if (!target || !target.mounted) continue;
      target.dirty = true;
      marked = true;
    }
    if (!marked || committing || scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      flushLoop();
    });
  }

  function mount(component, props, parent) {
    const root = { mounted: true, dirty: true, instance: null, dom: null, parent, vnode: null };
    root.vnode = createElement('div', { 'data-test-root': '' }, createElement(component, props));
    roots.add(root);
    flushLoop();
    return {
      root,
      unmount() {
        if (!root.mounted) return;
        root.mounted = false;
        roots.delete(root);
        disposeInstance(root.instance);
        if (root.dom && root.dom.parentNode) root.dom.parentNode.removeChild(root.dom);
      }
    };
  }

  return { React, mount, roots };
}

/* ---------- laboratory ---------- */
export function createStudioLab({ source, fetchImpl, storage = new Map() }) {
  const document = new FakeDocument();
  const window = new FakeWindow(document);
  window.localStorage = createStorage(storage);
  const fetchCalls = [];
  window.fetch = async (url, init = {}) => {
    const method = String(init.method || 'GET').toUpperCase();
    let body;
    try { body = init.body ? JSON.parse(init.body) : undefined; } catch { body = init.body; }
    fetchCalls.push({ url, method, body, init });
    if (fetchImpl) return fetchImpl(url, init);
    if (method === 'GET') return { ok: true, json: async () => ({ ok: true, ultraFlash: true, ultraFlashText: '更快消耗使用额度' }) };
    return { ok: true };
  };
  window.__ModuleLoader__ = null;
  const sandbox = {
    window, document, console,
    setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
    requestAnimationFrame: callback => setTimeout(() => callback(Date.now()), 0),
    cancelAnimationFrame: handle => clearTimeout(handle),
    MutationObserver: class MutationObserver {
      observe() {}
      disconnect() {}
    }
  };
  let definition;
  window.__ModuleLoader__ = { load(value) { definition = value; } };
  vm.runInNewContext(source, sandbox, { filename: 'client.studio-test.js' });
  if (!definition) throw new Error('bundle did not register');
  const runtime = createRuntime(document, window);
  const React = runtime.React;
  const plugin = definition.factory(() => React);

  let registration = null;
  const officialT = key => key === 'menu.effort' ? 'Reasoning effort' : key;
  const controllers = new Map();
  const ctx = {
    sessions: { subagentAddress() { return undefined; } },
    modelDirectories: { directoryFor(sessionId) {
      const controller = controllers.get(sessionId);
      if (!controller) throw new Error(`missing controller for ${sessionId}`);
      return controller;
    } },
    effect(callback) { callback(); },
    locale: { register() { return () => {}; }, bind() { return officialT; } },
    slots: {
      inject(owner, callback) { callback(); return () => {}; },
      register(spec, Component) { registration = { spec, Component }; return () => {}; }
    }
  };
  plugin.apply(ctx);
  if (!registration) throw new Error('Studio was not registered');

  const labels = {
    effort: 'Reasoning effort', reset: 'Reset', retry: 'Retry',
    providerDefault: 'Provider default', failed: 'Could not change effort',
    unavailable: 'Effort is unavailable for this session'
  };
  const t = key => labels[key] || key;
  const mounted = [];

  function mountStudio(sessionId, controller, parent) {
    controllers.set(sessionId, controller);
    const handle = runtime.mount(registration.Component, {
      sessionId, t,
      useTheme: () => false,
      useDocumentPortal: () => React.Fragment
    }, parent);
    mounted.push(handle);
    return handle;
  }

  function listenerCount(node, type) {
    return node._listeners.get(type)?.length || 0;
  }

  const dispatch = (target, type, init) => dispatchDOM(window, target, type, init);
  return {
    document, window, React, plugin, fetchCalls, officialT, storage,
    mountStudio,
    click(target) { return dispatch(target, 'click', { button: 0 }); },
    key(key, target = document.body) {
      return dispatch(target, 'keydown', { key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });
    },
    pointerDown(target, pointerId, clientX) {
      return dispatch(target, 'pointerdown', { button: 0, pointerId, clientX, clientY: 0, pointerType: 'mouse', isPrimary: true });
    },
    pointerUp(pointerId, clientX) {
      return dispatchDOM(window, window, 'pointerup', { button: 0, pointerId, clientX, clientY: 0, pointerType: 'mouse', isPrimary: true });
    },
    listenerCount,
    async settle(ms = 30) {
      const until = Date.now() + ms;
      do { await new Promise(resolve => setTimeout(resolve, 2)); } while (Date.now() < until);
    },
    unmountAll() {
      for (const handle of [...mounted].reverse()) handle.unmount();
      mounted.length = 0;
    }
  };
}
