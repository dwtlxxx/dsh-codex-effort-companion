import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createStudioLab } from './studio-harness.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'client.js'), 'utf8');
const MODEL_LABEL = 'DeepSeek-V4.1-Flash';

function makeController(provider, model, initialEffort = 'low') {
  const groups = [{
    id: provider,
    models: [{
      id: model, name: MODEL_LABEL,
      reasoning: {
        efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }],
        defaultEffort: 'low'
      }
    }]
  }];
  let snapshot = { groups, current: { provider, model, reasoningEffort: initialEffort }, status: 'idle', error: '' };
  const listeners = new Set();
  const calls = [];
  let failNext = false;
  return {
    calls,
    store: {
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
      getSnapshot() { return snapshot; }
    },
    async select(next) {
      calls.push({ ...next });
      if (failNext) {
        failNext = false;
        return { ok: false, error: { message: 'forced failure' } };
      }
      snapshot = {
        groups,
        current: { provider: next.provider, model: next.model, reasoningEffort: next.reasoningEffort ?? 'low' },
        status: 'idle', error: ''
      };
      for (const listener of [...listeners]) listener();
      return { ok: true };
    },
    failNext() { failNext = true; },
    touch() {
      snapshot = { ...snapshot, current: { ...snapshot.current } };
      for (const listener of [...listeners]) listener();
    },
    current() { return snapshot.current; }
  };
}

function createConversation(lab, sessionId, controller) {
  const card = lab.document.createElement('div');
  card.setAttribute('data-composer-card', '');
  card.setAttribute('data-composer-session', sessionId);
  const trigger = lab.document.createElement('button');
  trigger.setAttribute('type', 'button');
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('title', MODEL_LABEL);
  trigger.textContent = MODEL_LABEL;
  card.appendChild(trigger);
  lab.document.body.appendChild(card);
  lab.mountStudio(sessionId, controller, card);
  return { card, trigger };
}

function openMenu(lab, id, conversation, initialLabel = 'Low') {
  conversation.trigger.setAttribute('aria-controls', id);
  conversation.trigger.setAttribute('aria-expanded', 'true');
  const menu = lab.document.createElement('div');
  menu.setAttribute('data-model-menu', '');
  menu.setAttribute('role', 'menu');
  menu.setAttribute('id', id);
  menu._rect = { left: 500, right: 800, top: 600, bottom: 744, width: 300, height: 144 };
  const modelRow = lab.document.createElement('button');
  modelRow.setAttribute('type', 'button');
  modelRow.setAttribute('role', 'menuitem');
  for (const text of ['Model', MODEL_LABEL]) modelRow.appendChild(lab.document.createElement('span')).textContent = text;
  const effortRow = lab.document.createElement('button');
  effortRow.setAttribute('type', 'button');
  effortRow.setAttribute('role', 'menuitem');
  effortRow.appendChild(lab.document.createElement('span')).textContent = 'Reasoning effort';
  const valueSpan = lab.document.createElement('span');
  valueSpan.textContent = initialLabel;
  effortRow.appendChild(valueSpan);
  menu.appendChild(modelRow);
  menu.appendChild(effortRow);
  lab.document.body.appendChild(menu);
  return { menu, modelRow, effortRow, valueSpan };
}

function closeMenu(conversation, menuInfo) {
  menuInfo.menu.remove();
  conversation.trigger.removeAttribute('aria-controls');
  conversation.trigger.setAttribute('aria-expanded', 'false');
}

function dialogs(lab) {
  return lab.document.querySelectorAll('[role="dialog"]');
}

function selection(provider, model, effort) {
  return { provider, model, reasoningEffort: effort };
}

