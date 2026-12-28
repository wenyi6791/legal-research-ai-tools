/**
 * dsh-claim-defense-matrix v2 — 后端 API（模型代理 / OCR 代理 / 设置 / 审计落盘）
 *
 * 路由前缀：/dsh-claim-defense-matrix/api
 *   GET  /health
 *   GET  /llm/models       宿主 DSH 已配置的 provider/model 与默认选择（不暴露密钥）
 *   POST /llm/complete     mode=host（复用 DSH 宿主模型 ctx.llm.stream）| mode=openai（OpenAI 兼容接口，本地 Ollama 或云端）
 *   GET  /ocr/health       探测本地 OCR 服务
 *   POST /ocr              转发页面图片到本地 OCR 服务并规范化返回
 *   GET  /settings         读取非敏感设置与 hasApiKey
 *   POST /settings         保存设置（API Key 默认仅驻内存；saveApiKey=true 才写入本机配置文件）
 *   POST /audit/save       把 prompt / schema / 模型原始输出快照落盘，便于论文复现
 *
 * 安全：仅接受回环 Host 且非跨站请求；外部地址仅允许回环（OCR/本地 Ollama），防止 SSRF；
 *       请求体上限 24MB；任何错误响应都不回显 API Key。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const API_ROUTE = '/dsh-claim-defense-matrix/api'
export const PLUGIN_VERSION = '2.0.0'

const MAX_BODY_BYTES = 24 * 1024 * 1024
const DEFAULT_OCR_URL = 'http://127.0.0.1:8866'
const DEFAULT_OPENAI_BASE = 'http://127.0.0.1:11434/v1'

function dataDir() {
  if (process.env.CLAIM_DEFENSE_DATA_DIR) return process.env.CLAIM_DEFENSE_DATA_DIR
  return join(homedir(), '.dsh', 'plugin-data', 'claim-defense-matrix')
}

function isLoopbackHostname(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '127.0.0.1' || h === '::1'
}

function isTrustedRequest(req) {
  const site = req.headers && req.headers['sec-fetch-site']
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false
  const hostHeader = (req.headers && req.headers.host) || ''
  let hostname = hostHeader
  try { hostname = new URL('http://' + hostHeader).hostname } catch { /* keep raw */ }
  if (!isLoopbackHostname(hostname)) return false
  const origin = req.headers && req.headers.origin
  if (origin) {
    try {
      const u = new URL(origin)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false
      if (!isLoopbackHostname(u.hostname)) return false
      if (u.host.toLowerCase() !== String(hostHeader).toLowerCase()) return false
    } catch { return false }
  }
  return true
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(body)
}

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

function readJsonBody(req, limit) {
  return new Promise((resolve, reject) => {
    let settled = false
    let size = 0
    const chunks = []
    const done = (fn, value) => { if (settled) return; settled = true; fn(value) }
    req.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > (limit || MAX_BODY_BYTES)) {
        done(reject, httpError(413, '请求体超过上限（24MB）'))
        try { req.destroy() } catch { /* ignore */ }
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (!raw) { done(resolve, {}); return }
      try { done(resolve, JSON.parse(raw)) } catch { done(reject, httpError(400, '请求体不是有效 JSON')) }
    })
    req.on('error', (err) => done(reject, err))
    req.on('aborted', () => done(reject, httpError(499, '客户端已断开')))
  })
}

function cleanModelText(text) {
  let s = String(text == null ? '' : text)
  // 去除推理模型可能输出的 <think>…</think> 思考段
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '')
  if (/^\s*<think>/i.test(s)) s = s.replace(/^\s*<think>[\s\S]*$/i, '')
  return s.trim()
}

function sanitizeError(err) {
  const msg = err && err.message ? String(err.message) : String(err)
  return msg.replace(/(sk-[A-Za-z0-9_-]{6})[A-Za-z0-9_-]+/g, '$1***').replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1***')
}

function normalizeMessages(options) {
  const out = []
  if (Array.isArray(options.messages) && options.messages.length) {
    options.messages.forEach((m) => {
      if (!m || typeof m !== 'object') return
      const role = m.role === 'assistant' || m.role === 'system' ? m.role : 'user'
      let content
      if (typeof m.content === 'string') content = [{ type: 'text', text: m.content }]
      else if (Array.isArray(m.content)) {
        content = m.content.map((b) => (typeof b === 'string' ? { type: 'text', text: b } : (b && typeof b === 'object' ? { type: 'text', text: String(b.text != null ? b.text : '') } : null))).filter(Boolean)
      } else content = [{ type: 'text', text: String(m.content == null ? '' : m.content) }]
      out.push({ role, content })
    })
  } else if (typeof options.prompt === 'string' && options.prompt.trim()) {
    out.push({ role: 'user', content: [{ type: 'text', text: options.prompt }] })
  }
  // 空白内容不算有效消息，避免空 prompt 真的打到模型上
  return out.filter((m) => (m.content || []).some((b) => b && typeof b.text === 'string' && b.text.trim()))
}

