import { Readable } from 'node:stream'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const dataDir = path.join(__dirname, '.data-test')
fs.rmSync(dataDir, { recursive: true, force: true })
process.env.CLAIM_DEFENSE_DATA_DIR = dataDir

function mockReq({ method = 'GET', url = '/', headers = {}, body = null }) {
  let pushed = false
  const req = new Readable({
    read() {
      if (pushed) return
      pushed = true
      if (body != null) this.push(Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)))
      this.push(null)
    },
  })
  req.method = method
  req.url = url
  req.headers = Object.assign({ host: '127.0.0.1:5140', 'sec-fetch-site': 'same-origin' }, headers)
  return req
}
function mockRes() {
  return {
    statusCode: 0, headers: {}, body: '', writableEnded: false,
    writeHead(code, h) { this.statusCode = code; Object.assign(this.headers, h || {}) },
    end(b) { if (b) this.body += String(b); this.writableEnded = true },
  }
}
async function call(handler, opts) {
  const req = mockReq(opts)
  const res = mockRes()
  await handler(req, res)
  let json = null
  try { json = res.body ? JSON.parse(res.body) : null } catch (e) { json = null }
  return { status: res.statusCode, json, raw: res.body }
}

let pass = 0
const ok = (name, cond, extra) => { if (!cond) { console.error('FAIL', name, extra === undefined ? '' : extra); process.exitCode = 1 } else { pass++; console.log('ok -', name) } }

const { createApiHandler, API_ROUTE } = await import(pathToFileURL(path.join(root, 'lib', 'deep-service.js')).href)

// ---------------- mock ctx with host llm ----------------
const llmCalls = []
const mockLlm = {
  async listProviders() { return [{ id: 'deepseek', name: 'DeepSeek' }, 'openai'] },
  async listModels(provider) { return provider === 'deepseek' ? [{ id: 'deepseek-chat', name: 'DeepSeek Chat' }] : ['gpt-4o-mini'] },
  async stream(opts) {
    llmCalls.push(opts)
    if (opts.provider === 'noflex') {
      if ('temperature' in opts) throw new Error('UNSUPPORTED_OPTION: temperature is not supported by this model')
    }
    if (opts.provider === 'err') {
      return (async function* () { yield { type: 'finish', reason: { kind: 'error', failure: { message: 'quota exceeded' } } } })()
    }
    if (opts.provider === 'slow') {
      return (async function* () { yield { type: 'text-delta', text: 'partial' }; yield { type: 'finish', reason: { kind: 'aborted', failure: { message: 'user aborted' } } } })()
    }
    return (async function* () {
      yield { type: 'text-delta', text: '<think>内部思考</think>根据' }
      yield { type: 'text-delta', text: '原文' }
      yield { type: 'finish', reason: { kind: 'stop' }, usage: { totalTokens: 12 } }
    })()
  },
}
const ctx = {
  llm: mockLlm,
  get(name) {
    if (name === 'llm') return mockLlm
    if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) }
    return null
  },
}
const handler = createApiHandler(ctx)
const P = (sub) => API_ROUTE + sub

// ---------------- health / trust ----------------
const h = await call(handler, { url: P('/health') })
ok('GET /health', h.status === 200 && h.json.ok === true && h.json.version === '2.0.0' && h.json.hostLlm === true, h.raw)
ok('跨站请求 403', (await call(handler, { url: P('/health'), headers: { 'sec-fetch-site': 'cross-site' } })).status === 403)
ok('非回环 Host 403', (await call(handler, { url: P('/health'), headers: { host: 'evil.example.com' } })).status === 403)
ok('Origin 与 Host 不同源 403', (await call(handler, { url: P('/health'), headers: { origin: 'http://127.0.0.1:9999' } })).status === 403)
ok('同源 Origin 放行', (await call(handler, { url: P('/health'), headers: { origin: 'http://127.0.0.1:5140' } })).status === 200)
ok('未知路径 404', (await call(handler, { url: P('/nope') })).status === 404)
ok('非法 JSON 400', (await call(handler, { method: 'POST', url: P('/llm/complete'), body: '{bad' })).status === 400)

// ---------------- llm models ----------------
const lm = await call(handler, { url: P('/llm/models') })
ok('GET /llm/models 返回 provider/model 与默认选择', lm.status === 200 && lm.json.hostLlm === true && lm.json.providers.length === 2 && lm.json.models[0].id === 'deepseek-chat' && lm.json.defaultSelection.model === 'deepseek-chat', lm.raw.slice(0, 200))

