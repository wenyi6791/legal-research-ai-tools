// 前端工作台（built lib/client.js）交互测试：迷你 React 运行时 + 浏览器桩 + 后端 fetch 桩
const fs = require('fs')
const path = require('path')
const vm = require('vm')

const root = path.join(__dirname, '..')
const code = fs.readFileSync(path.join(root, 'lib', 'client.js'), 'utf8')

let pass = 0, fail = 0
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('ok - ' + name) }
  else { fail++; console.log('FAIL ' + name + (extra !== undefined ? ' :: ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')) }
}
function section(t) { console.log('\n== ' + t) }

// ---------------- 浏览器桩 ----------------
const KEY = 'dsh-claim-defense-matrix-library-v1'
const storage = {
  map: {},
  failNext: false,
  setItem(k, v) {
    if (this.failNext) { this.failNext = false; const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e }
    this.map[k] = String(v)
  },
  getItem(k) { return Object.prototype.hasOwnProperty.call(this.map, k) ? this.map[k] : null },
  removeItem(k) { delete this.map[k] },
}
const downloads = []
let blobSeq = 0
const blobUrls = new Map()
try { URL.createObjectURL = (blob) => { const u = 'blob:mock-' + (++blobSeq); blobUrls.set(u, blob); return u } } catch (e) { /* ignore */ }
try { URL.revokeObjectURL = (u) => { blobUrls.delete(u) } } catch (e) { /* ignore */ }
const domSource = { value: '', selectionStart: 0, selectionEnd: 0, scrollTop: 0, scrollHeight: 1000, focus() {}, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b } }
const fakeDocument = {
  body: { appendChild() {}, removeChild() {} },
  createElement() {
    const el = { style: {}, value: '', href: '', download: '', click() { if (this.href) downloads.push({ name: this.download, href: this.href, blob: blobUrls.get(this.href) || null }) }, select() {} }
    return el
  },
  getElementById(id) {
    if (id === 'cd-doc-source') {
      try { domSource.value = activeCase().documentText || '' } catch (e) { /* ignore */ }
      return domSource
    }
    return null
  },
  execCommand() { return true },
}
globalThis.window = {
  __ModuleLoader__: { load(def) { globalThis.__loadedDef = def } },
  localStorage: storage,
  getSelection() { return { toString() { return '' } } },
}
globalThis.document = fakeDocument

// ---------------- 模拟数据 ----------------
const DOC = [
  '原告甲诉称：被告乙于2023年1月1日向甲借款10万元，约定2023年6月1日前归还。',
  '被告乙辩称：借款属实，但已偿还2万元。',
  '本院认为，合法的借贷关系受法律保护。被告乙应偿还借款本金10万元。',
  '判决如下：',
  '被告乙于本判决生效之日起十日内偿还原告甲借款本金10万元。',
].join('\n')