function blocksToPlain(messages) {
  return messages.map((m) => ({
    role: m.role,
    content: (m.content || []).map((b) => (b && typeof b.text === 'string' ? b.text : '')).join(''),
  }))
}

function getHostLlm(ctx) {
  let svc = null
  try { if (ctx && ctx.llm) svc = ctx.llm } catch { /* ignore */ }
  if (!svc && ctx && typeof ctx.get === 'function') {
    try { svc = ctx.get('llm') } catch { /* optional service absent */ }
  }
  return svc && typeof svc.stream === 'function' ? svc : null
}

function getDefaultSelection(ctx) {
  try {
    const adm = ctx && typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : null
    if (adm && typeof adm.currentSelection === 'function') {
      const sel = adm.currentSelection()
      if (sel && sel.provider && sel.model) return { provider: sel.provider, model: sel.model }
    }
  } catch { /* ignore */ }
  return null
}

function normalizeProviderList(raw) {
  const arr = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.providers) ? raw.providers : [])
  return arr.map((p) => {
    if (typeof p === 'string') return { id: p, name: p }
    const id = String((p && (p.id || p.provider || p.name)) || '')
    return { id, name: String((p && (p.label || p.displayName || p.name || p.id)) || id), kind: p && p.kind ? String(p.kind) : '' }
  }).filter((p) => p.id)
}

function normalizeModelList(raw) {
  const arr = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.models) ? raw.models : [])
  return arr.map((m) => {
    if (typeof m === 'string') return { id: m, name: m }
    const id = String((m && (m.id || m.model || m.name)) || '')
    return { id, name: String((m && (m.label || m.displayName || m.name || m.id)) || id) }
  }).filter((m) => m.id)
}

async function collectHostStream(stream) {
  if (stream == null) throw httpError(502, '宿主模型未返回流式结果')
  if (typeof stream === 'string') return { text: cleanModelText(stream), truncated: false, usage: null }
  let text = ''
  let deltaSeen = false
  let truncated = false
  let usage = null
  for await (const chunk of stream) {
    if (chunk == null) continue
    if (typeof chunk === 'string') { text += chunk; deltaSeen = true; continue }
    const type = chunk.type || chunk.kind || ''
    if (type === 'text-delta') {
      const d = chunk.text != null ? chunk.text : (chunk.delta != null ? chunk.delta : chunk.deltaText)
      if (typeof d === 'string' && d) { text += d; deltaSeen = true }
    } else if (type === 'text' && typeof chunk.text === 'string') {
      text += chunk.text
      deltaSeen = true
    } else if (type === 'block-end') {
      const b = chunk.block || chunk.content || {}
      if (!deltaSeen && b && typeof b.text === 'string') text += b.text
    } else if (type === 'finish') {
      const reason = chunk.reason || chunk.finishReason || {}
      const kind = typeof reason === 'string' ? reason : (reason.kind || reason.type || '')
      if (kind === 'error' || kind === 'aborted') {
        const f = reason.failure || reason.error || {}
        throw httpError(502, f.message || reason.message || (kind === 'aborted' ? '模型调用被中止' : '宿主模型调用失败'))
      }
      if (kind === 'max-tokens') truncated = true
      if (chunk.usage) usage = chunk.usage
    } else if (type === 'error') {
      const e = chunk.error || {}
      throw httpError(502, chunk.message || e.message || '宿主模型调用失败')
    }
  }
  return { text: cleanModelText(text), truncated, usage }
}

