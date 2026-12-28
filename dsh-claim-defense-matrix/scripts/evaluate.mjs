#!/usr/bin/env node
/**
 * dsh-claim-defense-matrix v2 — 评测命令行
 *
 * 用法示例：
 *   node scripts/evaluate.mjs --gold evaluation/gold.json --pred evaluation/sample-predictions.json --out evaluation/report.json --bootstrap 200 --split
 *   node scripts/evaluate.mjs --gold evaluation/gold.json --pred evaluation/sample-predictions.json --annotator-b evaluation/annotator-b.sample.json --out evaluation/report.json
 *   node scripts/evaluate.mjs --export-gold-template --from library-export.json --gold-out evaluation/gold-template.json
 *   node scripts/evaluate.mjs --subsample 20 --gold evaluation/gold.json --seed 2026 --out evaluation/validation-subsample.json
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import '../src/legal-kb.js'
import '../src/evaluation.js'

const EVAL = globalThis.__CLAIM_DEFENSE_EVAL__
if (!EVAL) { console.error('evaluation module failed to load'); process.exit(2) }
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const key = a.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) out[key] = true
    else { out[key] = next; i++ }
  }
  return out
}
const args = parseArgs(process.argv.slice(2))
const readJson = async (p) => JSON.parse(await readFile(resolve(process.cwd(), p), 'utf8'))
const writeOut = async (p, data) => {
  const full = resolve(process.cwd(), p)
  await mkdir(dirname(full), { recursive: true })
  await writeFile(full, typeof data === 'string' ? data : JSON.stringify(data, null, 2), 'utf8')
  return full
}
const pct = (v) => (v == null || !isFinite(v) ? '  —   ' : (v * 100).toFixed(2).padStart(6) + '%')
const num = (v, d = 4) => (v == null || !isFinite(v) ? '—' : Number(v).toFixed(d).padStart(6))

async function main() {
  if (args.help || args.h) {
    console.log('用法: node scripts/evaluate.mjs --gold <gold.json> --pred <preds.json> [--annotator-b <b.json>] [--out report.json] [--bootstrap 200] [--seed 42] [--split] [--ratios 0.7,0.15,0.15]')
    console.log('      node scripts/evaluate.mjs --export-gold-template --from <preds.json> [--gold-out gold-template.json] [--prefix G]')
    console.log('      node scripts/evaluate.mjs --subsample <n> --gold <gold.json> [--strata causeOfAction] [--seed 2026] [--out sub.json]')
    return
  }

  if (args['export-gold-template']) {
    const from = args.from || args.pred
    if (!from) throw new Error('缺少 --from <预测/案例库 JSON>')
    const tpl = EVAL.exportGoldTemplate(await readJson(from), { prefix: args.prefix || '' })
    const out = await writeOut(args['gold-out'] || 'evaluation/gold-template.json', tpl)
    console.log(`已导出 gold 模板：${out}（${tpl.cases.length} 案）`)
    return
  }

  if (args.subsample) {
    const src = await readJson(args.gold || args.from || '')
    const cases = EVAL.normalizeCorpus(src)
    const res = EVAL.drawValidationSubsample(cases, Number(args.subsample), { seed: args.seed == null ? 2026 : Number(args.seed), strataKey: args.strata || 'causeOfAction' })
    if (args.out) { await writeOut(args.out, res); console.log(`已写出分层复核子样本：${args.out}（抽中 ${res.n}/${res.requested} 案）`) }
    else console.log(JSON.stringify(res, null, 2))
    return
  }

  if (!args.gold || !args.pred) throw new Error('缺少 --gold 或 --pred（可用 --help 查看用法）')
  const gold = await readJson(args.gold)
  const pred = await readJson(args.pred)
  const annotatorB = args['annotator-b'] ? await readJson(args['annotator-b']) : null
  const ratios = args.ratios ? (() => { const p = String(args.ratios).split(',').map(Number); return { train: p[0], dev: p[1], test: p[2] } })() : undefined
  const report = EVAL.evaluateCorpus({
    gold, predictions: pred, annotatorB,
    options: {
      bootstrapIterations: args.bootstrap === undefined ? 200 : Number(args.bootstrap),
      seed: args.seed == null ? 42 : Number(args.seed),
      split: !!args.split, ratios,
    },
  })
  report.inputs = { gold: args.gold, pred: args.pred, annotatorB: args['annotator-b'] || null }

  if (args.out) {
    const out = await writeOut(args.out, report)
    if (args.split) {
      const splitDoc = {
        seed: report.split.seed, ratios: report.split.ratios, counts: report.split.counts, leakageOk: report.split.leakageOk,
        note: '同 groupId（同一纠纷的一审/二审/再审）只进入一个子集；请勿依据 test 结果调参。',
        splits: report.split.splits, groups: report.split.groups,
      }
      await writeOut(args.out.replace(/\.json$/i, '') + '.split.json', splitDoc)
    }
    console.error(`报告已写入：${out}`)
  }
  if (args.json) { console.log(JSON.stringify(report, null, 2)); return }

  const fm = report.factMicro
  const lines = []
  lines.push('================ 请求权—抗辩抽取评测报告 ================')
  lines.push(`案件：金标准 ${report.caseCount} 案；匹配预测 ${report.matchedCaseCount} 案；缺预测 ${report.missingPred.length} 案${report.missingPred.length ? '（' + report.missingPred.slice(0, 5).join(', ') + '）' : ''}；多余预测 ${report.unmatchedPred.length} 案`)
  lines.push(`事实总量：金标准 ${report.totals.goldFacts} 条；预测 ${report.totals.predFacts} 条；配对 ${report.totals.matchedFacts} 条`)
  lines.push(`事实池化 micro：P=${num(fm.precision)}  R=${num(fm.recall)}  F1=${num(fm.f1)}`)
  lines.push(`八位置 Macro-F1：${num(report.factMacro.positionMacroF1)}（严格口径 ${num(report.factMacro.positionMacroF1Strict)}）`)
  lines.push('')
  lines.push('八位置明细（池化 P/R/F1 与案件级 Macro-F1）：')
  for (const k of EVAL.KIND_KEYS) {
    const pk = report.perKind[k]
    lines.push(`  ${k.padEnd(12)} 金标准 ${String(pk.gold).padStart(4)}  预测 ${String(pk.pred).padStart(4)}  TP ${String(pk.tp).padStart(4)}  P=${num(pk.precision)}  R=${num(pk.recall)}  MicroF1=${num(pk.f1)}  MacroF1=${num(pk.macroF1)}`)
  }
  lines.push('')
  lines.push('字段与口径指标（案件宏平均）：')
  const m = report.factMacro
  lines.push(`  counterparty 准确率 ${num(m.counterpartyAccuracy)}   matter 精确一致 ${num(m.matterExactAccuracy)}   主备位 ${num(m.priorityAccuracy)}   诉请配对 ${num(m.targetClaimAccuracy)}`)
  lines.push(`  courtView 四分类准确率 ${num(m.courtViewAccuracy)}   “部分支持”专项 F1 ${num(m.partialSupportF1)}`)
  lines.push(`  引文页码锚点命中率 ${num(m.anchorHitRate)}   缺引文比例 ${num(m.missingQuoteRate)}   虚构抗辩率 ${num(m.hallucinatedDefenseRate)}   遗漏抗辩率 ${num(m.omittedDefenseRate)}`)
  lines.push(`  义务三元组 F1（宏） ${num(m.obligationsF1)}（池化 P=${num(report.obligationMicro.precision)} R=${num(report.obligationMicro.recall)} F1=${num(report.obligationMicro.f1)}）`)
  lines.push(`  要件覆盖率 ${num(m.elementCoverage)}   法条引用 P=${num(m.normPrecision)} R=${num(m.normRecall)} F1=${num(m.normF1)}   时点适用正确率 ${num(m.normTimeAccuracy)}（违规 ${report.totals.normTimeViolations} 条 / 未判定 ${report.totals.normTimeUnevaluated} 条）`)
  lines.push(`  抗辩支持率（预测）：全部提出为分母 ${num(m.adoptionRateAllPred)}；法院实际回应为分母 ${num(m.adoptionRateRespondedPred)}`)
  lines.push(`  抗辩支持率（金标准）：全部提出为分母 ${num(m.adoptionRateAllGold)}；法院实际回应为分母 ${num(m.adoptionRateRespondedGold)}`)
  if (report.kappa) {
    lines.push('')
    lines.push('双人标注一致性（Cohen\'s kappa）：')
    for (const [field, k] of Object.entries(report.kappa.fields)) {
      lines.push(`  ${field.padEnd(20)} n=${String(k.n).padStart(4)}  po=${num(k.po)}  kappa=${num(k.kappa)}  ${k.interpretation}`)
    }
    if (report.kappa.claimsOutcome) lines.push(`  claims.outcome       n=${report.kappa.claimsOutcome.n}  kappa=${num(report.kappa.claimsOutcome.kappa)}  ${report.kappa.claimsOutcome.interpretation}`)
  }
  if (report.bootstrap) {
    lines.push('')
    lines.push(`聚类 bootstrap 95% CI（${report.bootstrap.iterations} 次，${report.bootstrap.clusters} 个聚类）：`)
    for (const [k, b] of Object.entries(report.bootstrap.metrics)) {
      if (!b) continue
      lines.push(`  ${k.padEnd(26)} ${num(b.point)}  [${num(b.lo)}, ${num(b.hi)}]  n=${b.n}`)
    }
  }
  if (report.split) {
    lines.push('')
    lines.push(`防泄漏分组切分：train=${report.split.counts.train}  dev=${report.split.counts.dev}  test=${report.split.counts.test}  同组不跨集=${report.split.leakageOk}`)
  }
  lines.push('')
  lines.push('提示：本报告为自动评测；预测来自机器初稿或模型输出，金标准须经人工复核与双人一致性检验后再用于论文。')
  console.log(lines.join('\n'))
}

main().catch((err) => { console.error('评测失败：' + (err && err.message ? err.message : String(err))); process.exit(1) })
