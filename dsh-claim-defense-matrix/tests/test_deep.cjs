'use strict'
const path = require('path')
const assert = require('assert')
const root = path.join(__dirname, '..')
require(path.join(root, 'lib', 'core.js'))
require(path.join(root, 'src', 'legal-kb.js'))
require(path.join(root, 'src', 'deep-pipeline.js'))
const CORE = globalThis.__CLAIM_DEFENSE_CORE__
const KB = globalThis.__CLAIM_DEFENSE_KB__
const DEEP = globalThis.__CLAIM_DEFENSE_DEEP__
if (!CORE || !KB || !DEEP) { console.error('modules missing', !!CORE, !!KB, !!DEEP); process.exit(2) }

// 让 core 在 deep-pipeline 内可见（其通过 globalThis 读取，无需额外处理）
let pass = 0
const ok = (name, cond, extra) => { if (!cond) { console.error('FAIL', name, extra === undefined ? '' : extra); process.exitCode = 1 } else { pass++; console.log('ok -', name) } }

// ---------- JSON 容错 ----------
ok('extractJsonObject: 代码围栏', JSON.stringify(DEEP.extractJsonObject('```json\n{"a":1}\n```')) === '{"a":1}')
ok('extractJsonObject: 前后有说明文字', JSON.stringify(DEEP.extractJsonObject('说明文字 {"a":{"b":"}"}} 完毕')) === '{"a":{"b":"}"}}')
ok('extractJsonObject: 尾逗号', DEEP.extractJsonObject('{"a":[1,2,],}').a.length === 2)
ok('extractJsonObject: 非 JSON', DEEP.extractJsonObject('完全不是 JSON') === null)
ok('deriveGroupId 去审级标识', DEEP.deriveGroupId('(2023)京0105民初12345号') === DEEP.deriveGroupId('(2023)京0105民终12345号') && DEEP.deriveGroupId('(2023)京0105民初12345号') === '(2023)京0105民12345号', DEEP.deriveGroupId('(2023)京0105民初12345号'))
ok('normalizeLegalDates', JSON.stringify(DEEP.normalizeLegalDates({ contractDate: '2023年1月1日', filingDate: '2023-03-05' })) === JSON.stringify({ contractDate: '2023-01-01', factDate: '2023-01-01', filingDate: '2023-03-05', judgmentDate: '' }))

// ---------- 测试文书 ----------
const page1 = [
  '原告甲诉称：被告乙于2023年1月1日向原告借款100000元，约定2023年6月1日还款，到期未还，请求判令被告偿还借款本金100000元及利息。',
  '被告乙辩称：原告主张的借款事实不存在；退一步而言，即便借款存在，乙也已于2023年5月1日全部清偿。',
].join('\n')
const page2 = [
  '本院认为，被告乙未提供证据证明其已清偿借款，其抗辩不能成立，本院不予支持。原告要求被告偿还借款本金的请求，本院予以部分支持。',
  '判决如下：被告乙于本判决生效之日起十日内偿还原告甲借款本金80000元；驳回原告甲的其他诉讼请求。',
].join('\n')
const doc = page1 + '\n' + page2
const pageRanges = [{ page: 1, start: 0, end: page1.length }, { page: 2, start: page1.length + 1, end: doc.length }]

// ---------- 引文硬校验 ----------
const v1 = DEEP.verifyQuoteInDocument(doc, pageRanges, '被告乙于2023年1月1日向原告借款100000元', 1)
ok('引文校验：精确命中', v1.ok && v1.page === 1 && !v1.pageCorrected && v1.verification === 'exact' && doc.slice(v1.spanStart, v1.spanEnd) === v1.quote, JSON.stringify(v1))
const v2 = DEEP.verifyQuoteInDocument(doc, pageRanges, '被告乙未提供证据证明其已清偿借款', 1)
ok('引文校验：错页自动校正', v2.ok && v2.page === 2 && v2.pageCorrected && v2.rawPage === 1 && v2.verification === 'page-corrected', JSON.stringify(v2))
const v3 = DEEP.verifyQuoteInDocument(doc, pageRanges, '原告起诉已超过三年诉讼时效期间', 1)
ok('引文校验：虚构引文拒绝', !v3.ok && /未找到/.test(v3.reason), JSON.stringify(v3))
const v4 = DEEP.verifyQuoteInDocument(doc, pageRanges, '本院认为 被告乙未提供证据证明其已清偿借款 其抗辩不能成立', 2)
ok('引文校验：忽略空白与标点', v4.ok && v4.page === 2, JSON.stringify(v4))
const v5 = DEEP.verifyQuoteInDocument(doc, pageRanges, '借款', 1)
ok('引文校验：过短拒绝', !v5.ok && /过短/.test(v5.reason), JSON.stringify(v5))

