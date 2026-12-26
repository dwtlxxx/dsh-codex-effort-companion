import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import {
  apply, Config, createPromptSync, createUltraHandler, isSameOrigin, mountUltraSection, readPromptFile,
  ULTRA_ROUTE, ULTRA_SECTION, PROMPT_FILE, DEFAULT_ULTRA_FLASH_TEXT
} from '../index.js';

const response = () => ({
  status: 0, headers: {}, body: '',
  writeHead(status, headers) { this.status = status; this.headers = headers; },
  end(body) { this.body = body; }
});

const request = (method, body, { url = ULTRA_ROUTE, host = '127.0.0.1:50185', origin = 'http://127.0.0.1:50185' } = {}) => {
  const req = body === undefined ? Readable.from([]) : Readable.from([Buffer.from(JSON.stringify(body))]);
  req.method = method;
  req.url = url;
  req.headers = { host, origin };
  return req;
};

test('the editable prompt file is read verbatim and changes apply on the next read', () => {
  const original = readPromptFile();
  assert.ok(original.includes('unlimited'));
  assert.ok(original.includes('智能体团队'));
  assert.ok(original.includes('不要吝惜Token'));
  assert.equal(original, readPromptFile(PROMPT_FILE));
  const dir = mkdtempSync(join(tmpdir(), 'cxc-prompt-'));
  const file = join(dir, 'prompt.md');
  try {
    writeFileSync(file, '\uFEFF第一版提示词\n', 'utf8');
    assert.equal(readPromptFile(file), '第一版提示词');
    writeFileSync(file, '第二版\n下一轮生效\n', 'utf8');
    assert.equal(readPromptFile(file), '第二版\n下一轮生效');
    writeFileSync(file, '  \n', 'utf8');
    assert.equal(readPromptFile(file), '');
    unlinkSync(file);
    assert.equal(readPromptFile(file), original, 'missing file falls back to the bundled prompt');
  } finally {
    try { rmdirSync(dir); } catch { /* test cleanup */ }
  }
});

test('the prompt section is scoped to enabled sessions and reads the prompt on every assembly', () => {
  const definitions = [];
  const prompt = 'TEST INSTRUCTION';
  const sp = {
    section(definition) { definitions.push(definition); return () => {}; },
    getSectionOrder(name) { assert.equal(name, 'DEPLOYMENT_PERSONA_SUFFIX'); return 42; }
  };
  const sessions = new Set(['session-a']);
  mountUltraSection(sp, sessions, () => prompt);
  assert.equal(definitions.length, 1);
  const section = definitions[0];
  assert.equal(section.name, ULTRA_SECTION);
  assert.equal(section.order, 42);
  assert.equal(section.interpolate, false);
  const count = (id) => section.text({ agent: { session: { id } } });
  assert.equal(count('session-a'), prompt);
  assert.equal(count('session-b'), '');
  assert.equal(section.text({}), '');
  sessions.add('session-b');
  assert.equal(count('session-b'), prompt);
  sessions.delete('session-a');
  assert.equal(count('session-a'), '');
});

test('official plugin Config exposes volatile prompt and Ultra-effect fields', () => {
  assert.equal(typeof Config, 'function');
  assert.deepEqual(Object.keys(Config.dict).sort(), ['prompt', 'ultraFlash', 'ultraFlashText']);
  for (const key of ['prompt', 'ultraFlash', 'ultraFlashText']) assert.equal(Config.dict[key].meta.volatile, true);
  assert.equal(Config.dict.ultraFlash.meta.default, true);
  assert.equal(Config.dict.ultraFlashText.meta.default, DEFAULT_ULTRA_FLASH_TEXT);
  assert.match(Config.dict.prompt.meta.description, /ultra-prompt\.md/);
});

test('plugin-page Config and ultra-prompt.md stay mirrored in both directions', () => {
  let file = 'original file';
  let currentConfig = 'original file';
  const writes = [], pushes = [];
  const sync = createPromptSync({ prompt: { get: () => currentConfig } }, {
    read: () => file,
    write: text => { file = text; writes.push(text); },
    pushConfig: async text => { pushes.push(text); currentConfig = text; }
  });
  assert.equal(sync.read(), 'original file');
  currentConfig = 'edited on plugin page';
  assert.equal(sync.read(), 'edited on plugin page');
  assert.equal(file, 'edited on plugin page');
  assert.deepEqual(writes, ['edited on plugin page']);
  file = 'edited in markdown';
  assert.equal(sync.read(), 'edited in markdown');
  assert.deepEqual(pushes, ['edited in markdown']);
  assert.equal(sync.read(), 'edited in markdown');
  currentConfig = '';
  assert.equal(sync.read(), '');
  assert.equal(file, '');
});

