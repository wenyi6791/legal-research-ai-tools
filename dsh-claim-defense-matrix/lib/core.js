/* dsh-claim-defense-matrix · 请求权基础与抗辩层级矩阵 · deterministic local core. No network, no model calls. */
(function (root) {
  'use strict'

  const ORDER = ['occurAssert', 'denyFact', 'formation', 'remedyClaim', 'barrierDef', 'extinctDef', 'barDef', 'rebuttal']
  const TIER_LABELS = { first: '第一阶 · 发生与变动主线', second: '第二阶 · 抗辩防御线' }

  const CONCEPTS = Object.freeze({
    occurAssert: {
      zh: '发生主张', en: 'Occurrence', alias: '权利发生主张', tier: 'first', burdenShort: '主张方本证',
      meaning: 'holder 主张其对 counterparty 的特定请求权已发生（请求权基础的要件事实已满足）。',
      incompatible: ['denyFact', 'barrierDef'],
    },
    denyFact: {
      zh: '事实否认', en: 'Denial', alias: '要件事实否认', tier: 'first', burdenShort: '反证 / 动摇本证',
      meaning: 'holder 不认可对方所主张的要件事实（争执行无）。否认只针对事实真伪，不引入独立的抗辩规范要件。',
      incompatible: ['occurAssert', 'extinctDef'],
    },
    formation: {
      zh: '形成变动', en: 'Formation', alias: '形成行为 / 形成权变动主张', tier: 'first', burdenShort: '主张方本证',
      meaning: 'holder 主张已以单方意思表示（解除、撤销、抵销、追认等）创设、变更或消灭其与 counterparty 之间的法律关系。',
      incompatible: [],
    },
    remedyClaim: {
      zh: '救济请求', en: 'Remedy', alias: '救济 / 次生请求主张', tier: 'first', burdenShort: '主张方本证',
      meaning: 'holder 主张因原请求受阻、合同解除、违约或侵权而产生的次生或转化救济（损害赔偿、恢复原状、返还、违约金调整等）。',
      incompatible: [],
    },
    barrierDef: {
      zh: '障碍抗辩', en: 'Barrier', alias: '权利障碍抗辩', tier: 'second', burdenShort: '抗辩方本证',
      meaning: 'holder 主张权利因法定或约定障碍事由自始不发生（如合同无效、行为能力欠缺、无权代理未经追认），与单纯否认事实相区别。',
      incompatible: ['occurAssert'],
    },
    extinctDef: {
      zh: '消灭抗辩', en: 'Extinction', alias: '权利消灭抗辩', tier: 'second', burdenShort: '抗辩方本证',
      meaning: 'holder 不否认权利曾发生，但主张其已因清偿、抵销、免除、混同、提存等事由消灭。其核心是证明消灭要件事实。',
      incompatible: ['denyFact'],
    },
    barDef: {
      zh: '阻止抗辩', en: 'Bar', alias: '权利阻止抗辩 / 抗辩权', tier: 'second', burdenShort: '抗辩方本证',
      meaning: 'holder 承认请求权存在，但主张因诉讼时效届满或抗辩权行使（同时履行、先履行、不安、先诉抗辩等）而不得被强制实现。',
      incompatible: [],
    },
    rebuttal: {
      zh: '再抗辩', en: 'Rebuttal', alias: '再抗辩（抗辩之抗辩）', tier: 'second', burdenShort: '再抗辩方本证',
      meaning: 'holder 针对对方已提出的某一具体抗辩，主张使该抗辩失效或不适用的再抗辩事由（如时效中断、提供担保排除同时履行等）。',
      incompatible: [],
    },
  })

  const GUIDES = Object.freeze({
    occurAssert: {
      standard: '判断问题：holder 能否依据某一请求权基础规范（如合同给付、侵权、不当得利条款），主张其发生要件已全部满足？重点区分“原生给付请求”与已转化后的次生救济请求。',
      rationale: '{H} 对 {O} 的表述是“基于特定法律关系，{H} 现在可以要求 {O} 给付或履行”，而非否认事实或提出抗辩，故归入「发生主张」。若该请求是因解除、违约损害而新生的替代性救济，则考虑「救济请求」。',
      requirements: [
        '明确请求权基础：写出依据的合同、法条或法律关系（如买卖合同价款请求权、返还原物请求权）。',
        '要件事实具体：写明合同成立生效、履行期届至或侵权四要件等发生事实，而不只是“对方欠我钱”的结论。',
        '相对人明确：写明向谁提出请求；多方主体时须逐一指明 counterparty。',
        '证明责任自觉：原则上由主张方（holder）就权利发生要件事实承担本证责任（罗森贝格规范说）。',
      ],
      caution: '原生履行请求与解除后的恢复原状、违约损害赔偿在审查顺位上不同；后者归入「救济请求」，不要用次生救济覆盖原生请求的存在状态。',
    },
    denyFact: {
      standard: '判断问题：holder 是在质疑对方所述事实“有没有发生”（否认），还是承认该事实存在但另外主张一个阻却权利的规范事由（抗辩）？',
      rationale: '{H} 的表述针对的是 {O} 所述要件事实本身的真实性与证据充分性（如未收到款、未签字、不认可交付数量），没有另引一项抗辩规范，因此归入「事实否认」而非三类抗辩。',
      requirements: [
        '写明所否认的具体事实：如“否认于某日收到转账款项”，而不是笼统写“不认可原告诉求”。',
        '区分否认与抗辩：否认只令对方举证不足，抗辩则由己方引入清偿、无效、时效等新要件事实。',
        '注意具体化义务：单纯空泛否认在实务中可能不足以动摇对方本证，标注争议的具体细节更有分析价值。',
      ],
      caution: '同一主体就同一事项既主张「发生主张」又作「事实否认」会触发内在冲突；诉讼中的预备性（假设性）抗辩请用「事件/阶段」分栏（如“主位”与“备位”）加以区分。',
    },
    formation: {
      standard: '判断问题：holder 是否主张自己以单方意思表示使某项法律关系直接发生、变更或消灭（解除、撤销、抵销、追认、选择）？',
      rationale: '{H} 此处强调的是“作出解除通知 / 行使抵销权 / 追认合同”这一形成行为及其生效（如通知到达 {O}），而不是直接请求金钱给付，因此归入「形成变动」。',
      requirements: [
        '形成权基础：写明解除权、撤销权、抵销权等的约定或法定依据（如《民法典》第563条法定解除、第568条法定抵销）。',
        '行使方式与到达：解除与抵销通常须通知对方并到达（第565条、第568条），写明通知或作出时间。',
        '后果衔接：在动态事件中写明该形成行为使原请求如何变动（如原生履行请求转为恢复原状救济）。',
      ],
      caution: '“抵销”既指第568条通知抵销的形成行为（formation），也常作为消灭债务的抗辩提出（extinctDef）；建模时应把“通知已到达生效”与“债务因抵销而消灭”分开放在不同阶段或事实中。',
    },
    remedyClaim: {
      standard: '判断问题：holder 主张的是合同正常履行利益的原生给付，还是因违约、解除或侵权而衍生的填补性/回复性救济？',
      rationale: '{H} 所主张的「{matter}」属于对损害填补、恢复原状、违约金或赔偿的请求，是原生权利状态受破坏后的次生救济，因此归入「救济请求」而非「发生主张」。',
      requirements: [
        '写明救济类型：损害赔偿、恢复原状（第157条）、返还财产、违约金及其酌减（第585条）等。',
        '写明触发事件：原义务不履行、合同被解除、侵权行为或法律行为无效等前因（可与动态事件联动）。',
        '写明请求范围：金额、计算方式或特定物/行为范围，避免只写“要求赔偿一切损失”。',
      ],
      caution: '违约金酌减请求在学理上通常被视为独立调整请求权，在诉讼形式上可表现为抗辩或反诉；工具在分类映射中给出候选并提示复核，不机械锁死一格。',
    },
    barrierDef: {
      standard: '判断问题：holder 是否承认表象交易事实（如签过合同、收过款），但主张因规范上的障碍事由使权利“自始不发生”？',
      rationale: '{H} 并非单纯说“没有这回事”，而是主张即便存在表象事实，仍因无效、行为能力欠缺或未经追认等法定事由使对 {O} 的权利自始不成立，故归入「障碍抗辩」。',
      requirements: [
        '抗辩规范明确：如合同无效事由（违反强制性规定、违背公序良俗）、无/限制行为能力（民法总则行为能力制度）、无权代理未经追认等。',
        '与事实否认分开：把“根本没签合同”与“签了合同但因违法而无效”分开记录；前者是 denyFact，后者才是 barrierDef。',
        '本证责任提示：按规范说，权利障碍要件事实原则上由提出障碍抗辩的一方承担本证责任（法律另有推定的除外）。',
      ],
      caution: '可撤销合同在依法撤销前并非当然无效；仅主张“存在欺诈”而未主张撤销（或撤销已生效）时，应注明撤销权行使状态，必要时结合 formation 记录撤销行为。',
    },
    extinctDef: {
      standard: '判断问题：holder 是否承认权利曾经发生，但主张其后已因清偿、抵销、免除、混同等事由归于消灭？',
      rationale: '{H} 以“该权利已经不存在（已被履行/清偿/抵销）”来回应 {O} 的请求，属于典型的权利消灭抗辩；这与主张“从未欠债”的事实否认互斥。',
      requirements: [
        '消灭事由法定/明确：清偿、抵销（第568条）、免除、混同、提存或和解协议替代旧债等。',
        '具体时间与范围：写明何时清偿多少、抵销哪一笔，尤其注意“部分清偿”要写明未清偿余额。',
        '本证责任提示：权利消灭要件事实由抗辩方（holder）承担本证责任，故转账凭证、收据、抵销通知等证据是审查核心。',
      ],
      caution: '同一主体既“否认基础借款/欠款事实”（denyFact）又主张“全部已清偿”（extinctDef）会产生同主体矛盾提示；如需同时提出，请在「事件/阶段」标注“主位”与“备位”以区分假设性抗辩。',
    },
    barDef: {
      standard: '判断问题：holder 是否并不主张权利不存在或已消灭，而是主张权利“暂时不能”或“不予”强制实现？',
      rationale: '{H} 的表述指向请求权的行使障碍——包括永久性拒绝履行抗辩（诉讼时效届满，《民法典》第192条）与一时性抗辩（同时履行第525条、先履行第526条、不安第527条等），故归入「阻止抗辩」。',
      requirements: [
        '具体抗辩类型：时效抗辩、同时履行抗辩、先履行抗辩、不安抗辩、保证先诉抗辩等，不得只写“有抗辩权”。',
        '抗辩要件事实：如时效期间起算点与届满日（第188条）、双方履行顺序约定、对方经营状况严重恶化等不安事由。',
        '本证责任提示：时效届满、抗辩权行使要件事实原则上由抗辩方举证；时效中断、中止等事由通常转入对方的再抗辩审查。',
      ],
      caution: '开具发票等附随义务通常不当然构成对待给付的同时履行抗辩（个案另有约定除外）；建模时写清抗辩所针对的对待给付内容，避免把附随义务抗辩泛化。',
    },
    rebuttal: {
      standard: '判断问题：holder 的表述是否以“对方已经提出的某项抗辩”为靶子，并主张一个使该抗辩失效或不适用的再抗辩事实？',
      rationale: '{H} 并非第一次提出防御，而是在回应 {O} 的既有抗辩（例如针对时效抗辩主张时效中断，针对同时履行抗辩主张已提供充分担保）。只有同事项存在可被针对的抗辩时才闭合。',
      requirements: [
        '靶子明确：说明再抗辩针对的是障碍、消灭还是阻止抗辩，以及对方的哪一条具体主张（同一 matter 下）。',
        '再抗辩事由具体：如诉讼时效中断（第195条：请求、同意履行、起诉/仲裁）、提存担保、抵销通知无效事由等。',
        '本证责任提示：再抗辩要件事实（如中断事由）原则上由提出再抗辩的一方承担本证责任。',
      ],
      caution: '若在同一事项/阶段找不到对方对应的抗辩，本工具会给出“悬空再抗辩”提示；请补充被回应的抗辩，或核对两者的「事项」「事件/阶段」名称是否一致。',
    },
  })

  // 审查关系卡组：仅作争点与顺位参考，绝不自动生成对方未明示的抗辩事实。
  const PAIRS = Object.freeze([
    { id: 'occur-deny', tier: 'first', label: '发生主张 ↔ 事实否认 · 要件事实真伪', left: 'occurAssert', right: 'denyFact', focus: '请求权基础要件事实是否存在（本证是否达到证明标准）' },
    { id: 'occur-barrier', tier: 'first', label: '发生主张 ↔ 障碍抗辩 · 权利自始不发生', left: 'occurAssert', right: 'barrierDef', focus: '法律行为效力与行为能力等障碍事由是否使权利自始不发生' },
    { id: 'occur-extinct', tier: 'first', label: '发生主张 ↔ 消灭抗辩 · 权利是否已消灭', left: 'occurAssert', right: 'extinctDef', focus: '清偿、抵销、免除等消灭要件事实是否成立' },
    { id: 'occur-bar', tier: 'first', label: '发生主张 ↔ 阻止抗辩 · 权利能否实现', left: 'occurAssert', right: 'barDef', focus: '诉讼时效或履行抗辩权是否阻却请求权的现时强制实现' },
    { id: 'barrier-rebuttal', tier: 'second', label: '障碍抗辩 ↔ 再抗辩 · 障碍事由之排除', left: 'barrierDef', right: 'rebuttal', focus: '障碍抗辩的成立要件是否被再抗辩事由否定或治愈（如追认）' },
    { id: 'extinct-rebuttal', tier: 'second', label: '消灭抗辩 ↔ 再抗辩 · 消灭效力之再争议', left: 'extinctDef', right: 'rebuttal', focus: '清偿是否有效归属、抵销通知是否合法到达生效等再抗辩事由' },
    { id: 'bar-rebuttal', tier: 'second', label: '阻止抗辩 ↔ 再抗辩 · 行使障碍之排除', left: 'barDef', right: 'rebuttal', focus: '时效中断/重新起算、提供担保、履行顺序变化等再抗辩事由（第195条）' },
    { id: 'formation-remedy', tier: 'first', label: '形成变动 → 救济请求 · 原生请求之转化', left: 'formation', right: 'remedyClaim', focus: '解除/撤销生效后原生履行请求转化为恢复原状、赔偿等救济（第157条）' },
  ])

  // 中文民商事概念 → 候选攻防位置映射（只给候选，不代替规范论证）。
  const CN_CATEGORIES = Object.freeze([
    {
      id: 'claim', label: '请求权',
      aliases: ['请求权', '债权请求权', '履行请求权', '给付请求权', '继续履行请求权', '合同履行请求权'],
      candidates: ['occurAssert'], confidence: 'medium',
      caveat: '原生给付请求通常归入「发生主张」；若该请求是违约或解除后新产生的损害赔偿、恢复原状，则应考虑「救济请求」。',
    },
    {
      id: 'remedy', label: '救济请求',
      aliases: ['救济请求', '救济权', '损害赔偿请求权', '违约损害赔偿请求权', '侵权责任请求权', '恢复原状请求权', '赔偿请求权', '次生请求权', '返还财产请求权'],
      candidates: ['remedyClaim'], confidence: 'medium',
      caveat: '救济请求通常是次生请求：须同时记录或说明其所由生的违约、解除或无效事件，不要覆盖原生请求是否存在的事实。',
    },
    {
      id: 'denial', label: '事实否认',
      aliases: ['事实否认', '否认', '否认事实', '争执行无', '不认可事实'],
      candidates: ['denyFact'], confidence: 'high',
      caveat: '否认只针对对方要件事实的真伪；若己方另引清偿、无效、时效等独立事由，则属于抗辩而非否认。',
    },
    {
      id: 'barrier', label: '权利障碍抗辩',
      aliases: ['权利障碍抗辩', '障碍抗辩', '合同无效抗辩', '无效抗辩', '权利未发生抗辩'],
      candidates: ['barrierDef'], confidence: 'high',
      caveat: '强调权利“自始不发生”的规范障碍事由（无效、行为能力、未经追认的无权代理等）；若合同尚未被依法撤销，勿把可撤销直接等同于自始无效。',
    },
    {
      id: 'extinct', label: '权利消灭抗辩',
      aliases: ['权利消灭抗辩', '消灭抗辩', '清偿抗辩', '已清偿', '清偿完毕', '免除', '混同', '提存'],
      candidates: ['extinctDef'], confidence: 'high',
      caveat: '以权利曾存在为前提，须写明具体消灭事由、时间与数额范围；消灭事实由抗辩方承担本证责任。',
    },
    {
      id: 'setoff', label: '抵销',
      aliases: ['抵销', '抵消', '法定抵销', '抵销通知', '抵销权'],
      candidates: ['formation', 'extinctDef'], confidence: 'medium',
      caveat: '抵销兼有形成行为（通知到达，第568条）与消灭抗辩（债务归于消灭）两面；若强调行为作出归入「形成变动」，强调消灭结果归入「消灭抗辩」。',
    },
    {
      id: 'bar', label: '权利阻止抗辩',
      aliases: ['权利阻止抗辩', '阻止抗辩', '抗辩权', '诉讼时效抗辩', '时效抗辩', '同时履行抗辩权', '先履行抗辩权', '顺序履行抗辩权', '不安抗辩权', '先诉抗辩权'],
      candidates: ['barDef'], confidence: 'high',
      caveat: '写明具体是哪一种抗辩（时效或何种履行抗辩权）及对应要件事实；仅写“抗辩权”三个字不足以确定争点焦点。',
    },
    {
      id: 'rebuttal', label: '再抗辩',
      aliases: ['再抗辩', '再抗辩权', '时效中断', '诉讼时效中断', '抗辩排除'],
      candidates: ['rebuttal'], confidence: 'medium',
      caveat: '再抗辩须明确针对对方已提出的具体抗辩；请让两者的「事项」保持一致以便工具识别回应关系。',
    },
    {
      id: 'formative', label: '形成权',
      aliases: ['形成权', '解除权', '撤销权', '追认权', '选择权', '解除行为', '撤销行为'],
      candidates: ['formation'], confidence: 'high',
      caveat: '形成权强调凭单方意思表示变动法律关系（第563、565条解除，第568条抵销等）；请补充通知、到达或表示时间。',
    },
    {
      id: 'penaltyAdjust', label: '违约金调整请求',
      aliases: ['违约金调整请求', '违约金酌减', '违约金过高', '调整违约金'],
      candidates: ['remedyClaim', 'barDef'], confidence: 'low',
      caveat: '违约金酌减（第585条第2款）在学理上多为独立调整请求权，诉讼中可作抗辩或反诉提出；工具给出候选位置，须按实际诉辩形式人工复核。',
    },
    {
      id: 'debtBundle', label: '债权',
      aliases: ['债权', '合同债权', '主债权', '债权债务关系'],
      candidates: ['occurAssert', 'remedyClaim'], confidence: 'low',
      caveat: '债权是复合权利束，不是单一攻防位置；请拆成具体的给付内容、所处阶段与对应抗辩后再落格。',
    },
  ])

  const cleanText = (value) => String(value == null ? '' : value).replace(/\s+/g, ' ').trim()
  const conceptLabel = (kind) => CONCEPTS[kind] ? CONCEPTS[kind].zh + '（' + CONCEPTS[kind].en + '）' : String(kind)
  const tierLabel = (kind) => (CONCEPTS[kind] && CONCEPTS[kind].tier === 'second' ? TIER_LABELS.second : TIER_LABELS.first)
  const isOffensive = (kind) => kind === 'occurAssert' || kind === 'remedyClaim' || kind === 'formation'
  const isDefenseKind = (kind) => kind === 'denyFact' || kind === 'barrierDef' || kind === 'extinctDef' || kind === 'barDef'

  const SELF_CONFLICT_REASON = {
    'occurAssert|denyFact': '同一主体就同一事项既主张请求权发生要件已具备，又否认要件事实本身，事实立场直接冲突。',
    'occurAssert|barrierDef': '同一主体就同一事项既主张权利已发生，又主张权利因障碍事由自始不发生，权利效力立场直接冲突。',
    'denyFact|extinctDef': '同一主体就同一事项既否认基础事实（如未借款/未收货），又主张已清偿或已抵销（“从未欠过”与“已经还清”不能同时作为事实断言）。',
  }
  function pairKey(a, b) {
    return ORDER.indexOf(a) < ORDER.indexOf(b) ? a + '|' + b : b + '|' + a
  }

  const BURDEN_MAP = {
    denyFact: '本证仍由主张该要件事实的请求方承担；否认方提出反证使事实陷入真伪不明即可（注意诉讼上的具体化义务）。',
    barrierDef: '权利障碍要件事实原则上由提出障碍抗辩的一方承担本证责任（规范说，法律另有推定的除外）。',
    extinctDef: '权利消灭要件事实（清偿、抵销、免除等）由提出消灭抗辩的一方承担本证责任。',
    barDef: '时效届满或抗辩权行使要件事实原则上由提出阻止抗辩的一方承担本证责任；时效中断、中止事由转入再抗辩审查。',
    rebuttal: '再抗辩事由（如第195条时效中断事由）原则上由提出再抗辩的一方承担本证责任。',
    occurAssert: '权利发生要件事实由主张请求权的一方（holder）承担本证责任（规范说）。',
    remedyClaim: '次生救济要件事实（违约/侵权行为、损失、因果关系或解除事由）由主张救济的一方承担本证责任。',
    formation: '形成行为及其生效要件（如解除或抵销通知已到达对方）由主张变动的一方承担本证责任。',
  }

  function crossPartyFocus(offenseKind, defenseKind) {
    if (offenseKind === 'formation' && defenseKind === 'denyFact') return '形成意思表示是否作出并已到达生效（事实真伪之争）'
    if (defenseKind === 'denyFact') return '基础要件事实是否存在、主张方本证是否充分'
    if (defenseKind === 'barrierDef') return '请求权是否因障碍事由自始不发生（权利效力之争）'
    if (defenseKind === 'extinctDef') return '已发生的权利是否已因清偿、抵销等事由消灭（权利存续之争）'
    if (defenseKind === 'barDef') return '请求权是否受时效或履行抗辩权阻却而不得强制实现（权利行使之争）'
    if (defenseKind === 'rebuttal') return '再抗辩主张与原主张的对应关系及证明责任归属'
    return '双方就同一事项的主张方向存在分歧，须核对具体争点'
  }

  function checkPair(aKind, bKind, scope) {
    if (!CONCEPTS[aKind]) throw new Error('aKind 未知：' + String(aKind))
    if (!CONCEPTS[bKind]) throw new Error('bKind 未知：' + String(bKind))
    const mode = scope === 'crossParty' ? 'crossParty' : 'sameHolder'
    const a = CONCEPTS[aKind], b = CONCEPTS[bKind]
    if (mode === 'crossParty') {
      if (isOffensive(aKind) && isDefenseKind(bKind)) {
        return { consistent: true, verdict: 'contested', issueFocus: crossPartyFocus(aKind, bKind), message: '跨主体视角下属于对抗争点而非逻辑错误：一方主张「' + a.zh + '」，另一方以「' + b.zh + '」对抗；争点焦点为「' + crossPartyFocus(aKind, bKind) + '」。' }
      }
      if (isDefenseKind(aKind) && isOffensive(bKind)) {
        return checkPair(bKind, aKind, 'crossParty')
      }
      if (aKind === bKind) {
        return { consistent: true, verdict: 'duplicate-direction', message: '两个位置相同；若由不同主体对同一事项提出相同主张，表示双方立场方向一致。' }
      }
      if (isOffensive(aKind) && isOffensive(bKind)) {
        return { consistent: true, verdict: 'co-directional', message: '两者均为进攻/变动类主张；若双方互负债务或分别主张解除与抗辩后果，请确认事项名称是否混同。' }
      }
      return { consistent: true, verdict: 'parallel-defense', message: '两者均为防御类主张；跨主体同时出现通常意味着双方都在防守，请核对请求方向（holder → counterparty）是否指向同一请求。' }
    }

    if (aKind === bKind) {
      return { consistent: false, verdict: 'duplicate', burdenA: BURDEN_MAP[aKind], burdenB: BURDEN_MAP[bKind], message: '同一主体在同一事项与阶段重复主张「' + a.zh + '」，建议合并为一条并汇总证据与来源。' }
    }
    const conflictKey = pairKey(aKind, bKind)
    if (SELF_CONFLICT_REASON[conflictKey]) {
      return {
        consistent: false, verdict: 'conflict', burdenA: BURDEN_MAP[aKind], burdenB: BURDEN_MAP[bKind],
        message: '「' + a.zh + '」与「' + b.zh + '」存在同主体内在冲突：' + SELF_CONFLICT_REASON[conflictKey] + ' 若为诉讼上的预备性（假设性）抗辩，请在录入时以不同「事件/阶段」（如“主位抗辩”“备位抗辩”）区分，工具即不再判为矛盾。',
      }
    }
    return {
      consistent: true, verdict: 'compatible', burdenA: BURDEN_MAP[aKind], burdenB: BURDEN_MAP[bKind],
      message: '「' + a.zh + '」与「' + b.zh + '」可相容并存（如承认权利存在但主张消灭或阻止抗辩）；建议按审查顺位处理：发生与障碍 → 消灭 → 阻止与行使 → 再抗辩 → 救济。',
    }
  }

  function translateCategory(label) {
    const raw = cleanText(label)
    if (!raw) return { input: '', label: '', known: false, candidates: [], confidence: 'none', caveat: '未填写中文法分类。', normativeNote: '分类落格不等于规范正当性论证。' }
    const lower = raw.toLowerCase('zh-CN')
    const cat = CN_CATEGORIES.find((c) => c.label.toLowerCase('zh-CN') === lower || c.aliases.some((a) => a.toLowerCase('zh-CN') === lower))
    if (!cat) {
      return {
        input: raw, label: raw, known: false, candidates: [], confidence: 'none',
        caveat: '未内置该中文法分类。请按“谁向谁主张、针对哪一请求事项、属于发生/否认/形成/救济还是三类抗辩/再抗辩”人工归类。',
        normativeNote: '分类落格不等于规范正当性论证。',
      }
    }
    return { input: raw, label: cat.label, known: true, candidates: cat.candidates.slice(), confidence: cat.confidence, caveat: cat.caveat, normativeNote: '分类落格不等于规范正当性论证；最终是否成立取决于要件事实与举证责任分配。' }
  }

  function translationStatus(mapping, kind) {
    if (!mapping.known) return 'unmapped'
    const matched = mapping.candidates.indexOf(kind) >= 0
    if (matched) return mapping.confidence === 'low' ? 'contested' : 'consistent'
    if (mapping.confidence === 'high') return 'mismatch'
    return 'review'
  }

  const resolveParty = (parties, value) => {
    if (value === 0 || value === '0') return parties[0]
    if (value === 1 || value === '1') return parties[1]
    const name = cleanText(value)
    if (!name) return null
    if (!parties.includes(name)) {
      if (/^\d+$/.test(name) && Number(name) < parties.length && Number(name) >= 0) return parties[Number(name)]
      return null
    }
    return name
  }

  function normalizeEvent(raw, index, parties, seen) {
    if (!raw || typeof raw !== 'object') throw new Error('events[' + index + '] 必须是对象。')
    const actor = resolveParty(parties, raw.actor == null ? (parties.length === 2 ? parties[0] : '') : raw.actor)
    const counterparty = resolveParty(parties, raw.counterparty == null ? (parties.length === 2 ? parties[1] : '') : raw.counterparty)
    if (!actor) throw new Error('events[' + index + '].actor 必须是已列主体。')
    if (!counterparty) throw new Error('events[' + index + '].counterparty 必须是已列主体。')
    if (actor === counterparty) throw new Error('events[' + index + '] 的行动者与相对人不能相同。')
    const beforeKind = cleanText(raw.beforeKind ?? raw.before ?? '')
    const afterKind = cleanText(raw.afterKind ?? raw.after ?? '')
    if (beforeKind && !CONCEPTS[beforeKind]) throw new Error('events[' + index + '].beforeKind 未知：' + beforeKind)
    if (afterKind && !CONCEPTS[afterKind]) throw new Error('events[' + index + '].afterKind 未知：' + afterKind)
    if (!beforeKind && !afterKind) throw new Error('events[' + index + '] 至少填写前位置（beforeKind）或后位置（afterKind）。')
    const trigger = cleanText(raw.trigger ?? raw.event ?? raw.name ?? '')
    if (!trigger) throw new Error('events[' + index + '].trigger 不能为空。')
    let id = cleanText(raw.id) || 'E' + (index + 1)
    const base = id
    let suffix = 2
    while (seen.has(id)) id = base + '#' + suffix++
    seen.add(id)
    return {
      id, time: cleanText(raw.time), actor, counterparty, trigger, matter: cleanText(raw.matter ?? trigger),
      beforeKind, afterKind, remedy: cleanText(raw.remedy), note: cleanText(raw.note), source: cleanText(raw.source),
    }
  }

  const COURT_VIEW_VALUES = ['', '支持', '部分支持', '不支持', '法院未回应', '采纳', '未采纳', '部分采纳']
  function courtViewGroup(value) {
    const v = cleanText(value)
    if (v === '采纳' || v === '支持') return 'supported'
    if (v === '部分采纳' || v === '部分支持') return 'partial'
    if (v === '未采纳' || v === '不支持') return 'rejected'
    if (v === '法院未回应' || v === '未回应') return 'notAddressed'
    return 'unmarked'
  }
  function normalizePriority(raw, eventText, modalityText) {
    const s = cleanText(raw) || cleanText(modalityText)
    if (/备位|假设性|退一步|预备性/.test(s) || /备位/.test(cleanText(eventText))) return '备位'
    if (/主位|本位/.test(s) || /主位/.test(cleanText(eventText))) return '主位'
    if (/独立/.test(s)) return '独立'
    return ''
  }
  function cleanStringArray(value) {
    if (Array.isArray(value)) return value.map(cleanText).filter(Boolean)
    if (typeof value === 'string' && value.trim()) return value.split(/[、,，|]/).map(cleanText).filter(Boolean)
    return []
  }
  function normalizeSpan(raw) {
    const out = {}
    if (raw && typeof raw === 'object') {
      if (Number.isInteger(raw.page) && raw.page > 0) out.page = raw.page
      if (Array.isArray(raw.bbox)) out.bbox = raw.bbox.map(Number).slice(0, 8)
    }
    return out
  }
  function normalizeObligation(raw, index, parties) {
    if (!raw || typeof raw !== 'object') throw new Error('obligations[' + index + '] 必须是对象。')
    const debtor = cleanText(raw.debtor ?? raw.obligor)
    const creditor = cleanText(raw.creditor ?? raw.obligee)
    if (!debtor || !creditor) throw new Error('obligations[' + index + '] 必须填写债务人(debtor)与债权人(creditor)。')
    if (debtor === creditor) throw new Error('obligations[' + index + '] 的债务人与债权人不能相同。')
    const span = normalizeSpan(raw)
    const page = Number(raw.page) > 0 ? Number(raw.page) : (span.page || 0)
    const quote = cleanText(raw.quote)
    return {
      id: cleanText(raw.id) || 'O' + (index + 1),
      claimId: cleanText(raw.claimId), issueId: cleanText(raw.issueId),
      matter: cleanText(raw.matter) || cleanText(raw.content).slice(0, 24),
      debtor, creditor,
      obligorType: cleanText(raw.obligorType) || '主债务人',
      content: cleanText(raw.content) || cleanText(raw.remedy),
      amount: raw.amount === undefined || raw.amount === null ? '' : cleanText(String(raw.amount)),
      amountUnit: cleanText(raw.amountUnit) || '元',
      dueDate: cleanText(raw.dueDate), obligationType: cleanText(raw.obligationType) || '金钱给付',
      sourceType: cleanText(raw.sourceType) || '合同', sourceBasis: cleanText(raw.sourceBasis ?? raw.citation),
      status: cleanText(raw.status) || '存续', statusReason: cleanText(raw.statusReason),
      conditions: cleanText(raw.conditions), guaranteeType: cleanText(raw.guaranteeType),
      liabilityShare: cleanText(raw.liabilityShare),
      evidenceIds: cleanStringArray(raw.evidenceIds), evidence: cleanText(raw.evidence),
      citation: cleanText(raw.citation ?? raw.sourceBasis), normBasis: cleanText(raw.normBasis ?? raw.citation),
      quote, page, bbox: span.bbox || [], spanStart: Number.isInteger(raw.spanStart) ? raw.spanStart : -1,
      spanEnd: Number.isInteger(raw.spanEnd) ? raw.spanEnd : -1,
      courtQuote: cleanText(raw.courtQuote), courtPage: Number(raw.courtPage) > 0 ? Number(raw.courtPage) : 0,
      section: cleanText(raw.section), time: cleanText(raw.time),
      verification: cleanText(raw.verification) || (quote ? 'manual' : 'manual'),
      annotationStatus: cleanText(raw.annotationStatus) || (raw.auto ? '机器初稿' : '人工已核'),
      note: cleanText(raw.note), source: cleanText(raw.source) || quote,
    }
  }
  function normalizeClaimItem(raw, index, parties) {
    if (!raw || typeof raw !== 'object') throw new Error('claims[' + index + '] 必须是对象。')
    const claimant = cleanText(raw.claimant) || parties[0]
    const respondent = cleanText(raw.respondent) || (claimant === parties[0] ? parties[1] : parties[0])
    const text = cleanText(raw.text ?? raw.remedy ?? raw.content)
    if (!text) throw new Error('claims[' + index + '] 缺少诉请内容 text。')
    const page = Number(raw.page) > 0 ? Number(raw.page) : 0
    return {
      id: cleanText(raw.id) || 'Q' + (index + 1),
      claimant, respondent, text,
      amount: raw.amount === undefined || raw.amount === null ? '' : cleanText(String(raw.amount)),
      matter: cleanText(raw.matter) || text.slice(0, 24),
      claimType: cleanText(raw.claimType) || '给付之诉',
      basis: cleanText(raw.basis), basisType: cleanText(raw.basisType),
      proceduralStage: cleanText(raw.proceduralStage) || '本诉',
      outcome: cleanText(raw.outcome), outcomeReason: cleanText(raw.outcomeReason),
      outcomeQuote: cleanText(raw.outcomeQuote), page,
      quote: cleanText(raw.quote) || text,
      citation: cleanText(raw.citation), source: cleanText(raw.source),
      verification: cleanText(raw.verification) || 'manual',
      annotationStatus: cleanText(raw.annotationStatus) || (raw.auto ? '机器初稿' : '人工已核'),
    }
  }

  function validateCase(input) {
    if (!input || typeof input !== 'object') throw new Error('案例必须是 JSON 对象。')
    const rawParties = Array.isArray(input.parties) ? input.parties : null
    if (rawParties && rawParties.length && rawParties.length < 2) throw new Error('parties 至少需要两个主体。')
    let parties
    if (rawParties && rawParties.length) {
      parties = rawParties.map((p) => cleanText(p && typeof p === 'object' ? (p.name ?? p.label ?? p.id) : p))
    } else {
      parties = ['甲', '乙']
    }
    if (parties.some((p) => !p)) throw new Error('主体名称不能为空。')
    if (new Set(parties).size !== parties.length) throw new Error('主体名称不能重复。')
    if (parties.length < 2) throw new Error('parties 至少需要两个主体。')
    const rawFacts = Array.isArray(input.facts) ? input.facts : []
    if (!Array.isArray(input.facts) && !Array.isArray(input.obligations) && !Array.isArray(input.claims)) throw new Error('facts、obligations 或 claims 至少提供一个数组。')
    const seen = new Set()
    const facts = rawFacts.map((raw, index) => {
      if (!raw || typeof raw !== 'object') throw new Error('facts[' + index + '] 必须是对象。')
      const holder = resolveParty(parties, raw.holder)
      if (!holder) throw new Error('facts[' + index + '].holder 必须是 ' + parties.join(' / ') + ' 之一，收到：' + String(raw.holder))
      let cpRaw = raw.counterparty ?? raw.to ?? raw.target
      if (cpRaw == null || cpRaw === '') {
        if (parties.length === 2) cpRaw = holder === parties[0] ? parties[1] : parties[0]
        else throw new Error('facts[' + index + '].counterparty 不能为空：多主体案例必须逐个指明相对人。')
      }
      const counterparty = resolveParty(parties, cpRaw)
      if (!counterparty) throw new Error('facts[' + index + '].counterparty 必须是 ' + parties.join(' / ') + ' 之一，收到：' + String(cpRaw))
      if (counterparty === holder) throw new Error('facts[' + index + '] 的 holder 与 counterparty 不能相同。')
      const kind = cleanText(raw.kind)
      if (!CONCEPTS[kind]) throw new Error('facts[' + index + '].kind 未知：' + (kind || '(空)') + '。可用值：' + ORDER.join(', '))
      const matter = cleanText(raw.matter ?? raw.content)
      if (!matter) throw new Error('facts[' + index + '].matter 不能为空：请写明请求标的、行为或争议要件事项。')
      let id = cleanText(raw.id) || 'F' + (index + 1)
      const base = id
      let suffix = 2
      while (seen.has(id)) id = base + '#' + suffix++
      seen.add(id)
      const rawEvent = cleanText(raw.event)
      const priority = normalizePriority(raw.priority, rawEvent, raw.modality)
      const event = rawEvent || (priority === '备位' ? '备位抗辩' : priority === '主位' ? '主位抗辩' : '')
      const span = normalizeSpan(raw)
      const quote = cleanText(raw.quote)
      return {
        id, holder, counterparty, kind, matter,
        event, time: cleanText(raw.time),
        priority, claimId: cleanText(raw.claimId), issueId: cleanText(raw.issueId),
        targetFactId: cleanText(raw.targetFactId), proceduralStage: cleanText(raw.proceduralStage) || cleanText(raw.trialStage),
        modality: cleanText(raw.modality), burden: cleanText(raw.burden),
        defenseFailureType: cleanText(raw.defenseFailureType),
        evidenceIds: cleanStringArray(raw.evidenceIds), evidence: cleanText(raw.evidence),
        remedy: cleanText(raw.remedy), cnCategory: cleanText(raw.cnCategory ?? raw.category),
        courtView: cleanText(raw.courtView), courtQuote: cleanText(raw.courtQuote),
        courtPage: Number(raw.courtPage) > 0 ? Number(raw.courtPage) : 0, section: cleanText(raw.section),
        citation: cleanText(raw.citation ?? raw.authority), normBasis: cleanText(raw.normBasis ?? raw.citation),
        source: cleanText(raw.source ?? raw.sourceText), note: cleanText(raw.note),
        quote, page: Number(raw.page) > 0 ? Number(raw.page) : (span.page || 0), bbox: span.bbox || [],
        spanStart: Number.isInteger(raw.spanStart) ? raw.spanStart : -1,
        spanEnd: Number.isInteger(raw.spanEnd) ? raw.spanEnd : -1,
        verification: cleanText(raw.verification) || (quote ? 'manual' : 'manual'),
        annotationStatus: cleanText(raw.annotationStatus) || (raw.auto ? '机器初稿' : '人工已核'),
      }
    })
    const eventSeen = new Set()
    const events = Array.isArray(input.events) ? input.events.map((e, i) => normalizeEvent(e, i, parties, eventSeen)) : []
    const claimSeen = new Set()
    const claims = (Array.isArray(input.claims) ? input.claims : []).map((c, i) => {
      const item = normalizeClaimItem(c, i, parties)
      const b = item.id
      let s2 = 2
      while (claimSeen.has(item.id)) item.id = b + '#' + s2++
      claimSeen.add(item.id)
      return item
    })
    const obligations = (Array.isArray(input.obligations) ? input.obligations : []).map((o, i) => normalizeObligation(o, i, parties))
    return {
      id: cleanText(input.id), title: cleanText(input.title) || '未命名案例', source: cleanText(input.source),
      note: cleanText(input.note), parties, facts, events, claims, obligations,
      causeOfAction: cleanText(input.causeOfAction), caseNumber: cleanText(input.caseNumber),
      court: cleanText(input.court), groupId: cleanText(input.groupId),
      partyRoles: input.partyRoles && typeof input.partyRoles === 'object' ? input.partyRoles : {},
      legalDates: input.legalDates && typeof input.legalDates === 'object' ? {
        contractDate: cleanText(input.legalDates.contractDate || input.legalDates.factDate),
        factDate: cleanText(input.legalDates.factDate || input.legalDates.contractDate),
        filingDate: cleanText(input.legalDates.filingDate),
        judgmentDate: cleanText(input.legalDates.judgmentDate),
      } : {},
      pageRanges: Array.isArray(input.pageRanges) ? input.pageRanges : [],
      reasoning: input.reasoning && typeof input.reasoning === 'object' ? input.reasoning : null,
      extractionMeta: input.extractionMeta && typeof input.extractionMeta === 'object' ? input.extractionMeta : null,
    }
  }

  const STATUS_LABEL = {
    conflict: '存在内在冲突', warning: '需核对提示', contested: '已形成攻防争点',
    single: '单方明示主张', parallel: '多方主张待串联',
  }
  const LEVEL_LABEL = { error: '冲突', warn: '提示' }

  function normIssueText(value) {
    return cleanText(value).toLocaleLowerCase('zh-CN').replace(/[\s，,。；;：:（）()【】\[\]]/g, '')
  }
  function factKey(f) {
    return normIssueText(f.matter)
  }
  function factStageKey(f) {
    return cleanText(f.event) || cleanText(f.priority)
  }
  function briefFact(f) {
    return {
      id: f.id, holder: f.holder, counterparty: f.counterparty, kind: f.kind, matter: f.matter,
      event: f.event, priority: f.priority, claimId: f.claimId, courtView: f.courtView,
      page: f.page, quote: f.quote, verification: f.verification, annotationStatus: f.annotationStatus,
      burdenShort: CONCEPTS[f.kind].burdenShort, note: f.note,
    }
  }

  function buildReviewAdvice(groupKinds) {
    const steps = []
    if (groupKinds.has('occurAssert') || groupKinds.has('denyFact')) steps.push('①权利发生要件事实与本证审查（事实否认方以反证动摇）')
    if (groupKinds.has('barrierDef')) steps.push('②权利障碍抗辩是否成立（权利是否自始不发生）')
    if (groupKinds.has('extinctDef')) steps.push('③权利消灭抗辩是否成立（清偿、抵销等消灭事由由抗辩方举证）')
    if (groupKinds.has('barDef')) steps.push('④权利阻止抗辩是否阻却现时实现（时效或履行抗辩权）')
    if (groupKinds.has('rebuttal')) steps.push('⑤再抗辩是否排除上述抗辩（如第195条时效中断）')
    if (groupKinds.has('formation')) steps.push('形成变动行为的作出与到达生效时间')
    if (groupKinds.has('remedyClaim')) steps.push('⑥救济请求的转化依据、范围与计算')
    return steps.length ? '建议审查顺位：' + steps.join(' → ') + '。' : ''
  }

  function analyzeCase(input) {
    const validated = validateCase(input)
    const { title, parties, facts, events, claims, obligations } = validated
    const relationKey = (holder, counterparty) => holder + '\u0000' + counterparty

    // 攻防模型只记录明示主张：不自动生成对方未提出的抗辩“推定事实”，避免把潜在回应伪装成诉讼事实。
    const relations = facts.map((f) => ({
      id: f.id + ':E', factId: f.id, basis: 'explicit', holder: f.holder, counterparty: f.counterparty, kind: f.kind,
      matter: f.matter, event: f.event, time: f.time, remedy: f.remedy, cnCategory: f.cnCategory,
      courtView: f.courtView, section: f.section, citation: f.citation, source: f.source, note: f.note,
      claimId: f.claimId, priority: f.priority, proceduralStage: f.proceduralStage, page: f.page, verification: f.verification,
    }))

    const rows = []
    for (const party of parties) {
      for (const other of parties) {
        if (party === other) continue
        rows.push({ party, other, cells: ORDER.map((kind) => ({ kind, explicit: [], incoming: [], derived: [] })) })
      }
    }
    const rowMap = new Map(rows.map((row) => [relationKey(row.party, row.other), row]))
    for (const f of facts) {
      const cell = rowMap.get(relationKey(f.holder, f.counterparty)).cells.find((c) => c.kind === f.kind)
      cell.explicit.push(briefFact(f))
    }
    // 为每一格挂上“对方在同一事项/阶段提出的明示主张”，方便点击格子查看交锋。
    for (const row of rows) {
      for (const cell of row.cells) {
        const mattersOfCell = new Set(cell.explicit.map((e) => normIssueText(e.matter)))
        const claimIdsOfCell = new Set(cell.explicit.map((e) => cleanText(e.claimId)).filter(Boolean))
        if (!mattersOfCell.size && !claimIdsOfCell.size) continue
        const seenIds = new Set()
        for (const g of facts) {
          if (g.holder !== row.other || g.counterparty !== row.party) continue
          const hit = mattersOfCell.has(normIssueText(g.matter)) || (cleanText(g.claimId) && claimIdsOfCell.has(cleanText(g.claimId)))
          if (!hit) continue
          if (seenIds.has(g.id)) continue
          seenIds.add(g.id)
          cell.incoming.push(briefFact(g))
        }
      }
    }

    const translations = []
    const translationByFact = new Map()
    for (const f of facts) {
      if (!f.cnCategory) continue
      const mapping = translateCategory(f.cnCategory)
      const status = translationStatus(mapping, f.kind)
      const item = {
        factId: f.id, label: f.cnCategory, known: mapping.known, candidates: mapping.candidates,
        candidateLabels: mapping.candidates.map(conceptLabel), kind: f.kind, kindLabel: conceptLabel(f.kind),
        confidence: mapping.confidence, status, caveat: mapping.caveat, normativeNote: mapping.normativeNote,
        holder: f.holder, counterparty: f.counterparty, matter: f.matter, event: f.event,
      }
      translations.push(item)
      translationByFact.set(f.id, item)
    }

    const groups = new Map()
    for (const f of facts) {
      const key = factKey(f)
      if (!groups.has(key)) groups.set(key, { key, label: f.matter, event: '', facts: [], claimId: f.claimId || '' })
      groups.get(key).facts.push(f)
    }

    const issues = []
    const matters = []
    const contestations = []
    const contestSeen = new Set()
    let cSeq = 0

    const pushContestation = (type, a, b) => {
      const key = type + '|' + a.id + '|' + b.id
      if (contestSeen.has(key)) return
      contestSeen.add(key)
      cSeq++
      const claimSide = type === 'rebuttal' ? b : a
      const defSide = type === 'rebuttal' ? a : b
      contestations.push({
        id: 'C' + cSeq, type,
        claimFactId: claimSide.id, defenseFactId: defSide.id,
        claimant: claimSide.holder, defender: defSide.holder,
        claimKind: claimSide.kind, defenseKind: defSide.kind,
        matter: a.matter, event: a.event,
        issueFocus: type === 'rebuttal'
          ? '再抗辩是否足以排除对方的「' + CONCEPTS[a.kind].zh + '」（如时效中断、担保提供等再抗辩事由是否成立）'
          : crossPartyFocus(a.kind, b.kind),
        claimBurden: BURDEN_MAP[claimSide.kind], defenseBurden: BURDEN_MAP[defSide.kind],
        claimEvent: claimSide.event, defenseEvent: defSide.event,
        courtView: [claimSide.courtView, defSide.courtView].filter(Boolean).join(' / '),
      })
    }

    for (const group of groups.values()) {
      const groupIssues = []
      const issueSeen = new Set()
      const add = (level, code, message, ids) => {
        const key = level + '|' + code + '|' + ids.slice().sort().join('|') + '|' + message
        if (issueSeen.has(key)) return
        issueSeen.add(key)
        const item = { level, code, message, ids, matter: group.label, event: group.event }
        groupIssues.push(item)
        issues.push({ ...item, label: group.label })
      }

      // 1. 同主体（holder → counterparty）内在冲突与重复录入：仅在“同一顺位/阶段(event)”桶内比对；不同备位层级不互判冲突，但仍共享争点组以跨主体连线。
      const stageBuckets = new Map()
      for (const gf of group.facts) {
        const sk = factStageKey(gf)
        if (!stageBuckets.has(sk)) stageBuckets.set(sk, [])
        stageBuckets.get(sk).push(gf)
      }
      for (const stageOwn of stageBuckets.values()) {
      for (const holder of parties) {
        for (const cp of parties) {
          if (holder === cp) continue
          const own = stageOwn.filter((f) => f.holder === holder && f.counterparty === cp)
          if (!own.length) continue
          const kinds = new Set(own.map((f) => f.kind))
          for (const kind of kinds) {
            for (const inc of CONCEPTS[kind].incompatible) {
              if (kinds.has(inc) && ORDER.indexOf(kind) < ORDER.indexOf(inc)) {
                const ids = own.filter((f) => f.kind === kind || f.kind === inc).map((f) => f.id)
                const res = checkPair(kind, inc, 'sameHolder')
                add('error', 'self-conflict', holder + ' 对 ' + cp + ' 在同一事项/阶段上同时主张「' + CONCEPTS[kind].zh + '」与「' + CONCEPTS[inc].zh + '」（' + ids.join('、') + '）：' + res.message, ids)
              }
            }
          }
          for (const kind of ORDER) {
            const same = own.filter((f) => f.kind === kind)
            if (same.length > 1) {
              const ids = same.map((f) => f.id)
              add('warn', 'duplicate', holder + ' 对 ' + cp + ' 在同一事项/阶段上重复录入「' + CONCEPTS[kind].zh + '」' + same.length + ' 次（' + ids.join('、') + '），建议合并并汇总证据。', ids)
            }
          }
        }
      }

      }
      // 2. 跨主体攻防连线：对抗是诉讼争点，不是错误（跨主备位层级也可对同一请求连线）。
      for (let i = 0; i < group.facts.length; i++) {
        for (let j = i + 1; j < group.facts.length; j++) {
          const a = group.facts[i], b = group.facts[j]
          if (a.holder === b.holder) continue
          if (isOffensive(a.kind) && isDefenseKind(b.kind)) pushContestation('claim-defense', a, b)
          else if (isDefenseKind(a.kind) && isOffensive(b.kind)) pushContestation('claim-defense', b, a)
        }
      }
      // 再抗辩连线：连接同事项下的抗辩主张（再抗辩方与被抗辩方不同人时最典型，同人自洽抗辩链也允许但不与自身匹配）。
      const defenses = group.facts.filter((f) => f.kind === 'barrierDef' || f.kind === 'extinctDef' || f.kind === 'barDef')
      const rebuttals = group.facts.filter((f) => f.kind === 'rebuttal')
      for (const rb of rebuttals) {
        const targets = defenses.filter((d) => !(d.holder === rb.holder && d.counterparty === rb.counterparty))
        if (!targets.length) {
          add('warn', 'dangling-rebuttal', rb.id + ' 为「再抗辩」，但同一事项「' + group.label + '」' + (group.event ? '与阶段「' + group.event + '」' : '') + '下未找到对方对应的障碍、消灭或阻止抗辩；请补充被回应的抗辩，或核对两者的事项与阶段名称是否一致。', [rb.id])
        } else {
          for (const target of targets) pushContestation('rebuttal', target, rb)
        }
      }

      // 3. 中文法分类映射复核。
      for (const f of group.facts) {
        const t = translationByFact.get(f.id)
        if (!t) continue
        if (t.status === 'mismatch' || t.status === 'review') {
          add('warn', 'category-' + t.status, f.id + ' 的中文法分类「' + t.label + '」候选位置为 ' + (t.candidateLabels.length ? t.candidateLabels.join(' / ') : '无') + '，而录入位置为 ' + t.kindLabel + '；请核对分类与落格（分类不证明规范正当性）。', [f.id])
        }
      }

      const sideMap = new Map()
      for (const f of group.facts) {
        const k = relationKey(f.holder, f.counterparty)
        if (!sideMap.has(k)) sideMap.set(k, { party: f.holder, other: f.counterparty, explicit: [], derived: [] })
        sideMap.get(k).explicit.push({ id: f.id, kind: f.kind })
      }
      const sides = [...sideMap.values()]
      const groupKindSet = new Set(group.facts.map((f) => f.kind))
      const hasCross = contestations.some((c) => group.facts.some((f) => f.id === c.claimFactId))
      let status = 'single'
      if (groupIssues.some((i) => i.level === 'error')) status = 'conflict'
      else if (groupIssues.some((i) => i.level === 'warn')) status = 'warning'
      else if (hasCross) status = 'contested'
      else if (sides.length > 1) status = 'parallel'

      const groupStages = [...new Set(group.facts.map(factStageKey).filter(Boolean))]
      matters.push({
        key: group.key, label: group.label, event: groupStages.join(' / '), claimId: group.claimId, status,
        statusLabel: STATUS_LABEL[status], issues: groupIssues, sides,
        reviewAdvice: buildReviewAdvice(groupKindSet),
        facts: group.facts.map((f) => ({ id: f.id, holder: f.holder, counterparty: f.counterparty, kind: f.kind, event: f.event })),
      })
    }

    // 4. 动态事件链条检查：同一 matter 上相邻事件的前/后位置是否衔接。
    for (let i = 1; i < events.length; i++) {
      const prev = events[i - 1], curr = events[i]
      if (!prev.matter || prev.matter !== curr.matter) continue
      if (prev.afterKind && curr.beforeKind && prev.afterKind !== curr.beforeKind) {
        issues.push({
          level: 'warn', code: 'event-chain-gap', ids: [prev.id, curr.id], matter: curr.matter, event: '', label: curr.matter,
          message: '动态事件链条未衔接：' + prev.id + ' 的后位置为「' + CONCEPTS[prev.afterKind].zh + '」，而 ' + curr.id + ' 的前位置却是「' + CONCEPTS[curr.beforeKind].zh + '」；请核对是否遗漏中间法律行为或阶段。',
        })
      }
    }

    const questions = facts.map((f) => ({
      id: f.id, who: f.holder, whom: f.counterparty, matter: f.matter, position: f.kind,
      positionLabel: CONCEPTS[f.kind].zh, event: f.event, time: f.time, remedy: f.remedy, courtView: f.courtView,
    }))

    const courtViews = {
      supported: facts.filter((f) => courtViewGroup(f.courtView) === 'supported').length,
      rejected: facts.filter((f) => courtViewGroup(f.courtView) === 'rejected').length,
      partial: facts.filter((f) => courtViewGroup(f.courtView) === 'partial').length,
      notAddressed: facts.filter((f) => courtViewGroup(f.courtView) === 'notAddressed').length,
      unmarked: facts.filter((f) => courtViewGroup(f.courtView) === 'unmarked').length,
    }

    const stats = {
      facts: facts.length, relations: relations.length, derivedLinks: 0, parties: parties.length,
      pairs: parties.length * (parties.length - 1) / 2,
      matters: matters.length, events: events.length,
      conflicts: issues.filter((i) => i.level === 'error').length,
      selfConflicts: issues.filter((i) => i.code === 'self-conflict').length,
      warnings: issues.filter((i) => i.level === 'warn').length,
      contestations: contestations.length,
      contestedMatters: matters.filter((m) => m.status === 'contested').length,
      mattersConflict: matters.filter((m) => m.status === 'conflict').length,
      mattersConsistent: matters.filter((m) => m.status === 'contested').length,
      mattersContested: matters.filter((m) => m.status === 'contested').length,
      mattersSingle: matters.filter((m) => m.status === 'single').length,
      cellsWithContent: rows.reduce((n, row) => n + row.cells.filter((c) => c.explicit.length).length, 0),
      courtViews, courtSupported: courtViews.supported, courtRejected: courtViews.rejected,
      obligations: obligations.length, claims: claims.length,
      humanVerified: facts.filter((f) => f.annotationStatus === '人工已核').length,
      translations: translations.length,
      translationFlags: translations.filter((t) => t.status === 'mismatch' || t.status === 'review' || t.status === 'contested').length,
      translationMismatch: translations.filter((t) => t.status === 'mismatch').length,
    }

    const result = {
      id: validated.id, title, source: validated.source, note: validated.note, parties, facts, events, claims, obligations,
      causeOfAction: validated.causeOfAction, caseNumber: validated.caseNumber, court: validated.court, groupId: validated.groupId,
      partyRoles: validated.partyRoles, legalDates: validated.legalDates, pageRanges: validated.pageRanges,
      reasoning: validated.reasoning, extractionMeta: validated.extractionMeta,
      rows, relations, contestations, matters, issues, stats, translations, questions,
      method: {
        fiveQuestions: [
          '谁向谁提出主张或抗辩（holder → counterparty）',
          '针对哪一项请求标的或要件事实（matter）',
          '属于八位置中的哪一格（发生主张 / 事实否认 / 形成变动 / 救济请求 / 三类抗辩 / 再抗辩）',
          '处于哪一法律阶段或主备位层级（event / 阶段，用于区分预备性抗辩）',
          '法院是否采纳及由何种救济或举证责任承接（courtView / remedy）',
        ],
        caution: '只记录明示主张，不虚构对方未提出的抗辩；跨主体对抗是诉讼争点而非逻辑错误；本工具做形式建模与初稿识别，不替代法律解释与价值判断。',
      },
    }
    result.markdown = buildMarkdown(result)
    return result
  }

  function buildMarkdown(result) {
    const lines = []
    const { title, parties, facts, rows, matters, issues, stats, events, translations, contestations } = result
    lines.push('# 请求权—抗辩矩阵 · 案件攻防分析备忘')
    lines.push('')
    lines.push('**案件**：' + title + '  ')
    if (result.source) lines.push('**来源**：' + result.source + '  ')
    lines.push('**主体**：' + parties.join(' / ') + '  ')
    lines.push('**明示主张**：' + facts.length + ' 条 · **对抗争点连线**：' + stats.contestations + ' 条 · **动态事件**：' + events.length + ' 条  ')
    lines.push('**校验**：' + stats.conflicts + ' 处同主体内在冲突 / ' + stats.warnings + ' 条提示 / ' + stats.matters + ' 个事项组  ')
    lines.push('**法院态度标注**：支持 ' + stats.courtViews.supported + ' · 不支持 ' + stats.courtViews.rejected + ' · 部分支持 ' + stats.courtViews.partial + ' · 法院未回应 ' + (stats.courtViews.notAddressed || 0) + ' · 未识别/待确认 ' + stats.courtViews.unmarked)
    lines.push('')
    lines.push('> 攻防五问：谁向谁主张或抗辩；针对哪一请求或要件事项；属于八位置中的哪一格；处于哪一法律阶段或主备位层级；法院态度与救济/举证责任如何承接。')
    lines.push('> 原则：只记录明示主张，不虚构对方未提出的抗辩推定；跨主体对抗是诉讼争点而非错误；分类落格不等于规范正当性。')
    lines.push('')
    lines.push('## 一、八位置与证明责任速查')
    lines.push('')
    lines.push('| 位置 | 层级 | 含义 | 举证责任提示 |')
    lines.push('| --- | --- | --- | --- |')
    for (const k of ORDER) {
      lines.push('| ' + CONCEPTS[k].zh + '（' + CONCEPTS[k].en + '） | ' + tierLabel(k) + ' | ' + CONCEPTS[k].meaning + ' | ' + BURDEN_MAP[k] + ' |')
    }
    lines.push('')
    lines.push('## 二、事实主张明细（全部明示）')
    lines.push('')
    if (!facts.length) lines.push('（暂无事实条目）')
    for (const f of facts) {
      const extra = []
      if (f.event) extra.push('法律阶段/主备位：' + f.event)
      if (f.section) extra.push('文书段落：' + f.section)
      if (f.courtView) extra.push('法院态度：' + f.courtView)
      if (f.remedy) extra.push('救济/后果：' + f.remedy)
      if (f.cnCategory) extra.push('中文法分类：' + f.cnCategory)
      lines.push('- **' + f.id + '**　' + f.holder + ' → ' + f.counterparty + '：**' + CONCEPTS[f.kind].zh + '**（' + CONCEPTS[f.kind].alias + '） — ' + f.matter + (extra.length ? '；' + extra.join('；') : '') + (f.note ? '（' + f.note + '）' : ''))
    }
    lines.push('')
    lines.push('## 三、攻防矩阵（逐对主体 × 8 位置，明示计数）')
    lines.push('')
    lines.push('| 主张方 → 相对方 | ' + ORDER.map((k) => CONCEPTS[k].zh).join(' | ') + ' |')
    lines.push('|' + ['---'].concat(ORDER.map(() => '---')).join('|') + '|')
    for (const row of rows) {
      lines.push('| ' + row.party + ' → ' + row.other + ' | ' + row.cells.map((cell) => cell.explicit.length ? cell.explicit.map((f) => f.id).join('、') : '—').join(' | ') + ' |')
    }
    lines.push('')
    lines.push('## 四、跨主体争点对抗与再抗辩连线')
    lines.push('')
    if (!contestations.length) lines.push('（当前未形成跨主体对抗连线；可补充相对方对同一事项的回应主张。）')
    for (const c of contestations) {
      lines.push('- **' + c.id + '**' + (c.type === 'rebuttal' ? '（再抗辩）' : '（攻防对抗）') + '　' + c.claimant + ' 对 ' + c.defender + '：' + CONCEPTS[c.claimKind].zh + '（' + c.claimFactId + '） ↔ ' + CONCEPTS[c.defenseKind].zh + '（' + c.defenseFactId + '）；争点焦点：' + c.issueFocus + (c.courtView ? '；法院态度：' + c.courtView : ''))
    }
    lines.push('')
    lines.push('## 五、动态事件与状态变迁')
    lines.push('')
    if (!events.length) lines.push('（暂无事件条目）')
    for (const e of events) {
      const before = e.beforeKind ? CONCEPTS[e.beforeKind].zh : '—'
      const after = e.afterKind ? CONCEPTS[e.afterKind].zh : '—'
      lines.push('- **' + e.id + '**' + (e.time ? '（' + e.time + '）' : '') + '　' + e.actor + ' → ' + e.counterparty + '：' + e.trigger + '；事项「' + e.matter + '」；' + before + ' → ' + after + (e.remedy ? '；救济：' + e.remedy : '') + (e.note ? '；' + e.note : ''))
    }
    lines.push('')
    lines.push('## 六、按事项 / 法律阶段校验与审查顺位')
    lines.push('')
    if (!matters.length) lines.push('（暂无待校验事项）')
    for (const m of matters) {
      lines.push('### ' + m.label + (m.event ? ' / ' + m.event : ''))
      for (const side of m.sides) {
        const own = side.explicit.length ? side.explicit.map((f) => CONCEPTS[f.kind].zh + '（' + f.id + '）').join('、') : '无'
        lines.push('- ' + side.party + ' → ' + side.other + '：' + own)
      }
      lines.push('- 状态：' + m.statusLabel)
      if (m.reviewAdvice) lines.push('- ' + m.reviewAdvice)
      for (const issue of m.issues) lines.push('- [' + (issue.level === 'error' ? '冲突' : '提示') + ']（' + issue.code + '）' + issue.message)
      lines.push('')
    }
    lines.push('## 七、中文法分类映射复核')
    lines.push('')
    if (!translations.length) lines.push('（未填写中文法分类。）')
    for (const t of translations) {
      lines.push('- ' + t.factId + '「' + t.label + '」→ 候选：' + (t.candidateLabels.length ? t.candidateLabels.join(' / ') : '未内置') + '；信任度：' + t.confidence + '；状态：' + t.status + '；' + t.caveat)
    }
    lines.push('')
    lines.push('## 八、问题清单（内在冲突与形式提示）')
    lines.push('')
    if (!issues.length) lines.push('- 未发现同主体内在冲突或形式提示问题。')
    for (const issue of issues) {
      lines.push('- [' + (issue.level === 'error' ? '冲突' : '提示') + '] [' + issue.label + ']（' + issue.code + '）' + issue.message)
    }
    lines.push('')
    lines.push('---')
    lines.push('由 dsh-claim-defense-matrix 在本地确定性生成 · 0 模型调用 · 用于教学与研究辅助，不构成法律意见。')
    return lines.join('\n')
  }

  function analyzeCases(cases) {
    if (!Array.isArray(cases)) throw new Error('cases 必须是数组。')
    return cases.map((c, i) => {
      try { return analyzeCase(c) } catch (err) {
        return { error: err && err.message ? err.message : String(err), title: cleanText(c && c.title) || '案例 ' + (i + 1), id: cleanText(c && c.id), source: cleanText(c && c.source) }
      }
    })
  }

  // ===================== 极简本地 XLSX 写入器（store + CRC32，无依赖） =====================
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
      table[n] = c >>> 0
    }
    return table
  })()
  function crc32(bytes) {
    let c = 0xFFFFFFFF
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8)
    return (c ^ 0xFFFFFFFF) >>> 0
  }
  function utf8(text) { return new TextEncoder().encode(String(text)) }
  function zipStore(files) {
    const chunks = []
    const central = []
    let offset = 0
    const now = new Date()
    const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31)
    const dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31)
    for (const file of files) {
      const name = utf8(file.name)
      const data = file.data instanceof Uint8Array ? file.data : utf8(file.data)
      const crc = crc32(data)
      const local = new Uint8Array(30 + name.length)
      const lv = new DataView(local.buffer)
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true)
      lv.setUint16(10, dosTime, true); lv.setUint16(12, dosDate, true); lv.setUint32(14, crc, true)
      lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true)
      local.set(name, 30)
      chunks.push(local, data)
      const cd = new Uint8Array(46 + name.length)
      const cv = new DataView(cd.buffer)
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true)
      cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true)
      cv.setUint16(28, name.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true); cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true)
      cd.set(name, 46)
      central.push(cd)
      offset += local.length + data.length
    }
    const centralSize = central.reduce((n, c) => n + c.length, 0)
    const end = new Uint8Array(22)
    const ev = new DataView(end.buffer)
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true)
    const all = new Uint8Array(offset + centralSize + 22)
    let p = 0
    for (const chunk of chunks) { all.set(chunk, p); p += chunk.length }
    for (const chunk of central) { all.set(chunk, p); p += chunk.length }
    all.set(end, p)
    return all
  }
  function xmlEscape(value) {
    return String(value == null ? '' : value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  }
  function colName(index) {
    let s = ''
    let n = index + 1
    while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26) }
    return s
  }
  function sheetName(name, used) {
    let s = String(name || 'Sheet').replace(/[\\/?*\[\]:]/g, '_').slice(0, 31) || 'Sheet'
    const base = s
    let i = 2
    while (used.has(s)) { const suffix = '_' + i++; s = base.slice(0, 31 - suffix.length) + suffix }
    used.add(s)
    return s
  }
  function sheetXml(rows, widths) {
    const maxCols = rows.reduce((n, row) => Math.max(n, row.length), 0)
    const out = []
    out.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>')
    out.push('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">')
    out.push('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>')
    out.push('<sheetFormatPr defaultRowHeight="15"/>')
    if (maxCols) {
      out.push('<cols>')
      for (let c = 0; c < maxCols; c++) {
        const w = widths && widths[c] ? widths[c] : Math.min(48, Math.max(10, ((rows[0] && rows[0][c] != null ? String(rows[0][c]).length : 10) * 1.6) + 4))
        out.push('<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w.toFixed(1) + '" customWidth="1"/>')
      }
      out.push('</cols>')
    }
    out.push('<sheetData>')
    rows.forEach((row, r) => {
      out.push('<row r="' + (r + 1) + '"' + (r === 0 ? ' ht="22" customHeight="1"' : '') + '>')
      row.forEach((value, c) => {
        if (value == null || value === '') return
        const ref = colName(c) + (r + 1)
        if (typeof value === 'number' && isFinite(value)) {
          out.push('<c r="' + ref + '"' + (r === 0 ? ' s="1"' : '') + '><v>' + value + '</v></c>')
        } else {
          const text = typeof value === 'object' ? JSON.stringify(value) : String(value)
          out.push('<c r="' + ref + '" t="inlineStr"' + (r === 0 ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xmlEscape(text) + '</t></is></c>')
        }
      })
      out.push('</row>')
    })
    out.push('</sheetData>')
    if (maxCols && rows.length > 1) out.push('<autoFilter ref="A1:' + colName(maxCols - 1) + rows.length + '"/>')
    out.push('</worksheet>')
    return out.join('')
  }
  function buildXlsx(sheets) {
    const used = new Set()
    const prepared = sheets.map((s) => ({
      name: sheetName(s.name, used), rows: s.rows && s.rows.length ? s.rows : [['']], widths: s.widths || [],
    }))
    const files = []
    const contentTypes = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">', '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>', '<Default Extension="xml" ContentType="application/xml"/>', '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>', '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>']
    prepared.forEach((_, i) => contentTypes.push('<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'))
    contentTypes.push('</Types>')
    files.push({ name: '[Content_Types].xml', data: contentTypes.join('') })
    files.push({ name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' })
    const wb = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>']
    const wbRels = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">']
    prepared.forEach((s, i) => {
      wb.push('<sheet name="' + xmlEscape(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>')
      wbRels.push('<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>')
      files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(s.rows, s.widths) })
    })
    wb.push('</sheets></workbook>')
    wbRels.push('<Relationship Id="rId' + (prepared.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
    files.push({ name: 'xl/workbook.xml', data: wb.join('') })
    files.push({ name: 'xl/_rels/workbook.xml.rels', data: wbRels.join('') })
    const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>'
    files.push({ name: 'xl/styles.xml', data: styles })
    return zipStore(files)
  }

  function buildBatchWorkbook(cases) {
    if (!Array.isArray(cases)) throw new Error('cases 必须是数组。')
    const analyses = cases.map((c, i) => {
      const a = analyzeCase(c)
      return { ...a, caseId: a.id || 'CASE-' + (i + 1), order: i + 1 }
    })
    const overview = [['案例序号', '案例ID', '案例标题', '来源文件', '主体数', '主体', '明示主张数', '对抗争点连线数', '事项组数', '内在冲突数', '提示数', '已形成争点事项组', '单方主张事项组', '动态事件数', '法院采纳', '法院未采纳', '法院部分采纳', '法院态度未标注', '分类映射待复核', '备注']]
    const detail = [['案例ID', '案例标题', '来源文件', '事实ID', '主张方(holder)', '相对方(counterparty)', '位置代码', '位置简称', '位置全名', '所属阶次', '事项/请求标的', '法律阶段/主备位(event)', '文书段落(section)', '法院态度(courtView)', '证明责任定位', '救济/后果', '中文法分类', '分类对应状态', '规范依据', '备注', '来源片段', '请求项ID(claimId)', '顺位(priority)', '审级/程序阶段(proceduralStage)', '主张性质(modality)', '法院态度细分', '法院理由原句(courtQuote)', '页码(page)', '原文锚点(quote)', '锚点核验(verification)', '标注状态(annotationStatus)', '举证与失败类型']]
    const matrixHead = [['案例ID', '案例标题', '主张方', '相对方'].concat(ORDER.map((k) => CONCEPTS[k].zh + '-明示数'), ['合计'])]
    const contestRows = [['案例ID', '案例标题', '连线ID', '类型', '事项', '法律阶段/主备位', '主张方', '主张位置', '相对方(抗辩方)', '抗辩/防御位置', '争点焦点', '主张方举证提示', '抗辩方举证提示', '法院态度']]
    const matterRows = [['案例ID', '案例标题', '事项', '法律阶段/主备位', '状态', '涉及条目', '审查顺序建议', '问题数', '问题代码']]
    const eventRows = [['案例ID', '案例标题', '事件ID', '时间', '行动者', '相对人', '触发事件', '事项', '前位置', '后位置', '救济/后果', '备注', '来源']]
    const issues = [['案例ID', '案例标题', '级别', '代码', '事项', '法律阶段/主备位', '涉及条目', '说明']]
    const translations = [['案例ID', '案例标题', '事实ID', '中文法分类', '录入位置', '候选位置', '信任度', '映射状态', '说明', '规范评价提示']]
    const claimRows = [['案例ID', '案例标题', '请求项ID', '请求方', '相对方', '诉请内容', '金额', '争点标签', '诉讼类型', '请求基础', '程序阶段', '裁判结果', '裁判理由', '页码', '原文锚点', '复核状态']]
    const obligationRows = [['案例ID', '案例标题', '义务ID', '请求项ID', '争点事项', '债务人', '债权人', '主体角色类型', '给付/义务内容', '金额', '单位', '履行期限', '义务类型', '权利来源', '依据(条款/法条)', '存续状态', '状态理由', '保证方式', '责任份额', '证据', '页码', '原文锚点', '核验状态', '复核状态', '备注']]
    const elementRows = [['案例ID', '案例标题', '请求项ID', '争点事项', '请求权基础类型', '要件ID', '要件名称', '要件归属', '要件说明', '证明责任方', '匹配本证/主张ID', '匹配抗辩ID', '法院认定', '检视状态', '未支持原因类型', '分析提示', '法条引用']]
    const criticRows = [['案例ID', '案例标题', '级别', '问题类型', '请求项ID', '涉及条目', '复核意见', '处理建议']]
    const normRefRows = [['案例ID', '案例标题', '规范ID', '规范名称', '法条', '施行日期', '失效日期', '本案适用状态', '适用性说明', '检索匹配度']]
    const anchorRows = [['案例ID', '案例标题', '条目类型', '条目ID', '主张方/债务人', '位置/义务类型', '页码', '原文锚点quote', '文档内起止', '原文核验', '标注状态', '抽取引擎/模型']]
    const readme = [
      ['dsh-claim-defense-matrix · 批量导出说明（请求权—抗辩矩阵）'],
      ['运行方式', '全部在本地确定性生成；无网络请求、无模型调用、无 token 消耗。'],
      ['攻防五问', '谁向谁主张或抗辩；针对哪一请求标的/要件事项；属于八位置中的哪一格；处于哪一法律阶段或主备位层级；法院态度与举证/救济如何承接。'],
      ['位置代码', ORDER.map((k) => k + '=' + CONCEPTS[k].zh + '/' + CONCEPTS[k].alias).join('；')],
      ['明示原则', '本模型只记录明示主张，不自动生成对方未提出的抗辩“推定事实”，以免虚增案件事实。'],
      ['冲突与争点分离', '同一主体对同一事项在同一法律阶段内出现正面矛盾主张（如“发生主张+事实否认”）记为内在冲突；跨主体的主张与抗辩相互对立属于正常诉讼争点，记入「争点对抗明细」。'],
      ['主备位抗辩处理', '诉讼中允许的预备性（假设性）抗辩（如“未欠款；即便欠款也已清偿”），请为不同顺位填写不同的「法律阶段/主备位(event)」（如“主位”“备位”），即可避免误报冲突。'],
      ['event 字段用法', 'event 表示实体法律阶段或主备位层级，不要用来填写“原告诉称/被告辩称”等文书段落（段落自动保存在 section 列），否则同一争点会被拆开而不互相校验。'],
      ['法院态度', '支持兼容标签：支持/采纳、部分支持/部分采纳、不支持/未采纳、法院未回应（法院未予处理，不能混入未标注），空值表示未识别或待人工确认。做实证时必须区分“法院未回应”与“未识别”。'],
      ['双账本结构', '“攻防事实明细”记录诉讼攻防立场（账本B）；新增的“实体权利义务”表记录债权人/债务人/给付内容/金额/期限/消灭状态/保证方式（账本A）。'],
      ['主备位新规则', 'v2 按同一争点(matter)聚组，但在同一顺位/阶段(event/priority)桶内检查同主体矛盾：备位抗辩不会与主位否认误报冲突，同时仍能跨主体连到对方主请求。'],
      ['证据锚点硬校验', '深度解析模式只把 quote 能在所标页码原文中匹配到的条目放入正式表；匹配不到的进入待人工确认队列，确认后才入库。'],
      ['证明责任', '按罗森贝格规范说给出原则性提示：权利发生要件由主张方本证，障碍/消灭/阻止抗辩要件由抗辩方本证，否认方以反证动摇；具体倒置或推定规则须人工调整。'],
      ['使用限制', '用于教学/研究辅助，不构成法律意见；分类落格与规范正当性论证必须分开。'],
      ['工作表', '保留原 9 表（案例总览、攻防事实明细、矩阵宽表、争点对抗明细、事项组校验、动态事件变迁、问题清单、规范映射、说明）并追加 6 张实证表（诉请清单、实体权利义务、要件检视明细、推理复核问题、规范检索与时点、证据锚点与复核），共 15 表。'],
    ]
    for (const a of analyses) {
      overview.push([
        a.order, a.caseId, a.title, a.source, a.parties.length, a.parties.join(' / '), a.stats.facts, a.stats.contestations,
        a.stats.matters, a.stats.conflicts, a.stats.warnings, a.stats.mattersContested, a.stats.mattersSingle, a.stats.events,
        a.stats.courtViews.supported, a.stats.courtViews.rejected, a.stats.courtViews.partial, a.stats.courtViews.unmarked,
        a.stats.translationFlags, a.note,
      ])
      const reasoning = a.reasoning || {}
      for (const cr of (reasoning.claimReviews || [])) {
        for (const el of (cr.elements || [])) {
          elementRows.push([a.caseId, a.title, cr.claimId || '', cr.matter || '', cr.basisLabel || cr.basisType || '', el.elementId || '', el.name || '', el.side || '', el.requirement || '', el.burdenParty || '', (el.matchedFactIds || []).join('、'), (el.matchedDefenseIds || []).join('、'), el.courtFinding || '', el.status || '', el.failureType || '', el.analysis || '', (el.normIds || []).join('、')])
        }
      }
      for (const cf of (reasoning.criticFindings || [])) {
        criticRows.push([a.caseId, a.title, cf.severity || '', cf.code || '', cf.claimId || '', (cf.factIds || []).join('、'), cf.message || '', cf.suggestion || ''])
      }
      for (const rn of (reasoning.retrievedNorms || [])) {
        normRefRows.push([a.caseId, a.title, rn.normId || rn.id || '', rn.citation || '', rn.law || '', rn.effectiveFrom || '', rn.effectiveTo || '', rn.applicability || '', rn.applicabilityNote || '', rn.score || 0])
      }
      for (const c of a.claims) {
        claimRows.push([a.caseId, a.title, c.id, c.claimant, c.respondent, c.text, c.amount, c.matter, c.claimType, c.basis, c.proceduralStage, c.outcome, c.outcomeReason, c.page, c.quote, c.annotationStatus])
      }
      for (const o of a.obligations) {
        obligationRows.push([a.caseId, a.title, o.id, o.claimId, o.matter, o.debtor, o.creditor, o.obligorType, o.content, o.amount, o.amountUnit, o.dueDate, o.obligationType, o.sourceType, o.sourceBasis, o.status, o.statusReason, o.guaranteeType, o.liabilityShare, o.evidence, o.page, o.quote, o.verification, o.annotationStatus, o.note])
      }
      for (const f of a.facts) {
        anchorRows.push([a.caseId, a.title, '攻防事实', f.id, f.holder + '→' + f.counterparty, CONCEPTS[f.kind].zh, f.page, f.quote || f.source, f.spanStart >= 0 ? f.spanStart + '-' + f.spanEnd : '', f.verification, f.annotationStatus, (a.extractionMeta && (a.extractionMeta.model || a.extractionMeta.engine)) || ''])
      }
      for (const o of a.obligations) {
        anchorRows.push([a.caseId, a.title, '实体义务', o.id, o.debtor + '→' + o.creditor, o.obligationType, o.page, o.quote, o.spanStart >= 0 ? o.spanStart + '-' + o.spanEnd : '', o.verification, o.annotationStatus, (a.extractionMeta && (a.extractionMeta.model || a.extractionMeta.engine)) || ''])
      }
      for (const t of a.translations) {
        translations.push([a.caseId, a.title, t.factId, t.label, t.kindLabel, t.candidateLabels.join(' / '), t.confidence, t.status, t.caveat, t.normativeNote])
      }
      for (const f of a.facts) {
        const m = f.cnCategory ? translateCategory(f.cnCategory) : null
        detail.push([
          a.caseId, a.title, a.source, f.id, f.holder, f.counterparty, f.kind, CONCEPTS[f.kind].zh, CONCEPTS[f.kind].alias,
          tierLabel(f.kind), f.matter, f.event, f.section, f.courtView, BURDEN_MAP[f.kind], f.remedy, f.cnCategory,
          m ? translationStatus(m, f.kind) : '', f.citation, f.note, f.source,
          f.claimId, f.priority, f.proceduralStage, f.modality, courtViewGroup(f.courtView), f.courtQuote, f.page || '', f.quote, f.verification, f.annotationStatus, [f.burden, f.defenseFailureType, f.evidence].filter(Boolean).join('｜'),
        ])
      }
      for (const row of a.rows) {
        const counts = row.cells.map((cell) => cell.explicit.length)
        matrixHead.push([a.caseId, a.title, row.party, row.other].concat(counts, [counts.reduce((x, y) => x + y, 0)]))
      }
      for (const c of a.contestations) {
        contestRows.push([
          a.caseId, a.title, c.id, c.type === 'rebuttal' ? '再抗辩连线' : '攻防对抗', c.matter, c.event,
          c.claimant, CONCEPTS[c.claimKind].zh + '(' + c.claimFactId + ')', c.defender, CONCEPTS[c.defenseKind].zh + '(' + c.defenseFactId + ')',
          c.issueFocus, c.claimBurden, c.defenseBurden, c.courtView,
        ])
      }
      for (const m of a.matters) {
        const codes = [...new Set(m.issues.map((i) => i.code))].join(' / ')
        matterRows.push([a.caseId, a.title, m.label, m.event, m.statusLabel, m.facts.map((f) => f.id).join('、'), m.reviewAdvice || '', m.issues.length, codes])
      }
      for (const e of a.events) {
        eventRows.push([a.caseId, a.title, e.id, e.time, e.actor, e.counterparty, e.trigger, e.matter, e.beforeKind ? CONCEPTS[e.beforeKind].zh : '', e.afterKind ? CONCEPTS[e.afterKind].zh : '', e.remedy, e.note, e.source])
      }
      for (const issue of a.issues) {
        issues.push([a.caseId, a.title, LEVEL_LABEL[issue.level] || issue.level, issue.code, issue.matter, issue.event, (issue.ids || []).join('、'), issue.message])
      }
    }
    return buildXlsx([
      { name: '案例总览', rows: overview, widths: [10, 16, 28, 26, 8, 24, 10, 12, 10, 10, 8, 12, 12, 10, 10, 10, 12, 12, 12, 30] },
      { name: '攻防事实明细', rows: detail },
      { name: '矩阵宽表', rows: matrixHead },
      { name: '争点对抗明细', rows: contestRows },
      { name: '事项组校验', rows: matterRows },
      { name: '动态事件变迁', rows: eventRows },
      { name: '问题清单', rows: issues },
      { name: '规范映射', rows: translations },
      { name: '说明', rows: readme, widths: [20, 110] },
      { name: '诉请清单', rows: claimRows },
      { name: '实体权利义务', rows: obligationRows },
      { name: '要件检视明细', rows: elementRows },
      { name: '推理复核问题', rows: criticRows },
      { name: '规范检索与时点', rows: normRefRows },
      { name: '证据锚点与复核', rows: anchorRows },
    ])
  }

  function reference(kind) {
    if (kind !== undefined && kind !== null && kind !== '') {
      const c = CONCEPTS[kind]
      if (!c) throw new Error('未知的攻防位置：' + String(kind) + '。可用值：' + ORDER.join(', '))
      return {
        kind, ...c, guide: GUIDES[kind], tierLabel: tierLabel(kind), burden: BURDEN_MAP[kind],
        incompatibleLabels: c.incompatible.map(conceptLabel),
      }
    }
    return {
      order: [...ORDER],
      concepts: ORDER.map((key) => ({ key, ...CONCEPTS[key], guide: GUIDES[key], tierLabel: tierLabel(key), burden: BURDEN_MAP[key] })),
      pairs: PAIRS.map((p) => ({ ...p, leftLabel: conceptLabel(p.left), rightLabel: conceptLabel(p.right) })),
      categories: CN_CATEGORIES.map((c) => ({ id: c.id, label: c.label, candidates: c.candidates.map(conceptLabel), confidence: c.confidence, caveat: c.caveat })),
      method: {
        fiveQuestions: [
          '谁向谁主张或抗辩（holder → counterparty）', '针对哪一请求标的或要件事项（matter）',
          '属于八位置中的哪一格', '处于哪一法律阶段或主备位层级（event）', '法院态度与举证/救济如何承接（courtView / remedy）',
        ],
        note: '区分否认（denyFact）与抗辩（barrierDef/extinctDef/barDef）；再抗辩（rebuttal）须有在先抗辩作为靶子。',
      },
      note: '只记录明示主张，不自动生成对方未提出的抗辩推定；同主体正面矛盾才判为冲突，跨主体对抗属于正常诉讼争点。',
    }
  }

  const CORE = {
    ORDER, CONCEPTS, PAIRS, GUIDES, CN_CATEGORIES, COURT_VIEW_VALUES, courtViewGroup, cleanText, conceptLabel, tierLabel, checkPair,
    translateCategory, translationStatus, validateCase, analyzeCase, analyzeCases, reference, buildMarkdown,
    buildXlsx, buildBatchWorkbook, zipStore, crc32, xmlEscape,
  }
  root.__CLAIM_DEFENSE_CORE__ = CORE
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE
})(typeof globalThis !== 'undefined' ? globalThis : this)
