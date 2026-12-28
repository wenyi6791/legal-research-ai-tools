'use strict'
const path = require('path')
const root = path.join(__dirname, '..')
require(path.join(root, 'src', 'legal-kb.js'))
require(path.join(root, 'src', 'evaluation.js'))
const EVAL = globalThis.__CLAIM_DEFENSE_EVAL__
if (!EVAL) { console.error('eval module missing'); process.exit(2) }
let pass = 0
const ok = (name, cond, extra) => { if (!cond) { console.error('FAIL', name, extra === undefined ? '' : extra); process.exitCode = 1 } else { pass++; console.log('ok -', name) } }
const approx = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-4)

// ---------- Cohen's kappa 手算 ----------
const A = ['y', 'y', 'n', 'n', 'y', 'n', 'y', 'n', 'n', 'y']
const B = ['y', 'n', 'n', 'n', 'y', 'y', 'y', 'n', 'n', 'y']
const k = EVAL.kappaFromPairs(A.map((v, i) => [v, B[i]]))
ok('kappa 手算=0.6 (po=0.8,pe=0.5)', approx(k.kappa, 0.6) && approx(k.po, 0.8) && approx(k.pe, 0.5), JSON.stringify(k))
ok('kappa 解释区间 moderate', /中等/.test(k.interpretation), k.interpretation)
const k0 = EVAL.kappaFromPairs([['a', 'a'], ['b', 'b']])
ok('kappa 完全一致=1', approx(k0.kappa, 1) && /几乎完全/.test(k0.interpretation), JSON.stringify(k0))
ok('kappa 空输入安全', EVAL.kappaFromPairs([]).kappa === null)

// ---------- 测试数据 ----------
const page1 = '原告甲诉称：被告乙向甲借款100000元，到期未还。被告乙辩称：借款事实不存在；退一步而言，即便借款存在，也已全部清偿。'
const page2 = '本院认为，原告要求被告偿还借款本金的请求部分成立，本院予以部分支持；被告的抗辩不能成立，不予支持。判决如下：被告乙偿还甲借款本金80000元。'
const doc = page1 + '\n' + page2
const pageRanges = [{ page: 1, start: 0, end: page1.length }, { page: 2, start: page1.length + 1, end: doc.length }]

