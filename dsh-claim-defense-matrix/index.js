/**
 * dsh-claim-defense-matrix v2 — host plugin entry.
 * 确定性本地核心（八位置矩阵 / 双账本 / 法条 RAG / 要件检视 / 评测指标）+ 可选宿主能力（模型代理、OCR 代理、审计落盘）。
 * 没有配置模型时，客户端本地规则与全部确定性工具仍可离线使用（0 token）。
 */
import './lib/core.js'
import './src/legal-kb.js'
import './src/deep-pipeline.js'
import './src/evaluation.js'
import { createPdfStaticHandler, STATIC_ROUTE } from './lib/static.js'
import { createApiHandler, API_ROUTE } from './lib/deep-service.js'

const CORE = globalThis.__CLAIM_DEFENSE_CORE__
const KB = globalThis.__CLAIM_DEFENSE_KB__
const DEEP = globalThis.__CLAIM_DEFENSE_DEEP__
const EVAL = globalThis.__CLAIM_DEFENSE_EVAL__
if (!CORE) throw new Error('dsh-claim-defense-matrix: local core failed to load.')
if (!KB || !DEEP || !EVAL) throw new Error('dsh-claim-defense-matrix: v2 modules failed to load (legal-kb / deep-pipeline / evaluation).')

export const name = 'claim-defense-matrix'
export const inject = ['tools']

export const ORDER = CORE.ORDER
export const CONCEPTS = CORE.CONCEPTS
export const PAIRS = CORE.PAIRS
export const CN_CATEGORIES = CORE.CN_CATEGORIES
export const reference = CORE.reference
export const checkPair = CORE.checkPair
export const analyzeCase = CORE.analyzeCase
export const analyzeCases = CORE.analyzeCases
export const translateCategory = CORE.translateCategory
export const buildBatchWorkbook = CORE.buildBatchWorkbook
export const searchNorms = KB.searchNorms
export const evaluateCorpus = EVAL.evaluateCorpus

const KIND_DESC = '攻防位置：occurAssert=发生主张；denyFact=事实否认（非抗辩）；formation=形成变动；remedyClaim=救济请求；barrierDef=权利障碍抗辩；extinctDef=权利消灭抗辩；barDef=权利阻止抗辩；rebuttal=再抗辩。'

const COURT_VIEW_ENUM = ['', '支持', '部分支持', '不支持', '法院未回应', '采纳', '未采纳', '部分采纳']

const CLAIM_ITEM = {
  type: 'object', additionalProperties: true,
  properties: {
    id: { type: 'string' }, claimant: { type: 'string' }, respondent: { type: 'string' }, text: { type: 'string' },
    amount: { type: 'string' }, matter: { type: 'string' }, claimType: { type: 'string' }, basis: { type: 'string' },
    proceduralStage: { type: 'string' }, outcome: { type: 'string', description: '裁判结果：支持/部分支持/不支持/空。' },
    outcomeReason: { type: 'string' }, outcomeQuote: { type: 'string' }, quote: { type: 'string' }, page: { type: 'number' },
  },
}

const OBLIGATION_ITEM = {
  type: 'object', additionalProperties: true,
  properties: {
    id: { type: 'string' }, claimId: { type: 'string' }, matter: { type: 'string' },
    debtor: { type: 'string', description: '义务人/债务人。' }, creditor: { type: 'string', description: '权利人/债权人。' },
    obligorType: { type: 'string' }, obligationType: { type: 'string' }, content: { type: 'string' },
    amount: { type: 'string' }, dueDate: { type: 'string' }, sourceType: { type: 'string' }, sourceBasis: { type: 'string' },
    status: { type: 'string' }, guaranteeType: { type: 'string' }, liabilityShare: { type: 'string' },
    normBasis: { type: 'array', items: { type: 'string' } }, citation: { type: 'string' },
    quote: { type: 'string' }, page: { type: 'number' },
  },
}

