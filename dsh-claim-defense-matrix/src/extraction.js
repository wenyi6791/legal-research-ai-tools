      // ===================== 本地案例原文识别（确定性规则 · 0 模型 / 0 token） =====================
      // 上传的原文只在浏览器内被读取、解压、切句和用正则/词表归类；不调用模型、不上传文件，仅从本机插件载入 PDF 引擎。
      const CIVIL_ROLE_DEFS = [
        { id: 'plaintiff', label: '原告', fallback: '甲', tokens: ['甲', '甲方', '甲公司', '原告', '申请人', '申请执行人', '上诉人', '起诉人', '出租人', '出卖人', '卖方', '出借人', '发包人', '委托人', '劳动者', '债权人', '投保人', '自诉人'] },
        { id: 'defendant', label: '被告', fallback: '乙', tokens: ['乙', '乙方', '乙公司', '被告', '被申请人', '被执行人', '被上诉人', '承租人', '买受人', '买方', '借款人', '承包人', '受托人', '用人单位', '债务人', '保险人'] },
        { id: 'third', label: '第三人', fallback: '第三人', tokens: ['第三人'] },
      ]
      const CRIMINAL_ROLE_DEFS = [
        { id: 'victim', label: '被害人', fallback: '被害人', tokens: ['被害人', '受害人'] },
        { id: 'defendant', label: '被告人', fallback: '被告人', tokens: ['被告人', '犯罪嫌疑人', '被告'] },
        { id: 'prosecution', label: '公诉机关', fallback: '公诉机关', allowPlain: false, tokens: ['公诉机关', '检察机关', '人民检察院', '检察院', '公诉人', '自诉人'] },
      ]
      const COMMON_SURNAMES = '赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳酆鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴谈宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞万支柯昝管卢莫经房裘缪干解应宗丁宣贲邓郁单杭洪包诸左石崔吉钮龚程嵇邢滑裴陆荣翁荀羊於惠甄曲家封芮羿储靳汲邴糜松井段富巫乌焦巴弓牧隗山谷车侯宓蓬全郗班仰秋仲伊宫宁仇栾暴甘钭厉戎祖武符刘景詹束龙叶幸司韶郜黎蓟薄印宿白怀蒲邰从鄂索咸籍赖卓蔺屠蒙池乔阴胥能苍双闻莘党翟谭贡劳逄姬申扶堵冉宰郦雍却璩桑桂濮牛寿通边扈燕冀郏浦尚农温别庄晏柴瞿阎充慕连茹习宦艾鱼容向古易慎戈廖庾终暨居衡步都耿满弘匡国文寇广禄阙东欧殳沃利蔚越夔隆师巩厍聂晁勾敖融冷訾辛阚那简饶空曾毋沙乜养鞠须丰巢关蒯相查后荆红游竺权逯盖益桓公'

      const escapeRegExp = function (value) { return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }

      // 在原文中定位引文区间：先精确匹配，失败后退化为“忽略空白”的归一化匹配，返回原文字符偏移 [start, end)。
      function findSpanLoose(haystack, needle) {
        const h = String(haystack || '')
        const q = String(needle || '').trim()
        if (!q) return null
        const direct = h.indexOf(q)
        if (direct >= 0) return { start: direct, end: direct + q.length, exact: true }
        const qs = q.replace(/[\s\u3000\u00a0]+/g, '')
        if (!qs) return null
        const posMap = []
        let hs = ''
        for (let i = 0; i < h.length; i++) {
          const ch = h.charAt(i)
          if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\u3000' || ch === '\u00a0') continue
          hs += ch
          posMap.push(i)
        }
        const at = hs.indexOf(qs)
        if (at < 0) return null
        return { start: posMap[at], end: posMap[at + qs.length - 1] + 1, exact: false }
      }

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
        if (/^(?:的|与|和|向|在|于|因|系|为|已|未|不|无|有|请|诉|称|辩|认|主|申|提|予|对|其|该|本|甲|乙|曾|将|陈述|供述|辩解|上诉|抗诉|起诉|指控|认为|请求|主张|实施|使用|通过|前往|提出|拒绝|逃离|报警|发生|构成|判处|裁定|判决|提起|依法|承担|赔偿|支付|返还|交付|履行|作为|事实|行为|情节|自愿|同意|是否|持续|致使|处于)/.test(name)) return false
        if (/代理人|法院|检察院|公安|仲裁|请求|主张|认为|诉称|辩称|起诉|判决|裁定|协议|合同|义务|权利|责任|关系|纠纷|案件|本院|依法|应当|可以|有权|原告|被告|承担|本案|上述|所述|相应|全部|部分|连带|主要|直接|违约|侵权|约定|费用|损失|借款|货款|租金|赔偿|补偿|陈述|供述|辩解|上诉|抗诉|指控|判处|事实|行为|情节|自愿|同意|是否|犯罪|罪/.test(name)) return false
        return true
      }

      function looksLikeCriminalCase(source) {
        return /(?:被告人|公诉机关|人民检察院|检察院|公诉人|刑事判决|刑事裁定|刑事附带民事|涉嫌|犯罪事实|构成[^，。；]{0,12}罪|犯[^，。；]{0,12}罪|提起公诉)/.test(source)
      }

      function extractNamesForGroup(source, def) {
        const tokens = def.tokens.slice().sort(function (a, b) { return b.length - a.length })
        const re = new RegExp('(' + tokens.map(escapeRegExp).join('|') + ')', 'g')
        const names = []
        const seen = Object.create(null)
        let m
        while ((m = re.exec(source)) !== null) {
          const rest = source.slice(re.lastIndex)
          let candidate = ''
          const colon = /^\s*[：:]\s*([\u4e00-\u9fa5A-Za-z0-9·（）()]{2,28})/.exec(rest)
          if (colon) candidate = colon[1].replace(/[（(].*$/, '').trim()
          if (!candidate && def.allowPlain !== false) {
            const plain = /^\s*([\u4e00-\u9fa5·]{2,4}?)(?=曾|已|未|将|与|和|向|对|在|因|系|于|为|被|遭|称|辩|等|伙同|先后|随即|遂|并|、|，|。|；|：|\s|$)/.exec(rest)
            if (plain) {
              const nm = plain[1]
              if (nm.indexOf('某') >= 0 || COMMON_SURNAMES.indexOf(nm.charAt(0)) >= 0) candidate = nm
            }
          }
          if (!candidate || seen[candidate]) continue
          if (source.indexOf(candidate) > 2000 && !colon) continue
          if (plausiblePersonName(candidate)) { seen[candidate] = true; names.push(candidate) }
        }
        return names
      }

      function buildPartyContext(text) {
        const source = String(text || '')
        const criminal = looksLikeCriminalCase(source)
        const defs = criminal ? CRIMINAL_ROLE_DEFS : CIVIL_ROLE_DEFS
        const groups = []
        const map = Object.create(null)
        defs.forEach(function (def) {
          const presentTokens = def.tokens.filter(function (t) { return source.indexOf(t) >= 0 })
          const forced = !criminal && (def.id === 'plaintiff' || def.id === 'defendant')
          if (!presentTokens.length && !forced) return
          const tokens = presentTokens.length ? presentTokens : [def.fallback]
          const names = extractNamesForGroup(source.slice(0, 2200), def)
          const chosenToken = presentTokens.length ? presentTokens[0] : def.fallback
          const canonical = names[0] || (criminal ? def.fallback : chosenToken)
          const group = { id: def.id, label: def.label, canonical: canonical, name: names[0] || '', tokens: tokens }
          if (groups.some(function (g) { return g.canonical === group.canonical })) group.canonical = def.fallback
          groups.push(group)
          group.tokens.forEach(function (t) { if (!map[t]) map[t] = group.canonical })
          if (group.name && !map[group.name]) map[group.name] = group.canonical
          if (!map[group.canonical]) map[group.canonical] = group.canonical
        })
        if (criminal && groups.length < 2) {
          const used = groups.map(function (g) { return g.id })
          ;['defendant', 'prosecution', 'victim'].forEach(function (id) {
            if (groups.length >= 2 || used.indexOf(id) >= 0) return
            const def = CRIMINAL_ROLE_DEFS.find(function (d) { return d.id === id })
            if (!def) return
            const group = { id: def.id, label: def.label, canonical: def.fallback, name: '', tokens: [def.fallback] }
            if (!groups.some(function (g) { return g.canonical === group.canonical })) {
              groups.push(group)
              map[group.canonical] = group.canonical
              used.push(id)
            }
          })
        }
        if (!criminal && groups.length < 2) {
          ['plaintiff', 'defendant'].forEach(function (id) {
            if (groups.length >= 2 || groups.some(function (g) { return g.id === id })) return
            const def = CIVIL_ROLE_DEFS.find(function (d) { return d.id === id })
            const group = { id: def.id, label: def.label, canonical: def.fallback, name: '', tokens: [def.fallback] }
            groups.push(group)
            map[group.canonical] = group.canonical
          })
        }
        const parties = groups.map(function (g) { return g.canonical })
        const roles = Object.create(null)
        const roleByParty = Object.create(null)
        groups.forEach(function (g) { roles[g.id] = g.canonical; roleByParty[g.canonical] = g.id })
        const tokens = Object.keys(map).sort(function (a, b) { return b.length - a.length })
        const legend = groups.map(function (g) { return g.name ? g.name + '（' + g.label + '）' : g.canonical }).join('；')
        const primaryClaimant = roles.victim || roles.plaintiff || roles.prosecution || parties[0]
        return {
          mode: criminal ? 'criminal' : 'civil', groups: groups, map: map, parties: parties, roles: roles,
          roleByParty: roleByParty, tokens: tokens, alt: tokens.map(escapeRegExp).join('|'),
          legend: legend, primaryClaimant: primaryClaimant, primaryDefendant: roles.defendant || parties[1] || parties[0],
        }
      }

      function roleOpponentPrefs(ctx, holder) {
        const role = ctx.roleByParty && ctx.roleByParty[holder]
        const r = ctx.roles || {}
        if (role === 'defendant') return [r.victim, r.plaintiff, r.prosecution]
        if (role === 'victim' || role === 'plaintiff' || role === 'prosecution') return [r.defendant]
        if (role === 'third') return [r.plaintiff, r.prosecution, r.defendant]
        return []
      }

      function defaultOpponent(ctx, holder) {
        const prefs = roleOpponentPrefs(ctx, holder)
        for (const p of prefs) { if (p && p !== holder) return p }
        const fallback = (ctx.parties || []).find(function (p) { return p !== holder })
        return fallback || ''
      }

      function inferCounterparty(ctx, clause, holder, kind) {
        const found = []
        ;(ctx.tokens || []).forEach(function (t) {
          if (clause.indexOf(t) < 0) return
          const p = ctx.aliasMap[t]
          if (p && p !== holder && found.indexOf(p) < 0) found.push(p)
        })
        if (found.length) {
          const prefs = roleOpponentPrefs(ctx, holder)
          for (const p of prefs) { if (p && found.indexOf(p) >= 0) return p }
          return found[0]
        }
        return defaultOpponent(ctx, holder)
      }

      function makePartyLegend(aliases) {
        return aliases.legend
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

      // 攻防八位置分类器（确定性规则）：区分否认（denyFact）与三类抗辩，以及再抗辩（rebuttal）。
      const REBUTTAL_RE = /诉讼时效中断|时效中断|诉讼时效重新起算|时效重新起算|重新计算诉讼时效|再次起算诉讼时效|已提供(?:充分|足额|相应)?担保|提供了(?:充分|足额)担保|提出履行担保/
      const BAR_DEF_RE = /诉讼时效(?:期间)?(?:已)?届满|诉讼时效已届满|已过诉讼时效|超过诉讼时效|诉讼时效抗辩|时效抗辩|同时履行抗辩|先履行抗辩|顺序履行抗辩|不安抗辩|先诉抗辩|拒绝履行抗辩|有权拒绝(?:履行|支付|给付)/
      const EXTINCT_RE = /(?:已经|已|业已)(?:全部|部分|足额|一次性)?(?:清偿完毕|清偿|偿还完毕|偿还|还清|支付完毕|履行完毕|归还)|(?:债务|欠款|货款|借款)?(?:已|已经)(?:全部)?清偿|已(?:经)?还清|清偿完毕|主张(?:予以)?抵销|依法抵销|予以抵销|进行抵销|免除(?:其)?(?:全部)?(?:债务|还款责任)|债务免除|债权债务混同|已提存|已依法提存/
      const BARRIER_RE = /合同无效|协议无效|系无效|属无效|自始无效|自始没有法律约束力|无法律约束力|无民事行为能力[^，。；]{0,12}(?:订立|签订|实施)|限制民事行为能力[^，。；]{0,12}(?:订立|签订|实施)|未经法定代理人[^，。；]{0,8}(?:追认|同意)|未经追认|无权代理[^，。；]{0,10}(?:未.*追认|不生效|不发生效力)|超越代理权|违反法律、行政法规的强制性规定|违反强制性规定|违背公序良俗|恶意串通|虚假的意思表示|通谋虚伪/
      const FORMATION_RE = /解除通知|发出解除通知|通知解除|已(?:经)?解除合同|解除合同通知|行使解除权|行使撤销权|撤销(?:该|案涉|此)?合同|请求撤销|申请撤销|抵销通知(?:已)?(?:送达|到达|通知)|行使抵销权|予以追认|追认该|拒绝追认|作出抵销/
      const REMEDY_RE = /赔偿(?:经济)?损失|支付违约金|承担违约责任|恢复原状|返还财产|折价补偿|双倍返还|支付资金占用(?:费|利息)|赔偿利息损失|支付逾期利息|逾期付款违约金|逾期付款损失/
      const CLAIM_ASK_RE = /^(?:也|又|还|仍)?(?:依法|依约|按照(?:法律|合同|约定)?)?(?:有权|有权利|可以|得|享有)?(?:向|对[^，。；]{0,8}?)?(?:请求(?:法院)?(?:判令|判决|裁定)?|诉请|请求判令|要求|申请判令)/
      const DUTY_PERFORM_RE = /^(?:应当|应该|必须|须|有义务|负有义务)?(?:向[^，。；]{0,8}?)?(?:支付|偿还|给付|返还|交付|履行|清偿)/

      // 客体/标的词归一化为争点事项（matter）标签，使原告请求与被告抗辩落入同一争点组。
      const MATTER_LEXICON = [
        ['货款本金', '货款'], ['合同价款', '货款'], ['合同款', '货款'], ['货款', '货款'],
        ['借款本金', '借款'], ['借款', '借款'], ['本金', '借款'],
        ['工程款', '工程款'], ['工程价款', '工程款'], ['租金', '租金'], ['租赁费', '租金'],
        ['服务费', '服务费'], ['咨询费', '咨询费'], ['劳务费', '劳务费'],
        ['违约金', '违约金'], ['定金', '定金'], ['押金', '押金'], ['保证金', '保证金'],
        ['损害赔偿', '损害赔偿'], ['赔偿损失', '损害赔偿'], ['经济损失', '损害赔偿'],
        ['恢复原状', '恢复原状'], ['返还财产', '返还财产'],
        ['交付货物', '货物交付'], ['货物交付', '货物交付'], ['交货', '货物交付'],
        ['交付房屋', '房屋交付'], ['房屋交付', '房屋交付'],
        ['担保责任', '担保责任'], ['保证责任', '担保责任'],
        ['诉讼时效', '诉讼时效'], ['时效', '诉讼时效'],
      ]

      function normalizeMatterLabel(text, kind) {
        const s = String(text || '')
        // 合同效力争点优先于泛金钱词（如“以合同无效为由拒付货款”主要是效力之争，但若明确提具体货款抗辩则仍标货款）。
        if (BARRIER_RE.test(s) || /请求撤销|行使撤销权/.test(s)) {
          if (kind === 'barrierDef') return '合同效力'
        }
        if (kind === 'barDef' && /时效/.test(s)) return '诉讼时效'
        let bestIdx = -1, bestLabel = ''
        for (const pair of MATTER_LEXICON) {
          const idx = s.indexOf(pair[0])
          if (idx >= 0 && (bestIdx < 0 || idx < bestIdx)) { bestIdx = idx; bestLabel = pair[1] }
        }
        return bestLabel
      }

      function detectNegatedExtinction(s, matchIndex) {
        const before = s.slice(Math.max(0, matchIndex - 5), matchIndex)
        return /(?:未|尚未|没有|并未|无|不|否认)$/.test(before)
      }

      function classifyDefenseSentence(text, section) {
        const s = String(text || '').trim()
        let m
        // 1. 再抗辩（最高优先，明确针对抗辩的回应）
        if (REBUTTAL_RE.test(s)) {
          return { kind: 'rebuttal', cnCategory: '再抗辩', score: 90, rule: 'rebuttal-cue', needTarget: true }
        }
        // 2. 消灭抗辩（排除“尚未偿还/未清偿”等否定语境）
        const em = EXTINCT_RE.exec(s)
        if (em && !detectNegatedExtinction(s, em.index)) {
          if (/抵销|抵消/.test(em[0])) {
            if (/通知/.test(s) && !/消灭|结清/.test(s)) {
              return { kind: 'formation', cnCategory: '抵销', score: 84, rule: 'setoff-notice' }
            }
            return { kind: 'extinctDef', cnCategory: '抵销', score: 84, rule: 'extinction-setoff' }
          }
          return { kind: 'extinctDef', cnCategory: '权利消灭抗辩', score: 82, rule: 'extinction-cue' }
        }
        // 3. 权利阻止抗辩（时效与履行抗辩权）
        if (BAR_DEF_RE.test(s)) {
          let cn = '权利阻止抗辩'
          if (/同时履行/.test(s)) cn = '同时履行抗辩权'
          else if (/先履行|顺序履行/.test(s)) cn = '先履行抗辩权'
          else if (/不安/.test(s)) cn = '不安抗辩权'
          else if (/先诉/.test(s)) cn = '先诉抗辩权'
          else if (/时效/.test(s)) cn = '诉讼时效抗辩'
          return { kind: 'barDef', cnCategory: cn, score: 80, rule: 'bar-defense-cue' }
        }
        // 4. 权利障碍抗辩（无效、行为能力、未经追认的无权代理等）
        if (BARRIER_RE.test(s)) {
          return { kind: 'barrierDef', cnCategory: '权利障碍抗辩', score: 78, rule: 'barrier-defense-cue' }
        }
        // 5. 形成变动（解除、撤销、追认、抵销通知等形成行为）
        if (FORMATION_RE.test(s)) {
          return { kind: 'formation', cnCategory: '形成权', score: 68, rule: 'formation-cue' }
        }
        // 6. 救济/次生请求（赔偿、违约金、恢复原状等）
        if (REMEDY_RE.test(s) && (CLAIM_ASK_RE.test(s) || section === '原告诉称' || /请求|要求|主张|判令|赔偿|支付/.test(s))) {
          return { kind: 'remedyClaim', cnCategory: '救济请求', score: 72, rule: 'remedy-cue' }
        }
        // 7. 事实否认：看主语与所处段落区分“原告称对方未付款”与“被告否认收到借款”
        const DENY_RE = /予以否认|否认(?:了|该|其|双方|收到|签订|欠款)?|不予认可|不认可|不予承认|真实性.*不.*认可|并未收到|从未收到|没有收到|从未签订|没有签订|双方不存在|不存在(?:该|案涉)?(?:合同关系|借贷关系|买卖关系|债权债务)|(?:借款|欠款|货款|款项|交易|合同|协议|关系|事实)[^，。；]{0,4}不存在/
        if (DENY_RE.test(s)) {
          return { kind: 'denyFact', cnCategory: '事实否认', score: 66, rule: 'denial-cue' }
        }
        // “未支付/未偿还/未交付”类表述：在诉称段或主语为对方时，多是原告主张权利未获履行；在辩称段常是对待给付否认。
        if (/(?:未支付|尚未支付|未偿还|尚未偿还|未履行|尚未履行|未给付)/.test(s)) {
          if (section === '被告辩称') return { kind: 'denyFact', cnCategory: '事实否认', score: 55, rule: 'nonperformance-defense', lowConfidence: true }
          return { kind: 'occurAssert', cnCategory: '请求权', score: 56, rule: 'unpaid-claim-fact', lowConfidence: true }
        }
        if (/未收到|没有收到|未交付|尚未交付/.test(s)) {
          if (section === '被告辩称') return { kind: 'denyFact', cnCategory: '事实否认', score: 58, rule: 'nonreceipt-defense' }
          return { kind: 'occurAssert', cnCategory: '请求权', score: 56, rule: 'nonreceipt-claim', lowConfidence: true }
        }
        // 8. 权利发生主张兜底：明确请求句式或给付义务主张
        if (CLAIM_ASK_RE.test(s) || /请求判令|诉请判令|向本院提出诉讼请求/.test(s)) {
          return { kind: 'occurAssert', cnCategory: '请求权', score: 62, rule: 'claim-request-cue' }
        }
        if (DUTY_PERFORM_RE.test(s) && (section === '原告诉称' || /主张|认为|请求/.test(s))) {
          return { kind: 'occurAssert', cnCategory: '请求权', score: 50, rule: 'claim-duty-cue', lowConfidence: true }
        }
        return null
      }

      function detectSectionFromLine(line, prevSection) {
        const s = String(line || '')
        if (/^(?:【)?(?:上诉人|原审原告)[^，。：:]{0,14}(?:上诉称|上诉请求|不服.*判决)/.test(s)) return '上诉请求'
        if (/^(?:【)?(?:被上诉人|原审被告)[^，。：:]{0,14}(?:辩称|答辩称|答辩意见)/.test(s)) return '被上诉人辩称'
        if (/^(?:【)?反诉(?:原告|被告)?[^，。：:]{0,12}(?:反诉请求|诉称|辩称|提出反诉)/.test(s)) return '反诉陈述'
        if (/^(?:【)?(?:原审)?原告(?:或上诉人)?[^，。：:]{0,10}(?:诉称|起诉称)|^(?:上诉人)?[^，。：:]{0,8}诉称|原告向本院提出诉讼请求|诉讼请求\s*[:：]/.test(s)) return '原告诉称'
        if (/^(?:【)?(?:原审|被上诉人|上诉人)?被告[^，。：:]{0,15}(?:辩称|答辩称|答辩意见)|被告(?:辩称|答辩称)|答辩意见如下|^\s*被告\s*[:：]\s*答辩/.test(s)) return '被告辩称'
        if (/^(?:【)?第三人[^，。：:]{0,10}(?:述称|陈述)/.test(s)) return '第三人述称'
        if (/^(?:【)?(?:经审理查明|本院查明|本院经审理查明|经审理认定事实如下)/.test(s)) return '法院查明'
        if (/^(?:【)?本院认为/.test(s)) return '本院认为'
        if (/^(?:【)?(?:判决如下|裁定如下|裁判结果)/.test(s)) return '裁判主文'
        if (/原告.*诉称[:：]/.test(s) && !prevSection) return '原告诉称'
        if (/被告.*(?:辩称|答辩)[:：]/.test(s) && !prevSection) return '被告辩称'
        return prevSection || ''
      }

      function buildTaggedUnits(source, pageRanges) {
        const lines = source.split(/\n+/).map(function (x) { return x.trim() }).filter(Boolean)
        const out = []
        let section = ''
        const fullText = String(source || '')
        let searchCursor = 0
        const pageAtPos = function (pos) {
          if (!Array.isArray(pageRanges) || !pageRanges.length) return 0
          let best = 0
          for (const pr of pageRanges) { if (pos >= pr.start) best = pr.page }
          return best
        }
        lines.forEach(function (line) {
          const linePos = fullText.indexOf(line, searchCursor)
          const posForLine = linePos >= 0 ? linePos : searchCursor
          if (linePos >= 0) searchCursor = linePos + line.length
          const pageNo = pageAtPos(posForLine)
          section = detectSectionFromLine(line, section)
          const sentences = line.split(/[。！？!?；;]+/).map(function (x) { return x.trim() }).filter(Boolean)
          sentences.forEach(function (sentence) {
            // 若同一句后半段出现“被告辩称：”等内嵌切换标志，截断并切换段落
            const inlineSwitch = /(?:被告(?:答辩|辩)称[:：]|原告(?:起诉|诉)称[:：])/.exec(sentence.slice(3))
            if (inlineSwitch) {
              const pos = inlineSwitch.index + 3
              const before = sentence.slice(0, pos).replace(/[，,、：:；;\s]+$/, '').trim()
              if (before) out.push({ text: before, section: section, page: pageNo })
              const rest = sentence.slice(pos).trim()
              section = detectSectionFromLine(rest, section)
              out.push({ text: rest, section: section, page: pageNo })
            } else {
              out.push({ text: sentence, section: section, page: pageNo })
            }
          })
        })
        return out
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

      function prepareExtractionText(text) {
        const lines = normalizeDocumentText(text).split(/\n+/).map(function (x) { return x.trim() }).filter(Boolean)
        const headings = /^(?:基本案情|裁判理由|裁判要旨|关键词|关联索引|裁判结果|审理经过|一审|二审|再审|本院认为|经审理查明|判决如下|裁定如下|【关键词】|【裁判要旨】)/
        const out = []
        lines.forEach(function (line) {
          if (/^(?:第\s*\d+\s*页|人民法院案例库)/.test(line)) return
          if (/^(?:【关键词】|关键词\s)/.test(line)) return
          if (/^\d{4}(?:-\d{1,4}){3,4}$/.test(line)) return
          if (headings.test(line)) { out.push(line); return }
          const prev = out[out.length - 1]
          if (prev && !headings.test(prev) && !/[。！？!?；;：:]$/.test(prev) && /^[\u4e00-\u9fa5A-Za-z0-9（(]/.test(line)) {
            out[out.length - 1] = prev + line
          } else {
            out.push(line)
          }
        })
        return out.join('\n')
      }

      function extractFromText(rawText, options) {
        const opts = options || {}
        const raw = normalizeDocumentText(rawText)
        if (!raw) throw new Error('文档中没有可识别的文字。')
        const source = prepareExtractionText(raw)
        const aliases = buildPartyContext(source)
        const ctx = {
          aliasMap: aliases.map, partyAlt: aliases.alt, legend: aliases.legend, parties: aliases.parties,
          roleByParty: aliases.roleByParty, roles: aliases.roles, primaryClaimant: aliases.primaryClaimant,
          primaryDefendant: aliases.primaryDefendant, mode: aliases.mode,
        }
        const taggedUnits = buildTaggedUnits(source, opts.pageRanges || null)
        const facts = []
        const seen = Object.create(null)
        const unmatched = []
        let clauseCount = 0
        let unmatchedTotal = 0

        const sectionDefaultHolder = function (section) {
          if (section === '被告辩称' || section === '被上诉人辩称') return ctx.primaryDefendant
          if (section === '第三人述称') return ctx.roles.third || ctx.parties[2] || ctx.primaryClaimant
          if (section === '原告诉称' || section === '上诉请求') return ctx.roles.plaintiff || ctx.primaryClaimant
          if (section === '反诉陈述') return ctx.primaryDefendant
          return ''
        }

        const legalCue = /有权|可以|应当|义务|责任|不得|请求|要求|解除|撤销|抵销|清偿|偿还|无效|追认|抗辩|诉讼时效|否认|认可|判令|支付|赔偿/

        // 判定句中显式的“提出主张者”主语（如“被告认为/主张/提出/辩称/否认”）
        const explicitActor = function (text) {
          const re = new RegExp('(?:^|[，,；;：:])\\s*(' + ctx.partyAlt + ')\\s*(?:认为|主张|提出|辩称|答辩称|请求|要求|否认|不认可|诉称|称|享有)|(' + ctx.partyAlt + ')\\s*(?:认为|主张|提出|辩称|答辩称|否认)', 'g')
          let m
          while ((m = re.exec(text)) !== null) {
            const name = m[1] || m[2]
            // 排除“对原告主张的数量不予认可”这类“……的”定语结构
            if (text[m.index + m[0].length] === '的' || text[m.index + m[0].length] === '之') continue
            if (name && ctx.aliasMap[name]) return ctx.aliasMap[name]
          }
          return ''
        }

        const resolvePair = function (text, section, kind) {
          const explicit = explicitActor(text)
          let holder = explicit || sectionDefaultHolder(section)
          // “请求判令/要求 + 对方”句式：请求对象作 counterparty
          const askObj = new RegExp('(?:请求(?:法院)?(?:判令|判决)?|诉请|判令|要求|责令)\\s*(' + ctx.partyAlt + ')').exec(text)
          let counterparty = ''
          if (askObj && ctx.aliasMap[askObj[1]] && ctx.aliasMap[askObj[1]] !== holder) {
            counterparty = ctx.aliasMap[askObj[1]]
          }
          // 若未指定说话方（如法院说理段），优先找提出抗辩的一方；否则按默认原告/第一方
          if (!holder) {
            if (/被告/.test(text) && /抗辩/.test(text)) holder = ctx.primaryDefendant
            else holder = ctx.primaryClaimant
          }
          if (!counterparty) {
            // 排除句首说话方本身；找与 holder 相对应的对手方
            const prefs = roleOpponentPrefs(ctx, holder)
            for (const p of prefs) { if (p && p !== holder && text.indexOf(p) >= 0) { counterparty = p; break } }
            if (!counterparty) {
              // 句中出现的第一个非 holder 的当事人 token
              for (const t of (ctx.partyAlt ? ctx.partyAlt.split('|') : [])) {
                const p = ctx.aliasMap[t]
                if (p && p !== holder && text.indexOf(t) >= 0) { counterparty = p; break }
              }
            }
          }
          if (!counterparty || counterparty === holder) counterparty = defaultOpponent(ctx, holder)
          return { holder: holder, counterparty: counterparty }
        }

        const courtAttitude = function (text) {
          if (!/抗辩|主张|意见|请求/.test(text)) return ''
          if (/(?:不予|不)(?:采纳|支持|采信|认可|认定)|不能成立|理由不能成立|缺乏(?:事实|法律)依据|依据不足|证据不足|不予支持|难以支持|无法支持/.test(text)) return '不支持'
          if (/部分(?:采纳|支持|成立|予以支持)/.test(text)) return '部分支持'
          if (/(?:予以|应予|本院予以)(?:采纳|支持)|(?:抗辩|主张|理由)(?:依法)?成立/.test(text)) return '支持'
          return ''
        }

        const detectPriorityInfo = function (text) {
          const t = String(text || '')
          if (/退一步(?:而言|讲|说)|即便|即使.*(?:仍|也|均)|如(?:法院|贵院|法庭)(?:认定|认为)|假设.*(?:成立|存在).*(?:则|也)/.test(t)) {
            return { priority: '备位', event: '备位抗辩', modality: '假设性备位' }
          }
          if (/主位抗辩|作为主位/.test(t)) return { priority: '主位', event: '主位抗辩', modality: '正式主张' }
          return { priority: '', event: '', modality: '' }
        }
        const proceduralStageOf = function (section, text) {
          if (section === '上诉请求' || section === '被上诉人辩称' || /上诉请求|不服.*(?:一审|原审).*判决/.test(text || '')) return '二审'
          if (/再审/.test(section || '') || /再审申请人/.test(text || '')) return '再审'
          if (section === '反诉陈述' || /反诉请求/.test(text || '')) return '反诉'
          return '一审本诉'
        }

        const addFact = function (fact) {
          const matter = cleanText(cleanMatterValue(fact.matter))
          if (!matter || !fact.holder) return null
          const counterparty = fact.counterparty || defaultOpponent(ctx, fact.holder)
          const section = fact.section || ''
          const srcText = String(fact.source || '')
          const prioRaw = fact.priority ? String(fact.priority) : detectPriorityInfo(srcText + ' ' + matter + ' ' + String(fact.note || '')).priority
          const priority = prioRaw === '备位' ? '备位' : (prioRaw === '主位' ? '主位' : '')
          const effEvent = fact.event || (priority === '备位' ? '备位抗辩' : (priority === '主位' ? '主位抗辩' : ''))
          const modality = fact.modality || (priority === '备位' ? '假设性备位' : (priority ? '正式主张' : ''))
          const key = fact.holder + '|' + counterparty + '|' + fact.kind + '|' + matter.toLocaleLowerCase('zh-CN') + '|' + effEvent + '|' + section
          if (seen[key]) {
            if (fact.courtView) {
              const existing = facts.find(function (x) { return x.holder === fact.holder && x.kind === fact.kind && x.matter === matter && (x.section || '') === section && (x.event || '') === effEvent })
              if (existing && !existing.courtView) {
                existing.courtView = fact.courtView
                if (fact.courtQuote) existing.courtQuote = fact.courtQuote
                if (fact.courtPage) existing.courtPage = fact.courtPage
                if (fact.defenseFailureType) existing.defenseFailureType = fact.defenseFailureType
              }
            }
            return null
          }
          seen[key] = true
          const item = {
            id: 'F' + (facts.length + 1), holder: fact.holder, counterparty: counterparty, kind: fact.kind,
            matter: matter, event: effEvent, priority: priority, claimId: fact.claimId || '', targetFactId: fact.targetFactId || '',
            proceduralStage: fact.proceduralStage || proceduralStageOf(section, srcText + ' ' + matter),
            modality: modality, remedy: fact.remedy || '', cnCategory: fact.cnCategory || '',
            courtView: fact.courtView || '', courtQuote: fact.courtQuote || '', courtPage: fact.courtPage || 0, section: section,
            page: fact.page || 0, quote: fact.quote || '', spanStart: -1, spanEnd: -1,
            defenseFailureType: fact.defenseFailureType || '', burden: '', normBasis: [], evidenceIds: [],
            verification: fact.verification || '', annotationStatus: fact.annotationStatus || '机器初稿',
            note: fact.note || ('自动提炼 · ' + (section || '正文') + '；本地规则初稿请复核'),
            source: srcText, rule: fact.rule || '',
          }
          facts.push(item)
          return item
        }

        taggedUnits.forEach(function (tagged, unitIndex) {
          const unit = tagged.text.replace(/^[\s\d]*[、.．)）]\s*/, '').trim()
          if (!unit) return
          const section = tagged.section
          clauseCount++
          const seqLabel = unitIndex + 1

          // 法院评判句专用通道：只回挂或标注法院态度，不当作当事人再次提出抗辩而重复建条。
          if (section === '本院认为' || /本院认为/.test(unit)) {
            const attitude = courtAttitude(unit)
            if (attitude) {
              let targetHolder = null
              const whoMatch = /(被告|原告|被上诉人|上诉人)[^。]{0,20}?(?:抗辩|主张|请求|意见)/.exec(unit)
              if (whoMatch) {
                targetHolder = /被告|被上诉人/.test(whoMatch[1]) ? ctx.primaryDefendant : ctx.primaryClaimant
              }
              if (!targetHolder) targetHolder = (/被告/.test(unit) && !/原告/.test(unit)) ? ctx.primaryDefendant : ctx.primaryClaimant

              // 按被回应方身份分流：被告一方只回挂防御类条目，原告一方只回挂请求权/救济类条目，避免“原告请求偿还……予以支持”误挂到被告的清偿抗辩。
              const isClaimSide = targetHolder !== ctx.primaryDefendant
              let kindFilter = null
              if (!isClaimSide) {
                if (/时效/.test(unit)) kindFilter = ['barDef']
                else if (/无效|撤销|行为能力|代理/.test(unit)) kindFilter = ['barrierDef']
                else if (/同时履行|先履行|不安|先诉/.test(unit)) kindFilter = ['barDef']
                else if (/清偿|偿还|抵销|履行完毕/.test(unit)) kindFilter = ['extinctDef']
                else if (/否认|收到|真实性/.test(unit)) kindFilter = ['denyFact']
              } else if (/违约金|赔偿|损失|恢复原状|返还/.test(unit)) {
                kindFilter = ['remedyClaim']
              }
              const allowedKinds = isClaimSide
                ? ['remedyClaim', 'occurAssert', 'formation']
                : ['denyFact', 'barrierDef', 'extinctDef', 'barDef', 'rebuttal', 'occurAssert', 'remedyClaim']

              const failureTypeOf = function (att, txt) {
                if (att === '部分支持') return '部分成立'
                if (att !== '不支持') return ''
                if (/证据不足|未提供.*证据|不予采信|未能举证|缺乏.*证据|举证不能|无证据|未举证/.test(txt)) return '举证不能'
                if (/不能成立|于法无据|不予支持|缺乏法律依据|没有法律依据|无法律依据|不符合法律规定/.test(txt)) return '法律上不构成抗辩'
                return ''
              }
              const failType = failureTypeOf(attitude, unit)
              const tryAttach = function (filter) {
                for (let k = facts.length - 1; k >= 0; k--) {
                  const f = facts[k]
                  if (f.holder !== targetHolder || f.courtView) continue
                  if (filter ? filter.indexOf(f.kind) < 0 : allowedKinds.indexOf(f.kind) < 0) continue
                  f.courtView = attitude
                  f.courtQuote = unit
                  f.courtPage = tagged.page || 0
                  if (failType) f.defenseFailureType = failType
                  f.note = (f.note ? f.note + '；' : '') + '法院态度自动关联自第 ' + seqLabel + ' 句（' + attitude + '）'
                  return true
                }
                return false
              }
              let attached = kindFilter ? tryAttach(kindFilter) : false
              if (!attached) attached = tryAttach(null)
              if (!attached) {
                const fallbackKind = kindFilter ? kindFilter[0] : (isClaimSide ? 'occurAssert' : 'barDef')
                const cp = defaultOpponent(ctx, targetHolder)
                const catMap = { barDef: '权利阻止抗辩', barrierDef: '权利障碍抗辩', extinctDef: '权利消灭抗辩', denyFact: '事实否认', occurAssert: '请求权' }
                addFact({
                  holder: targetHolder, counterparty: cp, kind: fallbackKind,
                  matter: normalizeMatterLabel(unit, fallbackKind) || (kindFilter ? '诉讼时效' : cleanMatterValue(unit).slice(0, 28)),
                  cnCategory: catMap[fallbackKind] || '', courtView: attitude, courtQuote: unit, courtPage: tagged.page || 0,
                  defenseFailureType: failType, section: '本院认为',
                  note: '法院说理段直接提及的主张/抗辩（前文未单列，已补录并附法院态度）',
                  source: unit, page: tagged.page || 0, quote: unit, rule: 'court-view-supplement',
                })
              }
              return
            }
          }

          // 对长句中的逗号分句做二次切分识别，提升多抗辩同句的召回率（保留整句作为来源上下文）。
          const clauses = unit.split(/[，,]+/).map(function (x) { return x.trim() }).filter(Boolean)
          let anyHit = false
          clauses.forEach(function (clause, ci) {
            if (clause.length < 6) return
            if (/^(?:关于|对于|就)\S+$/.test(clause) && !/抗辩[不无异]/.test(clause)) return
            let det = classifyDefenseSentence(clause, section)
            if (!det && clauses.length > 1 && (ci === 0 || clauses.length <= 4)) det = classifyDefenseSentence(unit, section)
            if (!det) return
            const pair = resolvePair(clause.length >= 8 ? clause : unit, section, det.kind)
            let matter = normalizeMatterLabel(unit, det.kind)
            if (!matter && /钢材|货物|材料|产品|设备/.test(unit) && /交付|收到|收货|交货/.test(unit)) matter = '货物交付'
            if (!matter) {
              let short = clause
                .replace(new RegExp('^\\s*(?:' + ctx.partyAlt + ')\\s*(?:认为|主张|提出|辩称|称)?\\s*[:：，,]?\\s*'), '')
                .replace(/^(?:依法|依约|并|且|同时|另|还|但|但是|因|故|故认为)\s*/, '').trim()
              if (short.length > 30) short = short.slice(0, 28) + '…'
              matter = short
            }
            const notes = []
            if (det.lowConfidence) notes.push('自动归类置信度一般，请人工确认是否属于其他抗辩类型')
            if (det.needTarget) notes.push('再抗辩规则：请确认同一事项下已有对应的在先抗辩')
            const beforeCount = facts.length
            addFact({
              holder: pair.holder, counterparty: pair.counterparty, kind: det.kind, matter: matter,
              cnCategory: det.cnCategory, section: section,
              note: '自动提炼（' + (section || '正文') + '）' + (notes.length ? '；' + notes.join('；') : ''),
              source: unit, page: tagged.page || 0, quote: unit, rule: det.rule,
            })
            if (facts.length > beforeCount) anyHit = true
          })

          if (!anyHit && legalCue.test(unit) && new RegExp(ctx.partyAlt).test(unit) && facts.length) {
            unmatchedTotal++
            if (unmatched.length < 16) unmatched.push({ sentence: seqLabel, text: unit.slice(0, 120) })
          }
        })

        // 逐条回填原文字符区间与页码：优先精确匹配整句，失败则忽略空白匹配；找不到原文的条目标记 unlocated 供人工复核。
        const pageRanges = Array.isArray(opts.pageRanges) ? opts.pageRanges : []
        const pageAt = function (pos) {
          if (!pageRanges.length || pos < 0) return 0
          let best = 0
          for (const pr of pageRanges) {
            if (pos >= pr.start && pos < pr.end) return pr.page
            if (pos >= pr.start) best = pr.page
          }
          return best
        }
        facts.forEach(function (f) {
          const q = String(f.quote || f.source || '').trim()
          if (!q) return
          const span = findSpanLoose(raw, q)
          if (span) {
            f.spanStart = span.start
            f.spanEnd = span.end
            f.quote = raw.slice(span.start, span.end)
            if (!f.page) f.page = pageAt(span.start)
            if (!f.verification) f.verification = span.exact ? 'exact' : 'loose'
          } else if (!f.verification) {
            f.verification = 'unlocated'
          }
        })

        // 刑事附带民事场景下，把罪名草稿转为被害人/公诉方对被告人的责任或返还主张草稿提示，不强行套实体合同位置。
        if (!facts.length) {
          const warnings0 = '未自动识别到可用攻防主张。原文已保留，可在「文书原文」选中文字填入事项后手工选择八位置建模。'
          return {
            title: deriveCaseTitle(source, opts.fileName), chars: raw.length, units: taggedUnits.length, clauses: clauseCount,
            facts: [], unmatched: unmatched, unmatchedTotal: unmatchedTotal, parties: aliases.parties, mode: aliases.mode,
            partyRoles: aliases.roles, partyLegend: ctx.legend,
            warnings: [warnings0, '本插件面向民商事请求权—抗辩分析；纯刑事定罪量刑文书不强行生成刑事罪名条目。'],
            preview: raw.slice(0, 400), pageRanges: pageRanges, claims: [], obligations: [],
            engine: 'local-claim-defense-v2',
          }
        }

        const warnings = []
        warnings.push('本地规则仅作初稿：请核对 holder/counterparty 方向、matter 争点标签、主备位阶段与法院态度后再做批量统计。')
        if (unmatchedTotal) warnings.push('有 ' + unmatchedTotal + ' 个含法律措辞的片段未被规则直接命中，已列出供人工核对。')
        return {
          title: deriveCaseTitle(source, opts.fileName),
          chars: raw.length,
          units: taggedUnits.length,
          clauses: clauseCount,
          facts: facts,
          unmatched: unmatched,
          unmatchedTotal: unmatchedTotal,
          parties: aliases.parties,
          mode: aliases.mode,
          partyRoles: aliases.roles,
          partyLegend: ctx.legend,
          warnings: warnings,
          preview: raw.slice(0, 400),
          pageRanges: pageRanges,
          claims: [],
          obligations: [],
          engine: 'local-claim-defense-v2',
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

      // ===================== PDF 文字层读取与版面重排（本机 PDF.js · 0 模型 / 0 token） =====================
      const PDF_STATIC_BASE = '/dsh-claim-defense-matrix/static/'
      let pdfjsLoader = null

      function loadPdfJs() {
        if (!pdfjsLoader) {
          pdfjsLoader = import(PDF_STATIC_BASE + 'pdf.min.mjs').then(function (mod) {
            if (!mod || typeof mod.getDocument !== 'function') throw new Error('PDF.js 模块格式不兼容。')
            mod.GlobalWorkerOptions.workerSrc = PDF_STATIC_BASE + 'pdf.worker.min.mjs'
            return mod
          }).catch(function (err) {
            pdfjsLoader = null
            throw new Error('PDF 解析引擎加载失败：' + (err && err.message ? err.message : String(err)))
          })
        }
        return pdfjsLoader
      }

      function pdfStripWs(text) { return String(text == null ? '' : text).replace(/[\s\u3000\u00a0]+/g, '') }

      // 把 PDF 文字项（已换算为屏幕坐标：原点左上、X 向右、Y 向下）按 Y 聚类成行，行内按 X 排序拼接。
      // 解决“PDF 内容流顺序不等于视觉阅读顺序”导致的跨栏串行、行内倒序问题。
      function clusterItemsIntoLines(items) {
        const list = (items || []).filter(function (it) {
          return it && typeof it.str === 'string' && it.str.replace(/\s+/g, '') !== '' && typeof it.x === 'number' && typeof it.y === 'number'
        })
        if (!list.length) return []
        const heights = list.map(function (it) { return typeof it.height === 'number' && it.height > 0 ? it.height : 10 })
        const medianH = heights.slice().sort(function (a, b) { return a - b })[Math.floor(heights.length / 2)] || 10
        const sorted = list.slice().sort(function (a, b) { return (a.y - b.y) || (a.x - b.x) })
        const groups = []
        let cur = null
        const baseTol = Math.max(2.5, medianH * 0.45)
        sorted.forEach(function (it) {
          const h = typeof it.height === 'number' && it.height > 0 ? it.height : medianH
          if (!cur || Math.abs(it.y - cur.y) > Math.max(baseTol, Math.min(h, cur.height) * 0.45)) {
            cur = { y: it.y, height: h, sumY: it.y, n: 1, items: [it] }
            groups.push(cur)
          } else {
            cur.items.push(it)
            cur.sumY += it.y
            cur.n++
            cur.y = cur.sumY / cur.n
            if (h > cur.height) cur.height = h
          }
        })
        const widthOf = function (it, h) {
          return typeof it.width === 'number' && it.width > 0 ? it.width : it.str.length * h * 0.9
        }
        const out = groups.map(function (g) {
          const its = g.items.slice().sort(function (a, b) { return a.x - b.x })
          let text = ''
          let endX = null
          its.forEach(function (it) {
            const h = typeof it.height === 'number' && it.height > 0 ? it.height : g.height
            const w = widthOf(it, h)
            if (endX !== null) {
              const gap = it.x - endX
              if (gap > h * 0.6 && !/\s$/.test(text) && !/^\s/.test(it.str)) text += ' '
            }
            text += it.str
            const right = it.x + w
            endX = endX === null ? right : Math.max(endX, right)
          })
          let x0 = Infinity
          let x1 = -Infinity
          its.forEach(function (it) {
            const h = typeof it.height === 'number' && it.height > 0 ? it.height : g.height
            if (it.x < x0) x0 = it.x
            const right = it.x + widthOf(it, h)
            if (right > x1) x1 = right
          })
          return { text: text.replace(/\s+/g, ' ').trim(), x: x0, x1: x1, y: g.y, height: g.height }
        }).filter(function (l) { return l.text })
        out.sort(function (a, b) { return (a.y - b.y) || (a.x - b.x) })
        return out
      }

      // 阅读顺序重排：检测版面中部的纵向栏间空白（gutter），双栏文档按“通栏行分段 → 同段先左栏后右栏”输出；单栏文档保持自上而下。
      function orderLinesReadingOrder(lines, pageWidth) {
        const list = (lines || []).slice().sort(function (a, b) { return (a.y - b.y) || (a.x - b.x) })
        if (list.length < 6) return list
        const width = pageWidth || Math.max.apply(null, list.map(function (l) { return l.x1 }))
        // 只用“栏宽”行检测栏间空白；通栏标题/表格横跨整页，不参与 gutter 检测，否则会把栏间空隙填满。
        const colLines = list.filter(function (l) { return (l.x1 - l.x) < width * 0.72 })
        if (colLines.length < 6) return list
        const segs = colLines.map(function (l) { return [l.x, l.x1] }).sort(function (a, b) { return a[0] - b[0] })
        const merged = []
        segs.forEach(function (sg) {
          const last = merged[merged.length - 1]
          if (last && sg[0] <= last[1] + 2) { if (sg[1] > last[1]) last[1] = sg[1] }
          else merged.push([sg[0], sg[1]])
        })
        let gutter = null
        for (let i = 1; i < merged.length; i++) {
          const gap = merged[i][0] - merged[i - 1][1]
          if (gap >= Math.max(width * 0.08, 36)) {
            const mid = (merged[i][0] + merged[i - 1][1]) / 2
            if (mid > width * 0.3 && mid < width * 0.7 && (!gutter || gap > gutter.gap)) {
              gutter = { start: merged[i - 1][1], end: merged[i][0], gap: gap }
            }
          }
        }
        if (!gutter) return list
        const isLeft = function (l) { return l.x1 <= gutter.end - 1 }
        const isRight = function (l) { return l.x >= gutter.start + 1 }
        const spans = function (l) { return !isLeft(l) && !isRight(l) }
        const countL = colLines.filter(isLeft).length
        const countR = colLines.filter(isRight).length
        if (countL < 3 || countR < 3) return list
        const out = []
        let i = 0
        while (i < list.length) {
          if (spans(list[i])) { out.push(list[i]); i++; continue }
          let j = i
          const ls = [], rs = [], other = []
          while (j < list.length && !spans(list[j])) {
            if (isRight(list[j])) rs.push(list[j]); else ls.push(list[j])
            j++
          }
          if (ls.length && rs.length) { out.push.apply(out, ls); out.push.apply(out, rs) }
          else { for (let k = i; k < j; k++) out.push(list[k]) }
          i = j
        }
        return out
      }

      // 跨页清理：去掉页码模式与跨页重复的页眉/页脚（如“人民法院案例库”“- 1 -”“第 1 页 共 3 页”）。
      const PDF_PAGE_NO_RE = /^(?:第\s*\d+\s*页(?:\s*[，,]?\s*(?:共\s*\d+\s*页)?)?|[-—–]\s*\d+\s*[-—–]|page\s*\d+(?:\s*(?:of|\/)\s*\d+)?|\d{1,3})$/i

      function cleanPdfPageLines(pages) {
        const norm = (pages || []).map(function (lines) {
          return (lines || []).map(function (x) { return String(x == null ? '' : x).trim() }).filter(Boolean)
        })
        const n = norm.length
        const edgeCounts = Object.create(null)
        norm.forEach(function (lines) {
          const edges = lines.slice(0, 3).concat(lines.slice(Math.max(0, lines.length - 3)))
          const seenLocal = Object.create(null)
          edges.forEach(function (line) {
            if (PDF_PAGE_NO_RE.test(line)) return
            const key = line.replace(/\s+/g, ' ').trim()
            if (key.length >= 2 && key.length <= 60 && !seenLocal[key]) {
              seenLocal[key] = true
              edgeCounts[key] = (edgeCounts[key] || 0) + 1
            }
          })
        })
        const threshold = Math.max(2, Math.ceil(n * 0.5))
        const repeated = Object.create(null)
        if (n >= 2) Object.keys(edgeCounts).forEach(function (key) { if (edgeCounts[key] >= threshold) repeated[key] = true })
        let removed = 0
        const pageTexts = norm.map(function (lines) {
          const out = []
          lines.forEach(function (line, idx) {
            const isEdge = idx < 3 || idx >= lines.length - 3
            if (isEdge) {
              if (PDF_PAGE_NO_RE.test(line)) { removed++; return }
              if (repeated[line.replace(/\s+/g, ' ').trim()]) { removed++; return }
            }
            out.push(line)
          })
          return normalizeDocumentText(out.join('\n'))
        })
        return { pageTexts: pageTexts, removed: removed }
      }

      // 以各页清理后的文本为锚，在最终全文里定位每页 [start, end) 区间，保证后续 span/页码与原文切片精确对应。
      function computePageRanges(finalText, pageTexts) {
        const text = String(finalText || '')
        const ranges = []
        let cursor = 0
        ;(pageTexts || []).forEach(function (pt, idx) {
          const t = String(pt || '').trim()
          if (!t) return
          let at = text.indexOf(t, cursor)
          if (at < 0) at = text.indexOf(t)
          if (at < 0) return
          ranges.push({ page: idx + 1, start: at, end: at + t.length })
          cursor = at + t.length
        })
        return ranges
      }

      // 把 OCR 服务返回的若干行（box/bbox/poly 任意一种坐标形态）统一成版面文字项。
      function ocrLinesToItems(ocr) {
        let lines = []
        if (Array.isArray(ocr)) lines = ocr
        else if (ocr && Array.isArray(ocr.lines)) lines = ocr.lines
        else if (ocr && Array.isArray(ocr.results)) lines = ocr.results
        const out = []
        lines.forEach(function (ln) {
          if (!ln) return
          const text = typeof ln === 'string' ? ln : (ln.text != null ? String(ln.text) : (ln.rec_txt != null ? String(ln.rec_txt) : ''))
          if (!text.trim()) return
          const xs = [], ys = []
          const pushPt = function (x, y) { if (typeof x === 'number' && isFinite(x) && typeof y === 'number' && isFinite(y)) { xs.push(x); ys.push(y) } }
          const box = ln.box || ln.bbox || ln.points || ln.poly || ln.text_region || null
          if (Array.isArray(box) && box.length) {
            if (Array.isArray(box[0])) {
              box.forEach(function (p) { if (Array.isArray(p)) pushPt(p[0], p[1]) })
            } else if (box.length === 8) {
              for (let k = 0; k < 8; k += 2) pushPt(box[k], box[k + 1])
            } else if (box.length === 4) {
              pushPt(box[0], box[1]); pushPt(box[2], box[1]); pushPt(box[0], box[3]); pushPt(box[2], box[3])
            }
          }
          if (!xs.length) {
            const x = typeof ln.x === 'number' ? ln.x : 0
            const y = typeof ln.y === 'number' ? ln.y : 0
            const w = typeof ln.width === 'number' ? ln.width : Math.max(10, text.length * 12)
            const h = typeof ln.height === 'number' ? ln.height : 12
            pushPt(x, y); pushPt(x + w, y + h)
          }
          const x0 = Math.min.apply(null, xs)
          const x1 = Math.max.apply(null, xs)
          const y0 = Math.min.apply(null, ys)
          const y1 = Math.max.apply(null, ys)
          const parts = text.split(/\r?\n+/).map(function (t) { return t.trim() }).filter(Boolean)
          const lineH = Math.max(8, (y1 - y0) / Math.max(1, parts.length))
          parts.forEach(function (part, k) {
            out.push({
              str: part, x: x0, y: y0 + k * lineH, width: Math.max(4, x1 - x0),
              height: lineH, hasEOL: true,
            })
          })
        })
        return out
      }

      async function renderPdfPageDataUrl(page, scale) {
        const viewport = page.getViewport({ scale: scale || 2 })
        if (typeof document === 'undefined' || !document.createElement) throw new Error('当前环境无法渲染 PDF 页面图像（缺少 DOM canvas）。')
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.floor(viewport.width))
        canvas.height = Math.max(1, Math.floor(viewport.height))
        const c2d = canvas.getContext && canvas.getContext('2d')
        if (!c2d) throw new Error('无法创建 canvas 2D 上下文。')
        await page.render({ canvasContext: c2d, viewport: viewport }).promise
        return canvas.toDataURL('image/jpeg', 0.86)
      }

      // options: { enableOcr, ocrPage(dataUrl, pageNo) => {lines:[{text, score, box}]} | [{text, box}], onProgress }
      async function extractPdfText(input, options) {
        const opts = options || {}
        const pdfjs = await loadPdfJs()
        const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
        const task = pdfjs.getDocument({
          data: bytes,
          cMapUrl: PDF_STATIC_BASE + 'cmaps/',
          cMapPacked: true,
          standardFontDataUrl: PDF_STATIC_BASE + 'standard_fonts/',
          wasmUrl: PDF_STATIC_BASE + 'wasm/',
          iccUrl: PDF_STATIC_BASE + 'iccs/',
          useSystemFonts: true,
          disableFontFace: true,
        })
        let pdf = null
        try {
          pdf = await task.promise
          const pageCount = pdf.numPages
          const pages = []
          const ocrPages = []
          const warnings = []
          let ocrFailed = false
          for (let pageNo = 1; pageNo <= pageCount; pageNo++) {
            const page = await pdf.getPage(pageNo)
            if (typeof opts.onProgress === 'function') {
              try { opts.onProgress({ phase: 'pdf', page: pageNo, total: pageCount }) } catch (e) { /* ignore */ }
            }
            const viewport = page.getViewport({ scale: 1 })
            const content = await page.getTextContent()
            const items = []
            for (const item of content.items) {
              if (!item || typeof item.str !== 'string' || !item.str.trim()) continue
              const tr = item.transform || [10, 0, 0, 10, 0, 0]
              let x = 0, y = 0, h = 10
              if (pdfjs.Util && typeof pdfjs.Util.transform === 'function') {
                const tx = pdfjs.Util.transform(viewport.transform, tr)
                x = typeof tx[4] === 'number' ? tx[4] : 0
                y = typeof tx[5] === 'number' ? tx[5] : 0
                h = Math.hypot(tx[2], tx[3]) || Math.abs(tx[3]) || 10
              } else {
                x = tr[4] || 0; y = tr[5] || 0; h = Math.abs(tr[3]) || 10
              }
              items.push({
                str: item.str, x: x, y: y - h,
                width: typeof item.width === 'number' ? item.width : item.str.length * h * 0.9,
                height: h, hasEOL: !!item.hasEOL,
              })
            }
            let lines = orderLinesReadingOrder(clusterItemsIntoLines(items), viewport.width)
            const chars = pdfStripWs(lines.map(function (l) { return l.text }).join('')).length
            let ocrUsed = false
            if (chars < 30 && opts.enableOcr && typeof opts.ocrPage === 'function') {
              try {
                const dataUrl = await renderPdfPageDataUrl(page, 2)
                const ocr = await opts.ocrPage(dataUrl, pageNo)
                const ocrItems = ocrLinesToItems(ocr)
                if (ocrItems.length) {
                  lines = orderLinesReadingOrder(clusterItemsIntoLines(ocrItems), viewport.width * 2)
                  ocrUsed = true
                  ocrPages.push(pageNo)
                }
              } catch (err) {
                if (!ocrFailed) {
                  ocrFailed = true
                  warnings.push('OCR 失败（第 ' + pageNo + ' 页）：' + (err && err.message ? err.message : String(err)) + '。该页仅保留文字层。')
                }
              }
            }
            pages.push(lines.map(function (l) { return l.text }))
            try { page.cleanup() } catch (e) { /* cleanup is best-effort */ }
          }
          const cleaned = cleanPdfPageLines(pages)
          const pageTexts = cleaned.pageTexts
          const text = normalizeDocumentText(pageTexts.filter(Boolean).join('\n\n'))
          if (!text) {
            throw new Error('这份 PDF 没有可提取的文字层（可能是扫描件/图片型 PDF）。请在解析设置中开启 OCR，并先启动本地 OCR 服务（在插件目录运行 python scripts/ocr_server.py），或在设置中填写可用的 OCR 地址后重试。')
          }
          return {
            text: text, pages: pageCount, pageTexts: pageTexts,
            pageRanges: computePageRanges(text, pageTexts),
            layoutStats: { pages: pageCount, removedEdgeLines: cleaned.removed, ocrPages: ocrPages.slice() },
            ocrUsed: ocrPages.length > 0, ocrPages: ocrPages, warnings: warnings,
          }
        } finally {
          try {
            await task.destroy()
          } catch (err) { /* cleanup is best-effort */ }
        }
      }

      async function readCaseDocumentFile(file, options) {
        const opts = options || {}
        if (!file) throw new Error('未选择文件。')
        const name = file.name || '案例文档'
        const ext = (name.split('.').pop() || '').toLowerCase()
        const single = function (text) {
          const t = String(text)
          return { pages: 1, pageTexts: [t], pageRanges: t ? [{ page: 1, start: 0, end: t.length }] : [] }
        }
        if (ext === 'docx') {
          const text = normalizeDocumentText(await extractDocxText(await file.arrayBuffer()))
          return Object.assign({ text: text, format: 'docx' }, single(text))
        }
        if (ext === 'pdf' || file.type === 'application/pdf') {
          let previewUrl = ''
          try {
            if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') previewUrl = URL.createObjectURL(file)
          } catch (e) { previewUrl = '' }
          try {
            const pdf = await extractPdfText(await file.arrayBuffer(), opts)
            return {
              text: pdf.text, format: 'pdf', pages: pdf.pages, pageTexts: pdf.pageTexts, pageRanges: pdf.pageRanges,
              ocrUsed: pdf.ocrUsed, ocrPages: pdf.ocrPages, warnings: pdf.warnings, previewUrl: previewUrl,
            }
          } catch (err) {
            if (previewUrl && typeof URL.revokeObjectURL === 'function') { try { URL.revokeObjectURL(previewUrl) } catch (e2) { /* ignore */ } }
            throw err
          }
        }
        if (['txt', 'md', 'markdown', 'text', 'json', 'csv'].indexOf(ext) >= 0) {
          const text = normalizeDocumentText(await file.text())
          return Object.assign({ text: text, format: ext }, single(text))
        }
        if (ext === 'html' || ext === 'htm') {
          const html = await file.text()
          const plain = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '').replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, '\n').replace(/<br\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
          const text = normalizeDocumentText(decodeXmlEntities(plain))
          return Object.assign({ text: text, format: 'html' }, single(text))
        }
        if (ext === 'doc') throw new Error('旧版 .doc 二进制格式暂不支持。请另存为 .docx 或 .txt 后重试。')
        if (file.type && file.type.indexOf('text/') === 0) {
          const text = normalizeDocumentText(await file.text())
          return Object.assign({ text: text, format: 'text' }, single(text))
        }
        throw new Error('暂不支持 .' + ext + ' 文件。请上传 .pdf / .docx / .txt / .md / .html 之一。')
      }

      try {
        if (typeof globalThis !== 'undefined') {
          globalThis.__CLAIM_DEFENSE_LAYOUT__ = {
            clusterItemsIntoLines: clusterItemsIntoLines,
            orderLinesReadingOrder: orderLinesReadingOrder,
            cleanPdfPageLines: cleanPdfPageLines,
            computePageRanges: computePageRanges,
            ocrLinesToItems: ocrLinesToItems,
            findSpanLoose: findSpanLoose,
            normalizeDocumentText: normalizeDocumentText,
          }
        }
      } catch (e) { /* non-browser environments without globalThis assignment are fine */ }