const goldG1 = {
  caseId: 'G1', groupId: 'D1', title: '甲诉乙民间借贷纠纷', causeOfAction: '民间借贷纠纷',
  parties: ['甲', '乙'], legalDates: { factDate: '2023-01-01', contractDate: '2023-01-01', filingDate: '2023-03-01', judgmentDate: '2023-09-01' },
  documentText: doc, pageRanges: pageRanges,
  claims: [{ id: 'Q1', claimant: '甲', respondent: '乙', text: '偿还借款本金100000元', matter: '借款', outcome: '部分支持' }],
  expectedElementIds: ['loan-consensus', 'def-extinct-pay', 'def-limitation'],
  facts: [
    { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', priority: '主位', claimId: 'Q1', courtView: '部分支持', quote: '被告乙向甲借款100000元', page: 1, normBasis: ['mj-current-25'] },
    { id: 'F2', holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '借款', priority: '主位', claimId: 'Q1', courtView: '不支持', quote: '借款事实不存在', page: 1 },
    { id: 'F3', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', priority: '备位', claimId: 'Q1', courtView: '不支持', quote: '退一步而言，即便借款存在，也已全部清偿', page: 1 },
  ],
  obligations: [{ id: 'O1', debtor: '乙', creditor: '甲', matter: '借款', content: '偿还借款本金80000元', amount: '80000', quote: '被告乙偿还甲借款本金80000元', page: 2 }],
}
const goldG2 = {
  caseId: 'G2', groupId: 'D2', title: '丙诉丁合同纠纷', causeOfAction: '买卖合同纠纷', parties: ['丙', '丁'],
  legalDates: { factDate: '2022-05-01' },
  facts: [{ id: 'F1', holder: '丙', counterparty: '丁', kind: 'occurAssert', matter: '货款', priority: '主位', courtView: '支持', quote: '丁欠丙货款5万元', page: 1 }],
  obligations: [], claims: [{ id: 'Q1', claimant: '丙', respondent: '丁', text: '支付货款5万元', matter: '货款', outcome: '支持' }],
}
const gold = { schemaVersion: 'cdm-gold-v2', cases: [goldG1, goldG2] }

const predG1 = {
  caseId: 'G1', title: '甲诉乙民间借贷纠纷', groupId: 'D1', legalDates: goldG1.legalDates, claims: goldG1.claims,
  facts: [
    { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', priority: '主位', claimId: 'Q1', courtView: '部分支持', quote: '被告乙向甲借款100000元', page: 1, normBasis: ['mj-current-25'] },
    { id: 'F2', holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '借款', priority: '主位', claimId: 'Q1', courtView: '不支持', quote: '借款事实不存在', page: 1 },
    { id: 'F3', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', priority: '备位', claimId: 'Q1', courtView: '不支持', quote: '退一步而言，即便借款存在，也已全部清偿', page: 2 },
    { id: 'F4', holder: '甲', counterparty: '乙', kind: 'remedyClaim', matter: '违约金', priority: '主位', courtView: '', quote: '请求判令被告支付违约金', page: 1, normBasis: ['civil-585'] },
    { id: 'F5', holder: '乙', counterparty: '甲', kind: 'barDef', matter: '诉讼时效', priority: '主位', courtView: '', quote: '原告起诉已超过诉讼时效', page: 1, normBasis: ['contract-old-107'] },
    { id: 'F6', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '利息', priority: '主位', courtView: '', quote: '', page: 0 },
  ],
  obligations: [{ id: 'O1', debtor: '乙', creditor: '甲', content: '偿还借款本金80000元', amount: '80000', quote: '被告乙偿还甲借款本金80000元', page: 2 }],
  reasoning: {
    claimReviews: [{ claimId: 'Q1', elements: [
      { elementId: 'loan-consensus', status: 'contested' }, { elementId: 'def-extinct-pay', status: 'defenseRejected' },
      { elementId: 'loan-delivery', status: 'established' }, { elementId: 'def-limitation', status: 'notRaised' },
    ] }],
  },
}

// ---------- 单案手算指标 ----------
const m = EVAL.caseMetrics(goldG1, predG1)
console.log('G1 metrics:', JSON.stringify({ matched: m.matchedFacts, macroF1: m.positionMacroF1, strict: m.positionMacroF1Strict, mp: m.microPrecision, mr: m.microRecall, mf: m.microF1, anchor: m.anchorHitRate, hall: m.hallucinatedDefenseRate, omit: m.omittedDefenseRate, part: m.partialSupportF1, elem: m.elementCoverage, normP: m.normPrecision, normR: m.normRecall, normT: m.normTimeAccuracy, obF: m.obligationsF1 }))
ok('匹配 3 条', m.matchedFacts === 3 && m.goldFacts === 3 && m.predFacts === 6)
ok('micro P=0.5 R=1 F1=0.6667', approx(m.microPrecision, 0.5) && approx(m.microRecall, 1) && approx(m.microF1, 0.6667), [m.microPrecision, m.microRecall, m.microF1].join(','))
ok('八位置 Macro-F1=0.5333 (occurAssert .6667, denyFact 1, extinctDef 1, remedyClaim 0, barDef 0)', approx(m.positionMacroF1, 0.5333), String(m.positionMacroF1))
ok('八位置 Strict Macro-F1=0.8889 (仅金标准出现的3类)', approx(m.positionMacroF1Strict, 0.8889), String(m.positionMacroF1Strict))
ok('occurAssert F1=0.6667 / denyFact=1 / extinctDef=1 / barDef=0(纯误报)', approx(m.perKind.occurAssert.f1, 0.6667) && approx(m.perKind.denyFact.f1, 1) && approx(m.perKind.extinctDef.f1, 1) && m.perKind.barDef.f1 === 0, JSON.stringify({ o: m.perKind.occurAssert.f1, d: m.perKind.denyFact.f1, e: m.perKind.extinctDef.f1, b: m.perKind.barDef.f1 }))
ok('字段准确率均为 1', m.counterpartyAccuracy === 1 && m.matterExactAccuracy === 1 && m.priorityAccuracy === 1 && m.targetClaimAccuracy === 1 && m.courtViewAccuracy === 1)
ok('部分支持专项 F1=1', m.partialSupportF1 === 1 && m.partialGold === 1 && m.partialPred === 1, JSON.stringify([m.partialSupportF1, m.partialGold, m.partialPred]))
ok('引文锚点命中率=2/5 (错页/虚构页/无据页均不命中)', m.anchorChecked === 5 && approx(m.anchorHitRate, 0.4), m.anchorHitRate + ' checked=' + m.anchorChecked)
ok('缺引文比例=1/6', approx(m.missingQuoteRate, 1 / 6), String(m.missingQuoteRate))
ok('虚构抗辩率=1/3 (barDef 未匹配)', approx(m.hallucinatedDefenseRate, 1 / 3), String(m.hallucinatedDefenseRate))
ok('遗漏抗辩率=0', m.omittedDefenseRate === 0, String(m.omittedDefenseRate))
ok('义务 P/R/F1=1', m.obligationsPrecision === 1 && m.obligationsRecall === 1 && m.obligationsF1 === 1 && m.obligationsTp === 1)
ok('要件覆盖率=2/3 (金标准指定口径)', approx(m.elementCoverage, 2 / 3) && m.elementGoldSpecified === true, String(m.elementCoverage))
ok('法条 P=1/3 R=1 F1=0.5', approx(m.normPrecision, 1 / 3) && approx(m.normRecall, 1) && approx(m.normF1, 0.5), [m.normPrecision, m.normRecall, m.normF1].join(','))
ok('法条时点：检查3条、正确2条、违规1条(旧合同法已废止)', m.normTimeChecked === 3 && m.normTimeViolations === 1 && approx(m.normTimeAccuracy, 2 / 3), JSON.stringify([m.normTimeChecked, m.normTimeViolations, m.normTimeAccuracy]))
ok('采纳率：预测全部分母0/3，回应分母2/2→0', m.adoptionRateAllPred === 0 && m.adoptionRateRespondedPred === 0 && m.defenseTotalPred === 3 && m.defenseRespondedPred === 2, JSON.stringify([m.adoptionRateAllPred, m.adoptionRateRespondedPred, m.defenseTotalPred, m.defenseRespondedPred]))

// ---------- 全语料评测 ----------
const report = EVAL.evaluateCorpus({ gold: gold, predictions: [predG1], options: { bootstrapIterations: 60, seed: 7, split: true } })
console.log('report summary:', JSON.stringify({ cases: report.caseCount, matchedCases: report.matchedCaseCount, missingPred: report.missingPred, factMicro: report.factMicro, obligationMicro: report.obligationMicro, macroF1: report.factMacro.positionMacroF1, macroAnchor: report.factMacro.anchorHitRate, macroElem: report.factMacro.elementCoverage }))
ok('缺预测案件计入 missingPred 并按漏检累计', report.missingPred.length === 1 && report.missingPred[0] === 'G2' && report.matchedCaseCount === 1)
ok('池化事实 micro P=0.5 R=0.75 F1=0.6', approx(report.factMicro.precision, 0.5) && approx(report.factMicro.recall, 0.75) && approx(report.factMicro.f1, 0.6), JSON.stringify(report.factMicro))
ok('义务池化 micro F1=1', report.obligationMicro.f1 === 1 && report.obligationMicro.tp === 1, JSON.stringify(report.obligationMicro))
ok('宏平均跳过 null（G2 无 reasoning，不影响 elementCoverage）', approx(report.factMacro.elementCoverage, 2 / 3), String(report.factMacro.elementCoverage))
ok('宏平均 anchorHitRate=0.4（G2 无预测不计）', approx(report.factMacro.anchorHitRate, 0.4), String(report.factMacro.anchorHitRate))
ok('perKind barDef 池化 P=0 f1=0', report.perKind.barDef.precision === 0 && report.perKind.barDef.f1 === 0, JSON.stringify(report.perKind.barDef))
ok('bootstrap 输出 95% CI 且点估计等于宏平均', Math.abs(report.bootstrap.metrics.microF1.point - report.factMacro.microF1) < 1e-4 && report.bootstrap.metrics.microF1.lo <= report.bootstrap.metrics.microF1.hi, JSON.stringify(report.bootstrap.metrics.microF1))
ok('报告含方法学 notes', report.notes.length >= 8)
ok('评测内置 split 无泄漏', report.split && report.split.leakageOk === true && report.split.counts.train + report.split.counts.dev + report.split.counts.test === 2)

// ---------- 双人标注一致性 ----------
const goldCopy = JSON.parse(JSON.stringify(gold))
const kSame = EVAL.compareAnnotations(gold, goldCopy)
ok('同份标注 kappa 全为 1', kSame.fields.kind.kappa === 1 && kSame.fields.courtView.kappa === 1 && kSame.claimsOutcome.kappa === 1, JSON.stringify({ kind: kSame.fields.kind.kappa, cv: kSame.fields.courtView.kappa, claim: kSame.claimsOutcome.kappa }))
const goldB = JSON.parse(JSON.stringify(gold))
goldB.cases[0].facts[2].kind = 'denyFact'        // F3 改类
goldB.cases[0].facts[2].courtView = '支持'        // F3 法院态度改
goldB.cases[0].claims[0].outcome = '支持'         // Q1 改 outcome
const kDiff = EVAL.compareAnnotations(gold, goldB)
console.log('kappa diff:', JSON.stringify({ kind: kDiff.fields.kind.kappa, cv: kDiff.fields.courtView.kappa, claim: kDiff.claimsOutcome.kappa, n: kDiff.alignedFacts }))
ok('分歧标注 kappa 下降且已对齐全部事实', kDiff.alignedFacts === 4 && kDiff.fields.kind.kappa < 1 && kDiff.fields.courtView.kappa < 1 && kDiff.claimsOutcome.kappa < 1, JSON.stringify([kDiff.alignedFacts, kDiff.fields.kind.kappa, kDiff.fields.courtView.kappa]))
ok('compareAnnotations 处理缺 caseId 对齐失败提示', (() => { const r = EVAL.compareAnnotations(gold, { cases: [{ caseId: 'X', facts: [] }] }); return r.alignedFacts === 0 && r.notes.length > 0 })())

// ---------- 分组防泄漏切分 ----------
const many = []
for (let g = 1; g <= 9; g++) {
  for (let k = 0; k < 3; k++) {
    many.push({ caseId: 'C' + g + '-' + k, groupId: 'D' + g, causeOfAction: g % 3 === 0 ? '买卖合同纠纷' : (g % 3 === 1 ? '民间借贷纠纷' : '租赁合同纠纷') })
  }
}
const sp1 = EVAL.groupAwareSplit(many, { ratios: { train: 0.6, dev: 0.2, test: 0.2 }, seed: 11 })
const sp2 = EVAL.groupAwareSplit(many, { ratios: { train: 0.6, dev: 0.2, test: 0.2 }, seed: 11 })
ok('切分确定可复现', JSON.stringify(sp1.splits) === JSON.stringify(sp2.splits))
ok('切分无泄漏且总数不变', sp1.leakageOk === true && sp1.counts.train + sp1.counts.dev + sp1.counts.test === many.length && sp1.counts.test > 0 && sp1.counts.dev > 0, JSON.stringify(sp1.counts))
ok('同组案例不跨集', sp1.groups.every(g => { const s = new Set(['train', 'dev', 'test'].map(k => sp1.splits[k].includes(g.caseIds[0])).filter(Boolean)); return s.size === 1 }))
ok('assertNoGroupLeakage 能抓出人为泄漏', EVAL.assertNoGroupLeakage({ groups: [{ groupId: 'D1', split: 'train', caseIds: ['a', 'b'] }], splits: { train: ['a'], test: ['b'] } }).ok === false)
ok('切分结果含 strata', sp1.groups[0].strata && sp1.groups.length === 9)

// ---------- 分层子样本 ----------
const sub = EVAL.drawValidationSubsample(many, 9, { seed: 5, strataKey: 'causeOfAction' })
console.log('subsample:', JSON.stringify(sub.strata), 'n=', sub.n)
ok('分层抽样数量与唯一性', sub.n === 9 && new Set(sub.selected).size === 9 && Object.values(sub.strata).reduce((a, s) => a + s.sampled, 0) === 9)
ok('分层抽样按层比例分配（3层各3个）', Object.keys(sub.strata).length === 3 && Object.values(sub.strata).every(s => s.sampled >= 2), JSON.stringify(sub.strata))
ok('分层抽样可复现', JSON.stringify(EVAL.drawValidationSubsample(many, 9, { seed: 5 })) === JSON.stringify(EVAL.drawValidationSubsample(many, 9, { seed: 5 })))

// ---------- gold 模板导出 ----------
const tpl = EVAL.exportGoldTemplate([predG1], { prefix: 'G' })
const tc = tpl.cases[0]
ok('gold 模板结构完整', tpl.schemaVersion === 'cdm-gold-v2' && tc.reviewStatus === '待复核' && tc.facts.length === 6 && tc.expectedElementIds.length === 0 && tc.reasoning === undefined && tc.caseId === 'G001')
ok('gold 模板保留引文与页码', tc.facts[0].quote === '被告乙向甲借款100000元' && tc.facts[0].page === 1 && tc.facts[0].normBasis.length === 1)
// 模板可直接回灌评测（未标注前 coverage 分母退回模板口径）
const rt = EVAL.evaluateCorpus({ gold: tpl, predictions: [predG1], options: { bootstrapIterations: 0 } })
ok('gold 模板可回灌评测并给出模板口径标注', rt.caseCount === 1 && rt.matchedCaseCount === 1 && rt.notes.length > 0)

// ---------- 分组键兜底 ----------
ok('无 groupId 时按案号去审级分组', EVAL.groupKeyOfCase({ caseNumber: '(2023)京0105民初123号' }) === EVAL.groupKeyOfCase({ caseNumber: '(2023)京0105民终123号' }) && EVAL.groupKeyOfCase({ caseNumber: '(2023)京0105民初123号' }) === '(2023)京0105民123号')

console.log('\npass count:', pass)