test('a rejected file→Config mirror is handled and retried without unhandled rejection', async () => {
  let file = 'initial';
  let currentConfig = 'initial';
  let attempts = 0;
  let reject = true;
  const unhandled = [];
  const onUnhandled = reason => { unhandled.push(reason); };
  process.on('unhandledRejection', onUnhandled);
  try {
    const sync = createPromptSync({ prompt: { get: () => currentConfig } }, {
      read: () => file,
      write: text => { file = text; },
      pushConfig: async text => {
        attempts += 1;
        if (reject) throw new Error('settings mutate failed');
        currentConfig = text;
      }
    });
    assert.equal(sync.read(), 'initial');
    file = 'from file';
    assert.equal(sync.read(), 'from file');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(attempts, 1);
    assert.equal(currentConfig, 'initial');
    reject = false;
    assert.equal(sync.read(), 'from file', 'failed mirror is retried on the next read');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(attempts, 2);
    assert.equal(currentConfig, 'from file');
    assert.equal(sync.read(), 'from file');
    assert.equal(attempts, 2, 'settled mirror does not repeat the write');
    assert.deepEqual(unhandled, []);
  } finally {
    process.removeListener('unhandledRejection', onUnhandled);
  }
});

test('only same-origin loopback callers can change the Ultra flag; probe reports real prompt membership', async () => {
  assert.equal(isSameOrigin({ headers: { host: '127.0.0.1:50185', origin: 'http://127.0.0.1:50185' } }), true);
  assert.equal(isSameOrigin({ headers: { host: '127.0.0.1:50185', origin: 'dsh-app://harness' } }), true);
  assert.equal(isSameOrigin({ headers: { host: '127.0.0.1:50185', origin: 'https://evil.example' } }), false);
  assert.equal(isSameOrigin({ headers: { host: 'evil.example:50185', origin: 'http://evil.example:50185' } }), false);

  const sessions = new Set();
  const agents = new Map([['session-a', { session: { id: 'session-a' } }]]);
  const sp = {
    async assemble({ agent }) {
      const text = sessions.has(agent.session.id) ? 'TEST INSTRUCTION' : '';
      return { sections: [{ name: ULTRA_SECTION, text }] };
    }
  };
  const handler = createUltraHandler(sessions, {
    readPrompt: () => 'TEST INSTRUCTION',
    readSettings: () => ({ ultraFlash: true, ultraFlashText: '自定义闪光' }),
    systemPrompt: () => sp,
    agentFor: id => agents.get(id) || null
  });

  const blocked = response();
  await handler(request('POST', { sessionId: 'session-a', ultra: true }, { origin: 'https://evil.example' }), blocked);
  assert.equal(blocked.status, 403);
  assert.equal(sessions.has('session-a'), false);

  const on = response();
  await handler(request('POST', { sessionId: 'session-a', ultra: true }), on);
  assert.equal(on.status, 200);
  assert.equal(sessions.has('session-a'), true);
  const state = JSON.parse(on.body);
  assert.equal(state.ultra, true);
  const listing = response();
  await handler(request('GET'), listing);
  assert.equal(JSON.parse(listing.body).ultraFlash, true);
  assert.equal(JSON.parse(listing.body).ultraFlashText, '自定义闪光');

  const probeOn = response();
  await handler(request('GET', undefined, { url: ULTRA_ROUTE + '?probe=session-a' }), probeOn);
  assert.deepEqual(JSON.parse(probeOn.body).probe, { sectionPresent: true, sectionLength: 16, instructionInPrompt: true });

  const off = response();
  await handler(request('POST', { sessionId: 'session-a', ultra: false }), off);
  assert.equal(off.status, 200);
  assert.equal(sessions.has('session-a'), false);
  const probeOff = response();
  await handler(request('GET', undefined, { url: ULTRA_ROUTE + '?probe=session-a' }), probeOff);
  assert.deepEqual(JSON.parse(probeOff.body).probe, { sectionPresent: true, sectionLength: 0, instructionInPrompt: false });
});

test('apply mounts both optional host hooks without requiring config or a network dependency', () => {
  const sections = [];
  let route = null;
  let effects = 0;
  const ctx = {
    inject(services, callback) {
      assert.equal(services.length, 1);
      if (services[0] === 'systemPrompt') {
        callback({
          systemPrompt: { section(definition) { sections.push(definition); return () => {}; }, getSectionOrder() { return 1; } },
          effect(fn) { effects += 1; return fn(); }
        });
      } else if (services[0] === 'webServer') {
        callback({
          webServer: { register(value) { route = value; return () => {}; } },
          effect(fn) { effects += 1; return fn(); }
        });
      }
    }
  };
  apply(ctx);
  assert.equal(sections.length, 1);
  assert.equal(sections[0].name, ULTRA_SECTION);
  assert.equal(route.kind, 'exact');
  assert.equal(route.path, ULTRA_ROUTE);
  assert.equal(typeof route.handler, 'function');
  assert.equal(typeof effects, 'number');
});
