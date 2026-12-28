'use strict'
const fs = require('fs')
const path = require('path')
const assert = require('assert')
const vm = require('vm')

const root = path.join(__dirname, '..')
require(path.join(root, 'lib', 'core.js'))
const CORE = globalThis.__CLAIM_DEFENSE_CORE__
globalThis.cleanText = CORE.cleanText

let code = fs.readFileSync(path.join(root, 'src', 'extraction.js'), 'utf8')
code += '\n;globalThis.__TEST_EXTRACT__ = { extractFromText, extractDocxText, readCaseDocumentFile, normalizeDocumentText, prepareExtractionText, buildTaggedUnits };\n'
vm.runInThisContext(code, { filename: 'extraction.js' })

const L = globalThis.__CLAIM_DEFENSE_LAYOUT__
const E = globalThis.__TEST_EXTRACT__
let pass = 0
const ok = (name, cond, extra) => { if (!cond) { console.error('FAIL', name, extra === undefined ? '' : extra); process.exitCode = 1 } else { pass++; console.log('ok -', name) } }

// ---------- 1. 行聚类：乱序 + 行内倒序 + 间距补空格 ----------
const items = [
  { str: 'World', x: 70, y: 100, width: 40, height: 10 },
  { str: 'Hello', x: 20, y: 100.8, width: 35, height: 10 },
  { str: '第二行', x: 20, y: 130, width: 45, height: 12 },
]
const lines = L.clusterItemsIntoLines(items.reverse())
ok('cluster 行数=2', lines.length === 2, JSON.stringify(lines))
ok('cluster 行内按 X 排序且间距补空格', lines[0].text === 'Hello World', lines[0].text)
ok('cluster Y 升序', lines[1].text === '第二行')

// ---------- 2. 双栏阅读顺序（含通栏标题） ----------
const col = []
col.push({ text: '借款合同纠纷一审民事判决书', x: 40, x1: 560, y: 30, height: 16 })
for (let i = 0; i < 5; i++) {
  col.push({ text: '左栏第' + (i + 1) + '行', x: 40, x1: 260, y: 80 + i * 20, height: 12 })
  col.push({ text: '右栏第' + (i + 1) + '行', x: 310, x1: 540, y: 80 + i * 20, height: 12 })
}
const ordered = L.orderLinesReadingOrder(col.slice().reverse(), 600)
const texts = ordered.map(function (l) { return l.text })
ok('双栏：标题在最前', texts[0] === '借款合同纠纷一审民事判决书', texts.join('|'))
ok('双栏：先左栏全部再右栏', texts.slice(1, 6).join(',') === '左栏第1行,左栏第2行,左栏第3行,左栏第4行,左栏第5行' && texts.slice(6).join(',') === '右栏第1行,右栏第2行,右栏第3行,右栏第4行,右栏第5行', texts.join('|'))

// 单栏不应误拆
const single = []
for (let i = 0; i < 10; i++) single.push({ text: '第' + i + '行内容', x: 40, x1: 500, y: 60 + i * 20, height: 12 })
ok('单栏保持原序', L.orderLinesReadingOrder(single, 600).map(function (l) { return l.text }).join(',') === single.map(function (l) { return l.text }).join(','))

// ---------- 3. 跨页页眉页脚清理 + pageRanges ----------
const pages = [
  ['人民法院案例库', '- 1 -', '原告甲诉称：乙借款未还。', '第一页正文第二行。'],
  ['人民法院案例库', '- 2 -', '被告乙辩称：借款不存在。', '第二页正文第二行。'],
  ['人民法院案例库', '- 3 -', '本院认为：被告抗辩不能成立。'],
]
const cleaned = L.cleanPdfPageLines(pages)
ok('清理后不含页眉', cleaned.pageTexts.every(function (t) { return t.indexOf('人民法院案例库') < 0 }), JSON.stringify(cleaned.pageTexts))
ok('清理后不含页码', cleaned.pageTexts.every(function (t) { return !/-\s*\d+\s*-/.test(t) }), JSON.stringify(cleaned.pageTexts))
ok('removed=6', cleaned.removed === 6, String(cleaned.removed))
const finalText = L.normalizeDocumentText(cleaned.pageTexts.filter(Boolean).join('\n\n'))
const ranges = L.computePageRanges(finalText, cleaned.pageTexts)
ok('pageRanges 3 段', ranges.length === 3, JSON.stringify(ranges))
ok('pageRanges 切片与页文本一致', ranges.every(function (r, i) { return finalText.slice(r.start, r.end) === cleaned.pageTexts[i].trim() }), JSON.stringify(ranges))

// ---------- 4. OCR 行转版面项 ----------
const ocrItems = L.ocrLinesToItems({ lines: [
  { text: '借款人应当返还', box: [[100, 200], [300, 202], [300, 222], [100, 220]] },
  { text: '第二行', bbox: [100, 240, 260, 260] },
] })
ok('OCR 2 项', ocrItems.length === 2, JSON.stringify(ocrItems))
ok('OCR 坐标换算', ocrItems[0].x === 100 && ocrItems[0].y === 200 && ocrItems[0].height >= 14 && ocrItems[1].y === 240 && ocrItems[1].width === 160, JSON.stringify(ocrItems))
const ocrLines = L.clusterItemsIntoLines(ocrItems)
ok('OCR 行文本', ocrLines.length === 2 && ocrLines[0].text === '借款人应当返还', JSON.stringify(ocrLines))