// ---------------- llm complete: host ----------------
llmCalls.length = 0
const c1 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'host', system: 'SYS', prompt: 'PROMPT' } })
ok('host 模式：默认模型 + 去 think + 默认温度 0', c1.status === 200 && c1.json.text === '根据原文' && c1.json.provider === 'deepseek' && c1.json.model === 'deepseek-chat' && c1.json.truncated === false, c1.raw)
const sent = llmCalls[0]
ok('host 请求参数符合 ctx.llm.stream 约定', sent.provider === 'deepseek' && sent.model === 'deepseek-chat' && sent.system === 'SYS' && sent.temperature === 0 && !('purpose' in sent) && Array.isArray(sent.messages[0].content) && sent.messages[0].content[0].type === 'text' && sent.messages[0].content[0].text === 'PROMPT', JSON.stringify(sent))
llmCalls.length = 0
const c2 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'host', provider: 'noflex', model: 'm1', prompt: 'P2' } })
ok('host 模式：temperature 不支持时去参重试', c2.status === 200 && llmCalls.length === 2 && 'temperature' in llmCalls[0] && !('temperature' in llmCalls[1]), JSON.stringify(llmCalls.map(c => 'temperature' in c)))
const c3 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'host', provider: 'err', model: 'm1', prompt: 'P3' } })
ok('host 模式：finish error 转 502', c3.status === 502 && /quota exceeded/.test(c3.json.error), c3.raw)
const c4 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'host', provider: 'slow', model: 'm1', prompt: 'P4' } })
ok('host 模式：aborted 转 502', c4.status === 502 && /user aborted/.test(c4.json.error), c4.raw)
const c5 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'host', prompt: '' } })
ok('host 模式：空 prompt 400', c5.status === 400, c5.raw)

// ---------------- llm complete: openai (mock fetch) ----------------
const realFetch = globalThis.fetch
let fetchLog = []
function mockFetchResponse(status, payload) {
  return { ok: status >= 200 && status < 300, status, json: async () => payload, text: async () => (typeof payload === 'string' ? payload : JSON.stringify(payload)) }
}
globalThis.fetch = async (url, init) => {
  fetchLog.push({ url, init })
  if (String(url).indexOf('/chat/completions') >= 0) {
    if (/fail/.test(String(url))) return mockFetchResponse(500, 'internal boom')
    return mockFetchResponse(200, { model: 'qwen2.5:7b', choices: [{ message: { content: '<think>hh</think>{"a":1}' }, finish_reason: 'length' }], usage: { total_tokens: 30 } })
  }
  if (String(url).endsWith('/health')) return mockFetchResponse(200, { ok: true, service: 'claim-defense-ocr', ready: false })
  if (String(url).endsWith('/ocr')) return mockFetchResponse(200, { ok: true, text: '第一行\n第二行', lines: [{ text: '第一行', score: 0.98, box: [[10, 20], [200, 20], [200, 40], [10, 40]] }, { text: '第二行', score: 0.9, bbox: [10, 50, 200, 70] }, { text: '', score: 0 }] })
  return mockFetchResponse(404, 'not found')
}
fetchLog = []
const o1 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'openai', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:7b', system: 'S', prompt: 'U', apiKey: 'sk-test-1234567890' } })
ok('openai 模式：请求路径/模型/温度/鉴权头', o1.status === 200 && o1.json.text === '{"a":1}' && o1.json.truncated === true && fetchLog[0].url === 'http://127.0.0.1:11434/v1/chat/completions' && JSON.parse(fetchLog[0].init.body).model === 'qwen2.5:7b' && JSON.parse(fetchLog[0].init.body).temperature === 0 && fetchLog[0].init.headers.authorization === 'Bearer sk-test-1234567890', JSON.stringify(fetchLog[0] && fetchLog[0].url))
const o2 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'openai', baseUrl: 'http://127.0.0.1:11434/fail/v1', model: 'm', prompt: 'U' } })
ok('openai 模式：上游 500 透传为 502', o2.status === 502 && /模型接口返回 HTTP 500/.test(o2.json.error), o2.raw)
const o3 = await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'openai', baseUrl: 'http://127.0.0.1:11434/v1', prompt: 'U' } })
ok('openai 模式：缺模型名 400', o3.status === 400 && /缺少模型名称/.test(o3.json.error), o3.raw)
ok('openai 模式：非法协议 400', (await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'openai', baseUrl: 'file:///etc/passwd', model: 'm', prompt: 'x' } })).status === 400)
ok('openai 模式：内嵌凭据 URL 400', (await call(handler, { method: 'POST', url: P('/llm/complete'), body: { mode: 'openai', baseUrl: 'http://user:pass@127.0.0.1:11434/v1', model: 'm', prompt: 'x' } })).status === 400)

