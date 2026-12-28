/**
 * dsh-hohfeld-matrix — host tools only
 *
 * 霍菲尔德（Wesley Newcomb Hohfeld）法律关系矩阵的确定性建模内核。
 * 不依赖任何外部服务或模型：同一份 case 输入，永远得到同一份矩阵、校验与备忘。
 */

export const name = 'hohfeld-matrix'
export const inject = ['tools']

export const ORDER = [
  'claimRight', 'duty',
  'privilege', 'noRight',
  'power', 'liability',
  'immunity', 'disability',
]

export const CONCEPTS = Object.freeze({
  claimRight: {
    zh: '权利', en: 'Claim-right', alias: '请求权',
    tier: 'first', pair: 'claimRight-duty',
    correlative: 'duty', opposite: 'noRight',
    meaning: '一方可要求另一方为或不为特定行为。',
    hint: '“甲可以要求乙不得进入甲的土地”：甲享有权利，乙负有对应义务。',
  },
  duty: {
    zh: '义务', en: 'Duty', alias: '义务',
    tier: 'first', pair: 'claimRight-duty',
    correlative: 'claimRight', opposite: 'privilege',
    meaning: '因他人的权利而负担为或不为特定行为的约束。',
    hint: '乙不得进入甲的土地：乙的义务对应甲的权利。',
  },
  privilege: {
    zh: '特权', en: 'Privilege', alias: '自由 / Liberty',
    tier: 'first', pair: 'privilege-noRight',
    correlative: 'noRight', opposite: 'duty',
    meaning: '一方可自行作为或不作为，不受相对方该项请求权的约束。',
    hint: '甲有权自己进入自己的土地：甲的特权对乙的无权利。',
  },
  noRight: {
    zh: '无权利', en: 'No-right', alias: '无请求权',
    tier: 'first', pair: 'privilege-noRight',
    correlative: 'privilege', opposite: 'claimRight',
    meaning: '不能请求对方为或不为一定行为；是特权的对应面。',
    hint: '乙不能要求甲不进入自己的土地：乙的无权利对应甲的特权。',
  },
  power: {
    zh: '权力', en: 'Power', alias: '法律能力',
    tier: 'second', pair: 'power-liability',
    correlative: 'liability', opposite: 'disability',
    meaning: '一方可依单方行为创设、变更或消灭特定法律关系。',
    hint: '甲许可乙进入土地或转让土地：甲有改变法律关系的权力。',
  },
  liability: {
    zh: '责任', en: 'Liability', alias: '受制性 / 责任',
    tier: 'second', pair: 'power-liability',
    correlative: 'power', opposite: 'immunity',
    meaning: '处于他人单方权力之下，其法律关系可被对方行为改变。',
    hint: '乙可能因甲的许可而取得或失去进入土地的资格：乙是权力相对人。',
  },
  immunity: {
    zh: '豁免', en: 'Immunity', alias: '不受制性',
    tier: 'second', pair: 'immunity-disability',
    correlative: 'disability', opposite: 'liability',
    meaning: '不受对方以单方行为改变特定法律关系的权力约束。',
    hint: '乙无权单方改变甲对土地的地位：甲享有豁免，乙无能力。',
  },
  disability: {
    zh: '无能力', en: 'Disability', alias: '无权力',
    tier: 'second', pair: 'immunity-disability',
    correlative: 'immunity', opposite: 'power',
    meaning: '无权依单方行为改变对方的法律关系。',
    hint: '乙不能单方改变甲对土地的法律地位：乙无能力对应甲的豁免。',
  },
})