// ---------- 段落识别 ----------
const segs = DEEP.segmentSections(doc)
console.log('sections:', segs.map(s => s.section + ':' + s.text.slice(0, 12)).join(' | '))
ok('段落含 claim/defense/reasoning/dispositive', ['claim', 'defense', 'reasoning', 'dispositive'].every(k => segs.some(s => s.section === k)), segs.map(s => s.section).join(','))
ok('sectionAtPos 定位本院认为', DEEP.sectionAtPos(segs, doc.indexOf('被告乙未提供证据')) === 'reasoning')
ok('sectionAtPos 定位判项', DEEP.sectionAtPos(segs, doc.indexOf('判决如下')) === 'dispositive')

// ---------- 上下文预算 ----------
const ctx = DEEP.buildClaimContext(doc, pageRanges, { id: 'Q1', text: '偿还借款本金100000元及利息', matter: '借款' }, {}, { budget: 500 })
ok('上下文包含页码标记', /〔第1页〕/.test(ctx.text) && /〔第2页〕/.test(ctx.text), ctx.text.slice(0, 120))
ok('上下文不超预算(允许少量标记开销)', ctx.chars <= 900, String(ctx.chars))

// ---------- 端到端（mock callLLM） ----------
const calls = []
const skeletonJson = {
  title: '甲与乙民间借贷纠纷', caseNumber: '(2023)京0105民初12345号', court: '北京市朝阳区人民法院', procedure: '一审',
  causeOfAction: '民间借贷纠纷', groupId: '', parties: [{ name: '甲', role: '原告', type: '自然人' }, { name: '乙', role: '被告', type: '自然人' }],
  claims: [{ id: 'Q1', claimant: '甲', respondent: '乙', text: '偿还借款本金100000元及利息', amount: '100000', matter: '借款', claimType: '给付', basis: '借款合同', proceduralStage: '一审本诉', outcome: '部分支持', outcomeReason: '仅支持本金80000元', outcomeQuote: '被告乙于本判决生效之日起十日内偿还原告甲借款本金80000元', page: 2 }],
  legalDates: { contractDate: '2023-01-01', factDate: '2023-01-01', filingDate: '2023-03-01', judgmentDate: '2023-09-01' },
}
const factsJson = {
  claimId: 'Q1',
  obligations: [
    { debtor: '乙', creditor: '甲', obligorType: '主债务人', obligationType: '给付金钱', matter: '借款', content: '偿还借款本金80000元', amount: '80000', sourceType: '裁判', status: '存续', quote: '被告乙于本判决生效之日起十日内偿还原告甲借款本金80000元', page: 2 },
    { debtor: '甲', creditor: '乙', obligationType: '给付金钱', content: '交付借款100000元', quote: '原告甲于2023年1月1日向被告乙交付现金100000元', page: 1 },
  ],
  facts: [
    { holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', priority: '', modality: '正式主张', claimId: 'Q1', proceduralStage: '一审本诉', courtView: '部分支持', courtQuote: '原告要求被告偿还借款本金的请求，本院予以部分支持', courtPage: 2, normBasis: ['mj-current-25'], quote: '被告乙于2023年1月1日向原告借款100000元', page: 2 },
    { holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '借款', priority: '主位', modality: '正式主张', claimId: 'Q1', proceduralStage: '一审本诉', courtView: '不支持', courtQuote: '被告乙未提供证据证明其已清偿借款，其抗辩不能成立，本院不予支持', courtPage: 2, defenseFailureType: '举证不能', normBasis: ['mj-current-15'], quote: '原告主张的借款事实不存在', page: 1 },
    { holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', priority: '备位', modality: '假设性备位', claimId: 'Q1', proceduralStage: '一审本诉', courtView: '', courtQuote: '', courtPage: 0, quote: '退一步而言，即便借款存在，乙也已于2023年5月1日全部清偿', page: 1 },
    { holder: '乙', counterparty: '甲', kind: 'barDef', matter: '诉讼时效', modality: '正式主张', quote: '原告起诉已超过三年诉讼时效期间', page: 1 },
    { holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '利息', quote: '退一步而言，即便借款存在，乙也已于2023年5月1日全部清偿', page: 1, courtView: '不支持', courtQuote: '被告乙的抗辩明显不能成立，本院不予支持', courtPage: 2 },
    { holder: '丙', counterparty: '甲', kind: 'occurAssert', matter: '借款', quote: '被告乙于2023年1月1日向原告借款100000元', page: 1 },
  ],
  courtFindings: [{ text: '被告乙未偿还借款', quote: '被告乙未提供证据证明其已清偿借款', page: 2 }, { text: '虚构的查明', quote: '法院查明乙下落不明', page: 1 }],
}
const criticJson = { issues: [{ type: 'partial-support', severity: 'medium', message: '诉请Q1为部分支持，请确认利息部分是否单列诉请。', relatedIds: ['Q1'] }, { type: 'other', severity: 'low', message: '模型复核提示：无误。', relatedIds: [] }] }
const callLLM = async function (req) {
  calls.push(req.stage + ':' + req.prompt.length)
  if (req.stage === 'skeleton') return '```json\n' + JSON.stringify(skeletonJson) + '\n```'
  if (req.stage === 'facts') return JSON.stringify(factsJson)
  if (req.stage === 'critic') return JSON.stringify(criticJson)
  return '{}'
}
;(async function () {
  const progressLog = []
  const res = await DEEP.runDeepAnalysis({
    documentText: doc, pageRanges: pageRanges, fileName: 'sample.txt', callLLM: callLLM,
    options: { model: 'mock-llm', contextBudget: 3000 },
    onProgress: p => progressLog.push(p.phase + '@' + p.percent),
  })
  const cd = res.caseData
  console.log('calls:', calls.join(','), '| progress:', progressLog.join(','))
  ok('审计记录 3 次调用（骨架/抽取/Critic）', res.audit.calls.length === 3 && res.audit.calls[0].stage === 'skeleton' && res.audit.calls[1].prompt.includes('【当前诉请】Q1'), res.audit.calls.map(c => c.stage).join(','))
  ok('提示词版本写入审计', res.audit.promptVersion === DEEP.PROMPT_VERSION && !!cd.extractionMeta.promptVersion)
  ok('进度回调到达 100%', /done@100/.test(progressLog.join(',')))
  console.log('facts入库:', cd.facts.map(f => [f.id, f.holder, f.kind, f.matter, f.priority, f.courtView, 'p' + f.page, f.verification].join('|')).join('  '))
  console.log('pending:', res.pendingReview.map(p => p.type + ':' + p.reason).join(' || '))
  ok('正式库仅 3 条真实引文（幻觉/非法主体/缺说理引文不入库）', cd.facts.length === 3, cd.facts.length + ' ' + JSON.stringify(cd.facts.map(f => [f.holder, f.kind, f.matter, f.courtView])))
  ok('错页条目被校正并入库', cd.facts.some(f => f.holder === '甲' && f.page === 1 && f.verification === 'page-corrected'), JSON.stringify(cd.facts.map(f => [f.verification, f.page])))
  ok('备位抗辩入正式库且标备位', cd.facts.some(f => f.kind === 'extinctDef' && f.matter === '借款' && f.priority === '备位' && f.modality === '假设性备位'))
  ok('法院态度带说理引文入库', cd.facts.some(f => f.courtView === '部分支持' && /本院予以部分支持/.test(f.courtQuote) && f.courtPage === 2))
  ok('待人工确认含假引文事实/假引文义务/非法主体/假说理引文', res.pendingReview.length === 4 && res.pendingReview.some(p => p.type === 'fact' && /未找到该引文/.test(p.reason)) && res.pendingReview.some(p => p.type === 'obligation') && res.pendingReview.some(p => /不在当事人列表/.test(p.reason)) && res.pendingReview.some(p => /法院态度引文校验失败/.test(p.reason)), JSON.stringify(res.pendingReview.map(p => p.reason)))
  ok('假说理引文条目不静默入库', cd.facts.every(f => !(f.holder === '乙' && f.kind === 'extinctDef' && f.matter === '利息')) && cd.facts.every(f => !f.courtView || /本院|判决如下|判决/.test(f.courtQuote)), JSON.stringify(cd.facts.map(f => [f.matter, f.courtView, f.courtQuote])))
  console.log('warnings:', res.warnings.join(' | '))
  ok('courtFindings 仅保留可核验条目', cd.courtFindings.length === 1 && cd.courtFindings[0].page === 2)
  ok('obligations 仅 1 条可核验', cd.obligations.length === 1 && cd.obligations[0].amount === '80000' && cd.obligations[0].page === 2)
  ok('claims 归一为部分支持', cd.claims.length === 1 && cd.claims[0].outcome === '部分支持' && cd.claims[0].outcomeQuote)
  ok('groupId 兜底生成', cd.groupId === '(2023)京0105民12345号', cd.groupId)
  // 要件检视
  const cr = res.reasoning.claimReviews[0]
  console.log('elements:', cr.elements.map(e => e.elementId + '=' + e.status).join(', '))
  ok('要件模板为民间借贷(11要件)', cr.templateId === 'loan' && cr.elements.length === 11, cr.templateId + '/' + cr.elements.length)
  ok('要件检视有匹配到事实', cr.elements.some(e => e.matchedFactIds.length > 0 || e.matchedDefenseIds.length > 0), JSON.stringify(cr.elements.map(e => [e.elementId, e.matchedFactIds, e.matchedDefenseIds])))
  ok('检索规范含民间借贷解释', res.reasoning.retrievedNorms.some(n => /民间借贷/.test(n.citation)), res.reasoning.retrievedNorms.map(n => n.normId).join(','))
  // Critic
  console.log('critic:', res.criticIssues.map(i => i.source + '/' + i.type + '/' + i.severity + ':' + i.message.slice(0, 26)).join(' || '))
  ok('LLM Critic 问题合并去重', res.criticIssues.some(i => i.source === 'llm' && i.type === 'partial-support'))
  ok('确定性 Critic 提示部分支持诉请结果已识别不误报缺结果', !res.criticIssues.some(i => i.type === 'claim-outcome-missing'))
  // core 全链路
  const analysis = CORE.analyzeCase(cd)
  console.log('core stats:', JSON.stringify({ facts: analysis.stats.facts, conflicts: analysis.stats.conflicts, contestations: analysis.stats.contestations, cw: analysis.stats.courtViews, obligations: analysis.stats.obligations, claims: analysis.stats.claims }))
  ok('core 校验并分析通过：0 冲突', analysis.stats.facts === 3 && analysis.stats.conflicts === 0, JSON.stringify(analysis.issues))
  ok('core 统计不冲突（主位否认+备位清偿同争点组）', analysis.stats.contestations >= 1 && analysis.stats.courtViews.partial === 1)
  // Excel 15 表冒烟
  const xlsx = CORE.buildBatchWorkbook([cd])
  ok('Excel 工作簿可生成', xlsx && xlsx.length > 5000, xlsx && String(xlsx.length))

  // 异常场景：非 JSON 骨架
  let failed = false
  try { await DEEP.runDeepAnalysis({ documentText: doc, pageRanges, callLLM: async () => '不是JSON' }) } catch (e) { failed = /不是有效 JSON/.test(e.message) }
  ok('骨架非 JSON 抛出明确错误', failed)

  // 取消场景
  const ac = new AbortController(); ac.abort()
  let aborted = false
  try { await DEEP.runDeepAnalysis({ documentText: doc, pageRanges, callLLM: callLLM, signal: ac.signal }) } catch (e) { aborted = /取消/.test(e.message) }
  ok('已取消信号中止解析', aborted)

  console.log('\npass count:', pass)
})().catch(e => { console.error('UNCAUGHT', e); process.exit(1) })
