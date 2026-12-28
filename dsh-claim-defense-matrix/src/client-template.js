// dsh-claim-defense-matrix client v2 — 请求权—抗辩矩阵 · 深度解析 / 双账本 / 要件说理 / 实证评测工作台
// Classic DSH Client-UI bundle: window.__ModuleLoader__.load({ id, factory(require) })
// 说明：本文件为模板，构建脚本会把 core / legal-kb / deep-pipeline / evaluation / extraction 依次内联到标记位置。
(function () {
/*__CLAIM_DEFENSE_CORE__*/
/*__LEGAL_KB__*/
/*__DEEP_PIPELINE__*/
/*__EVALUATION__*/

  window.__ModuleLoader__.load({
    id: 'dsh-claim-defense-matrix',
    factory: function (require) {
      const React = require('react')
      const h = React.createElement
      const { useState, useEffect, useMemo } = React
      const CORE = globalThis.__CLAIM_DEFENSE_CORE__
      if (!CORE) throw new Error('dsh-claim-defense-matrix: local core failed to load')
      const KB = globalThis.__CLAIM_DEFENSE_KB__
      const DEEP = globalThis.__CLAIM_DEFENSE_DEEP__
      const EVAL = globalThis.__CLAIM_DEFENSE_EVAL__
      if (!KB || !DEEP || !EVAL) throw new Error('dsh-claim-defense-matrix: v2 modules failed to load (legal-kb / deep-pipeline / evaluation)')
      const ORDER = CORE.ORDER
      const CONCEPTS = CORE.CONCEPTS
      const PAIRS = CORE.PAIRS
      const GUIDES = CORE.GUIDES
      const cleanText = CORE.cleanText
      const fillRoles = function (text, holder, other) {
        return String(text).replace(/\{H\}/g, holder).replace(/\{O\}/g, other)
      }

      // ===================== 本地案例原文识别（确定性规则 · 0 模型 / 0 token） =====================
/*__EXTRACTION__*/

      window.__claimDefenseCore = Object.assign({}, CORE, {
        extractFromText: extractFromText,
        extractDocxText: extractDocxText,
        extractPdfText: extractPdfText,
        readCaseDocumentFile: readCaseDocumentFile,
        normalizeDocumentText: normalizeDocumentText,
      })

      // ===================== v2 常量与浏览器侧工具函数 =====================
      const API_BASE = '/dsh-claim-defense-matrix/api'
      const DEFAULT_DEEP = {
        mode: 'host', provider: '', model: '',
        baseUrl: 'http://127.0.0.1:11434/v1', cloudModel: 'qwen2.5:7b', apiKey: '', saveApiKey: false, hasSavedKey: false,
        useOcr: false, ocrUrl: 'http://127.0.0.1:8866/ocr', autoDeep: false, llmCritic: true,
      }
      const COURT_VIEW_OPTIONS = ['支持', '部分支持', '不支持', '法院未回应']
      const PRIORITY_OPTIONS = ['', '主位', '备位']
      const OBLIGOR_TYPES = ['主债务人', '保证人', '其他']
      const OBLIGATION_TYPES = ['给付金钱', '交付标的物', '返还财产', '提供劳务', '不作为', '其他']
      const SOURCE_TYPES = ['合同', '法定', '裁判']
      const OBLIGATION_STATUS = ['存续', '已履行', '部分履行', '争议中', '已消灭', '不明']
      const VERIFICATION_LABEL = {
        exact: '逐字命中', loose: '空白归一命中', 'page-corrected': '页码已校正', 'human-approved': '人工确认', manual: '手工录入',
        unlocated: '未定位', unverified: '未核验', machine: '机器初稿',
      }
      // 浏览器内只有一个工作台实例；用于取消进行中的深度解析（不放进 React state，避免重渲染丢失引用）
      let runtimeAbort = null
      let storageQuotaWarned = false

      function pad2(n) { return String(n).padStart(2, '0') }
      function stamp() {
        const d = new Date()
        return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes())
      }
      function safeFileName(name, fallback) {
        const s = String(name == null ? '' : name).replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 48)
        return s || fallback || 'case'
      }
      function stageMaxTokens(stage) { return stage === 'facts' ? 6000 : (stage === 'critic' ? 2600 : 3600) }
      function verifLabel(v) { return VERIFICATION_LABEL[cleanText(v)] || cleanText(v) }
      function courtViewLabelOf(v) {
        const s = cleanText(v)
        if (!s) return ''
        if (s === '采纳') return '支持'
        if (s === '未采纳') return '不支持'
        if (s === '部分采纳') return '部分支持'
        return s
      }

      // 本机插件后端（仅回环）：统一 JSON 请求；后端错误以 { error } 形式返回
      async function apiRequest(path, init) {
        let res
        try {
          res = await fetch(API_BASE + path, init)
        } catch (err) {
          if (err && (err.name === 'AbortError' || /aborted/i.test(String(err.message || '')))) throw err
          const e = new Error('无法连接本机插件后端（' + (err && err.message ? err.message : String(err)) + '）。深度解析需在 DSH 客户端内运行；本地规则建模与导出不受影响。')
          e.network = true
          throw e
        }
        let text = ''
        try { text = await res.text() } catch (e2) { text = '' }
        let data = null
        try { data = text ? JSON.parse(text) : null } catch (e3) { data = null }
        if (!res.ok) {
          const msg = data && data.error ? String(data.error) : ('本机插件后端返回 HTTP ' + res.status)
          const e = new Error(msg)
          e.status = res.status
          if (res.status === 404 && !data) e.network = true
          throw e
        }
        if (!data || typeof data !== 'object') throw new Error('本机插件后端返回了无法解析的内容。')
        return data
      }
      function apiGet(path) {
        return apiRequest(path, { method: 'GET', headers: { accept: 'application/json' } })
      }
      function apiPost(path, body, signal) {
        return apiRequest(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: signal })
      }

      function downloadFile(fileName, content, mime) {
        const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'application/octet-stream' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        a.style.display = 'none'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(function () { try { URL.revokeObjectURL(url) } catch (e) { /* ignore */ } }, 1500)
      }
      function downloadJson(fileName, obj) { downloadFile(fileName, JSON.stringify(obj, null, 2), 'application/json;charset=utf-8') }
      function csvCell(v) {
        const s = v == null ? '' : String(v)
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
      }
      function toCsv(rows) {
        return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(',') }).join('\r\n')
      }
      function perCaseCsv(report) {
        const rows = [['caseId', 'title', 'groupId', 'matched', 'goldFacts', 'predFacts', 'matchedFacts', 'microF1', 'positionMacroF1', 'positionMacroF1Strict', 'courtViewAccuracy', 'anchorHitRate', 'missingQuoteRate', 'obligationsF1', 'normTimeAccuracy']]
        ;(report && report.perCase ? report.perCase : []).forEach(function (r) {
          const m = r.metrics || {}
          rows.push([r.caseId, r.title, r.groupId, r.matched ? 1 : 0, m.goldFacts, m.predFacts, m.matchedFacts, m.microF1, m.positionMacroF1, m.positionMacroF1Strict, m.courtViewAccuracy, m.anchorHitRate, m.missingQuoteRate, m.obligationsF1, m.normTimeAccuracy])
        })
        return toCsv(rows)
      }
      function fmtRate(v) {
        if (v == null || v === '' || !isFinite(Number(v))) return '—'
        return (Number(v) * 100).toFixed(1) + '%'
      }
      function fmtNum(v) { return v == null || v === '' || !isFinite(Number(v)) ? '—' : (Math.round(Number(v) * 10000) / 10000).toString() }

      // 要件检视 Markdown（用于下载与复制）
      function reasoningMarkdown(caseObj, r) {
        const rep = r || {}
        const c = caseObj || {}
        const L = []
        L.push('# 要件检视与说理报告')
        L.push('')
        L.push('**案件**：' + (c.title || '未命名案例'))
        if (c.caseNumber) L.push('**案号**：' + c.caseNumber)
        if (c.court) L.push('**法院**：' + c.court)
        if (c.causeOfAction) L.push('**案由**：' + c.causeOfAction)
        const ld = rep.legalDates || c.legalDates || {}
        L.push('**关键日期**：法律事实/合同 ' + (ld.factDate || ld.contractDate || '未填') + ' · 一审受理 ' + (ld.filingDate || '未填') + ' · 裁判 ' + (ld.judgmentDate || '未填'))
        L.push('**要件模板**：' + (rep.templateLabel || '未生成') + (rep.basisLabel ? '（' + rep.basisLabel + '）' : ''))
        L.push('')
        const reviews = rep.claimReviews || []
        if (!reviews.length) L.push('（尚未生成要件检视；请先在「要件检视与说理」页点击「生成本地要件检视」。）')
        reviews.forEach(function (cr) {
          L.push('## 诉请 ' + (cr.claimId || '') + '：' + (cr.claimText || ''))
          L.push('')
          L.push('- 当事人：' + (cr.claimant || '') + ' → ' + (cr.respondent || ''))
          L.push('- 裁判结果：' + (cr.outcome || '未标注') + '　｜　总体评价：' + (cr.overall || ''))
          L.push('')
          L.push('| 要件 | 侧别 | 举证方 | 状态 | 匹配条目 | 分析 | 规范 |')
          L.push('| --- | --- | --- | --- | --- | --- | --- |')
          ;(cr.elements || []).forEach(function (e) {
            const ids = (e.matchedFactIds || []).concat(e.matchedDefenseIds || [])
            L.push('| ' + [
              e.name || '', e.side || '', e.burdenParty || '', e.statusLabel || e.status || '',
              ids.length ? ids.join('、') : '—',
              String(e.analysis || '').replace(/\|/g, '\\|'),
              (e.normCitations || []).join('、'),
            ].join(' | ') + ' |')
          })
          L.push('')
          if (cr.unassignedFactIds && cr.unassignedFactIds.length) L.push('- 未归入任何要件的条目：' + cr.unassignedFactIds.join('、'))
          L.push('')
        })
        if ((rep.criticFindings || []).length) {
          L.push('## Critic 复核问题（' + rep.criticFindings.length + '）')
          L.push('')
          rep.criticFindings.forEach(function (it) {
            L.push('- [' + (it.severity || 'medium') + '] ' + (it.message || '') + ((it.relatedIds || []).length ? '（关联：' + it.relatedIds.join('、') + '）' : ''))
          })
          L.push('')
        }
        if ((rep.retrievedNorms || []).length) {
          L.push('## 检索到的规范与时点判断')
          L.push('')
          L.push('| 条文 | 文号/版本 | 有效期间 | 时点判断 | 说明 |')
          L.push('| --- | --- | --- | --- | --- |')
          rep.retrievedNorms.forEach(function (n) {
            L.push('| ' + [
              (n.citation || n.normId || '') + ' ' + String(n.text || '').slice(0, 60),
              (n.docNumber || '') + (n.version ? ' ' + n.version : ''),
              (n.effectiveFrom || '?') + '~' + (n.effectiveTo || '现行'),
              n.applicabilityLabel || n.applicability || '',
              String(n.applicabilityNote || '').replace(/\|/g, '\\|'),
            ].join(' | ') + ' |')
          })
          L.push('')
        }
        L.push('> 本报告为确定性规则初稿，仅供研究与写作辅助，须人工复核；分类落格不等于规范正当性。')
        return L.join('\n')
      }

      const STORAGE_KEY = 'dsh-claim-defense-matrix-library-v1' // 沿用 v1 存储键：v2 字段在载入时由 normalizeStoredCase 补齐
      const LEGACY_KEY = ''
      const TSTATUS = { consistent: '一致', contested: '低信任候选 · 需论证', mismatch: '不匹配', review: '需复核', unmapped: '未内置' }
      const makeId = function (prefix) {
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7)
      }
      const blankCase = function (n) {
        return {
          id: makeId('case'), title: '新案例 ' + (n || 1), source: '', parties: ['甲', '乙'], facts: [], events: [], claims: [], obligations: [],
          note: '', documentText: '', documentName: '', documentFormat: '', documentPages: 0, extraction: null,
          causeOfAction: '', caseNumber: '', court: '', procedure: '', groupId: '', partyRoles: {}, partyDetails: {},
          legalDates: {}, pageRanges: [], reasoning: null, courtFindings: [], pendingReview: [], extractionMeta: null,
        }
      }
      const normalizeStoredCase = function (raw, fallbackTitle) {
        const c = raw && typeof raw === 'object' ? raw : {}
        const rawParties = Array.isArray(c.parties) && c.parties.length ? c.parties : (Array.isArray(c.partyDetails) ? c.partyDetails : [])
        const parties = rawParties.map(function (p) { return cleanText(p && typeof p === 'object' ? (p.name || p.label) : p) }).filter(Boolean)
        const uniq = parties.filter(function (p, i) { return parties.indexOf(p) === i })
        const pageRanges = Array.isArray(c.pageRanges)
          ? c.pageRanges.filter(function (r) { return r && Number(r.page) > 0 }).map(function (r) { return { page: Number(r.page), start: Number(r.start) || 0, end: Number(r.end) || 0 } })
          : []
        return {
          id: cleanText(c.id) || makeId('case'),
          title: cleanText(c.title) || fallbackTitle || '未命名案例',
          source: cleanText(c.source),
          note: cleanText(c.note),
          parties: uniq.length >= 2 ? uniq : ['甲', '乙'],
          // 标注状态补齐：机器自动初稿（auto / 深度解析）记为「机器初稿」，其余手工条目视为「人工已核」
          facts: (Array.isArray(c.facts) ? c.facts : []).map(function (f) {
            if (!f || typeof f !== 'object') return f
            if (f.annotationStatus) return f
            return Object.assign({}, f, { annotationStatus: f.auto ? '机器初稿' : '人工已核' })
          }),
          events: Array.isArray(c.events) ? c.events : [],
          claims: Array.isArray(c.claims) ? c.claims : [],
          obligations: (Array.isArray(c.obligations) ? c.obligations : []).map(function (o) {
            if (!o || typeof o !== 'object') return o
            if (o.annotationStatus) return o
            return Object.assign({}, o, { annotationStatus: o.auto ? '机器初稿' : '人工已核' })
          }),
          causeOfAction: cleanText(c.causeOfAction),
          caseNumber: cleanText(c.caseNumber),
          court: cleanText(c.court),
          procedure: cleanText(c.procedure),
          groupId: cleanText(c.groupId),
          partyRoles: c.partyRoles && typeof c.partyRoles === 'object' ? c.partyRoles : {},
          partyDetails: Array.isArray(c.partyDetails) ? c.partyDetails : [],
          legalDates: c.legalDates && typeof c.legalDates === 'object' ? c.legalDates : {},
          pageRanges: pageRanges,
          reasoning: c.reasoning && typeof c.reasoning === 'object' ? c.reasoning : null,
          courtFindings: Array.isArray(c.courtFindings) ? c.courtFindings : [],
          pendingReview: Array.isArray(c.pendingReview) ? c.pendingReview : [],
          extractionMeta: c.extractionMeta && typeof c.extractionMeta === 'object' ? c.extractionMeta : null,
          documentText: typeof c.documentText === 'string' ? c.documentText : '',
          documentName: cleanText(c.documentName),
          documentFormat: cleanText(c.documentFormat),
          documentPages: Number(c.documentPages) > 0 ? Number(c.documentPages) : 0,
          extraction: c.extraction && typeof c.extraction === 'object' ? c.extraction : null,
        }
      }
      const clone = function (value) { return JSON.parse(JSON.stringify(value)) }
      const blankOblDraft = function () {
        return { debtor: '', creditor: '', obligorType: '主债务人', obligationType: '给付金钱', matter: '', content: '', amount: '', dueDate: '', sourceType: '合同', sourceBasis: '', status: '存续' }
      }
      const blankClaimDraft = function () { return { claimant: '', respondent: '', text: '', amount: '', basis: '' } }
      // 把任意 JSON 解析为案件数组（支持数组、{cases}、{predictions}、单案）
      function corpusFromJson(data) {
        if (Array.isArray(data)) return data.filter(function (x) { return x && typeof x === 'object' })
        if (data && typeof data === 'object') {
          if (Array.isArray(data.cases)) return data.cases.filter(function (x) { return x && typeof x === 'object' })
          if (Array.isArray(data.predictions)) return data.predictions.filter(function (x) { return x && typeof x === 'object' })
          if (Array.isArray(data.facts) || Array.isArray(data.obligations) || Array.isArray(data.claims)) return [data]
        }
        return []
      }
      function isCaseReviewed(c) {
        const facts = c && Array.isArray(c.facts) ? c.facts : []
        return facts.length > 0 && facts.every(function (f) { return f && f.annotationStatus === '人工已核' })
      }

      const DEMO_CASES = function () {
        return [
          {
            id: 'demo-sale-defense', title: '买卖合同货款攻防案（示例）', source: '内置示例', causeOfAction: '买卖合同纠纷',
            note: '演示发生主张、救济请求与三类抗辩的跨主体交锋，以及法院采纳态度自动标注。',
            parties: ['甲', '乙'],
            facts: [
              { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '货款', event: '履行期届满后', cnCategory: '请求权', remedy: '请求支付剩余货款10万元', courtView: '支持', section: '原告诉称', note: '甲主张已依约交货' },
              { id: 'F2', holder: '甲', counterparty: '乙', kind: 'remedyClaim', matter: '违约金', event: '履行期届满后', cnCategory: '救济请求', remedy: '请求支付逾期付款违约金', courtView: '部分支持', section: '原告诉称', note: '法院酌情调减违约金计算标准' },
              { id: 'F3', holder: '乙', counterparty: '甲', kind: 'barDef', matter: '货款', event: '履行期届满后', cnCategory: '先履行抗辩权', remedy: '在甲交付检验合格单据前拒绝付款', courtView: '不支持', section: '被告辩称', note: '法院认为交付单据非对待给付主给付义务' },
              { id: 'F4', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '货款', event: '履行期届满后', cnCategory: '权利消灭抗辩', remedy: '主张已转账清偿4万元', courtView: '支持', section: '被告辩称', note: '银行转账凭证被法院采信' },
              { id: 'F5', holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '货物交付', event: '履行期届满后', cnCategory: '事实否认', remedy: '否认收到第二批货物', courtView: '不支持', section: '被告辩称' },
              { id: 'F6', holder: '甲', counterparty: '乙', kind: 'rebuttal', matter: '货款', event: '履行期届满后', cnCategory: '再抗辩', remedy: '', courtView: '', section: '原告质证意见', note: '针对乙的先履行抗辩：甲主张双方一贯交易习惯为款到后三日内交单，单据不影响货款给付义务届期' },
            ],
            events: [],
          },
          {
            id: 'demo-main-backup', title: '借款清偿与主备位抗辩示例（含解除救济变迁）', source: '内置示例', causeOfAction: '民间借贷纠纷',
            legalDates: { contractDate: '2023-03-01', factDate: '2023-03-01', filingDate: '2025-05-10', judgmentDate: '2025-09-01' },
            note: '演示主位/备位抗辩通过「法律阶段/主备位(event)」分栏后互不冲突，以及形成行为引起的救济转化。',
            parties: ['甲', '乙'],
            facts: [
              { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', event: '', cnCategory: '请求权', remedy: '请求偿还借款本金20万元', section: '原告诉称' },
              { id: 'F2', holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '借款', event: '主位抗辩', priority: '主位', cnCategory: '事实否认', remedy: '否认收到其中5万元现金交付', section: '被告辩称', note: '与 F3 处于不同主备位层级，不报冲突' },
              { id: 'F3', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', event: '备位抗辩', priority: '备位', modality: '假设性备位', cnCategory: '权利消灭抗辩', remedy: '备位主张即便借款成立，其中5万元亦已清偿', section: '被告辩称' },
              { id: 'F4', holder: '乙', counterparty: '甲', kind: 'barDef', matter: '借款', event: '', cnCategory: '诉讼时效抗辩', remedy: '主张债权已超过三年诉讼时效', section: '被告辩称' },
              { id: 'F5', holder: '甲', counterparty: '乙', kind: 'rebuttal', matter: '诉讼时效', event: '', cnCategory: '再抗辩', remedy: '', section: '原告回应', note: '针对时效抗辩：主张乙曾于2025年书面承诺还款，构成诉讼时效中断（民法典第195条）' },
            ],
            events: [
              { id: 'E1', time: '2025-06-01', actor: '乙', counterparty: '甲', trigger: '乙向甲发送部分还款承诺函并承诺分期清偿', matter: '诉讼时效', beforeKind: 'barDef', afterKind: 'rebuttal', remedy: '诉讼时效中断并重新计算（第195条）' },
            ],
          },
        ]
      }

      function loadLibrary() {
        try {
          const raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY)
          if (raw) {
            const data = JSON.parse(raw)
            if (data && Array.isArray(data.cases) && data.cases.length) {
              const cases = data.cases.map(function (c) { return normalizeStoredCase(c) })
              return { activeId: cases.some(function (c) { return c.id === data.activeId }) ? data.activeId : cases[0].id, cases: cases }
            }
          }
          const legacy = window.localStorage && window.localStorage.getItem(LEGACY_KEY)
          if (legacy) {
            const old = JSON.parse(legacy)
            if (old && Array.isArray(old.facts)) {
              const c = normalizeStoredCase({ id: 'legacy-case', title: old.title, facts: old.facts }, '我保存的案例')
              return { activeId: c.id, cases: [c].concat(DEMO_CASES().map(function (x) { return normalizeStoredCase(x) })) }
            }
          }
        } catch (err) { /* storage is optional */ }
        const demos = DEMO_CASES().map(function (x) { return normalizeStoredCase(x) })
        return { activeId: demos[0].id, cases: demos }
      }

      const CSS = `
.cd-root { --cd-ink:#e8eefc; --cd-muted:#8ea5c8; --cd-line:rgba(145,170,210,.22); --cd-card:rgba(17,27,48,.82); color:var(--cd-ink); background:radial-gradient(1200px 600px at 15% -10%,rgba(74,112,170,.28),transparent 60%),linear-gradient(180deg,#0c1322,#101a2e 40%,#0b1220); flex:1 1 0; height:100%; min-height:0; overflow:hidden; box-sizing:border-box; padding:0; font-family:Inter,"Segoe UI","Microsoft YaHei",sans-serif; font-size:14px; }
.cd-shell { display:grid; grid-template-columns:clamp(430px,29vw,500px) minmax(0,1fr); height:100%; min-height:0; }
.cd-rail { min-width:0; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; padding:20px 22px 40px; border-right:1px solid var(--cd-line); background:linear-gradient(180deg,rgba(7,13,24,.88),rgba(10,18,34,.64)); }
.cd-rail .cd-card { background:transparent; border:0; box-shadow:none; padding:0; margin-bottom:18px; }
.cd-rail .cd-merge-grid { grid-template-columns:1fr; gap:18px; }
.cd-rail .cd-grid3 { grid-template-columns:1fr 1fr; gap:0 14px; }
.cd-rail .cd-case-list { max-height:260px; }
.cd-rail .cd-subpanel { background:rgba(8,15,28,.42); padding:14px; }
.cd-rail .cd-subhead { align-items:flex-start; }
.cd-rail .cd-label { font-size:12px; margin-top:11px; }
.cd-brand { margin-bottom:14px; }
.cd-brand-title { margin:0 0 6px; font-size:20px; line-height:1.2; font-weight:700; }
.cd-brand-title span { color:#8fb8ea; }
.cd-brand-sub { margin:0; color:var(--cd-muted); font-size:11.5px; line-height:1.6; }
.cd-stage { min-width:0; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; padding:26px 30px 50px; }
.cd-relation-form .cd-subhead { margin-bottom:4px; }
.cd-relation-form .cd-input-area { min-height:72px; }
.cd-form-actions { margin-top:12px; }
.cd-form-actions .cd-btn { width:100%; padding:10px 12px; }
.cd-stage-head { display:flex; justify-content:space-between; gap:20px; align-items:flex-start; margin-bottom:4px; }
.cd-saved { white-space:nowrap; padding-top:10px; }
.cd-intro-grid { display:grid; grid-template-columns:minmax(0,.95fr) minmax(0,1.35fr); gap:14px; align-items:start; }
.cd-lower-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:14px; align-items:start; }
.cd-doc-meta { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
.cd-doc-meta span { border:1px solid var(--cd-line); border-radius:999px; padding:3px 8px; background:rgba(111,151,204,.1); color:#c8d8ee; font-size:10px; }
.cd-doc-role { margin:6px 0; color:#d9c18a; font-size:11px; line-height:1.6; }
.cd-doc-warn { margin:6px 0; padding:7px 9px; border:1px solid rgba(239,201,110,.3); border-radius:7px; background:rgba(239,201,110,.08); color:#e8d09d; font-size:11px; line-height:1.6; }
.cd-unmatched { margin-top:8px; }
.cd-unmatched summary { cursor:pointer; color:#9fc9f5; font-size:11px; }
.cd-snippet { display:block; width:100%; margin-top:6px; padding:7px 9px; text-align:left; cursor:pointer; border:1px solid var(--cd-line); border-radius:7px; background:rgba(8,15,28,.42); color:#b9cbe5; font:inherit; font-size:11px; line-height:1.55; }
.cd-snippet:hover { border-color:#c7a35e; color:#f0dfb8; }
.cd-doc-preview { box-sizing:border-box; width:100%; margin-top:10px; min-height:130px; resize:vertical; overflow:auto; padding:10px; border:1px solid var(--cd-line); border-radius:8px; background:rgba(4,9,18,.54); color:#c9d8ed; font-family:ui-monospace,Consolas,monospace; font-size:11px; line-height:1.65; outline:none; }
.cd-doc-empty .cd-toolbar-row { justify-content:center; }
.cd-input-area { resize:vertical; min-height:64px; line-height:1.55; }
.cd-no-bill { display:inline-block; margin-bottom:14px; }
.cd-wrap { max-width:1440px; margin:0 auto; }
.cd-hero { display:flex; justify-content:space-between; gap:20px; align-items:flex-start; margin-bottom:18px; }
.cd-kicker { color:#c39a55; letter-spacing:.16em; font-size:11px; text-transform:uppercase; margin-bottom:6px; }
.cd-title { font-size:30px; line-height:1.15; margin:0 0 8px; font-weight:700; }
.cd-title span { color:#8fb8ea; }
.cd-sub { margin:0; color:var(--cd-muted); max-width:840px; line-height:1.65; }
.cd-no-bill { border:1px solid rgba(123,211,247,.28); background:rgba(63,118,169,.18); color:#b6def7; border-radius:999px; padding:8px 13px; font-size:12px; white-space:nowrap; }
.cd-no-bill i { display:inline-block; width:7px; height:7px; border-radius:50%; background:#55d68c; margin-right:7px; }
.cd-metrics { display:grid; grid-template-columns:repeat(5,1fr); gap:12px; margin:16px 0; }
.cd-metric { background:var(--cd-card); border:1px solid var(--cd-line); border-radius:12px; padding:12px 14px; display:flex; flex-direction:column; gap:5px; }
.cd-metric span { color:var(--cd-muted); font-size:12px; }
.cd-metric strong { font-size:24px; line-height:1; }
.cd-metric.is-danger strong { color:#ff978d; } .cd-metric.is-warn strong { color:#efc96e; } .cd-metric.is-ok strong { color:#85dfae; }
.cd-card { background:var(--cd-card); border:1px solid var(--cd-line); border-radius:14px; padding:16px; margin-bottom:14px; box-shadow:0 14px 36px rgba(0,0,0,.18); }
.cd-matrix-focus { border-color:rgba(201,162,91,.55); background:linear-gradient(180deg,rgba(23,36,63,.94),rgba(15,25,45,.88)); box-shadow:0 0 0 1px rgba(201,162,91,.16),0 22px 50px rgba(0,0,0,.28); }
.cd-matrix-focus .cd-panel-title { color:#f3dfb4; }
.cd-panel-head { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:12px; }
.cd-panel-title { margin:0; font-size:15px; font-weight:650; }
.cd-mini { color:var(--cd-muted); font-size:11px; line-height:1.5; }
.cd-label { display:block; color:#b8c7de; font-size:12px; margin:10px 0 5px; }
.cd-input,.cd-select { box-sizing:border-box; width:100%; background:rgba(7,13,24,.6); border:1px solid var(--cd-line); color:var(--cd-ink); border-radius:8px; padding:9px 10px; font:inherit; outline:none; }
.cd-input:focus,.cd-select:focus { border-color:#6ea7e8; box-shadow:0 0 0 2px rgba(110,167,232,.16); }
.cd-grid2 { display:grid; grid-template-columns:1fr 1fr; gap:0 12px; }
.cd-grid3 { display:grid; grid-template-columns:1fr 1fr 1fr; gap:0 10px; }
.cd-merge-grid { display:grid; grid-template-columns:minmax(0,.95fr) minmax(0,1.25fr); gap:14px; align-items:start; }
.cd-subpanel { border:1px solid var(--cd-line); border-radius:10px; padding:12px; background:rgba(8,15,28,.25); }
.cd-subhead { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px; }
.cd-subtitle { margin:0; font-size:13px; font-weight:650; color:#dce9fb; }
.cd-compare-section + .cd-compare-section { margin-top:14px; padding-top:14px; border-top:1px dashed var(--cd-line); }
.cd-compare-section .cd-subtitle { margin-bottom:8px; }
.cd-btn { cursor:pointer; border:1px solid transparent; border-radius:8px; padding:9px 12px; font:inherit; font-size:13px; background:#e9eefb; color:#14213a; font-weight:600; }
.cd-btn:hover { filter:brightness(1.06); }
.cd-btn:disabled { opacity:.45; cursor:not-allowed; filter:none; }
.cd-btn-primary { background:linear-gradient(135deg,#f1d59b,#c9a25b); color:#211607; }
.cd-btn-ghost { background:rgba(117,157,210,.12); color:#dbe8fb; border-color:var(--cd-line); font-weight:500; }
.cd-btn-sm { padding:4px 8px; font-size:11px; border-radius:6px; }
.cd-linkbtn { cursor:pointer; border:none; background:none; color:#9fc9f5; padding:2px 0; font:inherit; font-size:12px; text-decoration:underline; text-underline-offset:3px; }
.cd-toolbar-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:10px; }
.cd-filebtn { display:inline-flex; align-items:center; gap:6px; }
.cd-stack { display:flex; flex-direction:column; gap:8px; }
.cd-presets { display:flex; gap:8px; flex-wrap:wrap; margin-top:10px; }
.cd-preset { cursor:pointer; padding:7px 10px; border-radius:7px; border:1px solid var(--cd-line); background:rgba(125,165,215,.1); color:#d5e3f7; font:inherit; font-size:12px; }
.cd-case-list { display:flex; flex-direction:column; gap:7px; margin-top:12px; max-height:300px; overflow:auto; }
.cd-case-item { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:10px 12px; border:1px solid var(--cd-line); border-radius:9px; background:rgba(8,15,28,.38); }
.cd-case-item.is-active { border-color:#c7a35e; background:rgba(199,163,94,.1); }
.cd-case-main { min-width:0; cursor:pointer; text-align:left; border:none; background:none; color:inherit; font:inherit; padding:0; }
.cd-case-title { font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.cd-case-meta { color:var(--cd-muted); font-size:11px; margin-top:3px; }
.cd-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.25fr); gap:14px; align-items:start; }
.cd-status { margin-top:12px; padding:9px 11px; border-radius:8px; background:rgba(106,153,220,.12); border:1px solid rgba(106,153,220,.24); color:#c1d9f8; font-size:12px; line-height:1.6; }
.cd-error { background:rgba(255,120,110,.12); border-color:rgba(255,120,110,.35); color:#ffd6d2; }
.cd-facts { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; max-height:370px; overflow:auto; }
.cd-fact { border:1px solid var(--cd-line); border-radius:9px; padding:10px; background:rgba(7,13,24,.35); }
.cd-fact-top { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.cd-fid { font-family:ui-monospace,Consolas,monospace; color:#c5a76b; font-size:11px; }
.cd-fact-holder { color:#dce9fb; font-size:12px; }
.cd-fact-matter { margin:6px 0 3px; color:var(--cd-ink); line-height:1.55; }
.cd-fact-sub { color:var(--cd-muted); font-size:11px; line-height:1.55; }
.cd-kind-pill { cursor:pointer; border:1px solid rgba(166,196,236,.3); border-radius:999px; background:rgba(126,171,231,.14); color:#cfe2fb; padding:3px 8px; font-size:11px; }
.cd-kind-pill.is-second { background:rgba(200,164,96,.15); border-color:rgba(200,164,96,.38); color:#edd9ad; }
.cd-iconbtn { cursor:pointer; margin-left:auto; border:none; background:none; color:#8ea5c8; font-size:16px; line-height:1; }
.cd-iconbtn:hover { color:#ff9e96; }
.cd-empty { color:var(--cd-muted); font-size:12px; padding:14px; text-align:center; border:1px dashed var(--cd-line); border-radius:9px; line-height:1.7; }
.cd-matrix-scroll { overflow:auto; }
.cd-mrow { display:grid; grid-template-columns:170px repeat(8,minmax(74px,1fr)); gap:6px; align-items:stretch; min-width:860px; }
.cd-mhead { margin-bottom:6px; }
.cd-mheadcell,.cd-mlabel { background:rgba(86,126,184,.16); border-radius:7px; padding:7px 5px; text-align:center; }
.cd-mheadcell { display:flex; flex-direction:column; gap:2px; }
.cd-zh { font-size:12px; } .cd-en { font-size:9px; color:var(--cd-muted); }
.cd-mheadcell.is-second { background:rgba(166,132,66,.15); }
.cd-party { display:flex; flex-direction:column; justify-content:center; padding:6px 8px; background:rgba(8,15,28,.45); border-radius:7px; overflow-wrap:anywhere; }
.cd-party small { color:var(--cd-muted); margin-top:2px; }
.cd-cell { min-height:62px; cursor:pointer; border:1px solid var(--cd-line); border-radius:7px; background:rgba(9,16,29,.34); padding:6px; display:flex; flex-direction:column; gap:4px; align-items:flex-start; color:inherit; font:inherit; }
.cd-cell.has-explicit { border-color:rgba(242,198,109,.45); background:rgba(242,198,109,.08); }
.cd-cell.has-derived { border-color:rgba(123,211,247,.35); }
.cd-cell.is-selected { outline:2px solid #91bff0; outline-offset:1px; }
.cd-chip { font-size:9px; padding:2px 5px; border-radius:4px; background:rgba(242,198,109,.18); color:#ecd19a; }
.cd-chip-de { background:rgba(123,211,247,.15); color:#b9e0f8; }
.cd-dash { color:#4f6482; }
.cd-selected { margin-top:12px; border:1px solid var(--cd-line); border-radius:10px; padding:12px; background:rgba(8,15,28,.4); }
.cd-selected-empty { color:var(--cd-muted); font-size:12px; line-height:1.65; }
.cd-selected-kicker { color:#c8a45e; font-size:10px; letter-spacing:.12em; margin-bottom:6px; }
.cd-selected-title { font-size:16px; margin-bottom:6px; }
.cd-selected-title small { color:var(--cd-muted); font-size:11px; }
.cd-selected-row { margin-top:7px; color:#c7d5e9; font-size:12px; line-height:1.6; }
.cd-guide-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px; }
.cd-guide-box { border:1px solid var(--cd-line); border-radius:8px; padding:10px; background:rgba(65,95,140,.1); }
.cd-guide-title { font-weight:600; margin-bottom:6px; font-size:12px; }
.cd-guide-standard,.cd-caution,.cd-guide-empty { font-size:11px; color:var(--cd-muted); line-height:1.65; }
.cd-caution { color:#e8c986; margin-top:6px; }
.cd-why-list { display:flex; flex-direction:column; gap:5px; margin:6px 0; }
.cd-why-item { font-size:11px; line-height:1.65; color:#c6d6ea; }
.cd-needs { margin:0; padding-left:18px; color:#c6d6ea; font-size:11px; line-height:1.7; }
.cd-matter { border:1px solid var(--cd-line); border-radius:9px; padding:10px; margin-bottom:8px; background:rgba(8,15,28,.35); }
.cd-matter.is-conflict { border-color:rgba(255,120,110,.4); }
.cd-matter.is-warning { border-color:rgba(239,201,110,.4); }
.cd-matter-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:6px; }
.cd-matter-title { font-size:12px; line-height:1.55; } .cd-matter-title b { color:var(--cd-muted); margin-right:4px; }
.cd-badge { white-space:nowrap; font-size:10px; border-radius:999px; padding:3px 8px; background:rgba(123,211,247,.14); color:#b9e0f8; }
.cd-badge-conflict { background:rgba(255,120,110,.16); color:#ffb4ad; }
.cd-badge-warning { background:rgba(239,201,110,.16); color:#efd293; }
.cd-badge-consistent { background:rgba(85,214,140,.15); color:#93e3b7; }
.cd-side { border-top:1px dashed var(--cd-line); padding:6px 0; font-size:11px; line-height:1.65; color:#b9cbe5; }
.cd-side-title { color:#dbe8fb; } .cd-side-row b { color:var(--cd-muted); font-weight:500; }
.cd-tag { display:inline-block; margin:2px 3px 0 0; padding:2px 6px; border-radius:4px; background:rgba(242,198,109,.14); color:#ebd19a; font-size:10px; }
.cd-tag-derived { background:rgba(123,211,247,.13); color:#b9e0f8; }
.cd-issue { margin-top:5px; padding:6px 8px; border-radius:6px; font-size:11px; line-height:1.6; background:rgba(239,201,110,.1); color:#e8d09d; }
.cd-issue.error { background:rgba(255,120,110,.12); color:#ffc4be; }
.cd-export-actions { display:flex; gap:8px; flex-wrap:wrap; margin:10px 0; }
.cd-memo-details summary { cursor:pointer; color:#9fc9f5; font-size:12px; }
.cd-memo { white-space:pre-wrap; overflow:auto; max-height:320px; margin:10px 0 0; padding:12px; border-radius:8px; background:rgba(4,9,18,.6); border:1px solid var(--cd-line); color:#cbd9ec; font-size:11px; line-height:1.65; }
.cd-footer { color:#7990b4; font-size:11px; margin-top:18px; display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; }
.cd-event { border:1px solid var(--cd-line); border-radius:8px; padding:8px 10px; margin-top:7px; background:rgba(8,15,28,.35); font-size:11px; line-height:1.65; color:#bed0e8; }
.cd-event b { color:#e8d09d; }
.cd-tags { display:flex; flex-wrap:wrap; gap:5px; margin-top:8px; }
.cd-party-chip { display:inline-flex; align-items:center; gap:5px; border:1px solid var(--cd-line); border-radius:999px; padding:3px 8px; font-size:11px; color:#d7e5f8; background:rgba(111,151,204,.1); }
.cd-party-chip button { border:none; background:none; color:#93a9c6; cursor:pointer; padding:0; }
.cd-trans { border-top:1px dashed var(--cd-line); padding:8px 0; font-size:11px; line-height:1.65; color:#c3d3e8; }
.cd-trans b { color:#e8d09d; } .cd-trans small { color:var(--cd-muted); display:block; margin-top:3px; }
@media (max-width:1180px) { .cd-shell { grid-template-columns:1fr; height:auto; min-height:0; } .cd-root { overflow-y:auto; } .cd-rail { overflow:visible; border-right:0; border-bottom:1px solid var(--cd-line); } .cd-stage { overflow:visible; } .cd-intro-grid,.cd-lower-grid { grid-template-columns:1fr; } .cd-metrics { grid-template-columns:repeat(3,1fr); } }
@media (max-width:760px) { .cd-stage { padding:16px 12px 45px; } .cd-rail { padding:14px 12px 20px; } .cd-stage-head { flex-direction:column; gap:4px; } .cd-metrics { grid-template-columns:1fr 1fr; } .cd-grid2,.cd-grid3,.cd-guide-grid { grid-template-columns:1fr; } .cd-title { font-size:24px; } }
`
      // v2 追加样式（标签页 / 进度 / 表格 / 评测 / 待确认队列 / PDF 预览）
      const CSS_EXTRA = `
.cd-metrics-6 { grid-template-columns:repeat(6,1fr); }
.cd-tabs { display:flex; gap:8px; flex-wrap:wrap; margin:16px 0 14px; border-bottom:1px solid var(--cd-line); padding-bottom:10px; }
.cd-tab { cursor:pointer; border:1px solid var(--cd-line); background:rgba(117,157,210,.08); color:#c9d9ef; border-radius:999px; padding:8px 14px; font:inherit; font-size:12px; }
.cd-tab.is-active { background:linear-gradient(135deg,#f1d59b,#c9a25b); color:#211607; border-color:transparent; font-weight:650; }
.cd-progress { margin-top:10px; border:1px solid var(--cd-line); border-radius:8px; padding:9px 11px; background:rgba(8,15,28,.4); font-size:11px; color:#c7d5e9; line-height:1.6; }
.cd-progress-bar { height:6px; border-radius:999px; background:rgba(110,167,232,.18); overflow:hidden; margin-bottom:6px; }
.cd-progress-bar i { display:block; height:100%; background:linear-gradient(90deg,#6ea7e8,#f1d59b); border-radius:999px; }
.cd-check { display:inline-flex; align-items:center; gap:6px; color:#c7d5e9; font-size:12px; cursor:pointer; margin:8px 12px 0 0; }
.cd-check input { accent-color:#c9a25b; }
.cd-badge-ok { background:rgba(85,214,140,.15); color:#93e3b7; }
.cd-badge-warn { background:rgba(239,201,110,.16); color:#efd293; }
.cd-badge-muted { background:rgba(145,170,210,.12); color:#9fb4d2; }
.cd-obl-list { display:flex; flex-direction:column; gap:8px; }
.cd-obl-item { border:1px solid var(--cd-line); border-radius:9px; padding:10px; background:rgba(7,13,24,.35); }
.cd-table { width:100%; border-collapse:collapse; font-size:11px; line-height:1.55; }
.cd-table th, .cd-table td { border:1px solid var(--cd-line); padding:6px 7px; text-align:left; vertical-align:top; }
.cd-table th { background:rgba(86,126,184,.16); color:#dbe8fb; font-weight:600; white-space:nowrap; }
.cd-table-wrap { overflow:auto; margin-top:8px; }
.cd-kv { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; margin:8px 0; }
.cd-kv-item { border:1px solid var(--cd-line); border-radius:8px; padding:8px 10px; background:rgba(8,15,28,.35); }
.cd-kv-item b { display:block; font-size:17px; color:#f0dfb8; }
.cd-kv-item span { color:var(--cd-muted); font-size:11px; }
.cd-norm-item { border:1px solid var(--cd-line); border-radius:8px; padding:9px 10px; margin-top:7px; background:rgba(8,15,28,.35); font-size:11px; line-height:1.65; }
.cd-norm-title { font-size:12px; color:#e8d09d; font-weight:600; }
.cd-pdf-frame { width:100%; height:460px; margin-top:8px; border:1px solid var(--cd-line); border-radius:8px; background:#0a1120; }
.cd-eval-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; align-items:start; }
.cd-review-item { border:1px solid rgba(239,201,110,.35); border-radius:9px; padding:10px; background:rgba(239,201,110,.06); margin-bottom:8px; }
.cd-issue-list { margin:8px 0 0; padding-left:18px; color:#e8d09d; font-size:11px; line-height:1.7; }
@media (max-width:1180px) { .cd-metrics-6 { grid-template-columns:repeat(3,1fr); } }
@media (max-width:760px) { .cd-metrics-6 { grid-template-columns:1fr 1fr; } .cd-eval-grid, .cd-kv { grid-template-columns:1fr; } }
`

      function Metric(props) {
        return h('div', { className: 'cd-metric ' + (props.tone || ''), 'data-testid': props.testid || undefined },
          h('span', null, props.label),
          h('strong', null, props.value))
      }

      function ClaimDefenseWorkbench() {
        // ---------- 全部 hooks 无条件顶层声明（顺序稳定） ----------
        const [library, setLibrary] = useState(loadLibrary)
        const [message, setMessage] = useState('已载入本地案例库（v2）。本地规则建模、上传识别与 Excel 导出都在浏览器本地完成、0 token；「深度解析」为按需选项，需在 DSH 客户端内由深度解析卡片手动触发，调用前会显示当前模式与模型。')
        const [busy, setBusy] = useState(false)
        const [savedAt, setSavedAt] = useState('')
        const [viewTab, setViewTab] = useState('matrix')
        const [selected, setSelected] = useState(null)
        const [holder, setHolder] = useState('甲')
        const [counterparty, setCounterparty] = useState('乙')
        const [kind, setKind] = useState('occurAssert')
        const [matter, setMatter] = useState('')
        const [factEvent, setFactEvent] = useState('')
        const [priority, setPriority] = useState('')
        const [remedy, setRemedy] = useState('')
        const [cnCategory, setCnCategory] = useState('')
        const [note, setNote] = useState('')
        const [courtView, setCourtView] = useState('')
        const [pairHolder, setPairHolder] = useState('甲')
        const [pairOther, setPairOther] = useState('乙')
        const [newParty, setNewParty] = useState('')
        const [eventForm, setEventForm] = useState({ time: '', actor: '甲', counterparty: '乙', trigger: '', matter: '', beforeKind: '', afterKind: '', remedy: '', note: '' })
        // 文书预览（PDF iframe）
        const [previewOpen, setPreviewOpen] = useState(false)
        const [previewPage, setPreviewPage] = useState(1)
        // 深度解析设置与运行状态
        const [deep, setDeep] = useState(DEFAULT_DEEP)
        const [apiInfo, setApiInfo] = useState({ checked: false, ok: false, error: '' })
        const [llmInfo, setLlmInfo] = useState(null)
        const [ocrCheck, setOcrCheck] = useState(null)
        const [run, setRun] = useState(null)
        const [audits, setAudits] = useState({})
        // 义务账本 / 诉请编辑
        const [oblDraft, setOblDraft] = useState(blankOblDraft)
        const [oblEditId, setOblEditId] = useState('')
        const [claimDraft, setClaimDraft] = useState(blankClaimDraft)
        // 要件检视与法条检索
        const [normQuery, setNormQuery] = useState('')
        const [normDates, setNormDates] = useState({ factDate: '', filingDate: '', judgmentDate: '' })
        const [normResults, setNormResults] = useState(null)
        // 评测工作台
        const [gold, setGold] = useState({ name: '', cases: [] })
        const [predImport, setPredImport] = useState({ name: '', cases: [] })
        const [predSource, setPredSource] = useState('library')
        const [evalReport, setEvalReport] = useState(null)
        const [annotA, setAnnotA] = useState({ name: '', cases: [] })
        const [annotB, setAnnotB] = useState({ name: '', cases: [] })
        const [kappaReport, setKappaReport] = useState(null)
        const [splitInfo, setSplitInfo] = useState(null)
        const [subN, setSubN] = useState('30')
        const [subInfo, setSubInfo] = useState(null)

        const active = library.cases.find(function (c) { return c.id === library.activeId }) || library.cases[0] || null
        const analysis = useMemo(function () {
          if (!active) return null
          try { return CORE.analyzeCase(active) } catch (err) { return { error: err && err.message ? err.message : String(err) } }
        }, [active])
        const caseSummaries = useMemo(function () {
          return library.cases.map(function (c) {
            try {
              const a = CORE.analyzeCase(c)
              return { id: c.id, ok: true, stats: a.stats }
            } catch (err) { return { id: c.id, ok: false, error: err && err.message ? err.message : String(err) } }
          })
        }, [library.cases])

        // 本地持久化：配额溢出时退回精简副本（去掉原文）并提示导出 JSON 备份
        useEffect(function () {
          try {
            window.localStorage && window.localStorage.setItem(STORAGE_KEY, JSON.stringify(library))
            const d = new Date()
            setSavedAt(pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()))
          } catch (err) {
            try {
              const slim = { activeId: library.activeId, cases: library.cases.map(function (c) { return Object.assign({}, c, { documentText: '', pageRanges: [] }) }) }
              window.localStorage && window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slim))
              if (!storageQuotaWarned) {
                storageQuotaWarned = true
                setMessage('本地存储空间不足：含文书原文的完整案例库未能全部写入浏览器 localStorage（案例、条目与解析结果已保存）。请用左侧「导出案例库备份 JSON」保存含原文的完整备份；下次可再导入恢复。')
              }
            } catch (err2) { /* storage is optional */ }
          }
        }, [library])

        useEffect(function () {
          setSelected(null)
          setPreviewOpen(false)
          setPreviewPage(1)
          setOblEditId('')
          setOblDraft(blankOblDraft())
          setClaimDraft(blankClaimDraft())
          if (!active) return
          const ps = Array.isArray(active.parties) && active.parties.length >= 2 ? active.parties : ['甲', '乙']
          setPairHolder(ps[0]); setPairOther(ps[1]); setHolder(ps[0]); setCounterparty(ps[1])
          setEventForm(function (prev) { return Object.assign({}, prev, { actor: ps[0], counterparty: ps[1] }) })
        }, [active && active.id])

        // 启动时探测本机插件后端（设置 / 宿主模型列表）
        useEffect(function () {
          bootstrapBackend()
        }, [])

        const parties = active && Array.isArray(active.parties) && active.parties.length >= 2 ? active.parties : ['甲', '乙']
        const safeHolder = parties.indexOf(holder) >= 0 ? holder : parties[0]
        const others = parties.filter(function (p) { return p !== safeHolder })
        const safeCounterparty = others.indexOf(counterparty) >= 0 ? counterparty : others[0]
        const pairOthers = parties.filter(function (p) { return p !== pairHolder })
        const safePairHolder = parties.indexOf(pairHolder) >= 0 ? pairHolder : parties[0]
        const safePairOther = pairOthers.indexOf(pairOther) >= 0 ? pairOther : pairOthers[0]
        const safeActor = parties.indexOf(eventForm.actor) >= 0 ? eventForm.actor : parties[0]
        const eventOthers = parties.filter(function (p) { return p !== safeActor })
        const safeEventCp = eventOthers.indexOf(eventForm.counterparty) >= 0 ? eventForm.counterparty : eventOthers[0]
        // 义务/诉请草稿的合法主体回退
        const oblDebtor = parties.indexOf(oblDraft.debtor) >= 0 ? oblDraft.debtor : parties[0]
        const oblCreditorCands = parties.filter(function (p) { return p !== oblDebtor })
        const oblCreditor = oblCreditorCands.indexOf(oblDraft.creditor) >= 0 ? oblDraft.creditor : oblCreditorCands[0]
        const claimClaimant = parties.indexOf(claimDraft.claimant) >= 0 ? claimDraft.claimant : parties[0]
        const claimOthers = parties.filter(function (p) { return p !== claimClaimant })
        const claimRespondent = claimOthers.indexOf(claimDraft.respondent) >= 0 ? claimDraft.respondent : claimOthers[0]
        const stats = analysis && !analysis.error ? analysis.stats : null
        const draftConcept = CONCEPTS[kind]
        const pendingList = active && Array.isArray(active.pendingReview) ? active.pendingReview : []
        const running = !!(run && run.running)

        function applyPatch(patch, okMessage) {
          if (!active) return false
          const changes = typeof patch === 'function' ? patch(active) : patch
          const candidate = Object.assign({}, active, changes)
          try { CORE.analyzeCase(candidate) } catch (err) {
            setMessage('未保存：' + (err && err.message ? err.message : String(err)))
            return false
          }
          setLibrary(function (prev) {
            return Object.assign({}, prev, { cases: prev.cases.map(function (c) { return c.id === active.id ? candidate : c }) })
          })
          if (okMessage) setMessage(okMessage)
          return true
        }
        function commitCase(candidate, okMessage) {
          try { CORE.analyzeCase(candidate) } catch (err) {
            setMessage('未保存：' + (err && err.message ? err.message : String(err)))
            return false
          }
          setLibrary(function (prev) {
            return Object.assign({}, prev, { cases: prev.cases.map(function (c) { return c.id === candidate.id ? candidate : c }) })
          })
          if (okMessage) setMessage(okMessage)
          return true
        }

        function changeTitle(e) { applyPatch({ title: e.target.value }) }

        function addCase() {
          const c = normalizeStoredCase(blankCase(library.cases.length + 1))
          setLibrary(function (prev) { return { activeId: c.id, cases: prev.cases.concat([c]) } })
          setMessage('已新建案例。可上传文书或手动添加攻防主张、义务与诉请。')
        }
        function selectCase(id) { setLibrary(function (prev) { return Object.assign({}, prev, { activeId: id }) }) }
        function removeCase(id) {
          setLibrary(function (prev) {
            const remaining = prev.cases.filter(function (c) { return c.id !== id })
            if (!remaining.length) { const b = normalizeStoredCase(blankCase(1)); return { cases: [b], activeId: b.id } }
            return { cases: remaining, activeId: prev.activeId === id ? remaining[0].id : prev.activeId }
          })
          setMessage('已删除案例。')
        }

        function addParty() {
          const name = cleanText(newParty)
          if (!name) { setMessage('请先填写主体名称。'); return }
          if (parties.indexOf(name) >= 0) { setMessage('主体名称已存在。'); return }
          if (applyPatch({ parties: parties.concat([name]) }, '已添加主体「' + name + '」。')) setNewParty('')
        }
        function removeParty(party) {
          if (parties.length <= 2) { setMessage('至少保留两个主体。'); return }
          const used = (active.facts || []).some(function (f) { return f.holder === party || f.counterparty === party || f.to === party }) ||
            (active.events || []).some(function (e) { return e.actor === party || e.counterparty === party }) ||
            (active.obligations || []).some(function (o) { return o.debtor === party || o.creditor === party }) ||
            (active.claims || []).some(function (c) { return c.claimant === party || c.respondent === party })
          if (used) { setMessage('主体「' + party + '」已被事实、事件、义务或诉请引用，请先删除相关条目。'); return }
          applyPatch({ parties: parties.filter(function (p) { return p !== party }) }, '已移除主体「' + party + '」。')
        }

        async function handleDocumentFiles(e) {
          const files = e && e.target && e.target.files ? Array.from(e.target.files) : []
          if (e && e.target) e.target.value = ''
          if (!files.length) return
          setBusy(true)
          setMessage('正在本地读取 ' + files.length + ' 个文件…' + (deep.useOcr ? '已开启 OCR：扫描版 PDF 页面将交由本机 OCR 服务识别。' : '不调用模型、不上传文件。'))
          const added = []
          const errors = []
          const notes = []
          const usedIds = new Set(library.cases.map(function (c) { return c.id }))
          let count = 0
          for (const file of files) {
            try {
              const ext = (file.name.split('.').pop() || '').toLowerCase()
              if (ext === 'json') {
                const text = await file.text()
                const parsed = JSON.parse(text)
                const list = corpusFromJson(parsed)
                if (!list.length) throw new Error('JSON 中没有 cases 数组、预测数组或事实数组')
                let imported = 0
                for (const raw of list) {
                  const c = normalizeStoredCase(raw, file.name)
                  if (usedIds.has(c.id)) c.id = makeId('case')
                  usedIds.add(c.id)
                  c.source = c.source || file.name
                  CORE.analyzeCase(c)
                  added.push(c); imported++
                }
                notes.push(file.name + '：JSON 导入 ' + imported + ' 个案例')
                count += imported
                continue
              }
              const read = await readCaseDocumentFile(file, deep.useOcr ? { enableOcr: true, ocrPage: makeOcrPage(deep) } : {})
              const result = extractFromText(read.text, { fileName: file.name, pageRanges: read.pageRanges || [] })
              const facts = result.facts.map(function (f) { return Object.assign({}, f, { auto: true }) })
              const extraction = {
                engine: result.engine, mode: result.mode, chars: result.chars, units: result.units, clauses: result.clauses,
                parties: result.parties, partyRoles: result.partyRoles, partyLegend: result.partyLegend,
                warnings: result.warnings || [], unmatched: result.unmatched, unmatchedTotal: result.unmatchedTotal,
                ocrUsed: !!read.ocrUsed, ocrPages: read.ocrPages || [], layoutWarnings: read.warnings || [],
              }
              const c = normalizeStoredCase({
                id: makeId('case'), title: result.title, source: file.name, parties: result.parties, facts: facts, events: [], claims: [], obligations: [],
                documentText: read.text, documentName: file.name, documentFormat: read.format, documentPages: read.pages || 0,
                pageRanges: read.pageRanges || [], extraction: extraction,
                note: (read.warnings && read.warnings.length ? read.warnings.join('；') + '；' : '') + (result.warnings && result.warnings.length ? result.warnings.join('；') : '本地规则识别初稿，已保存文档原文，请逐条复核。'),
              }, file.name)
              if (read.previewUrl) c.previewUrl = read.previewUrl
              CORE.analyzeCase(c)
              usedIds.add(c.id)
              added.push(c)
              notes.push(file.name + '：原文已存入案例 · ' + read.format + (read.pages ? ' · ' + read.pages + ' 页' : '') + (read.ocrUsed ? ' · OCR ' + ((read.ocrPages || []).length) + ' 页' : '') + ' · ' + result.chars + ' 字 · 规则导入模型 ' + facts.length + ' 条')
              count++
            } catch (err) {
              errors.push(file.name + '：' + (err && err.message ? err.message : String(err)))
            }
          }
          if (added.length) {
            setLibrary(function (prev) {
              const fresh = added.filter(function (c) { return !prev.cases.some(function (x) { return x.id === c.id }) })
              return { cases: prev.cases.concat(fresh), activeId: fresh.length ? fresh[0].id : prev.activeId }
            })
          }
          const parts = ['批量上传完成：新增 ' + added.length + ' 个案例（' + count + ' 个文件解析成功）']
          if (notes.length) parts.push(notes.slice(0, 4).join('；'))
          if (errors.length) parts.push('失败 ' + errors.length + ' 个：' + errors.slice(0, 3).join('；'))
          setMessage(parts.join('。'))
          setBusy(false)
          const deepTargets = added.filter(function (c) { return c.documentText && String(c.documentText).trim() })
          if (deep.autoDeep && deep.mode !== 'local' && deepTargets.length) {
            await runDeepQueue(deepTargets, deep, '自动深度解析')
          }
        }

        function reimportActiveDocument() {
          if (!active) return
          if (!active.documentText) { setMessage('当前案例还没有保存文档原文。请先上传 PDF / DOCX / TXT 等文书。'); return }
          setBusy(true)
          ;(async function () {
            try {
              const read = { text: active.documentText, pageRanges: active.pageRanges || [], warnings: [], ocrUsed: false }
              const result = extractFromText(active.documentText, { fileName: active.documentName || active.title, pageRanges: active.pageRanges || [] })
              const prevFacts = Array.isArray(active.facts) ? active.facts : []
              const manual = prevFacts.filter(function (f) { return !f.auto })
              const auto = result.facts.map(function (f) { return Object.assign({}, f, { auto: true }) })
              const facts = manual.concat(auto).map(function (f, i) { return Object.assign({}, f, { id: 'F' + (i + 1) }) })
              const existingParties = Array.isArray(active.parties) ? active.parties : []
              const keepExisting = manual.length || (active.events || []).length || (active.obligations || []).length || (active.claims || []).length
              const parties = keepExisting
                ? existingParties.concat(result.parties.filter(function (p) { return existingParties.indexOf(p) < 0 }))
                : result.parties.slice()
              const extraction = {
                engine: result.engine, mode: result.mode, chars: result.chars, units: result.units, clauses: result.clauses,
                parties: result.parties, partyRoles: result.partyRoles, partyLegend: result.partyLegend,
                warnings: result.warnings || [], unmatched: result.unmatched, unmatchedTotal: result.unmatchedTotal,
                ocrUsed: !!(active.extraction && active.extraction.ocrUsed), ocrPages: (active.extraction && active.extraction.ocrPages) || [],
              }
              applyPatch({
                parties: parties, facts: facts, extraction: extraction,
                title: (!active.title || /^新案例/.test(active.title)) ? result.title : active.title,
                pendingReview: [], reasoning: null,
                note: result.warnings && result.warnings.length ? result.warnings.join('；') : '本地规则识别初稿，请逐条复核。',
              }, '已重新识别并导入模型：保留手工关系 ' + manual.length + ' 条，重建自动草稿 ' + auto.length + ' 条（待人工确认队列与旧说理报告已清空）。')
            } catch (err) {
              setMessage('重新识别失败：' + (err && err.message ? err.message : String(err)))
            }
            setBusy(false)
          })()
        }

        function useSelectedSourceText() {
          let snippet = ''
          const ta = typeof document !== 'undefined' ? document.getElementById('cd-doc-source') : null
          if (ta && typeof ta.selectionStart === 'number' && ta.selectionEnd > ta.selectionStart) {
            snippet = ta.value.slice(ta.selectionStart, ta.selectionEnd)
          } else if (typeof window !== 'undefined' && window.getSelection) {
            snippet = window.getSelection().toString()
          }
          snippet = cleanText(snippet)
          if (!snippet) { setMessage('请先在「文书原文」框中选中一段文字。'); return }
          setMatter(snippet.slice(0, 600))
          setMessage('已把选中的原文放入「争点事项」输入框，建议将同一请求的双方统一为同一事项标签（如“货款”）后添加。')
        }

        function changePriority(v) {
          setPriority(v)
          if (v === '备位' && !cleanText(factEvent)) setFactEvent('备位抗辩')
        }

        function addFact(e) {
          if (e && e.preventDefault) e.preventDefault()
          const text = cleanText(matter)
          if (!text) { setMessage('请先填写事项：谁对谁、就什么行为/客体。'); return }
          const used = (active.facts || []).map(function (f) { const m = /^F(\d+)$/.exec(f.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const next = Math.max.apply(null, [0].concat(used)) + 1
          const ev = cleanText(factEvent) || (priority === '备位' ? '备位抗辩' : priority === '主位' ? '主位抗辩' : '')
          const newFact = {
            id: 'F' + next, holder: safeHolder, counterparty: safeCounterparty, kind: kind, matter: text,
            event: ev, priority: priority, modality: priority === '备位' ? '假设性备位' : '',
            remedy: cleanText(remedy), cnCategory: cleanText(cnCategory), note: cleanText(note), courtView: cleanText(courtView),
            verification: 'manual', annotationStatus: '人工已核',
          }
          const ok = applyPatch(function (c) { return { facts: c.facts.concat([newFact]) } },
            '已添加 ' + newFact.id + '：' + safeHolder + ' 对 ' + safeCounterparty + ' 的「' + CONCEPTS[kind].zh + '」（仅记录明示主张，不自动生成对方未提出的抗辩）。')
          if (ok) { setMatter(''); setFactEvent(''); setRemedy(''); setCnCategory(''); setNote(''); setCourtView(''); setPriority('') }
        }
        function removeFact(id) {
          applyPatch(function (c) { return { facts: c.facts.filter(function (f) { return f.id !== id }) } }, '已删除 ' + id + '。')
        }
        function setEF(key, value) { setEventForm(function (prev) { return Object.assign({}, prev, { [key]: value }) }) }
        function addEvent(e) {
          if (e && e.preventDefault) e.preventDefault()
          if (!cleanText(eventForm.trigger)) { setMessage('请填写触发事件/行为。'); return }
          const used = (active.events || []).map(function (x) { const m = /^E(\d+)$/.exec(x.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const next = Math.max.apply(null, [0].concat(used)) + 1
          const newEvent = {
            id: 'E' + next, time: cleanText(eventForm.time), actor: safeActor, counterparty: safeEventCp,
            trigger: cleanText(eventForm.trigger), matter: cleanText(eventForm.matter) || cleanText(eventForm.trigger),
            beforeKind: eventForm.beforeKind, afterKind: eventForm.afterKind, remedy: cleanText(eventForm.remedy), note: cleanText(eventForm.note),
          }
          const ok = applyPatch(function (c) { return { events: c.events.concat([newEvent]) } }, '已添加事件 ' + newEvent.id + '。')
          if (ok) setEventForm(function (prev) { return Object.assign({}, prev, { trigger: '', matter: '', beforeKind: '', afterKind: '', remedy: '', note: '', time: '' }) })
        }
        function removeEvent(id) {
          applyPatch(function (c) { return { events: c.events.filter(function (x) { return x.id !== id }) } }, '已删除事件 ' + id + '。')
        }

        function selectCell(party, other, cellKind) {
          setPairHolder(party); setPairOther(other)
          setSelected(function (prev) { return prev && prev.party === party && prev.other === other && prev.kind === cellKind ? null : { party: party, other: other, kind: cellKind } })
        }
        function selectFact(f) { selectCell(f.holder, f.counterparty, f.kind) }

        function copyMemo() {
          if (!analysis || analysis.error) return
          const text = analysis.markdown
          const fallback = function () {
            try {
              const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); document.body.removeChild(ta); setMessage(ok ? '已复制分析备忘 Markdown。' : '复制失败，请展开预览手动复制。')
            } catch (err) { setMessage('复制失败，请展开预览手动复制。') }
          }
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { setMessage('已复制分析备忘 Markdown。') }, fallback)
            else fallback()
          } catch (err) { fallback() }
        }
        function downloadMemo() {
          if (!analysis || analysis.error) return
          try {
            downloadFile('claim-defense-' + safeFileName(analysis.title, 'case') + '.md', analysis.markdown, 'text/markdown;charset=utf-8')
            setMessage('已下载 Markdown 备忘。')
          } catch (err) { setMessage('下载失败：' + (err && err.message ? err.message : String(err))) }
        }

        // ===================== 本机后端：设置 / 宿主模型 / OCR =====================
        async function bootstrapBackend() {
          try {
            const s = await apiGet('/settings')
            const ocr = s.ocrUrl ? (/\/ocr$/i.test(s.ocrUrl) ? s.ocrUrl : String(s.ocrUrl).replace(/\/+$/, '') + '/ocr') : ''
            setDeep(function (prev) {
              return Object.assign({}, prev, {
                baseUrl: s.openaiBaseUrl || prev.baseUrl,
                cloudModel: s.openaiModel || prev.cloudModel,
                ocrUrl: ocr || prev.ocrUrl,
                hasSavedKey: !!s.hasApiKey,
              })
            })
            setApiInfo({ checked: true, ok: true, error: '' })
          } catch (err) {
            setApiInfo({ checked: true, ok: false, error: err && err.message ? err.message : String(err) })
            return
          }
          await refreshModels(true)
        }
        async function refreshModels(silent) {
          try {
            const m = await apiGet('/llm/models')
            setLlmInfo(m)
            const def = m && m.defaultSelection ? m.defaultSelection : null
            setDeep(function (prev) {
              const next = Object.assign({}, prev)
              if (!next.provider && def && def.provider) next.provider = def.provider
              if (!next.model && def && def.model) next.model = def.model
              if (!next.provider && m && Array.isArray(m.providers) && m.providers.length) next.provider = m.providers[0].id
              if (!next.model && m && Array.isArray(m.models) && m.models.length) next.model = m.models[0].id
              return next
            })
            if (!silent) setMessage('已刷新宿主模型列表：' + ((m.providers || []).length) + ' 个 provider / ' + ((m.models || []).length) + ' 个模型' + (def ? '；默认 ' + def.provider + ' / ' + def.model : '') + '。')
          } catch (err) {
            setLlmInfo({ hostLlm: false, providers: [], models: [], defaultSelection: null, warnings: [err && err.message ? err.message : String(err)] })
            if (!silent) setMessage('读取宿主模型列表失败：' + (err && err.message ? err.message : String(err)))
          }
        }
        function setDeepField(key, value) {
          setDeep(function (prev) { return Object.assign({}, prev, { [key]: value }) })
        }
        async function saveDeepSettings() {
          const key = cleanText(deep.apiKey)
          try {
            const body = {
              ocrUrl: cleanText(deep.ocrUrl) || 'http://127.0.0.1:8866/ocr',
              openaiBaseUrl: cleanText(deep.baseUrl) || 'http://127.0.0.1:11434/v1',
              openaiModel: cleanText(deep.cloudModel),
            }
            if (key) body.apiKey = key
            // 仅在用户明确勾选“保存到本机”且填写了 Key 时才写入落盘；不勾选时不发送 saveApiKey，避免误清已保存的 Key
            if (deep.saveApiKey && key) body.saveApiKey = true
            const res = await apiPost('/settings', body)
            const ocr = res.ocrUrl ? (/\/ocr$/i.test(res.ocrUrl) ? res.ocrUrl : String(res.ocrUrl).replace(/\/+$/, '') + '/ocr') : deep.ocrUrl
            setDeep(function (prev) { return Object.assign({}, prev, { hasSavedKey: !!res.hasApiKey, ocrUrl: ocr, baseUrl: res.openaiBaseUrl || prev.baseUrl, cloudModel: res.openaiModel || prev.cloudModel }) })
            setApiInfo({ checked: true, ok: true, error: '' })
            setMessage('设置已保存到本机后端。' + (body.saveApiKey ? 'API Key 已写入本机 settings.json（仅当前系统用户可读，接口不回显明文）。' : (key ? 'API Key 仅驻留在本页内存与后端进程内存中，未落盘（勾选“保存到本机后端配置”才会写入）。' : (res.hasApiKey ? '后端已保存过 API Key（不回显）；本次未改动。' : '未填写 API Key（本地 Ollama 通常不需要）。'))))
          } catch (err) {
            setMessage('保存设置失败：' + (err && err.message ? err.message : String(err)))
          }
        }
        async function checkOcr() {
          try {
            const res = await apiGet('/ocr/health?url=' + encodeURIComponent(cleanText(deep.ocrUrl) || 'http://127.0.0.1:8866/ocr'))
            setOcrCheck(res)
            if (res.ok) setMessage('本地 OCR 服务可用：' + (res.url || deep.ocrUrl) + (res.service && res.service.ready === false ? '（引擎尚未加载；首次识别会较慢）' : ''))
            else setMessage('OCR 服务未就绪：' + (res.error || res.hint || ('HTTP ' + res.status)))
          } catch (err) {
            const e = err && err.message ? err.message : String(err)
            setOcrCheck({ ok: false, error: e })
            setMessage('OCR 检测失败：' + e)
          }
        }

        // ===================== 深度解析：模型调用 / OCR 回调 / 队列 =====================
        function modelLabelOf(settings) {
          if (settings.mode === 'host') return '宿主模型 ' + (settings.provider ? settings.provider + '/' : '') + (settings.model || '(默认)')
          return 'OpenAI 兼容 ' + (settings.cloudModel || '(未填模型)')
        }
        function makeCallLLM(settings, signal) {
          return async function (req) {
            const payload = settings.mode === 'host'
              ? { mode: 'host', provider: settings.provider || undefined, model: settings.model || undefined, system: req.system || '', prompt: req.prompt || '', temperature: 0, maxTokens: stageMaxTokens(req.stage) }
              : { mode: 'openai', baseUrl: settings.baseUrl, model: settings.cloudModel, apiKey: cleanText(settings.apiKey) || '', system: req.system || '', prompt: req.prompt || '', temperature: 0, maxTokens: stageMaxTokens(req.stage) }
            const res = await apiPost('/llm/complete', payload, signal)
            if (!res.ok) throw new Error(res.error || '模型调用失败')
            return String(res.text == null ? '' : res.text)
          }
        }
        function makeOcrPage(settings) {
          return async function (dataUrl, pageNo) {
            const res = await apiPost('/ocr', { image: dataUrl, url: cleanText(settings.ocrUrl) || 'http://127.0.0.1:8866/ocr' })
            if (!res.ok) throw new Error(res.error || 'OCR 失败')
            return res
          }
        }
        async function runDeepCore(caseObj, settings, onProgress, signal) {
          return await DEEP.runDeepAnalysis({
            documentText: caseObj.documentText,
            pageRanges: Array.isArray(caseObj.pageRanges) && caseObj.pageRanges.length ? caseObj.pageRanges : undefined,
            fileName: caseObj.documentName || caseObj.title,
            callLLM: makeCallLLM(settings, signal),
            options: { model: modelLabelOf(settings), critic: true, llmCritic: settings.llmCritic !== false },
            onProgress: onProgress,
            signal: signal,
          })
        }
        function mergeDeepResult(caseObj, res) {
          const incoming = res.caseData || {}
          const base = caseObj
          const merged = Object.assign({}, base, incoming, {
            id: base.id,
            title: incoming.title || base.title,
            documentText: base.documentText, documentName: base.documentName, documentFormat: base.documentFormat,
            documentPages: base.documentPages, extraction: base.extraction || null,
            events: base.events || [],
            pendingReview: Array.isArray(incoming.pendingReview) ? incoming.pendingReview : (res.pendingReview || []),
            note: '深度解析初稿（' + ((incoming.extractionMeta && incoming.extractionMeta.model) || 'LLM') + '）：引文已逐字校验与页码校正，未通过条目进入「待人工确认」队列；须逐条人工复核后才能作为研究数据。',
          })
          const normalized = normalizeStoredCase(merged, base.title)
          normalized.previewUrl = base.previewUrl || ''
          normalized.events = base.events || []
          return normalized
        }
        function auditPackOf(res, title) {
          return {
            caseTitle: title || '', savedAt: new Date().toISOString(),
            promptVersion: res.audit && res.audit.promptVersion, schemaVersion: res.audit && res.audit.schemaVersion,
            model: res.audit && res.audit.model,
            audit: res.audit, skeleton: res.skeleton, criticIssues: res.criticIssues, warnings: res.warnings,
            pendingReview: res.pendingReview,
          }
        }
        function cancelDeep() {
          if (runtimeAbort) {
            try { runtimeAbort.abort() } catch (err) { /* ignore */ }
            setMessage('正在取消深度解析…')
          }
        }
        async function runDeepQueue(targets, settings, label) {
          const list = (targets || []).filter(function (c) { return c && c.documentText && String(c.documentText).trim() })
          if (!list.length) { setMessage('没有可深度解析的文书：当前案例（或所选案例）尚未保存裁判文书原文，请先上传 PDF / DOCX / TXT。'); return }
          if (!settings || settings.mode === 'local') { setMessage('当前为「仅本地规则（0 token）」，未调用模型。如需深度解析，请在解析方式中选择宿主模型或 OpenAI 兼容接口。'); return }
          if (runtimeAbort) { setMessage('已有深度解析任务在运行，请等待完成或先点击「取消」。'); return }
          if (apiInfo.checked && !apiInfo.ok) { setMessage('本机插件后端不可用：' + apiInfo.error); return }
          const controller = new AbortController()
          runtimeAbort = controller
          const errors = []
          const summaryBits = []
          let done = 0
          const tagOf = function (i) { return list.length > 1 ? label + '（' + (i + 1) + '/' + list.length + '）' : '' }
          try {
            for (let i = 0; i < list.length; i++) {
              const caseObj = list[i]
              const batchInfo = list.length > 1 ? { index: i + 1, total: list.length } : null
              const onProg = function (p) {
                setRun({ caseId: caseObj.id, percent: (p && typeof p.percent === 'number' ? p.percent : 0), message: tagOf(i) + ((p && p.message) || ''), phase: (p && p.phase) || '', running: true, batch: batchInfo })
              }
              try {
                setRun({ caseId: caseObj.id, percent: 1, message: tagOf(i) + '准备调用模型（' + modelLabelOf(settings) + '）…', phase: 'start', running: true, batch: batchInfo })
                const res = await runDeepCore(caseObj, settings, onProg, controller.signal)
                if (controller.signal.aborted) throw new Error('已取消深度解析。')
                const merged = mergeDeepResult(caseObj, res)
                CORE.analyzeCase(merged)
                commitCase(merged)
                setAudits(function (prev) {
                  const next = Object.assign({}, prev)
                  next[caseObj.id] = auditPackOf(res, merged.title)
                  return next
                })
                summaryBits.push((merged.title || caseObj.id) + '：攻防 ' + merged.facts.length + ' / 义务 ' + (merged.obligations || []).length + ' / 待确认 ' + (merged.pendingReview || []).length)
                done++
              } catch (err) {
                const msg = err && err.message ? err.message : String(err)
                if (controller.signal.aborted || /已取消深度解析|aborted/i.test(msg)) {
                  setRun({ caseId: caseObj.id, percent: 0, message: '已取消', phase: 'aborted', running: false, ok: false })
                  setMessage('已取消深度解析：本次队列完成 ' + done + '/' + list.length + ' 个案例（仅已完成的入库，未完成的不入库）。')
                  return
                }
                errors.push((caseObj.title || caseObj.id) + '：' + msg)
                setRun({ caseId: caseObj.id, percent: 0, message: tagOf(i) + '失败：' + msg, phase: 'error', running: false, ok: false })
              }
            }
            if (errors.length && !done) {
              setRun({ caseId: '', percent: 0, message: '失败：' + errors[0], phase: 'error', running: false, ok: false })
              setMessage(label + '失败：' + errors.slice(0, 3).join('；'))
            } else {
              setRun({ caseId: '', percent: 100, message: '完成：成功 ' + done + ' / ' + list.length + (errors.length ? '，失败 ' + errors.length : ''), phase: 'done', running: false, ok: errors.length === 0 })
              setMessage(label + '完成：成功 ' + done + ' / ' + list.length + ' 个案例' + (summaryBits.length ? '（' + summaryBits.slice(0, 3).join('；') + '）' : '') + (errors.length ? '；失败 ' + errors.length + ' 个：' + errors.slice(0, 3).join('；') : '。'))
            }
          } finally {
            if (runtimeAbort === controller) runtimeAbort = null
          }
        }
        function runDeepActive() {
          if (!active) return
          return runDeepQueue([active], deep, '深度解析')
        }
        function runDeepBatch() {
          const targets = library.cases.filter(function (c) { return c.documentText && String(c.documentText).trim() })
          return runDeepQueue(targets, deep, '批量深度解析')
        }
        function downloadAudit() {
          if (!active) return
          const pack = audits[active.id]
          if (!pack) { setMessage('当前案例还没有深度解析审计包（需先成功运行一次深度解析）。'); return }
          try {
            downloadJson('audit-' + safeFileName(active.title, 'case') + '-' + stamp() + '.json', pack)
            setMessage('已下载审计包 JSON（含 prompt、模型原始输出、骨架、Critic 问题与待确认队列），用于论文复现。')
          } catch (err) { setMessage('下载审计包失败：' + (err && err.message ? err.message : String(err))) }
        }
        async function saveAuditBackend() {
          if (!active) return
          const pack = audits[active.id]
          if (!pack) { setMessage('当前案例还没有深度解析审计包（需先成功运行一次深度解析）。'); return }
          try {
            const res = await apiPost('/audit/save', { caseTitle: active.title, audit: pack })
            setMessage('审计包已落盘到本机：' + (res.path || res.fileName || '') + '（' + (res.bytes ? (res.bytes / 1024).toFixed(1) + ' KB' : '') + '）。')
          } catch (err) { setMessage('审计包落盘失败：' + (err && err.message ? err.message : String(err))) }
        }

        // ===================== 引文定位 / 人工核验 / 待确认队列 =====================
        function locateInDoc(item, label) {
          const start = item && typeof item.spanStart === 'number' ? item.spanStart : -1
          const end = item && typeof item.spanEnd === 'number' ? item.spanEnd : -1
          const page = item && Number(item.page) > 0 ? Number(item.page) : 0
          const ta = typeof document !== 'undefined' ? document.getElementById('cd-doc-source') : null
          let selected = false
          if (ta && start >= 0 && end > start) {
            try {
              ta.focus()
              ta.setSelectionRange(start, end)
              if (typeof ta.scrollHeight === 'number' && typeof ta.value === 'string') {
                ta.scrollTop = Math.max(0, Math.round((start / Math.max(1, ta.value.length)) * ta.scrollHeight) - 40)
              }
              selected = true
            } catch (e) { /* ignore */ }
          }
          let textHit = false
          if (!selected && ta && item && item.quote) {
            const q = String(item.quote)
            const probe = q.length > 18 ? q.slice(0, 18) : q
            const idx = typeof ta.value === 'string' ? ta.value.indexOf(probe) : -1
            if (idx >= 0) {
              try { ta.focus(); ta.setSelectionRange(idx, Math.min(ta.value.length, idx + q.length)); selected = true; textHit = true } catch (e2) { /* ignore */ }
            }
          }
          if (page > 0 && active && active.previewUrl) { setPreviewOpen(true); setPreviewPage(page) }
          if (selected) setMessage('已定位原文：' + (label || '') + (page ? '（第 ' + page + ' 页）' : '') + (textHit ? '（按引文文本近似定位；原始偏移缺失）' : '') + '。')
          else if (page > 0 && active && active.previewUrl) setMessage('原文偏移不可用，已打开 PDF 预览并跳到第 ' + page + ' 页：' + (label || '') + '。')
          else setMessage('该条没有可用的原文锚点（手工录入或旧数据），' + (page ? '请对照第 ' + page + ' 页核对。' : '请对照文书原文核对。'))
        }
        function markFactVerified(id) {
          applyPatch(function (c) {
            return { facts: c.facts.map(function (f) { return f.id === id ? Object.assign({}, f, { annotationStatus: '人工已核', verification: f.verification && f.verification !== 'unlocated' ? f.verification : 'manual' }) : f }) }
          }, id + ' 已标记为人工已核。')
        }
        function markOblVerified(id) {
          applyPatch(function (c) {
            return { obligations: (c.obligations || []).map(function (o) { return o.id === id ? Object.assign({}, o, { annotationStatus: '人工已核', verification: o.verification && o.verification !== 'unlocated' ? o.verification : 'manual' }) : o }) }
          }, id + ' 已标记为人工已核。')
        }
        function approvePending(idx) {
          if (!active) return
          const list = active.pendingReview || []
          const entry = list[idx]
          if (!entry) return
          const rest = list.filter(function (_, i) { return i !== idx })
          const item = Object.assign({}, entry.item || {})
          if (entry.type === 'obligation') {
            const used = (active.obligations || []).map(function (o) { const m = /^O(\d+)$/.exec(o.id || ''); return m ? parseInt(m[1], 10) : 0 })
            const nextId = 'O' + (Math.max.apply(null, [0].concat(used)) + 1)
            const qc = entry.quoteCheck && entry.quoteCheck.ok ? entry.quoteCheck : null
            const normBasis = Array.isArray(item.normBasis) ? item.normBasis.join('、') : cleanText(item.normBasis)
            const ob = {
              id: nextId, claimId: item.claimId || entry.claimId || '', matter: item.matter || cleanText(item.content).slice(0, 16),
              debtor: item.debtor, creditor: item.creditor, obligorType: item.obligorType || '主债务人', obligationType: item.obligationType || '给付金钱',
              content: item.content, amount: item.amount === undefined || item.amount === null ? '' : String(item.amount), dueDate: item.dueDate || '',
              sourceType: item.sourceType || '合同', sourceBasis: item.sourceBasis || '', status: item.status || '存续',
              guaranteeType: item.guaranteeType || '', liabilityShare: item.liabilityShare || '',
              normBasis: normBasis, citation: normBasis,
              quote: qc ? qc.quote : cleanText(item.quote), page: qc ? qc.page : (Number(item.page) || 0),
              spanStart: qc ? qc.spanStart : -1, spanEnd: qc ? qc.spanEnd : -1,
              verification: 'human-approved', annotationStatus: '人工已核',
              note: '人工确认入库；原校验未通过原因：' + (entry.reason || ''),
            }
            applyPatch({ obligations: (active.obligations || []).concat([ob]), pendingReview: rest }, '已批准义务 ' + nextId + ' 入库（人工已核）。')
            return
          }
          const used = (active.facts || []).map(function (f) { const m = /^F(\d+)$/.exec(f.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const nextId = 'F' + (Math.max.apply(null, [0].concat(used)) + 1)
          const qc = entry.quoteCheck && entry.quoteCheck.ok ? entry.quoteCheck : null
          const normBasis = Array.isArray(item.normBasis) ? item.normBasis.join('、') : cleanText(item.normBasis)
          const kindOk = item.kind && CONCEPTS[item.kind] ? item.kind : 'occurAssert'
          const f = {
            id: nextId, holder: item.holder, counterparty: item.counterparty, kind: kindOk, matter: item.matter,
            priority: item.priority || '', event: item.event || (item.priority === '备位' ? '备位抗辩' : item.priority === '主位' ? '主位抗辩' : ''),
            modality: item.modality || (item.priority === '备位' ? '假设性备位' : ''),
            claimId: item.claimId || entry.claimId || '', proceduralStage: item.proceduralStage || '',
            defenseFailureType: item.defenseFailureType || '', remedy: item.remedy || '',
            courtView: item.courtView || '', courtQuote: item.courtQuote || '', courtPage: Number(item.courtPage) || 0,
            normBasis: normBasis, citation: normBasis, cnCategory: (DEEP.KIND_ZH && DEEP.KIND_ZH[kindOk]) || '',
            quote: qc ? qc.quote : cleanText(item.quote), page: qc ? qc.page : (Number(item.page) || 0),
            spanStart: qc ? qc.spanStart : -1, spanEnd: qc ? qc.spanEnd : -1,
            verification: 'human-approved', annotationStatus: '人工已核',
            note: '人工确认入库；原校验未通过原因：' + (entry.reason || ''),
          }
          applyPatch({ facts: (active.facts || []).concat([f]), pendingReview: rest }, '已批准攻防条目 ' + nextId + ' 入库（人工已核）。')
        }
        function discardPending(idx) {
          if (!active) return
          const list = active.pendingReview || []
          if (!list[idx]) return
          applyPatch({ pendingReview: list.filter(function (_, i) { return i !== idx }) }, '已丢弃 1 条待人工确认条目（不入库）。')
        }

        // ===================== 义务账本 / 诉请编辑 =====================
        function setOblField(key, value) { setOblDraft(function (prev) { return Object.assign({}, prev, { [key]: value }) }) }
        function submitObligation(e) {
          if (e && e.preventDefault) e.preventDefault()
          if (!active) return
          const content = cleanText(oblDraft.content)
          if (!content) { setMessage('请填写义务内容（例如：偿还借款本金20万元）。'); return }
          if (oblDebtor === oblCreditor) { setMessage('债务人与债权人不能相同。'); return }
          const base = {
            debtor: oblDebtor, creditor: oblCreditor,
            obligorType: cleanText(oblDraft.obligorType) || '主债务人', obligationType: cleanText(oblDraft.obligationType) || '给付金钱',
            matter: cleanText(oblDraft.matter) || content.slice(0, 16), content: content,
            amount: cleanText(oblDraft.amount), dueDate: cleanText(oblDraft.dueDate),
            sourceType: cleanText(oblDraft.sourceType) || '合同', sourceBasis: cleanText(oblDraft.sourceBasis),
            status: cleanText(oblDraft.status) || '存续', normBasis: '', citation: '',
            verification: 'manual', annotationStatus: '人工已核',
          }
          if (oblEditId) {
            const ok = applyPatch(function (c) {
              return { obligations: (c.obligations || []).map(function (o) { return o.id === oblEditId ? Object.assign({}, o, base, { id: o.id }) : o }) }
            }, '已更新义务 ' + oblEditId + '（人工已核）。')
            if (ok) { setOblEditId(''); setOblDraft(blankOblDraft()) }
          } else {
            const used = (active.obligations || []).map(function (o) { const m = /^O(\d+)$/.exec(o.id || ''); return m ? parseInt(m[1], 10) : 0 })
            const id = 'O' + (Math.max.apply(null, [0].concat(used)) + 1)
            const ok = applyPatch(function (c) { return { obligations: (c.obligations || []).concat([Object.assign({ id: id }, base)]) } }, '已添加实体义务 ' + id + '：' + oblDebtor + ' 对 ' + oblCreditor + ' 的「' + base.obligationType + '」。')
            if (ok) setOblDraft(blankOblDraft())
          }
        }
        function startEditObligation(o) {
          setOblEditId(o.id)
          setOblDraft({
            debtor: o.debtor || '', creditor: o.creditor || '', obligorType: o.obligorType || '主债务人', obligationType: o.obligationType || '给付金钱',
            matter: o.matter || '', content: o.content || '', amount: o.amount == null ? '' : String(o.amount), dueDate: o.dueDate || '',
            sourceType: o.sourceType || '合同', sourceBasis: o.sourceBasis || '', status: o.status || '存续',
          })
          setMessage('正在编辑 ' + o.id + '：修改后点击「保存修改」。')
        }
        function cancelEditObligation() { setOblEditId(''); setOblDraft(blankOblDraft()) }
        function removeObligation(id) {
          applyPatch(function (c) { return { obligations: (c.obligations || []).filter(function (o) { return o.id !== id }) } }, '已删除义务 ' + id + '。')
        }

        function setClaimField(key, value) { setClaimDraft(function (prev) { return Object.assign({}, prev, { [key]: value }) }) }
        function submitClaim(e) {
          if (e && e.preventDefault) e.preventDefault()
          if (!active) return
          const text = cleanText(claimDraft.text)
          if (!text) { setMessage('请填写诉请内容。'); return }
          const used = (active.claims || []).map(function (c) { const m = /^Q(\d+)$/.exec(c.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const id = 'Q' + (Math.max.apply(null, [0].concat(used)) + 1)
          const item = {
            id: id, claimant: claimClaimant, respondent: claimRespondent, text: text,
            amount: cleanText(claimDraft.amount), matter: text.slice(0, 24), claimType: '给付之诉',
            basis: cleanText(claimDraft.basis), proceduralStage: '本诉', outcome: '', outcomeReason: '',
          }
          const ok = applyPatch(function (c) { return { claims: (c.claims || []).concat([item]) } }, '已添加诉请 ' + id + '：' + claimClaimant + ' 对 ' + claimRespondent + '。')
          if (ok) setClaimDraft(blankClaimDraft())
        }
        function updateClaim(id, patch) {
          applyPatch(function (c) { return { claims: (c.claims || []).map(function (cl) { return cl.id === id ? Object.assign({}, cl, patch) : cl }) } })
        }
        function removeClaim(id) {
          applyPatch(function (c) { return { claims: (c.claims || []).filter(function (cl) { return cl.id !== id }) } }, '已删除诉请 ' + id + '。')
        }

        // ===================== 要件检视 / 法条检索 =====================
        function generateReasoning() {
          if (!active) return
          try {
            const caseClaims = Array.isArray(active.claims) && active.claims.length
              ? active.claims
              : [{ id: 'Q0', claimant: parties[0], respondent: parties[1] || parties[0], text: '（未录入诉请：按现有全部条目检视）', outcome: '', matter: '' }]
            const r = DEEP.buildReasoningReport({ causeOfAction: active.causeOfAction || '', claims: caseClaims, facts: active.facts || [], obligations: active.obligations || [], legalDates: active.legalDates || {} })
            const critic = DEEP.runDeterministicCritic({ facts: active.facts || [], obligations: active.obligations || [], claims: caseClaims, legalDates: active.legalDates || {}, reasoning: r })
            r.criticFindings = critic || []
            r.generatedBy = 'local-rules'
            applyPatch({ reasoning: r }, '已生成要件检视与确定性 Critic 问题（本地规则，0 token）：' + (r.claimReviews || []).length + ' 项诉请 / ' + (r.criticFindings || []).length + ' 条复核问题。' + (active.claims && active.claims.length ? '' : '（尚未录入诉请，已按临时诉请 Q0 对现有条目做通用检视。）'))
          } catch (err) { setMessage('生成要件检视失败：' + (err && err.message ? err.message : String(err))) }
        }
        function searchNormNow() {
          if (!active) return
          const q = cleanText(normQuery)
          if (!q) { setMessage('请先输入检索词，例如“民间借贷 利率”“第577条”。'); return }
          try {
            const base = active.legalDates || {}
            const dates = {
              factDate: cleanText(normDates.factDate) || cleanText(base.factDate || base.contractDate),
              filingDate: cleanText(normDates.filingDate) || cleanText(base.filingDate),
              judgmentDate: cleanText(normDates.judgmentDate) || cleanText(base.judgmentDate),
            }
            const items = KB.searchNorms(q, Object.assign({}, dates, { causeOfAction: active.causeOfAction || '', topK: 15 }))
            setNormResults({ query: q, dates: dates, items: items })
            setMessage('本地法条库检索「' + q + '」：命中 ' + items.length + ' 条（按事实/受理/裁判日期给出时点适用判断；不联网）。')
          } catch (err) { setMessage('法条检索失败：' + (err && err.message ? err.message : String(err))) }
        }
        function downloadReasoning() {
          if (!active) return
          if (!active.reasoning) { setMessage('尚未生成要件检视报告，请先点击「生成本地要件检视」。'); return }
          try {
            downloadFile('reasoning-' + safeFileName(active.title) + '.md', reasoningMarkdown(active, active.reasoning), 'text/markdown;charset=utf-8')
            setMessage('已下载要件检视与说理报告（Markdown）。')
          } catch (err) { setMessage('下载说理报告失败：' + (err && err.message ? err.message : String(err))) }
        }

        // ===================== 评测与导出 =====================
        function currentPredCorpus() {
          if (predSource === 'import') return predImport.cases
          if (predSource === 'verified') return library.cases.filter(isCaseReviewed)
          return library.cases
        }
        async function importJsonCorpus(e, label) {
          const file = e && e.target && e.target.files ? e.target.files[0] : null
          if (e && e.target) e.target.value = ''
          if (!file) return null
          try {
            const text = await file.text()
            let data
            try { data = JSON.parse(text) } catch (err) { throw new Error('JSON 解析失败：' + (err && err.message ? err.message : String(err))) }
            const cases = corpusFromJson(data)
            if (!cases.length) throw new Error('文件中没有 cases 数组或单个案件对象。')
            setMessage('已导入' + label + '：' + file.name + '（' + cases.length + ' 个案件' + (data && data.schemaVersion ? '，schema ' + data.schemaVersion : '') + '）。')
            return { name: file.name, cases: cases }
          } catch (err) {
            setMessage(label + '导入失败：' + (err && err.message ? err.message : String(err)))
            return null
          }
        }
        async function handleGoldFile(e) { const r = await importJsonCorpus(e, '金标准'); if (r) { setGold(r); setEvalReport(null) } }
        async function handlePredFile(e) { const r = await importJsonCorpus(e, '预测语料'); if (r) { setPredImport(r); setPredSource('import'); setEvalReport(null) } }
        async function handleAnnotAFile(e) { const r = await importJsonCorpus(e, '标注者 A'); if (r) { setAnnotA(r); setKappaReport(null) } }
        async function handleAnnotBFile(e) { const r = await importJsonCorpus(e, '标注者 B'); if (r) { setAnnotB(r); setKappaReport(null) } }
        function runEvalNow() {
          if (!gold.cases.length) { setMessage('请先导入 gold.json 金标准（可用下方「导出 gold 草稿」从人工已核案例生成初稿再复核）。'); return }
          const preds = currentPredCorpus()
          if (!preds.length) { setMessage('预测语料为空：当前所选来源没有案例（案例库为空、没有全部人工已核的案例，或尚未导入预测 JSON）。'); return }
          try {
            const report = EVAL.evaluateCorpus({ gold: gold.cases, predictions: preds, options: { bootstrapIterations: 200, seed: 42, split: false } })
            setEvalReport(report)
            setSplitInfo(null)
            setMessage('评测完成：' + report.matchedCaseCount + '/' + report.caseCount + ' 个 gold 案件匹配到预测；池化八位置 F1 = ' + fmtNum(report.factMicro.f1) + '，八位置 Macro-F1（案均）= ' + fmtNum(report.factMacro.positionMacroF1) + '。')
          } catch (err) { setMessage('评测失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportEvalReport() {
          if (!evalReport) { setMessage('尚未运行评测，没有可导出的评测报告。'); return }
          try { downloadJson('eval-report-' + stamp() + '.json', evalReport); setMessage('已下载评测报告 JSON（含逐案指标、bootstrap 95% CI 与说明）。') } catch (err) { setMessage('导出失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportEvalCsv() {
          if (!evalReport) { setMessage('尚未运行评测，没有可导出的逐案指标。'); return }
          try { downloadFile('per-case-metrics-' + stamp() + '.csv', perCaseCsv(evalReport), 'text/csv;charset=utf-8'); setMessage('已下载逐案指标 CSV（UTF-8 BOM，可直接用 Excel 打开）。') } catch (err) { setMessage('导出失败：' + (err && err.message ? err.message : String(err))) }
        }
        function runKappa() {
          if (!annotA.cases.length || !annotB.cases.length) { setMessage('请先分别导入标注者 A 与标注者 B 的两份标注 JSON（同一批案件的独立标注）。'); return }
          try {
            const res = EVAL.compareAnnotations(annotA.cases, annotB.cases, {})
            setKappaReport(res)
            setMessage('标注一致性计算完成：对齐事实 ' + res.alignedFacts + ' 条（A ' + res.factsInA + ' / B ' + res.factsInB + '）。')
          } catch (err) { setMessage('标注一致性计算失败：' + (err && err.message ? err.message : String(err))) }
        }
        function runSplit() {
          const corpus = gold.cases.length ? gold.cases : currentPredCorpus()
          if (!corpus.length) { setMessage('没有可用于切分的案件：请先导入 gold 或确保案例库非空。'); return }
          try {
            const res = EVAL.groupAwareSplit(corpus, { ratios: { train: 0.7, dev: 0.15, test: 0.15 }, seed: 42 })
            setSplitInfo(res)
            downloadJson('split-groups-' + stamp() + '.json', res)
            setMessage('已按同纠纷 groupId 分组切分并下载：训练 ' + res.counts.train + ' / 验证 ' + res.counts.dev + ' / 测试 ' + res.counts.test + '；防泄漏检查 ' + (res.leakageOk ? '通过' : '未通过：' + (res.leakedGroups || []).join('、')))
          } catch (err) { setMessage('分组切分失败：' + (err && err.message ? err.message : String(err))) }
        }
        function runSubsample() {
          const corpus = gold.cases.length ? gold.cases : currentPredCorpus()
          if (!corpus.length) { setMessage('没有可抽样的案件：请先导入 gold 或确保案例库非空。'); return }
          try {
            const n = Math.max(0, parseInt(subN, 10) || 0)
            const res = EVAL.drawValidationSubsample(corpus, n, { seed: 2026, strataKey: 'causeOfAction' })
            setSubInfo(res)
            downloadJson('validation-subsample-' + stamp() + '.json', res)
            setMessage('已按案由分层抽取复核子样本 ' + res.n + ' / ' + res.requested + ' 个案件（seed=' + res.seed + '）并下载，用于人工双标与一致性核查。')
          } catch (err) { setMessage('分层抽样失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportGoldDraft() {
          const corpus = library.cases.filter(isCaseReviewed)
          if (!corpus.length) { setMessage('案例库中没有「全部条目均为人工已核」的案例。请先逐一复核条目（机器初稿需点「标为人工已核」或批准待确认队列）。'); return }
          try {
            const prepared = corpus.map(function (c) {
              const gid = cleanText(c.groupId) || (cleanText(c.caseNumber) ? DEEP.deriveGroupId(c.caseNumber) : '')
              return gid && gid !== c.groupId ? Object.assign({}, c, { groupId: gid }) : c
            })
            const tpl = EVAL.exportGoldTemplate(prepared, { prefix: 'G' })
            downloadJson('gold-draft-' + stamp() + '.json', tpl)
            setMessage('已导出 gold 草稿：' + tpl.cases.length + ' 个案件（含 documentText / pageRanges 与按案号去审级归一的 groupId），请按 evaluation/README-标注指南.md 逐条复核后再作为金标准。')
          } catch (err) { setMessage('导出 gold 草稿失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportLibraryBackup() {
          if (!library.cases.length) { setMessage('案例库为空。'); return }
          try {
            const cases = library.cases.map(function (c) { const copy = Object.assign({}, c); delete copy.previewUrl; return copy })
            downloadJson('claim-defense-library-' + stamp() + '.json', { schemaVersion: 'cdm-library-backup-v2', exportedAt: new Date().toISOString(), activeId: library.activeId, cases: cases })
            const withDoc = cases.filter(function (c) { return c.documentText }).length
            setMessage('已导出案例库备份 JSON：' + cases.length + ' 个案例（其中 ' + withDoc + ' 个含文书原文与分页锚点，可直接用于评测或迁移到另一台机器导入恢复）。')
          } catch (err) { setMessage('导出备份失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportExcel() {
          if (!library.cases.length) { setMessage('案例库为空。'); return }
          try {
            const bytes = CORE.buildBatchWorkbook(library.cases)
            downloadFile('claim-defense-cases-' + stamp() + '.xlsx', new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
            setMessage('已导出 ' + library.cases.length + ' 个案例：15 个工作表（原 9 表 + 诉请清单 / 实体权利义务 / 要件检视明细 / 推理复核问题 / 规范检索与时点 / 证据锚点与复核），本地生成，0 token。')
          } catch (err) { setMessage('Excel 导出失败：' + (err && err.message ? err.message : String(err))) }
        }

        const caseRows = library.cases.map(function (c, idx) {
          const s = caseSummaries.find(function (x) { return x.id === c.id })
          const meta = s && s.ok
            ? (s.stats.parties + ' 主体 · ' + s.stats.facts + ' 主张' + (s.stats.obligations ? ' · ' + s.stats.obligations + ' 义务' : '') + ' · ' + s.stats.contestations + ' 争点连线' + (c.pendingReview && c.pendingReview.length ? ' · 待确认 ' + c.pendingReview.length : ''))
            : ('解析错误：' + (s && s.error ? s.error : '未知'))
          return h('div', { key: c.id, className: 'cd-case-item' + (c.id === library.activeId ? ' is-active' : '') },
            h('button', { type: 'button', className: 'cd-case-main', onClick: function () { selectCase(c.id) } },
              h('div', { className: 'cd-case-title' }, idx + 1 + '. ' + (c.title || '未命名案例')),
              h('div', { className: 'cd-case-meta' }, meta + (c.source ? ' · 来源：' + c.source : ''))),
            h('button', { type: 'button', className: 'cd-iconbtn', title: '删除案例', 'aria-label': '删除案例 ' + (c.title || ''), onClick: function () { removeCase(c.id) } }, '×'))
        })

        const libraryPanel = h('div', { className: 'cd-subpanel' },
          h('div', { className: 'cd-subhead' },
            h('h3', { className: 'cd-subtitle' }, '案例库 · 批量上传与批量导出'),
            h('span', { className: 'cd-mini' }, '本地规则 0 token · 深度解析按需')),
          h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
            h('label', { className: 'cd-btn cd-filebtn', htmlFor: 'cd-doc-files' }, busy ? '读取中…' : '＋ 批量上传案例文书（含 PDF）'),
            h('input', { id: 'cd-doc-files', type: 'file', multiple: true, accept: '.pdf,.docx,.txt,.md,.markdown,.html,.htm,.json', style: { display: 'none' }, disabled: busy, onChange: handleDocumentFiles }),
            h('button', { type: 'button', className: 'cd-btn cd-btn-primary', onClick: exportExcel }, '⇩ 批量导出 Excel（' + library.cases.length + ' 个案例 · 15 表）'),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: addCase }, '＋ 新建空白案例'),
            h('button', { type: 'button', id: 'cd-export-backup', className: 'cd-btn cd-btn-ghost', onClick: exportLibraryBackup }, '导出案例库备份 JSON')),
          h('span', { className: 'cd-mini', style: { display: 'block', marginTop: 8 } }, '支持一次选多个 PDF/DOCX/TXT/MD/HTML/JSON；每个文件成为一个案例，或 JSON 内多个案例。PDF 需有文字层；扫描件可在上方「深度解析」卡片开启 OCR（需先启动本地 OCR 服务）。备份 JSON 同时保存案例库 JSON 与含原文/分页锚点的完整结构。'),
          h('div', { className: 'cd-case-list' }, caseRows),
          h('div', { className: 'cd-mini', style: { marginTop: 8 } }, 'Excel 工作簿（15 表）：案例总览、攻防事实明细、矩阵宽表、争点对抗明细、事项组校验、动态事件变迁、问题清单、规范映射、说明 + 诉请清单、实体权利义务、要件检视明细、推理复核问题、规范检索与时点、证据锚点与复核。所有分析都在本机生成、0 token。'))

        if (!active) return h('div', { className: 'cd-root' }, h('style', null, CSS + CSS_EXTRA), h('div', { className: 'cd-empty' }, '案例库为空。请新建案例。'))

        const topMetrics = h('div', { className: 'cd-metrics cd-metrics-6' },
          h(Metric, { label: '明示主张', value: stats ? stats.facts : '—', testid: 'cd-stat-facts' }),
          h(Metric, { label: '义务 / 诉请', value: stats ? ((stats.obligations || 0) + ' / ' + (stats.claims || 0)) : '—', testid: 'cd-stat-obligations' }),
          h(Metric, { label: '对抗争点连线', value: stats ? stats.contestations : '—' }),
          h(Metric, { label: '内在冲突', value: stats ? stats.conflicts : '—', tone: stats && stats.conflicts > 0 ? 'is-danger' : 'is-ok', testid: 'cd-stat-conflicts' }),
          h(Metric, { label: '核对提示', value: stats ? stats.warnings : '—', tone: stats && stats.warnings > 0 ? 'is-warn' : 'is-ok', testid: 'cd-stat-warnings' }),
          h(Metric, { label: '待人工确认', value: pendingList.length, tone: pendingList.length > 0 ? 'is-warn' : 'is-ok', testid: 'cd-stat-pending' }))

        const titleCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '01 · 当前案例'),
            h('span', { className: 'cd-mini' }, savedAt ? '本地已保存 ' + savedAt : '本地自动保存')),
          h('label', { className: 'cd-label' }, '案件标题'),
          h('input', { className: 'cd-input', value: active.title || '', placeholder: '例如：甲的土地案', onChange: changeTitle }),
          active.source ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '来源：' + active.source) : null,
          active.caseNumber || active.court || active.causeOfAction || active.groupId
            ? h('div', { className: 'cd-doc-meta', style: { marginTop: 8 } },
              active.caseNumber ? h('span', null, '案号 ' + active.caseNumber) : null,
              active.court ? h('span', null, active.court) : null,
              active.causeOfAction ? h('span', null, '案由 ' + active.causeOfAction) : null,
              active.groupId ? h('span', null, '分组 ' + active.groupId) : null,
              active.extractionMeta && active.extractionMeta.engine === 'deep-v2' ? h('span', null, '深度解析 · ' + (active.extractionMeta.model || 'LLM')) : null)
            : null,
          h('label', { className: 'cd-label' }, '主体（可三方及以上；每条事实必须指明相对人）'),
          h('div', { className: 'cd-tags' }, parties.map(function (p) {
            return h('span', { key: p, className: 'cd-party-chip' }, p, h('button', { type: 'button', title: '移除主体', onClick: function () { removeParty(p) } }, '×'))
          })),
          h('div', { className: 'cd-toolbar-row' },
            h('input', { className: 'cd-input', style: { maxWidth: 220 }, value: newParty, placeholder: '新增主体名称', onChange: function (e) { setNewParty(e.target.value) } }),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: addParty }, '＋ 添加主体')),
          h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '主体名称是关系端点；删除前需先移除被引用的事实、事件、义务与诉请。'))

        const relationForm = h('form', { className: 'cd-subpanel cd-relation-form', onSubmit: addFact },
          h('div', { className: 'cd-subhead' },
            h('h3', { className: 'cd-subtitle' }, '添加攻防主张'),
            h('span', { className: 'cd-mini' }, '谁向谁 · 何事 · 何位置 · 何阶段/主备位 · 法院态度')),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '主张方（holder：提出请求/抗辩的一方）'),
              h('select', { className: 'cd-select', value: safeHolder, onChange: function (e) { setHolder(e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
            h('div', null, h('label', { className: 'cd-label' }, '相对方（counterparty）'), h('select', { className: 'cd-select', value: safeCounterparty, onChange: function (e) { setCounterparty(e.target.value) } }, others.map(function (p) { return h('option', { key: p, value: p }, p) })))),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '攻防位置（八位置）'),
              h('select', { className: 'cd-select', value: kind, onChange: function (e) { setKind(e.target.value) } },
                h('optgroup', { label: '第一阶 · 发生与变动主线' }, ORDER.slice(0, 4).map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) })),
                h('optgroup', { label: '第二阶 · 抗辩防御线' }, ORDER.slice(4).map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) })))),
            h('div', null, h('label', { className: 'cd-label' }, '法律阶段 / 主备位（event）'), h('input', { className: 'cd-input', value: factEvent, placeholder: '例：解除后、主位抗辩、备位抗辩', onChange: function (e) { setFactEvent(e.target.value) } }))),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '顺位（priority）'),
              h('select', { className: 'cd-select', value: priority, onChange: function (e) { changePriority(e.target.value) } },
                PRIORITY_OPTIONS.map(function (v) { return h('option', { key: v || 'none', value: v }, v || '（未标注）') }))),
            h('div', null, h('label', { className: 'cd-label' }, '法院态度（可选）'),
              h('select', { className: 'cd-select', value: courtView, onChange: function (e) { setCourtView(e.target.value) } },
                h('option', { value: '' }, '（未标注）'),
                COURT_VIEW_OPTIONS.map(function (v) { return h('option', { key: v, value: v }, v) })))),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '中文法分类线索（可选）'),
              h('select', { className: 'cd-select', value: cnCategory, onChange: function (e) { setCnCategory(e.target.value) } },
                h('option', { value: '' }, '（不填）'),
                CORE.CN_CATEGORIES.map(function (c) { return h('option', { key: c.id, value: c.label }, c.label) }))),
            h('div', null, h('label', { className: 'cd-label' }, '救济 / 后果（可选）'), h('input', { className: 'cd-input', value: remedy, placeholder: '例：请求支付货款', onChange: function (e) { setRemedy(e.target.value) } }))),
          h('label', { className: 'cd-label' }, '争点事项 matter（同一请求的双方须写同一标签才能对抗连线）'),
          h('textarea', { className: 'cd-input cd-input-area', rows: 2, value: matter, placeholder: '例：货款、借款、诉讼时效、合同效力（双方同一事项写同一词）', onChange: function (e) { setMatter(e.target.value) } }),
          h('label', { className: 'cd-label' }, '备注 / 原文引句（可选；手工条目可把关键原文粘到这里便于核对）'),
          h('input', { className: 'cd-input', value: note, placeholder: '例：被告依据转账凭证主张已部分清偿', onChange: function (e) { setNote(e.target.value) } }),
          h('div', { className: 'cd-fact-sub', style: { marginTop: 10 } },
            draftConcept.zh + '（' + draftConcept.alias + '）：' + draftConcept.meaning + ' 同主体互斥：' + (draftConcept.incompatible.length ? draftConcept.incompatible.map(function (k) { return CONCEPTS[k].zh }).join('、') : '无（按审查顺位处理）') + '；证明责任定位：' + draftConcept.burdenShort),
          h('div', { className: 'cd-form-actions' }, h('button', { type: 'submit', className: 'cd-btn cd-btn-primary' }, '＋ 添加到模型')))

        const coreCard = h('section', { className: 'cd-card cd-core-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '00 · 案例库与法律关系录入'),
            h('span', { className: 'cd-mini' }, '上传 → 规则初稿 → 深度解析（可选）→ 人工复核')),
          h('div', { className: 'cd-merge-grid' }, libraryPanel, relationForm),
          h('div', { className: 'cd-status' }, message))

        const extraction = active.extraction || null
        const autoFactsCount = (active.facts || []).filter(function (f) { return f.auto }).length
        const manualFactsCount = (active.facts || []).length - autoFactsCount
        const pageRangeCount = Array.isArray(active.pageRanges) ? active.pageRanges.length : 0
        const docCard = h('section', { className: 'cd-card cd-doc-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '02 · 文书原文与模型导入'),
            h('span', { className: 'cd-mini' }, active.documentText ? '原文已保存 · 攻防 ' + (active.facts || []).length + ' 条 · 义务 ' + (active.obligations || []).length + ' 条' : '尚未上传文书')),
          active.documentText
            ? h('div', null,
              h('div', { className: 'cd-doc-meta' },
                h('span', null, active.documentName || active.source || '已保存文档'),
                h('span', null, String(active.documentFormat || 'text').toUpperCase()),
                active.documentPages ? h('span', null, active.documentPages + ' 页') : null,
                pageRangeCount ? h('span', null, '分页锚点 ' + pageRangeCount + ' 页') : null,
                extraction && extraction.chars ? h('span', null, extraction.chars + ' 字') : null,
                extraction && extraction.ocrUsed ? h('span', null, 'OCR ' + ((extraction.ocrPages || []).length) + ' 页') : null,
                h('span', null, '自动草稿 ' + autoFactsCount + ' · 手工 ' + manualFactsCount)),
              extraction && extraction.mode === 'criminal'
                ? h('div', { className: 'cd-doc-role' }, '刑事识别模式 · ' + (extraction.partyLegend || ''))
                : null,
              extraction && extraction.warnings && extraction.warnings.length
                ? h('div', { className: 'cd-doc-warn' }, extraction.warnings.join('；'))
                : null,
              extraction && extraction.layoutWarnings && extraction.layoutWarnings.length
                ? h('div', { className: 'cd-doc-warn' }, '版面/OCR 提示：' + extraction.layoutWarnings.join('；'))
                : null,
              h('div', { className: 'cd-toolbar-row' },
                h('button', { type: 'button', className: 'cd-btn cd-btn-primary', disabled: busy, onClick: reimportActiveDocument }, '↻ 重新识别并导入模型（本地规则）'),
                h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: useSelectedSourceText }, '选中文字 → 事项'),
                active.previewUrl ? h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: function () { setPreviewOpen(function (v) { return !v }) } }, previewOpen ? '收起 PDF 预览' : 'PDF 原文预览') : null),
              previewOpen && active.previewUrl
                ? h('iframe', { id: 'cd-pdf-frame', className: 'cd-pdf-frame', title: 'PDF 原文预览（第 ' + previewPage + ' 页）', src: active.previewUrl + '#page=' + previewPage, key: active.id + ':' + previewPage })
                : null,
              extraction && extraction.unmatched && extraction.unmatched.length
                ? h('details', { className: 'cd-unmatched' },
                  h('summary', null, '未自动命中的片段（' + (extraction.unmatchedTotal || extraction.unmatched.length) + '）'),
                  extraction.unmatched.map(function (s, i) {
                    const snippet = cleanText(s && typeof s === 'object' ? (s.text || s.snippet || s.clause || '') : s)
                    if (!snippet) return null
                    return h('button', { key: i, type: 'button', className: 'cd-snippet', title: '点击把该片段填入事项输入框', onClick: function () { setMatter(snippet.slice(0, 600)); setMessage('已把未命中片段填入「事项」输入框。') } }, snippet)
                  }))
                : null,
              h('textarea', { id: 'cd-doc-source', className: 'cd-doc-preview', readOnly: true, rows: 8, spellCheck: false, value: active.documentText }))
            : h('div', null,
              h('div', { className: 'cd-empty' }, '尚未上传文书。上传 PDF / DOCX / TXT / MD / HTML 后，原文会保存在对应案例，并在左侧模型里生成关系草稿。扫描版 PDF 可在「深度解析」卡片开启 OCR 并先启动本地 OCR 服务。'),
              h('div', { className: 'cd-toolbar-row' },
                h('label', { className: 'cd-btn cd-btn-primary cd-filebtn', htmlFor: 'cd-doc-files-inline' }, busy ? '读取中…' : '＋ 上传文书生成案例'),
                h('input', { id: 'cd-doc-files-inline', type: 'file', multiple: true, accept: '.pdf,.docx,.txt,.md,.markdown,.html,.htm,.json', style: { display: 'none' }, disabled: busy, onChange: handleDocumentFiles }),
                h('span', { className: 'cd-mini' }, '多个文件各成一个新案例；扫描版 PDF 可勾选深度解析卡片中的 OCR。'))))

        const factsList = analysis && !analysis.error && analysis.facts.length
          ? h('ul', { className: 'cd-facts' }, analysis.facts.map(function (f) {
            const c = CONCEPTS[f.kind]
            const verified = f.annotationStatus === '人工已核'
            const metaText = [
              f.priority ? '顺位：' + f.priority : '',
              f.event ? '阶段/主备位：' + f.event : '',
              f.proceduralStage ? '程序：' + f.proceduralStage : '',
              f.section ? '段落：' + f.section : '',
              f.claimId ? '诉请：' + f.claimId : '',
              f.courtView ? '法院：' + courtViewLabelOf(f.courtView) : '',
              f.cnCategory ? '分类：' + f.cnCategory : '',
              '举证：' + c.burdenShort,
              f.verification ? '锚点：' + verifLabel(f.verification) : '',
              f.note || '',
            ].filter(Boolean).join(' · ')
            return h('li', { key: f.id, className: 'cd-fact' },
              h('div', { className: 'cd-fact-top' },
                h('span', { className: 'cd-fid' }, f.id),
                h('button', { type: 'button', className: 'cd-kind-pill' + (c.tier === 'second' ? ' is-second' : ''), title: '点击查看归类理由、举证责任与成立要件', onClick: function () { selectFact(f) } }, c.zh + ' · ' + c.en),
                h('span', { className: 'cd-fact-holder' }, f.holder + ' → ' + f.counterparty),
                f.priority === '备位' || f.priority === '主位' ? h('span', { className: 'cd-badge cd-badge-warn' }, f.priority) : null,
                verified ? h('span', { className: 'cd-badge cd-badge-ok' }, '人工已核') : h('span', { className: 'cd-badge cd-badge-muted' }, '机器初稿'),
                h('button', { type: 'button', className: 'cd-iconbtn', title: '删除 ' + f.id, onClick: function () { removeFact(f.id) } }, '×')),
              h('div', { className: 'cd-fact-matter' }, f.matter),
              h('div', { className: 'cd-fact-sub' }, metaText),
              f.quote ? h('div', { className: 'cd-fact-sub', style: { marginTop: 3 } }, '原文“' + f.quote + '”' + (f.page ? '（第 ' + f.page + ' 页）' : '')) : null,
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 6 } },
                h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { locateInDoc(f, f.id) } }, '查看原文'),
                verified ? null : h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { markFactVerified(f.id) } }, '标为人工已核'),
                f.courtQuote ? h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', title: '定位法院说理引文（第 ' + (f.courtPage || '?') + ' 页）', onClick: function () { locateInDoc({ spanStart: -1, spanEnd: -1, page: f.courtPage || f.page, quote: f.courtQuote }, f.id + ' 法院说理') } }, '法院说理') : null))
          }))
          : h('div', { className: 'cd-empty' }, '还没有主张条目。先添加主体，再录入“谁向谁主张什么、属于哪一攻防位置、针对何争点事项”；或上传文书后由本地规则 / 深度解析生成初稿。')

        const factsCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '03 · 主张与抗辩清单（明示）'),
            h('span', { className: 'cd-mini' }, analysis && analysis.stats ? analysis.stats.facts + ' 条明示 · 对抗连线 ' + analysis.stats.contestations + ' 条 · 人工已核 ' + (analysis.stats.humanVerified || 0) + ' 条' : '')),
          factsList)

        const pendingCard = pendingList.length ? h('section', { className: 'cd-card', id: 'cd-pending-card', style: { borderColor: 'rgba(239,201,110,.42)' } },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '待人工确认队列（引文 / 字段未通过硬校验）'),
            h('span', { className: 'cd-mini' }, pendingList.length + ' 条 · 不自动入库')),
          h('div', { className: 'cd-mini', style: { marginBottom: 8 } }, '以下条目因引文无法逐字定位、页码/段落不在说理或判项、当事人或法院态度取值异常等原因未进入正式模型。请对照原文核对：确认无误点「批准入库」（记为人工已核，并保留原校验失败原因），否则「丢弃」。'),
          pendingList.map(function (entry, idx) {
            const item = entry && entry.item ? entry.item : {}
            const title = entry.type === 'obligation'
              ? ('义务：' + (item.debtor || '?') + ' → ' + (item.creditor || '?') + '：' + (item.content || item.matter || ''))
              : ('攻防：' + (item.holder || '?') + ' → ' + (item.counterparty || '?') + '「' + (CONCEPTS[item.kind] ? CONCEPTS[item.kind].zh : (item.kind || '')) + '」' + (item.matter || ''))
            const qc = entry && entry.quoteCheck && entry.quoteCheck.ok ? entry.quoteCheck : null
            const quote = (qc && qc.quote) || item.quote || ''
            const page = qc ? qc.page : item.page
            return h('div', { key: idx, className: 'cd-review-item' },
              h('div', { className: 'cd-fact-top' },
                h('span', { className: 'cd-badge cd-badge-warn' }, entry && entry.type === 'obligation' ? '实体义务' : '诉讼攻防'),
                item.priority ? h('span', { className: 'cd-badge' }, item.priority) : null,
                (item.claimId || (entry && entry.claimId)) ? h('span', { className: 'cd-badge cd-badge-muted' }, '诉请 ' + (item.claimId || entry.claimId)) : null),
              h('div', { className: 'cd-fact-matter' }, title),
              h('div', { className: 'cd-fact-sub' }, '未通过原因：' + ((entry && entry.reason) || '未知')),
              quote ? h('div', { className: 'cd-fact-sub' }, '模型引文：“' + quote + '”' + (page ? '（第 ' + page + ' 页）' : '')) : null,
              item.courtView ? h('div', { className: 'cd-fact-sub' }, '模型标注法院态度：' + item.courtView + (item.courtQuote ? '（理由引文：“' + item.courtQuote + '”）' : '')) : null,
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 6 } },
                h('button', { type: 'button', className: 'cd-btn cd-btn-primary cd-btn-sm', onClick: function () { approvePending(idx) } }, '批准入库'),
                h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { discardPending(idx) } }, '丢弃')))
          })) : null

        const eventList = analysis && !analysis.error && analysis.events.length
          ? analysis.events.map(function (e) {
            return h('div', { key: e.id, className: 'cd-event' },
              h('b', null, e.id + (e.time ? ' · ' + e.time : '')), '　', e.actor + ' → ' + e.counterparty + '：' + e.trigger + '；' + (e.beforeKind ? CONCEPTS[e.beforeKind].zh : '—') + ' → ' + (e.afterKind ? CONCEPTS[e.afterKind].zh : '—') + (e.remedy ? '；救济：' + e.remedy : ''),
              h('button', { type: 'button', className: 'cd-iconbtn', title: '删除事件 ' + e.id, onClick: function () { removeEvent(e.id) } }, '×'))
          })
          : h('div', { className: 'cd-empty' }, '暂无事件。事件用于记录“什么行为/事件使何种位置改变”，例如许可、解除、撤销、违约。')
        const eventsCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '04 · 动态事件'), h('span', { className: 'cd-mini' }, '状态改变 + 触发 + 救济')),
          h('details', null,
            h('summary', { className: 'cd-linkbtn' }, '＋ 添加事件'),
            h('form', { onSubmit: addEvent },
              h('div', { className: 'cd-grid3' },
                h('div', null, h('label', { className: 'cd-label' }, '时间（可选）'), h('input', { className: 'cd-input', value: eventForm.time, onChange: function (e) { setEF('time', e.target.value) } })),
                h('div', null, h('label', { className: 'cd-label' }, '行动者'), h('select', { className: 'cd-select', value: safeActor, onChange: function (e) { setEF('actor', e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
                h('div', null, h('label', { className: 'cd-label' }, '相对人'), h('select', { className: 'cd-select', value: safeEventCp, onChange: function (e) { setEF('counterparty', e.target.value) } }, eventOthers.map(function (p) { return h('option', { key: p, value: p }, p) })))),
              h('label', { className: 'cd-label' }, '触发事件 / 行为'), h('input', { className: 'cd-input', value: eventForm.trigger, placeholder: '例：乙向甲送达合同解除通知', onChange: function (e) { setEF('trigger', e.target.value) } }),
              h('div', { className: 'cd-grid2' },
                h('div', null, h('label', { className: 'cd-label' }, '涉及事项'), h('input', { className: 'cd-input', value: eventForm.matter, placeholder: '例：货款支付请求', onChange: function (e) { setEF('matter', e.target.value) } })),
                h('div', null, h('label', { className: 'cd-label' }, '救济 / 后果（可选）'), h('input', { className: 'cd-input', value: eventForm.remedy, placeholder: '例：恢复原状或赔偿损失', onChange: function (e) { setEF('remedy', e.target.value) } }))),
              h('div', { className: 'cd-grid2' },
                h('div', null, h('label', { className: 'cd-label' }, '前位置'), h('select', { className: 'cd-select', value: eventForm.beforeKind, onChange: function (e) { setEF('beforeKind', e.target.value) } }, h('option', { value: '' }, '（不填）'), ORDER.map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) }))),
                h('div', null, h('label', { className: 'cd-label' }, '后位置'), h('select', { className: 'cd-select', value: eventForm.afterKind, onChange: function (e) { setEF('afterKind', e.target.value) } }, h('option', { value: '' }, '（不填）'), ORDER.map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) })))),
              h('div', { className: 'cd-toolbar-row' }, h('button', { type: 'submit', className: 'cd-btn cd-btn-primary' }, '＋ 添加事件')))),
          eventList)

        // ===================== 深度解析卡片 =====================
        function renderDeepCard() {
          const d = deep
          const pack = active ? audits[active.id] : null
          const llm = llmInfo
          const providers = llm && Array.isArray(llm.providers) ? llm.providers : []
          const models = llm && Array.isArray(llm.models) ? llm.models : []
          const modelIds = models.map(function (m) { return m.id })
          if (d.model && modelIds.indexOf(d.model) < 0) modelIds.unshift(d.model)
          const providerIds = providers.map(function (p) { return p.id })
          if (d.provider && providerIds.indexOf(d.provider) < 0) providerIds.unshift(d.provider)
          const withDocCount = library.cases.filter(function (c) { return c.documentText && String(c.documentText).trim() }).length
          const apiHint = apiInfo.checked && !apiInfo.ok
            ? h('div', { className: 'cd-doc-warn' }, '本机插件后端不可用：' + apiInfo.error + ' 深度解析依赖 DSH 客户端内置的插件后端（/dsh-claim-defense-matrix/api）；本地规则建模、上传识别与导出不受影响。')
            : null
          const modeHint = d.mode === 'host'
            ? (llm && llm.hostLlm === false
              ? '未检测到宿主 llm 服务（' + ((llm.warnings || []).join('；') || '宿主未配置模型') + '）；可改用 OpenAI 兼容接口（如本机 Ollama）。'
              : '复用 DSH 已配置的模型，密钥由宿主管理，无需填写。' + (llm && llm.defaultSelection ? ' 当前默认：' + llm.defaultSelection.provider + ' / ' + llm.defaultSelection.model : '（尚未读取到默认模型，可点刷新）'))
            : d.mode === 'openai'
              ? '调用 OpenAI 兼容 /chat/completions：本地 Ollama 默认 http://127.0.0.1:11434/v1（模型如 qwen2.5:7b）；云端填对应 baseUrl 与模型名。API Key 默认只驻留在本页内存与后端进程内存，勾选“把 API Key 保存到本机后端配置”才写入配置文件（接口不回显明文）。' + (d.hasSavedKey ? ' 后端已保存过 Key。' : '')
              : '仅本地规则：上传后由确定性规则生成初稿，不调用模型；深度解析按钮不可用。'
          const modeRow = h('div', { className: 'cd-grid3' },
            h('div', null,
              h('label', { className: 'cd-label' }, '解析方式'),
              h('select', { id: 'cd-deep-mode', className: 'cd-select', value: d.mode, onChange: function (e) { setDeepField('mode', e.target.value) } },
                h('option', { value: 'host' }, '宿主模型（复用 DSH 已配置模型，无需 Key）'),
                h('option', { value: 'openai' }, 'OpenAI 兼容接口（本地 Ollama / 云端）'),
                h('option', { value: 'local' }, '仅本地规则（0 token，不调用模型）'))),
            d.mode === 'host'
              ? h('div', null,
                h('label', { className: 'cd-label' }, '宿主 provider'),
                h('select', { id: 'cd-deep-provider', className: 'cd-select', value: d.provider || '', onChange: function (e) { setDeepField('provider', e.target.value) } },
                  h('option', { value: '' }, '（默认）'),
                  providerIds.map(function (id) { return h('option', { key: id, value: id }, id) })))
              : d.mode === 'openai'
                ? h('div', null,
                  h('label', { className: 'cd-label' }, '接口地址 baseUrl（含 /v1）'),
                  h('input', { id: 'cd-deep-openai-base', className: 'cd-input', value: d.baseUrl || '', placeholder: 'http://127.0.0.1:11434/v1', onChange: function (e) { setDeepField('baseUrl', e.target.value) } }))
                : h('div', null, h('label', { className: 'cd-label' }, '离线'), h('div', { className: 'cd-mini' }, '本地规则引擎已内置于页面，无需网络。')),
            d.mode === 'host'
              ? h('div', null,
                h('label', { className: 'cd-label' }, '宿主模型'),
                h('select', { id: 'cd-deep-model', className: 'cd-select', value: d.model || '', onChange: function (e) { setDeepField('model', e.target.value) } },
                  h('option', { value: '' }, '（默认）'),
                  modelIds.map(function (id) { return h('option', { key: id, value: id }, id) })))
              : d.mode === 'openai'
                ? h('div', null,
                  h('label', { className: 'cd-label' }, '模型名称'),
                  h('input', { id: 'cd-deep-openai-model', className: 'cd-input', value: d.cloudModel || '', placeholder: 'qwen2.5:7b', onChange: function (e) { setDeepField('cloudModel', e.target.value) } }))
                : h('div', null, h('label', { className: 'cd-label' }, '当前模型'), h('div', { className: 'cd-mini' }, '无（仅规则）')))
          const optionRow = h('div', { className: 'cd-grid3' },
            h('div', null,
              h('label', { className: 'cd-label' }, '扫描件 OCR（本地 OCR 服务）'),
              h('label', { className: 'cd-check', style: { marginTop: 0 } },
                h('input', { id: 'cd-deep-ocr-toggle', type: 'checkbox', checked: !!d.useOcr, onChange: function (e) { setDeepField('useOcr', !!(e && e.target && e.target.checked)) } }),
                'PDF 某页文字少于 30 字时调用 OCR'),
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 4 } },
                h('input', { id: 'cd-deep-ocr-url', className: 'cd-input', style: { flex: '1 1 160px' }, value: d.ocrUrl || '', placeholder: 'http://127.0.0.1:8866/ocr', onChange: function (e) { setDeepField('ocrUrl', e.target.value) } }),
                h('button', { type: 'button', id: 'cd-deep-ocr-check', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: checkOcr }, '检测 OCR 服务')),
              ocrCheck ? h('div', { className: 'cd-mini', style: { marginTop: 4 } }, ocrCheck.ok ? ('OCR 服务' + (ocrCheck.service && ocrCheck.service.ready === false ? '在线（引擎尚未加载）' : '就绪')) : ('OCR 不可用：' + (ocrCheck.error || ocrCheck.hint || ('HTTP ' + ocrCheck.status)))) : null),
            h('div', null,
              h('label', { className: 'cd-label' }, '抽取选项'),
              h('label', { className: 'cd-check', style: { marginTop: 0 } },
                h('input', { id: 'cd-deep-critic', type: 'checkbox', checked: d.llmCritic !== false, onChange: function (e) { setDeepField('llmCritic', !!(e && e.target && e.target.checked)) } }),
                'LLM Critic 复核（额外 1 次模型调用）'),
              h('label', { className: 'cd-check' },
                h('input', { id: 'cd-deep-auto', type: 'checkbox', checked: !!d.autoDeep, onChange: function (e) { setDeepField('autoDeep', !!(e && e.target && e.target.checked)) } }),
                '上传后立即深度解析（默认关闭，按需计费）')),
            h('div', null,
              h('label', { className: 'cd-label' }, '设置'),
              d.mode === 'openai'
                ? h('input', { id: 'cd-deep-apikey', type: 'password', autoComplete: 'off', className: 'cd-input', style: { marginBottom: 4 }, value: d.apiKey || '', placeholder: d.hasSavedKey ? '后端已保存 Key（留空则沿用已保存值）' : '本地 Ollama 可留空；云端填 API Key', onChange: function (e) { setDeepField('apiKey', e.target.value) } })
                : null,
              d.mode === 'openai'
                ? h('label', { className: 'cd-check', style: { marginTop: 0 } },
                  h('input', { id: 'cd-deep-save-key', type: 'checkbox', checked: !!d.saveApiKey, onChange: function (e) { setDeepField('saveApiKey', !!(e && e.target && e.target.checked)) } }),
                  '把 API Key 保存到本机后端配置')
                : null,
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 4 } },
                h('button', { type: 'button', id: 'cd-deep-save', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: saveDeepSettings }, '保存设置到后端'),
                d.mode === 'host' ? h('button', { type: 'button', id: 'cd-deep-refresh', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { refreshModels(false) } }, '↻ 刷新宿主模型') : null)))
          const actionRow = h('div', { className: 'cd-toolbar-row' },
            h('button', { type: 'button', id: 'cd-deep-run', className: 'cd-btn cd-btn-primary', disabled: running || d.mode === 'local' || !active.documentText, onClick: runDeepActive }, '▶ 深度解析当前案例'),
            h('button', { type: 'button', id: 'cd-deep-batch', className: 'cd-btn cd-btn-ghost', disabled: running || d.mode === 'local' || withDocCount === 0, onClick: runDeepBatch }, '▶▶ 批量深度解析（' + withDocCount + ' 个有原文的案例）'),
            h('button', { type: 'button', id: 'cd-deep-cancel', className: 'cd-btn cd-btn-ghost', disabled: !running, onClick: cancelDeep }, '■ 取消'),
            h('span', { className: 'cd-mini' }, active.documentText ? (d.mode === 'local' ? '当前为仅本地规则' : '将调用：' + modelLabelOf(d)) : '当前案例无原文，请先上传文书'))
          const progressBox = run ? h('div', { className: 'cd-progress', id: 'cd-deep-progress' },
            h('div', { className: 'cd-progress-bar' }, h('i', { style: { width: Math.max(0, Math.min(100, Number(run.percent) || 0)) + '%' } })),
            h('div', null, (run.batch ? '批量 ' + run.batch.index + '/' + run.batch.total + ' · ' : '') + Math.round(Number(run.percent) || 0) + '% · ' + (run.message || '')),
            run.running ? null : h('div', { className: 'cd-mini', style: { marginTop: 4 } }, '状态：' + (run.phase === 'done' ? '完成' : run.phase === 'aborted' ? '已取消' : run.phase === 'error' ? '出错' : '空闲'))) : null
          const auditRow = pack ? h('div', { className: 'cd-doc-meta', style: { marginTop: 8, alignItems: 'center' } },
            h('span', null, '最近一次深度解析：' + (pack.model || (pack.audit && pack.audit.model) || '模型')),
            pack.promptVersion ? h('span', null, pack.promptVersion) : null,
            pack.schemaVersion ? h('span', null, pack.schemaVersion) : null,
            pack.audit && Array.isArray(pack.audit.calls) ? h('span', null, '模型调用 ' + pack.audit.calls.length + ' 次') : null,
            h('span', null, '待人工确认 ' + ((pack.pendingReview || []).length) + ' 条'),
            h('button', { type: 'button', id: 'cd-deep-audit-download', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: downloadAudit }, '下载审计包 JSON'),
            h('button', { type: 'button', id: 'cd-deep-audit-save', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: saveAuditBackend }, '审计包落盘到本机'))
            : h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '当前案例尚未运行深度解析。每次运行的 prompt、模型原始输出、Critic 问题与待确认队列都保存在本页内存的审计包中（不写入 localStorage、不上传），可下载 JSON 或由本机后端落盘，用于论文复现。')
          const warningsBox = pack && pack.warnings && pack.warnings.length
            ? h('details', { className: 'cd-unmatched' },
              h('summary', null, '解析警告（' + pack.warnings.length + '）'),
              h('ul', { className: 'cd-issue-list' }, pack.warnings.map(function (w, i) { return h('li', { key: i }, w) })))
            : null
          return h('section', { className: 'cd-card cd-deep-card', id: 'cd-deep-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '深度解析 · 模型结构化抽取（可选 · 按需计费）'),
              h('span', { className: 'cd-mini' }, (apiInfo.checked ? (apiInfo.ok ? '本机后端已连接' : '本机后端不可用') : '正在检测本机后端…') + ' · 当前：' + (d.mode === 'local' ? '仅本地规则' : modelLabelOf(d)))),
            apiHint,
            modeRow,
            optionRow,
            h('div', { className: 'cd-mini', style: { marginTop: 8 } }, modeHint),
            actionRow,
            progressBox,
            auditRow,
            warningsBox)
        }
        const deepCard = renderDeepCard()

        // ===================== 核心矩阵（沿用 v1 交互） =====================
        const matrixCard = h('section', { className: 'cd-card cd-matrix-focus' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '05 · 核心 · 请求权—抗辩矩阵（主张方 → 相对方 × 8 位置）'),
            h('span', { className: 'cd-mini' }, '只计明示主张 · 蓝标为对方同事项交锋主张')),
          h('div', { className: 'cd-toolbar-row', style: { marginTop: 0, marginBottom: 10 } },
            h('span', { className: 'cd-mini' }, '查看：'),
            h('select', { className: 'cd-select', style: { maxWidth: 150 }, value: safePairHolder, onChange: function (e) { setPairHolder(e.target.value); setSelected(null) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) })),
            h('span', { className: 'cd-mini' }, '向'),
            h('select', { className: 'cd-select', style: { maxWidth: 150 }, value: safePairOther, onChange: function (e) { setPairOther(e.target.value); setSelected(null) } }, pairOthers.map(function (p) { return h('option', { key: p, value: p }, p) }))),
          (function () {
            const row = analysis && !analysis.error ? analysis.rows.find(function (r) { return r.party === safePairHolder && r.other === safePairOther }) : null
            if (!row) return h('div', { className: 'cd-empty' }, '选择一对主体后显示矩阵。')
            const headCells = [h('div', { key: 'corner', className: 'cd-mlabel' }, '主张方 → 相对方')].concat(ORDER.map(function (k) {
              return h('div', { key: k, className: 'cd-mheadcell' + (CONCEPTS[k].tier === 'second' ? ' is-second' : '') }, h('span', { className: 'cd-zh' }, CONCEPTS[k].zh), h('span', { className: 'cd-en' }, CONCEPTS[k].en))
            }))
            const cells = row.cells.map(function (cell) {
              const cls = ['cd-cell']
              if (cell.explicit.length) cls.push('has-explicit')
              if (cell.incoming.length) cls.push('has-derived')
              if (selected && selected.party === row.party && selected.other === row.other && selected.kind === cell.kind) cls.push('is-selected')
              return h('button', { key: cell.kind, type: 'button', className: cls.join(' '), title: row.party + ' 对 ' + row.other + ' 的' + CONCEPTS[cell.kind].zh, onClick: function () { selectCell(row.party, row.other, cell.kind) } },
                cell.explicit.length ? h('span', { className: 'cd-chip' }, '明示 ' + cell.explicit.length) : null,
                cell.incoming.length ? h('span', { className: 'cd-chip cd-chip-de' }, '对方交锋 ' + cell.incoming.length) : null,
                !cell.explicit.length && !cell.incoming.length ? h('span', { className: 'cd-dash' }, '·') : null)
            })
            return h('div', { className: 'cd-matrix-scroll' },
              h('div', { className: 'cd-mrow cd-mhead' }, headCells),
              h('div', { className: 'cd-mrow' }, h('div', { className: 'cd-party' }, row.party, h('small', null, '向 ' + row.other)), cells))
          })(),
          (function () {
            if (!selected || !analysis || analysis.error) return h('div', { className: 'cd-selected cd-selected-empty' }, '点击矩阵任一格或主张标签：查看释义、证明责任分配、同主体互斥项、本条来源以及对方同事项的交锋主张。')
            const row = analysis.rows.find(function (r) { return r.party === selected.party && r.other === selected.other })
            const cell = row && row.cells.find(function (c) { return c.kind === selected.kind })
            if (!cell) return null
            const sc = CONCEPTS[cell.kind]
            const guide = GUIDES[cell.kind]
            const ref = CORE.reference(cell.kind)
            const reasons = []
            cell.explicit.forEach(function (f) {
              reasons.push(h('div', { key: 'ex-' + f.id, className: 'cd-why-item' }, h('b', null, '明示 ' + f.id), (f.courtView ? '（法院：' + courtViewLabelOf(f.courtView) + '）' : ''), '：就「' + f.matter + '」，' + fillRoles(guide.rationale, row.party, row.other) + (f.note ? '（备注：' + f.note + '）' : '')))
            })
            cell.incoming.forEach(function (f) {
              reasons.push(h('div', { key: 'in-' + f.id, className: 'cd-why-item' }, h('b', null, '对方交锋 ' + f.id), '：' + row.other + ' 在同一事项「' + f.matter + '」提出「' + CONCEPTS[f.kind].zh + '」——' + (f.note || f.matter)))
            })
            return h('div', { className: 'cd-selected' },
              h('div', { className: 'cd-selected-kicker' }, '已选位置'),
              h('div', { className: 'cd-selected-title' }, row.party + ' 对 ' + row.other + ' · ' + sc.zh + ' ', h('small', null, sc.en + ' · ' + sc.alias)),
              h('p', null, sc.meaning),
              h('div', { className: 'cd-selected-row' }, h('b', null, '举证责任：'), ref.burden),
              h('div', { className: 'cd-selected-row' }, h('b', null, '规则关系：'), '同主体互斥项：' + (sc.incompatible.length ? sc.incompatible.map(function (k) { return CONCEPTS[k].zh }).join('、') : '无（与其他位置按审查顺位或备位分层处理）') + '　｜　' + (sc.tier === 'second' ? '第二阶（抗辩防御线）' : '第一阶（发生与变动主线）')),
              reasons.length ? h('div', { className: 'cd-why-list' }, reasons) : h('div', { className: 'cd-guide-empty' }, '这一格暂无明示来源；可按下方判断标准与要件把主张录进来。'),
              h('div', { className: 'cd-guide-grid' },
                h('div', { className: 'cd-guide-box' }, h('div', { className: 'cd-guide-title' }, '为什么归入「' + sc.zh + '」？'), h('div', { className: 'cd-guide-standard' }, guide.standard), h('div', { className: 'cd-caution' }, '注意：' + guide.caution)),
                h('div', { className: 'cd-guide-box' }, h('div', { className: 'cd-guide-title' }, '成立 / 改为「' + sc.zh + '」需要什么？'), h('ul', { className: 'cd-needs' }, guide.requirements.map(function (n, i) { return h('li', { key: i }, n) })))))
          })(),
          (function () {
            if (!analysis || analysis.error) return null
            const links = analysis.contestations.filter(function (c) { return c.claimant === safePairHolder && c.defender === safePairOther || c.defender === safePairHolder && c.claimant === safePairOther })
            if (!links.length) return h('div', { className: 'cd-mini', style: { marginTop: 10 } }, '当前主体对暂无跨主体对抗连线（双方对同一事项分别提出进攻与防御主张时会自动连线）。')
            return h('div', { style: { marginTop: 14 } },
              h('div', { className: 'cd-subtitle', style: { marginBottom: 6 } }, '跨主体争点对抗连线（' + links.length + '）'),
              links.map(function (c) {
                return h('div', { key: c.id, className: 'cd-event' },
                  h('b', null, c.id + (c.type === 'rebuttal' ? ' · 再抗辩' : ' · 攻防')), '　', c.claimant + '：「' + CONCEPTS[c.claimKind].zh + '」 ↔ ' + c.defender + '：「' + CONCEPTS[c.defenseKind].zh + '」',
                  h('div', { className: 'cd-mini', style: { marginTop: 3 } }, '争点焦点：' + c.issueFocus + (c.courtView ? ' ｜ 法院态度：' + c.courtView : '')))
              }))
          })(),
          h('div', { className: 'cd-tags', style: { marginTop: 10 } }, PAIRS.map(function (p) { return h('span', { key: p.id, className: 'cd-mini' }, p.label) })))

        const matters = analysis && !analysis.error && analysis.matters.length
          ? analysis.matters.map(function (m) {
            return h('article', { key: m.key, className: 'cd-matter is-' + m.status },
              h('div', { className: 'cd-matter-head' },
                h('div', { className: 'cd-matter-title' }, h('b', null, '事项'), m.label + (m.event ? ' / ' + m.event : '')),
                h('span', { className: 'cd-badge ' + (m.status === 'conflict' ? 'cd-badge-conflict' : m.status === 'warning' ? 'cd-badge-warning' : m.status === 'contested' ? 'cd-badge-consistent' : '') }, m.statusLabel)),
              m.sides.map(function (side) {
                return h('div', { key: side.party + '|' + side.other, className: 'cd-side' },
                  h('div', { className: 'cd-side-title' }, side.party + ' 对 ' + side.other),
                  h('div', { className: 'cd-side-row' }, side.explicit.length ? side.explicit.map(function (f) { return h('span', { key: f.id, className: 'cd-tag' }, CONCEPTS[f.kind].zh + ' · ' + f.id) }) : h('span', { className: 'cd-mini' }, '无')))
              }),
              m.reviewAdvice ? h('div', { className: 'cd-mini', style: { marginTop: 6, color: '#bcd3f2' } }, m.reviewAdvice) : null,
              m.issues.map(function (issue, i) { return h('div', { key: i, className: 'cd-issue ' + issue.level }, (issue.level === 'error' ? '冲突 · ' : '提示 · ') + issue.message) }))
          })
          : h('div', { className: 'cd-empty' }, '暂无事项。只有同一事项（matter）与同一法律阶段/主备位（event）的主张会互相比对。')
        const transRows = analysis && !analysis.error && analysis.translations.length
          ? analysis.translations.map(function (t) {
            return h('div', { key: t.factId, className: 'cd-trans' },
              h('b', null, t.factId + '「' + t.label + '」'), ' → 录入：' + t.kindLabel + '；候选：' + (t.candidateLabels.length ? t.candidateLabels.join(' / ') : '未内置') + '；信任度：' + t.confidence + '；状态：' + (TSTATUS[t.status] || t.status),
              h('small', null, t.caveat))
          })
          : h('div', { className: 'cd-empty' }, '未填写中文法分类。工具不会把“请求权/形成权/抗辩权”机械等同于单一位置。')
        const compareCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '06 · 一致性校验与中文法分类对照'),
            h('span', { className: 'cd-mini' }, '同主体查矛盾 · 跨主体识争点')),
          h('div', { className: 'cd-compare-section' },
            h('h3', { className: 'cd-subtitle' }, '事项组校验与审查顺位'),
            h('div', { className: 'cd-mini', style: { marginBottom: 8 } }, '同主体正面矛盾才判为冲突；跨主体攻防对抗识别为争点；备位抗辩请用「顺位/主备位」分栏。'),
            matters),
          h('div', { className: 'cd-compare-section' },
            h('h3', { className: 'cd-subtitle' }, '中文法分类对照（只作候选）'),
            h('div', { className: 'cd-mini', style: { marginBottom: 8 } }, '分类 ≠ 规范正当性。'),
            transRows,
            h('div', { className: 'cd-fact-sub', style: { marginTop: 8 } }, '看的是攻防立场与要件，不是标签：先区分「否认事实」与「规范抗辩」，再按发生 → 障碍 → 消灭 → 阻止/行使 → 再抗辩 → 救济的顺位审查。')))

        const exportCard = h('section', { className: 'cd-card cd-export' },
          h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '08 · 当前案例导出'), h('span', { className: 'cd-mini' }, 'Markdown · 本地生成')),
          h('div', { className: 'cd-export-actions' },
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: copyMemo }, '复制 Markdown'),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: downloadMemo }, '下载 .md'),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: downloadReasoning }, '下载说理报告 .md')),
          h('details', { className: 'cd-memo-details' }, h('summary', null, '展开 Markdown 预览'), h('pre', { className: 'cd-memo' }, analysis && !analysis.error ? analysis.markdown : '当前案例存在错误，无法生成预览。')))

        // ===================== 标签页：权利义务 · 诉请 =====================
        function renderObligationsTab() {
          const claims = active.claims || []
          const obligations = active.obligations || []
          const claimsCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '诉请清单（claims）· 裁判结果'),
              h('span', { className: 'cd-mini' }, claims.length + ' 项 · 结果口径：支持 / 部分支持 / 不支持 / 法院未回应')),
            claims.length
              ? h('div', { className: 'cd-obl-list' }, claims.map(function (cl) {
                return h('div', { key: cl.id, className: 'cd-obl-item' },
                  h('div', { className: 'cd-fact-top' },
                    h('span', { className: 'cd-fid' }, cl.id),
                    h('span', { className: 'cd-fact-holder' }, (cl.claimant || '') + ' → ' + (cl.respondent || '')),
                    cl.amount ? h('span', { className: 'cd-badge' }, '金额 ' + cl.amount) : null,
                    cl.proceduralStage ? h('span', { className: 'cd-badge cd-badge-muted' }, cl.proceduralStage) : null,
                    h('button', { type: 'button', className: 'cd-iconbtn', title: '删除诉请 ' + cl.id, onClick: function () { removeClaim(cl.id) } }, '×')),
                  h('div', { className: 'cd-fact-matter' }, cl.text),
                  h('div', { className: 'cd-grid3' },
                    h('div', null, h('label', { className: 'cd-label' }, '裁判结果 outcome'),
                      h('select', { className: 'cd-select', 'data-claim-outcome': cl.id, value: courtViewLabelOf(cl.outcome), onChange: function (e) { updateClaim(cl.id, { outcome: e.target.value }) } },
                        h('option', { value: '' }, '（未标注）'),
                        COURT_VIEW_OPTIONS.map(function (v) { return h('option', { key: v, value: v }, v) }))),
                    h('div', null, h('label', { className: 'cd-label' }, '结果理由（可选）'),
                      h('input', { className: 'cd-input', value: cl.outcomeReason || '', placeholder: '例：本院认为……予以支持', onChange: function (e) { updateClaim(cl.id, { outcomeReason: e.target.value }) } })),
                    h('div', null, h('label', { className: 'cd-label' }, '诉请依据（可选）'),
                      h('input', { className: 'cd-input', value: cl.basis || '', placeholder: '例：民法典第577条 / 借款合同第3条', onChange: function (e) { updateClaim(cl.id, { basis: e.target.value }) } }))),
                  h('div', { className: 'cd-fact-sub', style: { marginTop: 4 } }, [
                    cl.outcomeQuote ? '裁判理由引文：“' + cl.outcomeQuote + '”' : '',
                    cl.quote ? '诉请引文：“' + cl.quote + '”' : '',
                    cl.page ? '第 ' + cl.page + ' 页' : '',
                    cl.verification ? '核验：' + verifLabel(cl.verification) : '',
                  ].filter(Boolean).join(' · ')))
              }))
              : h('div', { className: 'cd-empty' }, '暂无诉请。可手工添加，或由深度解析 Pass 1 自动识别；要件检视与采纳率都要以诉请为锚点。'),
            h('details', null,
              h('summary', { className: 'cd-linkbtn' }, '＋ 添加诉请'),
              h('form', { onSubmit: submitClaim },
                h('div', { className: 'cd-grid3' },
                  h('div', null, h('label', { className: 'cd-label' }, '诉请方'), h('select', { id: 'cd-claim-claimant', className: 'cd-select', value: claimClaimant, onChange: function (e) { setClaimField('claimant', e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
                  h('div', null, h('label', { className: 'cd-label' }, '相对方'), h('select', { className: 'cd-select', value: claimRespondent, onChange: function (e) { setClaimField('respondent', e.target.value) } }, claimOthers.map(function (p) { return h('option', { key: p, value: p }, p) }))),
                  h('div', null, h('label', { className: 'cd-label' }, '金额（可选）'), h('input', { className: 'cd-input', value: claimDraft.amount, placeholder: '例：200000', onChange: function (e) { setClaimField('amount', e.target.value) } }))),
                h('label', { className: 'cd-label' }, '诉请内容'), h('input', { id: 'cd-claim-text', className: 'cd-input', value: claimDraft.text, placeholder: '例：请求判令被告偿还借款本金20万元及利息', onChange: function (e) { setClaimField('text', e.target.value) } }),
                h('label', { className: 'cd-label' }, '诉请依据（可选）'), h('input', { className: 'cd-input', value: claimDraft.basis, placeholder: '例：民法典第667条、第675条', onChange: function (e) { setClaimField('basis', e.target.value) } }),
                h('div', { className: 'cd-toolbar-row' }, h('button', { type: 'submit', className: 'cd-btn cd-btn-primary' }, '＋ 添加诉请')))))

          const obligationForm = h('form', { className: 'cd-subpanel', onSubmit: submitObligation },
            h('div', { className: 'cd-subhead' },
              h('h3', { className: 'cd-subtitle' }, oblEditId ? '编辑实体义务 ' + oblEditId : '添加实体义务（双账本 · 账本 A）'),
              h('span', { className: 'cd-mini' }, '只记录当事人之间真实存在的债权债务/给付义务，不把诉讼主张写成已确定义务')),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '债务人 debtor'), h('select', { id: 'cd-obl-debtor', className: 'cd-select', value: oblDebtor, onChange: function (e) { setOblField('debtor', e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
              h('div', null, h('label', { className: 'cd-label' }, '债权人 creditor'), h('select', { id: 'cd-obl-creditor', className: 'cd-select', value: oblCreditor, onChange: function (e) { setOblField('creditor', e.target.value) } }, oblCreditorCands.map(function (p) { return h('option', { key: p, value: p }, p) }))),
              h('div', null, h('label', { className: 'cd-label' }, '义务人类型'), h('select', { className: 'cd-select', value: oblDraft.obligorType || '主债务人', onChange: function (e) { setOblField('obligorType', e.target.value) } }, OBLIGOR_TYPES.map(function (v) { return h('option', { key: v, value: v }, v) })))),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '义务类型'), h('select', { className: 'cd-select', value: oblDraft.obligationType || '给付金钱', onChange: function (e) { setOblField('obligationType', e.target.value) } }, OBLIGATION_TYPES.map(function (v) { return h('option', { key: v, value: v }, v) }))),
              h('div', null, h('label', { className: 'cd-label' }, '事项 / 标的'), h('input', { className: 'cd-input', value: oblDraft.matter, placeholder: '例：借款本金', onChange: function (e) { setOblField('matter', e.target.value) } })),
              h('div', null, h('label', { className: 'cd-label' }, '金额（可选，元）'), h('input', { className: 'cd-input', value: oblDraft.amount, placeholder: '例：200000', onChange: function (e) { setOblField('amount', e.target.value) } }))),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '履行期（可选）'), h('input', { className: 'cd-input', value: oblDraft.dueDate, placeholder: 'YYYY-MM-DD', onChange: function (e) { setOblField('dueDate', e.target.value) } })),
              h('div', null, h('label', { className: 'cd-label' }, '来源类型'), h('select', { className: 'cd-select', value: oblDraft.sourceType || '合同', onChange: function (e) { setOblField('sourceType', e.target.value) } }, SOURCE_TYPES.map(function (v) { return h('option', { key: v, value: v }, v) }))),
              h('div', null, h('label', { className: 'cd-label' }, '义务状态'), h('select', { className: 'cd-select', value: oblDraft.status || '存续', onChange: function (e) { setOblField('status', e.target.value) } }, OBLIGATION_STATUS.map(function (v) { return h('option', { key: v, value: v }, v) })))),
            h('label', { className: 'cd-label' }, '义务内容'), h('input', { id: 'cd-obl-content', className: 'cd-input', value: oblDraft.content, placeholder: '例：乙应于2023年6月1日前向甲偿还借款本金20万元', onChange: function (e) { setOblField('content', e.target.value) } }),
            h('label', { className: 'cd-label' }, '来源依据（可选）'), h('input', { className: 'cd-input', value: oblDraft.sourceBasis, placeholder: '例：借款合同第3条 / 民法典第667条', onChange: function (e) { setOblField('sourceBasis', e.target.value) } }),
            h('div', { className: 'cd-toolbar-row' },
              h('button', { type: 'submit', id: 'cd-obl-submit', className: 'cd-btn cd-btn-primary' }, oblEditId ? '保存修改 ' + oblEditId : '＋ 添加义务'),
              oblEditId ? h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: cancelEditObligation }, '取消编辑') : null))

          const obligationCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '实体权利义务账本（obligations）'),
              h('span', { className: 'cd-mini' }, obligations.length + ' 条 · 与攻防事实分账记录，用于义务三元组评测')),
            obligations.length
              ? h('div', { className: 'cd-obl-list', style: { marginBottom: 12 } }, obligations.map(function (o) {
                const nb = Array.isArray(o.normBasis) ? o.normBasis.join('、') : (o.normBasis || '')
                return h('div', { key: o.id, className: 'cd-obl-item' },
                  h('div', { className: 'cd-fact-top' },
                    h('span', { className: 'cd-fid' }, o.id),
                    o.claimId ? h('span', { className: 'cd-badge cd-badge-muted' }, '诉请 ' + o.claimId) : null,
                    h('span', { className: 'cd-fact-holder' }, (o.debtor || '') + ' → ' + (o.creditor || '') + ' · ' + (o.obligationType || '')),
                    o.status ? h('span', { className: 'cd-badge' }, o.status) : null,
                    o.annotationStatus === '人工已核' ? h('span', { className: 'cd-badge cd-badge-ok' }, '人工已核') : h('span', { className: 'cd-badge cd-badge-muted' }, '机器初稿'),
                    h('button', { type: 'button', className: 'cd-iconbtn', title: '删除义务 ' + o.id, onClick: function () { removeObligation(o.id) } }, '×')),
                  h('div', { className: 'cd-fact-matter' }, o.content || o.matter || ''),
                  h('div', { className: 'cd-fact-sub' }, [
                    o.amount ? '金额：' + o.amount + (o.amountUnit || '') : '',
                    o.dueDate ? '履行期：' + o.dueDate : '',
                    o.sourceType ? '来源：' + o.sourceType + (o.sourceBasis ? '（' + o.sourceBasis + '）' : '') : '',
                    o.obligorType ? '义务人类型：' + o.obligorType : '',
                    o.matter ? '事项：' + o.matter : '',
                    nb ? '规范：' + nb : '',
                    o.verification ? '核验：' + verifLabel(o.verification) : '',
                    o.page ? '第 ' + o.page + ' 页' : '',
                  ].filter(Boolean).join(' · ')),
                  o.quote ? h('div', { className: 'cd-fact-sub', style: { marginTop: 3 } }, '原文“' + o.quote + '”') : null,
                  h('div', { className: 'cd-toolbar-row', style: { marginTop: 6 } },
                    h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { locateInDoc(o, o.id) } }, '查看原文'),
                    o.annotationStatus === '人工已核' ? null : h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { markOblVerified(o.id) } }, '标为人工已核'),
                    h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { startEditObligation(o) } }, '编辑')))
              }))
              : h('div', { className: 'cd-empty', style: { marginBottom: 12 } }, '暂无实体义务条目。深度解析会按诉请抽取借贷/买卖/保证等实体义务；也可手工添加。'),
            obligationForm)
          return h('div', null, claimsCard, obligationCard)
        }

        // ===================== 标签页：要件检视与说理 =====================
        function renderReasoningTab() {
          const rep = active.reasoning || null
          const baseDates = active.legalDates || {}
          const reviews = rep && Array.isArray(rep.claimReviews) ? rep.claimReviews : []
          const critics = rep && Array.isArray(rep.criticFindings) ? rep.criticFindings : []
          const headline = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '要件检视与说理（确定性规则 + Critic 复核）'),
              h('span', { className: 'cd-mini' }, rep ? ((rep.templateLabel || '') + (rep.generatedAt ? ' · 生成于 ' + rep.generatedAt : '')) : '尚未生成')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('button', { type: 'button', id: 'cd-reasoning-generate', className: 'cd-btn cd-btn-primary', onClick: generateReasoning }, '↻ 生成本地要件检视'),
              h('button', { type: 'button', id: 'cd-reasoning-download', className: 'cd-btn cd-btn-ghost', onClick: downloadReasoning }, '⇩ 下载说理报告 .md'),
              h('span', { className: 'cd-mini' }, '基于当前条目与本地要件模板（借贷/买卖/合同通则/保证/侵权），按关键词与八位置归属；不调用模型。')),
            rep ? h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '请求权基础线索：' + (rep.basisLabel || '未识别') + '；要件模板：' + (rep.templateLabel || rep.templateId || '') + '；关键日期：事实/合同 ' + (baseDates.factDate || baseDates.contractDate || '未填') + ' · 受理 ' + (baseDates.filingDate || '未填') + ' · 裁判 ' + (baseDates.judgmentDate || '未填')) : null,
            h('div', { className: 'cd-mini', style: { marginTop: 6 } }, rep && rep.method ? '方法：' + rep.method : '深度解析会自动生成要件树；手工案例可点「生成本地要件检视」。'))

          const criticCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, 'Critic 复核问题'), h('span', { className: 'cd-mini' }, critics.length + ' 条')),
            critics.length
              ? h('ul', { className: 'cd-issue-list' }, critics.map(function (it, i) {
                return h('li', { key: i }, '[' + (it.severity || 'medium') + '] ' + (it.message || '') + ((it.relatedIds || []).length ? '（关联：' + it.relatedIds.join('、') + '）' : '') + (it.type ? ' · ' + it.type : '') + (it.source === 'llm' ? ' · LLM' : ''))
              }))
              : h('div', { className: 'cd-empty' }, '暂无复核问题（运行深度解析或「生成本地要件检视」后生成；确定性问题：法条时点不适用/日期缺失、法院态度缺说理引文、备位缺假设语气、诉请结果缺失、防御条目法院态度缺失、要件事实缺失等）。'))

          const reviewCards = reviews.length
            ? reviews.map(function (cr) {
              return h('section', { key: cr.claimId, className: 'cd-card' },
                h('div', { className: 'cd-panel-head' },
                  h('h2', { className: 'cd-panel-title' }, '诉请 ' + (cr.claimId || '') + '：' + (cr.claimText || '')),
                  h('span', { className: 'cd-mini' }, (cr.claimant || '') + ' → ' + (cr.respondent || '') + ' · 裁判结果：' + (cr.outcome || '未标注') + ' · ' + (cr.overall || ''))),
                h('div', { className: 'cd-table-wrap' },
                  h('table', { className: 'cd-table' },
                    h('thead', null, h('tr', null, ['要件', '侧别', '举证方', '状态', '匹配条目', '分析', '规范'].map(function (t) { return h('th', { key: t }, t) }))),
                    h('tbody', null, (cr.elements || []).map(function (e) {
                      const ids = (e.matchedFactIds || []).concat(e.matchedDefenseIds || [])
                      return h('tr', { key: e.elementId || e.name },
                        h('td', null, e.name || ''),
                        h('td', null, e.side || ''),
                        h('td', null, e.burdenParty || ''),
                        h('td', null, e.statusLabel || e.status || ''),
                        h('td', null, ids.length ? ids.join('、') : '—'),
                        h('td', null, e.analysis || ''),
                        h('td', null, (e.normCitations || []).join('、')))
                    })))),
                (cr.unassignedFactIds && cr.unassignedFactIds.length) ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '未归入任何要件的条目：' + cr.unassignedFactIds.join('、')) : null,
                cr.summary ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '要件小结：共 ' + cr.summary.total + ' 项；获支持/部分支持 ' + cr.summary.established + '；争点/抗辩回应 ' + cr.summary.contested + '；未见对应主张 ' + cr.summary.missing) : null)
            })
            : h('div', { className: 'cd-empty' }, '尚未生成要件检视。点击上方「生成本地要件检视」，或先运行深度解析（会一并生成要件树与 Critic 问题）。')

          const normCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '本地法条检索与时点适用（RAG）'),
              h('span', { className: 'cd-mini' }, '内置 ' + (KB.NORMS ? KB.NORMS.length : 0) + ' 条 · 不联网 · 缺日期判 unknown_date')),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '检索词 / 条号'), h('input', { id: 'cd-norm-query', className: 'cd-input', value: normQuery, placeholder: '例：民间借贷 利率 / 第577条 / 诉讼时效', onChange: function (e) { setNormQuery(e.target.value) } })),
              h('div', null, h('label', { className: 'cd-label' }, '法律事实/合同日期（可覆盖）'), h('input', { id: 'cd-norm-factdate', className: 'cd-input', value: normDates.factDate, placeholder: baseDates.factDate || baseDates.contractDate || 'YYYY-MM-DD', onChange: function (e) { setNormDates(function (prev) { return Object.assign({}, prev, { factDate: e.target.value }) }) } })),
              h('div', null, h('label', { className: 'cd-label' }, '一审受理日期（可覆盖）'), h('input', { id: 'cd-norm-filingdate', className: 'cd-input', value: normDates.filingDate, placeholder: baseDates.filingDate || 'YYYY-MM-DD', onChange: function (e) { setNormDates(function (prev) { return Object.assign({}, prev, { filingDate: e.target.value }) }) } }))),
            h('div', { className: 'cd-toolbar-row' },
              h('button', { type: 'button', id: 'cd-norm-search', className: 'cd-btn cd-btn-primary', onClick: searchNormNow }, '检索本地法条库'),
              h('input', { id: 'cd-norm-judgmentdate', className: 'cd-input', style: { maxWidth: 190 }, value: normDates.judgmentDate, placeholder: '裁判日期 ' + (baseDates.judgmentDate || 'YYYY-MM-DD'), onChange: function (e) { setNormDates(function (prev) { return Object.assign({}, prev, { judgmentDate: e.target.value }) }) } }),
              h('span', { className: 'cd-mini' }, '民间借贷解释按一审受理日期选版本（2020-08-20 / 2021-01-01 两次修正），跨 2020-08-20 合同提示利率分段；未填日期不会默认视为适用。')),
            normResults ? h('div', { style: { marginTop: 10 } },
              h('div', { className: 'cd-mini', style: { marginBottom: 4 } }, '检索「' + normResults.query + '」：' + normResults.items.length + ' 条；时点参数：事实 ' + (normResults.dates.factDate || '未填') + ' / 受理 ' + (normResults.dates.filingDate || '未填') + ' / 裁判 ' + (normResults.dates.judgmentDate || '未填')),
              normResults.items.length ? normResults.items.map(function (n) {
                const txt = String(n.text || '')
                return h('div', { key: n.normId || n.id, className: 'cd-norm-item' },
                  h('div', { className: 'cd-norm-title' }, n.citation + '　' + (n.docNumber || '') + (n.version ? ' ' + n.version : '')),
                  h('div', { className: 'cd-fact-sub', style: { marginTop: 2 } }, (n.fullLaw || n.law || '') + '｜有效期间 ' + (n.effectiveFrom || '?') + ' ~ ' + (n.effectiveTo || '现行（或附条件）')),
                  h('div', { style: { marginTop: 3 } },
                    h('span', { className: 'cd-badge ' + (/applicable|general/.test(String(n.applicability || '')) ? 'cd-badge-ok' : n.applicability === 'inapplicable' ? 'cd-badge-conflict' : 'cd-badge-warn') }, n.applicabilityLabel || n.applicability || ''),
                    ' ', n.applicabilityNote || ''),
                  txt ? h('div', { className: 'cd-fact-sub', style: { marginTop: 3 } }, txt.slice(0, 420) + (txt.length > 420 ? '…' : '')) : null,
                  (n.matchedKeywords && n.matchedKeywords.length) ? h('div', { className: 'cd-fact-sub', style: { marginTop: 2 } }, '命中关键词：' + n.matchedKeywords.join('、')) : null)
              }) : h('div', { className: 'cd-empty' }, '未命中任何条文。请换关键词（如“民间借贷 利率”“合同解除”“保证期间”“诉讼时效”）或直接输入条号（如“第577条”）。'))
              : h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '输入检索词后点击「检索本地法条库」，结果会显示现行有效期间与本案时点下的适用状态（applicable / conditional / inapplicable / unknown_date / general）。'))
          return h('div', null, headline, criticCard, reviewCards, normCard)
        }

        // ===================== 标签页：评测与导出 =====================
        function renderEvalReport() {
          if (!evalReport) return null
          const rep = evalReport
          const fm = rep.factMacro || {}
          const t = rep.totals || {}
          const macroRows = [
            ['八位置 Macro-F1（案均，主指标）', fmtNum(fm.positionMacroF1)],
            ['八位置 Macro-F1（严格：仅金标准出现类别）', fmtNum(fm.positionMacroF1Strict)],
            ['八位置 micro P / R / F1（案均）', fmtNum(fm.microPrecision) + ' / ' + fmtNum(fm.microRecall) + ' / ' + fmtNum(fm.microF1)],
            ['池化 micro P / R / F1（factMicro）', fmtNum(rep.factMicro.precision) + ' / ' + fmtNum(rep.factMicro.recall) + ' / ' + fmtNum(rep.factMicro.f1)],
            ['对方主体准确率', fmtNum(fm.counterpartyAccuracy)],
            ['matter 完全一致率', fmtNum(fm.matterExactAccuracy)],
            ['顺位（主位 / 备位 / 独立 / 空）准确率', fmtNum(fm.priorityAccuracy)],
            ['诉请归属（claimId）准确率', fmtNum(fm.targetClaimAccuracy)],
            ['法院态度准确率', fmtNum(fm.courtViewAccuracy)],
            ['“部分支持”专项 F1', fmtNum(fm.partialSupportF1)],
            ['引文页码锚点命中率', fmtNum(fm.anchorHitRate)],
            ['缺引文比例', fmtNum(fm.missingQuoteRate)],
            ['虚构抗辩率（未匹配预测防御条目 / 全部预测防御条目）', fmtNum(fm.hallucinatedDefenseRate)],
            ['遗漏抗辩率（未匹配金标准防御条目 / 全部金标准防御条目）', fmtNum(fm.omittedDefenseRate)],
            ['义务三元组池化 P / R / F1', fmtNum(rep.obligationMicro.precision) + ' / ' + fmtNum(rep.obligationMicro.recall) + ' / ' + fmtNum(rep.obligationMicro.f1)],
            ['要件覆盖率（案均；应以标注 expectedElementIds 为准）', fmtNum(fm.elementCoverage)],
            ['法条引用 normId P / R / F1', fmtNum(fm.normPrecision) + ' / ' + fmtNum(fm.normRecall) + ' / ' + fmtNum(fm.normF1)],
            ['法条时点适用正确率（可判定引用）', fmtNum(fm.normTimeAccuracy)],
            ['防御采纳率（全部提出 = 分母，预测）', fmtRate(fm.adoptionRateAllPred)],
            ['防御采纳率（法院实际回应 = 分母，预测）', fmtRate(fm.adoptionRateRespondedPred)],
            ['防御采纳率（全部提出 = 分母，金标准）', fmtRate(fm.adoptionRateAllGold)],
            ['防御采纳率（法院实际回应 = 分母，金标准）', fmtRate(fm.adoptionRateRespondedGold)],
          ]
          return h('div', null,
            h('section', { className: 'cd-card' },
              h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '③ 评测结果'), h('span', { className: 'cd-mini' }, 'gold ' + rep.caseCount + ' 案 · 匹配到预测 ' + rep.matchedCaseCount + ' 案')),
              h('div', { className: 'cd-kv' },
                h('div', { className: 'cd-kv-item' }, h('b', null, rep.factMicro.f1 == null ? '—' : fmtNum(rep.factMicro.f1)), h('span', null, '池化八位置 F1')),
                h('div', { className: 'cd-kv-item' }, h('b', null, fm.positionMacroF1 == null ? '—' : fmtNum(fm.positionMacroF1)), h('span', null, '八位置 Macro-F1（案均）')),
                h('div', { className: 'cd-kv-item' }, h('b', null, fmtRate(fm.anchorHitRate)), h('span', null, '引文页码锚点命中率')),
                h('div', { className: 'cd-kv-item' }, h('b', null, t.normTimeViolations || 0), h('span', null, '法条时点违规（可核验 ' + (t.normTimeChecked || 0) + ' 条 / 未评估 ' + (t.normTimeUnevaluated || 0) + '）'))),
              (rep.missingPred && rep.missingPred.length) ? h('div', { className: 'cd-doc-warn' }, '未匹配到预测的 gold 案件（按全部漏检计）：' + rep.missingPred.join('、')) : null,
              (rep.unmatchedPred && rep.unmatchedPred.length) ? h('div', { className: 'cd-mini', style: { marginBottom: 6 } }, '预测中多出、未参与评测的案件：' + rep.unmatchedPred.join('、')) : null,
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, h('th', null, '指标'), h('th', null, '数值'))),
                  h('tbody', null, macroRows.map(function (r, i) { return h('tr', { key: i }, h('td', null, r[0]), h('td', null, r[1])) })))),
              h('h3', { className: 'cd-subtitle', style: { marginTop: 12 } }, '八位置逐类（池化 P/R/F1 + 案均 F1）'),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['位置', 'gold', 'pred', 'TP', 'FP', 'FN', 'P', 'R', 'F1', '案均 F1（案数）'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, EVAL.KIND_KEYS.map(function (k) {
                    const v = (rep.perKind && rep.perKind[k]) || {}
                    return h('tr', { key: k },
                      h('td', null, CONCEPTS[k] ? CONCEPTS[k].zh : k), h('td', null, v.gold), h('td', null, v.pred), h('td', null, v.tp), h('td', null, v.fp), h('td', null, v.fn),
                      h('td', null, fmtNum(v.precision)), h('td', null, fmtNum(v.recall)), h('td', null, fmtNum(v.f1)), h('td', null, fmtNum(v.macroF1) + '（' + (v.cases || 0) + '）'))
                  })))),
              rep.bootstrap ? h('div', null,
                h('h3', { className: 'cd-subtitle', style: { marginTop: 12 } }, '聚类 bootstrap 95% CI（按 groupId 聚类重抽 ' + rep.bootstrap.iterations + ' 次，seed=' + rep.bootstrap.seed + '，' + rep.bootstrap.clusters + ' 组）'),
                h('div', { className: 'cd-table-wrap' },
                  h('table', { className: 'cd-table' },
                    h('thead', null, h('tr', null, ['指标', '点估计', '95% 下限', '95% 上限', '有效案件数'].map(function (x) { return h('th', { key: x }, x) }))),
                    h('tbody', null, Object.keys(rep.bootstrap.metrics || {}).map(function (m) {
                      const b = rep.bootstrap.metrics[m] || {}
                      return h('tr', { key: m }, h('td', null, m), h('td', null, fmtNum(b.point)), h('td', null, fmtNum(b.lo)), h('td', null, fmtNum(b.hi)), h('td', null, b.n))
                    }))))) : null,
              rep.bootstrap ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '注：bootstrap 针对案均指标（factMacro.microF1 等）；池化 factMicro 不作为重抽对象。') : null,
              h('h3', { className: 'cd-subtitle', style: { marginTop: 12 } }, '逐案指标'),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['caseId', '标题', '分组', '匹配', 'Gold', 'Pred', '匹配数', 'micro F1', 'Macro F1', '锚点命中', '时点正确'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, (rep.perCase || []).map(function (r) {
                    const m = r.metrics || {}
                    return h('tr', { key: r.caseId },
                      h('td', null, r.caseId), h('td', null, r.title || ''), h('td', null, r.groupId || ''), h('td', null, r.matched ? '是' : '否'),
                      h('td', null, m.goldFacts), h('td', null, m.predFacts), h('td', null, m.matchedFacts),
                      h('td', null, fmtNum(m.microF1)), h('td', null, fmtNum(m.positionMacroF1)), h('td', null, fmtNum(m.anchorHitRate)), h('td', null, fmtNum(m.normTimeAccuracy)))
                  })))),
              h('details', { className: 'cd-unmatched' },
                h('summary', null, '指标口径说明（' + ((rep.notes || []).length) + ' 条）'),
                h('ul', { className: 'cd-issue-list' }, (rep.notes || []).map(function (n, i) { return h('li', { key: i }, n) })))))
        }

        function renderEvaluationTab() {
          const preds = currentPredCorpus()
          const verifiedCases = library.cases.filter(isCaseReviewed)
          const withDoc = library.cases.filter(function (c) { return c.documentText && String(c.documentText).trim() }).length
          const totalFacts = library.cases.reduce(function (n, c) { return n + ((c.facts || []).length) }, 0)
          const verifiedFacts = library.cases.reduce(function (n, c) { return n + ((c.facts || []).filter(function (f) { return f && f.annotationStatus === '人工已核' }).length) }, 0)
          const pendingTotal = library.cases.reduce(function (n, c) { return n + ((c.pendingReview || []).length) }, 0)
          const completeness = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '复核完成度（案例库）'), h('span', { className: 'cd-mini' }, '机器初稿 ≠ 研究数据')),
            h('div', { className: 'cd-kv' },
              h('div', { className: 'cd-kv-item' }, h('b', null, library.cases.length), h('span', null, '案例总数')),
              h('div', { className: 'cd-kv-item' }, h('b', null, withDoc + ' / ' + library.cases.length), h('span', null, '已保存原文（可算引文锚点命中）')),
              h('div', { className: 'cd-kv-item' }, h('b', null, verifiedFacts + ' / ' + totalFacts), h('span', null, '攻防条目人工已核')),
              h('div', { className: 'cd-kv-item' }, h('b', null, pendingTotal), h('span', null, '待人工确认队列剩余')),
              h('div', { className: 'cd-kv-item' }, h('b', null, verifiedCases.length), h('span', null, '全部条目已核、可入 gold 草稿的案例'))),
            h('div', { className: 'cd-mini' }, '「导出 gold 草稿」只取全部攻防条目均为人工已核的案例，并附带 documentText / pageRanges 与按案号去审级归一的 groupId；草稿须按 evaluation/README-标注指南.md 逐条复核后才可作为金标准。'))
          const goldCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '① 金标准（gold.json）'), h('span', { className: 'cd-mini' }, gold.cases.length ? gold.name + ' · ' + gold.cases.length + ' 案' : '未导入')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-gold-file' }, '导入 gold JSON'),
              h('input', { id: 'cd-gold-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handleGoldFile }),
              h('button', { type: 'button', id: 'cd-gold-draft', className: 'cd-btn cd-btn-ghost', onClick: exportGoldDraft }, '导出 gold 草稿（人工已核 ' + verifiedCases.length + ' 案）')),
            h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '格式 cdm-gold-v2（见 evaluation/README-标注指南.md 与 evaluation/gold.sample.json）；同纠纷一二审/再审须同一 groupId。'),
            gold.cases.length ? h('div', { className: 'cd-mini', style: { marginTop: 4 } }, 'gold 案件：' + gold.cases.slice(0, 6).map(function (c, i) { return (c.caseId || c.id || ('CASE-' + (i + 1))) + '「' + (c.title || '') + '」' }).join('；') + (gold.cases.length > 6 ? ' 等' : '')) : null)
          const predCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '② 预测语料'), h('span', { className: 'cd-mini' }, '当前 ' + preds.length + ' 案')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('select', { id: 'cd-pred-source', className: 'cd-select', style: { maxWidth: 280 }, value: predSource, onChange: function (e) { setPredSource(e.target.value) } },
                h('option', { value: 'library' }, '案例库全部（' + library.cases.length + ' 案）'),
                h('option', { value: 'verified' }, '仅全部条目人工已核的案例（' + verifiedCases.length + ' 案）'),
                h('option', { value: 'import' }, '导入的预测 JSON（' + predImport.cases.length + ' 案）')),
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-pred-file' }, '导入预测 JSON'),
              h('input', { id: 'cd-pred-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handlePredFile })),
            predImport.name ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '已导入预测文件：' + predImport.name) : null,
            h('div', { className: 'cd-toolbar-row' },
              h('button', { type: 'button', id: 'cd-eval-run', className: 'cd-btn cd-btn-primary', onClick: runEvalNow }, '▶ 运行评测（指标 + 聚类 bootstrap）'),
              h('button', { type: 'button', id: 'cd-eval-export-json', className: 'cd-btn cd-btn-ghost', disabled: !evalReport, onClick: exportEvalReport }, '⇩ 评测报告 JSON'),
              h('button', { type: 'button', id: 'cd-eval-export-csv', className: 'cd-btn cd-btn-ghost', disabled: !evalReport, onClick: exportEvalCsv }, '⇩ 逐案指标 CSV')),
            h('div', { className: 'cd-mini', style: { marginTop: 6 } }, 'CSV 与 LaTeX 论文表格亦可用命令行：node scripts/evaluate.mjs --gold ... --pred ... --out report.json，再 python scripts/export_paper_tables.py --report report.json --outdir tables。'))
          const kappaCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, "④ 双人标注一致性（Cohen's kappa）"), h('span', { className: 'cd-mini' }, '两份独立标注按 caseId||factId 对齐')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-annot-a-file' }, annotA.cases.length ? ('标注者 A：' + annotA.name + '（' + annotA.cases.length + ' 案）') : '导入标注者 A JSON'),
              h('input', { id: 'cd-annot-a-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handleAnnotAFile }),
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-annot-b-file' }, annotB.cases.length ? ('标注者 B：' + annotB.name + '（' + annotB.cases.length + ' 案）') : '导入标注者 B JSON'),
              h('input', { id: 'cd-annot-b-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handleAnnotBFile }),
              h('button', { type: 'button', id: 'cd-kappa-run', className: 'cd-btn cd-btn-primary', onClick: runKappa }, '计算 kappa')),
            kappaReport ? h('div', null,
              h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '对齐事实 ' + kappaReport.alignedFacts + ' 条（A ' + kappaReport.factsInA + ' / B ' + kappaReport.factsInB + '）。' + (kappaReport.notes || []).join(' ')),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['字段', 'n', 'Po（观察一致率）', 'Pe（期望一致率）', 'kappa', 'Landis & Koch 区间'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, Object.keys(kappaReport.fields || {}).map(function (f) {
                    const k = kappaReport.fields[f] || {}
                    return h('tr', { key: f }, h('td', null, f), h('td', null, k.n), h('td', null, fmtNum(k.po)), h('td', null, fmtNum(k.pe)), h('td', null, fmtNum(k.kappa)), h('td', null, k.interpretation))
                  }).concat(kappaReport.claimsOutcome ? [h('tr', { key: 'claimsOutcome' }, h('td', null, 'claims.outcome'), h('td', null, kappaReport.claimsOutcome.n), h('td', null, fmtNum(kappaReport.claimsOutcome.po)), h('td', null, fmtNum(kappaReport.claimsOutcome.pe)), h('td', null, fmtNum(kappaReport.claimsOutcome.kappa)), h('td', null, kappaReport.claimsOutcome.interpretation))] : []))))) : null)
          const splitCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '⑤ 防泄漏分组切分与分层复核子样本'), h('span', { className: 'cd-mini' }, '同纠纷 groupId 不跨 train/dev/test')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('button', { type: 'button', id: 'cd-split-run', className: 'cd-btn cd-btn-ghost', onClick: runSplit }, '分组切分 7:1.5:1.5 并下载 JSON'),
              h('span', { className: 'cd-mini' }, (gold.cases.length ? '基于 gold（' + gold.cases.length + ' 案）' : '基于当前预测语料（' + preds.length + ' 案）') + '；按 groupId / 案号去审级归一分组')),
            splitInfo ? h('div', null,
              h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '训练 ' + splitInfo.counts.train + ' / 验证 ' + splitInfo.counts.dev + ' / 测试 ' + splitInfo.counts.test + '；防泄漏检查：' + (splitInfo.leakageOk ? '通过' : '未通过（' + (splitInfo.leakedGroups || []).join('、') + '）')),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['groupId', 'split', 'strata', 'caseIds'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, (splitInfo.groups || []).map(function (g) { return h('tr', { key: g.groupId }, h('td', null, g.groupId), h('td', null, g.split), h('td', null, g.strata || ''), h('td', null, (g.caseIds || []).join('、'))) }))))) : null,
            h('div', { className: 'cd-toolbar-row' },
              h('label', { className: 'cd-label', style: { margin: 0 } }, '分层复核子样本数量'),
              h('input', { id: 'cd-sub-n', className: 'cd-input', style: { maxWidth: 90 }, value: subN, onChange: function (e) { setSubN(e.target.value) } }),
              h('button', { type: 'button', id: 'cd-sub-run', className: 'cd-btn cd-btn-ghost', onClick: runSubsample }, '按案由分层抽取并下载 JSON'),
              h('span', { className: 'cd-mini' }, '种子 2026；用于双人标注复核子样本（详见标注指南中的分层验证说明）。')),
            subInfo ? h('div', null,
              h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '已抽取 ' + subInfo.n + ' / ' + subInfo.requested + ' 案：' + (subInfo.selected || []).slice(0, 12).join('、') + ((subInfo.selected || []).length > 12 ? ' 等' : '')),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['案由分层', '总体', '抽样'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, Object.keys(subInfo.strata || {}).map(function (k) { const s = subInfo.strata[k]; return h('tr', { key: k }, h('td', null, k), h('td', null, s.population), h('td', null, s.sampled)) }))))) : null)
          return h('div', null, completeness, h('div', { className: 'cd-eval-grid' }, goldCard, predCard), renderEvalReport(), kappaCard, splitCard)
        }

        // ===================== 最终渲染 =====================
        const tabDefs = [
          { id: 'matrix', label: '攻防矩阵' },
          { id: 'obligations', label: '权利义务 · 诉请（' + ((active.obligations || []).length) + ' / ' + ((active.claims || []).length) + '）' },
          { id: 'reasoning', label: '要件检视与说理' },
          { id: 'evaluation', label: '评测与导出' },
        ]
        const tabBar = h('nav', { className: 'cd-tabs', role: 'tablist', 'aria-label': '工作台视图' }, tabDefs.map(function (t) {
          return h('button', {
            key: t.id, type: 'button', id: 'cd-tab-' + t.id, role: 'tab', 'aria-selected': viewTab === t.id ? 'true' : 'false',
            className: 'cd-tab' + (viewTab === t.id ? ' is-active' : ''), onClick: function () { setViewTab(t.id) },
          }, t.label)
        }))
        const errorBanner = analysis && analysis.error ? h('div', { className: 'cd-status cd-error' }, '当前案例解析错误：' + analysis.error) : null
        const matrixTab = h('div', null,
          h('div', { className: 'cd-intro-grid' }, titleCard, docCard),
          matrixCard,
          h('div', { className: 'cd-lower-grid' },
            h('div', null, factsCard, pendingCard, eventsCard),
            h('div', null, compareCard, exportCard)))
        let tabBody
        if (viewTab === 'obligations') tabBody = renderObligationsTab()
        else if (viewTab === 'reasoning') tabBody = renderReasoningTab()
        else if (viewTab === 'evaluation') tabBody = renderEvaluationTab()
        else tabBody = matrixTab

        return h('div', { className: 'cd-root' },
          h('style', null, CSS + CSS_EXTRA),
          h('div', { className: 'cd-shell' },
            h('aside', { className: 'cd-rail' },
              h('div', { className: 'cd-brand' },
                h('div', { className: 'cd-kicker' }, 'Claim–Defense Matrix · v2.0'),
                h('h1', { className: 'cd-brand-title' }, '请求权—抗辩', h('span', null, '攻防矩阵')),
                h('p', { className: 'cd-brand-sub' }, '文书诉辩 → 八位置攻防 → 双账本（攻防 + 实体义务）→ 要件说理 → 实证评测')),
              h('div', { className: 'cd-no-bill' }, h('i', null), '本地规则 0 token · 深度解析按需调用'),
              coreCard),
            h('main', { className: 'cd-stage' },
              h('header', { className: 'cd-stage-head' },
                h('div', null,
                  h('div', { className: 'cd-kicker' }, 'Multi-case Modeler · v2'),
                  h('h1', { className: 'cd-title' }, '请求权—抗辩', h('span', null, '攻防矩阵')),
                  h('p', { className: 'cd-sub' }, 'v2：PDF 版面重排与 OCR 接入、按诉请的大模型结构化抽取（逐字引文硬校验 + 待人工确认队列）、实体权利义务账本与诉请清单、本地法条 RAG 与要件树 + Critic 复核、完整评测工具链（八位置 Macro-F1 / 虚构与遗漏抗辩率 / 引文页码锚点 / 法条时点适用 / 双人 kappa / 防泄漏分组切分）。默认本地规则 0 token，深度解析按需调用模型。')),
                h('div', { className: 'cd-mini cd-saved' }, savedAt ? '本地已保存 ' + savedAt : '本地自动保存 · 不上传')),
              topMetrics,
              errorBanner,
              deepCard,
              tabBar,
              tabBody,
              h('footer', { className: 'cd-footer' },
                h('span', null, '研究辅助：自动识别与模型初稿须人工复核；分类落格不等于规范正当性；引文未通过硬校验的条目不会自动入库。'),
                h('span', null, '案例库保存在此浏览器本地；深度解析仅在手动触发时调用所配置的模型。')))))
      }

      function apply(ctx) {
        ctx.slots.inject('main', function () {
          return ctx.slots.register(
            { name: 'main', key: 'claim-defense-workbench', inject: function () { return { workbench: true } } },
            ClaimDefenseWorkbench
          )
        })
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register(
            { name: 'sidebar.panellist', id: 'claim-defense-workbench', order: 61, label: function () { return '请求权抗辩矩阵' } },
            function ClaimDefenseIcon(props) {
              const size = (props && props.size) || 16
              return h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: size, height: size, borderRadius: 3, background: '#b68432', color: '#fff', fontSize: Math.max(9, Math.round(size * 0.62)), fontWeight: 700, fontFamily: 'sans-serif' } }, '抗')
            }
          )
        })
      }

      return { inject: ['slots'], apply: apply }
    },
  })
})()