// 每一格的“为什么归入 + 要成立/改成它需要什么”说明。
// 这只是对结构化录入的形式归类说明，不是对自然语言事实的自动法律判断。
export const GUIDES = Object.freeze({
  claimRight: {
    standard: '判断问题：甲能否要求乙为或不为特定行为？重点是谁能向谁提出“要求”，而不是甲自己能否行动。',
    rationale: '{H} 对 {O} 主张的不是“{H} 自己可以做什么”，而是“{H} 可以要求 {O} 为或不为某行为”。因此归入第一阶「权利（请求权）」，对应 {O} 的「义务」。',
    requirements: [
      '相对人明确：这项请求权指向特定的相对人，不是泛泛的“任何人”。',
      '要求内容具体：写清要求对方为或不为哪一种行为，以及涉及的客体或事项。',
      '规范基础：有法律、合同、所有权等规范授予这项请求权，而不只是当事人的愿望。',
      '对应方闭合：同一事项上对方应处于「义务」；若对方主张「特权」或「无权利」，先按第 05 节处理冲突。',
    ],
    caution: '“甲自己可以进入土地”是特权（自由），不要与要求他人不进入的「权利」混淆。',
  },
  duty: {
    standard: '判断问题：谁被要求为或不为？被要求的一方是义务人，看他受谁的请求权约束。',
    rationale: '{H} 这一侧受到 {O} 的要求约束：须为或不为特定行为。义务是「权利」的对应面；这里看的不是 {H} 可以要求 {O} 做什么，而是 {H} 自己被要求做什么。因此归入第一阶「义务」，对应 {O} 的「权利」。',
    requirements: [
      '对应权利或规范依据：同一事项上有他人对己的请求权，或有规范要求自己为或不为。',
      '约束内容具体：写清自己须为或不为的行为及其范围。',
      '对应方闭合：同一事项上对方应处于「权利」；如果自己主张「特权」或「无权利」，会与义务对立冲突。',
    ],
    caution: '这里的「义务」是与权利对应的法律约束，不是泛指道德义务。',
  },
  privilege: {
    standard: '判断问题：甲自己可以为或不为某行为吗？相对方又没有请求权要求甲不做吗？',
    rationale: '{H} 说的是“{H} 自己可以就该项事项作为或不作为”，且 {O} 不能要求 {H} 不做。因此归入第一阶「特权（自由）」，对应 {O} 的「无权利」。',
    requirements: [
      '自由内容具体：写清自己可以实施的行为及其范围（例如进入、使用）。',
      '没有相反义务：同一事项上不存在禁止自己作为、或要求自己不为的约束。',
      '对应方闭合：同一事项上对方应处于「无权利」；若对方主张「权利」（可要求自己不为），会与特权冲突。',
    ],
    caution: '「特权」不是法律上的特殊优待，而是无义务的自由（Liberty）。',
  },
  noRight: {
    standard: '判断问题：甲能否要求乙为或不为某行为？若不能，甲处在「无权利」这一格。',
    rationale: '{H} 对 {O} 不能就该项事项提出要求：{O} 可以自行作为或不作为，{H} 无权请求其不做。因此归入第一阶「无权利（无请求权）」，它对应 {O} 的「特权」。',
    requirements: [
      '请求对象具体：写清不能向对方提出的要求是什么。',
      '相对方有自由：同一事项上对方处于「特权」，可自行决定作为或不作为。',
      '区分事实不能与规范不能：这里指法律上不能提出要求，不是客观上做不到。',
    ],
    caution: '「无请求权」不等于“无权利能力”；只是相对该事项不能要求对方。',
  },
  power: {
    standard: '判断问题：甲能否仅凭自己的行为创设、变更或消灭法律关系（如许可、转让、解除）？',
    rationale: '{H} 被放在可以凭单方行为改变法律关系的地位：就该项事项，{H} 的一作用（许可、转让、撤销等）即可变动 {O} 的法律地位。因此归入第二阶「权力」，对应 {O} 的「责任（受制性）」。',
    requirements: [
      '权源或依据：有法律、合同等规范授予自己单方变动的资格。',
      '变动对象明确：写清通过什么行为、改变谁的何种法律关系。',
      '对应方闭合：同一事项上对方应处于「责任」；若对方主张「豁免」或「无能力」，会形成对立冲突。',
    ],
    caution: '这里的权力是“法律权力 / 能力”，不是公权力或事实上的强制力。',
  },
  liability: {
    standard: '判断问题：乙的法律关系能否因甲的单方行为而被改变？',
    rationale: '{H} 处于 {O} 的单方权力之下：{O} 一旦作出相应行为，{H} 的该项法律关系就会被创设、变更或消灭。因此归入第二阶「责任（受制性）」，对应 {O} 的「权力」。',
    requirements: [
      '对方有权力：同一事项上对方享有单方变动法律关系的权力及规范依据。',
      '受制内容明确：写清自己的哪项法律地位、可被对方何种行为改变。',
      '对应方闭合：同一事项上对方应处于「权力」；若自己主张「豁免」，会与受制对立冲突。',
    ],
    caution: '这里是“可被他人单方改变法律地位”的 Liability，不是泛指赔偿等违法责任。',
  },
  immunity: {
    standard: '判断问题：乙能否以单方行为改变甲的某种法律关系？若不能，甲享有「豁免」。',
    rationale: '{H} 的该项法律地位不受 {O} 单方行为的改变：{O} 无权以自己行为变动它。因此归入第二阶「豁免（不受制性）」，对应 {O} 的「无能力」。',
    requirements: [
      '保护对象明确：写清自己哪一种法律关系地位不被对方单方改变。',
      '对方缺乏权力：同一事项上对方没有单方变动的资格或规范依据（对应「无能力」）。',
      '对应方闭合：若对方主张同事项的「权力」（或自己主张「责任」），会与豁免形成对立冲突。',
    ],
    caution: '豁免是“不受他人法律权力改变”的地位，不是刑法或程序法上的“豁免”。',
  },
  disability: {
    standard: '判断问题：乙能否以单方行为改变甲的某种法律关系？若不能，乙是「无能力」。',
    rationale: '{H} 就该项事项没有以自己单方行为改变 {O} 法律地位的资格；{H} 缺的是“单方变动法律关系的权力”。因此归入第二阶「无能力（无权力）」，对应 {O} 的「豁免」。',
    requirements: [
      '缺少权源：确认没有法律、合同等规范赋予自己单方变动的资格。',
      '对象具体：写清无法改变的是对方的哪项法律关系、通过何种单方行为。',
      '对应方闭合：同一事项上对方应处于「豁免」；若自己主张同事项「权力」，会形成对立冲突。',
    ],
    caution: '「无能力」指无法律权力（Disability），不是民事行为能力欠缺。',
  },
})

