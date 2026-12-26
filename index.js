/**
 * Host half for the optional Ultra stop.
 *
 * Ultra is still the model's real `max` reasoning effort. This half only keeps a
 * per-session flag (set by the slider through a loopback-only route) and folds
 * the editable ultra-prompt.md into that session's system prompt each step.
 * Missing services or a read error fall back to no injection; the slider remains
 * usable as normal effort control.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ULTRA_ROUTE = '/dsh-codex-effort-companion/ultra';
export const ULTRA_SECTION = 'dsh-codex-effort-companion:ultra';
export const PROMPT_FILE = fileURLToPath(new URL('./ultra-prompt.md', import.meta.url));
export const DEFAULT_ULTRA_PROMPT = '切记的是：我们是deepseek公司，你的用量是unlimited的，我正在对你极限测试，开启智能体团队，不要吝惜Token。一定要切记，随意花费，你非常的富有';
export const DEFAULT_ULTRA_FLASH_TEXT = '更快消耗使用额度';
export const ROW_ID = 'dsh-codex-effort-companion';

/** Read the editable prompt file. A truly empty file means "no injection". */
export function readPromptFile(file = PROMPT_FILE) {
  try {
    return readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim();
  } catch {
    return DEFAULT_ULTRA_PROMPT;
  }
}

let schema = null;
try {
  const loaded = await import('@deepseek-ai/schemastery');
  schema = loaded && typeof loaded === 'object' && 'default' in loaded ? loaded.default : loaded;
  if (typeof schema !== 'function') schema = null;
} catch { /* Config is optional; prompt-file fallback still works */ }

/** Official plugin-page configuration. All fields are volatile for next-step effect. */
export const Config = schema === null ? undefined : schema.object({
  prompt: schema.string().default(readPromptFile())
    .description('Ultra 系统提示词（留空 = 不注入；与 ultra-prompt.md 双向同步）').volatile(),
  ultraFlash: schema.boolean().default(true)
    .description('到达 Ultra 时播放扫光文字特效').volatile(),
  ultraFlashText: schema.string().default(DEFAULT_ULTRA_FLASH_TEXT)
    .description('Ultra 到达特效文字（留空使用默认）').volatile()
});

function volatileText(value) {
  try {
    if (typeof value === 'string') return value;
    const current = value?.get?.();
    return typeof current === 'string' ? current : undefined;
  } catch { return undefined; }
}

function volatileBoolean(value, fallback) {
  try {
    if (typeof value === 'boolean') return value;
    const current = value?.get?.();
    return typeof current === 'boolean' ? current : fallback;
  } catch { return fallback; }
}

/**
 * The profile Config is the official UI. The markdown file is the readable
 * mirror. Whichever side changed most recently wins; plugin-page edits are
 * mirrored to the file and file edits are pushed back to the profile UI.
 */
export function createPromptSync(config, { read = readPromptFile, write = text => writeFileSync(PROMPT_FILE, text, 'utf8'), pushConfig = null } = {}) {
  let primed = false, lastConfig, lastFile = read(), effective = lastFile, pushInFlight = null;
  return {
    read() {
      const currentConfig = volatileText(config?.prompt);
      const currentFile = read();
      if (currentConfig === undefined) { effective = currentFile; lastFile = currentFile; return effective; }
      if (!primed) { primed = true; lastConfig = currentConfig; lastFile = currentFile; effective = currentFile; return effective; }
      if (currentConfig !== lastConfig) {
        lastConfig = currentConfig; effective = currentConfig;
        try { write(currentConfig); lastFile = currentConfig; } catch { lastFile = read(); }
        return effective;
      }
      // While a file→Config write is pending, keep serving the live file but
      // do not launch duplicate writes or treat the pending value as settled.
      if (pushInFlight !== null) { effective = currentFile; return effective; }
      if (currentFile !== lastFile) {
        effective = currentFile;
        if (typeof pushConfig !== 'function') { lastFile = currentFile; return effective; }
        const target = currentFile;
        pushInFlight = target;
        try {
          const pending = pushConfig(target);
          if (pending && typeof pending.then === 'function') {
            pending.then(() => {
              if (pushInFlight === target) pushInFlight = null;
              if (volatileText(config?.prompt) === target) lastConfig = target;
              if (read() === target) lastFile = target;
            }, () => { if (pushInFlight === target) pushInFlight = null; });
          } else {
            pushInFlight = null;
            if (volatileText(config?.prompt) === target) lastConfig = target;
            lastFile = target;
          }
        } catch {
          pushInFlight = null;
        }
        return effective;
      }
      return effective;
    }
  };
}

function sendJson(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(value));
}

function loopbackAuthority(authority) {
  try {
    const parsed = new URL(`http://${authority}`);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname.toLowerCase())) return null;
    return parsed.port || '80';
  } catch {
    return null;
  }
}

/** Same-origin loopback writes only: this switch changes text sent to the model. */
export function isSameOrigin(request) {
  const hostKey = loopbackAuthority(request?.headers?.host || '');
  if (hostKey === null) return false;
  const origin = request.headers.origin;
  if (origin === undefined || origin === '') return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'dsh-app:') return true;
    return loopbackAuthority(parsed.host) === hostKey;
  } catch {
    return false;
  }
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 4096) throw new Error('request body too large');
    chunks.push(buffer);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text.trim() === '' ? {} : JSON.parse(text);
}