test('two Studio instances scope click, keyboard, pointer, Ultra sync and painting to the owning session', async () => {
  const lab = createStudioLab({ source });
  try {
    const main = makeController('provider-a', 'model-a');
    const side = makeController('provider-b', 'model-b');
    const mainConversation = createConversation(lab, 'session-a', main);
    const sideConversation = createConversation(lab, 'session-b', side);
    await lab.settle();

    assert.equal(lab.document.querySelectorAll('[data-test-root]').length, 2, 'main and sidebar Studio are both mounted');
    assert.equal(lab.listenerCount(lab.document, 'click'), 2, 'both instances attach their own capture listener');
    assert.equal(mainConversation.trigger.getAttribute('title'), null, 'main Studio suppresses its own trigger title');
    assert.equal(sideConversation.trigger.getAttribute('title'), null, 'sidebar Studio suppresses its own trigger title');
    assert.equal(dialogs(lab).length, 0);

    const sideMenu = openMenu(lab, 'menu-b', sideConversation);
    const clickEvent = lab.click(sideMenu.valueSpan);
    await lab.settle();

    assert.equal(clickEvent.defaultPrevented, true, 'the owning Studio takes over the effort row');
    assert.equal(dialogs(lab).length, 1, 'one official menu opens exactly one Studio dialog');
    const sideDialog = dialogs(lab)[0];
    assert.equal(sideDialog.getAttribute('data-cxc-session'), 'session-b');
    assert.equal(lab.listenerCount(lab.document, 'keydown'), 1, 'only the owning popup listens for keys');
    assert.equal(main.calls.length, 0, 'opening the sidebar slider never writes main');
    assert.equal(side.calls.length, 0, 'opening alone does not write effort');
    assert.equal(sideMenu.effortRow.getAttribute('data-cxc-effort-row'), '');
    assert.equal(sideMenu.effortRow.getAttribute('aria-haspopup'), 'dialog');
    assert.equal(sideMenu.effortRow.getAttribute('aria-expanded'), 'true');
    assert.equal(sideMenu.effortRow.getAttribute('aria-controls'), sideDialog.getAttribute('id'));
    assert.ok(sideMenu.valueSpan.style.backgroundImage.startsWith('linear-gradient'));

    const painted = {
      background: sideMenu.valueSpan.style.backgroundImage,
      controls: sideMenu.effortRow.getAttribute('aria-controls'),
      text: sideMenu.valueSpan.textContent
    };
    // Another instance cleaning up or losing eligibility must not touch this row.
    lab.plugin.__test.eraseOfficial(lab.officialT, 'session-a');
    assert.equal(sideMenu.valueSpan.style.backgroundImage, painted.background);
    assert.equal(sideMenu.effortRow.getAttribute('aria-controls'), painted.controls);
    assert.equal(sideMenu.valueSpan.textContent, painted.text);

    lab.fetchCalls.length = 0;
    side.failNext();
    lab.key('ArrowRight');
    await lab.settle();
    assert.deepEqual(side.calls, [selection('provider-b', 'model-b', 'high')]);
    assert.equal(main.calls.length, 0);
    assert.ok(lab.document.querySelector('[role="alert"]')?.textContent.includes('forced failure'));
    lab.key('t');
    await lab.settle();
    assert.equal(side.calls.length, 2);
    assert.deepEqual(side.calls.at(-1), selection('provider-b', 'model-b', 'high'));
    assert.equal(main.calls.length, 0, 'T retries only the popup owner');
    assert.equal(side.current().reasoningEffort, 'high');
    assert.equal(lab.document.querySelector('[role="alert"]'), null);

    lab.key('ArrowLeft');
    await lab.settle();
    assert.equal(side.current().reasoningEffort, 'low');
    assert.equal(main.calls.length, 0, 'ArrowLeft affects only the popup owner');
    lab.key('ArrowRight');
    await lab.settle();
    assert.equal(side.current().reasoningEffort, 'high');
    lab.key('Home');
    await lab.settle();
    assert.equal(side.current().reasoningEffort, 'low');
    assert.equal(main.calls.length, 0, 'Home affects only the popup owner');

    const { ultraModeKey, readUltraFlag } = lab.plugin.__test;
    const sideUltraKey = ultraModeKey('session-b', { provider: 'provider-b', model: 'model-b' });
    const mainUltraKey = ultraModeKey('session-a', { provider: 'provider-a', model: 'model-a' });
    assert.equal(readUltraFlag(sideUltraKey), false);
    lab.fetchCalls.length = 0;
    lab.key('End');
    await lab.settle();
    assert.equal(side.current().reasoningEffort, 'max');
    assert.equal(main.calls.length, 0, 'End affects only the popup owner');
    assert.equal(readUltraFlag(sideUltraKey), true);
    assert.equal(readUltraFlag(mainUltraKey), false);
    const onPosts = lab.fetchCalls.filter(call => call.method === 'POST');
    assert.ok(onPosts.length > 0, 'Ultra reaches the host');
    assert.ok(onPosts.every(call => call.body.sessionId === 'session-b'), 'prompt sync names only the owning session');
    assert.ok(onPosts.some(call => call.body.ultra === true));
    assert.equal(sideMenu.valueSpan.textContent, 'Ultra');
    assert.equal(sideMenu.effortRow.getAttribute('aria-controls'), sideDialog.getAttribute('id'));

    const ultraPainted = {
      background: sideMenu.valueSpan.style.backgroundImage,
      controls: sideMenu.effortRow.getAttribute('aria-controls'),
      text: sideMenu.valueSpan.textContent
    };
    const sideCallsBeforeTouch = side.calls.length;
    main.touch();
    await lab.settle();
    assert.equal(dialogs(lab).length, 1, 're-rendering main does not add another dialog');
    assert.equal(dialogs(lab)[0].getAttribute('data-cxc-session'), 'session-b');
    assert.equal(sideMenu.valueSpan.textContent, ultraPainted.text, 'main repaint cannot replace Ultra label');
    assert.equal(sideMenu.valueSpan.style.backgroundImage, ultraPainted.background, 'main repaint cannot replace owner gradient');
    assert.equal(sideMenu.effortRow.getAttribute('aria-controls'), ultraPainted.controls, 'main repaint cannot steal aria-controls');
    assert.equal(sideMenu.effortRow.getAttribute('aria-expanded'), 'true');
    assert.equal(side.calls.length, sideCallsBeforeTouch, 'main repaint does not write sidebar effort');
    assert.equal(main.calls.length, 0);

    lab.fetchCalls.length = 0;
    lab.key('r');
    await lab.settle();
    assert.equal(side.current().reasoningEffort, 'low', 'R resets only the popup owner to its default');
    assert.equal(main.calls.length, 0, 'R affects only the popup owner');
    assert.equal(readUltraFlag(sideUltraKey), false);
    assert.equal(sideMenu.valueSpan.textContent, 'Low');
    const offPosts = lab.fetchCalls.filter(call => call.method === 'POST');
    assert.ok(offPosts.length > 0);
    assert.ok(offPosts.every(call => call.body.sessionId === 'session-b'));
    assert.ok(offPosts.some(call => call.body.ultra === false));

    const rail = sideDialog.querySelector('[role="slider"]');
    assert.ok(rail, 'owner dialog exposes the slider rail');
    rail._rect = { left: 500, right: 772, top: 700, bottom: 730, width: 272, height: 30 };
    const pointerX = 500 + 15 + 0.4 * (272 - 30);
    const sideCallsBeforePointer = side.calls.length;
    lab.pointerDown(rail, 7, pointerX);
    await lab.settle(10);
    lab.pointerUp(7, pointerX);
    await lab.settle();
    assert.equal(side.current().reasoningEffort, 'high', 'pointer dragging updates the dialog owner');
    assert.equal(side.calls.length, sideCallsBeforePointer + 1);
    assert.deepEqual(side.calls.at(-1), selection('provider-b', 'model-b', 'high'));
    assert.equal(main.calls.length, 0, 'pointer dragging never writes the other conversation');

    lab.key('Escape');
    await lab.settle();
    assert.equal(dialogs(lab).length, 0);
    assert.equal(sideMenu.effortRow.getAttribute('aria-expanded'), 'false');
    assert.equal(sideMenu.effortRow.hasAttribute('aria-controls'), false, 'closing releases the aria association');
    assert.equal(lab.listenerCount(lab.document, 'keydown'), 0);
    closeMenu(sideConversation, sideMenu);

    const mainMenu = openMenu(lab, 'menu-a', mainConversation);
    lab.click(mainMenu.valueSpan);
    await lab.settle();
    const mainDialogs = dialogs(lab);
    assert.equal(mainDialogs.length, 1, 'clicking the main menu also yields one dialog');
    assert.equal(mainDialogs[0].getAttribute('data-cxc-session'), 'session-a');
    assert.equal(mainMenu.effortRow.getAttribute('aria-controls'), mainDialogs[0].getAttribute('id'));
    const sideCallsBeforeMain = side.calls.length;
    lab.key('ArrowRight');
    await lab.settle();
    assert.equal(main.current().reasoningEffort, 'high');
    assert.deepEqual(main.calls, [selection('provider-a', 'model-a', 'high')]);
    assert.equal(side.calls.length, sideCallsBeforeMain, 'main keyboard changes never reach the sidebar session');
    assert.equal(dialogs(lab).length, 1);
    assert.equal(dialogs(lab)[0].getAttribute('data-cxc-session'), 'session-a');

    lab.key('Escape');
    await lab.settle();
    assert.equal(dialogs(lab).length, 0);
    closeMenu(mainConversation, mainMenu);

    lab.unmountAll();
    await lab.settle(10);
    assert.equal(lab.document.querySelectorAll('[data-test-root]').length, 0);
    assert.equal(lab.listenerCount(lab.document, 'click'), 0, 'unmount removes both click listeners');
    assert.equal(mainConversation.trigger.getAttribute('title'), MODEL_LABEL);
    assert.equal(sideConversation.trigger.getAttribute('title'), MODEL_LABEL);
  } finally {
    lab.unmountAll();
  }
});