async function completeViaHost(ctx, options, signal) {
  const llm = getHostLlm(ctx)
  if (!llm) throw httpError(501, '宿主模型服务不可用：未在 DSH 中检测到 llm 服务。可在设置中改用 OpenAI 兼容接口（本地 Ollama 或云端 API）。')
  let provider = options.provider ? String(options.provider) : ''
  let model = options.model ? String(options.model) : ''
  if (!provider || !model) {
    const sel = getDefaultSelection(ctx)
    if (sel) { provider = provider || sel.provider; model = model || sel.model }
  }
  if (!provider || !model) throw httpError(400, '未指定模型且未能读取 DSH 默认模型；请在设置中选择 provider 与 model。')
  const messages = normalizeMessages(options)
  if (!messages.length) throw httpError(400, '缺少 prompt 或 messages。')
  const base = { provider, model, messages }
  if (typeof options.system === 'string' && options.system) base.system = options.system
  if (Number.isFinite(Number(options.maxTokens)) && Number(options.maxTokens) > 0) base.maxTokens = Math.floor(Number(options.maxTokens))
  if (signal) base.signal = signal
  const temp = options.temperature === undefined ? 0 : Number(options.temperature)
  if (Number.isFinite(temp)) base.temperature = temp
  let stream
  try {
    stream = await llm.stream(base)
  } catch (err) {
    if (Number.isFinite(temp) && /UNSUPPORTED_OPTION|temperature|unsupported/i.test(sanitizeError(err))) {
      const retry = Object.assign({}, base)
      delete retry.temperature
      try { stream = await llm.stream(retry) } catch (err2) { throw httpError(502, '宿主模型调用失败：' + sanitizeError(err2)) }
    } else {
      throw httpError(502, '宿主模型调用失败：' + sanitizeError(err))
    }
  }
  let result
  try { result = await collectHostStream(stream) } catch (err) {
    if (err && err.status) throw err
    throw httpError(502, '宿主模型调用失败：' + sanitizeError(err))
  }
  if (!result.text) throw httpError(502, '宿主模型返回内容为空（可能模型不支持纯文本对话或被策略拦截）。')
  return { text: result.text, truncated: !!result.truncated, usage: result.usage, provider, model }
}

function normalizeExternalBaseUrl(raw, fallback, opts) {
  const value = String(raw || fallback || '').trim()
  let u
  try { u = new URL(value) } catch { throw httpError(400, '接口地址不是有效 URL：' + value.slice(0, 80)) }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw httpError(400, '接口地址仅支持 http/https')
  if (opts && opts.loopbackOnly && !isLoopbackHostname(u.hostname)) throw httpError(403, '该地址仅允许本机回环地址（127.0.0.1 / localhost / ::1），已拒绝以防 SSRF。')
  if (u.username || u.password) throw httpError(400, '接口地址不应内嵌用户名或密码；请使用 API Key 栏。')
  return u.toString().replace(/\/+$/, '')
}

async function completeViaOpenAI(options, settings, signal) {
  const baseUrl = normalizeExternalBaseUrl(options.baseUrl || settings.openaiBaseUrl || DEFAULT_OPENAI_BASE, DEFAULT_OPENAI_BASE, { loopbackOnly: false })
  const model = String(options.model || settings.openaiModel || '').trim()
  if (!model) throw httpError(400, '缺少模型名称（例如本地 Ollama 的 qwen2.5:7b，或云端 API 的模型 ID）。')
  const apiKey = String(options.apiKey || settings.apiKey || process.env.CLAIM_DEFENSE_LLM_API_KEY || '').trim()
  const messages = []
  if (typeof options.system === 'string' && options.system) messages.push({ role: 'system', content: options.system })
  blocksToPlain(normalizeMessages(options)).forEach((m) => messages.push(m))
  if (!messages.length) throw httpError(400, '缺少 prompt 或 messages。')
  const endpoint = baseUrl + '/chat/completions'
  const temp = options.temperature === undefined ? 0 : Number(options.temperature)
  const body = { model, messages, stream: false }
  if (Number.isFinite(temp)) body.temperature = temp
  if (Number.isFinite(Number(options.maxTokens)) && Number(options.maxTokens) > 0) body.max_tokens = Math.floor(Number(options.maxTokens))
  const headers = { 'content-type': 'application/json' }
  if (apiKey) headers.authorization = 'Bearer ' + apiKey
  const controller = new AbortController()
  const timeoutMs = Math.max(5000, Math.min(600000, Number(options.timeoutMs) || 120000))
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const onAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) { clearTimeout(timer); throw httpError(499, '模型调用已取消') }
    signal.addEventListener('abort', onAbort, { once: true })
  }
  try {
    const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal })
    if (!res.ok) {
      let detail = ''
      try { detail = (await res.text()).slice(0, 300) } catch { /* ignore */ }
      throw httpError(502, '模型接口返回 HTTP ' + res.status + (detail ? '：' + detail.replace(/\s+/g, ' ') : ''))
    }
    let data
    try { data = await res.json() } catch { throw httpError(502, '模型接口返回的不是有效 JSON。') }
    const choice = data && Array.isArray(data.choices) ? data.choices[0] : null
    if (!choice) throw httpError(502, '模型接口未返回 choices（请检查模型名称与接口路径 ' + endpoint + '）。')
    const msg = choice.message || {}
    const rawText = msg.content != null ? msg.content : (data.response != null ? data.response : (msg.reasoning_content != null ? msg.reasoning_content : ''))
    const text = cleanModelText(typeof rawText === 'string' ? rawText : JSON.stringify(rawText))
    if (!text) throw httpError(502, '模型返回内容为空。')
    return { text, truncated: choice.finish_reason === 'length', usage: data.usage || null, model: data.model || model }
  } catch (err) {
    if (err && err.status) throw err
    if (err && err.name === 'AbortError') throw httpError(504, (signal && signal.aborted) ? '模型调用已取消' : '模型接口超时（' + Math.round(timeoutMs / 1000) + ' 秒）')
    throw httpError(502, '模型接口请求失败：' + sanitizeError(err))
  } finally {
    clearTimeout(timer)
    if (signal) { try { signal.removeEventListener('abort', onAbort) } catch { /* ignore */ } }
  }
}