export const PAIRS = Object.freeze([
  { id: 'claimRight-duty', tier: 'first', label: '权利 ↔ 义务', left: 'claimRight', right: 'duty' },
  { id: 'privilege-noRight', tier: 'first', label: '特权 ↔ 无权利', left: 'privilege', right: 'noRight' },
  { id: 'power-liability', tier: 'second', label: '权力 ↔ 责任', left: 'power', right: 'liability' },
  { id: 'immunity-disability', tier: 'second', label: '豁免 ↔ 无能力', left: 'immunity', right: 'disability' },
])

const cleanText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()
const otherParty = (parties, holder) => (parties[0] === holder ? parties[1] : parties[0])
const conceptLabel = (kind) => `${CONCEPTS[kind].zh}（${CONCEPTS[kind].en}）`

export function reference(kind) {
  if (kind !== undefined && kind !== null && kind !== '') {
    const c = CONCEPTS[kind]
    if (!c) throw new Error(`未知的霍菲尔德概念：${String(kind)}。可用值：${ORDER.join(', ')}`)
    return {
      kind,
      ...c,
      guide: GUIDES[kind],
      correlativeLabel: conceptLabel(c.correlative),
      oppositeLabel: conceptLabel(c.opposite),
    }
  }
  return {
    order: [...ORDER],
    concepts: ORDER.map((key) => ({ key, ...CONCEPTS[key], guide: GUIDES[key] })),
    pairs: PAIRS.map((p) => ({ ...p, leftLabel: conceptLabel(p.left), rightLabel: conceptLabel(p.right) })),
    note: '对应关系成对互指；对立关系表示同一维度上的相反位置。特权也常译作“自由”。每个概念附 guide：standard 为归类判断问题，rationale 为归类理由模板（{H}/{O} 代表持有方/相对方），requirements 为成立或改成该位置需要考虑的要件，caution 为易混点。',
  }
}