// ---------------- settings ----------------
let st = await call(handler, { url: P('/settings') })
ok('GET /settings 默认值', st.status === 200 && st.json.ocrUrl === 'http://127.0.0.1:8866' && st.json.openaiBaseUrl === 'http://127.0.0.1:11434/v1' && st.json.hasApiKey === false, st.raw)
st = await call(handler, { url: P('/settings'), headers: { 'x-x': '1' }, method: 'POST', body: { ocrUrl: 'http://127.0.0.1:8866/ocr', openaiBaseUrl: 'http://127.0.0.1:11434/v1/', openaiModel: 'qwen2.5:7b', apiKey: 'sk-saved-key-000001', saveApiKey: true } })
ok('POST /settings 保存成功且不回显明文 Key', st.status === 200 && st.json.hasApiKey === true && !JSON.stringify(st.json).includes('sk-saved') && st.json.ocrUrl === 'http://127.0.0.1:8866/ocr', st.raw)
const savedFile = JSON.parse(fs.readFileSync(path.join(dataDir, 'settings.json'), 'utf8'))
ok('saveApiKey=true 时写入本机配置文件', savedFile.apiKey === 'sk-saved-key-000001' && savedFile.openaiModel === 'qwen2.5:7b' && savedFile.openaiBaseUrl === 'http://127.0.0.1:11434/v1', JSON.stringify(Object.keys(savedFile)))
ok('POST /settings 拒绝非回环 OCR 地址(SSRF)', (await call(handler, { method: 'POST', url: P('/settings'), body: { ocrUrl: 'http://169.254.169.254/latest/meta-data' } })).status === 403)
st = await call(handler, { method: 'POST', url: P('/settings'), body: { clearApiKey: true, saveApiKey: false, openaiModel: 'qwen2.5:7b' } })
ok('POST /settings 清除 Key', st.status === 200 && st.json.hasApiKey === false && !JSON.parse(fs.readFileSync(path.join(dataDir, 'settings.json'), 'utf8')).apiKey, st.raw)

// ---------------- OCR ----------------
const oh = await call(handler, { url: P('/ocr/health') })
ok('GET /ocr/health 探测本地服务', oh.status === 200 && oh.json.ok === true && oh.json.service.ready === false && oh.json.url === 'http://127.0.0.1:8866', oh.raw)
const oc = await call(handler, { method: 'POST', url: P('/ocr'), body: { image: 'data:image/jpeg;base64,' + 'A'.repeat(120) } })
ok('POST /ocr 规范化返回（过滤空行）', oc.status === 200 && oc.json.ok === true && oc.json.count === 2 && oc.json.lines[0].text === '第一行' && oc.json.lines[1].box.length === 4 && oc.json.text === '第一行\n第二行', oc.raw)
ok('POST /ocr 非图片 dataURL 400', (await call(handler, { method: 'POST', url: P('/ocr'), body: { image: 'data:text/html;base64,' + 'A'.repeat(120) } })).status === 400)
const ocSsrf = await call(handler, { method: 'POST', url: P('/ocr'), body: { image: 'data:image/png;base64,' + 'A'.repeat(120), url: 'http://example.com:8866/ocr' } })
ok('POST /ocr 非回环地址拒绝(403)', ocSsrf.status === 403, ocSsrf.raw)
globalThis.fetch = async () => { throw new Error('ECONNREFUSED') }
const ocDown = await call(handler, { method: 'POST', url: P('/ocr'), body: { image: 'data:image/png;base64,' + 'A'.repeat(120), url: 'http://127.0.0.1:8866/ocr' } })
ok('OCR 服务未启动返回 502 与启动指引', ocDown.status === 502 && /ocr_server\.py/.test(ocDown.json.error), ocDown.raw)
const ohDown = await call(handler, { url: P('/ocr/health') })
ok('OCR health 服务未启动 ok=false 并给 hint', ohDown.status === 200 && ohDown.json.ok === false && /ocr_server\.py/.test(ohDown.json.hint), ohDown.raw)
globalThis.fetch = realFetch

// ---------------- audit save ----------------
const au = await call(handler, { method: 'POST', url: P('/audit/save'), body: { caseTitle: '甲诉乙/借贷 案', audit: { promptVersion: 'x', calls: [{ stage: 'skeleton', raw: '{}' }] } } })
const auFile = au.json && au.json.path
ok('POST /audit/save 落盘并回传路径', au.status === 200 && au.json.ok === true && fs.existsSync(auFile) && JSON.parse(fs.readFileSync(auFile, 'utf8')).audit.promptVersion === 'x', au.raw)
ok('审计文件名过滤非法字符', /^[0-9]+-甲诉乙_借贷_案\.json$/.test(path.basename(auFile)), auFile)