function normalizeOcrBase(raw) {
  const value = String(raw || DEFAULT_OCR_URL).trim()
  let u
  try { u = new URL(value) } catch { throw httpError(400, 'OCR 地址不是有效 URL：' + value.slice(0, 80)) }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw httpError(400, 'OCR 地址仅支持 http/https')
  if (!isLoopbackHostname(u.hostname)) throw httpError(403, '为防止 SSRF，OCR 地址仅允许本机回环地址（127.0.0.1 / localhost / ::1）。')
  return u.toString().replace(/\/+$/, '').replace(/\/(ocr|health)$/, '')
}

async function fetchWithTimeout(url, init, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1000, timeoutMs || 5000))
  try {
    return await fetch(url, Object.assign({}, init || {}, { signal: controller.signal }))
  } finally {
    clearTimeout(timer)
  }
}

function normalizeOcrResponse(data) {
  let lines = []
  if (Array.isArray(data)) lines = data
  else if (data && Array.isArray(data.lines)) lines = data.lines
  else if (data && Array.isArray(data.results)) lines = data.results
  const out = []
  lines.forEach((ln) => {
    if (typeof ln === 'string') { if (ln.trim()) out.push({ text: ln.trim(), score: 0, box: [] }); return }
    if (!ln || typeof ln !== 'object') return
    const text = String(ln.text != null ? ln.text : (ln.rec_txt != null ? ln.rec_txt : '')).trim()
    if (!text) return
    const box = ln.box || ln.bbox || ln.points || ln.poly || []
    const score = Number(ln.score != null ? ln.score : (ln.confidence != null ? ln.confidence : 0)) || 0
    out.push({ text, score, box })
  })
  const text = data && typeof data.text === 'string' && data.text.trim() ? data.text : out.map((l) => l.text).join('\n')
  return { lines: out, text }
}