function validateCase(input) {
  if (!input || typeof input !== 'object') throw new Error('案例必须是 JSON 对象。')
  const parties = Array.isArray(input.parties) && input.parties.length === 2
    ? input.parties.map((p) => cleanText(p))
    : ['甲', '乙']
  if (!parties[0] || !parties[1]) throw new Error('缺少主体名称。')
  if (parties[0] === parties[1]) throw new Error('两个主体名称不能相同。')
  if (!Array.isArray(input.facts)) throw new Error('facts 必须是数组。')

  const seen = new Set()
  const facts = input.facts.map((raw, index) => {
    if (!raw || typeof raw !== 'object') throw new Error(`facts[${index}] 必须是对象。`)
    let holder = raw.holder
    if (holder === 0 || holder === '0') holder = parties[0]
    else if (holder === 1 || holder === '1') holder = parties[1]
    else holder = cleanText(holder)
    if (!parties.includes(holder)) {
      throw new Error(`facts[${index}].holder 必须是 ${parties.join(' 或 ')}，收到：${String(raw.holder)}`)
    }
    const kind = cleanText(raw.kind)
    if (!CONCEPTS[kind]) {
      throw new Error(`facts[${index}].kind 未知：${kind || '(空)'}。可用值：${ORDER.join(', ')}`)
    }
    const matter = cleanText(raw.matter ?? raw.content)
    if (!matter) throw new Error(`facts[${index}].matter 不能为空：请写明行为、客体或事项。`)

    let id = cleanText(raw.id) || `F${index + 1}`
    const base = id
    let suffix = 2
    while (seen.has(id)) id = `${base}#${suffix++}`
    seen.add(id)
    return { id, holder, kind, matter, note: cleanText(raw.note) }
  })

  return {
    title: cleanText(input.title) || '未命名案例',
    parties,
    facts,
  }
}

/**
 * 两个主体就同一事项各自主张一个位置时，检查它们是否形成对应关系。
 * aKind 是 parties[0]（甲）对 parties[1]（乙）的位置；bKind 是乙对甲的位置。
 */
export function checkPair(aKind, bKind) {
  if (!CONCEPTS[aKind]) throw new Error(`aKind 未知：${String(aKind)}`)
  if (!CONCEPTS[bKind]) throw new Error(`bKind 未知：${String(bKind)}`)
  const a = CONCEPTS[aKind]
  const b = CONCEPTS[bKind]
  const expected = a.correlative
  const expectedLabel = conceptLabel(expected)
  if (bKind === expected) {
    return {
      consistent: true,
      verdict: 'consistent',
      expectedB: expected,
      message: `甲的「${a.zh}」与乙的「${b.zh}」正是对应关系（${a.zh} ↔ ${b.zh}）。`,
    }
  }
  if (b.opposite === expected) {
    return {
      consistent: false,
      verdict: 'conflict',
      expectedB: expected,
      message: `甲主张「${a.zh}」，对应要求乙处于「${CONCEPTS[expected].zh}」；乙却主张「${b.zh}」，而「${b.zh}」与「${CONCEPTS[expected].zh}」是对立项，不能并存。`,
    }
  }
  return {
    consistent: false,
    verdict: 'mismatch',
    expectedB: expected,
    message: `甲主张「${a.zh}」，对应要求乙处于「${CONCEPTS[expected].zh}」；但乙主张的是「${b.zh}」（${b.en}），二者不对应。请核对事实或关系类型。`,
  }
}

const STATUS_LABEL = {
  conflict: '存在冲突',
  warning: '需要核对',
  consistent: '双方一致',
  single: '单方建模 · 已自动补全对应方',
}

