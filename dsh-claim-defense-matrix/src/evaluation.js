/**
 * dsh-claim-defense-matrix v2 — 实证评测工具链（纯函数，浏览器与 Node 共用）
 *
 * 覆盖：八位置抽取 Macro-F1 / 字段准确率 / “部分支持”专项 / 引文页码锚点命中率 /
 *       虚构抗辩率与遗漏抗辩率 / 实体义务三元组 P-R-F1 / 要件覆盖率 / 法条引用与时点适用 /
 *       双人标注 Cohen's kappa / 按同纠纷 groupId 的 cluster bootstrap 95% CI /
 *       防泄漏分组切分（train/dev/test）/ 分层复核子样本抽取 / gold 模板导出。
 *
 * 约定：
 *   - 预测与金标准都采用案例对象数组；案例以 caseId 对齐（缺省退回 caseNumber、title）。
 *   - 未匹配到预测的 gold 案件按“全部漏检”计入；预测多出的案件记入 unmatchedPred 并在 notes 提示。
 *   - 所有比率分母为 0 时返回 null（不参与宏平均、不虚报为 0 或 1）。
 */
(function (root) {
  'use strict'

  const GOLD_SCHEMA_VERSION = 'cdm-gold-v2'
  const DEFENSE_KINDS = { denyFact: 1, barrierDef: 1, extinctDef: 1, barDef: 1, rebuttal: 1 }
  const KIND_KEYS = ['occurAssert', 'denyFact', 'formation', 'remedyClaim', 'barrierDef', 'extinctDef', 'barDef', 'rebuttal']
  const DEF_KINDS_LIST = ['denyFact', 'barrierDef', 'extinctDef', 'barDef', 'rebuttal']

  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim() }
  function nowISO() { return new Date().toISOString() }
  function kb() { return (typeof globalThis !== 'undefined' && globalThis.__CLAIM_DEFENSE_KB__) || null }

  const IGNORE_RE = /[\s\u3000\u00a0\u200b-\u200d\ufeff，,。.；;：:、？！?!“”"'‘’（）()《》〈〉【】\[\]—–\-…·]/g
  function strip(s) { return String(s == null ? '' : s).replace(IGNORE_RE, '') }
  function normMatter(s) { return strip(s).toLowerCase() }
  function canonCourtView(v) {
    const s = clean(v)
    if (s === '采纳') return '支持'
    if (s === '未采纳') return '不支持'
    if (s === '部分采纳') return '部分支持'
    if (s === '未回应') return '法院未回应'
    return s || ''
  }
  function priorityBucket(v) {
    const s = clean(v)
    if (/备位|预备/.test(s)) return '备位'
    if (/主位|本位/.test(s)) return '主位'
    if (/独立/.test(s)) return '独立'
    return ''
  }
  function ratio(num, den) { return den > 0 ? num / den : null }
  function f1Of(p, r) { if (p == null || r == null) return null; if (p + r === 0) return 0; return (2 * p * r) / (p + r) }
  function prf(tp, fp, fn) {
    const p = ratio(tp, tp + fp)
    const r = ratio(tp, tp + fn)
    // 某一类只在预测或只在金标准中出现且一条未中时，F1 记 0（该类别完全漏检或完全虚构）；两者皆空时为 null
    let f1 = f1Of(p, r)
    if (f1 == null && tp === 0 && (fp + fn) > 0) f1 = 0
    return { tp: tp, fp: fp, fn: fn, precision: p, recall: r, f1: f1 }
  }
  function round(v, d) { if (v == null || !isFinite(v)) return v; const m = Math.pow(10, d == null ? 4 : d); return Math.round(v * m) / m }
  function mean(arr) {
    const vals = arr.filter(function (v) { return typeof v === 'number' && isFinite(v) })
    if (!vals.length) return null
    return vals.reduce(function (a, b) { return a + b }, 0) / vals.length
  }

  // 可复现随机数（mulberry32）
  function makeRng(seed) {
    let a = (Number(seed) || 42) >>> 0
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  function shuffle(arr, rng) {
    const out = arr.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const t = out[i]; out[i] = out[j]; out[j] = t
    }
    return out
  }

  function diceBigrams(a, b) {
    const x = strip(a), y = strip(b)
    if (!x && !y) return 1
    if (!x || !y) return 0
    if (x === y) return 1
    if (x.length >= 2 && y.length >= 2 && (x.indexOf(y) >= 0 || y.indexOf(x) >= 0)) return 0.85
    if (x.length < 2 || y.length < 2) return 0
    const map = Object.create(null)
    for (let i = 0; i < x.length - 1; i++) { const g = x.substr(i, 2); map[g] = (map[g] || 0) + 1 }
    let inter = 0
    for (let i = 0; i < y.length - 1; i++) { const g = y.substr(i, 2); if (map[g]) { inter++; map[g]-- } }
    return (2 * inter) / ((x.length - 1) + (y.length - 1))
  }

  function normalizeCorpus(input) {
    if (!input) return []
    if (Array.isArray(input)) return input.filter(function (c) { return c && typeof c === 'object' })
    if (Array.isArray(input.cases)) return input.cases.filter(function (c) { return c && typeof c === 'object' })
    if (Array.isArray(input.predictions)) return input.predictions.filter(function (c) { return c && typeof c === 'object' })
    if (Array.isArray(input.facts) || Array.isArray(input.obligations) || Array.isArray(input.claims)) return [input]
    return []
  }
  function caseIdOf(c, i) { return clean(c && (c.caseId || c.id)) || 'CASE-' + ((i || 0) + 1) }

  // ===================== 事实匹配 =====================
  function courtViewEq(a, b) { return canonCourtView(a) === canonCourtView(b) }

  function matchFacts(goldFacts, predFacts) {
    const pairs = []
    const gs = goldFacts || [], ps = predFacts || []
    for (let i = 0; i < gs.length; i++) {
      for (let j = 0; j < ps.length; j++) {
        const g = gs[i], p = ps[j]
        if (clean(g.holder) !== clean(p.holder)) continue
        if (clean(g.kind) !== clean(p.kind)) continue
        const mSim = diceBigrams(g.matter, p.matter)
        if (mSim < 0.6) continue
        let score = 3 + 2 + mSim * 3 // kindEq + holderEq + matterSim
        if (clean(g.counterparty) === clean(p.counterparty)) score += 1
        if (priorityBucket(g.priority) === priorityBucket(p.priority)) score += 1.5
        const gc = clean(g.claimId || g.targetClaim), pc = clean(p.claimId || p.targetClaim)
        if (gc && pc && gc === pc) score += 1
        if (courtViewEq(g.courtView, p.courtView)) score += 0.5
        score += diceBigrams(g.quote, p.quote) * 0.8
        pairs.push({ gi: i, pj: j, score: score, mSim: mSim })
      }
    }
    pairs.sort(function (a, b) { return b.score - a.score || a.gi - b.gi || a.pj - b.pj })
    const usedG = {}, usedP = {}
    const matched = []
    pairs.forEach(function (pr) {
      if (usedG[pr.gi] || usedP[pr.pj]) return
      usedG[pr.gi] = true; usedP[pr.pj] = true
      matched.push({ gold: gs[pr.gi], pred: ps[pr.pj], gi: pr.gi, pj: pr.pj, matterSim: pr.mSim })
    })
    return { matched: matched, usedG: usedG, usedP: usedP }
  }

  function matchObligations(goldObs, predObs) {
    const gs = goldObs || [], ps = predObs || []
    const pairs = []
    for (let i = 0; i < gs.length; i++) {
      for (let j = 0; j < ps.length; j++) {
        const g = gs[i], p = ps[j]
        if (clean(g.debtor) !== clean(p.debtor) || clean(g.creditor) !== clean(p.creditor)) continue
        const cSim = diceBigrams(g.content, p.content)
        const ga = clean(g.amount), pa = clean(p.amount)
        let am = 0
        if (ga && pa) {
          const gn = parseFloat(ga.replace(/[^\d.-]/g, '')), pn = parseFloat(pa.replace(/[^\d.-]/g, ''))
          if (isFinite(gn) && isFinite(pn)) am = Math.abs(gn - pn) <= Math.max(1, Math.abs(gn) * 0.01) ? 1 : 0
          else am = ga === pa ? 1 : 0
        } else if (!ga && !pa) am = 0.5
        if (cSim < 0.6 && am < 1) continue
        pairs.push({ gi: i, pj: j, score: cSim * 3 + am * 2 + (clean(g.matter) === clean(p.matter) ? 0.5 : 0) })
      }
    }
    pairs.sort(function (a, b) { return b.score - a.score || a.gi - b.gi || a.pj - b.pj })
    const usedG = {}, usedP = {}
    const matched = []
    pairs.forEach(function (pr) {
      if (usedG[pr.gi] || usedP[pr.pj]) return
      usedG[pr.gi] = true; usedP[pr.pj] = true
      matched.push({ gold: gs[pr.gi], pred: ps[pr.pj] })
    })
    return { matched: matched, usedG: usedG, usedP: usedP }
  }

  // ===================== 引文锚点 =====================
  function anchorHit(caseDoc, pageRanges, quote, page) {
    if (!caseDoc || !clean(quote)) return null
    const q = strip(quote)
    if (q.length < 4) return false
    const ranges = Array.isArray(pageRanges) && pageRanges.length ? pageRanges : [{ page: 1, start: 0, end: String(caseDoc).length }]
    const p = Number(page) || 0
    if (p >= 1) {
      const pr = ranges.find(function (r) { return r.page === p })
      if (pr) return strip(String(caseDoc).slice(pr.start, pr.end)).indexOf(q) >= 0
    }
    return false
  }

  // ===================== 法条引用归一 =====================
  function normRefsOf(caseObj) {
    const set = Object.create(null)
    const kbi = kb()
    const push = function (ref) {
      const r = clean(ref)
      if (!r) return
      if (kbi && Array.isArray(kbi.NORMS)) {
        if (kbi.NORMS.some(function (n) { return n.id === r })) { set[r] = true; return }
        let parsed = []
        try { parsed = kbi.parseLegalCitations(r, (caseObj && caseObj.legalDates) || {}) || [] } catch (e) { parsed = [] }
        const ids = parsed.map(function (x) { return x.normId }).filter(Boolean)
        if (ids.length) { ids.forEach(function (id) { set[id] = true }); return }
      }
      set['raw:' + r] = true
    }
    ;((caseObj && caseObj.facts) || []).forEach(function (f) {
      const v = f.normBasis != null ? f.normBasis : f.citation
      const arr = Array.isArray(v) ? v : (clean(v) ? String(v).split(/[；;、|,，]/) : [])
      arr.forEach(push)
    })
    ;((caseObj && caseObj.obligations) || []).forEach(function (o) {
      const v = o.normBasis != null ? o.normBasis : o.citation
      const arr = Array.isArray(v) ? v : (clean(v) ? String(v).split(/[；;、|,，]/) : [])
      arr.forEach(push)
    })
    return Object.keys(set)
  }

  // ===================== 要件覆盖 =====================
  function coveredElementIds(predCase) {
    const set = Object.create(null)
    const r = predCase && predCase.reasoning
    ;((r && r.claimReviews) || []).forEach(function (cr) {
      ;((cr && cr.elements) || []).forEach(function (el) {
        if (el && el.elementId && el.status && el.status !== 'missing' && el.status !== 'notRaised') set[el.elementId] = true
      })
    })
    return set
  }
  function elementExpectation(goldCase) {
    const kbi = kb()
    if (Array.isArray(goldCase.expectedElementIds) && goldCase.expectedElementIds.length) {
      return { ids: goldCase.expectedElementIds.map(clean).filter(Boolean), specified: true }
    }
    if (Array.isArray(goldCase.expectedElementStatus) && typeof goldCase.expectedElementStatus === 'object') {
      const keys = Object.keys(goldCase.expectedElementStatus || {}).filter(Boolean)
      if (keys.length) return { ids: keys, specified: true }
    }
    if (!kbi) return { ids: [], specified: false }
    const basis = kbi.detectBasisType([goldCase.causeOfAction || '', ((goldCase.claims || []).map(function (c) { return c.text })).join(' ')].join(' '))
    const tpl = kbi.getTemplateForType(basis)
    return { ids: ((tpl && tpl.elements) || []).map(function (e) { return e.id }), specified: false, basisType: basis }
  }

  function adoptionRates(facts) {
    const def = (facts || []).filter(function (f) { return DEFENSE_KINDS[clean(f.kind)] })
    let supported = 0, responded = 0, notAddressed = 0
    def.forEach(function (f) {
      const v = canonCourtView(f.courtView)
      if (v === '支持' || v === '部分支持') { supported++; responded++ }
      else if (v === '不支持') responded++
      else if (v === '法院未回应') notAddressed++
    })
    return {
      defenseTotal: def.length, supported: supported, responded: responded, notAddressed: notAddressed,
      rateAll: ratio(supported, def.length), rateResponded: ratio(supported, responded),
    }
  }

  // ===================== 单案指标 =====================
  function caseMetrics(goldCase, predCase) {
    const gFacts = Array.isArray(goldCase.facts) ? goldCase.facts : []
    const pFacts = Array.isArray(predCase.facts) ? predCase.facts : []
    const m = matchFacts(gFacts, pFacts)
    const matched = m.matched

    const perKind = {}
    KIND_KEYS.forEach(function (k) {
      const gc = gFacts.filter(function (f) { return clean(f.kind) === k }).length
      const pc = pFacts.filter(function (f) { return clean(f.kind) === k }).length
      const mc = matched.filter(function (x) { return clean(x.pred.kind) === k }).length
      perKind[k] = Object.assign({ gold: gc, pred: pc, matched: mc }, prf(mc, pc - mc, gc - mc))
    })
    const activeKinds = KIND_KEYS.filter(function (k) { return perKind[k].gold > 0 || perKind[k].pred > 0 })
    const positionMacroF1 = activeKinds.length ? activeKinds.reduce(function (a, k) { return a + (perKind[k].f1 == null ? 0 : perKind[k].f1) }, 0) / activeKinds.length : null
    const positionMacroF1Strict = KIND_KEYS.reduce(function (a, k) { return a + (perKind[k].gold > 0 ? (perKind[k].f1 == null ? 0 : perKind[k].f1) : 0) }, 0) / Math.max(1, KIND_KEYS.filter(function (k) { return perKind[k].gold > 0 }).length)
    const micro = prf(matched.length, pFacts.length - matched.length, gFacts.length - matched.length)

    let cpOk = 0, matterExact = 0, prioOk = 0, cvOk = 0, claimChecked = 0, claimOk = 0
    matched.forEach(function (x) {
      if (clean(x.gold.counterparty) === clean(x.pred.counterparty)) cpOk++
      if (normMatter(x.gold.matter) === normMatter(x.pred.matter)) matterExact++
      if (priorityBucket(x.gold.priority) === priorityBucket(x.pred.priority)) prioOk++
      if (courtViewEq(x.gold.courtView, x.pred.courtView)) cvOk++
      const gc = clean(x.gold.claimId || x.gold.targetClaim), pc = clean(x.pred.claimId || x.pred.targetClaim)
      if (gc || pc) { claimChecked++; if (gc === pc) claimOk++ }
    })
    const n = matched.length

    // “部分支持”专项（以事实级法院态度为单元）
    const goldPartialIdx = {}, predPartialIdx = {}
    gFacts.forEach(function (f, i) { if (canonCourtView(f.courtView) === '部分支持') goldPartialIdx[i] = true })
    pFacts.forEach(function (f, j) { if (canonCourtView(f.courtView) === '部分支持') predPartialIdx[j] = true })
    let partialTP = 0
    matched.forEach(function (x) { if (canonCourtView(x.gold.courtView) === '部分支持' && canonCourtView(x.pred.courtView) === '部分支持') partialTP++ })
    const partial = prf(partialTP, Object.keys(predPartialIdx).length - partialTP, Object.keys(goldPartialIdx).length - partialTP)

    // 引文与幻觉
    const hasDoc = typeof goldCase.documentText === 'string' && goldCase.documentText.length > 0
    let anchorChecked = 0, anchorHitCount = 0, noQuote = 0
    pFacts.forEach(function (f) {
      if (!clean(f.quote)) { noQuote++; return }
      if (!hasDoc) return
      anchorChecked++
      if (anchorHit(goldCase.documentText, goldCase.pageRanges, f.quote, f.page)) anchorHitCount++
    })
    const predDefTotal = pFacts.filter(function (f) { return DEFENSE_KINDS[clean(f.kind)] }).length
    const predDefUnmatched = pFacts.filter(function (f, j) { return DEFENSE_KINDS[clean(f.kind)] && !m.usedP[j] }).length
    const goldDefTotal = gFacts.filter(function (f) { return DEFENSE_KINDS[clean(f.kind)] }).length
    const goldDefUnmatched = gFacts.filter(function (f, i) { return DEFENSE_KINDS[clean(f.kind)] && !m.usedG[i] }).length

    // 实体义务
    const gObs = Array.isArray(goldCase.obligations) ? goldCase.obligations : []
    const pObs = Array.isArray(predCase.obligations) ? predCase.obligations : []
    const om = matchObligations(gObs, pObs)
    const obsPRF = prf(om.matched.length, pObs.length - om.matched.length, gObs.length - om.matched.length)

    // 要件覆盖
    const exp = elementExpectation(goldCase)
    const covered = coveredElementIds(predCase)
    const coveredCount = exp.ids.filter(function (id) { return covered[id] }).length
    const hasReasoning = !!(predCase.reasoning && Array.isArray(predCase.reasoning.claimReviews) && predCase.reasoning.claimReviews.length)

    // 法条引用与时点
    const gNorms = normRefsOf(goldCase)
    const pNorms = normRefsOf(predCase)
    const gNormSet = {}, pNormSet = {}
    gNorms.forEach(function (x) { gNormSet[x] = true }); pNorms.forEach(function (x) { pNormSet[x] = true })
    let normTP = 0
    gNorms.forEach(function (id) { if (pNormSet[id]) normTP++ })
    const normPRF = (gNorms.length || pNorms.length) ? prf(normTP, pNorms.length - normTP, gNorms.length - normTP) : { tp: 0, fp: 0, fn: 0, precision: null, recall: null, f1: null }
    let ntChecked = 0, ntCorrect = 0, ntViolations = 0, ntUnevaluated = 0
    const kbi = kb()
    if (kbi && typeof kbi.checkNormTime === 'function') {
      pNorms.forEach(function (id) {
        if (id.indexOf('raw:') === 0) { ntUnevaluated++; return }
        const norm = (kbi.NORMS || []).find(function (x) { return x.id === id })
        if (!norm) { ntUnevaluated++; return }
        const tc = kbi.checkNormTime(norm, goldCase.legalDates || {})
        if (tc.applicability === 'unknown_date') { ntUnevaluated++; return }
        if (tc.applicability === 'general' || tc.applicability === 'applicable' || tc.applicability === 'conditional') { ntChecked++; ntCorrect++ }
        else if (tc.applicability === 'inapplicable') { ntChecked++; ntViolations++ }
      })
    }
    const adoptPred = adoptionRates(pFacts)
    const adoptGold = adoptionRates(gFacts)

    return {
      goldFacts: gFacts.length, predFacts: pFacts.length, matchedFacts: matched.length,
      positionMacroF1: positionMacroF1, positionMacroF1Strict: positionMacroF1Strict,
      microPrecision: micro.precision, microRecall: micro.recall, microF1: micro.f1,
      perKind: perKind,
      counterpartyAccuracy: ratio(cpOk, n), matterExactAccuracy: ratio(matterExact, n), priorityAccuracy: ratio(prioOk, n),
      targetClaimAccuracy: ratio(claimOk, claimChecked), courtViewAccuracy: ratio(cvOk, n),
      partialSupportPrecision: partial.precision, partialSupportRecall: partial.recall, partialSupportF1: partial.f1,
      partialGold: Object.keys(goldPartialIdx).length, partialPred: Object.keys(predPartialIdx).length,
      anchorChecked: anchorChecked, anchorHitRate: ratio(anchorHitCount, anchorChecked), missingQuoteRate: ratio(noQuote, pFacts.length),
      hallucinatedDefenseRate: ratio(predDefUnmatched, predDefTotal), omittedDefenseRate: ratio(goldDefUnmatched, goldDefTotal),
      obligationsGold: gObs.length, obligationsPred: pObs.length, obligationsTp: om.matched.length, obligationsPrecision: obsPRF.precision, obligationsRecall: obsPRF.recall, obligationsF1: obsPRF.f1,
      elementGoldSpecified: exp.specified, elementExpected: exp.ids.length, elementCovered: coveredCount,
      elementCoverage: hasReasoning && exp.ids.length ? coveredCount / exp.ids.length : null,
      elementCoverageNote: !hasReasoning ? '预测缺少要件检视结果' : (exp.specified ? '金标准指定要件' : '模板参考口径'),
      normGold: gNorms.length, normPred: pNorms.length, normPrecision: normPRF.precision, normRecall: normPRF.recall, normF1: normPRF.f1,
      normTimeChecked: ntChecked, normTimeAccuracy: ratio(ntCorrect, ntChecked), normTimeViolations: ntViolations, normTimeUnevaluated: ntUnevaluated,
      adoptionRateAllPred: adoptPred.rateAll, adoptionRateRespondedPred: adoptPred.rateResponded,
      adoptionRateAllGold: adoptGold.rateAll, adoptionRateRespondedGold: adoptGold.rateResponded,
      defenseTotalPred: adoptPred.defenseTotal, defenseRespondedPred: adoptPred.responded, defenseNotAddressedPred: adoptPred.notAddressed,
    }
  }

  // ===================== 金标准与预测对齐 =====================
  function findPredForGold(gold, preds, usedPred) {
    const gid = clean(gold.caseId || gold.id)
    if (gid) {
      const hit = preds.find(function (p, j) { return !usedPred[j] && clean(p.caseId || p.id) === gid })
      if (hit) return preds.indexOf(hit)
    }
    const cn = clean(gold.caseNumber)
    if (cn) {
      const hit = preds.find(function (p, j) { return !usedPred[j] && clean(p.caseNumber) === cn })
      if (hit) return preds.indexOf(hit)
    }
    const title = clean(gold.title)
    if (title) {
      const hit = preds.find(function (p, j) { return !usedPred[j] && clean(p.title) === title })
      if (hit) return preds.indexOf(hit)
    }
    return -1
  }

  function kappaFromPairs(pairs) {
    const n = pairs.length
    if (!n) return { n: 0, po: null, pe: null, kappa: null, interpretation: '无可比对单元', labels: {} }
    const aCount = {}, bCount = {}, agree = {}
    let po = 0
    pairs.forEach(function (p) {
      const a = String(p[0]), b = String(p[1])
      aCount[a] = (aCount[a] || 0) + 1
      bCount[b] = (bCount[b] || 0) + 1
      if (a === b) { po++; agree[a] = (agree[a] || 0) + 1 }
    })
    po = po / n
    let pe = 0
    Object.keys(aCount).forEach(function (k) { pe += (aCount[k] / n) * ((bCount[k] || 0) / n) })
    let k = null
    if (Math.abs(1 - pe) > 1e-9) k = (po - pe) / (1 - pe)
    // 先按四位小数取整再做区间判定，避免 0.6000000000000001 这类浮点误差跨过边界
    const kRounded = k == null ? null : round(k, 4)
    let interp = '不可计算（边际分布退化，观察一致率=' + round(po, 3) + '）'
    if (kRounded != null) {
      if (kRounded < 0) interp = '差（poor）'
      else if (kRounded <= 0.2) interp = '轻微（slight）'
      else if (kRounded <= 0.4) interp = '一般（fair）'
      else if (kRounded <= 0.6) interp = '中等（moderate）'
      else if (kRounded <= 0.8) interp = '高度（substantial）'
      else interp = '几乎完全一致（almost perfect）'
    }
    return { n: n, po: round(po, 4), pe: round(pe, 4), kappa: kRounded, interpretation: interp, labels: { a: aCount, b: bCount, agree: agree } }
  }

  // 双人标注一致性：按 caseId+factId 对齐（缺失 factId 时用 holder|kind|matter|quote 前缀兜底）；缺失单元只统计双方均存在的交集
  function compareAnnotations(goldA, goldB, options) {
    const opts = options || {}
    const A = normalizeCorpus(goldA), B = normalizeCorpus(goldB)
    const indexFacts = function (corpus) {
      const map = Object.create(null)
      corpus.forEach(function (c, ci) {
        const cid = caseIdOf(c, ci)
        ;(c.facts || []).forEach(function (f, fi) {
          const fid = clean(f.id) || clean(f.holder) + '|' + clean(f.kind) + '|' + normMatter(f.matter) + '|' + strip(f.quote).slice(0, 12)
          const key = cid + '||' + fid
          if (!map[key]) map[key] = f
        })
      })
      return map
    }
    const ia = indexFacts(A), ib = indexFacts(B)
    const keys = Object.keys(ia).filter(function (k) { return !!ib[k] })
    const fields = opts.fields || ['kind', 'priority', 'courtView', 'matter', 'claimId', 'defenseFailureType']
    const out = { alignedFacts: keys.length, factsInA: Object.keys(ia).length, factsInB: Object.keys(ib).length, fields: {}, claimsOutcome: null, notes: [] }
    fields.forEach(function (field) {
      const pairs = keys.map(function (k) {
        let va = clean(ia[k][field]), vb = clean(ib[k][field])
        if (field === 'priority') { va = priorityBucket(va); vb = priorityBucket(vb) }
        if (field === 'courtView') { va = canonCourtView(va); vb = canonCourtView(vb) }
        return [va || '（空）', vb || '（空）']
      })
      out.fields[field] = kappaFromPairs(pairs)
    })
    // 诉请裁判结果（outcome）一致性：按 caseId||claimId 对齐
    const claimMap = function (corpus) {
      const map = Object.create(null)
      corpus.forEach(function (c, ci) {
        const cid = caseIdOf(c, ci)
        ;(c.claims || []).forEach(function (cl, k) {
          const key = cid + '||' + (clean(cl.id) || 'Q' + (k + 1))
          if (!map[key]) map[key] = canonCourtView(cl.outcome)
        })
      })
      return map
    }
    const ca = claimMap(A), cb = claimMap(B)
    const ckeys = Object.keys(ca).filter(function (k) { return k in cb })
    out.claimsOutcome = kappaFromPairs(ckeys.map(function (k) { return [ca[k] || '（空）', cb[k] || '（空）'] }))
    if (!keys.length) out.notes.push('两份标注没有对齐上的事实单元（请检查 caseId / factId 是否一致）。')
    return out
  }

  // ===================== 聚类 bootstrap =====================
  const BOOT_METRICS = [
    'positionMacroF1', 'microF1', 'matterExactAccuracy', 'priorityAccuracy', 'targetClaimAccuracy', 'courtViewAccuracy', 'partialSupportF1',
    'anchorHitRate', 'hallucinatedDefenseRate', 'omittedDefenseRate', 'obligationsF1', 'elementCoverage', 'normF1', 'normTimeAccuracy',
    'adoptionRateAllPred', 'adoptionRateRespondedPred',
  ]
  function clusterBootstrap(perCase, options) {
    const opts = options || {}
    const iterations = Math.max(50, Math.min(5000, Number(opts.iterations) || 200))
    const rng = makeRng(opts.seed == null ? 42 : opts.seed)
    const metrics = opts.metrics || BOOT_METRICS
    const clusters = Object.create(null)
    perCase.forEach(function (r) {
      const key = clean(r.groupId) || clean(r.caseId)
      if (!clusters[key]) clusters[key] = []
      clusters[key].push(r)
    })
    const keys = Object.keys(clusters)
    if (!keys.length) return { iterations: iterations, clusters: 0, metrics: {} }
    const out = {}
    metrics.forEach(function (metric) {
      const values = perCase.map(function (r) { return r.metrics ? r.metrics[metric] : r[metric] })
      const point = mean(values)
      if (point == null) { out[metric] = null; return }
      const boots = []
      for (let b = 0; b < iterations; b++) {
        let sum = 0, cnt = 0
        for (let c = 0; c < keys.length; c++) {
          const members = clusters[keys[Math.floor(rng() * keys.length)]]
          members.forEach(function (r) {
            const v = r.metrics ? r.metrics[metric] : r[metric]
            if (typeof v === 'number' && isFinite(v)) { sum += v; cnt++ }
          })
        }
        if (cnt) boots.push(sum / cnt)
      }
      boots.sort(function (a, b) { return a - b })
      const alpha = opts.alpha == null ? 0.05 : opts.alpha
      const lo = boots.length ? boots[Math.floor((alpha / 2) * (boots.length - 1))] : null
      const hi = boots.length ? boots[Math.ceil((1 - alpha / 2) * (boots.length - 1))] : null
      out[metric] = { point: round(point, 4), lo: round(lo, 4), hi: round(hi, 4), n: values.filter(function (v) { return typeof v === 'number' }).length }
    })
    return { iterations: iterations, clusters: keys.length, alpha: opts.alpha == null ? 0.05 : opts.alpha, seed: opts.seed == null ? 42 : opts.seed, metrics: out }
  }

  // ===================== 防泄漏分组切分 =====================
  function groupKeyOfCase(c, i) {
    const explicit = clean(c.groupId)
    if (explicit) return explicit
    const cn = clean(c.caseNumber)
    if (cn) {
      const kbi = kb()
      if (kbi && kbi.deriveGroupId) return kbi.deriveGroupId(cn)
      return cn.replace(/\s+/g, '').replace(/民(初|终|再|申|辖|特|监)/g, '民')
    }
    return 'SINGLE:' + caseIdOf(c, i)
  }

  function groupAwareSplit(cases, options) {
    const opts = options || {}
    const list = Array.isArray(cases) ? cases : normalizeCorpus(cases)
    const r = opts.ratios || {}
    let train = Number(r.train == null ? 0.7 : r.train)
    let dev = Number(r.dev == null ? 0.15 : r.dev)
    let test = Number(r.test == null ? 0.15 : r.test)
    const totalRatio = train + dev + test
    if (!(totalRatio > 0)) { train = 0.7; dev = 0.15; test = 0.15 }
    const norm = { train: train / (totalRatio || 1), dev: dev / (totalRatio || 1), test: test / (totalRatio || 1) }
    const rng = makeRng(opts.seed == null ? 42 : opts.seed)
    const map = Object.create(null)
    list.forEach(function (c, i) {
      const gid = groupKeyOfCase(c, i)
      if (!map[gid]) map[gid] = { groupId: gid, caseIds: [], strata: clean(c.causeOfAction || c.strata || '未分类') }
      map[gid].caseIds.push(caseIdOf(c, i))
    })
    let groups = Object.keys(map).map(function (k) { return map[k] })
    groups = shuffle(groups, rng)
    groups.sort(function (a, b) { return b.caseIds.length - a.caseIds.length })
    const total = list.length
    const target = { train: total * norm.train, dev: total * norm.dev, test: total * norm.test }
    const assigned = { train: 0, dev: 0, test: 0 }
    const splits = { train: [], dev: [], test: [] }
    const order = ['train', 'dev', 'test']
    groups.forEach(function (g) {
      let best = 'train', bestScore = Infinity
      order.forEach(function (s) {
        const tgt = target[s]
        if (tgt <= 0) { if (assigned[s] === 0 && bestScore === Infinity) { best = s; bestScore = 1e9 } return }
        const score = (assigned[s] + g.caseIds.length - tgt) / tgt
        if (score < bestScore - 1e-9) { bestScore = score; best = s }
      })
      g.split = best
      assigned[best] += g.caseIds.length
      g.caseIds.forEach(function (id) { splits[best].push(id) })
    })
    const leakage = assertNoGroupLeakage({ splits: splits, groups: groups.map(function (g) { return { groupId: g.groupId, split: g.split, caseIds: g.caseIds } }) })
    return {
      seed: opts.seed == null ? 42 : opts.seed, ratios: { train: round(norm.train, 3), dev: round(norm.dev, 3), test: round(norm.test, 3) },
      groups: groups.map(function (g) { return { groupId: g.groupId, split: g.split, caseIds: g.caseIds, strata: g.strata } }),
      splits: splits, counts: { train: splits.train.length, dev: splits.dev.length, test: splits.test.length },
      leakageOk: leakage.ok, leakedGroups: leakage.leakedGroups,
    }
  }

  function assertNoGroupLeakage(splitResult) {
    const groups = (splitResult && Array.isArray(splitResult.groups)) ? splitResult.groups : []
    const byGroup = {}
    groups.forEach(function (g) {
      const gid = g.groupId || g.id
      if (!gid) return
      if (byGroup[gid] && byGroup[gid] !== g.split) { /* duplicate group entries handled below */ }
      byGroup[gid] = g.split
    })
    // 核对 splits 中的 caseId 是否只出现在一个 split 且与其 group 的 split 一致
    const splits = (splitResult && splitResult.splits) || {}
    const seenCase = {}
    const leaked = []
    const caseToGroup = {}
    groups.forEach(function (g) { (g.caseIds || []).forEach(function (id) { caseToGroup[id] = g.groupId || g.id }) })
    const groupSplits = {}
    Object.keys(splits).forEach(function (s) {
      (splits[s] || []).forEach(function (id) {
        if (seenCase[id]) leaked.push(id)
        seenCase[id] = true
        const gid = caseToGroup[id]
        if (!gid) return
        if (groupSplits[gid] && groupSplits[gid] !== s) { if (leaked.indexOf(gid) < 0) leaked.push(gid) }
        groupSplits[gid] = s
      })
    })
    return { ok: leaked.length === 0, leakedGroups: leaked }
  }

  // ===================== 分层复核子样本 =====================
  function drawValidationSubsample(cases, n, options) {
    const opts = options || {}
    const list = Array.isArray(cases) ? cases : normalizeCorpus(cases)
    const key = opts.strataKey || 'causeOfAction'
    const rng = makeRng(opts.seed == null ? 2026 : opts.seed)
    const strata = Object.create(null)
    list.forEach(function (c, i) {
      const k = clean(c[key] || c.groupId || '未分类') || '未分类'
      if (!strata[k]) strata[k] = []
      strata[k].push(caseIdOf(c, i))
    })
    const keys = Object.keys(strata)
    const target = Math.max(0, Math.min(list.length, Number(n) || 0))
    const picked = []
    const pickedSet = Object.create(null)
    const pools = {}
    keys.forEach(function (k) { pools[k] = shuffle(strata[k], rng) })
    // 按比例轮转分配（最大余数法起步，再交替补齐）
    const alloc = {}
    let assignedTotal = 0
    keys.forEach(function (k) {
      const raw = target * (strata[k].length / list.length)
      alloc[k] = Math.min(strata[k].length, Math.floor(raw))
      assignedTotal += alloc[k]
    })
    const rema = keys.map(function (k) { return { k: k, frac: target * (strata[k].length / list.length) - alloc[k] } }).sort(function (a, b) { return b.frac - a.frac })
    let ri = 0
    while (assignedTotal < target && rema.length) {
      const item = rema[ri % rema.length]
      if (alloc[item.k] < strata[item.k].length) { alloc[item.k]++; assignedTotal++ }
      ri++
      if (ri > 10000) break
    }
    keys.forEach(function (k) {
      for (let i = 0; i < alloc[k]; i++) { const id = pools[k].pop(); if (id != null) { picked.push(id); pickedSet[id] = true } }
    })
    const strataOut = {}
    keys.forEach(function (k) { strataOut[k] = { population: strata[k].length, sampled: picked.filter(function (id) { return strata[k].indexOf(id) >= 0 }).length } })
    return { n: picked.length, requested: target, seed: opts.seed == null ? 2026 : opts.seed, strataKey: key, selected: picked, strata: strataOut }
  }

  // ===================== 主评测入口 =====================
  function evaluateCorpus(input) {
    const opts = input.options || {}
    const goldCases = normalizeCorpus(input.gold)
    const predCases = normalizeCorpus(input.predictions || input.pred)
    if (!goldCases.length) throw new Error('金标准为空：请提供至少一个案件的 gold JSON。')
    const usedPred = {}
    const missingPred = []
    const perCase = []

    goldCases.forEach(function (g, gi) {
      const cid = caseIdOf(g, gi)
      const pj = findPredForGold(g, predCases, usedPred)
      let p
      if (pj >= 0) { usedPred[pj] = true; p = predCases[pj] } else {
        missingPred.push(cid)
        p = { caseId: cid, facts: [], obligations: [], claims: [], reasoning: null }
      }
      const metrics = caseMetrics(g, p)
      perCase.push({ caseId: cid, groupId: clean(g.groupId) || groupKeyOfCase(g, gi), title: clean(g.title), matched: pj >= 0, metrics: metrics })
    })

    // 池化（micro）统计：八位置
    const kindTp = {}, kindFp = {}, kindFn = {}, kindF1List = {}
    KIND_KEYS.forEach(function (k) { kindTp[k] = 0; kindFp[k] = 0; kindFn[k] = 0; kindF1List[k] = [] })
    perCase.forEach(function (r) {
      KIND_KEYS.forEach(function (k) {
        const pk = r.metrics.perKind[k]
        kindTp[k] += pk.tp; kindFp[k] += pk.fp; kindFn[k] += pk.fn
        if (pk.gold > 0 || pk.pred > 0) { if (pk.f1 != null) kindF1List[k].push(pk.f1) }
      })
    })
    const positionMicro = {}
    const perKind = {}
    let mTP = 0, mFP = 0, mFN = 0
    KIND_KEYS.forEach(function (k) {
      positionMicro[k] = prf(kindTp[k], kindFp[k], kindFn[k])
      mTP += kindTp[k]; mFP += kindFp[k]; mFN += kindFn[k]
      const macroF1 = mean(kindF1List[k])
      perKind[k] = {
        gold: perCase.reduce(function (a, r) { return a + r.metrics.perKind[k].gold }, 0),
        pred: perCase.reduce(function (a, r) { return a + r.metrics.perKind[k].pred }, 0),
        tp: kindTp[k], fp: kindFp[k], fn: kindFn[k],
        precision: positionMicro[k].precision, recall: positionMicro[k].recall, f1: positionMicro[k].f1,
        macroF1: macroF1 == null ? null : round(macroF1, 4),
        cases: kindF1List[k].length,
      }
    })
    const factMicro = prf(mTP, mFP, mFN)
    const obTp = perCase.reduce(function (a, r) { return a + (r.metrics.obligationsTp || 0) }, 0)
    const obPred = perCase.reduce(function (a, r) { return a + r.metrics.obligationsPred }, 0)
    const obGold = perCase.reduce(function (a, r) { return a + r.metrics.obligationsGold }, 0)
    const obligationMicro = prf(obTp, obPred - obTp, obGold - obTp)
    const partialTp = 0 // “部分支持”专项在各案已有 P/R/F1，宏平均见 macro.partialSupportF1

    const aggregateKeys = ['positionMacroF1', 'positionMacroF1Strict', 'microPrecision', 'microRecall', 'microF1', 'counterpartyAccuracy', 'matterExactAccuracy', 'priorityAccuracy', 'targetClaimAccuracy', 'courtViewAccuracy', 'partialSupportF1', 'anchorHitRate', 'missingQuoteRate', 'hallucinatedDefenseRate', 'omittedDefenseRate', 'obligationsPrecision', 'obligationsRecall', 'obligationsF1', 'elementCoverage', 'normPrecision', 'normRecall', 'normF1', 'normTimeAccuracy', 'adoptionRateAllPred', 'adoptionRateRespondedPred', 'adoptionRateAllGold', 'adoptionRateRespondedGold']
    const macro = {}
    aggregateKeys.forEach(function (k) { macro[k] = round(mean(perCase.map(function (r) { return r.metrics[k] })), 4) })

    const totals = perCase.reduce(function (a, r) {
      const m = r.metrics
      a.goldFacts += m.goldFacts; a.predFacts += m.predFacts; a.matchedFacts += m.matchedFacts
      a.goldObligations += m.obligationsGold; a.predObligations += m.obligationsPred
      a.anchorChecked += m.anchorChecked; a.normTimeChecked += m.normTimeChecked; a.normTimeViolations += m.normTimeViolations; a.normTimeUnevaluated += m.normTimeUnevaluated
      a.casesMissingReasoning += (m.elementCoverage == null ? 1 : 0)
      a.casesWithoutDoc += (m.anchorChecked === 0 && m.predFacts > 0 ? 1 : 0)
      return a
    }, { goldFacts: 0, predFacts: 0, matchedFacts: 0, goldObligations: 0, predObligations: 0, anchorChecked: 0, normTimeChecked: 0, normTimeViolations: 0, normTimeUnevaluated: 0, casesMissingReasoning: 0, casesWithoutDoc: 0 })

    const report = {
      schemaVersion: GOLD_SCHEMA_VERSION, generatedAt: nowISO(),
      caseCount: goldCases.length, matchedCaseCount: perCase.filter(function (r) { return r.matched }).length,
      missingPred: missingPred, unmatchedPred: predCases.filter(function (p, j) { return !usedPred[j] }).map(function (p) { return clean(p.caseId || p.id) || clean(p.title) }),
      totals: totals,
      factMicro: { tp: factMicro.tp, fp: factMicro.fp, fn: factMicro.fn, precision: round(factMicro.precision, 4), recall: round(factMicro.recall, 4), f1: round(factMicro.f1, 4) },
      obligationMicro: { tp: obligationMicro.tp, fp: obligationMicro.fp, fn: obligationMicro.fn, precision: round(obligationMicro.precision, 4), recall: round(obligationMicro.recall, 4), f1: round(obligationMicro.f1, 4) },
      factMacro: macro,
      perKind: perKind,
      perCase: perCase,
      notes: [
        '八位置 Macro-F1：对金标准或预测中出现过的位置类别分别计算 P/R/F1 后取算术平均（positionMacroF1Strict 仅对金标准出现过的类别取平均）。perKind 中 precision/recall/f1 为跨案池化（micro）口径，macroF1 为案件级 F1 的算术平均。',
        'factMicro 为全部案件合并后的池化 P/R/F1；factMacro.microF1 为各案 micro-F1 的算术平均（案均），聚类 bootstrap 针对的是后者。',
        '字段准确率（counterparty / matterExact / priority / targetClaim / courtView）在贪心一对一匹配的已配对事实上计算；匹配要求 holder 相同、kind 相同且 matter 相似度≥0.6。',
        'priority 比较按“备位 / 主位 / 独立 / 空”分桶：空与“主位”视为不同桶；若标注规范允许缺省，请在标注时将默认主位统一填“主位”（或在代码中调整 priorityBucket）。',
        '引文页码锚点命中率：预测事实的 quote 去掉空白与标点后，必须能在其所标注页码的原文切片中找到；金标准案件未附 documentText 时该指标不参与平均（totals.casesWithoutDoc 记录受影响案件数）。',
        '虚构抗辩率 = 未被匹配的预测防御性条目 / 全部预测防御性条目；遗漏抗辩率 = 未被匹配的金标准防御性条目 / 全部金标准防御性条目。防御性条目指 denyFact/barrierDef/extinctDef/barDef/rebuttal。',
        '义务三元组：debtor、creditor 必须完全相同，content 相似度≥0.6 或金额误差≤1% 方可配对；obligationMicro 为池化 P/R/F1。',
        '要件覆盖率：分子为预测要件检视中状态非 missing/notRaised 的要件数；分母优先取金标准 expectedElementIds（标注者指定本案应检视要件），缺省时退回按案由匹配的要件模板（模板参考口径，仅为下限）。',
        '法条引用按 normId 集合比较（无法解析的原文引用记 raw: 前缀）；时点适用正确率只统计可判定时点的预测引用，缺少日期或未收录条文的引用计入 normTimeUnevaluated 而不计入分母。',
        '采纳率两种分母：rateAll 以全部提出的防御性条目为分母；rateResponded 仅以法院实际回应（支持/部分支持/不支持）的条目为分母；“法院未回应”与空值不计入分母，单独计数。',
      ],
    }
    if (input.annotatorB) {
      const bCorpus = normalizeCorpus(input.annotatorB.cases || input.annotatorB)
      report.kappa = compareAnnotations(goldCases, bCorpus, {})
    }
    const bootIter = opts.bootstrapIterations == null ? 200 : Number(opts.bootstrapIterations)
    if (bootIter > 0) report.bootstrap = clusterBootstrap(perCase, { iterations: bootIter, seed: opts.seed == null ? 42 : opts.seed, alpha: 0.05 })
    if (opts.split) {
      report.split = groupAwareSplit(goldCases, { seed: opts.seed == null ? 42 : opts.seed, ratios: opts.ratios })
    }
    return report
  }

  // ===================== gold 模板导出 =====================
  function exportGoldTemplate(predCorpus, options) {
    const opts = options || {}
    const cases = normalizeCorpus(predCorpus).map(function (c, i) {
      return {
        caseId: opts.prefix ? opts.prefix + String(i + 1).padStart(3, '0') : caseIdOf(c, i),
        groupId: clean(c.groupId),
        title: clean(c.title), caseNumber: clean(c.caseNumber), court: clean(c.court), causeOfAction: clean(c.causeOfAction),
        procedure: clean(c.procedure), parties: Array.isArray(c.parties) ? c.parties.slice() : [],
        legalDates: c.legalDates || {}, documentText: typeof c.documentText === 'string' ? c.documentText : '', pageRanges: Array.isArray(c.pageRanges) ? c.pageRanges : [],
        claims: (c.claims || []).map(function (q) { return { id: q.id, claimant: q.claimant, respondent: q.respondent, text: q.text, amount: q.amount || '', matter: q.matter || '', outcome: canonCourtView(q.outcome) } }),
        facts: (c.facts || []).map(function (f) {
          return {
            id: f.id, holder: f.holder, counterparty: f.counterparty, kind: f.kind, matter: f.matter, priority: f.priority || '', modality: f.modality || '',
            claimId: f.claimId || '', proceduralStage: f.proceduralStage || '', event: f.event || '', courtView: canonCourtView(f.courtView),
            defenseFailureType: f.defenseFailureType || '', remedy: f.remedy || '', quote: f.quote || '', page: f.page || 0,
            normBasis: Array.isArray(f.normBasis) ? f.normBasis.slice() : [],
          }
        }),
        obligations: (c.obligations || []).map(function (o) {
          return { id: o.id, debtor: o.debtor, creditor: o.creditor, obligorType: o.obligorType || '', obligationType: o.obligationType || '', matter: o.matter || '', content: o.content || '', amount: o.amount || '', dueDate: o.dueDate || '', status: o.status || '', quote: o.quote || '', page: o.page || 0 }
        }),
        expectedElementIds: [], expectedElementStatus: {}, expectedNorms: [],
        annotator: '', annotatedAt: '', reviewStatus: '待复核', notes: '由机器初稿转换：须由标注者逐条核对 holder/kind/matter/priority/courtView 及引文页码后，才可作为金标准。',
      }
    })
    return {
      schemaVersion: GOLD_SCHEMA_VERSION, createdAt: nowISO(), annotationGuide: 'evaluation/README-标注指南.md',
      note: '金标准格式（cdm-gold-v2）：cases[] 每案含 facts/obligations/claims/expectedElementIds；同纠纷一二审/再审须填同一 groupId。',
      cases: cases,
    }
  }

  const EVAL = {
    GOLD_SCHEMA_VERSION: GOLD_SCHEMA_VERSION, KIND_KEYS: KIND_KEYS, DEF_KINDS_LIST: DEF_KINDS_LIST, BOOT_METRICS: BOOT_METRICS,
    normalizeCorpus: normalizeCorpus, matchFacts: matchFacts, matchObligations: matchObligations,
    strip: strip, diceBigrams: diceBigrams, canonCourtView: canonCourtView, priorityBucket: priorityBucket,
    caseMetrics: caseMetrics, evaluateCorpus: evaluateCorpus, kappaFromPairs: kappaFromPairs, compareAnnotations: compareAnnotations,
    clusterBootstrap: clusterBootstrap, groupAwareSplit: groupAwareSplit, assertNoGroupLeakage: assertNoGroupLeakage,
    drawValidationSubsample: drawValidationSubsample, exportGoldTemplate: exportGoldTemplate, makeRng: makeRng, groupKeyOfCase: groupKeyOfCase,
    anchorHit: anchorHit, normRefsOf: normRefsOf, elementExpectation: elementExpectation,
  }
  root.__CLAIM_DEFENSE_EVAL__ = EVAL
  if (typeof module !== 'undefined' && module.exports) module.exports = EVAL
})(typeof globalThis !== 'undefined' ? globalThis : this)