const CASE_PROPERTIES = {
  id: { type: 'string', description: '案例 ID（可选，批量导出时使用）。' },
  title: { type: 'string', description: '案件标题（可选）。' },
  source: { type: 'string', description: '来源文件或出处（可选）。' },
  note: { type: 'string', description: '案例备注（可选）。' },
  caseNumber: { type: 'string', description: '案号（可选，用于同纠纷分组与去重）。' },
  court: { type: 'string', description: '审理法院（可选）。' },
  causeOfAction: { type: 'string', description: '案由（可选，用于选择要件模板）。' },
  groupId: { type: 'string', description: '同纠纷分组号（同一纠纷的一审/二审/再审共用，可选）。' },
  parties: { type: 'array', minItems: 2, items: { type: 'string' }, description: '主体名称数组，至少两个；省略则退回甲/乙。支持三方及以上。' },
  partyRoles: { type: 'object', additionalProperties: true, description: '主体 → 诉讼角色（原告/被告/第三人/上诉人/被上诉人…）。' },
  legalDates: {
    type: 'object', additionalProperties: true,
    description: '关键日期：contractDate/factDate/filingDate/judgmentDate（YYYY-MM-DD），用于法条时点适用判断。',
    properties: { contractDate: { type: 'string' }, factDate: { type: 'string' }, filingDate: { type: 'string' }, judgmentDate: { type: 'string' } },
  },
  pageRanges: { type: 'array', items: { type: 'object', additionalProperties: true }, description: '各页在原文中的字符区间 [{page,start,end}]。' },
  facts: {
    type: 'array',
    description: '诉讼攻防账本：每条是一个主体（holder，提出主张/抗辩方）对另一主体（counterparty）就特定请求标的或要件事项提出的八位置主张。只录明示主张，不虚构对方未提出的抗辩。',
    items: {
      type: 'object', additionalProperties: false,
      required: ['holder', 'kind', 'matter'],
      properties: {
        id: { type: 'string' }, holder: { type: 'string' }, counterparty: { type: 'string' },
        kind: { type: 'string', enum: ORDER, description: KIND_DESC },
        matter: { type: 'string', description: '争点事项短语；同一争议的请求/否认/抗辩使用相同 matter。' },
        event: { type: 'string' }, time: { type: 'string' },
        priority: { type: 'string', enum: ['', '主位', '备位', '独立'], description: '主备位层级（备位=假设性预备抗辩）。' },
        modality: { type: 'string', description: '正式主张 / 假设性备位 / 转述对方 / 法院认定。' },
        claimId: { type: 'string' }, targetFactId: { type: 'string' }, issueId: { type: 'string' },
        proceduralStage: { type: 'string', description: '一审本诉 / 反诉 / 二审 / 再审。' },
        defenseFailureType: { type: 'string', description: '抗辩失败原因：举证不能 / 法律上不构成抗辩。' },
        remedy: { type: 'string' },
        courtView: { type: 'string', enum: COURT_VIEW_ENUM, description: '法院态度：支持/部分支持/不支持/法院未回应/空（v1 的 采纳/未采纳/部分采纳 仍兼容）。' },
        courtQuote: { type: 'string', description: '支撑法院态度的“本院认为/裁判主文”逐字引文。' },
        courtPage: { type: 'number' }, burden: { type: 'string' },
        evidenceIds: { type: 'array', items: { type: 'string' } }, evidence: { type: 'string' },
        section: { type: 'string' }, cnCategory: { type: 'string' },
        citation: { type: 'string' }, normBasis: { type: 'array', items: { type: 'string' }, description: '规范依据（normId 或《法律名》第X条）。' },
        source: { type: 'string' }, quote: { type: 'string', description: '逐字原文引文。' }, page: { type: 'number' },
        spanStart: { type: 'number' }, spanEnd: { type: 'number' },
        verification: { type: 'string', description: 'exact / page-corrected / loose / manual / human-approved / unlocated。' },
        annotationStatus: { type: 'string', description: '机器初稿 / 人工已核 / 待人工确认。' },
        note: { type: 'string' },
      },
    },
  },
  claims: { type: 'array', description: '诉请清单（含本诉、反诉、上诉请求及裁判结果）。', items: CLAIM_ITEM },
  obligations: { type: 'array', description: '实体权利义务账本：债务人→债权人的给付/交付/返还等义务。', items: OBLIGATION_ITEM },
  reasoning: { type: 'object', additionalProperties: true, description: '要件检视与 Critic 结果（可由 claim_defense_element_review 生成）。' },
  events: {
    type: 'array', description: '动态事件：谁因何行为/事件，使哪一攻防位置由前位置变为后位置，以何救济承接（如解除通知到达使发生主张转为救济请求）。',
    items: {
      type: 'object', additionalProperties: false,
      properties: {
        id: { type: 'string' }, time: { type: 'string' },
        actor: { type: 'string', description: '行动者；两主体案例可省略。' },
        counterparty: { type: 'string', description: '相对人；两主体案例可省略。' },
        trigger: { type: 'string', description: '触发事件/行为。' },
        matter: { type: 'string', description: '涉及事项。' },
        beforeKind: { type: 'string', enum: ORDER },
        afterKind: { type: 'string', enum: ORDER },
        remedy: { type: 'string' }, note: { type: 'string' }, source: { type: 'string' },
      },
    },
  },
}

