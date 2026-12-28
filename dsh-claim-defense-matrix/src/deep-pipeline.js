/**
 * dsh-claim-defense-matrix v2 — 深度解析管线（纯函数 + 可注入 callLLM，可在浏览器与 Node 运行）
 *
 * 流程：Pass 0 分页锚点标注 → Pass 1 骨架（案号/当事人/诉请/关键日期，一次调用）
 *      → Pass 2 按诉请逐项结构化抽取（实体义务账本 obligations + 诉讼攻防账本 facts，每条带 quote/page）
 *      → 硬校验（逐字原文定位 + 页码校正 + 当事人校验 + 法院态度必须带说理引文；不通过进待人工确认队列）
 *      → 确定性要件树检视（本地法条知识库）→ Critic 复核（确定性规则 + 可选 LLM Critic）
 *
 * 设计约束：不依赖浏览器 API；审计记录由调用方保存；所有 prompt/模型原始输出都写入 audit.calls 供复现。
 */
(function (root) {
  'use strict'

  const PROMPT_VERSION = 'cdm-deep-2026.12-v2'
  const SCHEMA_VERSION = 'cdm-schema-v2'

  const ORDER = ['occurAssert', 'denyFact', 'formation', 'remedyClaim', 'barrierDef', 'extinctDef', 'barDef', 'rebuttal']
  const KIND_ZH = {
    occurAssert: '权利发生主张', denyFact: '事实否认', formation: '形成变动', remedyClaim: '救济请求',
    barrierDef: '权利障碍抗辩', extinctDef: '权利消灭抗辩', barDef: '权利阻止抗辩', rebuttal: '再抗辩',
  }
  const COURT_VIEWS = ['', '支持', '部分支持', '不支持', '法院未回应']

  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim() }
  function num(v) { const n = Number(v); return isFinite(n) ? n : 0 }
  function nowISO() { return new Date().toISOString() }
  function kb() { return (typeof globalThis !== 'undefined' && globalThis.__CLAIM_DEFENSE_KB__) || null }
  function core() { return (typeof globalThis !== 'undefined' && globalThis.__CLAIM_DEFENSE_CORE__) || null }

  function courtGroup(v) {
    const s = clean(v)
    if (s === '支持' || s === '采纳') return 'supported'
    if (s === '部分支持' || s === '部分采纳') return 'partial'
    if (s === '不支持' || s === '未采纳') return 'rejected'
    if (s === '法院未回应' || s === '未回应') return 'notAddressed'
    return 'unmarked'
  }

  // ===================== JSON 解析容错 =====================
  function stripCodeFence(text) {
    let s = String(text == null ? '' : text).trim()
    s = s.replace(/^```(?:json|JSON)?\s*/m, '').replace(/```\s*$/m, '').trim()
    return s
  }

  function extractJsonObject(text) {
    const s = stripCodeFence(text)
    if (!s) return null
    const tryParse = function (str) {
      try { return JSON.parse(str) } catch (e) { /* fallthrough */ }
      try {
        // 容错：去掉对象/数组末尾多余逗号
        const fixed = str.replace(/,\s*([}\]])/g, '$1')
        return JSON.parse(fixed)
      } catch (e2) { return undefined }
    }
    const direct = tryParse(s)
    if (direct !== undefined) return direct
    // 按字符串状态配平花括号，截出第一个完整 JSON 对象（或数组）
    const starts = []
    for (let i = 0; i < s.length; i++) { if (s[i] === '{' || s[i] === '[') { starts.push(i); break } }
    if (!starts.length) return null
    const start = starts[0]
    let depth = 0, inStr = false, esc = false
    for (let i = start; i < s.length; i++) {
      const ch = s[i]
      if (inStr) {
        if (esc) { esc = false; continue }
        if (ch === '\\') { esc = true; continue }
        if (ch === '"') inStr = false
        continue
      }
      if (ch === '"') { inStr = true; continue }
      if (ch === '{' || ch === '[') depth++
      else if (ch === '}' || ch === ']') {
        depth--
        if (depth === 0) {
          const candidate = s.slice(start, i + 1)
          const parsed = tryParse(candidate)
          if (parsed !== undefined) return parsed
          break
        }
      }
    }
    return null
  }

  // ===================== 日期 / 分组号 =====================
  function normalizeDate(v) {
    const s = clean(v)
    if (!s) return ''
    const m = /(\d{4})\s*[-/.年]\s*(\d{1,2})(?:\s*[-/.月]\s*(\d{1,2}))?/.exec(s)
    if (!m) return ''
    const y = m[1], mo = ('0' + m[2]).slice(-2), d = m[3] ? ('0' + m[3]).slice(-2) : ''
    if (d) return y + '-' + mo + '-' + d
    return y + '-' + mo
  }
  function normalizeLegalDates(raw) {
    const o = raw && typeof raw === 'object' ? raw : {}
    return {
      contractDate: normalizeDate(o.contractDate),
      factDate: normalizeDate(o.factDate || o.contractDate),
      filingDate: normalizeDate(o.filingDate),
      judgmentDate: normalizeDate(o.judgmentDate),
    }
  }
  // 同纠纷分组号：去掉案号中的审级标识（民初/民终/民再/民申/刑初/刑终等），使同一纠纷的一审、二审、再审落入同一 groupId，防止评测集跨集泄漏。
  function deriveGroupId(caseNumber) {
    const s = clean(caseNumber).replace(/\s+/g, '')
    if (!s) return ''
    return s.replace(/民(初|终|再|申|辖|特|监)/g, '民').replace(/刑(初|终|再|申|监)/g, '刑').replace(/行(初|终|再|申)/g, '行').replace(/执(行)?(异|复|恢)?/g, '执')
  }

  // ===================== 引文定位与硬校验 =====================
  const IGNORE_CHARS_RE = /[\s\u3000\u00a0\u200b-\u200d\ufeff，,。.；;：:、？！?!“”"'‘’（）()《》〈〉【】\[\]—–\-…·]/g
  const SINGLE_IGNORE_RE = /[\s\u3000\u00a0\u200b-\u200d\ufeff，,。.；;：:、？！?!“”"'‘’（）()《》〈〉【】\[\]—–\-…·]/
  function stripForMatch(s) { return String(s == null ? '' : s).replace(IGNORE_CHARS_RE, '') }

  function makeSliceLocator(slice) {
    const raw = String(slice || '')
    const map = []
    let stripped = ''
    for (let i = 0; i < raw.length; i++) {
      const ch = raw.charAt(i)
      if (SINGLE_IGNORE_RE.test(ch)) continue
      stripped += ch
      map.push(i)
    }
    return function (quote) {
      const q = stripForMatch(quote)
      if (!q) return null
      const direct = raw.indexOf(String(quote))
      if (direct >= 0) return { start: direct, end: direct + String(quote).length, exact: true }
      const at = stripped.indexOf(q)
      if (at < 0) return null
      return { start: map[at], end: map[at + q.length - 1] + 1, exact: false }
    }
  }

  // 在全文定位引文，返回 {start,end,exact} 或 null
  function locateQuoteSpan(doc, quote) {
    const locator = makeSliceLocator(doc)
    return locator(quote)
  }

  function pageOfPos(pageRanges, pos) {
    if (!Array.isArray(pageRanges) || !pageRanges.length || pos < 0) return 0
    for (let i = 0; i < pageRanges.length; i++) {
      const pr = pageRanges[i]
      if (pos >= pr.start && pos < pr.end) return pr.page
    }
    let best = 0
    pageRanges.forEach(function (pr) { if (pos >= pr.start) best = pr.page })
    return best
  }

  /**
   * 引文硬校验：给出的 quote 必须能在对应页原文中逐字（忽略空白与标点差异）找到。
   * 页码错但能在其他页找到 → 校正页码并标记 page-corrected；全文找不到 → ok=false（进入待人工确认队列，不入正式库）。
   * pageRanges 为空时把全文当第 1 页。
   */
  function verifyQuoteInDocument(doc, pageRanges, quote, page) {
    const text = String(doc || '')
    const rawQ = clean(quote)
    const qStrip = stripForMatch(rawQ)
    if (!rawQ) return { ok: false, reason: '缺少 quote 引文', quote: rawQ }
    if (qStrip.length < 6) return { ok: false, reason: '引文过短（有效字符不足 6 个），无法防止断章取义', quote: rawQ }
    const ranges = Array.isArray(pageRanges) && pageRanges.length ? pageRanges : [{ page: 1, start: 0, end: text.length }]
    const p = num(page)
    if (p >= 1) {
      const pr = ranges.find(function (r) { return r.page === p })
      if (pr) {
        const loc = makeSliceLocator(text.slice(pr.start, pr.end))
        const hit = loc(rawQ)
        if (hit) {
          return { ok: true, page: p, rawPage: p, pageCorrected: false, spanStart: pr.start + hit.start, spanEnd: pr.start + hit.end, verification: 'exact', quote: text.slice(pr.start + hit.start, pr.start + hit.end) }
        }
      }
    }
    const any = locateQuoteSpan(text, rawQ)
    if (any) {
      const realPage = pageOfPos(ranges, any.start)
      const corrected = !!(p >= 1 && realPage && realPage !== p)
      return {
        ok: true, page: realPage || p || 0, rawPage: p || 0, pageCorrected: corrected,
        spanStart: any.start, spanEnd: any.end, verification: corrected ? 'page-corrected' : 'exact',
        quote: text.slice(any.start, any.end),
      }
    }
    return { ok: false, reason: (p >= 1 ? '第 ' + p + ' 页及全文均' : '全文') + '未找到该引文（模型可能改写或虚构）', quote: rawQ }
  }

  // 在全文前插入〔第N页〕标记，帮助模型按页引用
  function annotatePageBreaks(doc, pageRanges) {
    const text = String(doc || '')
    const ranges = (Array.isArray(pageRanges) ? pageRanges : []).slice().sort(function (a, b) { return a.start - b.start })
    if (ranges.length <= 1) return '〔第1页〕\n' + text
    let out = ''
    let cursor = 0
    ranges.forEach(function (pr) {
      if (pr.start > cursor) out += text.slice(cursor, pr.start)
      out += '〔第' + pr.page + '页〕\n'
      const end = Math.min(text.length, Math.max(pr.start, pr.end))
      out += text.slice(pr.start, end)
      cursor = end
    })
    if (cursor < text.length) out += text.slice(cursor)
    return out
  }

  // ===================== 段落切分与按诉请组装上下文 =====================
  const SECTION_LABEL = { claim: '当事人诉称/请求', defense: '当事人辩称', facts: '法院查明', reasoning: '本院认为', dispositive: '裁判主文', other: '其他' }

  function classifySectionLine(t, prev) {
    if (/^(?:【)?(?:判决如下|裁定如下|裁判结果|判决结果|裁判主文)/.test(t) || /^(?:一审|二审|再审)?(?:判决|裁定)[:：]?$/.test(t)) return 'dispositive'
    if (/^(?:【)?(?:本院认为|本院经审查认为|本院经审理认为)/.test(t) || /本院认为[，,：:]/.test(t)) return 'reasoning'
    if (/^(?:【)?(?:经审理查明|本院查明|本院经审理查明|经审理认定事实如下|一审法院查明|一审法院认定事实|原审法院查明)/.test(t)) return 'facts'
    if (/^(?:【)?(?:原审|被上诉人|上诉人)?被告[^，。：:]{0,14}(?:辩称|答辩称|答辩意见)|^(?:【)?被上诉人[^，。：:]{0,14}(?:辩称|答辩称)/.test(t)) return 'defense'
    if (/^(?:【)?(?:原审)?原告[^，。：:]{0,14}(?:诉称|起诉称)|^诉讼请求|^上诉请求|^(?:【)?上诉人[^，。：:]{0,14}上诉称|^(?:【)?反诉原告/.test(t)) return 'claim'
    return prev || 'other'
  }

  // 将文书切成连续段落组（同段连续行合并），每段带字符区间与粗分类
  function segmentSections(doc) {
    const text = String(doc || '')
    const segs = []
    let section = 'other'
    let cur = null
    const re = /[^\n]+/g
    let m
    while ((m = re.exec(text)) !== null) {
      const t = m[0].trim()
      if (!t) continue
      const start = m.index
      const end = m.index + m[0].length
      const next = classifySectionLine(t, section)
      if (next !== section || !cur) {
        if (cur) segs.push(cur)
        section = next
        cur = { section: section, start: start, end: end, text: t }
      } else {
        cur.end = end
        cur.text += '\n' + t
      }
    }
    if (cur) segs.push(cur)
    return segs
  }

  function sectionAtPos(segs, pos) {
    for (let i = 0; i < segs.length; i++) { if (pos >= segs[i].start && pos < segs[i].end) return segs[i].section }
    return 'other'
  }

  function buildClaimContext(doc, pageRanges, claim, skeleton, options) {
    const opts = options || {}
    const budget = Math.max(3000, num(opts.budget) || 16000)
    const segs = segmentSections(doc)
    const ranges = Array.isArray(pageRanges) && pageRanges.length ? pageRanges : [{ page: 1, start: 0, end: String(doc).length }]
    const priority = { reasoning: 0, dispositive: 0, defense: 1, facts: 2, claim: 3, other: 6 }
    const matter = clean(claim && claim.matter)
    const scored = segs.map(function (s, i) {
      let pr = priority[s.section] != null ? priority[s.section] : 6
      if (matter && s.text.indexOf(matter) >= 0) pr -= 1
      if (claim && claim.text && s.text.indexOf(clean(claim.text).slice(0, 10)) >= 0) pr -= 0.5
      return { s: s, i: i, pr: pr }
    }).sort(function (a, b) { return a.pr - b.pr || a.i - b.i })
    const picked = []
    let total = 0
    for (let k = 0; k < scored.length; k++) {
      const it = scored[k]
      const seg = it.s
      const limit = seg.section === 'claim' || seg.section === 'other' ? 2600 : 6000
      let t = seg.text
      if (t.length > limit) t = t.slice(0, limit) + '……'
      if (total + t.length > budget) {
        if (picked.length >= 2) continue
        t = t.slice(0, Math.max(200, budget - total))
      }
      picked.push({ s: seg, i: it.i, text: t })
      total += t.length
      if (total >= budget) break
    }
    picked.sort(function (a, b) { return a.i - b.i })
    let out = ''
    let lastPage = 0
    picked.forEach(function (p) {
      const pg = pageOfPos(ranges, p.s.start)
      if (pg && pg !== lastPage) { out += '\n〔第' + pg + '页〕\n'; lastPage = pg }
      out += p.text.trim() + '\n'
    })
    return { text: out.trim(), chars: out.length, usedSegments: picked.length, totalSegments: segs.length, sections: picked.map(function (p) { return p.s.section }) }
  }

  function deriveTitleFromDoc(doc, fileName) {
    const base = clean(fileName).replace(/\.[^.]+$/, '')
    const lines = String(doc || '').split(/\n+/).map(function (x) { return x.trim() }).filter(Boolean)
    for (let i = 0; i < Math.min(lines.length, 5); i++) {
      const s = lines[i].replace(/^〔第\d+页〕$/, '').trim()
      if (s.length >= 6 && s.length <= 60 && /(?:判决书|裁定书|调解书|纠纷)/.test(s)) return s.replace(/^.*?人民法院\s*/, '')
    }
    return base || '上传案例'
  }

  function normalizeOutcome(v) {
    const s = clean(v)
    if (!s) return ''
    if (/部分/.test(s)) return '部分支持'
    if (/驳回|不予支持|不支持|未支持|败诉/.test(s)) return '不支持'
    if (/支持|采纳|胜诉|成立/.test(s)) return '支持'
    return ''
  }

  function normalizeSkeleton(raw, doc, fileName) {
    const obj = raw && typeof raw === 'object' ? raw : {}
    const parties = []
    const seen = new Set()
    ;(Array.isArray(obj.parties) ? obj.parties : []).forEach(function (p) {
      const name = clean(p && typeof p === 'object' ? (p.name || p.label) : p)
      if (!name || seen.has(name)) return
      seen.add(name)
      parties.push({ name: name, role: clean(p && typeof p === 'object' ? p.role : ''), type: clean(p && typeof p === 'object' ? p.type : '') })
    })
    const claims = []
    ;(Array.isArray(obj.claims) ? obj.claims : []).forEach(function (c) {
      if (!c || typeof c !== 'object') return
      const text = clean(c.text)
      if (!text) return
      const claimant = clean(c.claimant) || (parties[0] ? parties[0].name : '')
      const respondent = clean(c.respondent) || (parties[1] ? parties[1].name : '')
      claims.push({
        id: '', claimant, respondent, text, amount: c.amount == null ? '' : clean(String(c.amount)),
        matter: clean(c.matter) || text.slice(0, 10), claimType: clean(c.claimType) || '给付', basis: clean(c.basis),
        proceduralStage: clean(c.proceduralStage) || '一审本诉', outcome: normalizeOutcome(c.outcome), outcomeReason: clean(c.outcomeReason),
        outcomeQuote: clean(c.outcomeQuote || c.quote), page: num(c.page), quote: clean(c.quote),
        verification: '', annotationStatus: '机器初稿',
      })
    })
    claims.forEach(function (c, i) { c.id = 'Q' + (i + 1) })
    if (!claims.length) {
      claims.push({
        id: 'Q1', claimant: parties[0] ? parties[0].name : '', respondent: parties[1] ? parties[1].name : '',
        text: '（模型未提取到明确诉请，请人工补录）', amount: '', matter: '', claimType: '给付', basis: '',
        proceduralStage: '一审本诉', outcome: '', outcomeReason: '', outcomeQuote: '', page: 0, quote: '', verification: '', annotationStatus: '机器初稿',
      })
    }
    const caseNumber = clean(obj.caseNumber)
    return {
      title: clean(obj.title) || deriveTitleFromDoc(doc, fileName),
      fileName: clean(fileName), caseNumber, court: clean(obj.court), procedure: clean(obj.procedure),
      causeOfAction: clean(obj.causeOfAction) || '民事纠纷',
      groupId: clean(obj.groupId) || deriveGroupId(caseNumber),
      parties: parties, claims: claims, legalDates: normalizeLegalDates(obj.legalDates),
    }
  }

  // ===================== 提示词 =====================
  const SKELETON_SYSTEM = '你是严谨的中国民商事裁判文书信息抽取助手。只依据给定文书原文作答，禁止推测或补写原文没有的信息；所有引文必须逐字摘自原文。只输出一个合法 JSON 对象，不要输出解释、不要使用 Markdown 代码块。'

  const FACTS_SYSTEM = '你是法律实证研究的数据编码助手，负责把裁判文书中的诉讼攻防与实体权利义务关系抽取为结构化条目。你必须逐字核对每一处引文；宁缺毋滥，找不到原文依据的条目不输出。只输出一个合法 JSON 对象，不要输出解释或 Markdown 代码块。'

  const CRITIC_SYSTEM = '你是严格的论文数据复核人（Critic）。你不重写数据，只根据提供的结构化结果与原文，指出抽取错误、遗漏与口径混淆。只输出一个合法 JSON 对象。'

  function buildSkeletonPrompt(annotatedDoc) {
    return [
      '【任务】阅读以下裁判文书（已用〔第N页〕标出页码），抽取“案件骨架”。',
      '输出 JSON 结构：',
      '{',
      '  "title": "案件标题（可为案由简述）",',
      '  "caseNumber": "案号原文，如 (2023)京0105民初12345号",',
      '  "court": "审理法院",',
      '  "procedure": "一审|二审|再审|再审审查|其他",',
      '  "causeOfAction": "案由（如 民间借贷纠纷、买卖合同纠纷）",',
      '  "groupId": "",',
      '  "parties": [{"name":"姓名或名称","role":"原告|被告|第三人|上诉人|被上诉人|原审原告|原审被告","type":"自然人|法人|其他"}],',
      '  "claims": [{"id":"Q1","claimant":"","respondent":"","text":"诉请内容概括（含本诉、反诉、上诉请求，逐项列出）","amount":"金额原文或空","matter":"标的词（借款/货款/违约金/合同效力等）","claimType":"给付|确认|形成|反诉|上诉","basis":"请求权基础或事实理由概括","proceduralStage":"一审本诉|反诉|二审|再审","outcome":"支持|部分支持|不支持|","outcomeReason":"裁判理由概括","outcomeQuote":"支持该诉请的判项原文短句","page":1}],',
      '  "legalDates": {"contractDate":"YYYY-MM-DD或空","factDate":"","filingDate":"","judgmentDate":""}',
      '}',
      '规则：',
      '1. claims 必须覆盖全部诉请（包括反诉请求、上诉请求、多项金钱/非金钱请求）；每一项单列，不要把多项诉请合并成一条。“部分支持”必须如实标出（如判令支付部分本金、驳回其余诉请、仅支持部分利息）。',
      '2. quote/outcomeQuote 必须逐字摘自原文对应页（8~120 字，不得改写或拼接）；找不到就留空并把 page 填 0。',
      '3. 日期只记录原文明确写出的日期（格式 YYYY-MM-DD 或 YYYY-MM）；立案件受理日期看“于XXXX年XX月XX日立案/受理”，裁判日期看落款，合同日期看合同/借条。没有就填 ""，禁止推算。',
      '4. parties 列出所有当事人姓名/名称（与原文一致）；groupId 可留空。',
      '5. 只输出 JSON。',
      '',
      '【裁判文书原文】',
      annotatedDoc,
    ].join('\n')
  }

  function buildFactsPrompt(params) {
    const claim = params.claim
    const skeleton = params.skeleton
    const norms = params.norms || []
    const normLines = norms.slice(0, 12).map(function (n) {
      return '- ' + (n.normId || n.id) + ' ' + n.citation + '（' + (n.applicabilityLabel || '') + '）：' + String(n.text || '').slice(0, 110)
    })
    const partyLine = (skeleton.parties || []).map(function (p) { return p.name + (p.role ? '（' + p.role + '）' : '') }).join('；')
    const claimsLine = (skeleton.claims || []).map(function (c) {
      return c.id + '：' + c.claimant + '→' + c.respondent + ' ' + c.text + '（标的：' + (c.matter || '') + '；结果：' + (c.outcome || '未载明') + '）'
    }).join('\n')
    const dates = skeleton.legalDates || {}
    return [
      '【任务】围绕当前诉请，从【案件材料】中抽取三类条目：实体权利义务（obligations）、诉讼攻防主张（facts）、法院查明要点（courtFindings）。',
      '【八位置 kind 定义】',
      '- occurAssert：权利发生主张（主张请求权已发生，如“被告借款未还，应偿还”）',
      '- denyFact：事实否认（不认可对方主张的要件事实，如“未收到借款”“不存在借贷关系”）',
      '- formation：形成变动（解除/撤销/抵销通知/追认等形成行为）',
      '- remedyClaim：救济请求（违约金、利息、赔偿损失、恢复原状等）',
      '- barrierDef：权利障碍抗辩（合同无效、未生效、无/限制行为能力、无权代理未追认等）',
      '- extinctDef：权利消灭抗辩（已清偿、抵销、免除、混同、提存）',
      '- barDef：权利阻止抗辩（诉讼时效届满、同时履行/先履行/不安/先诉抗辩权）',
      '- rebuttal：再抗辩（针对抗辩的回应，如时效中断、已提供担保、未过保证期间）',
      '【当事人】' + partyLine,
      '【案件基本信息】案号：' + (skeleton.caseNumber || '未知') + '；法院：' + (skeleton.court || '未知') + '；案由：' + (skeleton.causeOfAction || '') + '；日期：合同/事实 ' + (dates.factDate || dates.contractDate || '未载明') + '，受理 ' + (dates.filingDate || '未载明') + '，裁判 ' + (dates.judgmentDate || '未载明'),
      '【全部诉请】',
      claimsLine,
      '【当前诉请】' + claim.id + '：' + claim.claimant + '→' + claim.respondent + '；' + claim.text + '；标的：' + (claim.matter || '') + '；裁判结果：' + (claim.outcome || '未载明') + (claim.outcomeReason ? '（' + claim.outcomeReason + '）' : ''),
      '【可适用规范（本地知识库检索，normBasis 只能填下列 normId 或原文明确引用的“《法律名》第X条”）】',
      normLines.length ? normLines.join('\n') : '（无检索结果；仅有原文明确引用时才填写 normBasis）',
      '【输出 JSON 结构】',
      '{',
      '  "claimId": "' + claim.id + '",',
      '  "obligations": [{"debtor":"债务人","creditor":"债权人","obligorType":"主债务人|保证人|其他","obligationType":"给付金钱|交付标的物|返还财产|提供劳务|不作为|其他","matter":"标的词","content":"义务内容","amount":"金额数字或空","dueDate":"YYYY-MM-DD或空","sourceType":"合同|法定|裁判","sourceBasis":"依据（合同条款/法条）","status":"存续|已履行|部分履行|争议中|已消灭|不明","guaranteeType":"","liabilityShare":"","normBasis":["normId或法条"],"quote":"逐字原文","page":1}],',
      '  "facts": [{"holder":"提出方","counterparty":"相对方","kind":"八位置之一","matter":"争点事项短语","priority":"主位|备位|独立|","modality":"正式主张|假设性备位|转述对方|法院认定","event":"","claimId":"' + claim.id + '","proceduralStage":"一审本诉|反诉|二审|再审","defenseFailureType":"","remedy":"","courtView":"支持|部分支持|不支持|法院未回应|","courtQuote":"法院对该主张的评判原文","courtPage":1,"normBasis":["normId或法条"],"quote":"逐字原文","page":1}],',
      '  "courtFindings": [{"text":"法院查明的关键事实","quote":"逐字原文","page":1}]',
      '}',
      '【硬规则（违反即作废）】',
      '1. 每条 fact/obligation 必须带 quote（10~150 字，逐字摘自【案件材料】对应页，不得改写、不得用省略号拼接）和 page（对应〔第N页〕）。没有原文支撑的条目一律不要输出。',
      '2. holder 与 counterparty 必须是【当事人】中列明的主体名称；holder 是提出该主张/抗辩的一方（原告提出请求、被告提出否认/抗辩）。同一事实方向不要写反。',
      '3. matter 用简短争点词（如 借款、货款、违约金、合同效力、诉讼时效、保证责任）；对同一争议，原告的请求、被告的否认与抗辩必须使用完全相同的 matter。',
      '4. “退一步而言/即便/即使/如法院认定/假设……成立”等假设性防御表述：priority 填“备位”，modality 填“假设性备位”，event 可留空（系统会按备位抗辩归类）。同一主体先主位否认、后备位抗辩是合法的，应分别输出两条。',
      '5. 被告转述原告主张（“原告主张……但被告认为……”）不是被告的自认：holder 仍为原告，modality 填“转述对方”。',
      '6. courtView 只能填“支持/部分支持/不支持/法院未回应/空”：非空时 courtQuote 必须逐字摘自“本院认为”或裁判主文，且 courtPage 为对应页；裁判明确表示不予审查/未予理会的写“法院未回应”；文中未见法院对该主张表态的留空（不要写成“法院未回应”）。',
      '7. 对法院“不支持”的抗辩，defenseFailureType 按法院说理填“举证不能”（证据不足/未举证）或“法律上不构成抗辩”（不符合要件/于法无据），说不出就留空。',
      '8. obligations 只记录当事人之间真实存在的债权债务/给付义务（例如借款合同项下借款人的还款义务、出卖人的交货义务、保证人的保证责任），不要把诉讼中的主张义务写成已确定义务；status 写“争议中”用于尚在争讼中的义务。',
      '9. 只输出 JSON，不要输出任何说明。',
      '',
      '【案件材料（按页标注）】',
      params.context,
    ].join('\n')
  }

  function buildCriticPrompt(params) {
    const compactFacts = (params.facts || []).map(function (f) {
      return [f.id, f.holder + '→' + f.counterparty, f.kind, f.matter, f.priority || '-', f.courtView || '-', f.quote || ''].join(' | ')
    }).join('\n')
    const compactClaims = (params.claims || []).map(function (c) { return [c.id, c.claimant + '→' + c.respondent, c.text, c.matter, c.outcome || '未载明'].join(' | ') }).join('\n')
    const issues = (params.criticIssues || []).map(function (i) { return '- [' + i.type + '/' + i.severity + '] ' + i.message }).join('\n')
    return [
      '【任务】复核以下从裁判文书抽取的结构化数据，找出错误、遗漏与口径混淆。',
      '重点检查：',
      '1. 漏掉的诉请（尤其反诉、上诉请求、利息/违约金等从属请求）或漏掉的抗辩；',
      '2. 把被告“转述原告主张”误当作被告自认/主张（holder 写反）；',
      '3. 把“原告主张/诉称”误当作“法院查明/认定”；',
      '4. 法院“部分支持”被误标为“支持”或“不支持”；',
      '5. 法院态度（courtView）与判项/说理矛盾，或“法院未回应”与“未识别”混用；',
      '6. 备位抗辩未标 priority=备位，或主位否认与备位抗辩被合并；',
      '7. 引用法条与案件时间点不符（如民法典施行前事实却只引民法典、2021年前受理却引2020第二次修正的民间借贷解释条号）；',
      '8. 要件事实（尤其是借款交付、合同成立、付款期限、诉讼时效）检视明显遗漏或误判。',
      '【诉请】',
      compactClaims || '（无）',
      '【已入库攻防条目】',
      compactFacts || '（无）',
      '【确定性规则已报问题】',
      issues || '（无）',
      '【输出 JSON】{"issues":[{"type":"missing-claim|holder-reversed|claim-as-found|partial-support|unrelated-courtview|priority|norm-time|element|other","severity":"high|medium|low","message":"具体问题与依据","relatedIds":["Q1","F2"]}]}',
      '只输出 JSON；没有发现问题就输出 {"issues":[]}。不要重复【确定性规则已报问题】中已有的同一问题。',
    ].join('\n')
  }

  // ===================== 要件树检视（确定性） =====================
  const KIND_ELEMENT_RE = {
    occurAssert: /权利发生/, formation: /形成变动|形成/, remedyClaim: /救济/,
    barrierDef: /权利障碍|障碍/, extinctDef: /权利消灭|消灭/, barDef: /权利阻止|阻止/,
    denyFact: /权利发生/, rebuttal: /权利阻止|权利消灭|权利发生|障碍/,
  }
  const DEF_KINDS = { denyFact: 1, barrierDef: 1, extinctDef: 1, barDef: 1, rebuttal: 1 }
  const CLAIM_KINDS = { occurAssert: 1, formation: 1, remedyClaim: 1 }
  const STATUS_LABEL = {
    missing: '未见主张/未覆盖', claimed: '已主张·未见法院明确回应', contested: '存在攻防争点',
    established: '法院支持', partiallyEstablished: '部分支持', failed: '未获支持',
    notRaised: '抗辩未提出/未识别', defenseRaised: '抗辩已提出·法院未表态', defenseUpheld: '抗辩成立',
    defenseRejected: '抗辩不成立', defensePartial: '抗辩部分成立',
  }

  function scoreFactToElement(f, el) {
    const hay = [f.matter, f.quote, f.event, f.note, f.cnCategory, f.remedy].join(' ')
    let s = 0
    ;(el.keywords || []).forEach(function (k) { if (k && hay.indexOf(k) >= 0) s += 3 })
    const re = KIND_ELEMENT_RE[f.kind]
    const side = String(el.side || '')
    if (re && re.test(side)) s += 2
    else if (re) s -= 2
    if (el.name && f.matter && el.name.indexOf(f.matter) >= 0) s += 2
    return s
  }

  function buildReasoningReport(input) {
    const data = input || {}
    const facts = data.facts || []
    const claims = data.claims || []
    const legalDates = data.legalDates || {}
    const kbi = kb()
    const basisType = kbi ? kbi.detectBasisType([data.causeOfAction || '', claims.map(function (c) { return c.text }).join(' ')].join(' ')) : 'contract-general'
    const template = kbi ? kbi.getTemplateForType(basisType) : { label: '通用检视', basisLabel: '', elements: [] }
    const elements = template.elements || []
    const normById = {}
    if (kbi && kbi.NORMS) kbi.NORMS.forEach(function (n) { normById[n.id] = n })
    const normCite = function (id) { const n = normById[id]; return n ? n.citation : id }

    const claimReviews = claims.map(function (claim) {
      const pool = facts.filter(function (f) { return !f.claimId || f.claimId === claim.id })
      const assign = {}
      elements.forEach(function (el) { assign[el.id] = [] })
      const unassigned = []
      pool.forEach(function (f) {
        let bestId = '', bestScore = 0
        elements.forEach(function (el) {
          const sc = scoreFactToElement(f, el)
          if (sc > bestScore) { bestScore = sc; bestId = el.id }
        })
        if (bestId && bestScore >= 2) assign[bestId].push(f)
        else unassigned.push(f)
      })
      const reviewed = elements.map(function (el) {
        const attached = assign[el.id] || []
        const claimantFacts = attached.filter(function (f) { return CLAIM_KINDS[f.kind] })
        const defenseFacts = attached.filter(function (f) { return DEF_KINDS[f.kind] })
        const isDefEl = /抗辩|障碍|消灭|阻止|减责|免责/.test(String(el.side || ''))
        let status = 'missing'
        if (isDefEl) {
          if (!defenseFacts.length) status = 'notRaised'
          else {
            const groups = defenseFacts.map(function (f) { return courtGroup(f.courtView) })
            if (groups.indexOf('supported') >= 0) status = 'defenseUpheld'
            else if (groups.indexOf('partial') >= 0) status = 'defensePartial'
            else if (groups.indexOf('rejected') >= 0) status = 'defenseRejected'
            else status = 'defenseRaised'
          }
        } else if (!claimantFacts.length && !defenseFacts.length) {
          status = 'missing'
        } else if (defenseFacts.length) {
          status = 'contested'
        } else {
          const groups = claimantFacts.map(function (f) { return courtGroup(f.courtView) })
          if (groups.indexOf('supported') >= 0) status = 'established'
          else if (groups.indexOf('partial') >= 0) status = 'partiallyEstablished'
          else if (groups.length && groups.every(function (g) { return g === 'rejected' })) status = 'failed'
          else status = 'claimed'
        }
        const failureTypes = defenseFacts.map(function (f) { return f.defenseFailureType }).filter(Boolean)
        const parts = []
        if (claimantFacts.length) parts.push('主张方：' + claimantFacts.map(function (f) { return f.id + '（' + f.holder + KIND_ZH[f.kind] + '·' + f.matter + '）' }).join('、'))
        if (defenseFacts.length) parts.push('防御方：' + defenseFacts.map(function (f) { return f.id + '（' + f.holder + KIND_ZH[f.kind] + (f.priority === '备位' ? '·备位' : '') + '·' + f.matter + '）' }).join('、'))
        if (!parts.length) parts.push('未见与该要件对应的主张或抗辩条目')
        if (failureTypes.length) parts.push('法院指出的抗辩失败原因：' + failureTypes.join('、'))
        parts.push('结论：' + STATUS_LABEL[status] + '。' + '举证责任：' + (el.burdenParty || '—') + '。')
        return {
          elementId: el.id, name: el.name, side: el.side, requirement: el.requirement, burdenParty: el.burdenParty,
          status: status, statusLabel: STATUS_LABEL[status],
          matchedFactIds: claimantFacts.map(function (f) { return f.id }),
          matchedDefenseIds: defenseFacts.map(function (f) { return f.id }),
          failureType: failureTypes[0] || '',
          analysis: parts.join('；'),
          normIds: (el.normIds || []).slice(),
          normCitations: (el.normIds || []).map(normCite),
        }
      })
      const missing = reviewed.filter(function (e) { return e.status === 'missing' || e.status === 'notRaised' })
      const contested = reviewed.filter(function (e) { return e.status === 'contested' || /^defense/.test(e.status) })
      const established = reviewed.filter(function (e) { return e.status === 'established' || e.status === 'partiallyEstablished' })
      let overall = '要素基本齐全'
      if (!claim.text || /未提取到明确诉请/.test(claim.text)) overall = '诉请缺失，无法检视'
      else if (missing.length && !contested.length && !established.length) overall = '要件事实覆盖不足'
      else if (contested.length) overall = '存在要件事实攻防争点'
      else if (missing.length) overall = '部分要件未见对应主张'
      else if (established.length) overall = '主要要件获法院支持'
      else overall = '已主张，法院态度待核'
      return {
        claimId: claim.id, claimText: claim.text, claimant: claim.claimant, respondent: claim.respondent,
        templateId: basisType, templateLabel: template.label, basisLabel: template.basisLabel,
        outcome: claim.outcome || '', overall: overall, elements: reviewed, unassignedFactIds: unassigned.map(function (f) { return f.id }),
        summary: { total: reviewed.length, established: established.length, contested: contested.length, missing: missing.length, defenseRaised: reviewed.filter(function (e) { return /^defense|notRaised/.test(e.status) }).length },
      }
    })

    const query = [data.causeOfAction || '', claims.map(function (c) { return c.text + ' ' + (c.matter || '') }).join(' '), facts.map(function (f) { return f.matter }).join(' ')].join(' ')
    let retrievedNorms = []
    if (kbi && typeof kbi.searchNorms === 'function') {
      const opts = Object.assign({}, legalDates, { causeOfAction: data.causeOfAction || '', topK: 14 })
      retrievedNorms = kbi.searchNorms(query, opts).map(function (n) {
        return {
          normId: n.normId, citation: n.citation, law: n.law, article: n.article, docNumber: n.docNumber, version: n.version,
          effectiveFrom: n.effectiveFrom, effectiveTo: n.effectiveTo, excerpt: n.excerpt,
          applicability: n.applicability, applicabilityLabel: n.applicabilityLabel, applicabilityNote: n.applicabilityNote,
          text: String(n.text || '').slice(0, 220),
        }
      })
    }
    return {
      generatedAt: nowISO(), templateId: basisType, templateLabel: template.label, basisLabel: template.basisLabel,
      legalDates: legalDates, claimReviews: claimReviews, retrievedNorms: retrievedNorms,
      elementTemplates: kbi ? Object.keys(kbi.ELEMENT_TEMPLATES || {}) : [],
      method: '确定性关键词匹配：按要件模板 keywords 与八位置类型将已核验条目归入要件；仅作研究辅助，须人工复核。',
    }
  }

  // ===================== Critic（确定性规则） =====================
  function runDeterministicCritic(input) {
    const data = input || {}
    const facts = data.facts || []
    const obligations = data.obligations || []
    const claims = data.claims || []
    const legalDates = data.legalDates || {}
    const issues = []
    const push = function (type, severity, message, relatedIds) {
      issues.push({ type: type, severity: severity, message: message, relatedIds: relatedIds || [], source: 'deterministic' })
    }
    const kbi = data.kb || kb()
    if (kbi && typeof kbi.parseLegalCitations === 'function') {
      const refs = []
      const collect = function (owner, val) {
        if (!val) return
        const arr = Array.isArray(val) ? val : String(val).split(/[；;、|]/)
        arr.forEach(function (x) { if (clean(x)) refs.push({ owner: owner, raw: clean(x) }) })
      }
      facts.forEach(function (f) { collect(f.id, f.normBasis); collect(f.id, f.citation) })
      obligations.forEach(function (o) { collect(o.id, o.normBasis); collect(o.id, o.citation) })
      const seenRef = {}
      refs.forEach(function (r) {
        const sig = r.owner + '@' + r.raw
        if (seenRef[sig]) return
        seenRef[sig] = true
        const isNormId = /^(?:civil|mj-current|mj-first|guar-interp|contract-interp|time-interp|contract-old|cpl)-/.test(r.raw)
        if (isNormId) {
          const norm = (kbi.NORMS || []).find(function (n) { return n.id === r.raw })
          if (!norm) { push('norm-unverified', 'medium', r.owner + ' 引用的规范标识 ' + r.raw + ' 不在本地知识库中，请人工核对。', [r.owner]); return }
          const tc = kbi.checkNormTime(norm, legalDates)
          if (tc.applicability === 'inapplicable') push('norm-time', 'high', r.owner + ' 引用的「' + norm.citation + '」按本案日期判断不适用：' + tc.applicabilityNote, [r.owner])
          else if (tc.applicability === 'unknown_date') push('norm-time-unknown', 'low', r.owner + ' 引用的「' + norm.citation + '」缺少判断时点所需的日期（' + tc.applicabilityNote.slice(0, 80) + '）。', [r.owner])
          else if (tc.applicability === 'conditional') push('norm-time-conditional', 'low', r.owner + ' 引用的「' + norm.citation + '」为有条件适用：' + tc.applicabilityNote, [r.owner])
          return
        }
        let parsed = []
        try { parsed = kbi.parseLegalCitations(r.raw, legalDates) || [] } catch (e) { parsed = [] }
        if (!parsed.length) { push('norm-unverified', 'low', r.owner + ' 的规范依据“' + r.raw + '”无法解析为具体法条，请核对。', [r.owner]); return }
        parsed.forEach(function (pr) {
          if (pr.timeStatus === 'inapplicable') push('norm-time', 'high', r.owner + ' 引用的' + pr.raw + '按本案日期判断不适用：' + (pr.timeNote || ''), [r.owner])
          else if (pr.timeStatus === 'unknown_date') push('norm-time-unknown', 'low', r.owner + ' 引用的' + pr.raw + '缺少时点判断所需日期：' + (pr.timeNote || ''), [r.owner])
          else if (pr.timeStatus === 'not_in_local_kb') push('norm-unverified', 'low', r.owner + ' 引用的' + pr.raw + '未收录于本地知识库，请人工核对条文内容。', [r.owner])
        })
      })
    }
    facts.forEach(function (f) {
      if (f.courtView && !f.courtQuote) push('courtview-without-quote', 'high', f.id + ' 标注法院态度“' + f.courtView + '”但缺少说理/判项原文引文，须人工核对或清除该态度。', [f.id])
      if (f.courtView && COURT_VIEWS.indexOf(f.courtView) < 0) push('courtview-value', 'medium', f.id + ' 的法院态度取值“' + f.courtView + '”不在标准口径内。', [f.id])
      if (f.priority === '备位' && !f.modality) push('priority-modality-missing', 'low', f.id + ' 标为备位抗辩但未注明模态（建议标为“假设性备位”）。', [f.id])
    })
    claims.forEach(function (c) {
      if (!c.outcome) push('claim-outcome-missing', 'medium', '诉请 ' + c.id + '（' + String(c.text || '').slice(0, 30) + '）未能识别裁判结果，请核对判项，特别留意“部分支持”的情形。', [c.id])
    })
    const defNoView = facts.filter(function (f) { return DEF_KINDS[f.kind] && !f.courtView })
    if (defNoView.length) push('defense-courtview-missing', 'low', '有 ' + defNoView.length + ' 条防御性主张未见明确的法院态度；统计“抗辩采纳率”时请区分“法院未回应”“未见论述”两个口径。', defNoView.map(function (f) { return f.id }))
    // 要件缺失提示
    ;((data.reasoning && data.reasoning.claimReviews) || []).forEach(function (cr) {
      ;(cr.elements || []).forEach(function (el) {
        if (el.status === 'missing') push('element-missing', 'medium', '诉请 ' + cr.claimId + ' 的要件「' + el.name + '」未见对应的主张或抗辩条目，请核对是否遗漏抽取。', [cr.claimId])
      })
    })
    const seenMsg = {}
    return issues.filter(function (i) { const k = i.type + '|' + i.relatedIds.join(',') + '|' + i.message; if (seenMsg[k]) return false; seenMsg[k] = true; return true })
  }

  // ===================== 主流程 =====================
  function normalizeFactFromModel(raw, claimId) {
    const f = raw && typeof raw === 'object' ? raw : {}
    return {
      holder: clean(f.holder), counterparty: clean(f.counterparty), kind: clean(f.kind), matter: clean(f.matter),
      priority: /备位|预备/.test(clean(f.priority)) ? '备位' : (/主位|本位/.test(clean(f.priority)) ? '主位' : (/独立/.test(clean(f.priority)) ? '独立' : '')),
      modality: clean(f.modality), event: clean(f.event), claimId: clean(f.claimId) || claimId || '',
      proceduralStage: clean(f.proceduralStage) || '一审本诉', defenseFailureType: clean(f.defenseFailureType),
      remedy: clean(f.remedy), courtView: clean(f.courtView), courtQuote: clean(f.courtQuote), courtPage: num(f.courtPage),
      normBasis: Array.isArray(f.normBasis) ? f.normBasis.map(clean).filter(Boolean) : (clean(f.normBasis) ? [clean(f.normBasis)] : []),
      quote: clean(f.quote), page: num(f.page), note: clean(f.note),
    }
  }
  function normalizeObligationFromModel(raw, claimId) {
    const o = raw && typeof raw === 'object' ? raw : {}
    return {
      debtor: clean(o.debtor), creditor: clean(o.creditor), obligorType: clean(o.obligorType) || '主债务人',
      obligationType: clean(o.obligationType) || '给付金钱', matter: clean(o.matter), content: clean(o.content),
      amount: o.amount == null ? '' : clean(String(o.amount)), dueDate: normalizeDate(o.dueDate),
      sourceType: clean(o.sourceType) || '合同', sourceBasis: clean(o.sourceBasis), status: clean(o.status) || '存续',
      guaranteeType: clean(o.guaranteeType), liabilityShare: clean(o.liabilityShare),
      normBasis: Array.isArray(o.normBasis) ? o.normBasis.map(clean).filter(Boolean) : (clean(o.normBasis) ? [clean(o.normBasis)] : []),
      quote: clean(o.quote), page: num(o.page), claimId: claimId || '',
    }
  }

  /**
   * @param {object} input { documentText, pageRanges, fileName, callLLM({stage,system,prompt,signal,temperature})=>Promise<string>, options, onProgress, signal }
   * options: { model, contextBudget, maxDocChars, maxClaims, critic (bool 默认 true), llmCritic (bool 默认 true), maxFindings }
   */
  async function runDeepAnalysis(input) {
    const opts = input.options || {}
    const doc = String(input.documentText || '')
    if (!doc.trim()) throw new Error('缺少裁判文书原文，无法进行深度解析。')
    if (typeof input.callLLM !== 'function') throw new Error('未配置模型调用函数 callLLM。')
    const pageRanges = Array.isArray(input.pageRanges) && input.pageRanges.length ? input.pageRanges : [{ page: 1, start: 0, end: doc.length }]
    const progress = function (p) { if (typeof input.onProgress === 'function') { try { input.onProgress(p) } catch (e) { /* ignore */ } } }
    const audit = { promptVersion: PROMPT_VERSION, schemaVersion: SCHEMA_VERSION, model: clean(opts.model), createdAt: nowISO(), calls: [], warnings: [] }
    const warn = function (m) { audit.warnings.push(m) }

    const call = async function (stage, system, prompt, label) {
      if (input.signal && input.signal.aborted) throw new Error('已取消深度解析。')
      const t0 = Date.now()
      const raw = await input.callLLM({ stage: stage, system: system, prompt: prompt, signal: input.signal, temperature: 0 })
      const text = String(raw == null ? '' : raw)
      audit.calls.push({ stage: stage, label: label || '', system: system, prompt: prompt, raw: text, ms: Date.now() - t0 })
      return text
    }

    // ---------- Pass 1：骨架 ----------
    progress({ phase: 'skeleton', percent: 8, message: '第一遍：识别案号、当事人、诉请与关键日期' })
    const annotated = annotatePageBreaks(doc, pageRanges)
    const maxDoc = Math.max(6000, num(opts.maxDocChars) || 56000)
    const docForSkeleton = annotated.length > maxDoc ? annotated.slice(0, maxDoc) + '\n……（后文过长已截断）' : annotated
    const skRaw = await call('skeleton', SKELETON_SYSTEM, buildSkeletonPrompt(docForSkeleton), 'skeleton')
    const skJson = extractJsonObject(skRaw)
    if (!skJson || typeof skJson !== 'object') throw new Error('模型第一遍输出不是有效 JSON，无法继续。原始输出前 200 字：' + skRaw.slice(0, 200))
    const skeleton = normalizeSkeleton(skJson, doc, input.fileName)
    if (skeleton.parties.length < 2) throw new Error('未能识别至少两名当事人（模型返回：' + skeleton.parties.map(function (p) { return p.name }).join('、') + '），无法建立攻防矩阵。请检查文书是否完整。')
    const partyNames = skeleton.parties.map(function (p) { return p.name })
    const partySet = {}
    partyNames.forEach(function (n) { partySet[n] = true })
    progress({ phase: 'skeleton-done', percent: 22, message: '已识别 ' + skeleton.claims.length + ' 项诉请、' + skeleton.parties.length + ' 名当事人' })

    // ---------- Pass 2：按诉请抽取 ----------
    const allClaims = skeleton.claims
    const maxClaims = Math.max(1, num(opts.maxClaims) || 8)
    const claimsToRun = allClaims.slice(0, maxClaims)
    if (allClaims.length > claimsToRun.length) warn('诉请超过单次上限 ' + maxClaims + ' 项，后 ' + (allClaims.length - claimsToRun.length) + ' 项未进入逐项抽取，请分批处理或人工补录。')
    const verifiedFacts = []
    const verifiedObligations = []
    const pendingReview = []
    const findings = []
    const kbi = kb()
    const segs = segmentSections(doc)
    const sectionLabelZh = function (sec) {
      if (sec === 'reasoning') return '本院认为'
      if (sec === 'dispositive') return '裁判主文'
      if (sec === 'facts') return '法院查明'
      if (sec === 'claim') return '诉称'
      if (sec === 'defense') return '辩称'
      return ''
    }
    const factKey = function (f) { return [f.holder, f.counterparty, f.kind, clean(f.matter).toLowerCase(), f.event || ''].join('|') }
    const seenFactKeys = {}
    const MAX_FINDINGS = Math.max(0, num(opts.maxFindings) || 12)

    for (let ci = 0; ci < claimsToRun.length; ci++) {
      const claim = claimsToRun[ci]
      if (input.signal && input.signal.aborted) throw new Error('已取消深度解析。')
      progress({ phase: 'facts', percent: 25 + Math.round((ci / claimsToRun.length) * 50), message: '第二遍（' + (ci + 1) + '/' + claimsToRun.length + '）：抽取诉请 ' + claim.id + ' 的攻防与义务' })
      const ctx = buildClaimContext(doc, pageRanges, claim, skeleton, { budget: num(opts.contextBudget) || 16000 })
      let norms = []
      if (kbi && typeof kbi.searchNorms === 'function') {
        const q = [skeleton.causeOfAction, claim.text, claim.matter, claim.basis].join(' ')
        norms = kbi.searchNorms(q, Object.assign({}, skeleton.legalDates, { causeOfAction: skeleton.causeOfAction, topK: 12 }))
      }
      const prompt = buildFactsPrompt({ claim: claim, skeleton: skeleton, norms: norms, context: ctx.text })
      const raw = await call('facts', FACTS_SYSTEM, prompt, claim.id)
      const parsed = extractJsonObject(raw)
      if (!parsed || typeof parsed !== 'object') { warn('诉请 ' + claim.id + ' 的抽取输出不是有效 JSON，已跳过。原始输出前 160 字：' + raw.slice(0, 160)); continue }

      const rawFacts = Array.isArray(parsed.facts) ? parsed.facts : []
      rawFacts.forEach(function (rf) {
        const item = normalizeFactFromModel(rf, claim.id)
        const why = []
        if (!item.holder || !partySet[item.holder]) why.push('holder“' + item.holder + '”不在当事人列表')
        if (!item.counterparty || !partySet[item.counterparty]) why.push('counterparty“' + item.counterparty + '”不在当事人列表')
        if (item.holder && item.holder === item.counterparty) why.push('holder 与 counterparty 相同')
        if (ORDER.indexOf(item.kind) < 0) why.push('kind 取值非法：' + (item.kind || '(空)'))
        if (!item.matter) why.push('matter 为空')
        const vq = verifyQuoteInDocument(doc, pageRanges, item.quote, item.page)
        if (!vq.ok) why.push('引文校验失败：' + vq.reason)
        if (why.length) {
          pendingReview.push({ type: 'fact', claimId: claim.id, reason: why.join('；'), item: item, raw: rf, quoteCheck: vq })
          return
        }
        // 法院态度：必须带可核验的说理/判项引文，且位于“本院认为/裁判主文”段；否则整条进入待人工确认队列（不静默降级）
        let courtView = item.courtView
        let courtFail = ''
        if (courtView) {
          if (COURT_VIEWS.indexOf(courtView) < 0) {
            courtFail = '法院态度取值“' + courtView + '”不在标准口径（支持/部分支持/不支持/法院未回应/空）'
          } else {
            const cq = verifyQuoteInDocument(doc, pageRanges, item.courtQuote, item.courtPage)
            const csec = cq.ok ? sectionAtPos(segs, cq.spanStart) : ''
            if (!cq.ok) courtFail = '法院态度引文校验失败：' + cq.reason
            else if (csec !== 'reasoning' && csec !== 'dispositive') courtFail = '法院态度引文位于“' + (SECTION_LABEL[csec] || csec) + '”段而非本院认为/裁判主文段'
            else { item.courtQuote = cq.quote; item.courtPage = cq.page }
          }
        }
        if (courtFail) {
          pendingReview.push({ type: 'fact', claimId: claim.id, reason: courtFail + '（整条待人工确认）', item: item, raw: rf, quoteCheck: vq })
          return
        }
        const key = factKey(item)
        if (seenFactKeys[key]) { warn('剔除重复条目：' + [item.holder, item.kind, item.matter].join(' / ')); return }
        seenFactKeys[key] = true
        const sec = sectionAtPos(segs, vq.spanStart)
        const fact = {
          id: 'F' + (verifiedFacts.length + 1),
          holder: item.holder, counterparty: item.counterparty, kind: item.kind, matter: item.matter,
          priority: item.priority, event: item.event || (item.priority === '备位' ? '备位抗辩' : item.priority === '主位' ? '主位抗辩' : ''),
          modality: item.modality || (item.priority === '备位' ? '假设性备位' : ''),
          claimId: item.claimId || claim.id, proceduralStage: item.proceduralStage,
          defenseFailureType: item.defenseFailureType, remedy: item.remedy,
          courtView: courtView, courtQuote: courtView ? item.courtQuote : '', courtPage: courtView ? item.courtPage : 0,
          section: sectionLabelZh(sec), normBasis: item.normBasis, citation: item.normBasis.join('、'),
          quote: vq.quote, page: vq.page, spanStart: vq.spanStart, spanEnd: vq.spanEnd,
          verification: vq.verification, annotationStatus: '机器初稿',
          note: [item.note, vq.pageCorrected ? '页码已由第' + vq.rawPage + '页校正为第' + vq.page + '页' : ''].filter(Boolean).join('；'),
          source: vq.quote, cnCategory: KIND_ZH[item.kind] || '',
        }
        verifiedFacts.push(fact)
      })

      const rawObs = Array.isArray(parsed.obligations) ? parsed.obligations : []
      rawObs.forEach(function (ro) {
        const item = normalizeObligationFromModel(ro, claim.id)
        const why = []
        if (!item.debtor || !partySet[item.debtor]) why.push('debtor“' + item.debtor + '”不在当事人列表')
        if (!item.creditor || !partySet[item.creditor]) why.push('creditor“' + item.creditor + '”不在当事人列表')
        if (item.debtor && item.debtor === item.creditor) why.push('债务人与债权人相同')
        if (!item.content) why.push('content 为空')
        const vq = verifyQuoteInDocument(doc, pageRanges, item.quote, item.page)
        if (!vq.ok) why.push('引文校验失败：' + vq.reason)
        if (why.length) {
          pendingReview.push({ type: 'obligation', claimId: claim.id, reason: why.join('；'), item: item, raw: ro, quoteCheck: vq })
          return
        }
        const sec = sectionAtPos(segs, vq.spanStart)
        verifiedObligations.push({
          id: 'O' + (verifiedObligations.length + 1), claimId: item.claimId || claim.id,
          matter: item.matter || item.content.slice(0, 16), debtor: item.debtor, creditor: item.creditor,
          obligorType: item.obligorType, obligationType: item.obligationType, content: item.content, amount: item.amount,
          dueDate: item.dueDate, sourceType: item.sourceType, sourceBasis: item.sourceBasis, status: item.status,
          guaranteeType: item.guaranteeType, liabilityShare: item.liabilityShare,
          normBasis: item.normBasis, citation: item.normBasis.join('、'),
          quote: vq.quote, page: vq.page, spanStart: vq.spanStart, spanEnd: vq.spanEnd,
          verification: vq.verification, annotationStatus: '机器初稿', section: sectionLabelZh(sec),
          note: vq.pageCorrected ? '页码已由第' + vq.rawPage + '页校正为第' + vq.page + '页' : '',
          source: vq.quote,
        })
      })

      const rawFindings = Array.isArray(parsed.courtFindings) ? parsed.courtFindings : []
      rawFindings.forEach(function (rf) {
        if (!rf || typeof rf !== 'object' || !clean(rf.text)) return
        if (findings.length >= MAX_FINDINGS) return
        const vq = verifyQuoteInDocument(doc, pageRanges, clean(rf.quote), num(rf.page))
        if (!vq.ok) return
        findings.push({ id: 'CF' + (findings.length + 1), text: clean(rf.text), quote: vq.quote, page: vq.page, spanStart: vq.spanStart, spanEnd: vq.spanEnd, claimId: claim.id, verification: vq.verification })
      })
    }

    // 诉请自带引文校验（不影响入正式库，只影响标注）
    skeleton.claims.forEach(function (c) {
      if (c.quote) {
        const vq = verifyQuoteInDocument(doc, pageRanges, c.quote, c.page)
        if (vq.ok) { c.quote = vq.quote; c.page = vq.page; c.verification = vq.verification } else { c.verification = 'unverified'; c.page = 0 }
      }
      if (c.outcomeQuote) {
        const vq = verifyQuoteInDocument(doc, pageRanges, c.outcomeQuote, c.page)
        if (vq.ok) { c.outcomeQuote = vq.quote } else { c.outcomeQuote = '' }
      }
    })

    // ---------- 确定性要件检视 ----------
    progress({ phase: 'reasoning', percent: 80, message: '检视要件事实与可适用规范时点' })
    const reasoning = buildReasoningReport({
      causeOfAction: skeleton.causeOfAction, claims: skeleton.claims, facts: verifiedFacts,
      obligations: verifiedObligations, legalDates: skeleton.legalDates,
    })

    // ---------- Critic ----------
    let criticFindings = runDeterministicCritic({
      facts: verifiedFacts, obligations: verifiedObligations, claims: skeleton.claims,
      legalDates: skeleton.legalDates, reasoning: reasoning,
    })
    if (opts.critic !== false && opts.llmCritic !== false) {
      try {
        progress({ phase: 'critic', percent: 88, message: '第三遍：复核抽取结果（Critic）' })
        const rawCritic = await call('critic', CRITIC_SYSTEM, buildCriticPrompt({ claims: skeleton.claims, facts: verifiedFacts, criticIssues: criticFindings }), 'critic')
        const cj = extractJsonObject(rawCritic)
        const llmIssues = cj && Array.isArray(cj.issues) ? cj.issues : []
        const seenC = {}
        criticFindings.forEach(function (i) { seenC[i.type + '|' + String(i.message).slice(0, 24)] = true })
        llmIssues.forEach(function (it) {
          if (!it || typeof it !== 'object') return
          const type = clean(it.type) || 'other'
          const message = clean(it.message)
          if (!message) return
          const sig = type + '|' + message.slice(0, 24)
          if (seenC[sig]) return
          seenC[sig] = true
          criticFindings.push({ type: type, severity: /high|高/.test(clean(it.severity)) ? 'high' : (/low|低/.test(clean(it.severity)) ? 'low' : 'medium'), message: message, relatedIds: Array.isArray(it.relatedIds) ? it.relatedIds.map(clean).filter(Boolean) : [], source: 'llm' })
        })
      } catch (err) {
        if (input.signal && input.signal.aborted) throw err
        warn('LLM Critic 复核失败（已保留确定性规则检查结果）：' + (err && err.message ? err.message : String(err)))
      }
    }
    reasoning.criticFindings = criticFindings
    reasoning.totals = { facts: verifiedFacts.length, obligations: verifiedObligations.length, claims: skeleton.claims.length, pendingReview: pendingReview.length, findings: findings.length }
    reasoning.courtViews = {
      supported: verifiedFacts.filter(function (f) { return courtGroup(f.courtView) === 'supported' }).length,
      rejected: verifiedFacts.filter(function (f) { return courtGroup(f.courtView) === 'rejected' }).length,
      partial: verifiedFacts.filter(function (f) { return courtGroup(f.courtView) === 'partial' }).length,
      notAddressed: verifiedFacts.filter(function (f) { return courtGroup(f.courtView) === 'notAddressed' }).length,
      unmarked: verifiedFacts.filter(function (f) { return courtGroup(f.courtView) === 'unmarked' }).length,
    }

    // ---------- 组装案例对象 ----------
    const partyRoles = {}
    skeleton.parties.forEach(function (p) { if (p.role) partyRoles[p.name] = p.role })
    const caseData = {
      title: skeleton.title, source: '深度解析 · ' + clean(opts.model || 'LLM'),
      caseNumber: skeleton.caseNumber, court: skeleton.court, causeOfAction: skeleton.causeOfAction,
      groupId: skeleton.groupId, procedure: skeleton.procedure,
      parties: partyNames, partyRoles: partyRoles, partyDetails: skeleton.parties,
      legalDates: skeleton.legalDates, claims: skeleton.claims, obligations: verifiedObligations,
      facts: verifiedFacts, courtFindings: findings, pageRanges: pageRanges, reasoning: reasoning,
      pendingReview: pendingReview,
      extractionMeta: {
        engine: 'deep-v2', promptVersion: PROMPT_VERSION, schemaVersion: SCHEMA_VERSION,
        model: clean(opts.model), generatedAt: nowISO(), attempts: audit.calls.length,
        verifiedFacts: verifiedFacts.length, pendingReview: pendingReview.length,
        pageCorrected: verifiedFacts.filter(function (f) { return f.verification === 'page-corrected' }).length,
      },
    }
    // 用 core 校验一次（字段完整性/主体/枚举），确保进入前端与 Excel 的数据自洽
    const C = core()
    if (C && typeof C.validateCase === 'function') {
      try { C.validateCase(caseData) } catch (e) { throw new Error('深度解析结果未通过结构校验：' + (e && e.message ? e.message : String(e))) }
    }
    progress({ phase: 'done', percent: 100, message: '完成：入库 ' + verifiedFacts.length + ' 条攻防、' + verifiedObligations.length + ' 条义务、' + pendingReview.length + ' 条待人工确认' })
    return { caseData: caseData, pendingReview: pendingReview, reasoning: reasoning, criticIssues: criticFindings, audit: audit, warnings: audit.warnings, skeleton: skeleton }
  }

  // ===================== 本地规则回退说明 =====================
  // 未配置模型或模型调用失败时，由调用方回退到本地规则抽取（extraction.js extractFromText），不在此重复实现。

  const DEEP = {
    PROMPT_VERSION: PROMPT_VERSION, SCHEMA_VERSION: SCHEMA_VERSION, ORDER: ORDER, KIND_ZH: KIND_ZH, COURT_VIEWS: COURT_VIEWS,
    extractJsonObject: extractJsonObject, stripCodeFence: stripCodeFence, normalizeDate: normalizeDate, normalizeLegalDates: normalizeLegalDates,
    deriveGroupId: deriveGroupId, stripForMatch: stripForMatch, locateQuoteSpan: locateQuoteSpan, verifyQuoteInDocument: verifyQuoteInDocument,
    annotatePageBreaks: annotatePageBreaks, segmentSections: segmentSections, sectionAtPos: sectionAtPos, buildClaimContext: buildClaimContext,
    buildSkeletonPrompt: buildSkeletonPrompt, buildFactsPrompt: buildFactsPrompt, buildCriticPrompt: buildCriticPrompt,
    buildReasoningReport: buildReasoningReport, runDeterministicCritic: runDeterministicCritic, runDeepAnalysis: runDeepAnalysis,
    normalizeSkeleton: normalizeSkeleton, courtGroup: courtGroup,
  }
  root.__CLAIM_DEFENSE_DEEP__ = DEEP
  if (typeof module !== 'undefined' && module.exports) module.exports = DEEP
})(typeof globalThis !== 'undefined' ? globalThis : this)