// ---------------- 插件入口注册 ----------------
const indexMod = await import(pathToFileURL(path.join(root, 'index.js')).href)
const tools = []
const webRegs = []
const effects = []
const hostCtx = {
  tools: { register(t) { tools.push(t) } },
  inject(deps, cb) {
    cb({
      webServer: { register(r) { webRegs.push(r); return function () {} } },
      effect(fn, label) { effects.push({ label, dispose: fn() }) },
    })
  },
  get: ctx.get,
  llm: mockLlm,
  webServer: { register(r) { webRegs.push(r); return function () {} } },
  effect(fn, label) { effects.push({ label, dispose: fn() }) },
}
indexMod.apply(hostCtx)
const toolNames = tools.map(t => t.name)
console.log('tools:', toolNames.join(', '))
ok('注册 7 个宿主工具', tools.length === 7 && ['claim_defense_reference', 'claim_defense_check_pair', 'claim_defense_case_matrix', 'claim_defense_cases_analyze', 'claim_defense_norm_search', 'claim_defense_element_review', 'claim_defense_evaluate'].every(n => toolNames.includes(n)))
ok('注册静态资源与 API 两个路由', webRegs.length === 2 && webRegs[0].path === '/dsh-claim-defense-matrix/static' && webRegs[1].path === '/dsh-claim-defense-matrix/api' && webRegs[1].kind === 'prefix', JSON.stringify(webRegs.map(r => r.path)))
ok('每个工具都有 schema 与 execute', tools.every(t => t.parameters && t.output && typeof t.execute === 'function'))

const tNorm = await tools.find(t => t.name === 'claim_defense_norm_search').execute({ query: '借款利率超过LPR四倍', filingDate: '2023-05-01', factDate: '2023-01-01', topK: 5 })
ok('工具 norm_search 返回时点匹配的民间借贷解释', tNorm.ok && tNorm.items.length >= 1 && tNorm.items[0].id === 'mj-current-25' && tNorm.items[0].applicability === 'applicable', JSON.stringify(tNorm.items.slice(0, 2).map(i => [i.id, i.applicability])))
const tMatrix = await tools.find(t => t.name === 'claim_defense_case_matrix').execute({
  title: 't', parties: ['甲', '乙'], causeOfAction: '民间借贷纠纷',
  claims: [{ id: 'Q1', claimant: '甲', respondent: '乙', text: '偿还借款10万元', matter: '借款', outcome: '部分支持' }],
  obligations: [{ id: 'O1', debtor: '乙', creditor: '甲', content: '偿还借款80000元', amount: 80000, page: 2, quote: '被告乙偿还甲80000元' }],
  facts: [
    { holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', priority: '主位', claimId: 'Q1', courtView: '部分支持', quote: '乙向甲借款10万元', page: 1 },
    { holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '借款', priority: '主位', claimId: 'Q1', quote: '借款不存在', page: 1 },
    { holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', priority: '备位', modality: '假设性备位', claimId: 'Q1', quote: '退一步即便借款存在也已清偿', page: 1 },
  ],
})
ok('工具 case_matrix 接受 v2 新字段且 0 冲突', tMatrix.ok && tMatrix.stats.facts === 3 && tMatrix.stats.conflicts === 0 && tMatrix.stats.obligations === 1 && tMatrix.stats.claims === 1 && tMatrix.stats.courtViews.partial === 1, JSON.stringify({ facts: tMatrix.stats.facts, conflicts: tMatrix.stats.conflicts, ob: tMatrix.stats.obligations }))
const tElem = await tools.find(t => t.name === 'claim_defense_element_review').execute({
  causeOfAction: '民间借贷纠纷', claimText: '偿还借款本金10万元', legalDates: { factDate: '2023-01-01', filingDate: '2023-03-01' },
  facts: [
    { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', quote: '乙向甲借款10万元，约定2023年6月1日归还', courtView: '部分支持' },
    { id: 'F2', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', priority: '备位', quote: '退一步而言，已清偿', courtView: '不支持', defenseFailureType: '举证不能' },
  ],
})
ok('工具 element_review 输出要件树与 Critic', tElem.ok && tElem.reasoning.claimReviews[0].templateId === 'loan' && tElem.reasoning.claimReviews[0].elements.length === 11 && tElem.reasoning.retrievedNorms.length > 0, JSON.stringify(tElem.reasoning.claimReviews[0].summary))
const tEval = await tools.find(t => t.name === 'claim_defense_evaluate').execute({
  gold: { cases: [{ caseId: 'G1', facts: [{ id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', courtView: '部分支持', quote: '乙向甲借款' }] }] },
  predictions: { cases: [{ caseId: 'G1', facts: [{ id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', courtView: '支持', quote: '乙向甲借款' }] }] },
  bootstrapIterations: 0,
})
ok('工具 evaluate 返回指标摘要', tEval.ok && tEval.caseCount === 1 && tEval.factMicro.f1 === 1 && tEval.factMacro.courtViewAccuracy === 0, JSON.stringify(tEval.factMacro.courtViewAccuracy))

console.log('\npass count:', pass)