function buildMarkdown(result) {
  const { title, parties, facts, rows, matters, issues, stats } = result
  const lines = []
  lines.push('# 霍菲尔德法律关系矩阵 · 案例分析备忘')
  lines.push('')
  lines.push(`**案件**：${title}  `)
  lines.push(`**主体**：${parties[0]}（甲方）对 ${parties[1]}（乙方）  `)
  lines.push(`**建模条目**：${facts.length} 条  `)
  lines.push(`**校验结果**：${stats.conflicts} 个冲突 / ${stats.warnings} 个提示 / ${stats.matters} 个事项`)
  lines.push('')
  lines.push('## 一、关系矩阵（2 × 8）')
  lines.push('')
  lines.push(`| 主体 → 相对人 | ${ORDER.map((k) => `${CONCEPTS[k].zh} ${CONCEPTS[k].en}`).join(' | ')} |`)
  lines.push(`|${['---', ...ORDER.map(() => '---')].join('|')}|`)
  for (const row of rows) {
    const cells = row.cells.map((cell) => {
      const bits = []
      if (cell.explicit.length) bits.push(`明示 ${cell.explicit.map((f) => f.id).join('、')}`)
      if (cell.derived.length) bits.push(`推定 ${cell.derived.map((f) => f.id).join('、')}`)
      return bits.length ? bits.join('；') : '—'
    })
    lines.push(`| ${row.party} → ${row.other} | ${cells.join(' | ')} |`)
  }
  lines.push('')
  lines.push('> 明示＝案件事实直接录入的位置；推定＝由对方事实按对应关系自动补全的位置。')
  lines.push('')
  lines.push('对应：权利↔义务；特权↔无权利；权力↔责任；豁免↔无能力。  ')
  lines.push('对立：权利↔无权利；特权↔义务；权力↔无能力；豁免↔责任。')
  lines.push('')
  lines.push('## 二、事实条目')
  lines.push('')
  if (!facts.length) lines.push('（暂无事实条目）')
  for (const f of facts) {
    const target = otherParty(parties, f.holder)
    const note = f.note ? `（${f.note}）` : ''
    lines.push(`- **${f.id}**　${f.holder} → ${target}：**${CONCEPTS[f.kind].zh}** ${CONCEPTS[f.kind].en} — ${f.matter}${note}`)
  }
  lines.push('')
  lines.push('## 三、按事项校验')
  lines.push('')
  if (!matters.length) lines.push('（暂无待校验事项）')
  for (const m of matters) {
    lines.push(`### ${m.label}`)
    for (const side of m.sides) {
      const own = side.explicit.length
        ? side.explicit.map((f) => `${CONCEPTS[f.kind].zh}（${f.id}）`).join('、')
        : '未明示'
      const derived = side.derived.length
        ? side.derived.map((f) => `${CONCEPTS[f.kind].zh} ← 由 ${f.from} 的 ${f.id} 推定`).join('、')
        : '无'
      lines.push(`- ${side.party} 对 ${side.other}：明示 ${own}；推定 ${derived}`)
    }
    lines.push(`- 结论：${STATUS_LABEL[m.status]}`)
    for (const issue of m.issues) {
      lines.push(`- ${issue.level === 'error' ? '❌ 冲突' : '⚠ 提示'}（${issue.code}）：${issue.message}`)
    }
    lines.push('')
  }
  lines.push('## 四、问题清单')
  lines.push('')
  if (!issues.length) lines.push('- 未发现逻辑冲突或重复陈述；单方录入的事项已按对应关系自动补全。')
  for (const issue of issues) {
    const icon = issue.level === 'error' ? '❌' : '⚠'
    lines.push(`- ${icon} [${issue.label}]（${issue.code}）${issue.message}`)
  }
  lines.push('')
  lines.push('---')
  lines.push('由 dsh-hohfeld-matrix 在本地确定性生成 · 用于教学演示，不构成法律意见。')
  return lines.join('\n')
}

/**
 * 对一个案例做完整建模：明示/推定矩阵、按事项校验、问题清单与 Markdown 备忘。
 */