test('menu ownership resolves through trigger aria-controls to the composer session and fails closed', () => {
  const lab = createStudioLab({ source });
  const menuInfo = {};
  const conversations = {};
  for (const [key, sessionId, id] of [['a', 'session-a', 'menu-a'], ['b', 'session-b', 'menu-b']]) {
    const card = lab.document.createElement('div');
    card.setAttribute('data-composer-card', '');
    card.setAttribute('data-composer-session', sessionId);
    const trigger = lab.document.createElement('button');
    trigger.setAttribute('type', 'button');
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-controls', id);
    trigger.setAttribute('title', MODEL_LABEL);
    trigger.textContent = MODEL_LABEL;
    card.appendChild(trigger);
    lab.document.body.appendChild(card);
    const menu = lab.document.createElement('div');
    menu.setAttribute('data-model-menu', '');
    menu.setAttribute('role', 'menu');
    menu.setAttribute('id', id);
    for (const [label, value] of [['Model', MODEL_LABEL], ['Reasoning effort', 'Low']]) {
      const row = lab.document.createElement('button');
      row.setAttribute('type', 'button');
      row.setAttribute('role', 'menuitem');
      row.appendChild(lab.document.createElement('span')).textContent = label;
      const span = lab.document.createElement('span');
      span.textContent = value;
      row.appendChild(span);
      menu.appendChild(row);
    }
    lab.document.body.appendChild(menu);
    conversations[key] = { trigger, menu };
    menuInfo[key] = { button: menu.children[1] };
  }
  const { composerSessionOf, menuTrigger, menuOwner, ownsMenu, findOwnedMenu, findEffortButton, findModelTrigger } = lab.plugin.__test;
  const model = { id: 'model-a', name: MODEL_LABEL };
  const a = conversations.a;
  const b = conversations.b;

  assert.equal(composerSessionOf(a.trigger), 'session-a');
  assert.equal(menuTrigger(a.menu), a.trigger);
  assert.equal(menuOwner(a.menu), 'session-a');
  assert.equal(menuOwner(b.menu), 'session-b');
  assert.equal(ownsMenu(a.menu, 'session-a'), true);
  assert.equal(ownsMenu(a.menu, 'session-b'), false);
  assert.equal(findOwnedMenu('session-a'), a.menu);
  assert.equal(findOwnedMenu('session-b'), b.menu);
  assert.equal(findEffortButton(lab.officialT, undefined, 'session-a'), menuInfo.a.button);
  assert.equal(findEffortButton(lab.officialT, menuInfo.b.button, 'session-a'), null, 'a sidebar row is not the main Studio row');
  assert.equal(findEffortButton(lab.officialT, menuInfo.b.button, 'session-b'), menuInfo.b.button);
  assert.equal(findModelTrigger(model, 'session-a'), a.trigger);
  assert.equal(findModelTrigger({ id: 'model-b', name: MODEL_LABEL }, 'session-b'), b.trigger);
  assert.equal(findModelTrigger({ id: 'other', name: 'Other' }, 'session-b'), null);

  // A warm owner cache must keep the every-frame paint path free of trigger scans.
  const rawQuerySelectorAll = lab.document.querySelectorAll;
  const scans = [];
  lab.document.querySelectorAll = function record(selector) {
    scans.push(selector);
    return rawQuerySelectorAll.call(this, selector);
  };
  try {
    assert.equal(menuOwner(a.menu), 'session-a');
    assert.equal(scans.length, 0, 'warm owner lookup performs no DOM scan');
    assert.equal(findOwnedMenu('session-a'), a.menu);
    assert.deepEqual(scans, ['[data-model-menu][role="menu"]'], 'warm lookup scans menus but not triggers');
  } finally {
    delete lab.document.querySelectorAll;
  }

  // Cached ownership must follow composer changes instead of trusting a stale menu→trigger pair.
  a.trigger.parentNode.setAttribute('data-composer-session', 'session-c');
  assert.equal(menuOwner(a.menu), 'session-c');
  assert.equal(findOwnedMenu('session-a'), null);
  a.trigger.parentNode.setAttribute('data-composer-session', 'session-a');
  assert.equal(menuOwner(a.menu), 'session-a');

  a.trigger.removeAttribute('aria-controls');
  assert.equal(menuOwner(a.menu), null);
  assert.equal(findOwnedMenu('session-a'), null);
  assert.equal(findEffortButton(lab.officialT, menuInfo.a.button, 'session-a'), null, 'ambiguous menu fails closed');
  b.trigger.removeAttribute('aria-controls');
  assert.equal(findOwnedMenu('session-b'), null);
  assert.equal(findEffortButton(lab.officialT, undefined, 'session-b'), null);
});
