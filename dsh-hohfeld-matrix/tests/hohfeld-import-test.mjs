import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const clientPath = new URL('../lib/client.js', import.meta.url);
const src = fs.readFileSync(clientPath, 'utf8');
let registered = null;
const ctx = {
  window: { __ModuleLoader__: { load(m) { registered = m } } },
  console, setTimeout, clearTimeout, TextDecoder, Uint8Array, ArrayBuffer, DataView, Blob, Response, DecompressionStream,
  fetch: function () { throw new Error('NETWORK FORBIDDEN during local extraction') },
};
vm.runInNewContext(src, ctx);
registered.factory(function () { return {} });
const core = ctx.window.__hohfeldCore;
assert.equal(typeof core.extractFromText, 'function');
assert.equal(typeof core.extractDocxText, 'function');

// 1) TXT extraction: must classify all eight positions without any network/model.
const txt = fs.readFileSync(path.join(here, 'sample-case.txt'), 'utf8');
const ex = core.extractFromText(txt, { fileName: 'sample-case.txt' });
assert.equal(ex.engine, 'local-rule-v1');
assert.ok(ex.facts.length >= 7, 'expected at least 7 extracted relations, got ' + ex.facts.length);
assert.equal(ex.unmatchedTotal, 0);
assert.ok(ex.facts.some(f => f.holder === '甲' && f.kind === 'claimRight' && /返还借款/.test(f.matter)));
assert.ok(ex.facts.some(f => f.holder === '乙' && f.kind === 'duty'));
assert.ok(ex.facts.some(f => f.kind === 'power'));
assert.ok(ex.facts.some(f => f.kind === 'disability'));
assert.ok(ex.facts.some(f => f.kind === 'immunity'));
assert.ok(ex.partyLegend.includes('原告'));
console.log('TXT extraction PASS: ' + ex.facts.length + ' relations');

// 2) The extracted draft is directly fed to analyzeCase and yields a valid matrix.
const a = core.analyzeCase({ title: ex.title, facts: ex.facts });
assert.equal(a.stats.facts, ex.facts.length);
assert.equal(a.stats.conflicts, 0);
assert.equal(a.stats.matters, ex.facts.length);
assert.equal(a.rows.length, 2);
assert.equal(a.rows[0].cells.length, 8);
console.log('Matrix generation PASS: ' + JSON.stringify(a.stats));

// 3) Real .docx: local ZIP + word/document.xml + DecompressionStream inflate-raw.
const docxBuf = fs.readFileSync(path.join(here, 'sample-case.docx'));
const ab = docxBuf.buffer.slice(docxBuf.byteOffset, docxBuf.byteOffset + docxBuf.byteLength);
const docxText = await core.extractDocxText(ab);
assert.ok(docxText.includes('民事起诉状'));
assert.ok(docxText.includes('张三'));
assert.ok(docxText.includes('返还借款'));
assert.ok(docxText.includes('约定2024年12月31日前还清'));
const exDocx = core.extractFromText(docxText, { fileName: 'sample-case.docx' });
assert.equal(exDocx.facts.length, ex.facts.length, 'DOCX and TXT should classify identically');
assert.ok(exDocx.facts.some(f => f.holder === '甲' && f.kind === 'claimRight'));
assert.ok(exDocx.facts.some(f => f.holder === '乙' && f.kind === 'disability'));
console.log('DOCX extraction PASS: ' + docxText.length + ' chars -> ' + exDocx.facts.length + ' relations (same as TXT)');

// 4) File adapter: format dispatch and clean error messages.
const fileDocx = { name: 'sample-case.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', arrayBuffer: async () => ab };
const read = await core.readCaseDocumentFile(fileDocx);
assert.equal(read.format, 'docx');
assert.ok(read.text.includes('民事起诉状'));
const fileTxt = { name: 'sample-case.txt', type: 'text/plain', text: async () => txt };
assert.equal((await core.readCaseDocumentFile(fileTxt)).format, 'txt');
await assert.rejects(() => core.readCaseDocumentFile({ name: 'x.pdf', type: 'application/pdf', text: async () => '' }), /PDF/);
await assert.rejects(() => core.readCaseDocumentFile({ name: 'x.doc', type: 'application/msword', text: async () => '' }), /doc/);
await assert.rejects(() => core.readCaseDocumentFile({ name: 'x.docx', arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }), /太小/);
console.log('File adapter + error handling PASS');

// 5) No network/model call in extraction path.
const extractionSection = src.slice(src.indexOf('本地案例原文识别'), src.indexOf('window.__hohfeldCore'));
assert.ok(!/\bfetch\s*\(/.test(extractionSection), 'extraction section must not call fetch');
assert.ok(!/chat\/completions|api\.deepseek|text\/event-stream|EventSource/.test(extractionSection), 'must not call a model endpoint');
console.log('Zero-token guarantee PASS: local regex/rules + browser inflate only; no fetch/model endpoint in extraction path');
console.log('HOHFELD IMPORT TESTS: PASS');