export function analyzeCase(input) {
  const { title, parties, facts } = validateCase(input)

  const makeEmptyRows = () => parties.map((party) => ({
    party,
    other: otherParty(parties, party),
    cells: ORDER.map((kind) => ({ kind, explicit: [], derived: [] })),
  }))
  const rows = makeEmptyRows()
  const rowByParty = new Map(rows.map((row) => [row.party, row]))
  const cellAt = (party, kind) => rowByParty.get(party).cells.find((cell) => cell.kind === kind)

  for (const f of facts) {
    cellAt(f.holder, f.kind).explicit.push({
      id: f.id, holder: f.holder, kind: f.kind, matter: f.matter, note: f.note,
    })
    const other = otherParty(parties, f.holder)
    const implied = CONCEPTS[f.kind].correlative
    cellAt(other, implied).derived.push({
      id: f.id, from: f.holder, fromKind: f.kind, kind: implied, matter: f.matter,
    })
  }

  const byMatter = new Map()
  for (const f of facts) {
    const key = f.matter.toLocaleLowerCase('zh-CN')
    if (!byMatter.has(key)) byMatter.set(key, { key, label: f.matter, facts: [] })
    byMatter.get(key).facts.push(f)
  }

  const issues = []
  const matters = []

  for (const group of byMatter.values()) {
    const groupIssues = []
    const add = (level, code, message, ids) => {
      const item = { level, code, message, ids, matter: group.label }
      groupIssues.push(item)
      issues.push({ ...item, label: group.label })
    }

    // 同一主体在同一事项上同时主张一对对立概念。
    for (const party of parties) {
      const own = group.facts.filter((f) => f.holder === party)
      const kinds = new Set(own.map((f) => f.kind))
      for (const kind of kinds) {
        const opposite = CONCEPTS[kind].opposite
        if (kinds.has(opposite) && ORDER.indexOf(kind) < ORDER.indexOf(opposite)) {
          const ids = own.filter((f) => f.kind === kind || f.kind === opposite).map((f) => f.id)
          add('error', 'self-conflict',
            `${party} 在同一事项上同时主张「${CONCEPTS[kind].zh}」与「${CONCEPTS[opposite].zh}」；两者是对立项，不能并存（涉及 ${ids.join('、')}）。`, ids)
        }
      }
      // 同一主体、同一事项、同一位置的重复录入。
      for (const kind of ORDER) {
        const same = own.filter((f) => f.kind === kind)
        if (same.length > 1) {
          const ids = same.map((f) => f.id)
          add('warn', 'duplicate',
            `${party} 对同一事项重复主张「${CONCEPTS[kind].zh}」${same.length} 次（${ids.join('、')}），请考虑合并。`, ids)
        }
      }
    }

    // 双方在同一事项上的每一对明示位置做对应性检查。
    const factsA = group.facts.filter((f) => f.holder === parties[0])
    const factsB = group.facts.filter((f) => f.holder === parties[1])
    for (const fa of factsA) {
      for (const fb of factsB) {
        const verdict = checkPair(fa.kind, fb.kind)
        if (verdict.consistent) continue
        const prefix = `${fa.id}（${fa.holder}：${CONCEPTS[fa.kind].zh}） ↔ ${fb.id}（${fb.holder}：${CONCEPTS[fb.kind].zh}）`
        if (verdict.verdict === 'conflict') {
          add('error', 'conflict', `${prefix} 构成冲突：${verdict.message}`, [fa.id, fb.id])
        } else {
          add('warn', 'mismatch', `${prefix} 未形成对应关系：${verdict.message}`, [fa.id, fb.id])
        }
      }
    }

    const ownKinds = (party) => [...new Set(group.facts.filter((f) => f.holder === party).map((f) => f.kind))]
    const sides = parties.map((party) => {
      const other = otherParty(parties, party)
      return {
        party,
        other,
        explicit: group.facts.filter((f) => f.holder === party).map((f) => ({ id: f.id, kind: f.kind })),
        derived: group.facts.filter((f) => f.holder === other).map((f) => ({
          id: f.id, from: f.holder, fromKind: f.kind, kind: CONCEPTS[f.kind].correlative,
        })),
      }
    })

    let status = 'single'
    if (groupIssues.some((i) => i.level === 'error')) status = 'conflict'
    else if (groupIssues.some((i) => i.level === 'warn')) status = 'warning'
    else if (factsA.length > 0 && factsB.length > 0) status = 'consistent'

    matters.push({
      key: group.key,
      label: group.label,
      status,
      statusLabel: STATUS_LABEL[status],
      issues: groupIssues,
      sides,
      partiesExplicit: [factsA.length > 0, factsB.length > 0],
      kinds: { [parties[0]]: ownKinds(parties[0]), [parties[1]]: ownKinds(parties[1]) },
    })
  }

  const stats = {
    facts: facts.length,
    matters: matters.length,
    conflicts: issues.filter((i) => i.level === 'error').length,
    warnings: issues.filter((i) => i.level === 'warn').length,
    mattersConflict: matters.filter((m) => m.status === 'conflict').length,
    mattersConsistent: matters.filter((m) => m.status === 'consistent').length,
    mattersSingle: matters.filter((m) => m.status === 'single').length,
    derivedLinks: facts.length,
    cellsWithContent: rows.reduce((n, row) => n + row.cells.filter((c) => c.explicit.length || c.derived.length).length, 0),
  }

  const result = { title, parties, facts, rows, matters, issues, stats }
  result.markdown = buildMarkdown(result)
  return result
}