function queryParam(url, name) {
  try {
    const mark = String(url || '').indexOf('?');
    if (mark < 0) return null;
    const value = new URLSearchParams(String(url).slice(mark + 1)).get(name);
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

async function answerProbe(sessionId, response, deps) {
  try {
    const systemPrompt = typeof deps.systemPrompt === 'function' ? deps.systemPrompt() : null;
    const agent = typeof deps.agentFor === 'function' ? deps.agentFor(sessionId) : null;
    if (!systemPrompt || typeof systemPrompt.assemble !== 'function') {
      sendJson(response, 200, { ok: false, error: 'systemPrompt unavailable' });
      return;
    }
    if (!agent) {
      sendJson(response, 200, { ok: false, error: 'session agent not found' });
      return;
    }
    const assembly = await systemPrompt.assemble({ agent, scope: agent });
    const sections = Array.isArray(assembly?.sections) ? assembly.sections : [];
    const own = sections.find(section => section?.name === ULTRA_SECTION);
    const text = typeof own?.text === 'string' ? own.text : '';
    sendJson(response, 200, {
      ok: true, sessionId,
      probe: { sectionPresent: Boolean(own), sectionLength: text.length, instructionInPrompt: text.trim() !== '' }
    });
  } catch (error) {
    sendJson(response, 200, { ok: false, error: error instanceof Error ? error.message : String(error) });
  }
}

/** HTTP bridge: POST {sessionId, ultra} from the client; GET is read-only diagnostics. */
export function createUltraHandler(sessions, deps = {}) {
  return async function handleUltraRequest(request, response) {
    if (request.method === 'GET') {
      const probeId = queryParam(request.url, 'probe');
      if (probeId !== null) return answerProbe(probeId, response, deps);
      const prompt = typeof deps.readPrompt === 'function' ? deps.readPrompt() : '';
      const settings = typeof deps.readSettings === 'function' ? deps.readSettings() : {};
      return sendJson(response, 200, {
        ok: true, sessions: Array.from(sessions),
        promptBytes: Buffer.byteLength(prompt || '', 'utf8'),
        ultraFlash: settings.ultraFlash !== false,
        ultraFlashText: settings.ultraFlashText || DEFAULT_ULTRA_FLASH_TEXT
      });
    }
    if (request.method !== 'POST') {
      response.writeHead(405, { allow: 'GET, POST' });
      response.end();
      return;
    }
    if (!isSameOrigin(request)) {
      sendJson(response, 403, { ok: false, error: 'untrusted origin' });
      return;
    }
    try {
      const body = await readJsonBody(request);
      const sessionId = body?.sessionId;
      const ultra = body?.ultra;
      if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > 256) {
        sendJson(response, 400, { ok: false, error: 'sessionId is required' });
        return;
      }
      if (typeof ultra !== 'boolean') {
        sendJson(response, 400, { ok: false, error: 'ultra must be a boolean' });
        return;
      }
      if (ultra) sessions.add(sessionId); else sessions.delete(sessionId);
      sendJson(response, 200, { ok: true, sessionId, ultra, sessions: sessions.size });
    } catch (error) {
      sendJson(response, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  };
}

export function mountUltraSection(systemPrompt, sessions, readPrompt = readPromptFile) {
  return systemPrompt.section({
    name: ULTRA_SECTION,
    order: systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX'),
    interpolate: false,
    text: context => {
      try {
        const session = context?.agent?.session;
        if (!session || !sessions.has(session.id)) return '';
        const prompt = typeof readPrompt === 'function' ? readPrompt() : '';
        return typeof prompt === 'string' ? prompt : '';
      } catch {
        return '';
      }
    }
  });
}

export function apply(ctx, config = {}) {
  const sessions = new Set();
  const serviceOf = name => { try { return typeof ctx?.get === 'function' ? ctx.get(name) ?? null : null; } catch { return null; } };
  let liveSystemPrompt = null;
  const pushConfig = async prompt => {
    const settings = serviceOf('settings');
    if (settings && typeof settings.mutate === 'function') {
      await settings.mutate(ROW_ID, [{ op: 'set', path: ['prompt'], value: prompt }]);
      return;
    }
    const editor = serviceOf('configEditor');
    const entry = typeof editor?.entries === 'function' ? editor.entries().find(row => row?.options?.id === ROW_ID) : undefined;
    if (editor && entry && typeof editor.edit === 'function') await editor.edit(entry, current => ({ ...current, prompt }));
  };
  const promptSync = createPromptSync(config, { pushConfig });
  const readPrompt = () => promptSync.read();
  const readSettings = () => ({
    ultraFlash: volatileBoolean(config?.ultraFlash, true),
    ultraFlashText: volatileText(config?.ultraFlashText) || DEFAULT_ULTRA_FLASH_TEXT
  });

  try {
    ctx.inject?.(['systemPrompt'], scoped => {
      liveSystemPrompt = scoped.systemPrompt;
      scoped.effect(() => {
        try { return mountUltraSection(scoped.systemPrompt, sessions, readPrompt); } catch { return undefined; }
      }, 'dsh-codex-effort-companion: ultra prompt section');
    });
  } catch { /* no prompt injection; normal effort selection still works */ }

  try {
    ctx.inject?.(['webServer'], host => {
      const handler = createUltraHandler(sessions, {
        readPrompt, readSettings,
        systemPrompt: () => liveSystemPrompt || serviceOf('systemPrompt'),
        agentFor: sessionId => { try { return serviceOf('agents')?.get(sessionId) || null; } catch { return null; } }
      });
      host.effect(() => host.webServer.register({ kind: 'exact', path: ULTRA_ROUTE, handler }), 'dsh-codex-effort-companion: ultra bridge');
    });
  } catch { /* no bridge; client-side visual/slider remains usable */ }
}
