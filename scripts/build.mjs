/**
 * Zero-dependency inline build: readable src/client.js + src/core.js +
 * src/ultra.js + src/styles.css -> the single self-contained client.js.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const marker = "'__CXC_INLINE_CSS__'";
const coreMarker = '/* __CXC_CORE_JS__ */';
const ultraMarker = '/* __CXC_ULTRA_JS__ */';

const source = await readFile(join(root, 'src', 'client.js'), 'utf8');
const cssSource = await readFile(join(root, 'src', 'styles.css'), 'utf8');
const coreSource = await readFile(join(root, 'src', 'core.js'), 'utf8');
const ultraSource = await readFile(join(root, 'src', 'ultra.js'), 'utf8');
if (!source.includes(marker)) throw new Error('src/client.js is missing the CSS build marker');
if ((source.match(/__CXC_INLINE_CSS__/g) || []).length !== 1) throw new Error('expected exactly one CSS build marker');
if (!source.includes(ultraMarker)) throw new Error('src/client.js is missing the Ultra build marker');
if ((source.match(/__CXC_ULTRA_JS__/g) || []).length !== 1) throw new Error('expected exactly one Ultra build marker');
if (!source.includes(coreMarker)) throw new Error('src/client.js is missing the core build marker');
if ((source.match(/__CXC_CORE_JS__/g) || []).length !== 1) throw new Error('expected exactly one core build marker');

// Keep source maps of intent simple: the published artifact only needs CSS as
// one string. Comments and layout whitespace are removed; quoted values survive.
const css = cssSource
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};])\s*/g, '$1')
  .trim();

let artifact = source
  .replace(coreMarker, coreSource.trim())
  .replace(ultraMarker, ultraSource.trim())
  .replace(marker, JSON.stringify(css));
if (!artifact.startsWith('/**')) artifact = `/* Generated from src/client.js + src/core.js + src/ultra.js + src/styles.css by scripts/build.mjs. */\n${artifact}`;
const target = join(root, 'client.js');
if (process.argv.includes('--check')) {
  const existing = await readFile(target, 'utf8');
  if (existing !== artifact) {
    console.error('client.js is stale; run node scripts/build.mjs');
    process.exit(1);
  }
  console.log(`client.js is in sync (${Buffer.byteLength(artifact, 'utf8')} bytes, ${artifact.split('\n').length} lines)`);
} else {
  await writeFile(target, artifact, 'utf8');
  console.log(`built client.js (${Buffer.byteLength(artifact, 'utf8')} bytes, ${artifact.split('\n').length} lines)`);
}