const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: true,
  properties: {
    ok: { type: 'boolean' },
    markdown: { type: 'string' },
    stats: { type: 'object', additionalProperties: true },
  },
}

function textRender(_args, value) {
  if (typeof value === 'string') return [{ type: 'text', text: value }]
  if (value && typeof value.markdown === 'string') return [{ type: 'text', text: value.markdown }]
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
}

export function apply(ctx) {
  ctx.tools.register({
    name: 'hohfeld_reference',
    description: '查询霍菲尔德八个法律概念（权利/义务/特权/无权利/权力/责任/豁免/无能力）的释义、对应关系、对立关系，以及每个概念的 guide（归类判断问题、归类理由、成立或改成该位置的要件、易混点）。传 kind 查单个概念；不传返回完整速查表。确定性本地工具，不联网。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        kind: {
          type: 'string',
          enum: ORDER,
          description: '可选。要查询的概念 key；省略则返回完整速查表。',
        },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const kind = rawArgs && rawArgs.kind
      return reference(kind)
    },
  })

  ctx.tools.register({
    name: 'hohfeld_check_pair',
    description: '检查同一事项上甲对乙主张 aKind、乙对甲主张 bKind 是否形成霍菲尔德对应关系。返回 consistent / conflict / mismatch 与原因。只做形式校验，不替代法律解释。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['aKind', 'bKind'],
      properties: {
        aKind: { type: 'string', enum: ORDER, description: '甲对乙主张的霍菲尔德位置。' },
        bKind: { type: 'string', enum: ORDER, description: '乙对甲主张的位置。' },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const aKind = rawArgs && rawArgs.aKind
      const bKind = rawArgs && rawArgs.bKind
      return { aKind, bKind, ...checkPair(aKind, bKind) }
    },
  })

  ctx.tools.register({
    name: 'hohfeld_case_matrix',
    description: '把案件事实建成霍菲尔德法律关系矩阵：facts 每条形如 {holder:"甲"|"乙", kind, matter, note?}；自动推导对应方的推定位置，按事项检查冲突/不对应/重复，返回 2×8 矩阵、问题清单与可导出的 Markdown 案例分析备忘。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['facts'],
      properties: {
        title: { type: 'string', description: '案件标题（可选）。' },
        facts: {
          type: 'array',
          description: '案件事实：每条是一次最小法律关系的主张。',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['holder', 'kind', 'matter'],
            properties: {
              id: { type: 'string', description: '事实编号，可省略。' },
              holder: { type: 'string', enum: ['甲', '乙'], description: '持有该位置的主体。' },
              kind: { type: 'string', enum: ORDER, description: '该主体相对于另一方的霍菲尔德位置。' },
              matter: { type: 'string', description: '行为、客体或事项；只有完全相同的事项才会被拿来校验。' },
              note: { type: 'string', description: '可选备注。' },
            },
          },
        },
      },
    },
    output: { schema: OUTPUT_SCHEMA, render: textRender },
    async execute(rawArgs) {
      const a = analyzeCase(rawArgs || {})
      return { ok: true, ...a }
    },
  })
}