// ---------- 5. 本地抽取：主备位、页码、span、法院态度 ----------
const sample = [
  '原告甲诉称：被告乙向原告借款10万元，到期未还，请求判令乙偿还借款10万元。',
  '被告乙辩称：原告主张的借款事实不存在；退一步而言，即便借款存在，乙也已全部清偿。',
  '本院认为，被告乙的抗辩不能成立，不予支持。',
  '原告要求乙偿还借款的请求，本院予以支持。',
].join('\n')
const prepared = E.prepareExtractionText(sample)
const ex = E.extractFromText(sample, {
  fileName: 'sample.txt',
  pageRanges: [
    { page: 1, start: 0, end: sample.indexOf('本院认为') },
    { page: 2, start: sample.indexOf('本院认为'), end: sample.length },
  ],
})
console.log('facts:', ex.facts.map(function (f) { return [f.id, f.holder, f.kind, f.matter, f.priority, f.event, f.courtView, f.page, f.spanStart, f.spanEnd, f.verification, f.defenseFailureType].join('|') }).join('\n      '))
ok('engine v2', ex.engine === 'local-claim-defense-v2')
ok('pageRanges 透传', Array.isArray(ex.pageRanges) && ex.pageRanges.length === 2)
const fDeny = ex.facts.find(function (f) { return f.kind === 'denyFact' })
const fExt = ex.facts.find(function (f) { return f.kind === 'extinctDef' })
const fP = ex.facts.find(function (f) { return f.holder === '甲' && f.kind === 'occurAssert' })
ok('识别原告发生主张', !!fP, JSON.stringify(ex.facts.map(function (f) { return f.kind })))
ok('识别被告主位否认', !!fDeny && fDeny.priority === '' && fDeny.holder === '乙', fDeny && JSON.stringify(fDeny))
ok('识别被告备位清偿抗辩', !!fExt && fExt.priority === '备位' && fExt.event === '备位抗辩' && fExt.modality === '假设性备位', fExt && JSON.stringify(fExt))
ok('备位抗辩与否认同争点组', fDeny && fExt && fDeny.matter === fExt.matter, fDeny && fExt && (fDeny.matter + ' vs ' + fExt.matter))
ok('每条事实有 span 且 quote 与原文一致', ex.facts.every(function (f) { return f.spanStart >= 0 && f.spanEnd > f.spanStart && sample.slice(f.spanStart, f.spanEnd).indexOf(f.quote.slice(0, 8)) >= 0 }), JSON.stringify(ex.facts.map(function (f) { return [f.spanStart, f.spanEnd, f.quote] })))
ok('每条事实有页码(1或2)', ex.facts.every(function (f) { return f.page === 1 || f.page === 2 }), JSON.stringify(ex.facts.map(function (f) { return f.page })))
ok('法院不支持态度带 courtQuote 与失败类型', ex.facts.some(function (f) { return f.courtView === '不支持' && f.courtQuote && f.courtPage > 0 && f.defenseFailureType === '法律上不构成抗辩' }), JSON.stringify(ex.facts.map(function (f) { return [f.kind, f.courtView, f.courtQuote, f.defenseFailureType] })))
ok('原告请求得到支持态度', ex.facts.some(function (f) { return f.holder === '甲' && f.courtView === '支持' }), JSON.stringify(ex.facts.map(function (f) { return [f.holder, f.kind, f.courtView] })))
ok('未把原告支持句误挂为被告新抗辩', !ex.facts.some(function (f) { return f.holder === '乙' && f.courtView === '支持' }))

// core 分析：主位否认 + 备位清偿 + 原告主张 → 0 冲突、有争点连线
const analysis = CORE.analyzeCase({ id: 't1', title: 'T', parties: ex.parties, facts: ex.facts })
console.log('analysis:', JSON.stringify({ conflicts: analysis.stats.conflicts, contestations: analysis.contestations.length, matters: analysis.matters.length, courtViews: analysis.stats.courtViews, issues: analysis.issues }))
ok('主备位分层：无自伤冲突', analysis.stats.conflicts === 0, JSON.stringify(analysis.issues))
ok('仍形成跨主体争点连线', analysis.contestations.length >= 1, JSON.stringify(analysis.contestations))
ok('法院态度统计含 notAddressed/unmarked 口径', 'notAddressed' in analysis.stats.courtViews && 'unmarked' in analysis.stats.courtViews, JSON.stringify(analysis.stats.courtViews))

// ---------- 6. 二审段落与程序阶段 ----------
const second = [
  '上诉人甲公司因买卖合同纠纷一案，不服一审判决提起上诉，请求判令撤销一审判决，改判被上诉人乙公司支付货款。',
  '被上诉人乙公司辩称，上诉人交付的货物存在质量问题，即便存在欠款，被上诉人亦已全部清偿。',
].join('\n')
const ex2 = E.extractFromText(second, { fileName: 'second.txt' })
console.log('second:', ex2.facts.map(function (f) { return [f.holder, f.kind, f.priority, f.proceduralStage, f.matter].join('|') }).join('\n        '))
ok('二审文书识别程序阶段', ex2.facts.length > 0 && ex2.facts.some(function (f) { return f.proceduralStage === '二审' }), JSON.stringify(ex2.facts.map(function (f) { return f.proceduralStage })))

console.log('\npass count:', pass)