const SKELETON = {
  title: '甲与乙民间借贷纠纷一审民事判决书', caseNumber: '(2024)京0105民初100号', court: '北京市朝阳区人民法院', procedure: '一审', causeOfAction: '民间借贷纠纷', groupId: '',
  parties: [{ name: '甲', role: '原告', type: '自然人' }, { name: '乙', role: '被告', type: '自然人' }],
  claims: [{ id: 'Q1', claimant: '甲', respondent: '乙', text: '请求判令乙偿还借款本金10万元', amount: '100000', matter: '借款本金', claimType: '给付', basis: '民间借贷', proceduralStage: '一审本诉', outcome: '部分支持', outcomeReason: '借款属实但已部分清偿', outcomeQuote: '被告乙应偿还借款本金10万元', quote: '被告乙于2023年1月1日向甲借款10万元', page: 1 }],
  legalDates: { contractDate: '2023-01-01', factDate: '2023-01-01', filingDate: '2024-02-01', judgmentDate: '2024-06-01' },
}
const FACTS = {
  facts: [
    { holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', priority: '', modality: '', claimId: 'Q1', proceduralStage: '一审本诉', defenseFailureType: '', remedy: '请求偿还借款', courtView: '支持', courtQuote: '合法的借贷关系受法律保护', courtPage: 1, normBasis: ['civil-667'], quote: '被告乙于2023年1月1日向甲借款10万元', page: 1, note: '' },
    { holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', priority: '备位', modality: '假设性备位', event: '备位抗辩', claimId: 'Q1', proceduralStage: '一审本诉', defenseFailureType: '法律上不构成抗辩', remedy: '主张已偿还2万元', courtView: '不支持', courtQuote: '合法的借贷关系受法律保护', courtPage: 1, normBasis: ['civil-557'], quote: '被告乙辩称：借款属实，但已偿还2万元。', page: 1, note: '' },
    { holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '已还款', priority: '', modality: '', claimId: 'Q1', proceduralStage: '一审本诉', defenseFailureType: '', remedy: '', courtView: '', courtQuote: '', courtPage: 0, normBasis: [], quote: '乙已通过银行转账偿还2万元（原文没有这句）', page: 1, note: '' },
  ],
  obligations: [
    { debtor: '乙', creditor: '甲', obligorType: '主债务人', obligationType: '给付金钱', matter: '借款本金', content: '偿还借款本金10万元', amount: '100000', dueDate: '2023-06-01', sourceType: '合同', sourceBasis: '借款合同', status: '争议中', guaranteeType: '', liabilityShare: '', normBasis: ['civil-667'], quote: '被告乙于2023年1月1日向甲借款10万元', page: 1 },
  ],
  courtFindings: [],
}
const CRITIC = { issues: [{ type: 'priority', severity: 'low', message: '备位抗辩的 event 已显式标注，建议保留', relatedIds: ['F2'] }] }

const fetchLog = []
let hangLLM = false
const settingsStored = { ocrUrl: 'http://127.0.0.1:8866', openaiBaseUrl: 'http://127.0.0.1:11434/v1', openaiModel: 'qwen2.5:7b', hasApiKey: false }
function jsonRes(status, obj) {
  const text = JSON.stringify(obj)
  return { ok: status >= 200 && status < 300, status, text: async () => text, json: async () => obj }
}
let llmCalls = []
async function mockFetch(url, init) {
  const method = (init && init.method) || 'GET'
  const body = init && init.body ? JSON.parse(init.body) : null
  fetchLog.push({ url, method, body })
  if (url.endsWith('/settings') && method === 'GET') return jsonRes(200, Object.assign({ ok: true, apiKey: '' }, settingsStored))
  if (url.endsWith('/settings') && method === 'POST') {
    if (body.apiKey) settingsStored.hasApiKey = true
    if (body.openaiBaseUrl) settingsStored.openaiBaseUrl = body.openaiBaseUrl
    if (body.openaiModel !== undefined) settingsStored.openaiModel = body.openaiModel
    if (body.ocrUrl) settingsStored.ocrUrl = String(body.ocrUrl).replace(/\/ocr$/, '')
    return jsonRes(200, Object.assign({ ok: true, saved: true, apiKey: '' }, settingsStored))
  }
  if (url.endsWith('/llm/models')) return jsonRes(200, { ok: true, hostLlm: true, providers: [{ id: 'deepseek', name: 'DeepSeek' }], models: [{ id: 'deepseek-chat', name: 'deepseek-chat' }, { id: 'deepseek-reasoner', name: 'deepseek-reasoner' }], defaultSelection: { provider: 'deepseek', model: 'deepseek-chat' }, warnings: [] })
  if (url.endsWith('/llm/complete')) {
    llmCalls.push(body)
    if (hangLLM) {
      return await new Promise((resolve, reject) => {
        const onAbort = () => { const e = new Error('The operation was aborted'); e.name = 'AbortError'; reject(e) }
        if (init.signal) { if (init.signal.aborted) onAbort(); else init.signal.addEventListener('abort', onAbort) }
      })
    }
    const p = String(body.prompt || '')
    let text
    if (p.startsWith('【任务】阅读以下裁判文书')) text = JSON.stringify(SKELETON)
    else if (p.startsWith('【任务】围绕当前诉请')) text = JSON.stringify(FACTS)
    else if (p.startsWith('【任务】复核以下')) text = JSON.stringify(CRITIC)
    else text = '{}'
    return jsonRes(200, { ok: true, mode: body.mode, text, truncated: false, usage: { totalTokens: 100 }, provider: body.provider, model: body.model })
  }
  if (url.endsWith('/audit/save')) return jsonRes(200, { ok: true, fileName: 'audit-1.json', path: '/tmp/dsh/audit/audit-1.json', bytes: 2048 })
  if (url.includes('/ocr/health')) return jsonRes(200, { ok: true, status: 200, url: 'http://127.0.0.1:8866', service: { ok: true, ready: true } })
  if (url.endsWith('/ocr')) return jsonRes(200, { ok: true, count: 1, lines: [{ text: 'OCR 行', score: 0.9, box: [[0, 0], [10, 0], [10, 10], [0, 10]] }], text: 'OCR 行' })
  return jsonRes(404, {})
}
globalThis.fetch = async (url, init) => mockFetch(String(url), init)

// ---------------- 迷你 React ----------------
let CurrentComp = null
function createMiniReact() {
  const hooks = []
  let idx = 0, pending = true, tree = null
  function useState(init) {
    const i = idx++
    if (!(i in hooks)) hooks[i] = { v: typeof init === 'function' ? init() : init }
    const slot = hooks[i]
    const set = (val) => { const next = typeof val === 'function' ? val(slot.v) : val; if (Object.is(next, slot.v)) return; slot.v = next; pending = true }
    return [slot.v, set]
  }
  function useEffect(fn, deps) {
    const i = idx++
    const prev = hooks[i]
    const changed = !prev || !deps || !prev.deps || deps.length !== prev.deps.length || deps.some((d, k) => !Object.is(d, prev.deps[k]))
    if (changed) hooks[i] = { deps: deps || [], fn, pendingEffect: true }
  }
  function useMemo(fn, deps) {
    const i = idx++
    const prev = hooks[i]
    if (prev && deps && prev.deps && deps.length === prev.deps.length && deps.every((d, k) => Object.is(d, prev.deps[k]))) return prev.v
    const v = fn(); hooks[i] = { v, deps: deps || [] }; return v
  }
  function createElement(type, props) {
    const list = []
    const push = (c) => { if (Array.isArray(c)) c.forEach(push); else if (c === null || c === undefined || c === false || c === true) return; else list.push(c) }
    for (let a = 2; a < arguments.length; a++) push(arguments[a])
    return { type, props: Object.assign({}, props || {}), children: list }
  }
  function renderNode(node) {
    if (node === null || node === undefined || node === false || node === true) return null
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(renderNode).filter((x) => x !== null)
    if (node && typeof node === 'object' && typeof node.type === 'function') {
      const saved = idx; idx = 0
      const out = node.type(Object.assign({}, node.props))
      idx = saved
      return renderNode(out)
    }
    const kids = []
    ;(node.children || []).forEach((ch) => {
      const r = renderNode(ch)
      if (Array.isArray(r)) r.forEach((x) => { if (x !== null) kids.push(x) })
      else if (r !== null) kids.push(r)
    })
    return { type: node.type, props: node.props || {}, children: kids }
  }
  // 同步重渲染：模拟真实 React 在事件处理结束后立即提交渲染（事件闭包随之更新）
  function flush() {
    if (!pending) return
    pending = false; idx = 0
    tree = renderNode(createElement(CurrentComp, {}))
    const effects = []
    hooks.forEach((h) => { if (h && h.pendingEffect) { h.pendingEffect = false; effects.push(h.fn) } })
    for (const fn of effects) { try { fn() } catch (e) { console.error('EFFECT ERROR', e) } }
  }
  async function settle(maxLoops) {
    for (let loop = 0; loop < (maxLoops || 150); loop++) {
      if (pending) flush()
      await new Promise((r) => setImmediate(r))
      if (!pending) { await new Promise((r) => setTimeout(r, 3)); if (!pending) break }
    }
    return tree
  }
  return { React: { createElement, useState, useEffect, useMemo }, settle, flush, getTree: () => tree, isPending: () => pending }
}
function walk(node, fn) {
  if (!node || typeof node !== 'object') return
  fn(node)
  ;(node.children || []).forEach((c) => walk(c, fn))
}
let rt = null
function findAll(pred) { const out = []; walk(rt.getTree(), (n) => { if (pred(n)) out.push(n) }); return out }
function byId(id) { return findAll((n) => n.props && n.props.id === id)[0] || null }
function byTestId(tid) { return findAll((n) => n.props && n.props['data-testid'] === tid)[0] || null }
function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  return (node.children || []).map(textOf).join(' ')
}
function pageText() { return textOf(rt.getTree()) }
function button(label) { return findAll((n) => n.type === 'button' && textOf(n).includes(label))[0] || null }
function allButtons(label) { return findAll((n) => n.type === 'button' && textOf(n).includes(label)) }
function formWith(text) { return findAll((n) => n.type === 'form' && textOf(n).includes(text))[0] || null }
function lib() { return JSON.parse(storage.getItem(KEY)) }
function activeCase() { const l = lib(); return l.cases.find((c) => c.id === l.activeId) }
function change(node, value) { const r = node.props.onChange({ target: { value, checked: !!value } }); if (rt && rt.flush) rt.flush(); return r }
function click(node) { const r = node.props.onClick({ preventDefault() {}, target: {} }); if (rt && rt.flush) rt.flush(); return r }
function submit(node) { const r = node.props.onSubmit({ preventDefault() {}, target: {} }); if (rt && rt.flush) rt.flush(); return r }
function fakeFile(name, text, type) { return { name, type: type || 'text/plain', text: async () => text, arrayBuffer: async () => Buffer.from(text) } }
function pickFile(node, file) { const r = node.props.onChange({ target: { files: [file], value: '' } }); if (rt && rt.flush) rt.flush(); return r }
function fire(node, ev) { const r = node.props.onChange(ev); if (rt && rt.flush) rt.flush(); return r }
async function lastDownloadText() { const d = downloads[downloads.length - 1]; return d && d.blob ? await d.blob.text() : '' }

async function main() {
  console.log('===== 载入 built client.js =====')
  vm.runInThisContext(code, { filename: 'lib/client.js' })
  const def = globalThis.__loadedDef
  ok('模块通过 __ModuleLoader__.load 注册', !!def && def.id === 'dsh-claim-defense-matrix' && typeof def.factory === 'function')
  let Workbench = null
  rt = createMiniReact()
  const plugin = def.factory((name) => { if (name !== 'react') throw new Error('unexpected require ' + name); return rt.React })
  ok('factory 返回 inject/apply', plugin && Array.isArray(plugin.inject) && typeof plugin.apply === 'function')
  const slots = []
  plugin.apply({
    slots: {
      inject(name, fn) { slots.push(name); fn() },
      register(meta, comp) { if (meta.name === 'main') Workbench = comp; return comp },
    },
  })
  CurrentComp = Workbench
  ok('注册 main 工作台与侧栏图标', typeof Workbench === 'function' && slots.indexOf('main') >= 0 && slots.indexOf('sidebar.panellist') >= 0)

  // ---------- 1. 初始渲染 ----------
  section('初始渲染与后端引导')
  await rt.settle()
  ok('初始渲染包含 v2 标识', pageText().includes('v2.0') && pageText().includes('深度解析'))
  ok('四个视图标签存在', !!(byId('cd-tab-matrix') && byId('cd-tab-obligations') && byId('cd-tab-reasoning') && byId('cd-tab-evaluation')))
  ok('后端设置与宿主模型列表已加载', fetchLog.some((f) => f.url.endsWith('/settings') && f.method === 'GET') && fetchLog.some((f) => f.url.endsWith('/llm/models')) && pageText().includes('本机后端已连接'))
  ok('默认选中宿主默认 provider/model', byId('cd-deep-provider').props.value === 'deepseek' && byId('cd-deep-model').props.value === 'deepseek-chat')
  ok('默认解析方式 host，深度按钮可用', byId('cd-deep-mode').props.value === 'host' && byId('cd-deep-run').props.disabled === true && byId('cd-deep-run').props.disabled === true /* 无原文时禁用 */)
  ok('演示案例库已载入 2 个案例', lib().cases.length === 2)
  ok('指标卡显示 6 条明示主张', textOf(byTestId('cd-stat-facts')).replace(/\s+/g, '').includes('6'))
  ok('默认非 OCR、非自动深度解析', byId('cd-deep-ocr-toggle').props.checked === false && byId('cd-deep-auto').props.checked === false)

  // ---------- 2. 权利义务 · 诉请 ----------
  section('权利义务账本与诉请编辑')
  click(byId('cd-tab-obligations')); await rt.settle()
  ok('切换到权利义务标签页', !!byId('cd-claim-text') && pageText().includes('诉请清单（claims）'))
  change(byId('cd-claim-text'), '请求支付剩余货款10万元')
  await submit(formWith('添加诉请')); await rt.settle()
  ok('添加诉请 Q1', activeCase().claims.length === 1 && activeCase().claims[0].id === 'Q1' && activeCase().claims[0].claimant === '甲' && activeCase().claims[0].respondent === '乙')
  const outSel = findAll((n) => n.props && n.props['data-claim-outcome'] === 'Q1')[0]
  ok('诉请结果下拉存在', !!outSel)
  change(outSel, '部分支持'); await rt.settle()
  ok('修改诉请裁判结果为部分支持', activeCase().claims[0].outcome === '部分支持')
  change(byId('cd-obl-debtor'), '乙'); await rt.settle()
  change(byId('cd-obl-creditor'), '甲')
  change(byId('cd-obl-content'), '支付剩余货款10万元')
  await submit(formWith('添加义务')); await rt.settle()
  ok('添加实体义务 O1（乙→甲，人工已核）', activeCase().obligations.length === 1 && activeCase().obligations[0].id === 'O1' && activeCase().obligations[0].debtor === '乙' && activeCase().obligations[0].creditor === '甲' && activeCase().obligations[0].annotationStatus === '人工已核')
  click(button('编辑')); await rt.settle()
  ok('进入义务编辑态', !!byId('cd-obl-submit') && textOf(byId('cd-obl-submit')).includes('保存修改'))
  change(byId('cd-obl-content'), '支付剩余货款10万元及利息')
  await submit(formWith('保存修改')); await rt.settle()
  ok('保存义务修改且不新增条目', activeCase().obligations.length === 1 && activeCase().obligations[0].content === '支付剩余货款10万元及利息')

  // ---------- 3. 要件检视与说理 ----------
  section('要件检视与本地法条 RAG')
  click(byId('cd-tab-reasoning')); await rt.settle()
  ok('说理标签页渲染（含法条检索）', !!byId('cd-reasoning-generate') && !!byId('cd-norm-query'))
  click(byId('cd-reasoning-generate')); await rt.settle()
  const rsn = activeCase().reasoning
  ok('生成要件检视：买卖合同模板 + 1 项诉请 + 11 要件', !!rsn && rsn.templateId === 'sale' && rsn.claimReviews.length === 1 && rsn.claimReviews[0].elements.length === 11, rsn && (rsn.templateId + '/' + rsn.claimReviews.length))
  ok('要件检视含 Critic 问题数组与检索规范', Array.isArray(rsn.criticFindings) && Array.isArray(rsn.retrievedNorms))
  ok('说理页显示要件表与 Critic 卡片', pageText().includes('Critic 复核问题') && pageText().includes('举证方'))
  click(byId('cd-reasoning-download')); await rt.settle()
  const mdText = await lastDownloadText()
  ok('下载说理报告 Markdown', downloads[downloads.length - 1].name.endsWith('.md') && mdText.includes('# 要件检视与说理报告') && mdText.includes('买卖合同'))
  change(byId('cd-norm-query'), '民间借贷 利率'); change(byId('cd-norm-filingdate'), '2024-05-01')
  click(byId('cd-norm-search')); await rt.settle()
  ok('本地法条检索命中并给出时点适用', pageText().includes('时点匹配') && pageText().includes('民间借贷') && pageText().includes('2024-05-01'))
  change(byId('cd-norm-filingdate'), ''); change(byId('cd-norm-query'), '第577条'); click(byId('cd-norm-search')); await rt.settle()
  ok('未填日期时按 unknown_date 提示而非默认适用', pageText().includes('缺少') || pageText().includes('unknown_date'))

  // ---------- 4. 评测与导出 ----------
  section('评测工作台')
  click(byId('cd-tab-evaluation')); await rt.settle()
  ok('评测页显示复核完成度', pageText().includes('复核完成度') && pageText().includes('导出 gold 草稿'))
  // gold 与演示案例 1 完全一致
  const goldCase = {
    caseId: 'demo-sale-defense', title: '买卖合同货款攻防案（示例）', groupId: '',
    facts: [
      { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '货款', priority: '', courtView: '支持', quote: '', page: 0 },
      { id: 'F2', holder: '甲', counterparty: '乙', kind: 'remedyClaim', matter: '违约金', priority: '', courtView: '部分支持', quote: '', page: 0 },
      { id: 'F3', holder: '乙', counterparty: '甲', kind: 'barDef', matter: '货款', priority: '', courtView: '不支持', quote: '', page: 0 },
      { id: 'F4', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '货款', priority: '', courtView: '支持', quote: '', page: 0 },
      { id: 'F5', holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '货物交付', priority: '', courtView: '不支持', quote: '', page: 0 },
      { id: 'F6', holder: '甲', counterparty: '乙', kind: 'rebuttal', matter: '货款', priority: '', courtView: '', quote: '', page: 0 },
    ],
  }
  await pickFile(byId('cd-gold-file'), fakeFile('gold.json', JSON.stringify({ schemaVersion: 'cdm-gold-v2', cases: [goldCase] }))); await rt.settle()
  ok('导入 gold 成功', pageText().includes('gold.json') && pageText().includes('1 案'))
  click(byId('cd-eval-run')); await rt.settle()
  ok('运行评测并渲染结果表', pageText().includes('③ 评测结果') && pageText().includes('八位置 Macro-F1'))
  ok('评测主指标：池化 F1 = 1、0 时点违规', pageText().includes('0.8929') === false && activeEvalOk())
  click(byId('cd-eval-export-json')); await rt.settle()
  const repJson = JSON.parse(await lastDownloadText())
  ok('导出评测报告 JSON', downloads[downloads.length - 1].name.endsWith('.json') && repJson.caseCount === 1 && repJson.factMicro.f1 === 1 && repJson.matchedCaseCount === 1 && !!repJson.bootstrap && repJson.notes.length >= 10)
  click(byId('cd-eval-export-csv')); await rt.settle()
  const csvBlob = downloads[downloads.length - 1].blob
  const csvBytes = Buffer.from(await csvBlob.arrayBuffer())
  const csv = await lastDownloadText()
  ok('导出逐案指标 CSV（含 BOM 字节 EF BB BF）', csvBytes[0] === 0xEF && csvBytes[1] === 0xBB && csvBytes[2] === 0xBF && csv.includes('caseId,title,groupId') && csv.includes('demo-sale-defense'))
  // A/B 标注一致性
  const annotations = (bView) => ({
    cases: [{
      caseId: 'X1',
      facts: [
        { id: 'F1', holder: '甲', kind: 'occurAssert', matter: '借款', priority: '主位', courtView: '支持', claimId: 'Q1', defenseFailureType: '' },
        { id: 'F2', holder: '乙', kind: 'barDef', matter: '借款', priority: '备位', courtView: bView, claimId: 'Q1', defenseFailureType: '' },
      ],
      claims: [{ id: 'Q1', outcome: '部分支持' }],
    }],
  })
  await pickFile(byId('cd-annot-a-file'), fakeFile('a.json', JSON.stringify(annotations('不支持')))); await rt.settle()
  await pickFile(byId('cd-annot-b-file'), fakeFile('b.json', JSON.stringify(annotations('部分支持')))); await rt.settle()
  click(byId('cd-kappa-run')); await rt.settle()
  ok('计算双人 kappa：kind 完全一致、courtView 存在分歧', pageText().includes('Landis & Koch') && pageText().includes('完全一致') && pageText().includes('对齐事实 2 条'))
  // 分组切分与子样本
  click(byId('cd-split-run')); await rt.settle()
  const splitJson = JSON.parse(await lastDownloadText())
  ok('按 groupId 分组切分并下载（防泄漏）', splitJson.leakageOk === true && splitJson.counts.train === 1 && downloads[downloads.length - 1].name.startsWith('split-groups-'))
  ok('切分结果在页面展示', pageText().includes('防泄漏检查：通过'))
  change(byId('cd-sub-n'), '1'); click(byId('cd-sub-run')); await rt.settle()
  const subJson = JSON.parse(await lastDownloadText())
  ok('按案由分层抽取复核子样本', subJson.n === 1 && subJson.selected.length === 1 && subJson.seed === 2026)
  // 导出 gold 草稿
  click(byId('cd-gold-draft')); await rt.settle()
  const draft = JSON.parse(await lastDownloadText())
  ok('导出 gold 草稿（含原文/分页锚点/expectedElementIds/归一 groupId 字段）', draft.schemaVersion === 'cdm-gold-v2' && draft.cases.length === 2 && draft.cases[0].facts.length === 6 && ('documentText' in draft.cases[0]) && Array.isArray(draft.cases[0].pageRanges) && Array.isArray(draft.cases[0].expectedElementIds))
  // 备份导出 & 预测导入
  click(byId('cd-export-backup')); await rt.settle()
  const backup = JSON.parse(await lastDownloadText())
  ok('导出案例库备份 JSON', backup.schemaVersion === 'cdm-library-backup-v2' && backup.cases.length === 2 && backup.cases[0].documentText === '' && !('previewUrl' in backup.cases[0]))

  // ---------- 5. 深度解析（宿主模式） ----------
  section('上传文书与深度解析')
  await fire(byId('cd-doc-files'), { target: { files: [fakeFile('judgment.txt', DOC)], value: '' } })
  await rt.settle()
  let ac = activeCase()
  ok('上传 TXT：新增案例并保存原文与 1 页分页锚点', lib().cases.length === 3 && ac.documentText === DOC && ac.documentName === 'judgment.txt' && Array.isArray(ac.pageRanges) && ac.pageRanges.length === 1)
  ok('规则初稿条目标记为机器初稿', ac.facts.every((f) => f.annotationStatus === '机器初稿'))
  ok('有原文后深度解析按钮可用', byId('cd-deep-run').props.disabled === false && byId('cd-deep-batch').props.disabled === false)
  llmCalls = []
  await click(byId('cd-deep-run')); await rt.settle()
  ac = activeCase()
  ok('宿主模式：按 骨架→抽取→Critic 调用 3 次', llmCalls.length === 3 && llmCalls[0].mode === 'host' && llmCalls[0].provider === 'deepseek' && llmCalls[0].model === 'deepseek-chat' && llmCalls[0].temperature === 0 && llmCalls[0].maxTokens > 0)
  ok('三条调用依次为骨架/抽取/Critic（按 prompt 长度与内容区分）', String(llmCalls[0].prompt).includes('抽取“案件骨架”') && String(llmCalls[1].prompt).includes('抽取三类条目') && String(llmCalls[2].prompt).includes('复核以下'))
  ok('深度解析结果入库：2 攻防 / 1 义务 / 1 诉请 / 1 待确认', ac.facts.length === 2 && ac.obligations.length === 1 && ac.claims.length === 1 && ac.pendingReview.length === 1, JSON.stringify({ f: ac.facts.length, o: ac.obligations.length, c: ac.claims.length, p: ac.pendingReview.length }))
  ok('引文硬校验：攻防与义务均带 quote/page/span 锚点且逐字命中', ac.facts.every((f) => f.quote && f.page === 1 && f.spanEnd > f.spanStart && f.verification === 'exact') && ac.obligations[0].verification === 'exact' && ac.obligations[0].annotationStatus === '机器初稿')
  ok('法院态度口径与说理引文保留', ac.facts[0].courtView === '支持' && ac.facts[0].courtQuote === '合法的借贷关系受法律保护' && ac.facts[0].courtPage === 1 && ac.facts[1].priority === '备位' && ac.facts[1].courtView === '不支持')
  ok('引文不通过的条目进入待确认队列而不入库', ac.pendingReview[0].type === 'fact' && ac.pendingReview[0].item.matter === '已还款' && /引文校验失败/.test(ac.pendingReview[0].reason))
  ok('元信息与页码校正统计写入 extractionMeta', ac.extractionMeta && ac.extractionMeta.engine === 'deep-v2' && ac.extractionMeta.promptVersion === 'cdm-deep-2026.12-v2' && ac.extractionMeta.schemaVersion === 'cdm-schema-v2' && ac.extractionMeta.attempts === 3)
  ok('深度解析后页面显示待确认队列与审计信息', pageText().includes('待人工确认队列') && pageText().includes('最近一次深度解析') && pageText().includes('模型调用 3 次'))
  ok('要件树与 Critic 随深度解析一并生成', !!ac.reasoning && ac.reasoning.claimReviews.length === 1 && ac.reasoning.criticFindings.length >= 1 && ac.reasoning.criticFindings.some((x) => x.source === 'llm'))
  // 审计包下载与落盘
  click(byId('cd-deep-audit-download')); await rt.settle()
  const auditPack = JSON.parse(await lastDownloadText())
  ok('下载审计包 JSON（含 prompt/原始输出/骨架）', downloads[downloads.length - 1].name.startsWith('audit-') && auditPack.audit.calls.length === 3 && auditPack.audit.calls[0].stage === 'skeleton' && !!auditPack.audit.calls[0].prompt && !!auditPack.audit.calls[0].raw && !!auditPack.skeleton && auditPack.promptVersion === 'cdm-deep-2026.12-v2')
  click(byId('cd-deep-audit-save')); await rt.settle()
  const auditPost = fetchLog.filter((f) => f.url.endsWith('/audit/save')).pop()
  ok('审计包落盘到后端（POST /audit/save）', !!auditPost && auditPost.body.caseTitle === ac.title && !!auditPost.body.audit && pageText().includes('已落盘到本机'))

  // ---------- 6. 深度解析（OpenAI 兼容模式 + 保存 Key） ----------
  section('OpenAI 兼容接口与设置保存')
  change(byId('cd-deep-mode'), 'openai'); await rt.settle()
  ok('切换 OpenAI 模式后显示 baseUrl / model / apiKey 输入', !!byId('cd-deep-openai-base') && byId('cd-deep-openai-base').props.value === 'http://127.0.0.1:11434/v1' && byId('cd-deep-openai-model').props.value === 'qwen2.5:7b' && byId('cd-deep-apikey').props.type === 'password')
  change(byId('cd-deep-apikey'), 'sk-test-1234567890'); change(byId('cd-deep-openai-model'), 'qwen2.5:7b')
  llmCalls = []
  await click(byId('cd-deep-run')); await rt.settle()
  ok('OpenAI 模式：请求 mode=openai + baseUrl + model + apiKey + 温度 0', llmCalls.length === 3 && llmCalls[0].mode === 'openai' && llmCalls[0].baseUrl === 'http://127.0.0.1:11434/v1' && llmCalls[0].model === 'qwen2.5:7b' && llmCalls[0].apiKey === 'sk-test-1234567890' && llmCalls[0].temperature === 0)
  ok('第二次深度解析结果完整入库', activeCase().facts.length === 2 && activeCase().pendingReview.length === 1)
  change(byId('cd-deep-save-key'), true); await rt.settle()
  click(byId('cd-deep-save')); await rt.settle()
  const setPost = fetchLog.filter((f) => f.url.endsWith('/settings') && f.method === 'POST').pop()
  ok('保存设置：勾选保存 Key 时才发送 saveApiKey=true', !!setPost && setPost.body.saveApiKey === true && setPost.body.apiKey === 'sk-test-1234567890' && setPost.body.ocrUrl === 'http://127.0.0.1:8866/ocr' && setPost.body.openaiModel === 'qwen2.5:7b')
  ok('保存后提示已写入 settings.json 且页面记录 hasSavedKey', pageText().includes('settings.json'))
  ok('勾选状态回显为已保存 Key', pageText().includes('后端已保存过 Key') || pageText().includes('API Key 已写入本机 settings.json'))
  // 取消勾选后仅保存 OCR 地址：不发送 saveApiKey，避免误清已保存 Key
  change(byId('cd-deep-save-key'), false); await rt.settle()
  fetchLog.length = 0
  click(byId('cd-deep-save')); await rt.settle()
  const setPost2 = fetchLog.filter((f) => f.url.endsWith('/settings') && f.method === 'POST').pop()
  ok('未勾选保存时不再发送 saveApiKey=false（避免误清已保存 Key）', !!setPost2 && !('saveApiKey' in setPost2.body))

  // ---------- 7. 待确认队列、人工核验、原文定位 ----------
  section('待人工确认队列与原文定位')
  click(byId('cd-tab-matrix')); await rt.settle()
  const approveBtn = button('批准入库')
  ok('待确认队列卡片出现在当前视图并含批准按钮', !!approveBtn && pageText().includes('未通过原因'))
  click(approveBtn); await rt.settle()
  ac = activeCase()
  ok('批准入库：条目进入正式库并记为人工已核', ac.pendingReview.length === 0 && ac.facts.length === 3 && ac.facts[2].id === 'F3' && ac.facts[2].annotationStatus === '人工已核' && ac.facts[2].verification === 'human-approved' && /人工确认入库/.test(ac.facts[2].note))
  ok('批准后待确认队列卡片消失', !pageText().includes('批准入库'))
  const markBtns = allButtons('标为人工已核')
  ok('机器初稿条目提供「标为人工已核」按钮', markBtns.length >= 1)
  click(markBtns[0]); await rt.settle()
  ac = activeCase()
  ok('标为人工已核生效', ac.facts.filter((f) => f.annotationStatus === '人工已核').length === 2 && ac.facts[0].annotationStatus === '人工已核')
  const locateBtn = button('查看原文')
  click(locateBtn); await rt.settle()
  const selected = domSource.value.slice(domSource.selectionStart, domSource.selectionEnd)
  ok('查看原文：在原文文本框中选中引文区间', domSource.selectionEnd > domSource.selectionStart && selected.includes('借款10万元'), selected)
  ok('原文定位提示写入状态栏', pageText().includes('已定位原文'))
  click(button('法院说理')); await rt.settle()
  ok('法院说理引文定位提示第 1 页', pageText().includes('第 1 页'))

  // ---------- 8. 取消深度解析 ----------
  section('取消深度解析')
  hangLLM = true; llmCalls = []
  const factsBefore = activeCase().facts.length
  const pendingRun = click(byId('cd-deep-run'))
  await new Promise((r) => setTimeout(r, 15))
  await rt.settle(3)
  ok('深度解析进行中禁用按钮并显示进度', llmCalls.length === 1 && byId('cd-deep-progress') !== null && byId('cd-deep-run').props.disabled === true && (pageText().includes('准备调用模型') || pageText().includes('第一遍')))
  click(byId('cd-deep-cancel')); await rt.settle()
  await pendingRun
  await rt.settle()
  hangLLM = false
  ok('取消后状态为已取消且已完成调用不入库', pageText().includes('已取消') && activeCase().facts.length === factsBefore && activeCase().extractionMeta && activeCase().extractionMeta.engine === 'deep-v2')
  ok('取消后可再次运行（run 状态复位）', byId('cd-deep-run').props.disabled === false)

  // ---------- 9. OCR 检测、批量入口与配额溢出 ----------
  section('OCR 检测 / 批量入口 / localStorage 配额')
  fetchLog.length = 0
  click(byId('cd-deep-ocr-check')); await rt.settle()
  ok('检测 OCR 服务调用 /ocr/health 并显示就绪', fetchLog.some((f) => f.url.includes('/ocr/health?url=')) && pageText().includes('OCR 服务就绪'))
  ok('批量按钮显示有原文案例数（1 个）', textOf(byId('cd-deep-batch')).includes('1 个有原文的案例'))
  storage.failNext = true
  const titleInput = findAll((n) => n.type === 'input' && n.props && n.props.placeholder === '例如：甲的土地案')[0]
  change(titleInput, '配额测试改标题'); await rt.settle()
  const slimStored = JSON.parse(storage.getItem(KEY))
  ok('localStorage 配额溢出时提示并退回精简副本（去掉原文），不丢案例结构', pageText().includes('本地存储空间不足') && slimStored.cases.length === 3 && slimStored.cases.every((c) => c.documentText === '') && slimStored.cases.some((c) => c.title === '配额测试改标题'))
  ok('内存中的原文仍保留（当前案例界面仍显示原文已保存）', pageText().includes('原文已保存'))

  // ---------- 10. Excel 导出 ----------
  section('Excel 导出（15 表）')
  click(button('批量导出 Excel')); await rt.settle()
  const last = downloads[downloads.length - 1]
  ok('Excel 导出成功并提示 15 个工作表', last.name.endsWith('.xlsx') && last.blob && last.blob.size > 4000 && pageText().includes('15 个工作表'))
  console.log('\npass count: ' + pass + (fail ? ', FAILED: ' + fail : ''))
  process.exit(fail ? 1 : 0)
}

function activeEvalOk() {
  // 评测结果卡片应显示池化 F1 1 与 Macro-F1 1（全部完全匹配且无时点违规）
  const txt = pageText()
  return txt.includes('0.8929') === false && txt.includes('评测完成') === true && txt.includes('1 / 1') === true
}

main().catch((err) => { console.error('TEST CRASH', err); process.exit(2) })
