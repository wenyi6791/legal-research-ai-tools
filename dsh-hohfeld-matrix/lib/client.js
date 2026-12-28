// dsh-hohfeld-matrix client — 霍菲尔德法律关系矩阵 · 案例建模画布
// Classic DSH Client-UI bundle: window.__ModuleLoader__.load({ id, factory(require) })
(function () {
  window.__ModuleLoader__.load({
    id: 'dsh-hohfeld-matrix',
    factory: function (require) {
      const React = require('react')
      const h = React.createElement
      const { useState, useEffect, useMemo } = React

      // ===================== 确定性建模内核（与 host index.js 同规则） =====================
      const ORDER = ['claimRight', 'duty', 'privilege', 'noRight', 'power', 'liability', 'immunity', 'disability']

      const CONCEPTS = {
        claimRight: { zh: '权利', en: 'Claim-right', alias: '请求权', tier: 'first', correlative: 'duty', opposite: 'noRight', meaning: '一方可要求另一方为或不为特定行为。' },
        duty: { zh: '义务', en: 'Duty', alias: '义务', tier: 'first', correlative: 'claimRight', opposite: 'privilege', meaning: '因他人的权利而负担为或不为特定行为的约束。' },
        privilege: { zh: '特权', en: 'Privilege', alias: '自由 / Liberty', tier: 'first', correlative: 'noRight', opposite: 'duty', meaning: '一方可自行作为或不作为，不受相对方该项请求权的约束。' },
        noRight: { zh: '无权利', en: 'No-right', alias: '无请求权', tier: 'first', correlative: 'privilege', opposite: 'claimRight', meaning: '不能请求对方为或不为一定行为；是特权的对应面。' },
        power: { zh: '权力', en: 'Power', alias: '法律能力', tier: 'second', correlative: 'liability', opposite: 'disability', meaning: '一方可依单方行为创设、变更或消灭特定法律关系。' },
        liability: { zh: '责任', en: 'Liability', alias: '受制性', tier: 'second', correlative: 'power', opposite: 'immunity', meaning: '处于他人单方权力之下，其法律关系可被对方行为改变。' },
        immunity: { zh: '豁免', en: 'Immunity', alias: '不受制性', tier: 'second', correlative: 'disability', opposite: 'liability', meaning: '不受对方以单方行为改变特定法律关系的权力约束。' },
        disability: { zh: '无能力', en: 'Disability', alias: '无权力', tier: 'second', correlative: 'immunity', opposite: 'power', meaning: '无权依单方行为改变对方的法律关系。' },
      }

      // 每一格的“为什么归入 + 要成立/改成它需要什么”说明。
      // 这只是对结构化录入的形式归类说明，不是对自然语言事实的自动法律判断。
      const GUIDES = {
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
      }

      const fillRoles = function (text, holder, other) {
        return String(text).replace(/\{H\}/g, holder).replace(/\{O\}/g, other)
      }

      const PAIRS = [
        { id: 'claimRight-duty', label: '权利 ↔ 义务', left: 'claimRight', right: 'duty' },
        { id: 'privilege-noRight', label: '特权 ↔ 无权利', left: 'privilege', right: 'noRight' },
        { id: 'power-liability', label: '权力 ↔ 责任', left: 'power', right: 'liability' },
        { id: 'immunity-disability', label: '豁免 ↔ 无能力', left: 'immunity', right: 'disability' },
      ]

      const cleanText = function (value) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim() }
      const otherOf = function (parties, holder) { return parties[0] === holder ? parties[1] : parties[0] }

      function validateCase(input) {
        if (!input || typeof input !== 'object') throw new Error('案例必须是对象。')
        const parties = Array.isArray(input.parties) && input.parties.length === 2
          ? input.parties.map(function (p) { return cleanText(p) })
          : ['甲', '乙']
        if (!parties[0] || !parties[1] || parties[0] === parties[1]) throw new Error('主体名称无效。')
        if (!Array.isArray(input.facts)) throw new Error('facts 必须是数组。')
        const seen = new Set()
        const facts = input.facts.map(function (raw, index) {
          if (!raw || typeof raw !== 'object') throw new Error('facts[' + index + '] 必须是对象。')
          let holder = raw.holder
          if (holder === 0 || holder === '0') holder = parties[0]
          else if (holder === 1 || holder === '1') holder = parties[1]
          else holder = cleanText(holder)
          if (parties.indexOf(holder) < 0) throw new Error('facts[' + index + '].holder 无效。')
          const kind = cleanText(raw.kind)
          if (!CONCEPTS[kind]) throw new Error('facts[' + index + '].kind 未知：' + (kind || '(空)'))
          const matter = cleanText(raw.matter == null ? raw.content : raw.matter)
          if (!matter) throw new Error('facts[' + index + '].matter 不能为空。')
          let id = cleanText(raw.id) || ('F' + (index + 1))
          const base = id
          let suffix = 2
          while (seen.has(id)) id = base + '#' + suffix++
          seen.add(id)
          return { id: id, holder: holder, kind: kind, matter: matter, note: cleanText(raw.note) }
        })
        return { title: cleanText(input.title) || '未命名案例', parties: parties, facts: facts }
      }

      function checkPair(aKind, bKind) {
        if (!CONCEPTS[aKind]) throw new Error('aKind 未知：' + String(aKind))
        if (!CONCEPTS[bKind]) throw new Error('bKind 未知：' + String(bKind))
        const a = CONCEPTS[aKind]
        const b = CONCEPTS[bKind]
        const expected = a.correlative
        if (bKind === expected) {
          return { consistent: true, verdict: 'consistent', expectedB: expected, message: '甲的「' + a.zh + '」与乙的「' + b.zh + '」正是对应关系（' + a.zh + ' ↔ ' + b.zh + '）。' }
        }
        if (b.opposite === expected) {
          return { consistent: false, verdict: 'conflict', expectedB: expected, message: '甲主张「' + a.zh + '」，对应要求乙处于「' + CONCEPTS[expected].zh + '」；乙却主张「' + b.zh + '」，而「' + b.zh + '」与「' + CONCEPTS[expected].zh + '」是对立项，不能并存。' }
        }
        return { consistent: false, verdict: 'mismatch', expectedB: expected, message: '甲主张「' + a.zh + '」，对应要求乙处于「' + CONCEPTS[expected].zh + '」；但乙主张的是「' + b.zh + '」（' + b.en + '），二者不对应。请核对事实或关系类型。' }
      }

      const STATUS_LABEL = {
        conflict: '存在冲突', warning: '需要核对', consistent: '双方一致', single: '单方建模 · 已自动补全对应方',
      }

      function buildMarkdown(result) {
        const title = result.title, parties = result.parties, facts = result.facts, rows = result.rows, matters = result.matters, issues = result.issues, stats = result.stats
        const lines = []
        lines.push('# 霍菲尔德法律关系矩阵 · 案例分析备忘')
        lines.push('')
        lines.push('**案件**：' + title + '  ')
        lines.push('**主体**：' + parties[0] + '（甲方）对 ' + parties[1] + '（乙方）  ')
        lines.push('**建模条目**：' + facts.length + ' 条  ')
        lines.push('**校验结果**：' + stats.conflicts + ' 个冲突 / ' + stats.warnings + ' 个提示 / ' + stats.matters + ' 个事项')
        lines.push('')
        lines.push('## 一、关系矩阵（2 × 8）')
        lines.push('')
        lines.push('| 主体 → 相对人 | ' + ORDER.map(function (k) { return CONCEPTS[k].zh + ' ' + CONCEPTS[k].en }).join(' | ') + ' |')
        lines.push('|' + ['---'].concat(ORDER.map(function () { return '---' })).join('|') + '|')
        for (const row of rows) {
          const cells = row.cells.map(function (cell) {
            const bits = []
            if (cell.explicit.length) bits.push('明示 ' + cell.explicit.map(function (f) { return f.id }).join('、'))
            if (cell.derived.length) bits.push('推定 ' + cell.derived.map(function (f) { return f.id }).join('、'))
            return bits.length ? bits.join('；') : '—'
          })
          lines.push('| ' + row.party + ' → ' + row.other + ' | ' + cells.join(' | ') + ' |')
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
          const target = otherOf(parties, f.holder)
          const note = f.note ? '（' + f.note + '）' : ''
          lines.push('- **' + f.id + '**　' + f.holder + ' → ' + target + '：**' + CONCEPTS[f.kind].zh + '** ' + CONCEPTS[f.kind].en + ' — ' + f.matter + note)
        }
        lines.push('')
        lines.push('## 三、按事项校验')
        lines.push('')
        if (!matters.length) lines.push('（暂无待校验事项）')
        for (const m of matters) {
          lines.push('### ' + m.label)
          for (const side of m.sides) {
            const own = side.explicit.length
              ? side.explicit.map(function (f) { return CONCEPTS[f.kind].zh + '（' + f.id + '）' }).join('、')
              : '未明示'
            const derived = side.derived.length
              ? side.derived.map(function (f) { return CONCEPTS[f.kind].zh + ' ← 由 ' + f.from + ' 的 ' + f.id + ' 推定' }).join('、')
              : '无'
            lines.push('- ' + side.party + ' 对 ' + side.other + '：明示 ' + own + '；推定 ' + derived)
          }
          lines.push('- 结论：' + STATUS_LABEL[m.status])
          for (const issue of m.issues) {
            lines.push('- ' + (issue.level === 'error' ? '❌ 冲突' : '⚠ 提示') + '（' + issue.code + '）：' + issue.message)
          }
          lines.push('')
        }
        lines.push('## 四、问题清单')
        lines.push('')
        if (!issues.length) lines.push('- 未发现逻辑冲突或重复陈述；单方录入的事项已按对应关系自动补全。')
        for (const issue of issues) {
          const icon = issue.level === 'error' ? '❌' : '⚠'
          lines.push('- ' + icon + ' [' + issue.label + ']（' + issue.code + '）' + issue.message)
        }
        lines.push('')
        lines.push('---')
        lines.push('由 dsh-hohfeld-matrix 在本地确定性生成 · 用于教学演示，不构成法律意见。')
        return lines.join('\n')
      }

      function analyzeCase(input) {
        const validated = validateCase(input)
        const title = validated.title, parties = validated.parties, facts = validated.facts
        const makeRows = function () {
          return parties.map(function (party) {
            return { party: party, other: otherOf(parties, party), cells: ORDER.map(function (kind) { return { kind: kind, explicit: [], derived: [] } }) }
          })
        }
        const rows = makeRows()
        const rowMap = {}
        for (const row of rows) rowMap[row.party] = row
        const cellAt = function (party, kind) {
          const cells = rowMap[party].cells
          for (const cell of cells) if (cell.kind === kind) return cell
          throw new Error('cell not found')
        }

        for (const f of facts) {
          cellAt(f.holder, f.kind).explicit.push({ id: f.id, holder: f.holder, kind: f.kind, matter: f.matter, note: f.note })
          const other = otherOf(parties, f.holder)
          const implied = CONCEPTS[f.kind].correlative
          cellAt(other, implied).derived.push({ id: f.id, from: f.holder, fromKind: f.kind, kind: implied, matter: f.matter })
        }

        const byMatter = new Map()
        for (const f of facts) {
          const key = f.matter.toLocaleLowerCase('zh-CN')
          if (!byMatter.has(key)) byMatter.set(key, { key: key, label: f.matter, facts: [] })
          byMatter.get(key).facts.push(f)
        }

        const issues = []
        const matters = []

        for (const group of byMatter.values()) {
          const groupIssues = []
          const add = function (level, code, message, ids) {
            const item = { level: level, code: code, message: message, ids: ids, matter: group.label }
            groupIssues.push(item)
            issues.push({ level: level, code: code, message: message, ids: ids, matter: group.label, label: group.label })
          }

          for (const party of parties) {
            const own = group.facts.filter(function (f) { return f.holder === party })
            const kinds = new Set(own.map(function (f) { return f.kind }))
            for (const kind of kinds) {
              const opposite = CONCEPTS[kind].opposite
              if (kinds.has(opposite) && ORDER.indexOf(kind) < ORDER.indexOf(opposite)) {
                const ids = own.filter(function (f) { return f.kind === kind || f.kind === opposite }).map(function (f) { return f.id })
                add('error', 'self-conflict', party + ' 在同一事项上同时主张「' + CONCEPTS[kind].zh + '」与「' + CONCEPTS[opposite].zh + '」；两者是对立项，不能并存（涉及 ' + ids.join('、') + '）。', ids)
              }
            }
            for (const kind of ORDER) {
              const same = own.filter(function (f) { return f.kind === kind })
              if (same.length > 1) {
                const ids = same.map(function (f) { return f.id })
                add('warn', 'duplicate', party + ' 对同一事项重复主张「' + CONCEPTS[kind].zh + '」' + same.length + ' 次（' + ids.join('、') + '），请考虑合并。', ids)
              }
            }
          }

          const factsA = group.facts.filter(function (f) { return f.holder === parties[0] })
          const factsB = group.facts.filter(function (f) { return f.holder === parties[1] })
          for (const fa of factsA) {
            for (const fb of factsB) {
              const verdict = checkPair(fa.kind, fb.kind)
              if (verdict.consistent) continue
              const prefix = fa.id + '（' + fa.holder + '：' + CONCEPTS[fa.kind].zh + '） ↔ ' + fb.id + '（' + fb.holder + '：' + CONCEPTS[fb.kind].zh + '）'
              if (verdict.verdict === 'conflict') add('error', 'conflict', prefix + ' 构成冲突：' + verdict.message, [fa.id, fb.id])
              else add('warn', 'mismatch', prefix + ' 未形成对应关系：' + verdict.message, [fa.id, fb.id])
            }
          }

          const sides = parties.map(function (party) {
            const other = otherOf(parties, party)
            return {
              party: party,
              other: other,
              explicit: group.facts.filter(function (f) { return f.holder === party }).map(function (f) { return { id: f.id, kind: f.kind } }),
              derived: group.facts.filter(function (f) { return f.holder === other }).map(function (f) { return { id: f.id, from: f.holder, fromKind: f.kind, kind: CONCEPTS[f.kind].correlative } }),
            }
          })

          let status = 'single'
          if (groupIssues.some(function (i) { return i.level === 'error' })) status = 'conflict'
          else if (groupIssues.some(function (i) { return i.level === 'warn' })) status = 'warning'
          else if (factsA.length > 0 && factsB.length > 0) status = 'consistent'

          matters.push({
            key: group.key,
            label: group.label,
            status: status,
            statusLabel: STATUS_LABEL[status],
            issues: groupIssues,
            sides: sides,
            partiesExplicit: [factsA.length > 0, factsB.length > 0],
          })
        }

        const stats = {
          facts: facts.length,
          matters: matters.length,
          conflicts: issues.filter(function (i) { return i.level === 'error' }).length,
          warnings: issues.filter(function (i) { return i.level === 'warn' }).length,
          mattersConflict: matters.filter(function (m) { return m.status === 'conflict' }).length,
          mattersConsistent: matters.filter(function (m) { return m.status === 'consistent' }).length,
          mattersSingle: matters.filter(function (m) { return m.status === 'single' }).length,
          derivedLinks: facts.length,
          cellsWithContent: rows.reduce(function (n, row) { return n + row.cells.filter(function (c) { return c.explicit.length || c.derived.length }).length }, 0),
        }

        const result = { title: title, parties: parties, facts: facts, rows: rows, matters: matters, issues: issues, stats: stats }
        result.markdown = buildMarkdown(result)
        return result
      }

      // ===================== 本地案例原文识别（确定性规则 · 0 模型 / 0 token） =====================
      // 上传的原文只在浏览器内被读取、解压、切句和用正则/词表归类；不发起任何 fetch / 模型调用。
      const PARTY_ALIAS_GROUPS = [
        { side: '甲', tokens: ['甲', '甲方', '甲公司', '原告', '申请人', '申请执行人', '上诉人', '起诉人', '出租人', '出卖人', '卖方', '出借人', '发包人', '委托人', '劳动者', '债权人', '投保人'] },
        { side: '乙', tokens: ['乙', '乙方', '乙公司', '被告', '被申请人', '被执行人', '被上诉人', '承租人', '买受人', '买方', '借款人', '承包人', '受托人', '用人单位', '债务人', '保险人'] },
      ]

      const POWER_VERB_RE = /解除|撤销|撤回|终止|变更|转让|赠与|出卖|出售|出租|转租|许可|授权|放弃|抛弃|追认|拒绝追认|设定|设立|处分|抵销|抵消|免除|指定|选任|任命|分割|抵押|质押/
      const CLAIM_FORM = /^(?:也|又|还|仍)?(?:依法|依约|按照(?:法律|合同|约定)?|依照(?:法律|合同|约定)?)?(?:有权|有权利|可以|可(?!能|以|被)|得(?![到知])|能(?!否|被)|能够|享有(?:权利)?|有(?=要求|请求|请求权|要求权))?(?:向|对[^，。；]{0,8}?)?(?:请求法院判令|起诉请求判令|诉请判令|请求判令|申请判令|诉请|请求(?!权)|要求(?!权)|催告|催促|责令)/
      const ALLOW_FORM = /^(?:也|又|还|仍)?(?:依法|依约|按照(?:法律|合同|约定)?|依照(?:法律|合同|约定)?)?(?:有权|有权利|可以|可(?!能|以|被)|得(?![到知])|能(?!否|被)|能够|享有(?:权利)?)/
      const DUTY_FORM = /^(?:也|又|还|仍)?(?:依法|依约|按照(?:法律|合同|约定)?|依照(?:法律|合同|约定)?|依据[^，。；]{0,4}?)?(?:应当|应该|应|必须|须(?:要)?|需(?:要)?|有义务|负有|承担|不得|不能|不可以|不可|不应|禁止|严禁|不准|不允许)/

      const escapeRegExp = function (value) { return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }

      function normalizeDocumentText(text) {
        return String(text == null ? '' : text)
          .replace(/^\uFEFF/, '')
          .replace(/\r\n?/g, '\n')
          .replace(/\u00a0/g, ' ')
          .replace(/[\u200B-\u200D\uFEFF]/g, '')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim()
      }

      function decodeXmlEntities(value) {
        return String(value).replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, function (all, code) {
          if (code === 'amp') return '&'
          if (code === 'lt') return '<'
          if (code === 'gt') return '>'
          if (code === 'quot') return '"'
          if (code === 'apos') return "'"
          try {
            const cp = code.charAt(1).toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
            return String.fromCodePoint(cp)
          } catch (e) { return all }
        })
      }

      function plausiblePersonName(name) {
        if (!name || name.length < 2 || name.length > 24) return false
        if (/^(?:的|与|和|向|在|于|因|系|为|已|未|不|无|有|请|诉|称|辩|认|主|申|提|予|对|其|该|本|甲|乙)/.test(name)) return false
        if (/代理人|法院|仲裁|请求|主张|认为|诉称|辩称|起诉|判决|裁定|协议|合同|义务|权利|责任|关系|纠纷|案件|本院|依法|应当|可以|有权|原告|被告|承担|本案|上述|所述|相应|全部|部分|连带|主要|直接|违约|侵权|约定|费用|损失|借款|货款|租金|赔偿|补偿/.test(name)) return false
        return true
      }

      function buildPartyAliases(text) {
        const source = String(text || '')
        const map = Object.create(null)
        const labels = { '甲': [], '乙': [] }
        function put(token, side) {
          if (!token) return
          if (!map[token]) map[token] = side
          if (labels[side].indexOf(token) < 0) labels[side].push(token)
        }
        PARTY_ALIAS_GROUPS.forEach(function (group) {
          group.tokens.forEach(function (token) { if (token === '甲' || token === '乙' || source.indexOf(token) >= 0) put(token, group.side) })
        })
        const labelTokens = []
        PARTY_ALIAS_GROUPS.forEach(function (g) { g.tokens.forEach(function (t) { if (t !== '甲' && t !== '乙' && labelTokens.indexOf(t) < 0) labelTokens.push(t) }) })
        const labelPattern = labelTokens.slice().sort(function (a, b) { return b.length - a.length }).map(escapeRegExp).join('|')
        const beforeNames = Object.keys(map)
        const probeRe = new RegExp('(' + labelPattern + ')\\s*[：:]\\s*([\\u4e00-\\u9fa5A-Za-z0-9·（）()]{2,24})', 'g')
        let pm
        while ((pm = probeRe.exec(source)) !== null) {
          const side = map[pm[1]]
          const candidate = pm[2].replace(/[（(].*$/, '').trim()
          if (side && plausiblePersonName(candidate)) put(candidate, side)
        }
        const plainRe = new RegExp('(' + labelPattern + ')([\\u4e00-\\u9fa5]{2,4})(?=[，,。；;、\\s]|与|和|向|诉|因|系)', 'g')
        while ((pm = plainRe.exec(source)) !== null) {
          const side = map[pm[1]]
          const prefix = source.slice(Math.max(0, pm.index - 2), pm.index)
          if (/[令求请责促告催通]/.test(prefix)) continue
          if (side && plausiblePersonName(pm[2])) put(pm[2], side)
        }
        const tokens = Object.keys(map).sort(function (a, b) { return b.length - a.length })
        const aliasAlt = tokens.map(escapeRegExp).join('|')
        return { map: map, labels: labels, tokens: tokens, alt: aliasAlt, beforeNames: beforeNames }
      }

      function makePartyLegend(aliases) {
        return ['甲', '乙'].map(function (side) {
          const names = aliases.labels[side].filter(function (t) { return t !== side && t !== side + '方' && t !== side + '公司' && t.length > 1 })
          return side + (names.length ? ' ← ' + names.slice(0, 4).join(' / ') : '')
        }).join('；')
      }

      function cleanMatterValue(value) {
        let s = cleanText(value || '')
          .replace(/^[\s，,、：:；;。.]+/, '')
          .replace(/[，,；;。.]+$/, '')
          .replace(/的(?:权利|请求权|主张)$/, '')
          .replace(/^(?:其|该|此)/, '')
        if (s.length > 110) s = s.slice(0, 107) + '…'
        return s
      }

      function detectRelationFromRest(rawRest, ctx) {
        let d = String(rawRest || '').replace(/^[\s，,、：:；;。.]+/, '').trim()
        if (!d) return null
        d = d.replace(/^(?:而|但是?|且|并且|并|同时|又|也|还|则|故|因此)+/, '').trim()
        if (!d) return null
        const consent = /^(?:未(?:经|取得|征得)[^，。；]{0,20}?同意|经[^，。；]{0,20}?同意后?|在[^，。；]{0,20}?内)/.exec(d)
        let core = consent ? d.slice(consent[0].length).trim() : d
        core = core.replace(/^[，,、：:；;的]+/, '').trim()
        if (!core) return null
        const stripParty = function (s) {
          const out = String(s || '').replace(new RegExp('^\\s*(?:' + ctx.partyAlt + ')\\s*'), '').replace(/^[，,、：:]+/, '').trim()
          return out
        }
        const mval = function (s) { return cleanMatterValue(stripParty(s)) }

        // 1. 无请求权（不能要求对方为或不为）
        let m = /^(?:也|又|还|仍)?(?:无权|无权利|没有(?:该项)?(?:请求)?权|没有权利|不享有(?:该项)?请求权|不享有权利|不享有|不得|不能|不可以|不可)(?:向[^，。；]{0,10}?)?(?:要求|请求|诉请|主张|催告|催促|责令)(.*)$/.exec(core)
        if (m) return { kind: 'noRight', matter: mval(m[1]) || cleanMatterValue(core), rule: 'negative-request', score: 95 }
        if (/^(?:也|又|还|仍)?(?:对[^，。；]{0,12})?(?:没有|无|不享有)(?:任何)?(?:请求|要求)权/.test(core)) return { kind: 'noRight', matter: cleanMatterValue(core), rule: 'no-claim-nominal', score: 95 }

        // 2. 无能力（不能单方改变法律关系）
        m = /^(?:也|又|还|仍)?(?:无权|无权利|没有权利|没有资格|无资格|没有权力|不享有(?:该项)?(?:权力|权利|资格)?|不得|不能|不可以|不可|禁止)(.*)$/.exec(core)
        if (m) {
          const after = m[1].replace(/^(?:以|通过)?(?:自己|其)?(?:的)?(?:单方|单独|擅自|任意|自行)?/, '').replace(/^[，,、：:\s]+/, '').trim()
          if (POWER_VERB_RE.test(after)) return { kind: 'disability', matter: cleanMatterValue(after), rule: 'negative-power', score: 95 }
        }
        if (/^(?:也|又|还|仍)?(?:对?[^，。；]{0,10})?(?:没有|无|不享有)[^，。；]{0,8}?(?:解除权|撤销权|终止权|追认权|处分权|变更权)/.test(core)) return { kind: 'disability', matter: cleanMatterValue(core), rule: 'no-power-nominal', score: 95 }

        // 3. 豁免（自己的法律地位不受对方单方改变）
        if (/^(?:的|其)?[^。；]{0,40}?(?:不受|不受任何|不被|免于|不得被)[^。；]{0,40}?(?:单方|擅自|任意)?[^。；]{0,10}?(?:变更|解除|撤销|改变|影响|干涉|侵害|支配|约束|处分)/.test(core)) return { kind: 'immunity', matter: cleanMatterValue(core), rule: 'not-subject-to-change', score: 90 }

        // 4. 责任（自己的法律地位可被对方单方改变）
        if (/^(?:的|其)?[^。；]{0,30}?(?:可被|能被|可以被|可受|须受|受)[^。；]{0,30}?(?:单方)?[^。；]{0,12}?(?:变更|解除|撤销|改变|影响|支配|处分)/.test(core)) return { kind: 'liability', matter: cleanMatterValue(core), rule: 'subject-to-change', score: 88 }

        // 5. 权利 / 请求权
        let cm = CLAIM_FORM.exec(core)
        if (cm) {
          const tail = core.slice(cm[0].length)
          return { kind: 'claimRight', matter: mval(tail) || cleanMatterValue(core), rule: 'request-cue', score: 70 }
        }
        if (/^(?:对[^，。；]{0,12}?)?(?:享有|有|拥有)[^，。；]{0,24}?(?:请求权|要求权)/.test(core) || /^(?:请求|要求)权/.test(core)) return { kind: 'claimRight', matter: cleanMatterValue(core), rule: 'claim-nominal', score: 70 }

        // 6. 有权 / 可以 + 动词：先分出权力、请求权，其余按特权（自由）处理
        let am = ALLOW_FORM.exec(core)
        if (am) {
          const after = core.slice(am[0].length).replace(/^[\s，,、：:]+/, '').replace(/^的/, '').trim()
          if (after) {
            if (/^(?:获得|取得|收取|领取|受领|追偿|追索|索赔|主张|收回|追回|接受)/.test(after)) return { kind: 'claimRight', matter: cleanMatterValue(after), rule: 'entitlement-action', score: 70 }
            if (POWER_VERB_RE.test(after)) return { kind: 'power', matter: cleanMatterValue(after), rule: 'power-modal', score: 60 }
            if (/(?:所有权|用益物权|担保物权|债权|知识产权|股权|人格权|身份权|继承权|受遗赠权)/.test(after) && after.length <= 32) return { kind: 'claimRight', matter: cleanMatterValue(after), rule: 'entitlement-bundle', score: 65 }
            return { kind: 'privilege', matter: cleanMatterValue(after), rule: 'liberty-modal', score: 30 }
          }
        }

        // 7. 无义务 → 特权（自由）
        if (/^(?:也|又|还|仍)?(?:无|没有|不负有|不承担|无须|无需|不必|免于)(?:任何)?(?:义务|责任)/.test(core)) return { kind: 'privilege', matter: cleanMatterValue(core), rule: 'no-obligation', score: 55 }

        // 8. 义务（应当 / 必须 / 不得 / 负有……义务）
        let dm = DUTY_FORM.exec(core)
        if (dm) {
          const after = core.slice(dm[0].length).replace(/^[\s，,、：:]+/, '').replace(/的?义务$/, '').replace(/[，,；;。.]+$/, '').trim()
          if (after) return { kind: 'duty', matter: cleanMatterValue(after), rule: 'duty-modal', score: 40 }
        }
        return null
      }

      function scanClause(clause, ctx) {
        let best = null
        // “请求判令被告…… / 要求乙方……”：请求权人是申请方，被点名的相对方处于其请求的对象位置。
        const ask = new RegExp('^(?:请求(?:法院)?(?:判令|判决|裁定)?|诉请|判令|责令|要求)\\s*(' + ctx.partyAlt + ')(.*)$').exec(clause)
        if (ask && ctx.aliasMap[ask[1]]) {
          const object = ctx.aliasMap[ask[1]]
          const claimant = object === '甲' ? '乙' : '甲'
          const matter = cleanMatterValue(ask[2])
          if (matter) best = { holder: claimant, kind: 'claimRight', matter: matter, rule: 'request-with-object', score: 72, pos: -1 }
        }
        const re = new RegExp(ctx.partyAlt, 'g')
        let m
        while ((m = re.exec(clause)) !== null) {
          const holder = ctx.aliasMap[m[0]]
          if (!holder) { if (m[0].length === 0) re.lastIndex++; continue }
          const rest = clause.slice(m.index + m[0].length)
          const det = detectRelationFromRest(rest, ctx)
          if (det) {
            const cand = { holder: holder, kind: det.kind, matter: det.matter, rule: det.rule, score: det.score, pos: m.index }
            if (!best || cand.score > best.score || (cand.score === best.score && cand.pos < best.pos)) best = cand
          }
        }
        return best
      }

      function deriveCaseTitle(text, fileName) {
        const base = String(fileName || '').replace(/\.[^.]+$/, '').trim()
        const lines = String(text || '').split(/\n+/).map(function (x) { return x.trim() }).filter(Boolean)
        for (let i = 0; i < Math.min(lines.length, 6); i++) {
          const s = lines[i].replace(/^[（(]?[一二三四五六七八九十0-9]+[）)、.．]\s*/, '').trim()
          if (s.length >= 4 && s.length <= 50 && /(?:纠纷|案例|合同|协议|案)$/.test(s) && !/判决书|裁定书|调解书/.test(s)) return s
        }
        return base || '上传案例'
      }

      function extractFromText(rawText, options) {
        const opts = options || {}
        const raw = normalizeDocumentText(rawText)
        if (!raw) throw new Error('文档中没有可识别的文字。')
        const aliases = buildPartyAliases(raw)
        const ctx = { aliasMap: aliases.map, partyAlt: aliases.alt, legend: makePartyLegend(aliases) }
        const units = raw.split(/\n+|[。！？!?；;]+/).map(function (x) { return x.replace(/^[\s\d]*[、.．)）]\s*/, '').trim() }).filter(Boolean)
        const facts = []
        const seen = Object.create(null)
        const unmatched = []
        let clauseCount = 0
        let unmatchedTotal = 0
        const legalCue = /有权|可以|可(?!能)|应当|应(?!收)|必须|须|义务|责任|不得|禁止|请求|要求|解除|撤销|转让|许可|追认|放弃|免除|无权|享有/
        units.forEach(function (unit, unitIndex) {
          unit.split(/[，,]+/).map(function (x) { return x.trim() }).filter(Boolean).forEach(function (clause) {
            clauseCount++
            const hit = scanClause(clause, ctx)
            if (hit && hit.matter) {
              const norm = cleanText(hit.matter)
              const key = hit.holder + '|' + hit.kind + '|' + norm.toLocaleLowerCase('zh-CN')
              if (!seen[key]) {
                seen[key] = true
                facts.push({ id: 'F' + (facts.length + 1), holder: hit.holder, kind: hit.kind, matter: norm, note: '自动提炼 · 原文第 ' + (unitIndex + 1) + ' 段', source: clause, rule: hit.rule })
              }
            } else if (legalCue.test(clause) && new RegExp(ctx.partyAlt).test(clause)) {
              unmatchedTotal++
              if (unmatched.length < 16) unmatched.push({ sentence: unitIndex + 1, text: clause })
            }
          })
        })
        const warnings = []
        if (!facts.length) warnings.push('未自动识别到可用关系。请检查原文是否使用甲/乙、原告/被告、甲方/乙方等称谓；仍可在「02 · 添加法律关系」手动建模。')
        if (unmatchedTotal) warnings.push('有 ' + unmatchedTotal + ' 个含法律措辞的片段没有被规则命中，已列出供人工核对；规则只作初稿，不替代法律判断。')
        return {
          title: deriveCaseTitle(raw, opts.fileName),
          chars: raw.length,
          units: units.length,
          clauses: clauseCount,
          facts: facts,
          unmatched: unmatched,
          unmatchedTotal: unmatchedTotal,
          partyLegend: ctx.legend,
          warnings: warnings,
          preview: raw.slice(0, 280),
          engine: 'local-rule-v1',
        }
      }

      async function inflateRawBytes(bytes) {
        if (typeof DecompressionStream === 'undefined') throw new Error('当前环境不支持本地解压 DOCX（缺少 DecompressionStream）。')
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
        return new Uint8Array(await new Response(stream).arrayBuffer())
      }

      function xmlToPlainText(xml) {
        const cleaned = String(xml)
          .replace(/<w:instrText\b[^>]*>[\s\S]*?<\/w:instrText>/g, '')
          .replace(/<w:del\b[^>]*>[\s\S]*?<\/w:del>/g, '')
          .replace(/<w:delText\b[^>]*>[\s\S]*?<\/w:delText>/g, '')
        const tokenRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/>|<w:br\b[^>]*\/>|<\/w:p>|<\/w:tc>|<\/w:tr>/g
        let out = ''
        let m
        while ((m = tokenRe.exec(cleaned)) !== null) {
          if (m[1] !== undefined) out += decodeXmlEntities(m[1])
          else if (/^<w:tab/.test(m[0])) out += '\t'
          else if (/^<w:br|^<\/w:p|^<\/w:tr/.test(m[0])) out += '\n'
          else if (/^<\/w:tc/.test(m[0])) out += '\t'
        }
        return out.replace(/\n[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
      }

      async function extractDocxText(input) {
        let buffer
        if (input instanceof ArrayBuffer) buffer = input
        else if (input && input.buffer) buffer = input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength)
        else throw new Error('DOCX 输入必须是 ArrayBuffer 或 Uint8Array。')
        if (buffer.byteLength < 22) throw new Error('文件太小，不是有效的 DOCX。')
        const view = new DataView(buffer)
        let eocd = -1
        for (let i = view.byteLength - 22; i >= Math.max(0, view.byteLength - 65557); i--) {
          if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
        }
        if (eocd < 0) throw new Error('未找到 DOCX 的 ZIP 目录（可能不是 .docx 或文件已损坏）。')
        const total = view.getUint16(eocd + 10, true)
        let p = view.getUint32(eocd + 16, true)
        const decoder = new TextDecoder('utf-8')
        let target = null
        for (let i = 0; i < total; i++) {
          if (p + 46 > view.byteLength || view.getUint32(p, true) !== 0x02014b50) break
          const method = view.getUint16(p + 10, true)
          const compSize = view.getUint32(p + 20, true)
          const nameLen = view.getUint16(p + 28, true)
          const extraLen = view.getUint16(p + 30, true)
          const commentLen = view.getUint16(p + 32, true)
          const localOff = view.getUint32(p + 42, true)
          const name = decoder.decode(new Uint8Array(buffer, p + 46, nameLen))
          if (name === 'word/document.xml' || (!target && /^word\/document\d*\.xml$/.test(name))) target = { method: method, compSize: compSize, localOff: localOff, name: name }
          p += 46 + nameLen + extraLen + commentLen
        }
        if (!target) throw new Error('不是有效的 DOCX（未找到 word/document.xml）。')
        const lo = target.localOff
        if (lo + 30 > view.byteLength || view.getUint32(lo, true) !== 0x04034b50) throw new Error('DOCX 的 ZIP 文件头已损坏。')
        const lNameLen = view.getUint16(lo + 26, true)
        const lExtraLen = view.getUint16(lo + 28, true)
        const compressed = new Uint8Array(buffer, lo + 30 + lNameLen + lExtraLen, target.compSize)
        let bytes
        if (target.method === 0) bytes = compressed
        else if (target.method === 8) bytes = await inflateRawBytes(compressed)
        else throw new Error('DOCX 使用了暂不支持的 ZIP 压缩方式：' + target.method)
        const text = xmlToPlainText(decoder.decode(bytes))
        if (!text.trim()) throw new Error('DOCX 中没有提取到可识别的文字。')
        return text
      }

      async function readCaseDocumentFile(file) {
        if (!file) throw new Error('未选择文件。')
        const name = file.name || '案例文档'
        const ext = (name.split('.').pop() || '').toLowerCase()
        if (ext === 'docx') return { text: normalizeDocumentText(await extractDocxText(await file.arrayBuffer())), format: 'docx' }
        if (['txt', 'md', 'markdown', 'text', 'json', 'csv'].indexOf(ext) >= 0) return { text: normalizeDocumentText(await file.text()), format: ext }
        if (ext === 'html' || ext === 'htm') {
          const html = await file.text()
          const plain = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '').replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, '\n').replace(/<br\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
          return { text: normalizeDocumentText(decodeXmlEntities(plain)), format: 'html' }
        }
        if (ext === 'pdf') throw new Error('本地识别目前不解析 PDF。请先把正文另存为 DOCX 或 TXT，再上传；仍然不需要 token。')
        if (ext === 'doc') throw new Error('旧版 .doc 二进制格式暂不支持。请另存为 .docx 或 .txt 后重试。')
        if (file.type && file.type.indexOf('text/') === 0) return { text: normalizeDocumentText(await file.text()), format: 'text' }
        throw new Error('暂不支持 .' + ext + ' 文件。请上传 .docx / .txt / .md / .html；PDF 请先另存为 DOCX 或 TXT。')
      }

      window.__hohfeldCore = { ORDER: ORDER, CONCEPTS: CONCEPTS, PAIRS: PAIRS, GUIDES: GUIDES, fillRoles: fillRoles, analyzeCase: analyzeCase, checkPair: checkPair, extractFromText: extractFromText, extractDocxText: extractDocxText, readCaseDocumentFile: readCaseDocumentFile, normalizeDocumentText: normalizeDocumentText }

      // ===================== 示例案例与本地存储 =====================
      const STORAGE_KEY = 'dsh-hohfeld-matrix-case-v1'

      const LAND_CASE = {
        title: '甲的土地案',
        facts: [
          { id: 'L1', holder: '甲', kind: 'claimRight', matter: '乙进入甲的土地', note: '排除他人进入' },
          { id: 'L2', holder: '甲', kind: 'privilege', matter: '甲自己进入该土地', note: '自己使用' },
          { id: 'L3', holder: '甲', kind: 'power', matter: '许可乙进入或转让该土地', note: '单方改变法律关系' },
          { id: 'L4', holder: '甲', kind: 'immunity', matter: '改变甲对该土地的法律地位', note: '不受乙单方支配' },
        ],
      }

      const CONFLICT_CASE = {
        title: '冲突校验演示 · 准入争议',
        facts: [
          { id: 'C1', holder: '甲', kind: 'claimRight', matter: '乙进入甲的土地', note: '甲要求乙不得进入' },
          { id: 'C2', holder: '乙', kind: 'privilege', matter: '乙进入甲的土地', note: '乙主张自己有权进入' },
        ],
      }

      const BLANK_CASE = { title: '我的案件', facts: [] }

      function cloneCase(src) {
        return { title: src.title, facts: src.facts.map(function (f) { return { id: f.id, holder: f.holder, kind: f.kind, matter: f.matter, note: f.note || '' } }) }
      }

      function getPreset(name) {
        if (name === 'conflict') return cloneCase(CONFLICT_CASE)
        if (name === 'blank') return cloneCase(BLANK_CASE)
        return cloneCase(LAND_CASE)
      }

      function loadInitialCase() {
        try {
          const raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY)
          if (raw) {
            const parsed = JSON.parse(raw)
            const test = analyzeCase(parsed)
            return { title: test.title, facts: test.facts }
          }
        } catch (e) { /* fall through to teaching case */ }
        return getPreset('land')
      }

      // ===================== 样式 =====================
      const CSS = `
.hm-root {
  --hm-bg: #07111f; --hm-panel: #0f1d33; --hm-panel2: #14263f; --hm-line: rgba(151,176,218,.18);
  --hm-text: #e9effc; --hm-muted: #97a9c9; --hm-gold: #f2c66d; --hm-gold-bg: rgba(242,198,109,.13);
  --hm-cyan: #7bd3f7; --hm-cyan-bg: rgba(123,211,247,.11); --hm-red: #ff9a9a; --hm-red-bg: rgba(255,120,130,.12);
  --hm-green: #85e2b5; --hm-green-bg: rgba(133,226,181,.11); --hm-amber: #ffd27a;
  height: 100%; min-height: 100%; overflow: auto; box-sizing: border-box; padding: 24px 24px 60px;
  color: var(--hm-text); background: radial-gradient(1100px 520px at 8% -12%, #193453 0%, #0a1628 48%, var(--hm-bg) 100%);
  font-family: "Segoe UI", "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif; line-height: 1.5;
}
.hm-root * { box-sizing: border-box; }
.hm-root h1, .hm-root h2, .hm-root h3, .hm-root p { margin: 0; }
.hm-root button { font: inherit; }
.hm-wrap { max-width: 1460px; margin: 0 auto; }
.hm-hero { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; }
.hm-kicker { color: var(--hm-gold); font-size: 11px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
.hm-title { font-family: Georgia, "Songti SC", "SimSun", serif; font-size: clamp(25px, 3.2vw, 36px); letter-spacing: .01em; margin-top: 5px !important; font-weight: 700; }
.hm-title span { color: var(--hm-gold); }
.hm-sub { color: var(--hm-muted); font-size: 13.5px; margin-top: 7px !important; max-width: 780px; }
.hm-no-bill { display: inline-flex; align-items: center; gap: 7px; border: 1px solid rgba(133,226,181,.36); color: var(--hm-green); background: var(--hm-green-bg); border-radius: 999px; padding: 6px 12px; font-size: 11.5px; font-weight: 700; white-space: nowrap; }
.hm-no-bill i { width: 6px; height: 6px; border-radius: 99px; background: var(--hm-green); display: inline-block; }
.hm-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px; }
.hm-metric { border: 1px solid var(--hm-line); border-radius: 12px; background: rgba(16,32,55,.76); padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; }
.hm-metric span { font-size: 11px; color: var(--hm-muted); letter-spacing: .06em; }
.hm-metric strong { font-size: 22px; font-weight: 800; color: var(--hm-text); }
.hm-metric.is-danger strong { color: var(--hm-red); }
.hm-metric.is-warn strong { color: var(--hm-amber); }
.hm-metric.is-ok strong { color: var(--hm-green); }
.hm-layout { display: grid; grid-template-columns: minmax(300px, 382px) minmax(0, 1fr); gap: 16px; align-items: start; }
.hm-card { background: linear-gradient(180deg, rgba(21,39,66,.94), rgba(12,25,44,.95)); border: 1px solid var(--hm-line); border-radius: 16px; box-shadow: 0 16px 45px rgba(0,0,0,.24); padding: 15px; }
.hm-card + .hm-card { margin-top: 14px; }
.hm-panel-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.hm-panel-title { color: var(--hm-gold); font-size: 12px; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.hm-mini { color: var(--hm-muted); font-size: 10.5px; }
.hm-label { display: block; color: var(--hm-muted); font-size: 11.5px; margin: 8px 0 4px; }
.hm-input, .hm-select { width: 100%; color: var(--hm-text); background: #091829; border: 1px solid rgba(152,181,229,.26); border-radius: 8px; padding: 8px 9px; font-size: 13px; outline: none; font-family: inherit; }
.hm-input:focus, .hm-select:focus { border-color: var(--hm-gold); box-shadow: 0 0 0 2px rgba(242,198,109,.12); }
.hm-input::placeholder { color: #60759d; }
.hm-presets { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.hm-preset { cursor: pointer; border: 1px solid rgba(152,181,229,.24); border-radius: 999px; background: rgba(255,255,255,.025); color: var(--hm-text); padding: 5px 10px; font-size: 11.5px; }
.hm-preset:hover { border-color: var(--hm-gold); color: var(--hm-gold); }
.hm-toolbar-row { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; margin-top: 10px; }
.hm-linkbtn { cursor: pointer; border: 0; background: transparent; color: var(--hm-cyan); padding: 0; font-size: 11.5px; text-decoration: underline; text-underline-offset: 3px; }
.hm-grid2 { display: grid; grid-template-columns: .72fr 1.28fr; gap: 9px; }
.hm-kind-help { margin-top: 9px; border: 1px dashed rgba(152,181,229,.22); border-radius: 8px; padding: 8px 9px; background: rgba(255,255,255,.022); font-size: 11.5px; color: var(--hm-muted); display: flex; flex-direction: column; gap: 3px; }
.hm-kind-help b { color: var(--hm-text); font-size: 12.5px; }
.hm-btn { cursor: pointer; border: 1px solid transparent; border-radius: 8px; padding: 8px 12px; font-size: 12.5px; font-weight: 700; }
.hm-btn-primary { background: linear-gradient(135deg, #dba849, var(--hm-gold)); color: #132039; margin-top: 10px; width: 100%; }
.hm-btn-primary:hover { filter: brightness(1.08); }
.hm-btn-ghost { border-color: rgba(152,181,229,.25); background: rgba(255,255,255,.025); color: var(--hm-text); }
.hm-btn-ghost:hover { border-color: var(--hm-gold); }
.hm-facts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; max-height: 560px; overflow: auto; padding-right: 2px; }
.hm-fact { border: 1px solid rgba(152,181,229,.18); background: rgba(255,255,255,.026); border-radius: 10px; padding: 9px 10px; }
.hm-fact-top { display: flex; align-items: center; gap: 6px; }
.hm-fid { font-family: Consolas, monospace; color: var(--hm-gold); font-size: 11.5px; font-weight: 700; }
.hm-fact-holder { color: var(--hm-muted); font-size: 11px; margin-left: auto; }
.hm-kind-pill { border-radius: 999px; border: 1px solid rgba(242,198,109,.35); color: var(--hm-gold); background: var(--hm-gold-bg); font-size: 10.5px; padding: 1px 7px; white-space: nowrap; }
.hm-kind-pill.is-second { border-color: rgba(123,211,247,.35); color: var(--hm-cyan); background: var(--hm-cyan-bg); }
.hm-fact-matter { font-size: 13px; margin-top: 5px; }
.hm-fact-sub { font-size: 10.5px; color: var(--hm-muted); margin-top: 3px; }
.hm-iconbtn { cursor: pointer; border: 0; background: transparent; color: #8193b2; padding: 0 3px; font-size: 16px; line-height: 1; }
.hm-iconbtn:hover { color: var(--hm-red); }
.hm-empty { color: var(--hm-muted); font-size: 12.5px; line-height: 1.8; border: 1px dashed var(--hm-line); border-radius: 10px; padding: 14px; }
.hm-count-badge { background: rgba(255,255,255,.06); border-radius: 999px; padding: 1px 8px; font-size: 11px; color: var(--hm-muted); }
.hm-matrix-scroll { overflow-x: auto; border: 1px solid var(--hm-line); border-radius: 11px; }
.hm-mrow { display: grid; grid-template-columns: 86px repeat(8, minmax(68px, 1fr)); min-width: 735px; }
.hm-mrow + .hm-mrow { border-top: 1px solid var(--hm-line); }
.hm-mhead { background: rgba(255,255,255,.035); }
.hm-mlabel { display: flex; align-items: center; padding: 7px 6px; color: var(--hm-muted); font-size: 10.5px; line-height: 1.35; }
.hm-mheadcell { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 7px 2px; border-left: 1px solid var(--hm-line); text-align: center; }
.hm-mheadcell .hm-zh { font-size: 12.5px; font-weight: 800; color: var(--hm-text); }
.hm-mheadcell .hm-en { font-size: 8.5px; color: var(--hm-muted); letter-spacing: 0; }
.hm-mheadcell.is-second .hm-zh { color: var(--hm-cyan); }
.hm-mheadcell.is-first .hm-zh { color: var(--hm-gold); }
.hm-party { display: flex; flex-direction: column; justify-content: center; padding: 8px 7px; font-size: 13px; font-weight: 800; color: var(--hm-text); }
.hm-party small { color: var(--hm-muted); font-size: 10px; font-weight: 400; margin-top: 1px; }
.hm-cell { cursor: pointer; border: 0; border-left: 1px solid var(--hm-line); background: transparent; color: var(--hm-text); min-height: 58px; padding: 6px 2px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; }
.hm-cell:hover { background: rgba(255,255,255,.055); }
.hm-cell.has-explicit { background: linear-gradient(180deg, rgba(242,198,109,.16), rgba(242,198,109,.055)); }
.hm-cell.has-derived { background: linear-gradient(180deg, rgba(123,211,247,.13), rgba(123,211,247,.04)); }
.hm-cell.has-explicit.has-derived { background: linear-gradient(135deg, rgba(242,198,109,.17), rgba(123,211,247,.11)); }
.hm-cell.is-selected { outline: 2px solid var(--hm-gold); outline-offset: -2px; }
.hm-chip { font-size: 9.5px; white-space: nowrap; border-radius: 999px; padding: 1px 5px; line-height: 1.45; }
.hm-chip-ex { color: var(--hm-gold); background: rgba(242,198,109,.14); }
.hm-chip-de { color: var(--hm-cyan); background: rgba(123,211,247,.12); }
.hm-dash { color: #496185; font-size: 16px; }
.hm-legend-line { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; color: var(--hm-muted); font-size: 11px; margin-top: 8px; }
.hm-dotap { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; vertical-align: 0; }
.hm-selected { border: 1px solid rgba(242,198,109,.24); background: rgba(242,198,109,.05); border-radius: 10px; padding: 10px 12px; margin-top: 11px; }
.hm-selected-empty { border-style: dashed; border-color: var(--hm-line); background: rgba(255,255,255,.02); color: var(--hm-muted); font-size: 12px; }
.hm-selected-kicker { color: var(--hm-gold); font-size: 10px; letter-spacing: .12em; font-weight: 800; text-transform: uppercase; }
.hm-selected-title { font-size: 14px; font-weight: 800; margin-top: 2px; }
.hm-selected-title small { color: var(--hm-muted); font-size: 10.5px; font-weight: 400; margin-left: 5px; }
.hm-selected p { color: var(--hm-muted); font-size: 12px; margin: 5px 0; }
.hm-selected-row { font-size: 11.5px; margin-top: 3px; color: var(--hm-text); }
.hm-selected-row b { color: var(--hm-muted); font-weight: 600; margin-right: 4px; }
.hm-guide-grid { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 10px; margin-top: 10px; }
.hm-guide-box { border: 1px solid rgba(152,181,229,.16); border-radius: 9px; background: rgba(4,15,28,.4); padding: 9px 10px; }
.hm-guide-title { color: var(--hm-gold); font-size: 12px; font-weight: 800; margin-bottom: 5px; }
.hm-guide-standard { color: var(--hm-text); font-size: 11.5px; line-height: 1.65; }
.hm-why-list { margin-top: 7px; display: flex; flex-direction: column; gap: 6px; }
.hm-why-item { font-size: 11.5px; line-height: 1.7; color: #d4e0f4; border-left: 2px solid rgba(242,198,109,.45); padding-left: 7px; }
.hm-why-item.is-derived { border-left-color: rgba(123,211,247,.55); }
.hm-why-item b { color: var(--hm-gold); margin-right: 4px; }
.hm-why-item.is-derived b { color: var(--hm-cyan); }
.hm-guide-empty { margin-top: 7px; color: var(--hm-muted); font-size: 11.5px; line-height: 1.7; border: 1px dashed var(--hm-line); border-radius: 7px; padding: 6px 8px; }
.hm-needs { margin: 5px 0 0; padding-left: 17px; color: var(--hm-text); font-size: 11.5px; line-height: 1.7; }
.hm-needs li { margin: 4px 0; }
.hm-caution { margin-top: 7px; color: var(--hm-amber); font-size: 11px; line-height: 1.65; }
.hm-howto { margin-top: 8px; border-top: 1px dashed var(--hm-line); padding-top: 7px; color: var(--hm-muted); font-size: 11px; line-height: 1.65; display: flex; flex-direction: column; gap: 3px; }
.hm-howto b { color: var(--hm-text); }
.hm-kind-open { cursor: pointer; text-align: left; font-family: inherit; appearance: none; }
.hm-kind-open:hover { background: rgba(242,198,109,.22); border-color: var(--hm-gold); }
.hm-draft-open { margin-top: 3px; text-align: left; align-self: flex-start; }
.hm-open-hint { color: var(--hm-muted); font-size: 10.5px; margin-top: 6px; }
.hm-pairs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
.hm-pair { border: 1px solid rgba(123,211,247,.21); border-radius: 999px; color: var(--hm-cyan); background: rgba(123,211,247,.05); font-size: 10.5px; padding: 1px 8px; }
.hm-h2 { font-size: 14px; font-weight: 800; margin-bottom: 8px; }
.hm-matter { border: 1px solid var(--hm-line); border-radius: 11px; padding: 10px 12px; background: rgba(255,255,255,.023); margin-top: 8px; }
.hm-matter.is-conflict { border-color: rgba(255,120,130,.48); background: rgba(255,120,130,.055); }
.hm-matter.is-warning { border-color: rgba(255,210,122,.3); }
.hm-matter-head { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; flex-wrap: wrap; }
.hm-matter-title { font-size: 13px; font-weight: 700; }
.hm-matter-title b { color: var(--hm-muted); font-weight: 500; font-size: 10.5px; letter-spacing: .08em; margin-right: 5px; }
.hm-badge { font-size: 10.5px; border-radius: 999px; padding: 1px 8px; white-space: nowrap; border: 1px solid transparent; }
.hm-badge-single { color: var(--hm-cyan); background: var(--hm-cyan-bg); border-color: rgba(123,211,247,.25); }
.hm-badge-consistent { color: var(--hm-green); background: var(--hm-green-bg); border-color: rgba(133,226,181,.25); }
.hm-badge-conflict { color: var(--hm-red); background: var(--hm-red-bg); border-color: rgba(255,154,154,.3); }
.hm-badge-warning { color: var(--hm-amber); background: rgba(255,210,122,.08); border-color: rgba(255,210,122,.3); }
.hm-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 8px; }
.hm-side { border-left: 2px solid rgba(151,176,218,.23); padding-left: 8px; }
.hm-side-title { font-weight: 700; font-size: 12px; }
.hm-side-row { font-size: 11px; color: var(--hm-muted); margin-top: 3px; line-height: 1.7; }
.hm-side-row b { color: var(--hm-text); font-weight: 600; }
.hm-tag { display: inline-block; border-radius: 4px; padding: 0 4px; margin: 1px 2px 1px 0; font-size: 10px; line-height: 1.6; }
.hm-tag-explicit { color: var(--hm-gold); background: var(--hm-gold-bg); }
.hm-tag-derived { color: var(--hm-cyan); background: var(--hm-cyan-bg); }
.hm-issue { margin-top: 7px; padding: 6px 8px; border-radius: 7px; font-size: 11.5px; line-height: 1.65; }
.hm-issue.error { color: #ffc6c9; background: rgba(255,120,130,.11); border-left: 2px solid var(--hm-red); }
.hm-issue.warn { color: #ffe3aa; background: rgba(255,210,122,.075); border-left: 2px solid var(--hm-amber); }
.hm-export { display: flex; flex-direction: column; gap: 8px; }
.hm-export-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.hm-memo-details { margin-top: 4px; }
.hm-memo-details summary { cursor: pointer; color: var(--hm-cyan); font-size: 11.5px; }
.hm-memo { max-height: 300px; overflow: auto; background: #06101e; border: 1px solid var(--hm-line); border-radius: 8px; padding: 10px; color: #c5d4ee; font-size: 10.5px; line-height: 1.65; white-space: pre-wrap; font-family: Consolas, "Courier New", monospace; }
.hm-status { margin-top: 9px; color: var(--hm-muted); font-size: 11px; min-height: 17px; }
.hm-import-zone { border: 1px dashed rgba(123,211,247,.32); border-radius: 10px; padding: 10px 12px; background: rgba(123,211,247,.035); }
.hm-import-lead { color: var(--hm-muted); font-size: 11.5px; line-height: 1.7; margin: 0 0 7px; }
.hm-filebtn { display: inline-flex; align-items: center; cursor: pointer; margin: 0; }
.hm-import-summary { margin-top: 9px; border: 1px solid rgba(133,226,181,.26); border-radius: 9px; background: rgba(133,226,181,.045); padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; }
.hm-import-head { font-size: 12px; font-weight: 700; color: #d9e5f6; word-break: break-all; }
.hm-import-stat { font-size: 11px; color: var(--hm-green); }
.hm-import-legend { font-size: 10.5px; color: var(--hm-cyan); }
.hm-import-list { display: flex; flex-direction: column; gap: 2px; margin-top: 2px; }
.hm-import-fact { font-size: 11px; color: #d4e0f4; line-height: 1.6; }
.hm-import-fact b { color: var(--hm-gold); font-weight: 600; }
.hm-import-warning { font-size: 10.5px; color: var(--hm-amber); line-height: 1.65; }
.hm-import-error { margin-top: 8px; color: #ffc6c9; background: rgba(255,120,130,.09); border-radius: 7px; padding: 6px 8px; font-size: 11px; line-height: 1.6; }
.hm-import-details { font-size: 10.5px; color: var(--hm-muted); margin-top: 2px; }
.hm-import-details summary { cursor: pointer; color: var(--hm-cyan); }
.hm-import-unmatched { margin-top: 4px; display: flex; flex-direction: column; gap: 2px; color: #ffe3aa; line-height: 1.6; }
.hm-import-pre { margin: 5px 0 0; max-height: 130px; overflow: auto; white-space: pre-wrap; background: #06101e; border: 1px solid var(--hm-line); border-radius: 7px; padding: 6px 8px; color: #c5d4ee; font-size: 10px; line-height: 1.6; }
.hm-footer { color: #7990b4; font-size: 11px; margin-top: 18px; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
@media (max-width: 1080px) { .hm-layout { grid-template-columns: 1fr; } .hm-facts { max-height: 320px; } .hm-guide-grid { grid-template-columns: 1fr; } }
@media (max-width: 680px) { .hm-root { padding: 16px 12px 45px; } .hm-metrics { grid-template-columns: 1fr 1fr; } .hm-sides { grid-template-columns: 1fr; } .hm-grid2 { grid-template-columns: 1fr; } }
`

      // ===================== 小部件 =====================
      function Metric(props) {
        return h('div', { className: 'hm-metric ' + (props.tone || '') },
          h('span', null, props.label),
          h('strong', { 'data-testid': props.testid }, props.value))
      }

      function PresetButton(props) {
        return h('button', { type: 'button', className: 'hm-preset', onClick: props.onClick, 'data-testid': props.testid }, props.label)
      }

      // ===================== 主工作台 =====================
      function HohfeldWorkbench() {
        const [caseData, setCaseData] = useState(loadInitialCase)
        const [holder, setHolder] = useState('甲')
        const [kind, setKind] = useState('claimRight')
        const [matter, setMatter] = useState('')
        const [note, setNote] = useState('')
        const [message, setMessage] = useState('已载入「甲的土地案」。编辑左侧事实，或点「冲突校验」查看校验如何工作。')
        const [selected, setSelected] = useState(null)
        const [savedAt, setSavedAt] = useState('')
        const [importReport, setImportReport] = useState(null)
        const [importBusy, setImportBusy] = useState(false)

        const analysis = useMemo(function () { return analyzeCase(caseData) }, [caseData])
        const stats = analysis.stats
        const parties = analysis.parties
        const draftConcept = CONCEPTS[kind]

        useEffect(function () {
          try {
            window.localStorage && window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title: caseData.title, facts: caseData.facts }))
            const d = new Date()
            const pad = function (n) { return String(n).padStart(2, '0') }
            setSavedAt(pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()))
          } catch (e) { /* storage is optional */ }
        }, [caseData])

        function changeTitle(e) {
          const value = e.target.value
          setCaseData(function (prev) { return { title: value, facts: prev.facts } })
        }

        function loadPreset(name) {
          setCaseData(getPreset(name))
          setSelected(null)
          setImportReport(null)
          if (name === 'conflict') setMessage('已载入冲突演示：甲主张权利，乙却主张特权——看校验区会亮红灯。')
          else if (name === 'blank') setMessage('画布已清空。请从「添加法律关系」开始建模。')
          else setMessage('已载入「甲的土地案」：甲的四个第一/第二阶位置自动补齐为乙的对应位置。')
        }

        async function handleDocumentFile(e) {
          const file = e && e.target && e.target.files && e.target.files[0]
          if (e && e.target) e.target.value = ''
          if (!file) return
          setImportBusy(true)
          setMessage('正在本地读取「' + file.name + '」…不调用任何模型或外部 API。')
          try {
            const read = await readCaseDocumentFile(file)
            const result = extractFromText(read.text, { fileName: file.name })
            if (!result.facts.length) {
              setImportReport(Object.assign({ fileName: file.name, format: read.format, applied: false }, result))
              setMessage('已读取「' + file.name + '」' + result.chars + ' 字（' + read.format + '），但未自动提炼出可确认的关系；当前画布未改动。可查看未归类片段后手动添加。')
              return
            }
            const cleanFacts = result.facts.map(function (f) { return { id: f.id, holder: f.holder, kind: f.kind, matter: f.matter, note: f.note } })
            setCaseData({ title: result.title, facts: cleanFacts })
            setSelected(null)
            setImportReport(Object.assign({ fileName: file.name, format: read.format, applied: true }, result))
            setMatter('')
            setNote('')
            setMessage('已本地识别「' + file.name + '」（' + result.chars + ' 字，' + read.format + '）：提炼 ' + cleanFacts.length + ' 条法律关系并自动生成矩阵；识别过程 0 token、0 网络。')
          } catch (err) {
            const detail = err && err.message ? err.message : String(err)
            setImportReport({ fileName: file.name, error: detail })
            setMessage('文档识别失败：' + detail)
          } finally {
            setImportBusy(false)
          }
        }

        function addFact(e) {
          if (e && e.preventDefault) e.preventDefault()
          const text = matter.trim()
          if (!text) { setMessage('请先填写「行为 / 客体 / 事项」，例如：乙进入甲的土地。'); return }
          const used = caseData.facts.map(function (f) { const m = /^F(\d+)$/.exec(f.id); return m ? parseInt(m[1], 10) : 0 })
          const next = Math.max.apply(null, [0].concat(used)) + 1
          const newFact = { id: 'F' + next, holder: holder, kind: kind, matter: text, note: note.trim() }
          setCaseData(function (prev) { return { title: prev.title, facts: prev.facts.concat([newFact]) } })
          setMatter('')
          setNote('')
          setMessage('已添加 ' + newFact.id + '：' + holder + ' 的「' + CONCEPTS[kind].zh + '」自动为 ' + otherOf(parties, holder) + ' 补全「' + CONCEPTS[CONCEPTS[kind].correlative].zh + '」对应位置。')
          setSelected({ party: holder, kind: kind })
        }

        function removeFact(id) {
          setCaseData(function (prev) { return { title: prev.title, facts: prev.facts.filter(function (f) { return f.id !== id }) } })
          setMessage('已删除 ' + id + '。')
        }

        function swapParties() {
          setSelected(null)
          setCaseData(function (prev) {
            const facts = prev.facts.map(function (f) { return { id: f.id, holder: otherOf(parties, f.holder), kind: f.kind, matter: f.matter, note: f.note } })
            return { title: prev.title, facts: facts }
          })
          setMessage('已互换甲 ↔ 乙：每条形明示/推定随角色一起镜像。')
        }

        function copyMemo() {
          const text = analysis.markdown
          const fallback = function () {
            try {
              const ta = document.createElement('textarea')
              ta.value = text
              ta.style.position = 'fixed'
              ta.style.opacity = '0'
              document.body.appendChild(ta)
              ta.select()
              const ok = document.execCommand('copy')
              document.body.removeChild(ta)
              setMessage(ok ? '已复制分析备忘 Markdown 到剪贴板。' : '复制失败，请展开 Markdown 预览后手动复制。')
            } catch (err) { setMessage('复制失败，请展开 Markdown 预览后手动复制。') }
          }
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(text).then(function () { setMessage('已复制分析备忘 Markdown 到剪贴板。') }, fallback)
            } else fallback()
          } catch (err) { fallback() }
        }

        function downloadMemo() {
          try {
            const blob = new Blob([analysis.markdown], { type: 'text/markdown;charset=utf-8' })
            const url = URL.createObjectURL(blob)
            const safe = (analysis.title || 'case').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40) || 'case'
            const a = document.createElement('a')
            a.href = url
            a.download = 'hohfeld-' + safe + '.md'
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            setTimeout(function () { URL.revokeObjectURL(url) }, 1000)
            setMessage('已触发下载：hohfeld-' + safe + '.md')
          } catch (err) { setMessage('下载失败：' + (err && err.message ? err.message : String(err))) }
        }

        function selectCell(party, cellKind) {
          setSelected(function (prev) { return prev && prev.party === party && prev.kind === cellKind ? null : { party: party, kind: cellKind } })
        }

        let selectedRow = null
        let selectedCell = null
        if (selected) {
          selectedRow = analysis.rows.find(function (r) { return r.party === selected.party })
          if (selectedRow) selectedCell = selectedRow.cells.find(function (c) { return c.kind === selected.kind })
        }

        const presetLand = function () { loadPreset('land') }
        const presetConflict = function () { loadPreset('conflict') }
        const presetBlank = function () { loadPreset('blank') }

        let importSummary = null
        if (importReport && importReport.error) {
          importSummary = h('div', { className: 'hm-import-error', role: 'alert', 'data-testid': 'hm-import-error' }, '识别失败：' + importReport.error)
        } else if (importReport) {
          const previewFacts = importReport.facts.slice(0, 8).map(function (f) {
            return h('div', { key: f.id, className: 'hm-import-fact', 'data-testid': 'hm-import-fact-' + f.id },
              h('span', { className: 'hm-fid' }, f.id), ' ', f.holder + ' · ' + CONCEPTS[f.kind].zh + ' · ', h('b', null, f.matter))
          })
          const warningNodes = importReport.warnings.map(function (w, i) {
            return h('div', { key: 'w' + i, className: 'hm-import-warning' }, '⚠ ' + w)
          })
          const unmatchedNodes = importReport.unmatched && importReport.unmatched.length
            ? h('details', { className: 'hm-import-details' },
                h('summary', null, '查看未自动归类的片段（' + importReport.unmatchedTotal + '）'),
                h('div', { className: 'hm-import-unmatched', 'data-testid': 'hm-import-unmatched' }, importReport.unmatched.map(function (u, i) {
                  return h('div', { key: 'u' + i, className: 'hm-import-unmatched-line' }, '第 ' + u.sentence + ' 段：' + u.text)
                }))
              )
            : null
          importSummary = h('div', { className: 'hm-import-summary', 'data-testid': 'hm-import-summary' },
            h('div', { className: 'hm-import-head' }, '本地识别结果 · ' + importReport.fileName),
            h('div', { className: 'hm-import-stat', 'data-testid': 'hm-import-stat' }, importReport.chars + ' 字 · ' + String(importReport.format).toUpperCase() + ' · 提炼 ' + importReport.facts.length + ' 条 · 未归档 ' + importReport.unmatchedTotal + ' · 0 token'),
            h('div', { className: 'hm-import-legend' }, '主体映射：' + importReport.partyLegend),
            previewFacts.length ? h('div', { className: 'hm-import-list' }, previewFacts) : null,
            importReport.facts.length > 8 ? h('div', { className: 'hm-mini' }, '另有 ' + (importReport.facts.length - 8) + ' 条已载入上方的矩阵与事实清单。') : null,
            warningNodes,
            unmatchedNodes,
            h('details', { className: 'hm-import-details' }, h('summary', null, '查看识别到的原文摘要'), h('pre', { className: 'hm-import-pre' }, importReport.preview))
          )
        }

        const importCard = h('section', { className: 'hm-card', 'data-testid': 'hm-import-card' },
          h('div', { className: 'hm-panel-head' },
            h('h2', { className: 'hm-panel-title' }, '00 · 上传案例原文档 · 本地识别'),
            h('span', { className: 'hm-mini' }, '0 token · 0 网络')
          ),
          h('div', { className: 'hm-import-zone' },
            h('p', { className: 'hm-import-lead' }, '上传 DOCX / TXT / MD / HTML：浏览器本地解压、切句，用确定性规则提炼法律关系并生成矩阵。识别不调用任何模型，不消耗 token。'),
            h('div', { className: 'hm-toolbar-row' },
              h('label', { className: 'hm-btn hm-filebtn', htmlFor: 'hm-doc-file' }, importBusy ? '读取中…' : '＋ 上传案例原文档'),
              h('input', { id: 'hm-doc-file', type: 'file', accept: '.docx,.txt,.md,.markdown,.html,.htm,.text', style: { display: 'none' }, 'data-testid': 'hm-doc-file', disabled: importBusy, onChange: handleDocumentFile }),
              h('span', { className: 'hm-mini' }, '识别结果是初稿，请逐条复核；PDF 请先另存为 DOCX 或 TXT。')
            ),
            importSummary
          )
        )

        const topMetrics = h('div', { className: 'hm-metrics' },
          h(Metric, { label: '案件事实', value: stats.facts, testid: 'hm-stat-facts' }),
          h(Metric, { label: '不同事项', value: stats.matters, testid: 'hm-stat-matters' }),
          h(Metric, { label: '冲突', value: stats.conflicts, tone: stats.conflicts > 0 ? 'is-danger' : 'is-ok', testid: 'hm-stat-conflicts' }),
          h(Metric, { label: '提示', value: stats.warnings, tone: stats.warnings > 0 ? 'is-warn' : 'is-ok', testid: 'hm-stat-warnings' })
        )

        const titleCard = h('section', { className: 'hm-card' },
          h('div', { className: 'hm-panel-head' },
            h('h2', { className: 'hm-panel-title' }, '01 · 案件信息'),
            h('span', { className: 'hm-mini', 'data-testid': 'hm-saved' }, savedAt ? '本地已保存 ' + savedAt : '本地自动保存')
          ),
          h('label', { className: 'hm-label', htmlFor: 'hm-title' }, '案件标题'),
          h('input', { id: 'hm-title', className: 'hm-input', 'aria-label': '案件标题', 'data-testid': 'hm-title', value: caseData.title, placeholder: '例如：甲的土地案', onChange: changeTitle }),
          h('div', { className: 'hm-presets' },
            h(PresetButton, { label: '示例 · 土地案', testid: 'hm-preset-land', onClick: presetLand }),
            h(PresetButton, { label: '示例 · 冲突校验', testid: 'hm-preset-conflict', onClick: presetConflict }),
            h(PresetButton, { label: '清空画布', testid: 'hm-preset-blank', onClick: presetBlank })
          ),
          h('div', { className: 'hm-toolbar-row' },
            h('button', { type: 'button', className: 'hm-linkbtn', 'data-testid': 'hm-swap', onClick: swapParties }, '互换甲 ↔ 乙'),
            h('span', { className: 'hm-mini' }, '角色对调后，矩阵会随之镜像')
          )
        )

        const addCard = h('form', { className: 'hm-card', onSubmit: addFact },
          h('h2', { className: 'hm-panel-title' }, '02 · 添加法律关系'),
          h('div', { className: 'hm-grid2' },
            h('div', null,
              h('label', { className: 'hm-label', htmlFor: 'hm-holder' }, '主体（谁持有这个位置）'),
              h('select', { id: 'hm-holder', className: 'hm-select', 'aria-label': '持有位置的主体', 'data-testid': 'hm-holder', value: holder, onChange: function (e) { setHolder(e.target.value) } },
                h('option', { value: '甲' }, '甲（对乙）'),
                h('option', { value: '乙' }, '乙（对甲）')
              )
            ),
            h('div', null,
              h('label', { className: 'hm-label', htmlFor: 'hm-kind' }, '霍菲尔德关系类型'),
              h('select', { id: 'hm-kind', className: 'hm-select', 'aria-label': '霍菲尔德关系类型', 'data-testid': 'hm-kind', value: kind, onChange: function (e) { setKind(e.target.value) } },
                h('optgroup', { label: '第一阶 · 权利/义务 与 特权/无权利' }, ORDER.slice(0, 4).map(function (k) {
                  return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en + '（' + CONCEPTS[k].alias + '）')
                })),
                h('optgroup', { label: '第二阶 · 权力/责任 与 豁免/无能力' }, ORDER.slice(4).map(function (k) {
                  return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en + '（' + CONCEPTS[k].alias + '）')
                }))
              )
            )
          ),
          h('label', { className: 'hm-label', htmlFor: 'hm-matter' }, '行为 / 客体 / 事项'),
          h('input', { id: 'hm-matter', className: 'hm-input', 'aria-label': '事项', 'data-testid': 'hm-matter', value: matter, placeholder: '例：乙进入甲的土地（只有文字完全相同的事项才互相校验）', onChange: function (e) { setMatter(e.target.value) } }),
          h('label', { className: 'hm-label', htmlFor: 'hm-note' }, '备注（可选）'),
          h('input', { id: 'hm-note', className: 'hm-input', 'aria-label': '备注（可选）', 'data-testid': 'hm-note', value: note, placeholder: '例：排除他人进入', onChange: function (e) { setNote(e.target.value) } }),
          h('div', { className: 'hm-kind-help' },
            h('b', null, draftConcept.zh + ' · ' + draftConcept.en + '（' + draftConcept.alias + '）'),
            h('span', null, draftConcept.meaning),
            h('span', null, '对应：' + CONCEPTS[draftConcept.correlative].zh + '　｜　对立：' + CONCEPTS[draftConcept.opposite].zh),
            h('button', { type: 'button', className: 'hm-linkbtn hm-draft-open', 'data-testid': 'hm-open-draft-guide', onClick: function () { setSelected({ party: holder, kind: kind }); setMessage('已打开「' + draftConcept.zh + '」格：右侧查看为什么归入它、要成立或改成它需要什么。') } }, '点开「' + draftConcept.zh + '」：为什么归入它 · 要成立/改成它需要什么')
          ),
          h('button', { type: 'submit', className: 'hm-btn hm-btn-primary', 'data-testid': 'hm-add' }, '＋ 添加到建模画布'),
          h('div', { className: 'hm-status', role: 'status', 'aria-live': 'polite', 'data-testid': 'hm-message' }, message)
        )

        const factsList = analysis.facts.length
          ? h('ul', { className: 'hm-facts' }, analysis.facts.map(function (f) {
              const c = CONCEPTS[f.kind]
              const target = otherOf(parties, f.holder)
              return h('li', { key: f.id, className: 'hm-fact', 'data-testid': 'hm-fact-' + f.id },
                h('div', { className: 'hm-fact-top' },
                  h('span', { className: 'hm-fid' }, f.id),
                  h('button', { type: 'button', className: 'hm-kind-pill hm-kind-open' + (c.tier === 'second' ? ' is-second' : ''), 'data-testid': 'hm-fact-open-' + f.id, title: '点开查看：为什么归入「' + c.zh + '」及要成立它需要什么', 'aria-label': '查看 ' + f.holder + ' 对 ' + target + ' 的' + c.zh + '：归类理由与成立要件', onClick: function () { selectCell(f.holder, f.kind) } }, c.zh + ' ' + c.en),
                  h('span', { className: 'hm-fact-holder' }, f.holder + ' → ' + target),
                  h('button', { type: 'button', className: 'hm-iconbtn', 'aria-label': '删除 ' + f.id, title: '删除 ' + f.id, 'data-testid': 'hm-remove-' + f.id, onClick: function () { removeFact(f.id) } }, '×')
                ),
                h('div', { className: 'hm-fact-matter' }, f.matter),
                h('div', { className: 'hm-fact-sub' }, '对应：' + target + ' 的 ' + CONCEPTS[c.correlative].zh + (f.note ? '　·　' + f.note : ''))
              )
            }))
          : h('div', { className: 'hm-empty' }, '还没有事实。先在上面选择主体与关系类型，填写「行为 / 客体 / 事项」后添加；也可以点击上方「示例 · 土地案」。')

        const factsCard = h('section', { className: 'hm-card' },
          h('div', { className: 'hm-panel-head' },
            h('h2', { className: 'hm-panel-title' }, '03 · 事实清单'),
            h('span', { className: 'hm-count-badge', 'data-testid': 'hm-count-badge' }, analysis.facts.length + ' 条')
          ),
          factsList,
          h('div', { className: 'hm-open-hint' }, '点击每条事实的类型标签，可打开该格的归类理由与成立/修改要件。')
        )

        const leftPane = h('aside', null, importCard, titleCard, addCard, factsCard)

        const headCells = [h('div', { key: 'hm-corner', className: 'hm-mlabel' }, '主体 → 相对人')].concat(ORDER.map(function (k) {
          return h('div', { key: k, className: 'hm-mheadcell ' + (CONCEPTS[k].tier === 'second' ? 'is-second' : 'is-first') },
            h('span', { className: 'hm-zh' }, CONCEPTS[k].zh),
            h('span', { className: 'hm-en' }, CONCEPTS[k].en))
        }))

        const matrixRows = analysis.rows.map(function (row) {
          const cells = row.cells.map(function (cell) {
            const cls = ['hm-cell']
            if (cell.explicit.length) cls.push('has-explicit')
            if (cell.derived.length) cls.push('has-derived')
            if (selected && selected.party === row.party && selected.kind === cell.kind) cls.push('is-selected')
            const label = row.party + '对' + row.other + '的' + CONCEPTS[cell.kind].zh + '：明示 ' + cell.explicit.length + '，推定 ' + cell.derived.length
            return h('button', { key: cell.kind, type: 'button', className: cls.join(' '), 'aria-label': label, 'data-testid': 'hm-cell-' + row.party + '-' + cell.kind, onClick: function () { selectCell(row.party, cell.kind) } },
              cell.explicit.length ? h('span', { className: 'hm-chip hm-chip-ex' }, '明示 ' + cell.explicit.length) : null,
              cell.derived.length ? h('span', { className: 'hm-chip hm-chip-de' }, '推定 ' + cell.derived.length) : null,
              !cell.explicit.length && !cell.derived.length ? h('span', { className: 'hm-dash' }, '·') : null
            )
          })
          return h('div', { key: row.party, className: 'hm-mrow' },
            h('div', { className: 'hm-party' }, row.party, h('small', null, '→ ' + row.other)),
            cells
          )
        })

        let selectedInfo = h('div', { className: 'hm-selected hm-selected-empty', 'data-testid': 'hm-selected-empty' }, '点击矩阵任一格，或点击事实条目的类型标签：查看该位置的释义、对应/对立关系、为什么归入它，以及要成立或改成它需要什么。')
        if (selectedCell) {
          const sc = CONCEPTS[selectedCell.kind]
          const guide = GUIDES[selectedCell.kind]
          const H = selectedRow.party
          const O = selectedRow.other
          const reasons = []
          selectedCell.explicit.forEach(function (f) {
            reasons.push(h('div', { key: 'ex-' + f.id, className: 'hm-why-item', 'data-testid': 'hm-why-explicit-' + f.id },
              h('b', null, '明示 ' + f.id),
              '：就事项「' + f.matter + '」，' + fillRoles(guide.rationale, H, O) + (f.note ? '（备注：' + f.note + '）' : '')
            ))
          })
          selectedCell.derived.forEach(function (f) {
            reasons.push(h('div', { key: 'de-' + f.id, className: 'hm-why-item is-derived', 'data-testid': 'hm-why-derived-' + f.id },
              h('b', null, '推定 ' + f.id),
              '：' + f.from + ' 对 ' + H + ' 的「' + CONCEPTS[f.fromKind].zh + '」明示事实，按对应关系「' + CONCEPTS[f.fromKind].zh + ' ↔ ' + sc.zh + '」推出，事项为「' + f.matter + '」。推定只是同一法律关系的另一面，不是另一条事实。'
            ))
          })
          const reasonBlock = reasons.length
            ? h('div', { className: 'hm-why-list', 'data-testid': 'hm-guide-reasons' }, reasons)
            : h('div', { className: 'hm-guide-empty', 'data-testid': 'hm-guide-empty-note' }, '这一格目前没有明示或推定来源。下面是判断标准和成立要件；若你判断事实确实如此，可以按右侧「在工具里如何操作」把它建起来。')
          selectedInfo = h('div', { className: 'hm-selected', 'data-testid': 'hm-selected' },
              h('div', { className: 'hm-selected-kicker' }, '已选 · 点开说明'),
              h('div', { className: 'hm-selected-title' }, H + ' 对 ' + O + ' · ' + sc.zh + ' ', h('small', null, sc.en + ' · ' + sc.alias)),
              h('p', null, sc.meaning),
              selectedCell.explicit.length ? h('div', { className: 'hm-selected-row' }, h('b', null, '明示来源'), selectedCell.explicit.map(function (f) { return f.id + '「' + f.matter + '」' }).join('；')) : null,
              selectedCell.derived.length ? h('div', { className: 'hm-selected-row' }, h('b', null, '推定来源'), selectedCell.derived.map(function (f) { return f.id + ' 由 ' + f.from + ' 的「' + CONCEPTS[f.fromKind].zh + '」推出' }).join('；')) : null,
              h('div', { className: 'hm-selected-row' }, h('b', null, '关系'), '对应：' + CONCEPTS[sc.correlative].zh + '　｜　对立：' + CONCEPTS[sc.opposite].zh),
              h('div', { className: 'hm-guide-grid' },
                h('div', { className: 'hm-guide-box' },
                  h('div', { className: 'hm-guide-title', 'data-testid': 'hm-why-title' }, '为什么归入「' + sc.zh + '」？'),
                  h('div', { className: 'hm-guide-standard', 'data-testid': 'hm-guide-standard' }, guide.standard),
                  reasonBlock,
                  h('div', { className: 'hm-caution' }, '注意：' + guide.caution),
                  h('div', { className: 'hm-guide-empty' }, '工具按你录入的「主体 + 关系类型」做形式归类，不会自动从自然语言事实判断法律类型。')
                ),
                h('div', { className: 'hm-guide-box' },
                  h('div', { className: 'hm-guide-title' }, '要成立 / 改成「' + sc.zh + '」，需要什么？'),
                  h('ul', { className: 'hm-needs', 'data-testid': 'hm-guide-needs' }, guide.requirements.map(function (need, idx) { return h('li', { key: idx }, need) })),
                  h('div', { className: 'hm-howto', 'data-testid': 'hm-guide-howto' },
                    h('b', null, '在工具里如何操作'),
                    h('span', null, '直接录入：在「02 · 添加法律关系」主体选「' + H + '（对' + O + '）」、类型选「' + sc.zh + '」，事项写清具体行为后点「添加到建模画布」。'),
                    h('span', null, '由对方推导：录入 ' + O + ' 在同一事项上的「' + CONCEPTS[sc.correlative].zh + '」，系统会按对应关系推定本格。'),
                    h('span', null, '修改旧条目：在「03 · 事实清单」点 × 删除原条，再按新类型重新添加；事项文字保持一致才会互相校验。')
                  )
                )
              )
            )
        }

        const matrixCard = h('section', { className: 'hm-card' },
          h('div', { className: 'hm-panel-head' },
            h('h2', { className: 'hm-panel-title' }, '04 · 二主体 × 八位置 关系矩阵'),
            h('span', { className: 'hm-mini' }, '点击任一位置或事实类型标签：看为什么归入 + 成立/修改要件')
          ),
          h('div', { className: 'hm-matrix-scroll' },
            h('div', { className: 'hm-mhead hm-mrow' }, headCells),
            matrixRows
          ),
          h('div', { className: 'hm-legend-line' },
            h('span', null, h('i', { className: 'hm-dotap', style: { background: 'rgba(242,198,109,.65)' } }), '明示：案件事实直接录入'),
            h('span', null, h('i', { className: 'hm-dotap', style: { background: 'rgba(123,211,247,.65)' } }), '推定：由对方事实自动补全的对应位置')
          ),
          selectedInfo,
          h('div', { className: 'hm-pairs' }, PAIRS.map(function (p) { return h('span', { key: p.id, className: 'hm-pair' }, p.label) }))
        )

        const matterCards = analysis.matters.length
          ? analysis.matters.map(function (m) {
              return h('article', { key: m.key, className: 'hm-matter is-' + m.status, 'data-testid': 'hm-matter-' + m.key },
                h('div', { className: 'hm-matter-head' },
                  h('div', { className: 'hm-matter-title' }, h('b', null, '事项'), m.label),
                  h('span', { className: 'hm-badge hm-badge-' + m.status }, m.statusLabel)
                ),
                h('div', { className: 'hm-sides' }, m.sides.map(function (side) {
                  const explicit = side.explicit.length
                    ? side.explicit.map(function (f) { return h('span', { key: f.id, className: 'hm-tag hm-tag-explicit' }, CONCEPTS[f.kind].zh + ' · ' + f.id) })
                    : h('span', { className: 'hm-mini' }, '无')
                  const derived = side.derived.length
                    ? side.derived.map(function (f) { return h('span', { key: f.id, className: 'hm-tag hm-tag-derived' }, CONCEPTS[f.kind].zh + ' ← ' + f.id) })
                    : h('span', { className: 'hm-mini' }, '无')
                  return h('div', { key: side.party, className: 'hm-side' },
                    h('div', { className: 'hm-side-title' }, side.party + ' 对 ' + side.other),
                    h('div', { className: 'hm-side-row' }, h('b', null, '明示：'), explicit),
                    h('div', { className: 'hm-side-row' }, h('b', null, '推定：'), derived)
                  )
                })),
                m.issues.map(function (issue, idx) { return h('div', { key: idx, className: 'hm-issue ' + issue.level }, (issue.level === 'error' ? '✕ ' : '⚠ ') + issue.message) })
              )
            })
          : h('div', { className: 'hm-empty' }, '还没有事项可校验。添加事实后，这里会按相同的「行为 / 客体 / 事项」分组，自动检查对应关系、冲突与重复。')

        const checksCard = h('section', { className: 'hm-card' },
          h('div', { className: 'hm-panel-head' },
            h('h2', { className: 'hm-panel-title' }, '05 · 事项级一致性校验'),
            h('span', { className: 'hm-mini' }, '只有文字完全相同的事项被放在一起比对')
          ),
          matterCards
        )

        const exportCard = h('section', { className: 'hm-card hm-export' },
          h('div', { className: 'hm-panel-head' }, h('h2', { className: 'hm-panel-title' }, '06 · 导出分析备忘'), h('span', { className: 'hm-mini' }, 'Markdown · 可直接贴入案例笔记')),
          h('p', { className: 'hm-sub', style: { marginTop: 0, fontSize: '12px' } }, '备忘包含：2 × 8 关系矩阵、每条事实的明示/推定来源、按事项校验与完整问题清单。'),
          h('div', { className: 'hm-export-actions' },
            h('button', { type: 'button', className: 'hm-btn hm-btn-ghost', 'data-testid': 'hm-copy', onClick: copyMemo }, '复制 Markdown'),
            h('button', { type: 'button', className: 'hm-btn hm-btn-ghost', 'data-testid': 'hm-download', onClick: downloadMemo }, '下载 .md')
          ),
          h('details', { className: 'hm-memo-details' },
            h('summary', null, '展开 Markdown 预览'),
            h('pre', { className: 'hm-memo', 'data-testid': 'hm-memo' }, analysis.markdown)
          )
        )

        const rightPane = h('section', null, matrixCard, checksCard, exportCard)

        return h('div', { className: 'hm-root' },
          h('style', null, CSS),
          h('div', { className: 'hm-wrap' },
            h('header', { className: 'hm-hero' },
              h('div', null,
                h('div', { className: 'hm-kicker' }, 'Hohfeld Matrix · Case Modeler'),
                h('h1', { className: 'hm-title' }, '霍菲尔德', h('span', null, '法律关系矩阵')),
                h('p', { className: 'hm-sub' }, '把案件事实拆成最小法律关系：明示录入一方位置，自动补齐相对方的对应位置；同事项一比对，冲突与缺项立即显形。')
              ),
              h('div', { className: 'hm-no-bill' }, h('i', null), '本地确定性引擎 · 零外部 API · ¥0 运行成本')
            ),
            topMetrics,
            h('div', { className: 'hm-layout' }, leftPane, rightPane),
            h('footer', { className: 'hm-footer' },
              h('span', null, '教学演示：形式关系校验不等于对具体法律问题的意见。'),
              h('span', null, '数据仅保存在此浏览器本地。')
            )
          )
        )
      }

      function apply(ctx) {
        ctx.slots.inject('main', function () {
          return ctx.slots.register(
            { name: 'main', key: 'hohfeld-workbench', inject: function () { return { workbench: true } } },
            HohfeldWorkbench
          )
        })
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register(
            { name: 'sidebar.panellist', id: 'hohfeld-workbench', order: 60, label: function () { return '霍菲尔德矩阵' } },
            function HohfeldIcon(props) {
              const size = (props && props.size) || 16
              return h('span', {
                style: {
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: size, height: size, borderRadius: 3, background: '#b68432',
                  color: '#fff', fontSize: Math.max(9, Math.round(size * 0.62)),
                  fontWeight: 700, fontFamily: 'sans-serif',
                },
              }, 'H')
            }
          )
        })
      }

      return { inject: ['slots'], apply: apply }
    },
  })
})()