export function createApiHandler(ctx) {
  const memorySecret = { apiKey: '' }
  let settingsCache = null

  async function loadSettings() {
    if (settingsCache) return settingsCache
    let file = {}
    try { file = JSON.parse(await readFile(join(dataDir(), 'settings.json'), 'utf8')) } catch { file = {} }
    settingsCache = {
      ocrUrl: typeof file.ocrUrl === 'string' ? file.ocrUrl : '',
      openaiBaseUrl: typeof file.openaiBaseUrl === 'string' ? file.openaiBaseUrl : '',
      openaiModel: typeof file.openaiModel === 'string' ? file.openaiModel : '',
      savedApiKey: typeof file.apiKey === 'string' ? file.apiKey : '',
    }
    return settingsCache
  }

  function settingsView() {
    const hasKey = !!(memorySecret.apiKey || (settingsCache && settingsCache.savedApiKey))
    return {
      ocrUrl: settingsCache.ocrUrl || DEFAULT_OCR_URL,
      openaiBaseUrl: settingsCache.openaiBaseUrl || DEFAULT_OPENAI_BASE,
      openaiModel: settingsCache.openaiModel || '',
      hasApiKey: hasKey,
      apiKey: '',
    }
  }

  async function handle(req, res, url) {
    const sub = url.pathname.slice(API_ROUTE.length).replace(/\/+$/, '') || '/'
    const method = (req.method || 'GET').toUpperCase()

    if (method === 'GET' && sub === '/health') {
      sendJson(res, 200, { ok: true, version: PLUGIN_VERSION, hostLlm: !!getHostLlm(ctx), dataDir: dataDir() })
      return
    }

    if (method === 'GET' && sub === '/settings') {
      await loadSettings()
      sendJson(res, 200, Object.assign({ ok: true }, settingsView()))
      return
    }

    if (method === 'POST' && sub === '/settings') {
      await loadSettings()
      const body = await readJsonBody(req, 1024 * 1024)
      const next = {}
      if (typeof body.ocrUrl === 'string' && body.ocrUrl.trim()) {
        normalizeOcrBase(body.ocrUrl)
        next.ocrUrl = body.ocrUrl.trim()
      }
      if (typeof body.openaiBaseUrl === 'string' && body.openaiBaseUrl.trim()) {
        next.openaiBaseUrl = normalizeExternalBaseUrl(body.openaiBaseUrl.trim(), DEFAULT_OPENAI_BASE, { loopbackOnly: false })
      }
      if (typeof body.openaiModel === 'string') next.openaiModel = body.openaiModel.trim()
      if (typeof body.apiKey === 'string' && body.apiKey.trim()) memorySecret.apiKey = body.apiKey.trim()
      if (body.clearApiKey === true) { memorySecret.apiKey = ''; settingsCache.savedApiKey = '' }
      if (body.saveApiKey === true && memorySecret.apiKey) settingsCache.savedApiKey = memorySecret.apiKey
      if (body.saveApiKey === false) settingsCache.savedApiKey = ''
      Object.assign(settingsCache, next)
      const persist = {
        ocrUrl: settingsCache.ocrUrl, openaiBaseUrl: settingsCache.openaiBaseUrl, openaiModel: settingsCache.openaiModel,
        apiKey: settingsCache.savedApiKey || '',
      }
      try {
        await mkdir(dataDir(), { recursive: true })
        await writeFile(join(dataDir(), 'settings.json'), JSON.stringify(persist, null, 2), { encoding: 'utf8', mode: 0o600 })
      } catch (err) {
        throw httpError(500, '设置保存失败：' + sanitizeError(err))
      }
      sendJson(res, 200, Object.assign({ ok: true, saved: true }, settingsView()))
      return
    }

    if (method === 'GET' && sub === '/llm/models') {
      const llm = getHostLlm(ctx)
      let providers = []
      let models = []
      let warnings = []
      const def = getDefaultSelection(ctx)
      if (llm) {
        try {
          if (typeof llm.listProviders === 'function') providers = normalizeProviderList(await llm.listProviders())
        } catch (err) { warnings.push('listProviders 失败：' + sanitizeError(err)) }
        try {
          if (typeof llm.listModels === 'function') {
            const target = (def && def.provider) || (providers[0] && providers[0].id)
            if (target) models = normalizeModelList(await llm.listModels(target))
          }
        } catch (err) { warnings.push('listModels 失败：' + sanitizeError(err)) }
      } else {
        warnings.push('未检测到宿主 llm 服务；可使用 OpenAI 兼容接口。')
      }
      sendJson(res, 200, { ok: true, hostLlm: !!llm, providers, models, defaultSelection: def, warnings })
      return
    }

    if (method === 'POST' && sub === '/llm/complete') {
      const body = await readJsonBody(req)
      await loadSettings()
      const mode = body.mode === 'openai' ? 'openai' : 'host'
      if (body.baseUrl) body.baseUrl = normalizeExternalBaseUrl(body.baseUrl, DEFAULT_OPENAI_BASE, { loopbackOnly: false })
      if (mode === 'openai' && body.baseUrl && !/\/v\d+$/.test(body.baseUrl)) {
        // 允许形如 http://127.0.0.1:11434/v1；若用户填了 http://127.0.0.1:11434 则自动补 /v1 会猜错，这里只提示不修改
      }
      if (mode === 'host') {
        const out = await completeViaHost(ctx, body, null)
        sendJson(res, 200, Object.assign({ ok: true, mode }, out))
      } else {
        const out = await completeViaOpenAI(body, { openaiBaseUrl: settingsCache.openaiBaseUrl, openaiModel: settingsCache.openaiModel, apiKey: memorySecret.apiKey || settingsCache.savedApiKey }, null)
        sendJson(res, 200, Object.assign({ ok: true, mode }, out))
      }
      return
    }

    if (method === 'GET' && sub === '/ocr/health') {
      await loadSettings()
      const base = normalizeOcrBase(url.searchParams.get('url') || settingsCache.ocrUrl || DEFAULT_OCR_URL)
      try {
        const r = await fetchWithTimeout(base + '/health', { method: 'GET' }, 2500)
        let info = null
        try { info = await r.json() } catch { info = null }
        sendJson(res, 200, { ok: r.ok, status: r.status, url: base, service: info || null })
      } catch (err) {
        sendJson(res, 200, { ok: false, status: 0, url: base, error: sanitizeError(err), hint: '请在插件目录运行 python scripts/ocr_server.py 启动本地 OCR 服务（默认 127.0.0.1:8866）。' })
      }
      return
    }

    if (method === 'POST' && sub === '/ocr') {
      const body = await readJsonBody(req, MAX_BODY_BYTES)
      await loadSettings()
      const image = typeof body.image === 'string' ? body.image : ''
      if (!image || image.length < 64) throw httpError(400, '缺少图片数据（image dataURL）。')
      if (!/^data:image\/(?:png|jpe?g|webp|bmp);base64,/i.test(image)) throw httpError(400, 'image 必须是 png/jpeg/webp/bmp 的 dataURL。')
      const base = normalizeOcrBase(body.url || settingsCache.ocrUrl || DEFAULT_OCR_URL)
      let r
      try {
        r = await fetchWithTimeout(base + '/ocr', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image }) }, Number(body.timeoutMs) || 90000)
      } catch (err) {
        throw httpError(502, '无法连接本地 OCR 服务（' + base + '）：' + sanitizeError(err) + '。请先运行 python scripts/ocr_server.py。')
      }
      if (!r.ok) {
        let detail = ''
        try { detail = (await r.text()).slice(0, 300) } catch { /* ignore */ }
        throw httpError(502, 'OCR 服务返回 HTTP ' + r.status + (detail ? '：' + detail.replace(/\s+/g, ' ') : ''))
      }
      let data
      try { data = await r.json() } catch { throw httpError(502, 'OCR 服务返回的不是有效 JSON。') }
      const norm = normalizeOcrResponse(data)
      sendJson(res, 200, { ok: true, count: norm.lines.length, lines: norm.lines, text: norm.text, url: base })
      return
    }

    if (method === 'POST' && sub === '/audit/save') {
      const body = await readJsonBody(req, MAX_BODY_BYTES)
      if (!body || typeof body !== 'object') throw httpError(400, '缺少审计内容。')
      const title = String(body.caseTitle || body.title || 'case').replace(/[^\w\u4e00-\u9fa5-]+/g, '_').slice(0, 48) || 'case'
      const fileName = Date.now() + '-' + title + '.json'
      const payload = {
        savedAt: new Date().toISOString(), pluginVersion: PLUGIN_VERSION,
        caseTitle: String(body.caseTitle || body.title || ''), audit: body.audit || null,
      }
      const text = JSON.stringify(payload, null, 2)
      if (text.length > 16 * 1024 * 1024) throw httpError(413, '审计内容过大（>16MB），请改用浏览器下载 JSON。')
      const dir = join(dataDir(), 'audit')
      try {
        await mkdir(dir, { recursive: true })
        await writeFile(join(dir, fileName), text, 'utf8')
      } catch (err) {
        throw httpError(500, '审计文件写入失败：' + sanitizeError(err))
      }
      sendJson(res, 200, { ok: true, fileName, path: join(dir, fileName), bytes: Buffer.byteLength(text) })
      return
    }

    throw httpError(404, '未知接口：' + method + ' ' + sub)
  }

  return async function handler(req, res) {
    if (!isTrustedRequest(req)) { sendJson(res, 403, { ok: false, error: '拒绝非回环或跨站来源的请求。' }); return }
    let url
    try { url = new URL(req.url || '/', 'http://' + ((req.headers && req.headers.host) || '127.0.0.1')) } catch {
      sendJson(res, 400, { ok: false, error: '请求 URL 无效。' }); return
    }
    try {
      await handle(req, res, url)
    } catch (err) {
      const status = err && err.status ? err.status : 500
      if (!res.writableEnded) sendJson(res, status, { ok: false, error: sanitizeError(err) })
      else { try { res.end() } catch { /* ignore */ } }
    }
  }
}
