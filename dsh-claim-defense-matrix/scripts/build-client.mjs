import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFile(join(root, p), 'utf8')

const [core, kb, deep, evalm, extraction, template] = await Promise.all([
  read('lib/core.js'), read('src/legal-kb.js'), read('src/deep-pipeline.js'), read('src/evaluation.js'),
  read('src/extraction.js'), read('src/client-template.js'),
])

const markers = ['/*__CLAIM_DEFENSE_CORE__*/', '/*__LEGAL_KB__*/', '/*__DEEP_PIPELINE__*/', '/*__EVALUATION__*/', '/*__EXTRACTION__*/']
for (const m of markers) {
  if (!template.includes(m)) throw new Error('client-template.js is missing an injection marker: ' + m)
}
if (!core.includes('__CLAIM_DEFENSE_CORE__')) throw new Error('lib/core.js looks wrong; aborting build')
if (!kb.includes('__CLAIM_DEFENSE_KB__')) throw new Error('src/legal-kb.js looks wrong; aborting build')
if (!deep.includes('__CLAIM_DEFENSE_DEEP__')) throw new Error('src/deep-pipeline.js looks wrong; aborting build')
if (!evalm.includes('__CLAIM_DEFENSE_EVAL__')) throw new Error('src/evaluation.js looks wrong; aborting build')
if (!extraction.includes('extractFromText')) throw new Error('src/extraction.js looks wrong; aborting build')

// 每个模块都以 `(function (root) { ... })(...)` 形式结尾且可能省略分号；
// 内联时用分号包裹，避免相邻 IIFE 被解析成连续调用（ASI 陷阱）。
const wrap = (src) => ';\n' + src + '\n;\n'
let out = template
  .replace('/*__CLAIM_DEFENSE_CORE__*/', () => wrap(core))
  .replace('/*__LEGAL_KB__*/', () => wrap(kb))
  .replace('/*__DEEP_PIPELINE__*/', () => wrap(deep))
  .replace('/*__EVALUATION__*/', () => wrap(evalm))
  .replace('/*__EXTRACTION__*/', () => wrap(extraction))
for (const m of markers) {
  if (out.includes(m)) throw new Error('marker still present after injection (' + m + '); aborting')
}
await writeFile(join(root, 'lib/client.js'), out, 'utf8')
console.log(`built lib/client.js (${(Buffer.byteLength(out) / 1024).toFixed(1)} KiB)`)