const OUTPUT_SCHEMA = {
  type: 'object', additionalProperties: true,
  properties: { ok: { type: 'boolean' }, markdown: { type: 'string' }, stats: { type: 'object', additionalProperties: true } },
}

function textRender(_args, value) {
  if (typeof value === 'string') return [{ type: 'text', text: value }]
  if (value && typeof value.markdown === 'string') return [{ type: 'text', text: value.markdown }]
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
}

export function apply(ctx) {
  ctx.tools.register({
    name: 'claim_defense_reference',
    description: '查询请求权—抗辩矩阵八个位置（发生主张/事实否认/形成变动/救济请求/障碍抗辩/消灭抗辩/阻止抗辩/再抗辩）的释义、成立要件、证明责任归属，以及中文法概念（请求权/形成权/抵销/时效抗辩等）的候选映射。确定性本地工具，不联网。',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: { kind: { type: 'string', enum: ORDER, description: '可选。要查询的位置 key；省略则返回完整速查表。' } },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      return reference(rawArgs && rawArgs.kind)
    },
  })

  ctx.tools.register({
    name: 'claim_defense_check_pair',
    description: '检查两个攻防位置是否相容。scope=sameHolder（默认）：检查同一主体同事项上的内在冲突（如发生主张+事实否认）或相容递进；scope=crossParty：判断双方跨主体关系是攻防对抗争点（contested，正常对抗而非错误）还是同向/平行防御。返回 verdict 与理由。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['aKind', 'bKind'],
      properties: {
        aKind: { type: 'string', enum: ORDER, description: '前项位置。' },
        bKind: { type: 'string', enum: ORDER, description: '后项位置。' },
        scope: { type: 'string', enum: ['sameHolder', 'crossParty'], description: '默认 sameHolder。sameHolder 查同主体内在矛盾；crossParty 查双方攻防对抗关系。' },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const aKind = rawArgs && rawArgs.aKind
      const bKind = rawArgs && rawArgs.bKind
      const scope = (rawArgs && rawArgs.scope) || 'sameHolder'
      return { aKind, bKind, scope, ...checkPair(aKind, bKind, scope) }
    },
  })

  ctx.tools.register({
    name: 'claim_defense_case_matrix',
    description: '把案件诉辩主张建成请求权—抗辩八位置矩阵（支持事实账本 facts、实体义务账本 obligations、诉请清单 claims）。只记录明示主张；按同一 matter 争点组内同阶段（event/priority）检查同主体内在矛盾，跨主体连线形成争点对抗与证明责任分配；主位否认与备位抗辩不误报冲突；法院态度采用“支持/部分支持/不支持/法院未回应/空”口径。返回矩阵、统计、问题清单与 Markdown 备忘。确定性本地工具，不联网。',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: CASE_PROPERTIES,
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const a = analyzeCase(rawArgs || {})
      return { ok: true, ...a }
    },
  })

  ctx.tools.register({
    name: 'claim_defense_cases_analyze',
    description: '批量分析多个案件攻防案例，返回每个案例的统计（含对抗争点数、内在冲突数、部分支持/支持/不支持/未回应计数）、问题清单，可选 Markdown 备忘。完整 Excel 量化导出在插件客户端界面本地完成。确定性本地工具，不联网。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['cases'],
      properties: {
        cases: { type: 'array', minItems: 1, items: { type: 'object', additionalProperties: false, properties: CASE_PROPERTIES } },
        includeMarkdown: { type: 'boolean', description: '默认 false；true 时每个案例额外返回 Markdown 备忘。' },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const cases = (rawArgs && rawArgs.cases) || []
      const includeMarkdown = !!(rawArgs && rawArgs.includeMarkdown)
      const summaries = cases.map((c, i) => {
        try {
          const a = analyzeCase(c)
          const item = {
            caseId: a.id || 'CASE-' + (i + 1), title: a.title, source: a.source,
            stats: a.stats, issues: a.issues, translations: a.translations, events: a.events,
            contestations: a.contestations,
          }
          if (includeMarkdown) item.markdown = a.markdown
          return item
        } catch (err) {
          return { caseId: (c && c.id) || 'CASE-' + (i + 1), title: (c && c.title) || '未命名案例', error: err && err.message ? err.message : String(err) }
        }
      })
      return { ok: true, count: summaries.length, summaries }
    },
  })

  // ---------- v2 新增：本地法条 RAG（含施行/失效日期与时点判断） ----------
  ctx.tools.register({
    name: 'claim_defense_norm_search',
    description: '检索本地规范知识库（民法典、旧合同法、民间借贷司法解释两版、担保制度解释、合同编通则解释、时间效力规定等，共 110+ 条），按关键词/条号/案由打分，并按给定日期判断每条规范的时点适用性（applicable/conditional/inapplicable/unknown_date/general）。确定性本地工具，不联网；引用前请核对官方原文。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['query'],
      properties: {
        query: { type: 'string', description: '检索词（争点/条文/关键词），如“借款利率超过LPR四倍”或“《民法典》第五百七十七条”。' },
        factDate: { type: 'string', description: '法律事实/合同成立日 YYYY-MM-DD（可选）。' },
        contractDate: { type: 'string', description: '合同成立日（可选，等同 factDate）。' },
        filingDate: { type: 'string', description: '一审案件受理日 YYYY-MM-DD（民间借贷解释版本选择）。' },
        judgmentDate: { type: 'string', description: '裁判日期 YYYY-MM-DD（合同编通则解释第69条判断）。' },
        causeOfAction: { type: 'string', description: '案由（可选的加权项）。' },
        topK: { type: 'number', description: '返回条数，默认 10，最大 50。' },
        onlyApplicable: { type: 'boolean', description: '默认 false；true 时排除明确不适用（inapplicable）的条文。' },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const a = rawArgs || {}
      const items = searchNorms(a.query || '', {
        factDate: a.factDate, contractDate: a.contractDate, filingDate: a.filingDate, judgmentDate: a.judgmentDate,
        causeOfAction: a.causeOfAction, topK: a.topK, onlyApplicable: !!a.onlyApplicable,
      })
      return { ok: true, query: a.query, count: items.length, items }
    },
  })

  // ---------- v2 新增：要件树检视 + 确定性 Critic ----------
  ctx.tools.register({
    name: 'claim_defense_element_review',
    description: '按案由选择要件模板（民间借贷/买卖/一般合同/保证/侵权），把已核验的攻防事实与实体义务归入各要件，输出要件状态（支持/部分支持/未获支持/争点/抗辩成立或不成立/未提出）、举证责任、失败原因与法条时点适用检查。确定性本地工具，不联网。',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: {
        causeOfAction: { type: 'string', description: '案由（用于选择要件模板与法条检索）。' },
        claimText: { type: 'string', description: '诉请文本（用于判断请求权类型）。' },
        facts: { type: 'array', items: { type: 'object', additionalProperties: true }, description: '攻防事实数组（同 case facts）。' },
        obligations: { type: 'array', items: { type: 'object', additionalProperties: true }, description: '实体义务数组（可选）。' },
        legalDates: { type: 'object', additionalProperties: true, description: '关键日期（用于法条时点判断）。' },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const a = rawArgs || {}
      const claims = [{ id: 'Q1', claimant: '', respondent: '', text: a.claimText || a.causeOfAction || '', matter: '', outcome: '' }]
      const reasoning = DEEP.buildReasoningReport({
        causeOfAction: a.causeOfAction || '', claims, facts: (a.facts || []).map((f, i) => Object.assign({ id: f.id || 'F' + (i + 1), claimId: '' }, f)),
        obligations: a.obligations || [], legalDates: a.legalDates || {},
      })
      const critic = DEEP.runDeterministicCritic({ facts: a.facts || [], obligations: a.obligations || [], claims, legalDates: a.legalDates || {}, reasoning })
      reasoning.criticFindings = critic
      return { ok: true, reasoning, criticFindings: critic }
    },
  })

  // ---------- v2 新增：评测指标（金标准 vs 预测） ----------
  ctx.tools.register({
    name: 'claim_defense_evaluate',
    description: '对比金标准（gold）与预测的结构化抽取结果，计算八位置 Macro-F1、字段准确率、“部分支持”专项 F1、引文页码锚点命中率、虚构/遗漏抗辩率、实体义务三元组 F1、要件覆盖率、法条引用与时点正确率、Cohen kappa、聚类 bootstrap 95% CI 与按同纠纷分组的防泄漏切分。确定性本地工具，不联网。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['gold', 'predictions'],
      properties: {
        gold: { description: '金标准：{schemaVersion,cases:[...]}、案件数组或单个案件对象。' },
        predictions: { description: '预测：同上格式（案例对象需含 caseId 与金标准对齐）。' },
        annotatorB: { description: '可选：第二位标注者的独立标注（计算 Cohen kappa）。' },
        bootstrapIterations: { type: 'number', description: '聚类 bootstrap 次数，默认 200；0 表示关闭。' },
        seed: { type: 'number', description: '随机种子，默认 42。' },
        split: { type: 'boolean', description: '是否按 groupId 生成防泄漏 train/dev/test 切分。' },
        includePerCase: { type: 'boolean', description: '默认 false；true 时返回每案指标明细。' },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const a = rawArgs || {}
      const report = EVAL.evaluateCorpus({
        gold: a.gold, predictions: a.predictions, annotatorB: a.annotatorB,
        options: { bootstrapIterations: a.bootstrapIterations == null ? 200 : Number(a.bootstrapIterations), seed: a.seed == null ? 42 : Number(a.seed), split: !!a.split },
      })
      const summary = {
        ok: true, caseCount: report.caseCount, matchedCaseCount: report.matchedCaseCount, missingPred: report.missingPred, unmatchedPred: report.unmatchedPred,
        totals: report.totals, factMicro: report.factMicro, obligationMicro: report.obligationMicro, factMacro: report.factMacro,
        perKind: report.perKind, kappa: report.kappa, bootstrap: report.bootstrap,
        split: report.split ? { counts: report.split.counts, leakageOk: report.split.leakageOk, splits: report.split.splits, seed: report.split.seed, ratios: report.split.ratios } : undefined,
        notes: report.notes,
      }
      if (a.includePerCase) summary.perCase = report.perCase
      return summary
    },
  })

  ctx.inject(['webServer'], (hostCtx) => {
    const webServer = hostCtx.webServer
    hostCtx.effect(() => webServer.register({
      kind: 'prefix', path: STATIC_ROUTE, handler: createPdfStaticHandler(),
    }), 'dsh-claim-defense-matrix: PDF.js static assets')
    hostCtx.effect(() => webServer.register({
      kind: 'prefix', path: API_ROUTE, handler: createApiHandler(ctx),
    }), 'dsh-claim-defense-matrix: v2 API (host LLM proxy / OCR proxy / settings / audit)')
  })
}
