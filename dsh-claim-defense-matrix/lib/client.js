// dsh-claim-defense-matrix client v2 — 请求权—抗辩矩阵 · 深度解析 / 双账本 / 要件说理 / 实证评测工作台
// Classic DSH Client-UI bundle: window.__ModuleLoader__.load({ id, factory(require) })
// 说明：本文件为模板，构建脚本会把 core / legal-kb / deep-pipeline / evaluation / extraction 依次内联到标记位置。
(function () {
;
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

;

;
/**
 * dsh-claim-defense-matrix v2 — 本地规范知识库（纯数据 + 确定性检索/时点判断，可在浏览器与 Node 运行）
 * 所有条文均按官方公布文本整理；部分较长条文以 `excerpt: true` 标注为精确摘录（非全文替代）。
 * 时间规则 timeRule：
 *   - legalFact：按法律事实/合同成立日期（factDate / contractDate）判断
 *   - filing：按一审案件受理日期（filingDate）判断，并处理民间借贷利率跨期衔接
 *   - contractUnfinalized：民法典施行后法律事实 + 本解释施行后尚未终审（法释〔2023〕13号第69条）
 */
(function (root) {
  'use strict'

  const MINJIAN = '最高人民法院关于审理民间借贷案件适用法律若干问题的规定'
  const GUARANTEE_INTERP = '最高人民法院关于适用《中华人民共和国民法典》有关担保制度的解释'
  const CONTRACT_INTERP = '最高人民法院关于适用《中华人民共和国民法典》合同编通则若干问题的解释'
  const TIME_INTERP = '最高人民法院关于适用《中华人民共和国民法典》时间效力的若干规定'
  const CIVIL = '中华人民共和国民法典'
  const CONTRACT_OLD = '中华人民共和国合同法'

  const NORMS = []
  function add(entry) {
    const item = Object.assign({
      docNumber: '', version: '', effectiveFrom: '', effectiveTo: '', timeRule: 'legalFact',
      applicabilityNote: '', excerpt: false, keywords: [], tags: [],
    }, entry)
    item.citation = item.shortLaw + '第' + item.article + '条'
    NORMS.push(item)
  }
  function civil(num, cn, text, keywords, tags, extra) {
    add(Object.assign({
      id: 'civil-' + num, law: CIVIL, shortLaw: '《民法典》', article: cn, articleNum: num,
      effectiveFrom: '2021-01-01', text, keywords: keywords || [], tags: ['民法典'].concat(tags || []),
      timeRule: 'legalFact',
      applicabilityNote: '民法典自2021年1月1日起施行；施行前的法律事实原则上适用当时的法律（见时间效力规定第1条）。',
    }, extra || {}))
  }
  function oldContract(num, cn, text, keywords, successorId) {
    add({
      id: 'contract-old-' + num, law: CONTRACT_OLD, shortLaw: '《合同法》', article: cn, articleNum: num,
      effectiveFrom: '1999-10-01', effectiveTo: '2020-12-31', timeRule: 'legalFact',
      text, keywords: keywords || [], tags: ['旧合同法', '合同法'],
      successorId: successorId || '',
      applicabilityNote: '《合同法》自2021年1月1日起废止；适用于民法典施行前的法律事实（须核对时间效力规定衔接条款）。',
    })
  }

  // ==================== 民法典：总则与诉讼时效 ====================
  civil(18, '十八', '成年人为完全民事行为能力人，可以独立实施民事法律行为。十六周岁以上的未成年人，以自己的劳动收入为主要生活来源的，视为完全民事行为能力人。', ['行为能力', '完全民事行为能力', '成年'], ['主体'])
  civil(143, '一百四十三', '具备下列条件的民事法律行为有效：（一）行为人具有相应的民事行为能力；（二）意思表示真实；（三）不违反法律、行政法规的强制性规定，不违背公序良俗。', ['有效要件', '意思表示真实', '民事行为能力'], ['效力'])
  civil(145, '一百四十五', '限制民事行为能力人实施的纯获利益的民事法律行为或者与其年龄、智力、精神健康状况相适应的民事法律行为有效；实施的其他民事法律行为经法定代理人同意或者追认后有效。', ['限制行为能力', '追认', '效力待定'], ['效力'])
  civil(146, '一百四十六', '行为人与相对人以虚假的意思表示实施的民事法律行为无效。以虚假的意思表示隐藏的民事法律行为的效力，依照有关法律规定处理。', ['虚假意思表示', '通谋虚伪'], ['效力'])
  civil(153, '一百五十三', '违反法律、行政法规的强制性规定的民事法律行为无效。但是，该强制性规定不导致该民事法律行为无效的除外。违背公序良俗的民事法律行为无效。', ['强制性规定', '公序良俗', '合同无效'], ['效力', '无效抗辩'])
  civil(154, '一百五十四', '行为人与相对人恶意串通，损害他人合法权益的民事法律行为无效。', ['恶意串通'], ['效力'])
  civil(157, '一百五十七', '民事法律行为无效、被撤销或者确定不发生效力后，行为人因该行为取得的财产，应当予以返还；不能返还或者没有必要返还的，应当折价补偿。有过错的一方应当赔偿对方由此所受到的损失；各方都有过错的，应当各自承担相应的责任。法律另有规定的，依照其规定。', ['无效后果', '返还财产', '折价补偿', '过错赔偿'], ['无效后果', '返还'])
  civil(171, '一百七十一', '行为人没有代理权、超越代理权或者代理权终止后，仍然实施代理行为，未经被代理人追认的，对被代理人不发生效力。', ['无权代理', '追认'], ['代理'])
  civil(172, '一百七十二', '行为人没有代理权、超越代理权或者代理权终止后，仍然实施代理行为，相对人有理由相信行为人有代理权的，代理行为有效。', ['表见代理', '有理由相信'], ['代理'])
  civil(188, '一百八十八', '向人民法院请求保护民事权利的诉讼时效期间为三年。法律另有规定的，依照其规定。诉讼时效期间自权利人知道或者应当知道权利受到损害以及义务人之日起计算。', ['诉讼时效', '三年', '时效起算'], ['时效', '阻止抗辩'])
  civil(189, '一百八十九', '当事人约定同一债务分期履行的，诉讼时效期间自最后一期履行期限届满之日起计算。', ['分期履行', '最后一期', '诉讼时效'], ['时效'])
  civil(192, '一百九十二', '诉讼时效期间届满的，义务人可以提出不履行义务的抗辩。诉讼时效期间届满后，义务人同意履行的，不得以诉讼时效期间届满为由抗辩；义务人已经自愿履行的，不得请求返还。', ['时效届满', '时效抗辩', '同意履行'], ['时效', '阻止抗辩'])
  civil(193, '一百九十三', '人民法院不得主动适用诉讼时效的规定。', ['不得主动适用', '诉讼时效'], ['时效', '释明边界'])
  civil(194, '一百九十四', '在诉讼时效期间的最后六个月内，因不可抗力或者其他法定障碍不能行使请求权的，诉讼时效中止。自中止时效的原因消除之日起满六个月，诉讼时效期间届满。', ['时效中止', '最后六个月', '不可抗力'], ['时效'])
  civil(195, '一百九十五', '有下列情形之一的，诉讼时效中断，从中断、有关程序终结时起，诉讼时效期间重新计算：（一）权利人向义务人提出履行请求；（二）义务人同意履行义务；（三）权利人提起诉讼或者申请仲裁；（四）与提起诉讼或者申请仲裁具有同等效力的其他情形。', ['时效中断', '重新计算', '同意履行', '催告', '承诺还款'], ['时效', '再抗辩'])

  // ==================== 民法典：合同编通则 ====================
  civil(465, '四百六十五', '依法成立的合同，受法律保护。依法成立的合同，仅对当事人具有法律约束力，但是法律另有规定的除外。', ['合同成立', '法律约束力', '合同相对性'], ['合同效力'])
  civil(490, '四百九十', '当事人采用合同书形式订立合同的，自当事人均签名、盖章或者按指印时合同成立。在签名、盖章或者按指印之前，当事人一方已经履行主要义务，对方接受时，该合同成立。', ['合同成立', '签名盖章', '履行主要义务'], ['合同成立'])
  civil(496, '四百九十六', '格式条款是当事人为了重复使用而预先拟定，并在订立合同时未与对方协商的条款。采用格式条款订立合同的，提供格式条款的一方应当遵循公平原则确定当事人之间的权利和义务，并采取合理的方式提示对方注意免除或者减轻其责任等与对方有重大利害关系的条款。', ['格式条款', '提示说明义务'], ['格式条款'])
  civil(497, '四百九十七', '有下列情形之一的，该格式条款无效：（一）具有本法第一编第六章第三节和本法第五百零六条规定的无效情形；（二）提供格式条款一方不合理地免除或者减轻其责任、加重对方责任、限制对方主要权利；（三）提供格式条款一方排除对方主要权利。', ['格式条款无效', '排除主要权利'], ['格式条款', '无效抗辩'])
  civil(502, '五百零二', '依法成立的合同，自成立时生效，但是法律另有规定或者当事人另有约定的除外。', ['合同生效', '批准', '成立时生效'], ['合同效力'])
  civil(509, '五百零九', '当事人应当按照约定全面履行自己的义务。当事人应当遵循诚信原则，根据合同的性质、目的和交易习惯履行通知、协助、保密等义务。', ['全面履行', '诚信原则'], ['合同履行'])
  civil(510, '五百一十', '合同生效后，当事人就质量、价款或者报酬、履行地点等内容没有约定或者约定不明确的，可以协议补充；不能达成补充协议的，按照合同相关条款或者交易习惯确定。', ['约定不明', '补充协议', '交易习惯'], ['合同解释'])
  civil(525, '五百二十五', '当事人互负债务，没有先后履行顺序的，应当同时履行。一方在对方履行之前有权拒绝其履行请求。一方在对方履行债务不符合约定时，有权拒绝其相应的履行请求。', ['同时履行抗辩', '互负债务', '拒绝履行'], ['履行抗辩', '阻止抗辩'])
  civil(526, '五百二十六', '当事人互负债务，有先后履行顺序，应当先履行债务一方未履行的，后履行一方有权拒绝其履行请求。先履行一方履行债务不符合约定的，后履行一方有权拒绝其相应的履行请求。', ['先履行抗辩', '顺序履行', '拒绝履行'], ['履行抗辩', '阻止抗辩'])
  civil(527, '五百二十七', '应当先履行债务的当事人，有确切证据证明对方有下列情形之一的，可以中止履行：（一）经营状况严重恶化；（二）转移财产、抽逃资金，以逃避债务；（三）丧失商业信誉；（四）有丧失或者可能丧失履行债务能力的其他情形。当事人没有确切证据中止履行的，应当承担违约责任。', ['不安抗辩', '中止履行', '确切证据', '经营状况恶化'], ['履行抗辩', '阻止抗辩'])
  civil(528, '五百二十八', '当事人依据前条规定中止履行的，应当及时通知对方。对方提供适当担保的，应当恢复履行。中止履行后，对方在合理期限内未恢复履行能力且未提供适当担保的，中止履行的一方可以解除合同并请求对方承担违约责任。', ['不安抗辩', '及时通知', '提供担保'], ['履行抗辩'])
  civil(535, '五百三十五', '因债务人怠于行使其债权或者与该债权有关的从权利，影响债权人的到期债权实现的，债权人可以向人民法院请求以自己的名义代位行使债务人对相对人的权利，但是该权利专属于债务人自身的除外。', ['代位权', '怠于行使'], ['债的保全'])
  civil(538, '五百三十八', '债务人以放弃其债权、放弃债权担保、无偿转让财产等方式无偿处分财产权益，或者恶意延长其到期债权的履行期限，影响债权人的债权实现的，债权人可以请求人民法院撤销债务人的行为。', ['债权人撤销权', '无偿处分'], ['债的保全'])
  civil(545, '五百四十五', '债权人可以将债权的全部或者部分转让给第三人，但是有下列情形之一的除外：（一）根据债权性质不得转让；（二）按照当事人约定不得转让；（三）依照法律规定不得转让。', ['债权转让', '不得转让'], ['债权让与'])
  civil(546, '五百四十六', '债权人转让债权，未通知债务人的，该转让对债务人不发生效力。债权转让的通知不得撤销，但是经受让人同意的除外。', ['债权转让通知', '对债务人生效'], ['债权让与'])
  civil(551, '五百五十一', '债务人将债务的全部或者部分转移给第三人的，应当经债权人同意。债务人或者第三人可以催告债权人在合理期限内予以同意，债权人未作表示的，视为不同意。', ['债务转移', '免责债务承担', '债权人同意'], ['债务承担'])
  civil(552, '五百五十二', '第三人与债务人约定加入债务并通知债权人，或者第三人向债权人表示愿意加入债务，债权人未在合理期限内明确拒绝的，债权人可以请求第三人在其愿意承担的债务范围内和债务人承担连带债务。', ['债务加入', '并存的债务承担'], ['债务承担'])
  civil(557, '五百五十七', '有下列情形之一的，债权债务终止：（一）债务已经履行；（二）债务相互抵销；（三）债务人依法将标的物提存；（四）债权人免除债务；（五）债权债务同归于一人；（六）法律规定或者当事人约定终止的其他情形。合同解除的，该合同的权利义务关系终止。', ['债权债务终止', '债务已经履行', '抵销', '免除', '提存'], ['消灭抗辩'])
  civil(560, '五百六十', '债务人对同一债权人负担的数项债务种类相同，债务人的给付不足以清偿全部债务的，除当事人另有约定外，由债务人在清偿时指定其履行的债务。债务人未作指定的，应当优先履行已经到期的债务；数项债务均到期的，优先履行对债权人缺乏担保或者担保最少的债务；均无担保或者担保相等的，优先履行债务人负担较重的债务；负担相同的，按照债务到期的先后顺序履行；到期时间相同的，按照债务比例履行。', ['数项债务抵充', '清偿抵充顺序'], ['消灭抗辩'])
  civil(561, '五百六十一', '债务人在履行主债务外还应当支付利息和实现债权的有关费用，其给付不足以清偿全部债务的，除当事人另有约定外，应当按照下列顺序抵充：（一）实现债权的有关费用；（二）利息；（三）主债务。', ['抵充顺序', '费用利息本金'], ['消灭抗辩'])
  civil(562, '五百六十二', '当事人协商一致，可以解除合同。当事人可以约定一方解除合同的事由。解除合同的事由发生时，解除权人可以解除合同。', ['约定解除', '协商解除'], ['形成权', '解除'])
  civil(563, '五百六十三', '有下列情形之一的，当事人可以解除合同：（一）因不可抗力致使不能实现合同目的；（二）在履行期限届满前，当事人一方明确表示或者以自己的行为表明不履行主要债务；（三）当事人一方迟延履行主要债务，经催告后在合理期限内仍未履行；（四）当事人一方迟延履行债务或者有其他违约行为致使不能实现合同目的；（五）法律规定的其他情形。以持续履行的债务为内容的不定期合同，当事人可以随时解除合同，但是应当在合理期限之前通知对方。', ['法定解除', '根本违约', '催告', '合同目的不能实现'], ['形成权', '解除'])
  civil(565, '五百六十五', '当事人一方依法主张解除合同的，应当通知对方。合同自通知到达对方时解除；通知载明债务人在一定期限内不履行债务则合同自动解除，债务人在该期限内未履行债务的，合同自通知载明的期限届满时解除。对方对解除合同有异议的，任何一方当事人均可以请求人民法院或者仲裁机构确认解除行为的效力。当事人一方未通知对方，直接依法主张解除合同的，合同自起诉状副本或者仲裁申请书副本送达对方时解除。', ['解除通知', '到达生效', '起诉状副本送达'], ['形成权', '解除'])
  civil(566, '五百六十六', '合同解除后，尚未履行的，终止履行；已经履行的，根据履行情况和合同性质，当事人可以请求恢复原状或者采取其他补救措施，并有权请求赔偿损失。合同因违约解除的，解除权人可以请求违约方承担违约责任，但是当事人另有约定的除外。', ['解除后果', '恢复原状', '解除后的违约责任'], ['解除后果', '救济'])
  civil(568, '五百六十八', '当事人互负债务，该债务的标的物种类、品质相同的，任何一方可以将自己的债务与对方的到期债务抵销；但是，根据债务性质、按照当事人约定或者依照法律规定不得抵销的除外。当事人主张抵销的，应当通知对方。通知自到达对方时生效。抵销不得附条件或者附期限。', ['法定抵销', '抵销通知', '到达生效'], ['消灭抗辩', '抵销'])
  civil(569, '五百六十九', '当事人互负债务，标的物种类、品质不相同的，经协商一致，也可以抵销。', ['约定抵销', '协商一致'], ['消灭抗辩', '抵销'])
  civil(577, '五百七十七', '当事人一方不履行合同义务或者履行合同义务不符合约定的，应当承担继续履行、采取补救措施或者赔偿损失等违约责任。', ['违约责任', '继续履行', '赔偿损失', '不履行'], ['违约责任', '救济请求'])
  civil(580, '五百八十', '当事人一方不履行非金钱债务或者履行非金钱债务不符合约定的，对方可以请求履行，但是有下列情形之一的除外：（一）法律上或者事实上不能履行；（二）债务的标的不适于强制履行或者履行费用过高；（三）债权人在合理期限内未请求履行。', ['非金钱债务履行', '履行不能', '履行费用过高'], ['履行不能', '违约责任'])
  civil(584, '五百八十四', '当事人一方不履行合同义务或者履行合同义务不符合约定，造成对方损失的，损失赔偿额应当相当于因违约所造成的损失，包括合同履行后可以获得的利益；但是，不得超过违约一方订立合同时预见到或者应当预见到的因违约可能造成的损失。', ['损失赔偿', '可得利益', '可预见性规则'], ['损害赔偿'])
  civil(585, '五百八十五', '当事人可以约定一方违约时应当根据违约情况向对方支付一定数额的违约金，也可以约定因违约产生的损失赔偿额的计算方法。约定的违约金低于造成的损失的，人民法院或者仲裁机构可以根据当事人的请求予以增加；约定的违约金过分高于造成的损失的，人民法院或者仲裁机构可以根据当事人的请求予以适当减少。', ['违约金', '违约金过高', '适当减少', '酌减'], ['违约责任', '违约金调整'])
  civil(590, '五百九十', '当事人一方因不可抗力不能履行合同的，根据不可抗力的影响，部分或者全部免除责任，但是法律另有规定的除外。因不可抗力不能履行合同的，应当及时通知对方，以减轻可能给对方造成的损失，并应当在合理期限内提供证明。当事人迟延履行后发生不可抗力的，不免除其违约责任。', ['不可抗力', '免责', '及时通知'], ['免责事由'])
  civil(591, '五百九十一', '当事人一方违约后，对方应当采取适当措施防止损失的扩大；没有采取适当措施致使损失扩大的，不得就扩大的损失请求赔偿。当事人因防止损失扩大而支出的合理费用，由违约方负担。', ['减损义务', '扩大损失', '防止损失扩大'], ['损害赔偿', '减责事由'])

  // ==================== 民法典：买卖合同 ====================
  civil(595, '五百九十五', '买卖合同是出卖人转移标的物的所有权于买受人，买受人支付价款的合同。', ['买卖合同', '价款'], ['买卖合同'])
  civil(598, '五百九十八', '出卖人应当履行向买受人交付标的物或者交付提取标的物的单证，并转移标的物所有权的义务。', ['交付标的物', '转移所有权'], ['买卖合同', '出卖人义务'])
  civil(601, '六百零一', '出卖人应当按照约定的时间交付标的物。约定交付期限的，出卖人可以在该交付期限内的任何时间交付。', ['交付时间', '按期交付'], ['买卖合同'])
  civil(615, '六百一十五', '出卖人应当按照约定的质量要求交付标的物。出卖人提供有关标的物质量说明的，交付的标的物应当符合该说明的质量要求。', ['质量要求', '质量标准'], ['买卖合同', '质量抗辩'])
  civil(626, '六百二十六', '买受人应当按照约定的数额和支付方式支付价款。对价款的数额和支付方式没有约定或者约定不明确的，适用本法第五百一十条、第五百一十一条第二项和第五项的规定。', ['支付价款', '价款数额'], ['买卖合同', '买受人义务'])
  civil(628, '六百二十八', '买受人应当按照约定的时间支付价款。对支付时间没有约定或者约定不明确，依据本法第五百一十条的规定仍不能确定的，买受人应当在收到标的物或者提取标的物单证的同时支付。', ['付款时间', '同时支付'], ['买卖合同', '履行期限'])

  // ==================== 民法典：借款合同与保证 ====================
  civil(667, '六百六十七', '借款合同是借款人向贷款人借款，到期返还借款并支付利息的合同。', ['借款合同', '返还借款'], ['借款合同'])
  civil(668, '六百六十八', '借款合同应当采用书面形式，但是自然人之间借款另有约定的除外。借款合同的内容一般包括借款种类、币种、用途、数额、利率、期限和还款方式等条款。', ['借条', '借款合同内容', '书面形式'], ['借款合同'])
  civil(670, '六百七十', '借款的利息不得预先在本金中扣除。利息预先在本金中扣除的，应当按照实际借款数额返还借款并计算利息。', ['砍头息', '预先扣除利息', '实际借款数额'], ['借款合同', '本金认定'])
  civil(674, '六百七十四', '借款人应当按照约定的期限支付利息。对支付利息的期限没有约定或者约定不明确，依据本法第五百一十条的规定仍不能确定，借款期间不满一年的，应当在返还借款时一并支付；借款期间一年以上的，应当在每届满一年时支付，剩余期间不满一年的，应当在返还借款时一并支付。', ['支付利息期限'], ['借款合同', '利息'])
  civil(675, '六百七十五', '借款人应当按照约定的期限返还借款。对借款期限没有约定或者约定不明确，依据本法第五百一十条的规定仍不能确定的，借款人可以随时返还；贷款人可以催告借款人在合理期限内返还。', ['返还借款期限', '催告', '还款期限'], ['借款合同', '履行期限'])
  civil(676, '六百七十六', '借款人未按照约定的期限返还借款的，应当按照约定或者国家有关规定支付逾期利息。', ['逾期利息', '未按期还款'], ['借款合同', '逾期责任'])
  civil(679, '六百七十九', '自然人之间的借款合同，自贷款人提供借款时成立。', ['自然人借款', '提供借款时成立', '实践合同'], ['借款合同', '款项交付'])
  civil(680, '六百八十', '禁止高利放贷，借款的利率不得违反国家有关规定。借款合同对支付利息没有约定的，视为没有利息。借款合同对支付利息约定不明确，当事人不能达成补充协议的，按照当地或者当事人的交易方式、交易习惯、市场利率等因素确定利息；自然人之间借款的，视为没有利息。', ['禁止高利放贷', '未约定利息', '利息约定不明'], ['借款合同', '利率上限'])
  civil(686, '六百八十六', '保证的方式包括一般保证和连带责任保证。当事人在保证合同中对保证方式没有约定或者约定不明确的，按照一般保证承担保证责任。', ['一般保证', '连带责任保证', '保证方式约定不明'], ['保证', '担保'])
  civil(687, '六百八十七', '当事人在保证合同中约定，债务人不能履行债务时，由保证人承担保证责任的，为一般保证。一般保证的保证人在主合同纠纷未经审判或者仲裁，并就债务人财产依法强制执行仍不能履行债务前，有权拒绝向债权人承担保证责任（法定例外情形除外）。', ['先诉抗辩权', '一般保证', '强制执行仍不能履行'], ['保证', '先诉抗辩'], { excerpt: true })
  civil(688, '六百八十八', '当事人在保证合同中约定保证人和债务人对债务承担连带责任的，为连带责任保证。连带责任保证的债务人不履行到期债务或者发生当事人约定的情形时，债权人可以请求债务人履行债务，也可以请求保证人在其保证范围内承担保证责任。', ['连带责任保证', '保证责任范围'], ['保证'])
  civil(692, '六百九十二', '保证期间是确定保证人承担保证责任的期间，不发生中止、中断和延长。债权人与保证人可以约定保证期间，但是约定的保证期间早于主债务履行期限或者与主债务履行期限同时届满的，视为没有约定；没有约定或者约定不明确的，保证期间为主债务履行期限届满之日起六个月。', ['保证期间', '六个月', '不发生中断'], ['保证期间'])
  civil(693, '六百九十三', '一般保证的债权人未在保证期间对债务人提起诉讼或者申请仲裁的，保证人不再承担保证责任。连带责任保证的债权人未在保证期间请求保证人承担保证责任的，保证人不再承担保证责任。', ['保证期间届满', '保证人免责', '请求保证人承担责任'], ['保证期间', '权利消灭'])
  civil(1165, '一千一百六十五', '行为人因过错侵害他人民事权益造成损害的，应当承担侵权责任。依照法律规定推定行为人有过错，其不能证明自己没有过错的，应当承担侵权责任。', ['过错责任', '过错推定', '侵权'], ['侵权'])
  civil(1179, '一千一百七十九', '侵害他人造成人身损害的，应当赔偿医疗费、护理费、交通费、营养费、住院伙食补助费等为治疗和康复支出的合理费用，以及因误工减少的收入。造成残疾的，还应当赔偿辅助器具费和残疾赔偿金；造成死亡的，还应当赔偿丧葬费和死亡赔偿金。', ['人身损害赔偿', '医疗费', '误工费'], ['侵权', '赔偿范围'])

  // ==================== 旧《合同法》（民法典施行前法律事实衔接） ====================
  oldContract(60, '六十', '当事人应当按照约定全面履行自己的义务。当事人应当遵循诚实信用原则，根据合同的性质、目的和交易习惯履行通知、协助、保密等义务。', ['全面履行', '诚实信用'], 'civil-509')
  oldContract(94, '九十四', '有下列情形之一的，当事人可以解除合同：（一）因不可抗力致使不能实现合同目的；（二）在履行期限届满之前，当事人一方明确表示或者以自己的行为表明不履行主要债务；（三）当事人一方迟延履行主要债务，经催告后在合理期限内仍未履行；（四）当事人一方迟延履行债务或者有其他违约行为致使不能实现合同目的；（五）法律规定的其他情形。', ['法定解除', '催告', '合同目的'], 'civil-563')
  oldContract(96, '九十六', '当事人一方依照本法第九十三条第二款、第九十四条的规定主张解除合同的，应当通知对方。合同自通知到达对方时解除。对方有异议的，可以请求人民法院或者仲裁机构确认解除合同的效力。', ['解除通知', '到达对方'], 'civil-565')
  oldContract(97, '九十七', '合同解除后，尚未履行的，终止履行；已经履行的，根据履行情况和合同性质，当事人可以要求恢复原状、采取其他补救措施，并有权要求赔偿损失。', ['解除后果', '恢复原状'], 'civil-566')
  oldContract(107, '一百零七', '当事人一方不履行合同义务或者履行合同义务不符合约定的，应当承担继续履行、采取补救措施或者赔偿损失等违约责任。', ['违约责任', '继续履行', '赔偿损失'], 'civil-577')
  oldContract(114, '一百一十四', '当事人可以约定一方违约时应当根据违约情况向对方支付一定数额的违约金，也可以约定因违约产生的损失赔偿额的计算方法。约定的违约金低于造成的损失的，当事人可以请求人民法院或者仲裁机构予以增加；约定的违约金过分高于造成的损失的，当事人可以请求人民法院或者仲裁机构予以适当减少。', ['违约金', '违约金过高', '适当减少'], 'civil-585')
  oldContract(200, '二百', '借款的利息不得预先在本金中扣除。利息预先在本金中扣除的，应当按照实际借款数额返还借款并计算利息。', ['砍头息', '预先扣除利息'], 'civil-670')
  oldContract(206, '二百零六', '借款人应当按照约定的期限返还借款。对借款期限没有约定或者约定不明确，依照本法第六十一条的规定仍不能确定的，借款人可以随时返还；贷款人可以催告借款人在合理期限内返还。', ['返还借款期限', '催告'], 'civil-675')
  oldContract(207, '二百零七', '借款人未按照约定的期限返还借款的，应当按照约定或者国家有关规定支付逾期利息。', ['逾期利息'], 'civil-676')
  oldContract(210, '二百一十', '自然人之间的借款合同，自贷款人提供借款时生效。', ['自然人借款', '提供借款'], 'civil-679')
  oldContract(211, '二百一十一', '自然人之间的借款合同对支付利息没有约定或者约定不明确的，视为不支付利息。自然人之间的借款合同约定支付利息的，借款的利率不得违反国家有关限制借款利率的规定。', ['自然人借款利息', '没有约定利息'], 'civil-680')

  // ==================== 民间借贷司法解释：多版本并存 ====================
  // 现行版本（2020年第二次修正，法释〔2020〕17号，自2021-01-01施行）
  const minjianBase = {
    law: MINJIAN, shortLaw: '《民间借贷规定》', effectiveFrom: '2021-01-01', timeRule: 'filing', tags: ['民间借贷', '司法解释'],
    applicabilityNote: '第二次修正文本自2021年1月1日起施行；依第31条，施行后新受理的一审民间借贷案件适用本规定，涉及2020-08-20前成立合同的利率按第31条分段处理。',
  }
  function minjianNow(idSuffix, num, cn, text, keywords, extra) {
    add(Object.assign({}, minjianBase, {
      id: 'mj-current-' + idSuffix, article: cn, articleNum: num, text, keywords, version: '2020年第二次修正（法释〔2020〕17号）',
    }, extra || {}))
  }
  minjianNow('2', 2, '二', '出借人向人民法院提起民间借贷诉讼时，应当提供借据、收据、欠条等债权凭证以及其他能够证明借贷法律关系存在的证据。', ['借据', '债权凭证', '借贷关系存在'])
  minjianNow('9', 9, '九', '自然人之间的借款合同具有下列情形之一的，可以视为合同成立：（一）以现金支付的，自借款人收到借款时；（二）以银行转账、网上电子汇款等形式支付的，自资金到达借款人账户时；（三）以票据交付的，自借款人依法取得票据权利时；（四）出借人将特定资金账户支配权授权给借款人的，自借款人取得对该账户实际支配权时；（五）出借人以与借款人约定的其他方式提供借款并实际履行完成时。', ['款项交付', '银行转账', '现金支付', '合同成立'])
  minjianNow('13', 13, '十三', '具有下列情形之一的，人民法院应当认定民间借贷合同无效：（一）套取金融机构贷款转贷的；（二）以向其他营利法人借贷、向本单位职工集资，或者以向公众非法吸收存款等方式取得的资金转贷的；（三）未依法取得放贷资格的出借人，以营利为目的向社会不特定对象提供借款的；（四）出借人事先知道或者应当知道借款人借款用于违法犯罪活动仍然提供借款的；（五）违反法律、行政法规强制性规定的；（六）违背公序良俗的。', ['民间借贷无效', '套取金融机构贷款转贷', '高利转贷', '职业放贷'])
  minjianNow('14', 14, '十四', '原告以借据、收据、欠条等债权凭证为依据提起民间借贷诉讼，被告依据基础法律关系提出抗辩或者反诉，并提供证据证明债权纠纷非民间借贷行为引起的，人民法院应当依据查明的案件事实，按照基础法律关系审理。当事人通过调解、和解或者清算达成的债权债务协议，不适用前款规定。', ['基础法律关系', '非民间借贷', '投资款', '货款'], {})
  minjianNow('15', 15, '十五', '原告仅依据借据、收据、欠条等债权凭证提起民间借贷诉讼，被告抗辩已经偿还借款的，被告应当对其主张提供证据证明。被告提供相应证据证明其主张后，原告仍应就借贷关系的存续承担举证责任。被告抗辩借贷行为尚未实际发生并能作出合理说明的，人民法院应当结合借贷金额、款项交付、当事人的经济能力、当地或者当事人之间的交易方式、交易习惯、当事人财产变动情况以及证人证言等事实和因素，综合判断查证借贷事实是否发生。', ['已经偿还借款', '借贷行为尚未实际发生', '举证责任', '合理说明'])
  minjianNow('16', 16, '十六', '原告仅依据金融机构的转账凭证提起民间借贷诉讼，被告抗辩转账系偿还双方之前借款或者其他债务的，被告应当对其主张提供证据证明。被告提供相应证据证明其主张后，原告仍应就借贷关系的成立承担举证责任。', ['转账凭证', '偿还其他债务', '借贷关系成立', '举证责任'])
  minjianNow('20', 20, '二十', '他人在借据、收据、欠条等债权凭证或者借款合同上签名或者盖章，但是未表明其保证人身份或者承担保证责任，或者通过其他事实不能推定其为保证人，出借人请求其承担保证责任的，人民法院不予支持。', ['保证人身份', '签名盖章', '未表明保证人'], {})
  minjianNow('24', 24, '二十四', '借贷双方没有约定利息，出借人主张支付利息的，人民法院不予支持。自然人之间借贷对利息约定不明，出借人主张支付利息的，人民法院不予支持。除自然人之间借贷的外，借贷双方对借贷利息约定不明，出借人主张利息的，人民法院应当结合民间借贷合同的内容，并根据当地或者当事人的交易方式、交易习惯、市场报价利率等因素确定利息。', ['没有约定利息', '利息约定不明', '自然人之间借贷'])
  minjianNow('25', 25, '二十五', '出借人请求借款人按照合同约定利率支付利息的，人民法院应予支持，但是双方约定的利率超过合同成立时一年期贷款市场报价利率四倍的除外。前款所称“一年期贷款市场报价利率”，是指中国人民银行授权全国银行间同业拆借中心自2019年8月20日起每月发布的一年期贷款市场报价利率。', ['LPR四倍', '利率保护上限', '一年期贷款市场报价利率'])
  minjianNow('26', 26, '二十六', '借据、收据、欠条等债权凭证载明的借款金额，一般认定为本金。预先在本金中扣除利息的，人民法院应当将实际出借的金额认定为本金。', ['本金认定', '预先扣除利息', '砍头息'])
  minjianNow('28', 28, '二十八', '借贷双方对逾期利率有约定的，从其约定，但是以不超过合同成立时一年期贷款市场报价利率四倍为限。未约定逾期利率或者约定不明的，人民法院可以区分不同情况处理：（一）既未约定借期内利率，也未约定逾期利率，出借人主张借款人自逾期还款之日起参照当时一年期贷款市场报价利率标准计算的利息承担逾期还款违约责任的，人民法院应予支持；（二）约定了借期内利率但是未约定逾期利率，出借人主张借款人自逾期还款之日起按照借期内利率支付资金占用期间利息的，人民法院应予支持。', ['逾期利率', '逾期还款违约责任', 'LPR'])
  minjianNow('29', 29, '二十九', '出借人与借款人既约定了逾期利率，又约定了违约金或者其他费用，出借人可以选择主张逾期利息、违约金或者其他费用，也可以一并主张，但是总计超过合同成立时一年期贷款市场报价利率四倍的部分，人民法院不予支持。', ['逾期利率与违约金并存', '四倍上限', '其他费用'])
  minjianNow('31', 31, '三十一', '本规定施行后，人民法院新受理的一审民间借贷纠纷案件，适用本规定。2020年8月20日之后新受理的一审民间借贷案件，借贷合同成立于2020年8月20日之前，当事人请求适用当时的司法解释计算自合同成立到2020年8月19日的利息部分的，人民法院应予支持；对于自2020年8月20日到借款返还之日的利息部分，适用起诉时本规定的利率保护标准计算。', ['时间效力', '2020年8月20日', '利率分段计算'])

  // 第一次修正版本（法释〔2020〕6号，2020-08-20 至 2020-12-31 期间新受理一审案件对应的条文版本）
  const mjFirstBase = {
    law: MINJIAN, shortLaw: '《民间借贷规定》（2020年第一次修正版）', effectiveFrom: '2020-08-20', effectiveTo: '2020-12-31',
    timeRule: 'filing', tags: ['民间借贷', '司法解释', '旧版本'],
    applicabilityNote: '第一次修正文本仅对应2020-08-20至2020-12-31期间新受理案件的版本窗口；2021-01-01起第二次修正文本条文编号整体前移（如LPR四倍由第26条变为第25条）。',
  }
  function minjianFirst(idSuffix, num, cn, text, keywords) {
    add(Object.assign({}, mjFirstBase, {
      id: 'mj-first-' + idSuffix, article: cn, articleNum: num, text, keywords, version: '2020年第一次修正（法释〔2020〕6号）',
    }))
  }
  minjianFirst('15', 15, '十五', '原告以借据、收据、欠条等债权凭证为依据提起民间借贷诉讼，被告依据基础法律关系提出抗辩或者反诉，并提供证据证明债权纠纷非民间借贷行为引起的，人民法院应当依据查明的案件事实，按照基础法律关系审理。', ['基础法律关系', '非民间借贷'])
  minjianFirst('16', 16, '十六', '原告仅依据借据、收据、欠条等债权凭证提起民间借贷诉讼，被告抗辩已经偿还借款的，被告应当对其主张提供证据证明。被告提供相应证据证明其主张后，原告仍应就借贷关系的存续承担举证责任。', ['已经偿还借款', '借据', '举证责任'])
  minjianFirst('17', 17, '十七', '原告仅依据金融机构的转账凭证提起民间借贷诉讼，被告抗辩转账系偿还双方之前借款或者其他债务的，被告应当对其主张提供证据证明。被告提供相应证据证明其主张后，原告仍应就借贷关系的成立承担举证责任。', ['转账凭证', '偿还其他债务', '举证责任'])
  minjianFirst('25', 25, '二十五', '借贷双方没有约定利息，出借人主张支付利息的，人民法院不予支持。自然人之间借贷对利息约定不明，出借人主张支付利息的，人民法院不予支持。', ['没有约定利息', '利息约定不明'])
  minjianFirst('26', 26, '二十六', '出借人请求借款人按照合同约定利率支付利息的，人民法院应予支持，但是双方约定的利率超过合同成立时一年期贷款市场报价利率四倍的除外。', ['LPR四倍', '利率保护上限'])
  minjianFirst('27', 27, '二十七', '借据、收据、欠条等债权凭证载明的借款金额，一般认定为本金。预先在本金中扣除利息的，人民法院应当将实际出借的金额认定为本金。', ['本金认定', '预先扣除利息'])

  // ==================== 担保制度解释（法释〔2020〕28号，2021-01-01施行） ====================
  function guaranteeInterp(num, cn, text, keywords, applicabilityNote) {
    add({
      id: 'guar-interp-' + num, law: GUARANTEE_INTERP, shortLaw: '《担保制度解释》', article: cn, articleNum: num,
      docNumber: '法释〔2020〕28号', effectiveFrom: '2021-01-01', timeRule: 'legalFact',
      text, keywords, tags: ['担保', '保证期间', '司法解释'], applicabilityNote: applicabilityNote || '自2021年1月1日起施行；施行前法律事实须按民法典时间效力规定衔接判断。',
    })
  }
  guaranteeInterp(25, '二十五', '当事人在保证合同中约定了保证人在债务人不能履行债务或者无力偿还债务时才承担保证责任等类似内容，具有债务人应当先承担责任的意思表示的，人民法院应当将其认定为一般保证。', ['一般保证认定', '先诉抗辩', '债务人不能履行'])
  guaranteeInterp(32, '三十二', '保证合同约定保证人承担保证责任直至主债务本息还清时为止等类似内容的，视为约定不明，保证期间为主债务履行期限届满之日起六个月。', ['保证期间约定不明', '直至本息还清', '六个月'])
  guaranteeInterp(34, '三十四', '人民法院在审理保证合同纠纷案件时，应当将保证期间是否届满、债权人是否在保证期间内依法行使权利等事实作为案件基本事实予以查明。债权人在保证期间内未依法行使权利的，保证责任消灭。', ['保证期间查明', '保证责任消灭', '基本事实'], '担保解释2021-01-01施行；保证期间未依法行权属于法院应查明的基本事实（注意与诉讼时效不得主动适用区分）。')
  guaranteeInterp(36, '三十六', '第三人向债权人提供差额补足、流动性支持等类似承诺文件作为增信措施，具有提供担保的意思表示，债权人请求第三人承担保证责任的，人民法院应当依照保证的有关规定处理。', ['差额补足', '流动性支持', '增信措施'])

  // ==================== 合同编通则解释（法释〔2023〕13号，2023-12-05施行） ====================
  function contractInterp(num, cn, text, keywords) {
    add({
      id: 'contract-interp-' + num, law: CONTRACT_INTERP, shortLaw: '《合同编通则解释》', article: cn, articleNum: num,
      docNumber: '法释〔2023〕13号', effectiveFrom: '2023-12-05', timeRule: 'contractUnfinalized',
      text, keywords, tags: ['合同', '司法解释', '违约责任'],
      applicabilityNote: '自2023年12月5日起施行。依第69条，适用于民法典施行后法律事实引起、且本解释施行后尚未终审的民事案件。',
    })
  }
  contractInterp(1, '一', '人民法院依据民法典第一百四十二条第一款、第四百六十六条第一款的规定解释合同条款时，应当以词句的通常含义为基础，结合相关条款、合同的性质和目的、习惯以及诚信原则，参考缔约背景、磋商过程、履行行为等因素确定争议条款的含义。', ['合同解释', '通常含义', '交易习惯'])
  contractInterp(3, '三', '当事人对合同是否成立存在争议，人民法院能够确定当事人姓名或者名称、标的和数量的，一般应当认定合同成立。但是，法律另有规定或者当事人另有约定的除外。', ['合同成立', '标的和数量'])
  contractInterp(10, '十', '提供格式条款的一方对其已经尽到提示义务或者说明义务承担举证责任。', ['格式条款提示义务', '举证责任'])
  contractInterp(63, '六十三', '在认定民法典第五百八十四条规定的“违约一方订立合同时预见到或者应当预见到的因违约可能造成的损失”时，人民法院应当根据当事人订立合同的目的，综合考虑合同主体、合同内容、交易类型、交易习惯、磋商过程等因素，按照与违约方处于相同或者类似情况的民事主体在订立合同时预见到或者应当预见到的损失予以确定。', ['可预见性规则', '损失赔偿', '减损'])
  contractInterp(64, '六十四', '当事人一方通过反诉或者抗辩的方式，请求调整违约金的，人民法院依法予以支持。违约方主张约定的违约金过分高于违约造成的损失，请求予以适当减少的，应当承担举证责任。非违约方主张约定的违约金合理的，也应当提供相应的证据。', ['违约金调整', '反诉或者抗辩', '举证责任', '违约金过高'])
  contractInterp(65, '六十五', '当事人主张约定的违约金过分高于违约造成的损失，请求予以适当减少的，人民法院应当以民法典第五百八十四条规定的损失为基础，兼顾合同主体、交易类型、合同的履行情况、当事人的过错程度、履约背景等因素，遵循公平原则和诚信原则进行衡量，并作出裁判。约定的违约金超过造成损失的百分之三十的，人民法院一般可以认定为过分高于造成的损失。恶意违约的当事人一方请求减少违约金的，人民法院一般不予支持。', ['违约金超过损失百分之三十', '违约金酌减', '实际损失'])
  contractInterp(66, '六十六', '当事人一方请求对方支付违约金，对方以合同不成立、无效、被撤销、确定不发生效力、不构成违约或者非违约方不存在损失等为由抗辩，未主张调整过高的违约金的，人民法院应当就若不支持该抗辩，当事人是否请求调整违约金进行释明。', ['违约金释明', '调整违约金释明'])
  contractInterp(69, '六十九', '本解释自2023年12月5日起施行。民法典施行后的法律事实引起的民事案件，本解释施行后尚未终审的，适用本解释；本解释施行前已经终审，当事人申请再审或者按照审判监督程序决定再审的，不适用本解释。', ['施行日期', '尚未终审', '时间效力'])

  // ==================== 民法典时间效力规定（法释〔2020〕15号，2021-01-01施行） ====================
  function timeInterp(num, cn, text, keywords) {
    add({
      id: 'time-interp-' + num, law: TIME_INTERP, shortLaw: '《时间效力规定》', article: cn, articleNum: num,
      docNumber: '法释〔2020〕15号', effectiveFrom: '2021-01-01', timeRule: 'general',
      text, keywords, tags: ['时间效力', '司法解释'],
      applicabilityNote: '自2021年1月1日起施行，适用于尚未审结的一、二审案件的民法典新旧衔接判断。',
    })
  }
  timeInterp(1, '一', '民法典施行后的法律事实引起的民事纠纷案件，适用民法典的规定。民法典施行前的法律事实引起的民事纠纷案件，适用当时的法律、司法解释的规定，但是法律、司法解释另有规定的除外。民法典施行前的法律事实持续至民法典施行后，该法律事实引起的民事纠纷案件，适用民法典的规定，但是法律、司法解释另有规定的除外。', ['法不溯及既往', '民法典施行前', '法律事实持续'])
  timeInterp(2, '二', '民法典施行前的法律事实引起的民事纠纷案件，当时的法律、司法解释有规定，适用当时的法律、司法解释的规定，但是适用民法典的规定更有利于保护民事主体合法权益，更有利于维护社会和经济秩序，更有利于弘扬社会主义核心价值观的除外。', ['有利溯及', '三个更有利于'])
  timeInterp(3, '三', '民法典施行前的法律事实引起的民事纠纷案件，当时的法律、司法解释没有规定而民法典有规定的，可以适用民法典的规定，但是明显减损当事人合法权益、增加当事人法定义务或者背离当事人合理预期的除外。', ['空白溯及', '当时法律没有规定'])
  timeInterp(20, '二十', '民法典施行前成立的合同，依照法律规定或者当事人约定该合同的履行持续至民法典施行后，因民法典施行前履行合同发生争议的，适用当时的法律、司法解释的规定；因民法典施行后履行合同发生争议的，适用民法典第三编第四章和第五章的相关规定。', ['跨期合同履行', '履行持续', '履行争议时点'])
  timeInterp(27, '二十七', '民法典施行前成立的保证合同，当事人对保证期间约定不明确，主债务履行期限届满至民法典施行之日不满二年，当事人主张保证期间为主债务履行期限届满之日起二年的，人民法院依法予以支持；当事人对保证期间没有约定，主债务履行期限届满至民法典施行之日不满六个月，当事人主张保证期间为主债务履行期限届满之日起六个月的，人民法院依法予以支持。', ['旧保证合同', '保证期间衔接', '二年'])

  // 民事诉讼法举证责任一般条款（2021修正自2022-01-01施行后第67条；2017版为第64条，故存两条带版本区间）
  add({
    id: 'cpl-67', law: '中华人民共和国民事诉讼法', shortLaw: '《民事诉讼法》', article: '六十七', articleNum: 67,
    effectiveFrom: '2022-01-01', timeRule: 'general',
    text: '当事人对自己提出的主张，有责任提供证据。当事人及其诉讼代理人因客观原因不能自行收集的证据，或者人民法院认为审理案件需要的证据，人民法院应当调查收集。人民法院应当按照法定程序，全面地、客观地审查核实证据。',
    keywords: ['谁主张谁举证', '举证责任'], tags: ['证明责任'], excerpt: true,
    applicabilityNote: '2021年修正后条文序号；2022-01-01前对应旧民诉法第64条（主张适用旧版时请人工核对具体审理时点的法条版本）。',
  })

  // ==================== 请求权与抗辩要件模板库 ====================
  const ELEMENT_TEMPLATES = {
    loan: {
      label: '民间借贷/借款返还请求', basisLabel: '借款合同返还请求权',
      elements: [
        { id: 'loan-capacity', name: '当事人主体适格与缔约能力', side: '权利发生', requirement: '出借人与借款人主体身份明确，具有相应民事行为能力；如涉职业放贷资格另查放贷资质。', burdenParty: '原告（主张方）', keywords: ['身份', '主体', '字号', '统一社会信用代码', '成年', '行为能力'], normIds: ['civil-18', 'civil-143', 'mj-current-2'] },
        { id: 'loan-consensus', name: '借贷合意（借款意思表示一致）', side: '权利发生', requirement: '存在借条、借款合同、欠条或足以证明借贷合意的聊天/通话记录；仅有转账时须排除还款、投资、货款等其他基础关系。', burdenParty: '原告（主张方）', keywords: ['借条', '借款合同', '欠条', '借款合意', '借贷关系', '借据'], normIds: ['mj-current-2', 'mj-current-15', 'mj-current-16', 'civil-668'] },
        { id: 'loan-delivery', name: '款项实际交付', side: '权利发生', requirement: '自然人之间借款自提供借款时成立；转账以到达对方账户为准，现金交付结合金额、经济能力、交易习惯与合理说明综合认定。', burdenParty: '原告（主张方）；被告对交付事实作合理抗辩说明', keywords: ['交付', '转账', '汇款', '到账', '现金支付', '收据', '银行流水', '微信转账'], normIds: ['civil-679', 'mj-current-9', 'mj-current-15'] },
        { id: 'loan-principal', name: '本金数额与实际出借金额', side: '权利发生', requirement: '债权凭证载明金额一般为本金；预扣利息（砍头息）按实际出借金额认定本金。', burdenParty: '原告（主张方）', keywords: ['本金', '借款金额', '预扣', '砍头息', '实际出借', '扣除利息'], normIds: ['civil-670', 'mj-current-26'] },
        { id: 'loan-due', name: '借款期限届满或经催告合理期限届满', side: '权利发生', requirement: '约定还款期限的期限已届至；未约定期限的可随时主张但应给予合理准备期限。', burdenParty: '原告（主张方）', keywords: ['还款期限', '借款期限', '到期', '催告', '返还借款', '逾期'], normIds: ['civil-675', 'mj-current-28'] },
        { id: 'loan-interest', name: '利息、逾期利息与利率上限', side: '救济范围', requirement: '未约定或自然人之间约定不明原则上不支持借期内利息；约定利率不得超过法定LPR四倍上限（注意2020-08-20前后分段及两版解释条号变化）；逾期利率/违约金/费用合并受上限约束。', burdenParty: '原告（主张方）', keywords: ['利息', '利率', '月息', '年利率', 'LPR', '逾期利息', '资金占用'], normIds: ['civil-676', 'civil-680', 'mj-current-24', 'mj-current-25', 'mj-current-28', 'mj-current-29', 'mj-current-31'] },
        { id: 'def-extinct-pay', name: '权利消灭抗辩：清偿、抵销、免除', side: '权利消灭', requirement: '借款人主张已偿还全部或部分借款的，先由其提供还款证据；提供相应证据后由出借人就借贷关系存续继续举证。审查转账是否明确对应本案借款及清偿抵充顺序。', burdenParty: '被告（抗辩方）先行举证；原告就关系存续继续举证', keywords: ['已还', '已偿还', '已清偿', '还清', '还款', '抵销', '免除', '结清'], normIds: ['civil-557', 'civil-560', 'civil-561', 'mj-current-15', 'mj-current-16'] },
        { id: 'def-non-loan', name: '抗辩：非借贷基础法律关系（投资/货款/还款等）', side: '权利障碍', requirement: '被告依据投资、合伙、买卖货款或“该笔转账系偿还此前债务”等基础关系抗辩并举证的，法院审查真实基础法律关系；原告仅凭转账凭证起诉时尤其注意举证责任往返。', burdenParty: '被告（抗辩方）先举证；原告就借贷关系成立承担举证责任', keywords: ['投资款', '合伙', '货款', '其他债务', '基础法律关系', '不是借款', '并非借款'], normIds: ['mj-current-14', 'mj-current-16'] },
        { id: 'def-void', name: '权利障碍抗辩：借款合同无效', side: '权利障碍', requirement: '套取金融机构贷款转贷、非法集资转贷、无放贷资格职业放贷、明知用于违法犯罪仍出借、违反强制性规定或公序良俗等。无效后另按第157条处理本金返还与过错责任。', burdenParty: '主张无效一方（被告）举证', keywords: ['无效', '转贷', '套现', '非法集资', '职业放贷', '赌博', '违法', '公序良俗'], normIds: ['civil-153', 'mj-current-13', 'civil-157'] },
        { id: 'def-limitation', name: '权利阻止抗辩：诉讼时效届满', side: '权利阻止', requirement: '一般时效三年，自知道或应当知道权利受损及义务人之日起算（分期履行从最后一期届满起算）；法院不得主动适用。审查有无催告、承诺还款、起诉等中断事由。', burdenParty: '被告（抗辩方）证明时效届满；原告证明中断/中止事由', keywords: ['诉讼时效', '时效', '超过三年', '中断', '中止', '催款'], normIds: ['civil-188', 'civil-192', 'civil-193', 'civil-195', 'civil-189'] },
        { id: 'def-guarantee', name: '保证人的保证责任抗辩（如涉及保证人）', side: '权利阻止/消灭', requirement: '核实保证人身份表示（单纯在借条签名未表明保证人身份不支持保证责任）、保证方式（未约定为一般保证还是连带）、保证期间是否届满及债权人是否依法行权。', burdenParty: '原告证明保证成立及期间内行权；保证人就免责事由抗辩', keywords: ['保证人', '担保人', '连带', '保证期间', '一般保证', '先诉抗辩', '保证责任'], normIds: ['civil-686', 'civil-687', 'civil-692', 'civil-693', 'mj-current-20', 'guar-interp-32', 'guar-interp-34'] },
      ],
    },
    sale: {
      label: '买卖合同价款/违约请求', basisLabel: '买卖合同价款请求权',
      elements: [
        { id: 'sale-contract', name: '买卖合同成立与效力', side: '权利发生', requirement: '当事人、标的物、数量可确定且依法成立生效；确认代理权限与合同是否因无效事由而不发生效力。', burdenParty: '原告（出卖人/主张方）', keywords: ['购销合同', '买卖合同', '采购合同', '合同签订', '订单', '对账'], normIds: ['civil-595', 'civil-490', 'civil-502', 'contract-interp-3'] },
        { id: 'sale-delivery', name: '出卖人已交付合格标的物', side: '权利发生', requirement: '按约定期限、地点和质量要求交付；送货单/签收单需核对签收人权限，约定验收期的关注检验期间内异议通知。', burdenParty: '原告（出卖人）', keywords: ['交货', '交付', '送货单', '签收', '收货', '发货', '验收'], normIds: ['civil-598', 'civil-601', 'civil-615'] },
        { id: 'sale-price', name: '价款数额确定（结算与对账）', side: '权利发生', requirement: '依约定单价与数量或结算单/对账单确定总价；扣除已付、退货或质量扣款后计算剩余应付价款。', burdenParty: '原告（出卖人）', keywords: ['货款', '价款', '结算', '对账单', '欠付', '尾款'], normIds: ['civil-626', 'civil-510'] },
        { id: 'sale-due', name: '付款期限届至', side: '权利发生', requirement: '按约定付款节点（货到付款、验收后、月结等）判断付款义务是否到期；约定不明时原则上收货或提单时支付。', burdenParty: '原告（出卖人）', keywords: ['付款期限', '账期', '到期', '付款节点', '收到货物'], normIds: ['civil-628'] },
        { id: 'def-quality', name: '抗辩：质量瑕疵、验收不合格与维修/减价', side: '权利阻止/减责', requirement: '核对质量异议是否在约定或合理检验期间内提出、瑕疵严重程度与是否影响合同目的，以及减价/退货/修理请求的范围。', burdenParty: '被告（买受人）', keywords: ['质量', '不合格', '瑕疵', '退货', '返修', '检验', '验收未过', '次品'], normIds: ['civil-615', 'civil-577'] },
        { id: 'def-simul', name: '履行抗辩：同时履行、先履行或不安抗辩', side: '权利阻止', requirement: '区分对方是否负有先于或对等的义务、自身履行是否届期；不安抗辩须确切证据并履行及时通知义务。', burdenParty: '被告（主张抗辩一方）', keywords: ['同时履行', '先履行', '先付款后交货', '不安抗辩', '中止履行', '拒绝付款', '拒付'], normIds: ['civil-525', 'civil-526', 'civil-527', 'civil-528'] },
        { id: 'def-setoff', name: '抵销抗辩', side: '权利消灭', requirement: '审查双方是否互负到期同种类债务、抵销债权是否确定、抵销通知是否到达对方（不得附条件或期限）。', burdenParty: '被告（主张抵销方）', keywords: ['抵销', '抵消', '互负债务', '冲抵', '抵扣'], normIds: ['civil-568', 'civil-569'] },
        { id: 'def-pay-extinct', name: '消灭抗辩：已付款、部分清偿或债务免除', side: '权利消灭', requirement: '核对银行回单、收据与付款用途备注，区分支付本案货款还是其他合同欠款，并适用法定抵充顺序。', burdenParty: '被告（抗辩方）', keywords: ['已付', '已支付', '已付清', '转账支付', '清偿', '结清', '免除'], normIds: ['civil-557', 'civil-560', 'civil-561'] },
        { id: 'def-void-contract', name: '障碍抗辩：合同无效、撤销或效力待定', side: '权利障碍', requirement: '审查违反强制性规定、恶意串通、欺诈胁迫撤销、无权代理未经追认等；若合同无效则货款请求转为第157条折价补偿。', burdenParty: '主张无效/撤销一方', keywords: ['合同无效', '可撤销', '欺诈', '胁迫', '无权代理', '效力待定'], normIds: ['civil-143', 'civil-153', 'civil-157', 'civil-171'] },
        { id: 'def-timebar-sale', name: '诉讼时效抗辩', side: '权利阻止', requirement: '三年时效及中断（对账确认、催款函、部分付款均可构成时效中断事由）审查；法院不得主动释明适用。', burdenParty: '被告（抗辩方）', keywords: ['诉讼时效', '时效', '超过三年'], normIds: ['civil-188', 'civil-193', 'civil-195'] },
        { id: 'remedy-breach-sale', name: '违约金、逾期付款损失与损失调整', side: '救济范围', requirement: '违约金酌减可由抗辩提出，违约方对“过分高于损失”负举证责任（通则解释第64条，2023-12-05起注意第69条时间效力）；超过损失30%一般可认定过高（第65条）。', burdenParty: '原告证明违约金约定与损失；被告就过高负举证责任', keywords: ['违约金', '逾期付款', '利息', '损失赔偿', '酌减', '过高'], normIds: ['civil-577', 'civil-584', 'civil-585', 'contract-interp-64', 'contract-interp-65'] },
      ],
    },
    'contract-general': {
      label: '一般合同违约/解除请求', basisLabel: '合同履行/违约责任请求权',
      elements: [
        { id: 'cg-valid', name: '合同成立与生效', side: '权利发生', requirement: '审查要约承诺、签名盖章、约定生效条件或法定审批手续是否完成。', burdenParty: '原告', keywords: ['合同', '协议', '订立', '生效', '签字', '盖章'], normIds: ['civil-465', 'civil-490', 'civil-502'] },
        { id: 'cg-own-perform', name: '原告自身已履行对待义务', side: '权利发生', requirement: '双务合同中主张对方履行前，审查自身履行是否符合约定期限与质量，或对方是否存在有效履行抗辩。', burdenParty: '原告', keywords: ['履行', '交付', '提供', '完成', '支付定金', '预付款'], normIds: ['civil-509'] },
        { id: 'cg-breach', name: '对方违约事实', side: '权利发生', requirement: '不履行、迟延履行或履行不符合约定；违约行为与催告经过。', burdenParty: '原告', keywords: ['违约', '未履行', '拒不', '迟延', '逾期', '不符合约定'], normIds: ['civil-577'] },
        { id: 'cg-termination', name: '解除条件成就与解除通知到达', side: '形成变动', requirement: '法定解除（催告后合理期限仍未履行主要债务等）或约定解除事由；合同自解除通知到达或起诉状副本送达对方时解除。', burdenParty: '主张解除方', keywords: ['解除', '终止合同', '通知', '催告', '合同目的'], normIds: ['civil-562', 'civil-563', 'civil-565'] },
        { id: 'def-invalid-cg', name: '障碍抗辩：无效、撤销、未生效', side: '权利障碍', requirement: '审查无效法定事由、可撤销事由或代理权限问题。', burdenParty: '抗辩方', keywords: ['无效', '撤销', '未生效', '无权代理'], normIds: ['civil-143', 'civil-153', 'civil-171'] },
        { id: 'def-extinct-cg', name: '消灭抗辩：清偿、抵销、免除或协商解除', side: '权利消灭', requirement: '证明债务已实际履行、抵销通知到达或债权人明确免除。', burdenParty: '抗辩方', keywords: ['已清偿', '已履行', '抵销', '免除', '协商解除'], normIds: ['civil-557', 'civil-568'] },
        { id: 'def-force-cg', name: '免责事由：不可抗力及通知证明义务', side: '免责抗辩', requirement: '不可抗力与不能履行之间的因果关系，及时通知与合理期限证明；迟延履行后发生不可抗力不免责。', burdenParty: '主张不可抗力方', keywords: ['不可抗力', '免责', '疫情', '政策', '不能履行'], normIds: ['civil-590'] },
        { id: 'def-time-cg', name: '诉讼时效抗辩', side: '权利阻止', requirement: '三年时效、起算点与中断中止证据。', burdenParty: '抗辩方', keywords: ['诉讼时效', '超过时效'], normIds: ['civil-188', 'civil-195'] },
        { id: 'cg-remedy', name: '责任范围：继续履行限制、违约金调整与损失赔偿', side: '救济范围', requirement: '非金钱债务履行不能或费用过高等除外（第580条）；违约金酌减按通则解释第64–65条；损害赔偿受可预见性（第584条）与减损义务（第591条）限制；解除后果按第566条。', burdenParty: '原告证明损失；被告就调整事由与减损抗辩举证', keywords: ['违约金', '损失', '赔偿', '继续履行', '恢复原状', '返还'], normIds: ['civil-580', 'civil-584', 'civil-585', 'civil-566', 'civil-591', 'contract-interp-64', 'contract-interp-65'] },
      ],
    },
    guarantee: {
      label: '保证责任请求', basisLabel: '保证合同请求权',
      elements: [
        { id: 'g-express', name: '保证意思表示与保证合同成立', side: '权利发生', requirement: '第三人须明确作出承担保证责任的意思表示；仅在债权凭证上签名未表明保证人身份的，不支持保证责任。', burdenParty: '原告（债权人）', keywords: ['保证合同', '保证人', '担保人', '签字', '承诺担保', '差额补足'], normIds: ['mj-current-20', 'guar-interp-36', 'civil-682'] },
        { id: 'g-main-debt', name: '主债权合法有效且数额确定', side: '权利发生', requirement: '保证具有从属性，先确定主债务本金、利息及效力状态。', burdenParty: '原告（债权人）', keywords: ['主债务', '借款', '本金', '利息', '欠款'], normIds: ['civil-667', 'civil-675'] },
        { id: 'g-mode', name: '保证方式识别（一般保证/连带保证）', side: '权利发生', requirement: '民法典施行后未约定或约定不明按一般保证（旧担保法时期原则上推定连带，必须按事实时间衔接）。', burdenParty: '原告主张连带需举证明确约定', keywords: ['一般保证', '连带责任保证', '连带保证', '保证方式'], normIds: ['civil-686', 'guar-interp-25'] },
        { id: 'g-period', name: '保证期间长度与起算', side: '权利发生', requirement: '未约定或约定不明为主债务履行期届满之日起六个月（民法典2021起；“至本息还清为止”依担保解释第32条视为约定不明）；旧保证合同注意时间效力规定第27条的二年衔接。', burdenParty: '原告（保证期间未经过属权利成立要件）', keywords: ['保证期间', '六个月', '二年', '主债务履行期限'], normIds: ['civil-692', 'guar-interp-32', 'time-interp-27'] },
        { id: 'g-exercise', name: '保证期间内依法行权', side: '权利发生', requirement: '一般保证须在保证期间内对债务人提起诉讼或申请仲裁；连带保证须在保证期间内请求保证人承担保证责任。', burdenParty: '原告（债权人）', keywords: ['起诉', '催告', '要求承担保证责任', '主张权利', '仲裁'], normIds: ['civil-693', 'guar-interp-34'] },
        { id: 'def-first-suit', name: '先诉抗辩权', side: '权利阻止', requirement: '一般保证人在主合同纠纷未经审判/仲裁并就债务人财产强制执行仍不能履行前可拒绝承担（法定例外除外）。', burdenParty: '保证人主张并审查法定例外', keywords: ['先诉抗辩', '先执行', '一般保证'], normIds: ['civil-687'] },
        { id: 'def-g-period-lapse', name: '保证期间届满保证责任消灭', side: '权利消灭', requirement: '保证期间是否届满属于法院应当依职权查明的基本事实（担保解释第34条），不受诉讼时效不得主动适用限制；期间届满后在催款通知书签字原则上不产生继续保证责任（未成立新保证合同）。', burdenParty: '法院依职权查明基本事实', keywords: ['保证期间届满', '不承担保证责任', '保证责任消灭', '催收通知'], normIds: ['civil-693', 'guar-interp-34'] },
      ],
    },
    tort: {
      label: '一般侵权损害赔偿请求', basisLabel: '侵权损害赔偿请求权',
      elements: [
        { id: 't-act', name: '加害行为', side: '权利发生', requirement: '被告实施了作为或不作为的侵害行为。', burdenParty: '原告', keywords: ['侵害', '撞', '殴打', '损毁', '侵权', '行为'], normIds: ['civil-1165'] },
        { id: 't-damage', name: '损害后果', side: '权利发生', requirement: '人身、财产或人身权益受损害的具体项目与数额证据（票据、鉴定、病历）。', burdenParty: '原告', keywords: ['医疗费', '损失', '损害', '误工', '伤残', '修理费', '发票'], normIds: ['civil-1179', 'civil-1184'] },
        { id: 't-cause', name: '因果关系', side: '权利发生', requirement: '加害行为与损害后果之间存在相当因果关系。', burdenParty: '原告', keywords: ['因果', '导致', '造成', '致使', '鉴定'], normIds: ['civil-1165'] },
        { id: 't-fault', name: '过错或法定无过错归责事由', side: '权利发生', requirement: '一般侵权证明故意或过失；法定特殊侵权适用过错推定或无过错责任。', burdenParty: '原告（法律另有规定除外）', keywords: ['过错', '故意', '过失', '疏忽', '责任认定书'], normIds: ['civil-1165'] },
        { id: 'def-force-t', name: '抗辩：不可抗力或法定免责事由', side: '免责抗辩', requirement: '不可抗力、受害人故意等法定抗辩事由是否成立。', burdenParty: '被告', keywords: ['不可抗力', '受害人故意', '自甘风险', '正当防卫'], normIds: ['civil-590'] },
        { id: 'def-contrib-t', name: '与有过失（过失相抵）', side: '减责事由', requirement: '损害发生或扩大原告亦有过错的，可减轻被告责任。', burdenParty: '被告', keywords: ['也有过错', '自身过错', '扩大损失', '减轻责任'], normIds: ['civil-591'] },
        { id: 'def-time-t', name: '诉讼时效抗辩', side: '权利阻止', requirement: '人身/财产损害赔偿请求权三年时效起算与中断。', burdenParty: '被告', keywords: ['诉讼时效', '超过三年'], normIds: ['civil-188'] },
      ],
    },
  }

  // 补充两个常见法条供要件引用（civil-682 保证合同从属性、civil-1184 财产损失计算）
  civil(682, '六百八十二', '保证合同是主债权债务合同的从合同。主债权债务合同无效的，保证合同无效，但是法律另有规定的除外。', ['保证从属性', '主合同无效'])
  civil(1184, '一千一百八十四', '侵害他人财产的，财产损失按照损失发生时的市场价格或者其他合理方式计算。', ['财产损失', '市场价格'])
  // 排序不影响检索；重建 citation 字段已由 add() 处理

  function normKey(c) {
    return String(c || '').replace(/[《》\s]/g, '').toLowerCase()
  }
  function parseDate(v) {
    if (!v) return null
    const s = String(v).trim().slice(0, 10)
    const m = /^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/.exec(s)
    if (!m) return null
    const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
    return isNaN(dt.getTime()) ? null : dt
  }

  function checkNormTime(norm, dates) {
    const d = dates || {}
    const effFrom = parseDate(norm.effectiveFrom)
    const effTo = parseDate(norm.effectiveTo)
    const inWindow = (dt) => (!effFrom || dt >= effFrom) && (!effTo || dt <= effTo)
    const rule = norm.timeRule || 'legalFact'

    if (rule === 'general') {
      return { applicability: 'general', applicabilityLabel: '通用程序/衔接规范', applicabilityNote: norm.applicabilityNote || '程序性或时间效力规范，需结合案件审理阶段判断。' }
    }
    if (rule === 'filing') {
      const filing = parseDate(d.filingDate)
      const fact = parseDate(d.factDate || d.contractDate)
      if (filing) {
        if (inWindow(filing)) {
          const crossInterest = (norm.tags || []).some((t) => /利息|利率/.test(t)) || /利息|利率|LPR|逾期/.test(norm.keywords.join('|'))
          if (norm.id.startsWith('mj-current') && fact && fact < new Date(Date.UTC(2020, 7, 20))) {
            return { applicability: 'conditional', applicabilityLabel: '有条件适用（跨期分段）', applicabilityNote: '案件于2020-08-20后受理，但合同成立于2020-08-20前；利率应按第31条分段计算（2020-08-20前一段可适用当时解释，之后一段适用起诉时利率保护标准）。' }
          }
          return { applicability: 'applicable', applicabilityLabel: '时点匹配', applicabilityNote: norm.applicabilityNote }
        }
        if (norm.effectiveFrom === '2020-08-20' && filing >= effFrom) {
          return { applicability: 'conditional', applicabilityLabel: '跨版本衔接需核对', applicabilityNote: '案件受理于2020-08-20至2021-01-01之间，建议核对法释〔2020〕17号第31条及案件具体适用节点。' }
        }
        return { applicability: 'inapplicable', applicabilityLabel: '时点不在该版本适用窗口', applicabilityNote: '案件受理日期为' + (d.filingDate || '') + '，本条所属版本适用窗口为' + (norm.effectiveFrom || '?') + '至' + (norm.effectiveTo || '今') + '。' + norm.applicabilityNote }
      }
      // 无受理日期时退回事实日期做提示，绝不把 unknown 当成确定适用
      if (fact && inWindow(fact)) {
        return { applicability: 'unknown_date', applicabilityLabel: '缺少受理日期（事实时点相近）', applicabilityNote: '本条按一审案件受理时间适用，当前仅有法律事实日期' + (d.factDate || d.contractDate) + '，请补充立案/受理日期以确认。' + norm.applicabilityNote }
      }
      return { applicability: 'unknown_date', applicabilityLabel: '缺少受理日期', applicabilityNote: '请补充一审案件受理日期以判断版本窗口；勿仅按合同成立时间机械选择民间借贷解释条号。' + norm.applicabilityNote }
    }
    if (rule === 'contractUnfinalized') {
      const fact = parseDate(d.factDate || d.contractDate)
      const jd = parseDate(d.judgmentDate || d.trialDate || d.analysisDate)
      const startFact = new Date(Date.UTC(2021, 0, 1))
      if (!fact) {
        return { applicability: 'unknown_date', applicabilityLabel: '缺少法律事实日期', applicabilityNote: norm.applicabilityNote + '（请补充合同成立/违约等法律事实日期）' }
      }
      if (fact < startFact) {
        return { applicability: 'inapplicable', applicabilityLabel: '不适用（法律事实早于民法典）', applicabilityNote: '依第69条，本解释适用于民法典施行后的法律事实引起的案件；本案事实日期' + (d.factDate || d.contractDate) + '早于2021-01-01。' }
      }
      if (!jd) {
        return { applicability: 'conditional', applicabilityLabel: '原则上适用（须确认未终审时点）', applicabilityNote: '法律事实在民法典施行后；若案件在本解释施行（2023-12-05）后尚未终审则适用。请确认终审日期。' }
      }
      if (jd >= effFrom) return { applicability: 'applicable', applicabilityLabel: '时点匹配', applicabilityNote: norm.applicabilityNote }
      return { applicability: 'conditional', applicabilityLabel: '裁判早于解释施行（须核对终审日期）', applicabilityNote: '给定裁判/审理日期早于2023-12-05；若案件当时尚未终审且后续裁判时仍未终审，可能适用。请人工核对。' }
    }
    // legalFact
    const fact = parseDate(d.factDate || d.contractDate)
    if (!fact) {
      return { applicability: 'unknown_date', applicabilityLabel: '缺少法律事实日期', applicabilityNote: norm.applicabilityNote + '（请补充合同成立或侵权等法律事实发生日期）' }
    }
    if (inWindow(fact)) {
      return { applicability: 'applicable', applicabilityLabel: '时点匹配', applicabilityNote: norm.applicabilityNote }
    }
    return {
      applicability: 'inapplicable', applicabilityLabel: '不适用（时间窗口外）',
      applicabilityNote: '法律事实日期为' + (d.factDate || d.contractDate) + '，该规范有效窗口为' + (norm.effectiveFrom || '?') + '至' + (norm.effectiveTo || '现行') + '。' + norm.applicabilityNote,
    }
  }

  function isPureDateLike(s) { return /^\d{4}[-/.年]/.test(String(s || '').trim()) }

  function searchNorms(query, options) {
    const opts = options || {}
    const q = String(query || '')
    const dateFields = ['factDate', 'contractDate', 'filingDate', 'judgmentDate', 'trialDate', 'analysisDate'].filter((k) => opts[k] && isPureDateLike(opts[k]))
    const dates = {}
    for (const k of dateFields) dates[k] = String(opts[k])
    const topK = Math.max(1, Math.min(50, Number(opts.topK) || 12))
    const queryDigits = []
    const reArt = /第?\s*(\d{1,4}|[一二三四五六七八九十百千零〇]{1,6})\s*条/g
    let am
    while ((am = reArt.exec(q))) queryDigits.push(am[1])

    const scored = []
    for (const n of NORMS) {
      let score = 0
      const hits = []
      for (const kw of n.keywords || []) {
        if (kw && q.indexOf(kw) >= 0) { score += 3 + Math.min(4, kw.length * 0.5); hits.push(kw) }
      }
      for (const tag of n.tags || []) {
        if (tag && q.indexOf(tag) >= 0) score += 3
      }
      const shortClean = n.shortLaw ? n.shortLaw.replace(/^[《》\s]+|[《》\s]+$/g, '') : ''
      if (q.includes(n.law) || (shortClean.length >= 2 && q.includes(shortClean))) score += 10
      for (const qn of queryDigits) {
        if (String(n.articleNum) === String(toInt(qn)) || n.article === qn) score += 25
      }
      const time = checkNormTime(n, dates)
      let timeBonus = 0
      if (time.applicability === 'applicable') timeBonus = 5
      else if (time.applicability === 'inapplicable') {
        // 明确指定条号时保留但标记不可用；否则大幅降权
        timeBonus = queryDigits.length ? -5 : -20
      } else if (time.applicability === 'conditional') timeBonus = 1
      if (opts.causeOfAction) {
        if (/借贷|借款/.test(opts.causeOfAction) && (n.tags || []).includes('民间借贷')) timeBonus += 4
        if (/买卖/.test(opts.causeOfAction) && (n.tags || []).includes('买卖合同')) timeBonus += 4
        if (/保证|担保/.test(opts.causeOfAction) && (n.tags || []).includes('保证')) timeBonus += 4
      }
      const finalScore = score + timeBonus
      if ((score > 0 && finalScore > 0) || (queryDigits.length && score > 0)) {
        if (opts.onlyApplicable && time.applicability !== 'applicable' && time.applicability !== 'general' && time.applicability !== 'conditional') continue
        scored.push({ norm: n, score: finalScore, hits, time })
      }
    }
    scored.sort((a, b) => b.score - a.score || a.norm.id.localeCompare(b.norm.id))
    return scored.slice(0, topK).map((x) => ({
      normId: x.norm.id, id: x.norm.id, citation: x.norm.citation, fullLaw: x.norm.law, law: x.norm.shortLaw,
      article: x.norm.article, articleNum: x.norm.articleNum, docNumber: x.norm.docNumber, version: x.norm.version,
      effectiveFrom: x.norm.effectiveFrom, effectiveTo: x.norm.effectiveTo, text: x.norm.text, excerpt: x.norm.excerpt,
      score: Math.round(x.score * 10) / 10, matchedKeywords: x.hits,
      applicability: x.time.applicability, applicabilityLabel: x.time.applicabilityLabel, applicabilityNote: x.time.applicabilityNote,
    }))
  }

  const CN_DIGITS = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
  function toInt(cn) {
    const s = String(cn || '').trim()
    if (/^\d+$/.test(s)) return parseInt(s, 10)
    if (s.indexOf('百') >= 0 || s.indexOf('千') >= 0) {
      let total = 0, section = 0, number = 0
      for (const ch of s) {
        if (ch in CN_DIGITS) number = CN_DIGITS[ch]
        else if (ch === '十') { section += (number || 1) * 10; number = 0 }
        else if (ch === '百') { section += (number || 1) * 100; number = 0 }
        else if (ch === '千') { section += (number || 1) * 1000; number = 0 }
      }
      return section + number
    }
    if (s.includes('十')) {
      const parts = s.split('十')
      return (parts[0] ? (CN_DIGITS[parts[0]] || 0) : 1) * 10 + (parts[1] ? (CN_DIGITS[parts[1]] || 0) : 0)
    }
    let n = 0
    for (const ch of s) if (ch in CN_DIGITS) n = n * 10 + CN_DIGITS[ch]
    return n
  }

  const LAW_ALIASES = [
    { keys: ['民法典', '中华人民共和国民法典'], full: CIVIL },
    { keys: ['合同法', '中华人民共和国合同法'], full: CONTRACT_OLD },
    { keys: ['民间借贷规定', '民间借贷司法解释', '民间借贷案件适用法律若干问题的规定'], full: MINJIAN },
    { keys: ['合同编通则解释', '合同编通则若干问题的解释'], full: CONTRACT_INTERP },
    { keys: ['担保制度解释', '担保制度若干问题的解释', '有关担保制度的解释'], full: GUARANTEE_INTERP },
    { keys: ['时间效力的若干规定', '时间效力规定'], full: TIME_INTERP },
    { keys: ['民事诉讼法'], full: '中华人民共和国民事诉讼法' },
  ]

  function findNormByLawAndArticle(lawFull, articleNum, dates) {
    if (!lawFull || !articleNum) return null
    const candidates = NORMS.filter((n) => n.law === lawFull && n.articleNum === Number(articleNum))
    if (!candidates.length) return null
    if (!dates || (!dates.factDate && !dates.contractDate && !dates.filingDate && !dates.judgmentDate)) return candidates[0]
    for (const n of candidates) {
      const t = checkNormTime(n, dates)
      if (t.applicability === 'applicable') return Object.assign({}, n, { timeCheck: t })
    }
    const first = candidates[0]
    return Object.assign({}, first, { timeCheck: checkNormTime(first, dates) })
  }

  function parseLegalCitations(text, dates) {
    const s = String(text || '')
    const results = []
    const seen = new Set()
    // 优先匹配《...》第...条，其次匹配裸“第...条”（借用前文最近书名号法名）
    const bookRe = /《([^》]{2,50})》\s*(?:第\s*([0-9一二三四五六七八九十百千零〇]+)\s*条(?:之([一二三四五六七八九十\d]+))?)/g
    const spans = []
    let m
    while ((m = bookRe.exec(s))) {
      const raw = m[0]
      const key = raw
      if (seen.has(key)) continue
      seen.add(key)
      spans.push(m.index + raw.length)
      const lawRaw = m[1]
      const alias = LAW_ALIASES.find((a) => a.keys.some((k) => lawRaw.includes(k) || k.includes(lawRaw)))
      const articleNum = toInt(m[2])
      const norm = findNormByLawAndArticle(alias && alias.full, articleNum, dates)
      let timeStatus = 'unknown_law_or_article'
      if (norm && norm.timeCheck) timeStatus = norm.timeCheck.applicability
      else if (alias && alias.full === CIVIL) timeStatus = 'not_in_local_kb'
      else if (!alias) timeStatus = 'unverified_law_name'
      results.push({
        raw, lawName: alias ? alias.full : lawRaw, articleNum,
        normId: norm ? norm.id : '', matchedInKb: !!norm, timeStatus,
        timeNote: norm && norm.timeCheck ? norm.timeCheck.applicabilityNote : (alias ? '该法条未收录于本地内置知识库，须人工核对现行有效文本。' : '未识别的规范名称，须人工核对。'),
      })
    }
    // 处理紧跟在书名号条文后的并列条（如“民法典第577条、第584条”）
    const tailRe = /、\s*第\s*([0-9一二三四五六七八九十百千零〇]{1,6})\s*条/g
    while ((m = tailRe.exec(s))) {
      const before = s.slice(Math.max(0, m.index - 60), m.index)
      const lastBook = before.lastIndexOf('《')
      if (lastBook < 0) continue
      const lastEnd = before.lastIndexOf('》')
      if (lastEnd < lastBook) continue
      const lawRaw = before.slice(lastBook + 1, lastEnd)
      const alias = LAW_ALIASES.find((a) => a.keys.some((k) => lawRaw.includes(k)))
      if (!alias) continue
      const raw = m[0].trim()
      if (seen.has(lawRaw + '@' + m[1])) continue
      seen.add(lawRaw + '@' + m[1])
      const articleNum = toInt(m[1])
      const norm = findNormByLawAndArticle(alias.full, articleNum, dates)
      results.push({
        raw: '《' + lawRaw + '》' + raw, lawName: alias.full, articleNum,
        normId: norm ? norm.id : '', matchedInKb: !!norm,
        timeStatus: norm && norm.timeCheck ? norm.timeCheck.applicability : 'not_in_local_kb',
        timeNote: norm && norm.timeCheck ? norm.timeCheck.applicabilityNote : '未收录于本地知识库，须人工核对。',
      })
    }
    return results
  }

  function detectBasisType(text) {
    const s = String(text || '')
    if (/保证人.*(承担|支付|偿还)|承担保证责任|连带清偿|担保责任/.test(s) && !/仅起诉|借款人/.test(s.slice(0, 12))) return 'guarantee'
    if (/借款|借贷|借条|欠条.*借款|本金.*利息/.test(s) && !/货款|买卖|购销|工程款|租金/.test(s)) return 'loan'
    if (/货款|购销|买卖合同|采购款|材料款|设备款|货物/.test(s)) return 'sale'
    if (/租金|租赁|腾退|房屋占有使用费|押金/.test(s)) return 'contract-general'
    if (/保证责任|担保责任|保证人/.test(s)) return 'guarantee'
    if (/侵权|医疗费|伤残|人身损害|交通事故|名誉权|隐私权|工伤/.test(s)) return 'tort'
    if (/合同|违约|解除|继续履行|赔偿损失|履约/.test(s)) return 'contract-general'
    return 'contract-general'
  }

  function getTemplateForType(basisType) {
    return ELEMENT_TEMPLATES[basisType] || ELEMENT_TEMPLATES['contract-general']
  }

  const KB = {
    NORMS, ELEMENT_TEMPLATES, searchNorms, checkNormTime, parseLegalCitations, toInt, detectBasisType, getTemplateForType,
    findNormByLawAndArticle, lawConstants: { CIVIL, MINJIAN, CONTRACT_INTERP, GUARANTEE_INTERP, TIME_INTERP, CONTRACT_OLD },
  }
  root.__CLAIM_DEFENSE_KB__ = KB
  if (typeof module !== 'undefined' && module.exports) module.exports = KB
})(typeof globalThis !== 'undefined' ? globalThis : this)

;

;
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

;

;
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

;


  window.__ModuleLoader__.load({
    id: 'dsh-claim-defense-matrix',
    factory: function (require) {
      const React = require('react')
      const h = React.createElement
      const { useState, useEffect, useMemo } = React
      const CORE = globalThis.__CLAIM_DEFENSE_CORE__
      if (!CORE) throw new Error('dsh-claim-defense-matrix: local core failed to load')
      const KB = globalThis.__CLAIM_DEFENSE_KB__
      const DEEP = globalThis.__CLAIM_DEFENSE_DEEP__
      const EVAL = globalThis.__CLAIM_DEFENSE_EVAL__
      if (!KB || !DEEP || !EVAL) throw new Error('dsh-claim-defense-matrix: v2 modules failed to load (legal-kb / deep-pipeline / evaluation)')
      const ORDER = CORE.ORDER
      const CONCEPTS = CORE.CONCEPTS
      const PAIRS = CORE.PAIRS
      const GUIDES = CORE.GUIDES
      const cleanText = CORE.cleanText
      const fillRoles = function (text, holder, other) {
        return String(text).replace(/\{H\}/g, holder).replace(/\{O\}/g, other)
      }

      // ===================== 本地案例原文识别（确定性规则 · 0 模型 / 0 token） =====================
;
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

;


      window.__claimDefenseCore = Object.assign({}, CORE, {
        extractFromText: extractFromText,
        extractDocxText: extractDocxText,
        extractPdfText: extractPdfText,
        readCaseDocumentFile: readCaseDocumentFile,
        normalizeDocumentText: normalizeDocumentText,
      })

      // ===================== v2 常量与浏览器侧工具函数 =====================
      const API_BASE = '/dsh-claim-defense-matrix/api'
      const DEFAULT_DEEP = {
        mode: 'host', provider: '', model: '',
        baseUrl: 'http://127.0.0.1:11434/v1', cloudModel: 'qwen2.5:7b', apiKey: '', saveApiKey: false, hasSavedKey: false,
        useOcr: false, ocrUrl: 'http://127.0.0.1:8866/ocr', autoDeep: false, llmCritic: true,
      }
      const COURT_VIEW_OPTIONS = ['支持', '部分支持', '不支持', '法院未回应']
      const PRIORITY_OPTIONS = ['', '主位', '备位']
      const OBLIGOR_TYPES = ['主债务人', '保证人', '其他']
      const OBLIGATION_TYPES = ['给付金钱', '交付标的物', '返还财产', '提供劳务', '不作为', '其他']
      const SOURCE_TYPES = ['合同', '法定', '裁判']
      const OBLIGATION_STATUS = ['存续', '已履行', '部分履行', '争议中', '已消灭', '不明']
      const VERIFICATION_LABEL = {
        exact: '逐字命中', loose: '空白归一命中', 'page-corrected': '页码已校正', 'human-approved': '人工确认', manual: '手工录入',
        unlocated: '未定位', unverified: '未核验', machine: '机器初稿',
      }
      // 浏览器内只有一个工作台实例；用于取消进行中的深度解析（不放进 React state，避免重渲染丢失引用）
      let runtimeAbort = null
      let storageQuotaWarned = false

      function pad2(n) { return String(n).padStart(2, '0') }
      function stamp() {
        const d = new Date()
        return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes())
      }
      function safeFileName(name, fallback) {
        const s = String(name == null ? '' : name).replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 48)
        return s || fallback || 'case'
      }
      function stageMaxTokens(stage) { return stage === 'facts' ? 6000 : (stage === 'critic' ? 2600 : 3600) }
      function verifLabel(v) { return VERIFICATION_LABEL[cleanText(v)] || cleanText(v) }
      function courtViewLabelOf(v) {
        const s = cleanText(v)
        if (!s) return ''
        if (s === '采纳') return '支持'
        if (s === '未采纳') return '不支持'
        if (s === '部分采纳') return '部分支持'
        return s
      }

      // 本机插件后端（仅回环）：统一 JSON 请求；后端错误以 { error } 形式返回
      async function apiRequest(path, init) {
        let res
        try {
          res = await fetch(API_BASE + path, init)
        } catch (err) {
          if (err && (err.name === 'AbortError' || /aborted/i.test(String(err.message || '')))) throw err
          const e = new Error('无法连接本机插件后端（' + (err && err.message ? err.message : String(err)) + '）。深度解析需在 DSH 客户端内运行；本地规则建模与导出不受影响。')
          e.network = true
          throw e
        }
        let text = ''
        try { text = await res.text() } catch (e2) { text = '' }
        let data = null
        try { data = text ? JSON.parse(text) : null } catch (e3) { data = null }
        if (!res.ok) {
          const msg = data && data.error ? String(data.error) : ('本机插件后端返回 HTTP ' + res.status)
          const e = new Error(msg)
          e.status = res.status
          if (res.status === 404 && !data) e.network = true
          throw e
        }
        if (!data || typeof data !== 'object') throw new Error('本机插件后端返回了无法解析的内容。')
        return data
      }
      function apiGet(path) {
        return apiRequest(path, { method: 'GET', headers: { accept: 'application/json' } })
      }
      function apiPost(path, body, signal) {
        return apiRequest(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: signal })
      }

      function downloadFile(fileName, content, mime) {
        const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'application/octet-stream' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        a.style.display = 'none'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(function () { try { URL.revokeObjectURL(url) } catch (e) { /* ignore */ } }, 1500)
      }
      function downloadJson(fileName, obj) { downloadFile(fileName, JSON.stringify(obj, null, 2), 'application/json;charset=utf-8') }
      function csvCell(v) {
        const s = v == null ? '' : String(v)
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
      }
      function toCsv(rows) {
        return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(',') }).join('\r\n')
      }
      function perCaseCsv(report) {
        const rows = [['caseId', 'title', 'groupId', 'matched', 'goldFacts', 'predFacts', 'matchedFacts', 'microF1', 'positionMacroF1', 'positionMacroF1Strict', 'courtViewAccuracy', 'anchorHitRate', 'missingQuoteRate', 'obligationsF1', 'normTimeAccuracy']]
        ;(report && report.perCase ? report.perCase : []).forEach(function (r) {
          const m = r.metrics || {}
          rows.push([r.caseId, r.title, r.groupId, r.matched ? 1 : 0, m.goldFacts, m.predFacts, m.matchedFacts, m.microF1, m.positionMacroF1, m.positionMacroF1Strict, m.courtViewAccuracy, m.anchorHitRate, m.missingQuoteRate, m.obligationsF1, m.normTimeAccuracy])
        })
        return toCsv(rows)
      }
      function fmtRate(v) {
        if (v == null || v === '' || !isFinite(Number(v))) return '—'
        return (Number(v) * 100).toFixed(1) + '%'
      }
      function fmtNum(v) { return v == null || v === '' || !isFinite(Number(v)) ? '—' : (Math.round(Number(v) * 10000) / 10000).toString() }

      // 要件检视 Markdown（用于下载与复制）
      function reasoningMarkdown(caseObj, r) {
        const rep = r || {}
        const c = caseObj || {}
        const L = []
        L.push('# 要件检视与说理报告')
        L.push('')
        L.push('**案件**：' + (c.title || '未命名案例'))
        if (c.caseNumber) L.push('**案号**：' + c.caseNumber)
        if (c.court) L.push('**法院**：' + c.court)
        if (c.causeOfAction) L.push('**案由**：' + c.causeOfAction)
        const ld = rep.legalDates || c.legalDates || {}
        L.push('**关键日期**：法律事实/合同 ' + (ld.factDate || ld.contractDate || '未填') + ' · 一审受理 ' + (ld.filingDate || '未填') + ' · 裁判 ' + (ld.judgmentDate || '未填'))
        L.push('**要件模板**：' + (rep.templateLabel || '未生成') + (rep.basisLabel ? '（' + rep.basisLabel + '）' : ''))
        L.push('')
        const reviews = rep.claimReviews || []
        if (!reviews.length) L.push('（尚未生成要件检视；请先在「要件检视与说理」页点击「生成本地要件检视」。）')
        reviews.forEach(function (cr) {
          L.push('## 诉请 ' + (cr.claimId || '') + '：' + (cr.claimText || ''))
          L.push('')
          L.push('- 当事人：' + (cr.claimant || '') + ' → ' + (cr.respondent || ''))
          L.push('- 裁判结果：' + (cr.outcome || '未标注') + '　｜　总体评价：' + (cr.overall || ''))
          L.push('')
          L.push('| 要件 | 侧别 | 举证方 | 状态 | 匹配条目 | 分析 | 规范 |')
          L.push('| --- | --- | --- | --- | --- | --- | --- |')
          ;(cr.elements || []).forEach(function (e) {
            const ids = (e.matchedFactIds || []).concat(e.matchedDefenseIds || [])
            L.push('| ' + [
              e.name || '', e.side || '', e.burdenParty || '', e.statusLabel || e.status || '',
              ids.length ? ids.join('、') : '—',
              String(e.analysis || '').replace(/\|/g, '\\|'),
              (e.normCitations || []).join('、'),
            ].join(' | ') + ' |')
          })
          L.push('')
          if (cr.unassignedFactIds && cr.unassignedFactIds.length) L.push('- 未归入任何要件的条目：' + cr.unassignedFactIds.join('、'))
          L.push('')
        })
        if ((rep.criticFindings || []).length) {
          L.push('## Critic 复核问题（' + rep.criticFindings.length + '）')
          L.push('')
          rep.criticFindings.forEach(function (it) {
            L.push('- [' + (it.severity || 'medium') + '] ' + (it.message || '') + ((it.relatedIds || []).length ? '（关联：' + it.relatedIds.join('、') + '）' : ''))
          })
          L.push('')
        }
        if ((rep.retrievedNorms || []).length) {
          L.push('## 检索到的规范与时点判断')
          L.push('')
          L.push('| 条文 | 文号/版本 | 有效期间 | 时点判断 | 说明 |')
          L.push('| --- | --- | --- | --- | --- |')
          rep.retrievedNorms.forEach(function (n) {
            L.push('| ' + [
              (n.citation || n.normId || '') + ' ' + String(n.text || '').slice(0, 60),
              (n.docNumber || '') + (n.version ? ' ' + n.version : ''),
              (n.effectiveFrom || '?') + '~' + (n.effectiveTo || '现行'),
              n.applicabilityLabel || n.applicability || '',
              String(n.applicabilityNote || '').replace(/\|/g, '\\|'),
            ].join(' | ') + ' |')
          })
          L.push('')
        }
        L.push('> 本报告为确定性规则初稿，仅供研究与写作辅助，须人工复核；分类落格不等于规范正当性。')
        return L.join('\n')
      }

      const STORAGE_KEY = 'dsh-claim-defense-matrix-library-v1' // 沿用 v1 存储键：v2 字段在载入时由 normalizeStoredCase 补齐
      const LEGACY_KEY = ''
      const TSTATUS = { consistent: '一致', contested: '低信任候选 · 需论证', mismatch: '不匹配', review: '需复核', unmapped: '未内置' }
      const makeId = function (prefix) {
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7)
      }
      const blankCase = function (n) {
        return {
          id: makeId('case'), title: '新案例 ' + (n || 1), source: '', parties: ['甲', '乙'], facts: [], events: [], claims: [], obligations: [],
          note: '', documentText: '', documentName: '', documentFormat: '', documentPages: 0, extraction: null,
          causeOfAction: '', caseNumber: '', court: '', procedure: '', groupId: '', partyRoles: {}, partyDetails: {},
          legalDates: {}, pageRanges: [], reasoning: null, courtFindings: [], pendingReview: [], extractionMeta: null,
        }
      }
      const normalizeStoredCase = function (raw, fallbackTitle) {
        const c = raw && typeof raw === 'object' ? raw : {}
        const rawParties = Array.isArray(c.parties) && c.parties.length ? c.parties : (Array.isArray(c.partyDetails) ? c.partyDetails : [])
        const parties = rawParties.map(function (p) { return cleanText(p && typeof p === 'object' ? (p.name || p.label) : p) }).filter(Boolean)
        const uniq = parties.filter(function (p, i) { return parties.indexOf(p) === i })
        const pageRanges = Array.isArray(c.pageRanges)
          ? c.pageRanges.filter(function (r) { return r && Number(r.page) > 0 }).map(function (r) { return { page: Number(r.page), start: Number(r.start) || 0, end: Number(r.end) || 0 } })
          : []
        return {
          id: cleanText(c.id) || makeId('case'),
          title: cleanText(c.title) || fallbackTitle || '未命名案例',
          source: cleanText(c.source),
          note: cleanText(c.note),
          parties: uniq.length >= 2 ? uniq : ['甲', '乙'],
          // 标注状态补齐：机器自动初稿（auto / 深度解析）记为「机器初稿」，其余手工条目视为「人工已核」
          facts: (Array.isArray(c.facts) ? c.facts : []).map(function (f) {
            if (!f || typeof f !== 'object') return f
            if (f.annotationStatus) return f
            return Object.assign({}, f, { annotationStatus: f.auto ? '机器初稿' : '人工已核' })
          }),
          events: Array.isArray(c.events) ? c.events : [],
          claims: Array.isArray(c.claims) ? c.claims : [],
          obligations: (Array.isArray(c.obligations) ? c.obligations : []).map(function (o) {
            if (!o || typeof o !== 'object') return o
            if (o.annotationStatus) return o
            return Object.assign({}, o, { annotationStatus: o.auto ? '机器初稿' : '人工已核' })
          }),
          causeOfAction: cleanText(c.causeOfAction),
          caseNumber: cleanText(c.caseNumber),
          court: cleanText(c.court),
          procedure: cleanText(c.procedure),
          groupId: cleanText(c.groupId),
          partyRoles: c.partyRoles && typeof c.partyRoles === 'object' ? c.partyRoles : {},
          partyDetails: Array.isArray(c.partyDetails) ? c.partyDetails : [],
          legalDates: c.legalDates && typeof c.legalDates === 'object' ? c.legalDates : {},
          pageRanges: pageRanges,
          reasoning: c.reasoning && typeof c.reasoning === 'object' ? c.reasoning : null,
          courtFindings: Array.isArray(c.courtFindings) ? c.courtFindings : [],
          pendingReview: Array.isArray(c.pendingReview) ? c.pendingReview : [],
          extractionMeta: c.extractionMeta && typeof c.extractionMeta === 'object' ? c.extractionMeta : null,
          documentText: typeof c.documentText === 'string' ? c.documentText : '',
          documentName: cleanText(c.documentName),
          documentFormat: cleanText(c.documentFormat),
          documentPages: Number(c.documentPages) > 0 ? Number(c.documentPages) : 0,
          extraction: c.extraction && typeof c.extraction === 'object' ? c.extraction : null,
        }
      }
      const clone = function (value) { return JSON.parse(JSON.stringify(value)) }
      const blankOblDraft = function () {
        return { debtor: '', creditor: '', obligorType: '主债务人', obligationType: '给付金钱', matter: '', content: '', amount: '', dueDate: '', sourceType: '合同', sourceBasis: '', status: '存续' }
      }
      const blankClaimDraft = function () { return { claimant: '', respondent: '', text: '', amount: '', basis: '' } }
      // 把任意 JSON 解析为案件数组（支持数组、{cases}、{predictions}、单案）
      function corpusFromJson(data) {
        if (Array.isArray(data)) return data.filter(function (x) { return x && typeof x === 'object' })
        if (data && typeof data === 'object') {
          if (Array.isArray(data.cases)) return data.cases.filter(function (x) { return x && typeof x === 'object' })
          if (Array.isArray(data.predictions)) return data.predictions.filter(function (x) { return x && typeof x === 'object' })
          if (Array.isArray(data.facts) || Array.isArray(data.obligations) || Array.isArray(data.claims)) return [data]
        }
        return []
      }
      function isCaseReviewed(c) {
        const facts = c && Array.isArray(c.facts) ? c.facts : []
        return facts.length > 0 && facts.every(function (f) { return f && f.annotationStatus === '人工已核' })
      }

      const DEMO_CASES = function () {
        return [
          {
            id: 'demo-sale-defense', title: '买卖合同货款攻防案（示例）', source: '内置示例', causeOfAction: '买卖合同纠纷',
            note: '演示发生主张、救济请求与三类抗辩的跨主体交锋，以及法院采纳态度自动标注。',
            parties: ['甲', '乙'],
            facts: [
              { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '货款', event: '履行期届满后', cnCategory: '请求权', remedy: '请求支付剩余货款10万元', courtView: '支持', section: '原告诉称', note: '甲主张已依约交货' },
              { id: 'F2', holder: '甲', counterparty: '乙', kind: 'remedyClaim', matter: '违约金', event: '履行期届满后', cnCategory: '救济请求', remedy: '请求支付逾期付款违约金', courtView: '部分支持', section: '原告诉称', note: '法院酌情调减违约金计算标准' },
              { id: 'F3', holder: '乙', counterparty: '甲', kind: 'barDef', matter: '货款', event: '履行期届满后', cnCategory: '先履行抗辩权', remedy: '在甲交付检验合格单据前拒绝付款', courtView: '不支持', section: '被告辩称', note: '法院认为交付单据非对待给付主给付义务' },
              { id: 'F4', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '货款', event: '履行期届满后', cnCategory: '权利消灭抗辩', remedy: '主张已转账清偿4万元', courtView: '支持', section: '被告辩称', note: '银行转账凭证被法院采信' },
              { id: 'F5', holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '货物交付', event: '履行期届满后', cnCategory: '事实否认', remedy: '否认收到第二批货物', courtView: '不支持', section: '被告辩称' },
              { id: 'F6', holder: '甲', counterparty: '乙', kind: 'rebuttal', matter: '货款', event: '履行期届满后', cnCategory: '再抗辩', remedy: '', courtView: '', section: '原告质证意见', note: '针对乙的先履行抗辩：甲主张双方一贯交易习惯为款到后三日内交单，单据不影响货款给付义务届期' },
            ],
            events: [],
          },
          {
            id: 'demo-main-backup', title: '借款清偿与主备位抗辩示例（含解除救济变迁）', source: '内置示例', causeOfAction: '民间借贷纠纷',
            legalDates: { contractDate: '2023-03-01', factDate: '2023-03-01', filingDate: '2025-05-10', judgmentDate: '2025-09-01' },
            note: '演示主位/备位抗辩通过「法律阶段/主备位(event)」分栏后互不冲突，以及形成行为引起的救济转化。',
            parties: ['甲', '乙'],
            facts: [
              { id: 'F1', holder: '甲', counterparty: '乙', kind: 'occurAssert', matter: '借款', event: '', cnCategory: '请求权', remedy: '请求偿还借款本金20万元', section: '原告诉称' },
              { id: 'F2', holder: '乙', counterparty: '甲', kind: 'denyFact', matter: '借款', event: '主位抗辩', priority: '主位', cnCategory: '事实否认', remedy: '否认收到其中5万元现金交付', section: '被告辩称', note: '与 F3 处于不同主备位层级，不报冲突' },
              { id: 'F3', holder: '乙', counterparty: '甲', kind: 'extinctDef', matter: '借款', event: '备位抗辩', priority: '备位', modality: '假设性备位', cnCategory: '权利消灭抗辩', remedy: '备位主张即便借款成立，其中5万元亦已清偿', section: '被告辩称' },
              { id: 'F4', holder: '乙', counterparty: '甲', kind: 'barDef', matter: '借款', event: '', cnCategory: '诉讼时效抗辩', remedy: '主张债权已超过三年诉讼时效', section: '被告辩称' },
              { id: 'F5', holder: '甲', counterparty: '乙', kind: 'rebuttal', matter: '诉讼时效', event: '', cnCategory: '再抗辩', remedy: '', section: '原告回应', note: '针对时效抗辩：主张乙曾于2025年书面承诺还款，构成诉讼时效中断（民法典第195条）' },
            ],
            events: [
              { id: 'E1', time: '2025-06-01', actor: '乙', counterparty: '甲', trigger: '乙向甲发送部分还款承诺函并承诺分期清偿', matter: '诉讼时效', beforeKind: 'barDef', afterKind: 'rebuttal', remedy: '诉讼时效中断并重新计算（第195条）' },
            ],
          },
        ]
      }

      function loadLibrary() {
        try {
          const raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY)
          if (raw) {
            const data = JSON.parse(raw)
            if (data && Array.isArray(data.cases) && data.cases.length) {
              const cases = data.cases.map(function (c) { return normalizeStoredCase(c) })
              return { activeId: cases.some(function (c) { return c.id === data.activeId }) ? data.activeId : cases[0].id, cases: cases }
            }
          }
          const legacy = window.localStorage && window.localStorage.getItem(LEGACY_KEY)
          if (legacy) {
            const old = JSON.parse(legacy)
            if (old && Array.isArray(old.facts)) {
              const c = normalizeStoredCase({ id: 'legacy-case', title: old.title, facts: old.facts }, '我保存的案例')
              return { activeId: c.id, cases: [c].concat(DEMO_CASES().map(function (x) { return normalizeStoredCase(x) })) }
            }
          }
        } catch (err) { /* storage is optional */ }
        const demos = DEMO_CASES().map(function (x) { return normalizeStoredCase(x) })
        return { activeId: demos[0].id, cases: demos }
      }

      const CSS = `
.cd-root { --cd-ink:#e8eefc; --cd-muted:#8ea5c8; --cd-line:rgba(145,170,210,.22); --cd-card:rgba(17,27,48,.82); color:var(--cd-ink); background:radial-gradient(1200px 600px at 15% -10%,rgba(74,112,170,.28),transparent 60%),linear-gradient(180deg,#0c1322,#101a2e 40%,#0b1220); flex:1 1 0; height:100%; min-height:0; overflow:hidden; box-sizing:border-box; padding:0; font-family:Inter,"Segoe UI","Microsoft YaHei",sans-serif; font-size:14px; }
.cd-shell { display:grid; grid-template-columns:clamp(430px,29vw,500px) minmax(0,1fr); height:100%; min-height:0; }
.cd-rail { min-width:0; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; padding:20px 22px 40px; border-right:1px solid var(--cd-line); background:linear-gradient(180deg,rgba(7,13,24,.88),rgba(10,18,34,.64)); }
.cd-rail .cd-card { background:transparent; border:0; box-shadow:none; padding:0; margin-bottom:18px; }
.cd-rail .cd-merge-grid { grid-template-columns:1fr; gap:18px; }
.cd-rail .cd-grid3 { grid-template-columns:1fr 1fr; gap:0 14px; }
.cd-rail .cd-case-list { max-height:260px; }
.cd-rail .cd-subpanel { background:rgba(8,15,28,.42); padding:14px; }
.cd-rail .cd-subhead { align-items:flex-start; }
.cd-rail .cd-label { font-size:12px; margin-top:11px; }
.cd-brand { margin-bottom:14px; }
.cd-brand-title { margin:0 0 6px; font-size:20px; line-height:1.2; font-weight:700; }
.cd-brand-title span { color:#8fb8ea; }
.cd-brand-sub { margin:0; color:var(--cd-muted); font-size:11.5px; line-height:1.6; }
.cd-stage { min-width:0; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; padding:26px 30px 50px; }
.cd-relation-form .cd-subhead { margin-bottom:4px; }
.cd-relation-form .cd-input-area { min-height:72px; }
.cd-form-actions { margin-top:12px; }
.cd-form-actions .cd-btn { width:100%; padding:10px 12px; }
.cd-stage-head { display:flex; justify-content:space-between; gap:20px; align-items:flex-start; margin-bottom:4px; }
.cd-saved { white-space:nowrap; padding-top:10px; }
.cd-intro-grid { display:grid; grid-template-columns:minmax(0,.95fr) minmax(0,1.35fr); gap:14px; align-items:start; }
.cd-lower-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:14px; align-items:start; }
.cd-doc-meta { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
.cd-doc-meta span { border:1px solid var(--cd-line); border-radius:999px; padding:3px 8px; background:rgba(111,151,204,.1); color:#c8d8ee; font-size:10px; }
.cd-doc-role { margin:6px 0; color:#d9c18a; font-size:11px; line-height:1.6; }
.cd-doc-warn { margin:6px 0; padding:7px 9px; border:1px solid rgba(239,201,110,.3); border-radius:7px; background:rgba(239,201,110,.08); color:#e8d09d; font-size:11px; line-height:1.6; }
.cd-unmatched { margin-top:8px; }
.cd-unmatched summary { cursor:pointer; color:#9fc9f5; font-size:11px; }
.cd-snippet { display:block; width:100%; margin-top:6px; padding:7px 9px; text-align:left; cursor:pointer; border:1px solid var(--cd-line); border-radius:7px; background:rgba(8,15,28,.42); color:#b9cbe5; font:inherit; font-size:11px; line-height:1.55; }
.cd-snippet:hover { border-color:#c7a35e; color:#f0dfb8; }
.cd-doc-preview { box-sizing:border-box; width:100%; margin-top:10px; min-height:130px; resize:vertical; overflow:auto; padding:10px; border:1px solid var(--cd-line); border-radius:8px; background:rgba(4,9,18,.54); color:#c9d8ed; font-family:ui-monospace,Consolas,monospace; font-size:11px; line-height:1.65; outline:none; }
.cd-doc-empty .cd-toolbar-row { justify-content:center; }
.cd-input-area { resize:vertical; min-height:64px; line-height:1.55; }
.cd-no-bill { display:inline-block; margin-bottom:14px; }
.cd-wrap { max-width:1440px; margin:0 auto; }
.cd-hero { display:flex; justify-content:space-between; gap:20px; align-items:flex-start; margin-bottom:18px; }
.cd-kicker { color:#c39a55; letter-spacing:.16em; font-size:11px; text-transform:uppercase; margin-bottom:6px; }
.cd-title { font-size:30px; line-height:1.15; margin:0 0 8px; font-weight:700; }
.cd-title span { color:#8fb8ea; }
.cd-sub { margin:0; color:var(--cd-muted); max-width:840px; line-height:1.65; }
.cd-no-bill { border:1px solid rgba(123,211,247,.28); background:rgba(63,118,169,.18); color:#b6def7; border-radius:999px; padding:8px 13px; font-size:12px; white-space:nowrap; }
.cd-no-bill i { display:inline-block; width:7px; height:7px; border-radius:50%; background:#55d68c; margin-right:7px; }
.cd-metrics { display:grid; grid-template-columns:repeat(5,1fr); gap:12px; margin:16px 0; }
.cd-metric { background:var(--cd-card); border:1px solid var(--cd-line); border-radius:12px; padding:12px 14px; display:flex; flex-direction:column; gap:5px; }
.cd-metric span { color:var(--cd-muted); font-size:12px; }
.cd-metric strong { font-size:24px; line-height:1; }
.cd-metric.is-danger strong { color:#ff978d; } .cd-metric.is-warn strong { color:#efc96e; } .cd-metric.is-ok strong { color:#85dfae; }
.cd-card { background:var(--cd-card); border:1px solid var(--cd-line); border-radius:14px; padding:16px; margin-bottom:14px; box-shadow:0 14px 36px rgba(0,0,0,.18); }
.cd-matrix-focus { border-color:rgba(201,162,91,.55); background:linear-gradient(180deg,rgba(23,36,63,.94),rgba(15,25,45,.88)); box-shadow:0 0 0 1px rgba(201,162,91,.16),0 22px 50px rgba(0,0,0,.28); }
.cd-matrix-focus .cd-panel-title { color:#f3dfb4; }
.cd-panel-head { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:12px; }
.cd-panel-title { margin:0; font-size:15px; font-weight:650; }
.cd-mini { color:var(--cd-muted); font-size:11px; line-height:1.5; }
.cd-label { display:block; color:#b8c7de; font-size:12px; margin:10px 0 5px; }
.cd-input,.cd-select { box-sizing:border-box; width:100%; background:rgba(7,13,24,.6); border:1px solid var(--cd-line); color:var(--cd-ink); border-radius:8px; padding:9px 10px; font:inherit; outline:none; }
.cd-input:focus,.cd-select:focus { border-color:#6ea7e8; box-shadow:0 0 0 2px rgba(110,167,232,.16); }
.cd-grid2 { display:grid; grid-template-columns:1fr 1fr; gap:0 12px; }
.cd-grid3 { display:grid; grid-template-columns:1fr 1fr 1fr; gap:0 10px; }
.cd-merge-grid { display:grid; grid-template-columns:minmax(0,.95fr) minmax(0,1.25fr); gap:14px; align-items:start; }
.cd-subpanel { border:1px solid var(--cd-line); border-radius:10px; padding:12px; background:rgba(8,15,28,.25); }
.cd-subhead { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px; }
.cd-subtitle { margin:0; font-size:13px; font-weight:650; color:#dce9fb; }
.cd-compare-section + .cd-compare-section { margin-top:14px; padding-top:14px; border-top:1px dashed var(--cd-line); }
.cd-compare-section .cd-subtitle { margin-bottom:8px; }
.cd-btn { cursor:pointer; border:1px solid transparent; border-radius:8px; padding:9px 12px; font:inherit; font-size:13px; background:#e9eefb; color:#14213a; font-weight:600; }
.cd-btn:hover { filter:brightness(1.06); }
.cd-btn:disabled { opacity:.45; cursor:not-allowed; filter:none; }
.cd-btn-primary { background:linear-gradient(135deg,#f1d59b,#c9a25b); color:#211607; }
.cd-btn-ghost { background:rgba(117,157,210,.12); color:#dbe8fb; border-color:var(--cd-line); font-weight:500; }
.cd-btn-sm { padding:4px 8px; font-size:11px; border-radius:6px; }
.cd-linkbtn { cursor:pointer; border:none; background:none; color:#9fc9f5; padding:2px 0; font:inherit; font-size:12px; text-decoration:underline; text-underline-offset:3px; }
.cd-toolbar-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:10px; }
.cd-filebtn { display:inline-flex; align-items:center; gap:6px; }
.cd-stack { display:flex; flex-direction:column; gap:8px; }
.cd-presets { display:flex; gap:8px; flex-wrap:wrap; margin-top:10px; }
.cd-preset { cursor:pointer; padding:7px 10px; border-radius:7px; border:1px solid var(--cd-line); background:rgba(125,165,215,.1); color:#d5e3f7; font:inherit; font-size:12px; }
.cd-case-list { display:flex; flex-direction:column; gap:7px; margin-top:12px; max-height:300px; overflow:auto; }
.cd-case-item { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:10px 12px; border:1px solid var(--cd-line); border-radius:9px; background:rgba(8,15,28,.38); }
.cd-case-item.is-active { border-color:#c7a35e; background:rgba(199,163,94,.1); }
.cd-case-main { min-width:0; cursor:pointer; text-align:left; border:none; background:none; color:inherit; font:inherit; padding:0; }
.cd-case-title { font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.cd-case-meta { color:var(--cd-muted); font-size:11px; margin-top:3px; }
.cd-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.25fr); gap:14px; align-items:start; }
.cd-status { margin-top:12px; padding:9px 11px; border-radius:8px; background:rgba(106,153,220,.12); border:1px solid rgba(106,153,220,.24); color:#c1d9f8; font-size:12px; line-height:1.6; }
.cd-error { background:rgba(255,120,110,.12); border-color:rgba(255,120,110,.35); color:#ffd6d2; }
.cd-facts { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; max-height:370px; overflow:auto; }
.cd-fact { border:1px solid var(--cd-line); border-radius:9px; padding:10px; background:rgba(7,13,24,.35); }
.cd-fact-top { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.cd-fid { font-family:ui-monospace,Consolas,monospace; color:#c5a76b; font-size:11px; }
.cd-fact-holder { color:#dce9fb; font-size:12px; }
.cd-fact-matter { margin:6px 0 3px; color:var(--cd-ink); line-height:1.55; }
.cd-fact-sub { color:var(--cd-muted); font-size:11px; line-height:1.55; }
.cd-kind-pill { cursor:pointer; border:1px solid rgba(166,196,236,.3); border-radius:999px; background:rgba(126,171,231,.14); color:#cfe2fb; padding:3px 8px; font-size:11px; }
.cd-kind-pill.is-second { background:rgba(200,164,96,.15); border-color:rgba(200,164,96,.38); color:#edd9ad; }
.cd-iconbtn { cursor:pointer; margin-left:auto; border:none; background:none; color:#8ea5c8; font-size:16px; line-height:1; }
.cd-iconbtn:hover { color:#ff9e96; }
.cd-empty { color:var(--cd-muted); font-size:12px; padding:14px; text-align:center; border:1px dashed var(--cd-line); border-radius:9px; line-height:1.7; }
.cd-matrix-scroll { overflow:auto; }
.cd-mrow { display:grid; grid-template-columns:170px repeat(8,minmax(74px,1fr)); gap:6px; align-items:stretch; min-width:860px; }
.cd-mhead { margin-bottom:6px; }
.cd-mheadcell,.cd-mlabel { background:rgba(86,126,184,.16); border-radius:7px; padding:7px 5px; text-align:center; }
.cd-mheadcell { display:flex; flex-direction:column; gap:2px; }
.cd-zh { font-size:12px; } .cd-en { font-size:9px; color:var(--cd-muted); }
.cd-mheadcell.is-second { background:rgba(166,132,66,.15); }
.cd-party { display:flex; flex-direction:column; justify-content:center; padding:6px 8px; background:rgba(8,15,28,.45); border-radius:7px; overflow-wrap:anywhere; }
.cd-party small { color:var(--cd-muted); margin-top:2px; }
.cd-cell { min-height:62px; cursor:pointer; border:1px solid var(--cd-line); border-radius:7px; background:rgba(9,16,29,.34); padding:6px; display:flex; flex-direction:column; gap:4px; align-items:flex-start; color:inherit; font:inherit; }
.cd-cell.has-explicit { border-color:rgba(242,198,109,.45); background:rgba(242,198,109,.08); }
.cd-cell.has-derived { border-color:rgba(123,211,247,.35); }
.cd-cell.is-selected { outline:2px solid #91bff0; outline-offset:1px; }
.cd-chip { font-size:9px; padding:2px 5px; border-radius:4px; background:rgba(242,198,109,.18); color:#ecd19a; }
.cd-chip-de { background:rgba(123,211,247,.15); color:#b9e0f8; }
.cd-dash { color:#4f6482; }
.cd-selected { margin-top:12px; border:1px solid var(--cd-line); border-radius:10px; padding:12px; background:rgba(8,15,28,.4); }
.cd-selected-empty { color:var(--cd-muted); font-size:12px; line-height:1.65; }
.cd-selected-kicker { color:#c8a45e; font-size:10px; letter-spacing:.12em; margin-bottom:6px; }
.cd-selected-title { font-size:16px; margin-bottom:6px; }
.cd-selected-title small { color:var(--cd-muted); font-size:11px; }
.cd-selected-row { margin-top:7px; color:#c7d5e9; font-size:12px; line-height:1.6; }
.cd-guide-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px; }
.cd-guide-box { border:1px solid var(--cd-line); border-radius:8px; padding:10px; background:rgba(65,95,140,.1); }
.cd-guide-title { font-weight:600; margin-bottom:6px; font-size:12px; }
.cd-guide-standard,.cd-caution,.cd-guide-empty { font-size:11px; color:var(--cd-muted); line-height:1.65; }
.cd-caution { color:#e8c986; margin-top:6px; }
.cd-why-list { display:flex; flex-direction:column; gap:5px; margin:6px 0; }
.cd-why-item { font-size:11px; line-height:1.65; color:#c6d6ea; }
.cd-needs { margin:0; padding-left:18px; color:#c6d6ea; font-size:11px; line-height:1.7; }
.cd-matter { border:1px solid var(--cd-line); border-radius:9px; padding:10px; margin-bottom:8px; background:rgba(8,15,28,.35); }
.cd-matter.is-conflict { border-color:rgba(255,120,110,.4); }
.cd-matter.is-warning { border-color:rgba(239,201,110,.4); }
.cd-matter-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:6px; }
.cd-matter-title { font-size:12px; line-height:1.55; } .cd-matter-title b { color:var(--cd-muted); margin-right:4px; }
.cd-badge { white-space:nowrap; font-size:10px; border-radius:999px; padding:3px 8px; background:rgba(123,211,247,.14); color:#b9e0f8; }
.cd-badge-conflict { background:rgba(255,120,110,.16); color:#ffb4ad; }
.cd-badge-warning { background:rgba(239,201,110,.16); color:#efd293; }
.cd-badge-consistent { background:rgba(85,214,140,.15); color:#93e3b7; }
.cd-side { border-top:1px dashed var(--cd-line); padding:6px 0; font-size:11px; line-height:1.65; color:#b9cbe5; }
.cd-side-title { color:#dbe8fb; } .cd-side-row b { color:var(--cd-muted); font-weight:500; }
.cd-tag { display:inline-block; margin:2px 3px 0 0; padding:2px 6px; border-radius:4px; background:rgba(242,198,109,.14); color:#ebd19a; font-size:10px; }
.cd-tag-derived { background:rgba(123,211,247,.13); color:#b9e0f8; }
.cd-issue { margin-top:5px; padding:6px 8px; border-radius:6px; font-size:11px; line-height:1.6; background:rgba(239,201,110,.1); color:#e8d09d; }
.cd-issue.error { background:rgba(255,120,110,.12); color:#ffc4be; }
.cd-export-actions { display:flex; gap:8px; flex-wrap:wrap; margin:10px 0; }
.cd-memo-details summary { cursor:pointer; color:#9fc9f5; font-size:12px; }
.cd-memo { white-space:pre-wrap; overflow:auto; max-height:320px; margin:10px 0 0; padding:12px; border-radius:8px; background:rgba(4,9,18,.6); border:1px solid var(--cd-line); color:#cbd9ec; font-size:11px; line-height:1.65; }
.cd-footer { color:#7990b4; font-size:11px; margin-top:18px; display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; }
.cd-event { border:1px solid var(--cd-line); border-radius:8px; padding:8px 10px; margin-top:7px; background:rgba(8,15,28,.35); font-size:11px; line-height:1.65; color:#bed0e8; }
.cd-event b { color:#e8d09d; }
.cd-tags { display:flex; flex-wrap:wrap; gap:5px; margin-top:8px; }
.cd-party-chip { display:inline-flex; align-items:center; gap:5px; border:1px solid var(--cd-line); border-radius:999px; padding:3px 8px; font-size:11px; color:#d7e5f8; background:rgba(111,151,204,.1); }
.cd-party-chip button { border:none; background:none; color:#93a9c6; cursor:pointer; padding:0; }
.cd-trans { border-top:1px dashed var(--cd-line); padding:8px 0; font-size:11px; line-height:1.65; color:#c3d3e8; }
.cd-trans b { color:#e8d09d; } .cd-trans small { color:var(--cd-muted); display:block; margin-top:3px; }
@media (max-width:1180px) { .cd-shell { grid-template-columns:1fr; height:auto; min-height:0; } .cd-root { overflow-y:auto; } .cd-rail { overflow:visible; border-right:0; border-bottom:1px solid var(--cd-line); } .cd-stage { overflow:visible; } .cd-intro-grid,.cd-lower-grid { grid-template-columns:1fr; } .cd-metrics { grid-template-columns:repeat(3,1fr); } }
@media (max-width:760px) { .cd-stage { padding:16px 12px 45px; } .cd-rail { padding:14px 12px 20px; } .cd-stage-head { flex-direction:column; gap:4px; } .cd-metrics { grid-template-columns:1fr 1fr; } .cd-grid2,.cd-grid3,.cd-guide-grid { grid-template-columns:1fr; } .cd-title { font-size:24px; } }
`
      // v2 追加样式（标签页 / 进度 / 表格 / 评测 / 待确认队列 / PDF 预览）
      const CSS_EXTRA = `
.cd-metrics-6 { grid-template-columns:repeat(6,1fr); }
.cd-tabs { display:flex; gap:8px; flex-wrap:wrap; margin:16px 0 14px; border-bottom:1px solid var(--cd-line); padding-bottom:10px; }
.cd-tab { cursor:pointer; border:1px solid var(--cd-line); background:rgba(117,157,210,.08); color:#c9d9ef; border-radius:999px; padding:8px 14px; font:inherit; font-size:12px; }
.cd-tab.is-active { background:linear-gradient(135deg,#f1d59b,#c9a25b); color:#211607; border-color:transparent; font-weight:650; }
.cd-progress { margin-top:10px; border:1px solid var(--cd-line); border-radius:8px; padding:9px 11px; background:rgba(8,15,28,.4); font-size:11px; color:#c7d5e9; line-height:1.6; }
.cd-progress-bar { height:6px; border-radius:999px; background:rgba(110,167,232,.18); overflow:hidden; margin-bottom:6px; }
.cd-progress-bar i { display:block; height:100%; background:linear-gradient(90deg,#6ea7e8,#f1d59b); border-radius:999px; }
.cd-check { display:inline-flex; align-items:center; gap:6px; color:#c7d5e9; font-size:12px; cursor:pointer; margin:8px 12px 0 0; }
.cd-check input { accent-color:#c9a25b; }
.cd-badge-ok { background:rgba(85,214,140,.15); color:#93e3b7; }
.cd-badge-warn { background:rgba(239,201,110,.16); color:#efd293; }
.cd-badge-muted { background:rgba(145,170,210,.12); color:#9fb4d2; }
.cd-obl-list { display:flex; flex-direction:column; gap:8px; }
.cd-obl-item { border:1px solid var(--cd-line); border-radius:9px; padding:10px; background:rgba(7,13,24,.35); }
.cd-table { width:100%; border-collapse:collapse; font-size:11px; line-height:1.55; }
.cd-table th, .cd-table td { border:1px solid var(--cd-line); padding:6px 7px; text-align:left; vertical-align:top; }
.cd-table th { background:rgba(86,126,184,.16); color:#dbe8fb; font-weight:600; white-space:nowrap; }
.cd-table-wrap { overflow:auto; margin-top:8px; }
.cd-kv { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; margin:8px 0; }
.cd-kv-item { border:1px solid var(--cd-line); border-radius:8px; padding:8px 10px; background:rgba(8,15,28,.35); }
.cd-kv-item b { display:block; font-size:17px; color:#f0dfb8; }
.cd-kv-item span { color:var(--cd-muted); font-size:11px; }
.cd-norm-item { border:1px solid var(--cd-line); border-radius:8px; padding:9px 10px; margin-top:7px; background:rgba(8,15,28,.35); font-size:11px; line-height:1.65; }
.cd-norm-title { font-size:12px; color:#e8d09d; font-weight:600; }
.cd-pdf-frame { width:100%; height:460px; margin-top:8px; border:1px solid var(--cd-line); border-radius:8px; background:#0a1120; }
.cd-eval-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; align-items:start; }
.cd-review-item { border:1px solid rgba(239,201,110,.35); border-radius:9px; padding:10px; background:rgba(239,201,110,.06); margin-bottom:8px; }
.cd-issue-list { margin:8px 0 0; padding-left:18px; color:#e8d09d; font-size:11px; line-height:1.7; }
@media (max-width:1180px) { .cd-metrics-6 { grid-template-columns:repeat(3,1fr); } }
@media (max-width:760px) { .cd-metrics-6 { grid-template-columns:1fr 1fr; } .cd-eval-grid, .cd-kv { grid-template-columns:1fr; } }
`

      function Metric(props) {
        return h('div', { className: 'cd-metric ' + (props.tone || ''), 'data-testid': props.testid || undefined },
          h('span', null, props.label),
          h('strong', null, props.value))
      }

      function ClaimDefenseWorkbench() {
        // ---------- 全部 hooks 无条件顶层声明（顺序稳定） ----------
        const [library, setLibrary] = useState(loadLibrary)
        const [message, setMessage] = useState('已载入本地案例库（v2）。本地规则建模、上传识别与 Excel 导出都在浏览器本地完成、0 token；「深度解析」为按需选项，需在 DSH 客户端内由深度解析卡片手动触发，调用前会显示当前模式与模型。')
        const [busy, setBusy] = useState(false)
        const [savedAt, setSavedAt] = useState('')
        const [viewTab, setViewTab] = useState('matrix')
        const [selected, setSelected] = useState(null)
        const [holder, setHolder] = useState('甲')
        const [counterparty, setCounterparty] = useState('乙')
        const [kind, setKind] = useState('occurAssert')
        const [matter, setMatter] = useState('')
        const [factEvent, setFactEvent] = useState('')
        const [priority, setPriority] = useState('')
        const [remedy, setRemedy] = useState('')
        const [cnCategory, setCnCategory] = useState('')
        const [note, setNote] = useState('')
        const [courtView, setCourtView] = useState('')
        const [pairHolder, setPairHolder] = useState('甲')
        const [pairOther, setPairOther] = useState('乙')
        const [newParty, setNewParty] = useState('')
        const [eventForm, setEventForm] = useState({ time: '', actor: '甲', counterparty: '乙', trigger: '', matter: '', beforeKind: '', afterKind: '', remedy: '', note: '' })
        // 文书预览（PDF iframe）
        const [previewOpen, setPreviewOpen] = useState(false)
        const [previewPage, setPreviewPage] = useState(1)
        // 深度解析设置与运行状态
        const [deep, setDeep] = useState(DEFAULT_DEEP)
        const [apiInfo, setApiInfo] = useState({ checked: false, ok: false, error: '' })
        const [llmInfo, setLlmInfo] = useState(null)
        const [ocrCheck, setOcrCheck] = useState(null)
        const [run, setRun] = useState(null)
        const [audits, setAudits] = useState({})
        // 义务账本 / 诉请编辑
        const [oblDraft, setOblDraft] = useState(blankOblDraft)
        const [oblEditId, setOblEditId] = useState('')
        const [claimDraft, setClaimDraft] = useState(blankClaimDraft)
        // 要件检视与法条检索
        const [normQuery, setNormQuery] = useState('')
        const [normDates, setNormDates] = useState({ factDate: '', filingDate: '', judgmentDate: '' })
        const [normResults, setNormResults] = useState(null)
        // 评测工作台
        const [gold, setGold] = useState({ name: '', cases: [] })
        const [predImport, setPredImport] = useState({ name: '', cases: [] })
        const [predSource, setPredSource] = useState('library')
        const [evalReport, setEvalReport] = useState(null)
        const [annotA, setAnnotA] = useState({ name: '', cases: [] })
        const [annotB, setAnnotB] = useState({ name: '', cases: [] })
        const [kappaReport, setKappaReport] = useState(null)
        const [splitInfo, setSplitInfo] = useState(null)
        const [subN, setSubN] = useState('30')
        const [subInfo, setSubInfo] = useState(null)

        const active = library.cases.find(function (c) { return c.id === library.activeId }) || library.cases[0] || null
        const analysis = useMemo(function () {
          if (!active) return null
          try { return CORE.analyzeCase(active) } catch (err) { return { error: err && err.message ? err.message : String(err) } }
        }, [active])
        const caseSummaries = useMemo(function () {
          return library.cases.map(function (c) {
            try {
              const a = CORE.analyzeCase(c)
              return { id: c.id, ok: true, stats: a.stats }
            } catch (err) { return { id: c.id, ok: false, error: err && err.message ? err.message : String(err) } }
          })
        }, [library.cases])

        // 本地持久化：配额溢出时退回精简副本（去掉原文）并提示导出 JSON 备份
        useEffect(function () {
          try {
            window.localStorage && window.localStorage.setItem(STORAGE_KEY, JSON.stringify(library))
            const d = new Date()
            setSavedAt(pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()))
          } catch (err) {
            try {
              const slim = { activeId: library.activeId, cases: library.cases.map(function (c) { return Object.assign({}, c, { documentText: '', pageRanges: [] }) }) }
              window.localStorage && window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slim))
              if (!storageQuotaWarned) {
                storageQuotaWarned = true
                setMessage('本地存储空间不足：含文书原文的完整案例库未能全部写入浏览器 localStorage（案例、条目与解析结果已保存）。请用左侧「导出案例库备份 JSON」保存含原文的完整备份；下次可再导入恢复。')
              }
            } catch (err2) { /* storage is optional */ }
          }
        }, [library])

        useEffect(function () {
          setSelected(null)
          setPreviewOpen(false)
          setPreviewPage(1)
          setOblEditId('')
          setOblDraft(blankOblDraft())
          setClaimDraft(blankClaimDraft())
          if (!active) return
          const ps = Array.isArray(active.parties) && active.parties.length >= 2 ? active.parties : ['甲', '乙']
          setPairHolder(ps[0]); setPairOther(ps[1]); setHolder(ps[0]); setCounterparty(ps[1])
          setEventForm(function (prev) { return Object.assign({}, prev, { actor: ps[0], counterparty: ps[1] }) })
        }, [active && active.id])

        // 启动时探测本机插件后端（设置 / 宿主模型列表）
        useEffect(function () {
          bootstrapBackend()
        }, [])

        const parties = active && Array.isArray(active.parties) && active.parties.length >= 2 ? active.parties : ['甲', '乙']
        const safeHolder = parties.indexOf(holder) >= 0 ? holder : parties[0]
        const others = parties.filter(function (p) { return p !== safeHolder })
        const safeCounterparty = others.indexOf(counterparty) >= 0 ? counterparty : others[0]
        const pairOthers = parties.filter(function (p) { return p !== pairHolder })
        const safePairHolder = parties.indexOf(pairHolder) >= 0 ? pairHolder : parties[0]
        const safePairOther = pairOthers.indexOf(pairOther) >= 0 ? pairOther : pairOthers[0]
        const safeActor = parties.indexOf(eventForm.actor) >= 0 ? eventForm.actor : parties[0]
        const eventOthers = parties.filter(function (p) { return p !== safeActor })
        const safeEventCp = eventOthers.indexOf(eventForm.counterparty) >= 0 ? eventForm.counterparty : eventOthers[0]
        // 义务/诉请草稿的合法主体回退
        const oblDebtor = parties.indexOf(oblDraft.debtor) >= 0 ? oblDraft.debtor : parties[0]
        const oblCreditorCands = parties.filter(function (p) { return p !== oblDebtor })
        const oblCreditor = oblCreditorCands.indexOf(oblDraft.creditor) >= 0 ? oblDraft.creditor : oblCreditorCands[0]
        const claimClaimant = parties.indexOf(claimDraft.claimant) >= 0 ? claimDraft.claimant : parties[0]
        const claimOthers = parties.filter(function (p) { return p !== claimClaimant })
        const claimRespondent = claimOthers.indexOf(claimDraft.respondent) >= 0 ? claimDraft.respondent : claimOthers[0]
        const stats = analysis && !analysis.error ? analysis.stats : null
        const draftConcept = CONCEPTS[kind]
        const pendingList = active && Array.isArray(active.pendingReview) ? active.pendingReview : []
        const running = !!(run && run.running)

        function applyPatch(patch, okMessage) {
          if (!active) return false
          const changes = typeof patch === 'function' ? patch(active) : patch
          const candidate = Object.assign({}, active, changes)
          try { CORE.analyzeCase(candidate) } catch (err) {
            setMessage('未保存：' + (err && err.message ? err.message : String(err)))
            return false
          }
          setLibrary(function (prev) {
            return Object.assign({}, prev, { cases: prev.cases.map(function (c) { return c.id === active.id ? candidate : c }) })
          })
          if (okMessage) setMessage(okMessage)
          return true
        }
        function commitCase(candidate, okMessage) {
          try { CORE.analyzeCase(candidate) } catch (err) {
            setMessage('未保存：' + (err && err.message ? err.message : String(err)))
            return false
          }
          setLibrary(function (prev) {
            return Object.assign({}, prev, { cases: prev.cases.map(function (c) { return c.id === candidate.id ? candidate : c }) })
          })
          if (okMessage) setMessage(okMessage)
          return true
        }

        function changeTitle(e) { applyPatch({ title: e.target.value }) }

        function addCase() {
          const c = normalizeStoredCase(blankCase(library.cases.length + 1))
          setLibrary(function (prev) { return { activeId: c.id, cases: prev.cases.concat([c]) } })
          setMessage('已新建案例。可上传文书或手动添加攻防主张、义务与诉请。')
        }
        function selectCase(id) { setLibrary(function (prev) { return Object.assign({}, prev, { activeId: id }) }) }
        function removeCase(id) {
          setLibrary(function (prev) {
            const remaining = prev.cases.filter(function (c) { return c.id !== id })
            if (!remaining.length) { const b = normalizeStoredCase(blankCase(1)); return { cases: [b], activeId: b.id } }
            return { cases: remaining, activeId: prev.activeId === id ? remaining[0].id : prev.activeId }
          })
          setMessage('已删除案例。')
        }

        function addParty() {
          const name = cleanText(newParty)
          if (!name) { setMessage('请先填写主体名称。'); return }
          if (parties.indexOf(name) >= 0) { setMessage('主体名称已存在。'); return }
          if (applyPatch({ parties: parties.concat([name]) }, '已添加主体「' + name + '」。')) setNewParty('')
        }
        function removeParty(party) {
          if (parties.length <= 2) { setMessage('至少保留两个主体。'); return }
          const used = (active.facts || []).some(function (f) { return f.holder === party || f.counterparty === party || f.to === party }) ||
            (active.events || []).some(function (e) { return e.actor === party || e.counterparty === party }) ||
            (active.obligations || []).some(function (o) { return o.debtor === party || o.creditor === party }) ||
            (active.claims || []).some(function (c) { return c.claimant === party || c.respondent === party })
          if (used) { setMessage('主体「' + party + '」已被事实、事件、义务或诉请引用，请先删除相关条目。'); return }
          applyPatch({ parties: parties.filter(function (p) { return p !== party }) }, '已移除主体「' + party + '」。')
        }

        async function handleDocumentFiles(e) {
          const files = e && e.target && e.target.files ? Array.from(e.target.files) : []
          if (e && e.target) e.target.value = ''
          if (!files.length) return
          setBusy(true)
          setMessage('正在本地读取 ' + files.length + ' 个文件…' + (deep.useOcr ? '已开启 OCR：扫描版 PDF 页面将交由本机 OCR 服务识别。' : '不调用模型、不上传文件。'))
          const added = []
          const errors = []
          const notes = []
          const usedIds = new Set(library.cases.map(function (c) { return c.id }))
          let count = 0
          for (const file of files) {
            try {
              const ext = (file.name.split('.').pop() || '').toLowerCase()
              if (ext === 'json') {
                const text = await file.text()
                const parsed = JSON.parse(text)
                const list = corpusFromJson(parsed)
                if (!list.length) throw new Error('JSON 中没有 cases 数组、预测数组或事实数组')
                let imported = 0
                for (const raw of list) {
                  const c = normalizeStoredCase(raw, file.name)
                  if (usedIds.has(c.id)) c.id = makeId('case')
                  usedIds.add(c.id)
                  c.source = c.source || file.name
                  CORE.analyzeCase(c)
                  added.push(c); imported++
                }
                notes.push(file.name + '：JSON 导入 ' + imported + ' 个案例')
                count += imported
                continue
              }
              const read = await readCaseDocumentFile(file, deep.useOcr ? { enableOcr: true, ocrPage: makeOcrPage(deep) } : {})
              const result = extractFromText(read.text, { fileName: file.name, pageRanges: read.pageRanges || [] })
              const facts = result.facts.map(function (f) { return Object.assign({}, f, { auto: true }) })
              const extraction = {
                engine: result.engine, mode: result.mode, chars: result.chars, units: result.units, clauses: result.clauses,
                parties: result.parties, partyRoles: result.partyRoles, partyLegend: result.partyLegend,
                warnings: result.warnings || [], unmatched: result.unmatched, unmatchedTotal: result.unmatchedTotal,
                ocrUsed: !!read.ocrUsed, ocrPages: read.ocrPages || [], layoutWarnings: read.warnings || [],
              }
              const c = normalizeStoredCase({
                id: makeId('case'), title: result.title, source: file.name, parties: result.parties, facts: facts, events: [], claims: [], obligations: [],
                documentText: read.text, documentName: file.name, documentFormat: read.format, documentPages: read.pages || 0,
                pageRanges: read.pageRanges || [], extraction: extraction,
                note: (read.warnings && read.warnings.length ? read.warnings.join('；') + '；' : '') + (result.warnings && result.warnings.length ? result.warnings.join('；') : '本地规则识别初稿，已保存文档原文，请逐条复核。'),
              }, file.name)
              if (read.previewUrl) c.previewUrl = read.previewUrl
              CORE.analyzeCase(c)
              usedIds.add(c.id)
              added.push(c)
              notes.push(file.name + '：原文已存入案例 · ' + read.format + (read.pages ? ' · ' + read.pages + ' 页' : '') + (read.ocrUsed ? ' · OCR ' + ((read.ocrPages || []).length) + ' 页' : '') + ' · ' + result.chars + ' 字 · 规则导入模型 ' + facts.length + ' 条')
              count++
            } catch (err) {
              errors.push(file.name + '：' + (err && err.message ? err.message : String(err)))
            }
          }
          if (added.length) {
            setLibrary(function (prev) {
              const fresh = added.filter(function (c) { return !prev.cases.some(function (x) { return x.id === c.id }) })
              return { cases: prev.cases.concat(fresh), activeId: fresh.length ? fresh[0].id : prev.activeId }
            })
          }
          const parts = ['批量上传完成：新增 ' + added.length + ' 个案例（' + count + ' 个文件解析成功）']
          if (notes.length) parts.push(notes.slice(0, 4).join('；'))
          if (errors.length) parts.push('失败 ' + errors.length + ' 个：' + errors.slice(0, 3).join('；'))
          setMessage(parts.join('。'))
          setBusy(false)
          const deepTargets = added.filter(function (c) { return c.documentText && String(c.documentText).trim() })
          if (deep.autoDeep && deep.mode !== 'local' && deepTargets.length) {
            await runDeepQueue(deepTargets, deep, '自动深度解析')
          }
        }

        function reimportActiveDocument() {
          if (!active) return
          if (!active.documentText) { setMessage('当前案例还没有保存文档原文。请先上传 PDF / DOCX / TXT 等文书。'); return }
          setBusy(true)
          ;(async function () {
            try {
              const read = { text: active.documentText, pageRanges: active.pageRanges || [], warnings: [], ocrUsed: false }
              const result = extractFromText(active.documentText, { fileName: active.documentName || active.title, pageRanges: active.pageRanges || [] })
              const prevFacts = Array.isArray(active.facts) ? active.facts : []
              const manual = prevFacts.filter(function (f) { return !f.auto })
              const auto = result.facts.map(function (f) { return Object.assign({}, f, { auto: true }) })
              const facts = manual.concat(auto).map(function (f, i) { return Object.assign({}, f, { id: 'F' + (i + 1) }) })
              const existingParties = Array.isArray(active.parties) ? active.parties : []
              const keepExisting = manual.length || (active.events || []).length || (active.obligations || []).length || (active.claims || []).length
              const parties = keepExisting
                ? existingParties.concat(result.parties.filter(function (p) { return existingParties.indexOf(p) < 0 }))
                : result.parties.slice()
              const extraction = {
                engine: result.engine, mode: result.mode, chars: result.chars, units: result.units, clauses: result.clauses,
                parties: result.parties, partyRoles: result.partyRoles, partyLegend: result.partyLegend,
                warnings: result.warnings || [], unmatched: result.unmatched, unmatchedTotal: result.unmatchedTotal,
                ocrUsed: !!(active.extraction && active.extraction.ocrUsed), ocrPages: (active.extraction && active.extraction.ocrPages) || [],
              }
              applyPatch({
                parties: parties, facts: facts, extraction: extraction,
                title: (!active.title || /^新案例/.test(active.title)) ? result.title : active.title,
                pendingReview: [], reasoning: null,
                note: result.warnings && result.warnings.length ? result.warnings.join('；') : '本地规则识别初稿，请逐条复核。',
              }, '已重新识别并导入模型：保留手工关系 ' + manual.length + ' 条，重建自动草稿 ' + auto.length + ' 条（待人工确认队列与旧说理报告已清空）。')
            } catch (err) {
              setMessage('重新识别失败：' + (err && err.message ? err.message : String(err)))
            }
            setBusy(false)
          })()
        }

        function useSelectedSourceText() {
          let snippet = ''
          const ta = typeof document !== 'undefined' ? document.getElementById('cd-doc-source') : null
          if (ta && typeof ta.selectionStart === 'number' && ta.selectionEnd > ta.selectionStart) {
            snippet = ta.value.slice(ta.selectionStart, ta.selectionEnd)
          } else if (typeof window !== 'undefined' && window.getSelection) {
            snippet = window.getSelection().toString()
          }
          snippet = cleanText(snippet)
          if (!snippet) { setMessage('请先在「文书原文」框中选中一段文字。'); return }
          setMatter(snippet.slice(0, 600))
          setMessage('已把选中的原文放入「争点事项」输入框，建议将同一请求的双方统一为同一事项标签（如“货款”）后添加。')
        }

        function changePriority(v) {
          setPriority(v)
          if (v === '备位' && !cleanText(factEvent)) setFactEvent('备位抗辩')
        }

        function addFact(e) {
          if (e && e.preventDefault) e.preventDefault()
          const text = cleanText(matter)
          if (!text) { setMessage('请先填写事项：谁对谁、就什么行为/客体。'); return }
          const used = (active.facts || []).map(function (f) { const m = /^F(\d+)$/.exec(f.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const next = Math.max.apply(null, [0].concat(used)) + 1
          const ev = cleanText(factEvent) || (priority === '备位' ? '备位抗辩' : priority === '主位' ? '主位抗辩' : '')
          const newFact = {
            id: 'F' + next, holder: safeHolder, counterparty: safeCounterparty, kind: kind, matter: text,
            event: ev, priority: priority, modality: priority === '备位' ? '假设性备位' : '',
            remedy: cleanText(remedy), cnCategory: cleanText(cnCategory), note: cleanText(note), courtView: cleanText(courtView),
            verification: 'manual', annotationStatus: '人工已核',
          }
          const ok = applyPatch(function (c) { return { facts: c.facts.concat([newFact]) } },
            '已添加 ' + newFact.id + '：' + safeHolder + ' 对 ' + safeCounterparty + ' 的「' + CONCEPTS[kind].zh + '」（仅记录明示主张，不自动生成对方未提出的抗辩）。')
          if (ok) { setMatter(''); setFactEvent(''); setRemedy(''); setCnCategory(''); setNote(''); setCourtView(''); setPriority('') }
        }
        function removeFact(id) {
          applyPatch(function (c) { return { facts: c.facts.filter(function (f) { return f.id !== id }) } }, '已删除 ' + id + '。')
        }
        function setEF(key, value) { setEventForm(function (prev) { return Object.assign({}, prev, { [key]: value }) }) }
        function addEvent(e) {
          if (e && e.preventDefault) e.preventDefault()
          if (!cleanText(eventForm.trigger)) { setMessage('请填写触发事件/行为。'); return }
          const used = (active.events || []).map(function (x) { const m = /^E(\d+)$/.exec(x.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const next = Math.max.apply(null, [0].concat(used)) + 1
          const newEvent = {
            id: 'E' + next, time: cleanText(eventForm.time), actor: safeActor, counterparty: safeEventCp,
            trigger: cleanText(eventForm.trigger), matter: cleanText(eventForm.matter) || cleanText(eventForm.trigger),
            beforeKind: eventForm.beforeKind, afterKind: eventForm.afterKind, remedy: cleanText(eventForm.remedy), note: cleanText(eventForm.note),
          }
          const ok = applyPatch(function (c) { return { events: c.events.concat([newEvent]) } }, '已添加事件 ' + newEvent.id + '。')
          if (ok) setEventForm(function (prev) { return Object.assign({}, prev, { trigger: '', matter: '', beforeKind: '', afterKind: '', remedy: '', note: '', time: '' }) })
        }
        function removeEvent(id) {
          applyPatch(function (c) { return { events: c.events.filter(function (x) { return x.id !== id }) } }, '已删除事件 ' + id + '。')
        }

        function selectCell(party, other, cellKind) {
          setPairHolder(party); setPairOther(other)
          setSelected(function (prev) { return prev && prev.party === party && prev.other === other && prev.kind === cellKind ? null : { party: party, other: other, kind: cellKind } })
        }
        function selectFact(f) { selectCell(f.holder, f.counterparty, f.kind) }

        function copyMemo() {
          if (!analysis || analysis.error) return
          const text = analysis.markdown
          const fallback = function () {
            try {
              const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); document.body.removeChild(ta); setMessage(ok ? '已复制分析备忘 Markdown。' : '复制失败，请展开预览手动复制。')
            } catch (err) { setMessage('复制失败，请展开预览手动复制。') }
          }
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { setMessage('已复制分析备忘 Markdown。') }, fallback)
            else fallback()
          } catch (err) { fallback() }
        }
        function downloadMemo() {
          if (!analysis || analysis.error) return
          try {
            downloadFile('claim-defense-' + safeFileName(analysis.title, 'case') + '.md', analysis.markdown, 'text/markdown;charset=utf-8')
            setMessage('已下载 Markdown 备忘。')
          } catch (err) { setMessage('下载失败：' + (err && err.message ? err.message : String(err))) }
        }

        // ===================== 本机后端：设置 / 宿主模型 / OCR =====================
        async function bootstrapBackend() {
          try {
            const s = await apiGet('/settings')
            const ocr = s.ocrUrl ? (/\/ocr$/i.test(s.ocrUrl) ? s.ocrUrl : String(s.ocrUrl).replace(/\/+$/, '') + '/ocr') : ''
            setDeep(function (prev) {
              return Object.assign({}, prev, {
                baseUrl: s.openaiBaseUrl || prev.baseUrl,
                cloudModel: s.openaiModel || prev.cloudModel,
                ocrUrl: ocr || prev.ocrUrl,
                hasSavedKey: !!s.hasApiKey,
              })
            })
            setApiInfo({ checked: true, ok: true, error: '' })
          } catch (err) {
            setApiInfo({ checked: true, ok: false, error: err && err.message ? err.message : String(err) })
            return
          }
          await refreshModels(true)
        }
        async function refreshModels(silent) {
          try {
            const m = await apiGet('/llm/models')
            setLlmInfo(m)
            const def = m && m.defaultSelection ? m.defaultSelection : null
            setDeep(function (prev) {
              const next = Object.assign({}, prev)
              if (!next.provider && def && def.provider) next.provider = def.provider
              if (!next.model && def && def.model) next.model = def.model
              if (!next.provider && m && Array.isArray(m.providers) && m.providers.length) next.provider = m.providers[0].id
              if (!next.model && m && Array.isArray(m.models) && m.models.length) next.model = m.models[0].id
              return next
            })
            if (!silent) setMessage('已刷新宿主模型列表：' + ((m.providers || []).length) + ' 个 provider / ' + ((m.models || []).length) + ' 个模型' + (def ? '；默认 ' + def.provider + ' / ' + def.model : '') + '。')
          } catch (err) {
            setLlmInfo({ hostLlm: false, providers: [], models: [], defaultSelection: null, warnings: [err && err.message ? err.message : String(err)] })
            if (!silent) setMessage('读取宿主模型列表失败：' + (err && err.message ? err.message : String(err)))
          }
        }
        function setDeepField(key, value) {
          setDeep(function (prev) { return Object.assign({}, prev, { [key]: value }) })
        }
        async function saveDeepSettings() {
          const key = cleanText(deep.apiKey)
          try {
            const body = {
              ocrUrl: cleanText(deep.ocrUrl) || 'http://127.0.0.1:8866/ocr',
              openaiBaseUrl: cleanText(deep.baseUrl) || 'http://127.0.0.1:11434/v1',
              openaiModel: cleanText(deep.cloudModel),
            }
            if (key) body.apiKey = key
            // 仅在用户明确勾选“保存到本机”且填写了 Key 时才写入落盘；不勾选时不发送 saveApiKey，避免误清已保存的 Key
            if (deep.saveApiKey && key) body.saveApiKey = true
            const res = await apiPost('/settings', body)
            const ocr = res.ocrUrl ? (/\/ocr$/i.test(res.ocrUrl) ? res.ocrUrl : String(res.ocrUrl).replace(/\/+$/, '') + '/ocr') : deep.ocrUrl
            setDeep(function (prev) { return Object.assign({}, prev, { hasSavedKey: !!res.hasApiKey, ocrUrl: ocr, baseUrl: res.openaiBaseUrl || prev.baseUrl, cloudModel: res.openaiModel || prev.cloudModel }) })
            setApiInfo({ checked: true, ok: true, error: '' })
            setMessage('设置已保存到本机后端。' + (body.saveApiKey ? 'API Key 已写入本机 settings.json（仅当前系统用户可读，接口不回显明文）。' : (key ? 'API Key 仅驻留在本页内存与后端进程内存中，未落盘（勾选“保存到本机后端配置”才会写入）。' : (res.hasApiKey ? '后端已保存过 API Key（不回显）；本次未改动。' : '未填写 API Key（本地 Ollama 通常不需要）。'))))
          } catch (err) {
            setMessage('保存设置失败：' + (err && err.message ? err.message : String(err)))
          }
        }
        async function checkOcr() {
          try {
            const res = await apiGet('/ocr/health?url=' + encodeURIComponent(cleanText(deep.ocrUrl) || 'http://127.0.0.1:8866/ocr'))
            setOcrCheck(res)
            if (res.ok) setMessage('本地 OCR 服务可用：' + (res.url || deep.ocrUrl) + (res.service && res.service.ready === false ? '（引擎尚未加载；首次识别会较慢）' : ''))
            else setMessage('OCR 服务未就绪：' + (res.error || res.hint || ('HTTP ' + res.status)))
          } catch (err) {
            const e = err && err.message ? err.message : String(err)
            setOcrCheck({ ok: false, error: e })
            setMessage('OCR 检测失败：' + e)
          }
        }

        // ===================== 深度解析：模型调用 / OCR 回调 / 队列 =====================
        function modelLabelOf(settings) {
          if (settings.mode === 'host') return '宿主模型 ' + (settings.provider ? settings.provider + '/' : '') + (settings.model || '(默认)')
          return 'OpenAI 兼容 ' + (settings.cloudModel || '(未填模型)')
        }
        function makeCallLLM(settings, signal) {
          return async function (req) {
            const payload = settings.mode === 'host'
              ? { mode: 'host', provider: settings.provider || undefined, model: settings.model || undefined, system: req.system || '', prompt: req.prompt || '', temperature: 0, maxTokens: stageMaxTokens(req.stage) }
              : { mode: 'openai', baseUrl: settings.baseUrl, model: settings.cloudModel, apiKey: cleanText(settings.apiKey) || '', system: req.system || '', prompt: req.prompt || '', temperature: 0, maxTokens: stageMaxTokens(req.stage) }
            const res = await apiPost('/llm/complete', payload, signal)
            if (!res.ok) throw new Error(res.error || '模型调用失败')
            return String(res.text == null ? '' : res.text)
          }
        }
        function makeOcrPage(settings) {
          return async function (dataUrl, pageNo) {
            const res = await apiPost('/ocr', { image: dataUrl, url: cleanText(settings.ocrUrl) || 'http://127.0.0.1:8866/ocr' })
            if (!res.ok) throw new Error(res.error || 'OCR 失败')
            return res
          }
        }
        async function runDeepCore(caseObj, settings, onProgress, signal) {
          return await DEEP.runDeepAnalysis({
            documentText: caseObj.documentText,
            pageRanges: Array.isArray(caseObj.pageRanges) && caseObj.pageRanges.length ? caseObj.pageRanges : undefined,
            fileName: caseObj.documentName || caseObj.title,
            callLLM: makeCallLLM(settings, signal),
            options: { model: modelLabelOf(settings), critic: true, llmCritic: settings.llmCritic !== false },
            onProgress: onProgress,
            signal: signal,
          })
        }
        function mergeDeepResult(caseObj, res) {
          const incoming = res.caseData || {}
          const base = caseObj
          const merged = Object.assign({}, base, incoming, {
            id: base.id,
            title: incoming.title || base.title,
            documentText: base.documentText, documentName: base.documentName, documentFormat: base.documentFormat,
            documentPages: base.documentPages, extraction: base.extraction || null,
            events: base.events || [],
            pendingReview: Array.isArray(incoming.pendingReview) ? incoming.pendingReview : (res.pendingReview || []),
            note: '深度解析初稿（' + ((incoming.extractionMeta && incoming.extractionMeta.model) || 'LLM') + '）：引文已逐字校验与页码校正，未通过条目进入「待人工确认」队列；须逐条人工复核后才能作为研究数据。',
          })
          const normalized = normalizeStoredCase(merged, base.title)
          normalized.previewUrl = base.previewUrl || ''
          normalized.events = base.events || []
          return normalized
        }
        function auditPackOf(res, title) {
          return {
            caseTitle: title || '', savedAt: new Date().toISOString(),
            promptVersion: res.audit && res.audit.promptVersion, schemaVersion: res.audit && res.audit.schemaVersion,
            model: res.audit && res.audit.model,
            audit: res.audit, skeleton: res.skeleton, criticIssues: res.criticIssues, warnings: res.warnings,
            pendingReview: res.pendingReview,
          }
        }
        function cancelDeep() {
          if (runtimeAbort) {
            try { runtimeAbort.abort() } catch (err) { /* ignore */ }
            setMessage('正在取消深度解析…')
          }
        }
        async function runDeepQueue(targets, settings, label) {
          const list = (targets || []).filter(function (c) { return c && c.documentText && String(c.documentText).trim() })
          if (!list.length) { setMessage('没有可深度解析的文书：当前案例（或所选案例）尚未保存裁判文书原文，请先上传 PDF / DOCX / TXT。'); return }
          if (!settings || settings.mode === 'local') { setMessage('当前为「仅本地规则（0 token）」，未调用模型。如需深度解析，请在解析方式中选择宿主模型或 OpenAI 兼容接口。'); return }
          if (runtimeAbort) { setMessage('已有深度解析任务在运行，请等待完成或先点击「取消」。'); return }
          if (apiInfo.checked && !apiInfo.ok) { setMessage('本机插件后端不可用：' + apiInfo.error); return }
          const controller = new AbortController()
          runtimeAbort = controller
          const errors = []
          const summaryBits = []
          let done = 0
          const tagOf = function (i) { return list.length > 1 ? label + '（' + (i + 1) + '/' + list.length + '）' : '' }
          try {
            for (let i = 0; i < list.length; i++) {
              const caseObj = list[i]
              const batchInfo = list.length > 1 ? { index: i + 1, total: list.length } : null
              const onProg = function (p) {
                setRun({ caseId: caseObj.id, percent: (p && typeof p.percent === 'number' ? p.percent : 0), message: tagOf(i) + ((p && p.message) || ''), phase: (p && p.phase) || '', running: true, batch: batchInfo })
              }
              try {
                setRun({ caseId: caseObj.id, percent: 1, message: tagOf(i) + '准备调用模型（' + modelLabelOf(settings) + '）…', phase: 'start', running: true, batch: batchInfo })
                const res = await runDeepCore(caseObj, settings, onProg, controller.signal)
                if (controller.signal.aborted) throw new Error('已取消深度解析。')
                const merged = mergeDeepResult(caseObj, res)
                CORE.analyzeCase(merged)
                commitCase(merged)
                setAudits(function (prev) {
                  const next = Object.assign({}, prev)
                  next[caseObj.id] = auditPackOf(res, merged.title)
                  return next
                })
                summaryBits.push((merged.title || caseObj.id) + '：攻防 ' + merged.facts.length + ' / 义务 ' + (merged.obligations || []).length + ' / 待确认 ' + (merged.pendingReview || []).length)
                done++
              } catch (err) {
                const msg = err && err.message ? err.message : String(err)
                if (controller.signal.aborted || /已取消深度解析|aborted/i.test(msg)) {
                  setRun({ caseId: caseObj.id, percent: 0, message: '已取消', phase: 'aborted', running: false, ok: false })
                  setMessage('已取消深度解析：本次队列完成 ' + done + '/' + list.length + ' 个案例（仅已完成的入库，未完成的不入库）。')
                  return
                }
                errors.push((caseObj.title || caseObj.id) + '：' + msg)
                setRun({ caseId: caseObj.id, percent: 0, message: tagOf(i) + '失败：' + msg, phase: 'error', running: false, ok: false })
              }
            }
            if (errors.length && !done) {
              setRun({ caseId: '', percent: 0, message: '失败：' + errors[0], phase: 'error', running: false, ok: false })
              setMessage(label + '失败：' + errors.slice(0, 3).join('；'))
            } else {
              setRun({ caseId: '', percent: 100, message: '完成：成功 ' + done + ' / ' + list.length + (errors.length ? '，失败 ' + errors.length : ''), phase: 'done', running: false, ok: errors.length === 0 })
              setMessage(label + '完成：成功 ' + done + ' / ' + list.length + ' 个案例' + (summaryBits.length ? '（' + summaryBits.slice(0, 3).join('；') + '）' : '') + (errors.length ? '；失败 ' + errors.length + ' 个：' + errors.slice(0, 3).join('；') : '。'))
            }
          } finally {
            if (runtimeAbort === controller) runtimeAbort = null
          }
        }
        function runDeepActive() {
          if (!active) return
          return runDeepQueue([active], deep, '深度解析')
        }
        function runDeepBatch() {
          const targets = library.cases.filter(function (c) { return c.documentText && String(c.documentText).trim() })
          return runDeepQueue(targets, deep, '批量深度解析')
        }
        function downloadAudit() {
          if (!active) return
          const pack = audits[active.id]
          if (!pack) { setMessage('当前案例还没有深度解析审计包（需先成功运行一次深度解析）。'); return }
          try {
            downloadJson('audit-' + safeFileName(active.title, 'case') + '-' + stamp() + '.json', pack)
            setMessage('已下载审计包 JSON（含 prompt、模型原始输出、骨架、Critic 问题与待确认队列），用于论文复现。')
          } catch (err) { setMessage('下载审计包失败：' + (err && err.message ? err.message : String(err))) }
        }
        async function saveAuditBackend() {
          if (!active) return
          const pack = audits[active.id]
          if (!pack) { setMessage('当前案例还没有深度解析审计包（需先成功运行一次深度解析）。'); return }
          try {
            const res = await apiPost('/audit/save', { caseTitle: active.title, audit: pack })
            setMessage('审计包已落盘到本机：' + (res.path || res.fileName || '') + '（' + (res.bytes ? (res.bytes / 1024).toFixed(1) + ' KB' : '') + '）。')
          } catch (err) { setMessage('审计包落盘失败：' + (err && err.message ? err.message : String(err))) }
        }

        // ===================== 引文定位 / 人工核验 / 待确认队列 =====================
        function locateInDoc(item, label) {
          const start = item && typeof item.spanStart === 'number' ? item.spanStart : -1
          const end = item && typeof item.spanEnd === 'number' ? item.spanEnd : -1
          const page = item && Number(item.page) > 0 ? Number(item.page) : 0
          const ta = typeof document !== 'undefined' ? document.getElementById('cd-doc-source') : null
          let selected = false
          if (ta && start >= 0 && end > start) {
            try {
              ta.focus()
              ta.setSelectionRange(start, end)
              if (typeof ta.scrollHeight === 'number' && typeof ta.value === 'string') {
                ta.scrollTop = Math.max(0, Math.round((start / Math.max(1, ta.value.length)) * ta.scrollHeight) - 40)
              }
              selected = true
            } catch (e) { /* ignore */ }
          }
          let textHit = false
          if (!selected && ta && item && item.quote) {
            const q = String(item.quote)
            const probe = q.length > 18 ? q.slice(0, 18) : q
            const idx = typeof ta.value === 'string' ? ta.value.indexOf(probe) : -1
            if (idx >= 0) {
              try { ta.focus(); ta.setSelectionRange(idx, Math.min(ta.value.length, idx + q.length)); selected = true; textHit = true } catch (e2) { /* ignore */ }
            }
          }
          if (page > 0 && active && active.previewUrl) { setPreviewOpen(true); setPreviewPage(page) }
          if (selected) setMessage('已定位原文：' + (label || '') + (page ? '（第 ' + page + ' 页）' : '') + (textHit ? '（按引文文本近似定位；原始偏移缺失）' : '') + '。')
          else if (page > 0 && active && active.previewUrl) setMessage('原文偏移不可用，已打开 PDF 预览并跳到第 ' + page + ' 页：' + (label || '') + '。')
          else setMessage('该条没有可用的原文锚点（手工录入或旧数据），' + (page ? '请对照第 ' + page + ' 页核对。' : '请对照文书原文核对。'))
        }
        function markFactVerified(id) {
          applyPatch(function (c) {
            return { facts: c.facts.map(function (f) { return f.id === id ? Object.assign({}, f, { annotationStatus: '人工已核', verification: f.verification && f.verification !== 'unlocated' ? f.verification : 'manual' }) : f }) }
          }, id + ' 已标记为人工已核。')
        }
        function markOblVerified(id) {
          applyPatch(function (c) {
            return { obligations: (c.obligations || []).map(function (o) { return o.id === id ? Object.assign({}, o, { annotationStatus: '人工已核', verification: o.verification && o.verification !== 'unlocated' ? o.verification : 'manual' }) : o }) }
          }, id + ' 已标记为人工已核。')
        }
        function approvePending(idx) {
          if (!active) return
          const list = active.pendingReview || []
          const entry = list[idx]
          if (!entry) return
          const rest = list.filter(function (_, i) { return i !== idx })
          const item = Object.assign({}, entry.item || {})
          if (entry.type === 'obligation') {
            const used = (active.obligations || []).map(function (o) { const m = /^O(\d+)$/.exec(o.id || ''); return m ? parseInt(m[1], 10) : 0 })
            const nextId = 'O' + (Math.max.apply(null, [0].concat(used)) + 1)
            const qc = entry.quoteCheck && entry.quoteCheck.ok ? entry.quoteCheck : null
            const normBasis = Array.isArray(item.normBasis) ? item.normBasis.join('、') : cleanText(item.normBasis)
            const ob = {
              id: nextId, claimId: item.claimId || entry.claimId || '', matter: item.matter || cleanText(item.content).slice(0, 16),
              debtor: item.debtor, creditor: item.creditor, obligorType: item.obligorType || '主债务人', obligationType: item.obligationType || '给付金钱',
              content: item.content, amount: item.amount === undefined || item.amount === null ? '' : String(item.amount), dueDate: item.dueDate || '',
              sourceType: item.sourceType || '合同', sourceBasis: item.sourceBasis || '', status: item.status || '存续',
              guaranteeType: item.guaranteeType || '', liabilityShare: item.liabilityShare || '',
              normBasis: normBasis, citation: normBasis,
              quote: qc ? qc.quote : cleanText(item.quote), page: qc ? qc.page : (Number(item.page) || 0),
              spanStart: qc ? qc.spanStart : -1, spanEnd: qc ? qc.spanEnd : -1,
              verification: 'human-approved', annotationStatus: '人工已核',
              note: '人工确认入库；原校验未通过原因：' + (entry.reason || ''),
            }
            applyPatch({ obligations: (active.obligations || []).concat([ob]), pendingReview: rest }, '已批准义务 ' + nextId + ' 入库（人工已核）。')
            return
          }
          const used = (active.facts || []).map(function (f) { const m = /^F(\d+)$/.exec(f.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const nextId = 'F' + (Math.max.apply(null, [0].concat(used)) + 1)
          const qc = entry.quoteCheck && entry.quoteCheck.ok ? entry.quoteCheck : null
          const normBasis = Array.isArray(item.normBasis) ? item.normBasis.join('、') : cleanText(item.normBasis)
          const kindOk = item.kind && CONCEPTS[item.kind] ? item.kind : 'occurAssert'
          const f = {
            id: nextId, holder: item.holder, counterparty: item.counterparty, kind: kindOk, matter: item.matter,
            priority: item.priority || '', event: item.event || (item.priority === '备位' ? '备位抗辩' : item.priority === '主位' ? '主位抗辩' : ''),
            modality: item.modality || (item.priority === '备位' ? '假设性备位' : ''),
            claimId: item.claimId || entry.claimId || '', proceduralStage: item.proceduralStage || '',
            defenseFailureType: item.defenseFailureType || '', remedy: item.remedy || '',
            courtView: item.courtView || '', courtQuote: item.courtQuote || '', courtPage: Number(item.courtPage) || 0,
            normBasis: normBasis, citation: normBasis, cnCategory: (DEEP.KIND_ZH && DEEP.KIND_ZH[kindOk]) || '',
            quote: qc ? qc.quote : cleanText(item.quote), page: qc ? qc.page : (Number(item.page) || 0),
            spanStart: qc ? qc.spanStart : -1, spanEnd: qc ? qc.spanEnd : -1,
            verification: 'human-approved', annotationStatus: '人工已核',
            note: '人工确认入库；原校验未通过原因：' + (entry.reason || ''),
          }
          applyPatch({ facts: (active.facts || []).concat([f]), pendingReview: rest }, '已批准攻防条目 ' + nextId + ' 入库（人工已核）。')
        }
        function discardPending(idx) {
          if (!active) return
          const list = active.pendingReview || []
          if (!list[idx]) return
          applyPatch({ pendingReview: list.filter(function (_, i) { return i !== idx }) }, '已丢弃 1 条待人工确认条目（不入库）。')
        }

        // ===================== 义务账本 / 诉请编辑 =====================
        function setOblField(key, value) { setOblDraft(function (prev) { return Object.assign({}, prev, { [key]: value }) }) }
        function submitObligation(e) {
          if (e && e.preventDefault) e.preventDefault()
          if (!active) return
          const content = cleanText(oblDraft.content)
          if (!content) { setMessage('请填写义务内容（例如：偿还借款本金20万元）。'); return }
          if (oblDebtor === oblCreditor) { setMessage('债务人与债权人不能相同。'); return }
          const base = {
            debtor: oblDebtor, creditor: oblCreditor,
            obligorType: cleanText(oblDraft.obligorType) || '主债务人', obligationType: cleanText(oblDraft.obligationType) || '给付金钱',
            matter: cleanText(oblDraft.matter) || content.slice(0, 16), content: content,
            amount: cleanText(oblDraft.amount), dueDate: cleanText(oblDraft.dueDate),
            sourceType: cleanText(oblDraft.sourceType) || '合同', sourceBasis: cleanText(oblDraft.sourceBasis),
            status: cleanText(oblDraft.status) || '存续', normBasis: '', citation: '',
            verification: 'manual', annotationStatus: '人工已核',
          }
          if (oblEditId) {
            const ok = applyPatch(function (c) {
              return { obligations: (c.obligations || []).map(function (o) { return o.id === oblEditId ? Object.assign({}, o, base, { id: o.id }) : o }) }
            }, '已更新义务 ' + oblEditId + '（人工已核）。')
            if (ok) { setOblEditId(''); setOblDraft(blankOblDraft()) }
          } else {
            const used = (active.obligations || []).map(function (o) { const m = /^O(\d+)$/.exec(o.id || ''); return m ? parseInt(m[1], 10) : 0 })
            const id = 'O' + (Math.max.apply(null, [0].concat(used)) + 1)
            const ok = applyPatch(function (c) { return { obligations: (c.obligations || []).concat([Object.assign({ id: id }, base)]) } }, '已添加实体义务 ' + id + '：' + oblDebtor + ' 对 ' + oblCreditor + ' 的「' + base.obligationType + '」。')
            if (ok) setOblDraft(blankOblDraft())
          }
        }
        function startEditObligation(o) {
          setOblEditId(o.id)
          setOblDraft({
            debtor: o.debtor || '', creditor: o.creditor || '', obligorType: o.obligorType || '主债务人', obligationType: o.obligationType || '给付金钱',
            matter: o.matter || '', content: o.content || '', amount: o.amount == null ? '' : String(o.amount), dueDate: o.dueDate || '',
            sourceType: o.sourceType || '合同', sourceBasis: o.sourceBasis || '', status: o.status || '存续',
          })
          setMessage('正在编辑 ' + o.id + '：修改后点击「保存修改」。')
        }
        function cancelEditObligation() { setOblEditId(''); setOblDraft(blankOblDraft()) }
        function removeObligation(id) {
          applyPatch(function (c) { return { obligations: (c.obligations || []).filter(function (o) { return o.id !== id }) } }, '已删除义务 ' + id + '。')
        }

        function setClaimField(key, value) { setClaimDraft(function (prev) { return Object.assign({}, prev, { [key]: value }) }) }
        function submitClaim(e) {
          if (e && e.preventDefault) e.preventDefault()
          if (!active) return
          const text = cleanText(claimDraft.text)
          if (!text) { setMessage('请填写诉请内容。'); return }
          const used = (active.claims || []).map(function (c) { const m = /^Q(\d+)$/.exec(c.id || ''); return m ? parseInt(m[1], 10) : 0 })
          const id = 'Q' + (Math.max.apply(null, [0].concat(used)) + 1)
          const item = {
            id: id, claimant: claimClaimant, respondent: claimRespondent, text: text,
            amount: cleanText(claimDraft.amount), matter: text.slice(0, 24), claimType: '给付之诉',
            basis: cleanText(claimDraft.basis), proceduralStage: '本诉', outcome: '', outcomeReason: '',
          }
          const ok = applyPatch(function (c) { return { claims: (c.claims || []).concat([item]) } }, '已添加诉请 ' + id + '：' + claimClaimant + ' 对 ' + claimRespondent + '。')
          if (ok) setClaimDraft(blankClaimDraft())
        }
        function updateClaim(id, patch) {
          applyPatch(function (c) { return { claims: (c.claims || []).map(function (cl) { return cl.id === id ? Object.assign({}, cl, patch) : cl }) } })
        }
        function removeClaim(id) {
          applyPatch(function (c) { return { claims: (c.claims || []).filter(function (cl) { return cl.id !== id }) } }, '已删除诉请 ' + id + '。')
        }

        // ===================== 要件检视 / 法条检索 =====================
        function generateReasoning() {
          if (!active) return
          try {
            const caseClaims = Array.isArray(active.claims) && active.claims.length
              ? active.claims
              : [{ id: 'Q0', claimant: parties[0], respondent: parties[1] || parties[0], text: '（未录入诉请：按现有全部条目检视）', outcome: '', matter: '' }]
            const r = DEEP.buildReasoningReport({ causeOfAction: active.causeOfAction || '', claims: caseClaims, facts: active.facts || [], obligations: active.obligations || [], legalDates: active.legalDates || {} })
            const critic = DEEP.runDeterministicCritic({ facts: active.facts || [], obligations: active.obligations || [], claims: caseClaims, legalDates: active.legalDates || {}, reasoning: r })
            r.criticFindings = critic || []
            r.generatedBy = 'local-rules'
            applyPatch({ reasoning: r }, '已生成要件检视与确定性 Critic 问题（本地规则，0 token）：' + (r.claimReviews || []).length + ' 项诉请 / ' + (r.criticFindings || []).length + ' 条复核问题。' + (active.claims && active.claims.length ? '' : '（尚未录入诉请，已按临时诉请 Q0 对现有条目做通用检视。）'))
          } catch (err) { setMessage('生成要件检视失败：' + (err && err.message ? err.message : String(err))) }
        }
        function searchNormNow() {
          if (!active) return
          const q = cleanText(normQuery)
          if (!q) { setMessage('请先输入检索词，例如“民间借贷 利率”“第577条”。'); return }
          try {
            const base = active.legalDates || {}
            const dates = {
              factDate: cleanText(normDates.factDate) || cleanText(base.factDate || base.contractDate),
              filingDate: cleanText(normDates.filingDate) || cleanText(base.filingDate),
              judgmentDate: cleanText(normDates.judgmentDate) || cleanText(base.judgmentDate),
            }
            const items = KB.searchNorms(q, Object.assign({}, dates, { causeOfAction: active.causeOfAction || '', topK: 15 }))
            setNormResults({ query: q, dates: dates, items: items })
            setMessage('本地法条库检索「' + q + '」：命中 ' + items.length + ' 条（按事实/受理/裁判日期给出时点适用判断；不联网）。')
          } catch (err) { setMessage('法条检索失败：' + (err && err.message ? err.message : String(err))) }
        }
        function downloadReasoning() {
          if (!active) return
          if (!active.reasoning) { setMessage('尚未生成要件检视报告，请先点击「生成本地要件检视」。'); return }
          try {
            downloadFile('reasoning-' + safeFileName(active.title) + '.md', reasoningMarkdown(active, active.reasoning), 'text/markdown;charset=utf-8')
            setMessage('已下载要件检视与说理报告（Markdown）。')
          } catch (err) { setMessage('下载说理报告失败：' + (err && err.message ? err.message : String(err))) }
        }

        // ===================== 评测与导出 =====================
        function currentPredCorpus() {
          if (predSource === 'import') return predImport.cases
          if (predSource === 'verified') return library.cases.filter(isCaseReviewed)
          return library.cases
        }
        async function importJsonCorpus(e, label) {
          const file = e && e.target && e.target.files ? e.target.files[0] : null
          if (e && e.target) e.target.value = ''
          if (!file) return null
          try {
            const text = await file.text()
            let data
            try { data = JSON.parse(text) } catch (err) { throw new Error('JSON 解析失败：' + (err && err.message ? err.message : String(err))) }
            const cases = corpusFromJson(data)
            if (!cases.length) throw new Error('文件中没有 cases 数组或单个案件对象。')
            setMessage('已导入' + label + '：' + file.name + '（' + cases.length + ' 个案件' + (data && data.schemaVersion ? '，schema ' + data.schemaVersion : '') + '）。')
            return { name: file.name, cases: cases }
          } catch (err) {
            setMessage(label + '导入失败：' + (err && err.message ? err.message : String(err)))
            return null
          }
        }
        async function handleGoldFile(e) { const r = await importJsonCorpus(e, '金标准'); if (r) { setGold(r); setEvalReport(null) } }
        async function handlePredFile(e) { const r = await importJsonCorpus(e, '预测语料'); if (r) { setPredImport(r); setPredSource('import'); setEvalReport(null) } }
        async function handleAnnotAFile(e) { const r = await importJsonCorpus(e, '标注者 A'); if (r) { setAnnotA(r); setKappaReport(null) } }
        async function handleAnnotBFile(e) { const r = await importJsonCorpus(e, '标注者 B'); if (r) { setAnnotB(r); setKappaReport(null) } }
        function runEvalNow() {
          if (!gold.cases.length) { setMessage('请先导入 gold.json 金标准（可用下方「导出 gold 草稿」从人工已核案例生成初稿再复核）。'); return }
          const preds = currentPredCorpus()
          if (!preds.length) { setMessage('预测语料为空：当前所选来源没有案例（案例库为空、没有全部人工已核的案例，或尚未导入预测 JSON）。'); return }
          try {
            const report = EVAL.evaluateCorpus({ gold: gold.cases, predictions: preds, options: { bootstrapIterations: 200, seed: 42, split: false } })
            setEvalReport(report)
            setSplitInfo(null)
            setMessage('评测完成：' + report.matchedCaseCount + '/' + report.caseCount + ' 个 gold 案件匹配到预测；池化八位置 F1 = ' + fmtNum(report.factMicro.f1) + '，八位置 Macro-F1（案均）= ' + fmtNum(report.factMacro.positionMacroF1) + '。')
          } catch (err) { setMessage('评测失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportEvalReport() {
          if (!evalReport) { setMessage('尚未运行评测，没有可导出的评测报告。'); return }
          try { downloadJson('eval-report-' + stamp() + '.json', evalReport); setMessage('已下载评测报告 JSON（含逐案指标、bootstrap 95% CI 与说明）。') } catch (err) { setMessage('导出失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportEvalCsv() {
          if (!evalReport) { setMessage('尚未运行评测，没有可导出的逐案指标。'); return }
          try { downloadFile('per-case-metrics-' + stamp() + '.csv', perCaseCsv(evalReport), 'text/csv;charset=utf-8'); setMessage('已下载逐案指标 CSV（UTF-8 BOM，可直接用 Excel 打开）。') } catch (err) { setMessage('导出失败：' + (err && err.message ? err.message : String(err))) }
        }
        function runKappa() {
          if (!annotA.cases.length || !annotB.cases.length) { setMessage('请先分别导入标注者 A 与标注者 B 的两份标注 JSON（同一批案件的独立标注）。'); return }
          try {
            const res = EVAL.compareAnnotations(annotA.cases, annotB.cases, {})
            setKappaReport(res)
            setMessage('标注一致性计算完成：对齐事实 ' + res.alignedFacts + ' 条（A ' + res.factsInA + ' / B ' + res.factsInB + '）。')
          } catch (err) { setMessage('标注一致性计算失败：' + (err && err.message ? err.message : String(err))) }
        }
        function runSplit() {
          const corpus = gold.cases.length ? gold.cases : currentPredCorpus()
          if (!corpus.length) { setMessage('没有可用于切分的案件：请先导入 gold 或确保案例库非空。'); return }
          try {
            const res = EVAL.groupAwareSplit(corpus, { ratios: { train: 0.7, dev: 0.15, test: 0.15 }, seed: 42 })
            setSplitInfo(res)
            downloadJson('split-groups-' + stamp() + '.json', res)
            setMessage('已按同纠纷 groupId 分组切分并下载：训练 ' + res.counts.train + ' / 验证 ' + res.counts.dev + ' / 测试 ' + res.counts.test + '；防泄漏检查 ' + (res.leakageOk ? '通过' : '未通过：' + (res.leakedGroups || []).join('、')))
          } catch (err) { setMessage('分组切分失败：' + (err && err.message ? err.message : String(err))) }
        }
        function runSubsample() {
          const corpus = gold.cases.length ? gold.cases : currentPredCorpus()
          if (!corpus.length) { setMessage('没有可抽样的案件：请先导入 gold 或确保案例库非空。'); return }
          try {
            const n = Math.max(0, parseInt(subN, 10) || 0)
            const res = EVAL.drawValidationSubsample(corpus, n, { seed: 2026, strataKey: 'causeOfAction' })
            setSubInfo(res)
            downloadJson('validation-subsample-' + stamp() + '.json', res)
            setMessage('已按案由分层抽取复核子样本 ' + res.n + ' / ' + res.requested + ' 个案件（seed=' + res.seed + '）并下载，用于人工双标与一致性核查。')
          } catch (err) { setMessage('分层抽样失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportGoldDraft() {
          const corpus = library.cases.filter(isCaseReviewed)
          if (!corpus.length) { setMessage('案例库中没有「全部条目均为人工已核」的案例。请先逐一复核条目（机器初稿需点「标为人工已核」或批准待确认队列）。'); return }
          try {
            const prepared = corpus.map(function (c) {
              const gid = cleanText(c.groupId) || (cleanText(c.caseNumber) ? DEEP.deriveGroupId(c.caseNumber) : '')
              return gid && gid !== c.groupId ? Object.assign({}, c, { groupId: gid }) : c
            })
            const tpl = EVAL.exportGoldTemplate(prepared, { prefix: 'G' })
            downloadJson('gold-draft-' + stamp() + '.json', tpl)
            setMessage('已导出 gold 草稿：' + tpl.cases.length + ' 个案件（含 documentText / pageRanges 与按案号去审级归一的 groupId），请按 evaluation/README-标注指南.md 逐条复核后再作为金标准。')
          } catch (err) { setMessage('导出 gold 草稿失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportLibraryBackup() {
          if (!library.cases.length) { setMessage('案例库为空。'); return }
          try {
            const cases = library.cases.map(function (c) { const copy = Object.assign({}, c); delete copy.previewUrl; return copy })
            downloadJson('claim-defense-library-' + stamp() + '.json', { schemaVersion: 'cdm-library-backup-v2', exportedAt: new Date().toISOString(), activeId: library.activeId, cases: cases })
            const withDoc = cases.filter(function (c) { return c.documentText }).length
            setMessage('已导出案例库备份 JSON：' + cases.length + ' 个案例（其中 ' + withDoc + ' 个含文书原文与分页锚点，可直接用于评测或迁移到另一台机器导入恢复）。')
          } catch (err) { setMessage('导出备份失败：' + (err && err.message ? err.message : String(err))) }
        }
        function exportExcel() {
          if (!library.cases.length) { setMessage('案例库为空。'); return }
          try {
            const bytes = CORE.buildBatchWorkbook(library.cases)
            downloadFile('claim-defense-cases-' + stamp() + '.xlsx', new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
            setMessage('已导出 ' + library.cases.length + ' 个案例：15 个工作表（原 9 表 + 诉请清单 / 实体权利义务 / 要件检视明细 / 推理复核问题 / 规范检索与时点 / 证据锚点与复核），本地生成，0 token。')
          } catch (err) { setMessage('Excel 导出失败：' + (err && err.message ? err.message : String(err))) }
        }

        const caseRows = library.cases.map(function (c, idx) {
          const s = caseSummaries.find(function (x) { return x.id === c.id })
          const meta = s && s.ok
            ? (s.stats.parties + ' 主体 · ' + s.stats.facts + ' 主张' + (s.stats.obligations ? ' · ' + s.stats.obligations + ' 义务' : '') + ' · ' + s.stats.contestations + ' 争点连线' + (c.pendingReview && c.pendingReview.length ? ' · 待确认 ' + c.pendingReview.length : ''))
            : ('解析错误：' + (s && s.error ? s.error : '未知'))
          return h('div', { key: c.id, className: 'cd-case-item' + (c.id === library.activeId ? ' is-active' : '') },
            h('button', { type: 'button', className: 'cd-case-main', onClick: function () { selectCase(c.id) } },
              h('div', { className: 'cd-case-title' }, idx + 1 + '. ' + (c.title || '未命名案例')),
              h('div', { className: 'cd-case-meta' }, meta + (c.source ? ' · 来源：' + c.source : ''))),
            h('button', { type: 'button', className: 'cd-iconbtn', title: '删除案例', 'aria-label': '删除案例 ' + (c.title || ''), onClick: function () { removeCase(c.id) } }, '×'))
        })

        const libraryPanel = h('div', { className: 'cd-subpanel' },
          h('div', { className: 'cd-subhead' },
            h('h3', { className: 'cd-subtitle' }, '案例库 · 批量上传与批量导出'),
            h('span', { className: 'cd-mini' }, '本地规则 0 token · 深度解析按需')),
          h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
            h('label', { className: 'cd-btn cd-filebtn', htmlFor: 'cd-doc-files' }, busy ? '读取中…' : '＋ 批量上传案例文书（含 PDF）'),
            h('input', { id: 'cd-doc-files', type: 'file', multiple: true, accept: '.pdf,.docx,.txt,.md,.markdown,.html,.htm,.json', style: { display: 'none' }, disabled: busy, onChange: handleDocumentFiles }),
            h('button', { type: 'button', className: 'cd-btn cd-btn-primary', onClick: exportExcel }, '⇩ 批量导出 Excel（' + library.cases.length + ' 个案例 · 15 表）'),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: addCase }, '＋ 新建空白案例'),
            h('button', { type: 'button', id: 'cd-export-backup', className: 'cd-btn cd-btn-ghost', onClick: exportLibraryBackup }, '导出案例库备份 JSON')),
          h('span', { className: 'cd-mini', style: { display: 'block', marginTop: 8 } }, '支持一次选多个 PDF/DOCX/TXT/MD/HTML/JSON；每个文件成为一个案例，或 JSON 内多个案例。PDF 需有文字层；扫描件可在上方「深度解析」卡片开启 OCR（需先启动本地 OCR 服务）。备份 JSON 同时保存案例库 JSON 与含原文/分页锚点的完整结构。'),
          h('div', { className: 'cd-case-list' }, caseRows),
          h('div', { className: 'cd-mini', style: { marginTop: 8 } }, 'Excel 工作簿（15 表）：案例总览、攻防事实明细、矩阵宽表、争点对抗明细、事项组校验、动态事件变迁、问题清单、规范映射、说明 + 诉请清单、实体权利义务、要件检视明细、推理复核问题、规范检索与时点、证据锚点与复核。所有分析都在本机生成、0 token。'))

        if (!active) return h('div', { className: 'cd-root' }, h('style', null, CSS + CSS_EXTRA), h('div', { className: 'cd-empty' }, '案例库为空。请新建案例。'))

        const topMetrics = h('div', { className: 'cd-metrics cd-metrics-6' },
          h(Metric, { label: '明示主张', value: stats ? stats.facts : '—', testid: 'cd-stat-facts' }),
          h(Metric, { label: '义务 / 诉请', value: stats ? ((stats.obligations || 0) + ' / ' + (stats.claims || 0)) : '—', testid: 'cd-stat-obligations' }),
          h(Metric, { label: '对抗争点连线', value: stats ? stats.contestations : '—' }),
          h(Metric, { label: '内在冲突', value: stats ? stats.conflicts : '—', tone: stats && stats.conflicts > 0 ? 'is-danger' : 'is-ok', testid: 'cd-stat-conflicts' }),
          h(Metric, { label: '核对提示', value: stats ? stats.warnings : '—', tone: stats && stats.warnings > 0 ? 'is-warn' : 'is-ok', testid: 'cd-stat-warnings' }),
          h(Metric, { label: '待人工确认', value: pendingList.length, tone: pendingList.length > 0 ? 'is-warn' : 'is-ok', testid: 'cd-stat-pending' }))

        const titleCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '01 · 当前案例'),
            h('span', { className: 'cd-mini' }, savedAt ? '本地已保存 ' + savedAt : '本地自动保存')),
          h('label', { className: 'cd-label' }, '案件标题'),
          h('input', { className: 'cd-input', value: active.title || '', placeholder: '例如：甲的土地案', onChange: changeTitle }),
          active.source ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '来源：' + active.source) : null,
          active.caseNumber || active.court || active.causeOfAction || active.groupId
            ? h('div', { className: 'cd-doc-meta', style: { marginTop: 8 } },
              active.caseNumber ? h('span', null, '案号 ' + active.caseNumber) : null,
              active.court ? h('span', null, active.court) : null,
              active.causeOfAction ? h('span', null, '案由 ' + active.causeOfAction) : null,
              active.groupId ? h('span', null, '分组 ' + active.groupId) : null,
              active.extractionMeta && active.extractionMeta.engine === 'deep-v2' ? h('span', null, '深度解析 · ' + (active.extractionMeta.model || 'LLM')) : null)
            : null,
          h('label', { className: 'cd-label' }, '主体（可三方及以上；每条事实必须指明相对人）'),
          h('div', { className: 'cd-tags' }, parties.map(function (p) {
            return h('span', { key: p, className: 'cd-party-chip' }, p, h('button', { type: 'button', title: '移除主体', onClick: function () { removeParty(p) } }, '×'))
          })),
          h('div', { className: 'cd-toolbar-row' },
            h('input', { className: 'cd-input', style: { maxWidth: 220 }, value: newParty, placeholder: '新增主体名称', onChange: function (e) { setNewParty(e.target.value) } }),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: addParty }, '＋ 添加主体')),
          h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '主体名称是关系端点；删除前需先移除被引用的事实、事件、义务与诉请。'))

        const relationForm = h('form', { className: 'cd-subpanel cd-relation-form', onSubmit: addFact },
          h('div', { className: 'cd-subhead' },
            h('h3', { className: 'cd-subtitle' }, '添加攻防主张'),
            h('span', { className: 'cd-mini' }, '谁向谁 · 何事 · 何位置 · 何阶段/主备位 · 法院态度')),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '主张方（holder：提出请求/抗辩的一方）'),
              h('select', { className: 'cd-select', value: safeHolder, onChange: function (e) { setHolder(e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
            h('div', null, h('label', { className: 'cd-label' }, '相对方（counterparty）'), h('select', { className: 'cd-select', value: safeCounterparty, onChange: function (e) { setCounterparty(e.target.value) } }, others.map(function (p) { return h('option', { key: p, value: p }, p) })))),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '攻防位置（八位置）'),
              h('select', { className: 'cd-select', value: kind, onChange: function (e) { setKind(e.target.value) } },
                h('optgroup', { label: '第一阶 · 发生与变动主线' }, ORDER.slice(0, 4).map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) })),
                h('optgroup', { label: '第二阶 · 抗辩防御线' }, ORDER.slice(4).map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) })))),
            h('div', null, h('label', { className: 'cd-label' }, '法律阶段 / 主备位（event）'), h('input', { className: 'cd-input', value: factEvent, placeholder: '例：解除后、主位抗辩、备位抗辩', onChange: function (e) { setFactEvent(e.target.value) } }))),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '顺位（priority）'),
              h('select', { className: 'cd-select', value: priority, onChange: function (e) { changePriority(e.target.value) } },
                PRIORITY_OPTIONS.map(function (v) { return h('option', { key: v || 'none', value: v }, v || '（未标注）') }))),
            h('div', null, h('label', { className: 'cd-label' }, '法院态度（可选）'),
              h('select', { className: 'cd-select', value: courtView, onChange: function (e) { setCourtView(e.target.value) } },
                h('option', { value: '' }, '（未标注）'),
                COURT_VIEW_OPTIONS.map(function (v) { return h('option', { key: v, value: v }, v) })))),
          h('div', { className: 'cd-grid2' },
            h('div', null, h('label', { className: 'cd-label' }, '中文法分类线索（可选）'),
              h('select', { className: 'cd-select', value: cnCategory, onChange: function (e) { setCnCategory(e.target.value) } },
                h('option', { value: '' }, '（不填）'),
                CORE.CN_CATEGORIES.map(function (c) { return h('option', { key: c.id, value: c.label }, c.label) }))),
            h('div', null, h('label', { className: 'cd-label' }, '救济 / 后果（可选）'), h('input', { className: 'cd-input', value: remedy, placeholder: '例：请求支付货款', onChange: function (e) { setRemedy(e.target.value) } }))),
          h('label', { className: 'cd-label' }, '争点事项 matter（同一请求的双方须写同一标签才能对抗连线）'),
          h('textarea', { className: 'cd-input cd-input-area', rows: 2, value: matter, placeholder: '例：货款、借款、诉讼时效、合同效力（双方同一事项写同一词）', onChange: function (e) { setMatter(e.target.value) } }),
          h('label', { className: 'cd-label' }, '备注 / 原文引句（可选；手工条目可把关键原文粘到这里便于核对）'),
          h('input', { className: 'cd-input', value: note, placeholder: '例：被告依据转账凭证主张已部分清偿', onChange: function (e) { setNote(e.target.value) } }),
          h('div', { className: 'cd-fact-sub', style: { marginTop: 10 } },
            draftConcept.zh + '（' + draftConcept.alias + '）：' + draftConcept.meaning + ' 同主体互斥：' + (draftConcept.incompatible.length ? draftConcept.incompatible.map(function (k) { return CONCEPTS[k].zh }).join('、') : '无（按审查顺位处理）') + '；证明责任定位：' + draftConcept.burdenShort),
          h('div', { className: 'cd-form-actions' }, h('button', { type: 'submit', className: 'cd-btn cd-btn-primary' }, '＋ 添加到模型')))

        const coreCard = h('section', { className: 'cd-card cd-core-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '00 · 案例库与法律关系录入'),
            h('span', { className: 'cd-mini' }, '上传 → 规则初稿 → 深度解析（可选）→ 人工复核')),
          h('div', { className: 'cd-merge-grid' }, libraryPanel, relationForm),
          h('div', { className: 'cd-status' }, message))

        const extraction = active.extraction || null
        const autoFactsCount = (active.facts || []).filter(function (f) { return f.auto }).length
        const manualFactsCount = (active.facts || []).length - autoFactsCount
        const pageRangeCount = Array.isArray(active.pageRanges) ? active.pageRanges.length : 0
        const docCard = h('section', { className: 'cd-card cd-doc-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '02 · 文书原文与模型导入'),
            h('span', { className: 'cd-mini' }, active.documentText ? '原文已保存 · 攻防 ' + (active.facts || []).length + ' 条 · 义务 ' + (active.obligations || []).length + ' 条' : '尚未上传文书')),
          active.documentText
            ? h('div', null,
              h('div', { className: 'cd-doc-meta' },
                h('span', null, active.documentName || active.source || '已保存文档'),
                h('span', null, String(active.documentFormat || 'text').toUpperCase()),
                active.documentPages ? h('span', null, active.documentPages + ' 页') : null,
                pageRangeCount ? h('span', null, '分页锚点 ' + pageRangeCount + ' 页') : null,
                extraction && extraction.chars ? h('span', null, extraction.chars + ' 字') : null,
                extraction && extraction.ocrUsed ? h('span', null, 'OCR ' + ((extraction.ocrPages || []).length) + ' 页') : null,
                h('span', null, '自动草稿 ' + autoFactsCount + ' · 手工 ' + manualFactsCount)),
              extraction && extraction.mode === 'criminal'
                ? h('div', { className: 'cd-doc-role' }, '刑事识别模式 · ' + (extraction.partyLegend || ''))
                : null,
              extraction && extraction.warnings && extraction.warnings.length
                ? h('div', { className: 'cd-doc-warn' }, extraction.warnings.join('；'))
                : null,
              extraction && extraction.layoutWarnings && extraction.layoutWarnings.length
                ? h('div', { className: 'cd-doc-warn' }, '版面/OCR 提示：' + extraction.layoutWarnings.join('；'))
                : null,
              h('div', { className: 'cd-toolbar-row' },
                h('button', { type: 'button', className: 'cd-btn cd-btn-primary', disabled: busy, onClick: reimportActiveDocument }, '↻ 重新识别并导入模型（本地规则）'),
                h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: useSelectedSourceText }, '选中文字 → 事项'),
                active.previewUrl ? h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: function () { setPreviewOpen(function (v) { return !v }) } }, previewOpen ? '收起 PDF 预览' : 'PDF 原文预览') : null),
              previewOpen && active.previewUrl
                ? h('iframe', { id: 'cd-pdf-frame', className: 'cd-pdf-frame', title: 'PDF 原文预览（第 ' + previewPage + ' 页）', src: active.previewUrl + '#page=' + previewPage, key: active.id + ':' + previewPage })
                : null,
              extraction && extraction.unmatched && extraction.unmatched.length
                ? h('details', { className: 'cd-unmatched' },
                  h('summary', null, '未自动命中的片段（' + (extraction.unmatchedTotal || extraction.unmatched.length) + '）'),
                  extraction.unmatched.map(function (s, i) {
                    const snippet = cleanText(s && typeof s === 'object' ? (s.text || s.snippet || s.clause || '') : s)
                    if (!snippet) return null
                    return h('button', { key: i, type: 'button', className: 'cd-snippet', title: '点击把该片段填入事项输入框', onClick: function () { setMatter(snippet.slice(0, 600)); setMessage('已把未命中片段填入「事项」输入框。') } }, snippet)
                  }))
                : null,
              h('textarea', { id: 'cd-doc-source', className: 'cd-doc-preview', readOnly: true, rows: 8, spellCheck: false, value: active.documentText }))
            : h('div', null,
              h('div', { className: 'cd-empty' }, '尚未上传文书。上传 PDF / DOCX / TXT / MD / HTML 后，原文会保存在对应案例，并在左侧模型里生成关系草稿。扫描版 PDF 可在「深度解析」卡片开启 OCR 并先启动本地 OCR 服务。'),
              h('div', { className: 'cd-toolbar-row' },
                h('label', { className: 'cd-btn cd-btn-primary cd-filebtn', htmlFor: 'cd-doc-files-inline' }, busy ? '读取中…' : '＋ 上传文书生成案例'),
                h('input', { id: 'cd-doc-files-inline', type: 'file', multiple: true, accept: '.pdf,.docx,.txt,.md,.markdown,.html,.htm,.json', style: { display: 'none' }, disabled: busy, onChange: handleDocumentFiles }),
                h('span', { className: 'cd-mini' }, '多个文件各成一个新案例；扫描版 PDF 可勾选深度解析卡片中的 OCR。'))))

        const factsList = analysis && !analysis.error && analysis.facts.length
          ? h('ul', { className: 'cd-facts' }, analysis.facts.map(function (f) {
            const c = CONCEPTS[f.kind]
            const verified = f.annotationStatus === '人工已核'
            const metaText = [
              f.priority ? '顺位：' + f.priority : '',
              f.event ? '阶段/主备位：' + f.event : '',
              f.proceduralStage ? '程序：' + f.proceduralStage : '',
              f.section ? '段落：' + f.section : '',
              f.claimId ? '诉请：' + f.claimId : '',
              f.courtView ? '法院：' + courtViewLabelOf(f.courtView) : '',
              f.cnCategory ? '分类：' + f.cnCategory : '',
              '举证：' + c.burdenShort,
              f.verification ? '锚点：' + verifLabel(f.verification) : '',
              f.note || '',
            ].filter(Boolean).join(' · ')
            return h('li', { key: f.id, className: 'cd-fact' },
              h('div', { className: 'cd-fact-top' },
                h('span', { className: 'cd-fid' }, f.id),
                h('button', { type: 'button', className: 'cd-kind-pill' + (c.tier === 'second' ? ' is-second' : ''), title: '点击查看归类理由、举证责任与成立要件', onClick: function () { selectFact(f) } }, c.zh + ' · ' + c.en),
                h('span', { className: 'cd-fact-holder' }, f.holder + ' → ' + f.counterparty),
                f.priority === '备位' || f.priority === '主位' ? h('span', { className: 'cd-badge cd-badge-warn' }, f.priority) : null,
                verified ? h('span', { className: 'cd-badge cd-badge-ok' }, '人工已核') : h('span', { className: 'cd-badge cd-badge-muted' }, '机器初稿'),
                h('button', { type: 'button', className: 'cd-iconbtn', title: '删除 ' + f.id, onClick: function () { removeFact(f.id) } }, '×')),
              h('div', { className: 'cd-fact-matter' }, f.matter),
              h('div', { className: 'cd-fact-sub' }, metaText),
              f.quote ? h('div', { className: 'cd-fact-sub', style: { marginTop: 3 } }, '原文“' + f.quote + '”' + (f.page ? '（第 ' + f.page + ' 页）' : '')) : null,
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 6 } },
                h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { locateInDoc(f, f.id) } }, '查看原文'),
                verified ? null : h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { markFactVerified(f.id) } }, '标为人工已核'),
                f.courtQuote ? h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', title: '定位法院说理引文（第 ' + (f.courtPage || '?') + ' 页）', onClick: function () { locateInDoc({ spanStart: -1, spanEnd: -1, page: f.courtPage || f.page, quote: f.courtQuote }, f.id + ' 法院说理') } }, '法院说理') : null))
          }))
          : h('div', { className: 'cd-empty' }, '还没有主张条目。先添加主体，再录入“谁向谁主张什么、属于哪一攻防位置、针对何争点事项”；或上传文书后由本地规则 / 深度解析生成初稿。')

        const factsCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '03 · 主张与抗辩清单（明示）'),
            h('span', { className: 'cd-mini' }, analysis && analysis.stats ? analysis.stats.facts + ' 条明示 · 对抗连线 ' + analysis.stats.contestations + ' 条 · 人工已核 ' + (analysis.stats.humanVerified || 0) + ' 条' : '')),
          factsList)

        const pendingCard = pendingList.length ? h('section', { className: 'cd-card', id: 'cd-pending-card', style: { borderColor: 'rgba(239,201,110,.42)' } },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '待人工确认队列（引文 / 字段未通过硬校验）'),
            h('span', { className: 'cd-mini' }, pendingList.length + ' 条 · 不自动入库')),
          h('div', { className: 'cd-mini', style: { marginBottom: 8 } }, '以下条目因引文无法逐字定位、页码/段落不在说理或判项、当事人或法院态度取值异常等原因未进入正式模型。请对照原文核对：确认无误点「批准入库」（记为人工已核，并保留原校验失败原因），否则「丢弃」。'),
          pendingList.map(function (entry, idx) {
            const item = entry && entry.item ? entry.item : {}
            const title = entry.type === 'obligation'
              ? ('义务：' + (item.debtor || '?') + ' → ' + (item.creditor || '?') + '：' + (item.content || item.matter || ''))
              : ('攻防：' + (item.holder || '?') + ' → ' + (item.counterparty || '?') + '「' + (CONCEPTS[item.kind] ? CONCEPTS[item.kind].zh : (item.kind || '')) + '」' + (item.matter || ''))
            const qc = entry && entry.quoteCheck && entry.quoteCheck.ok ? entry.quoteCheck : null
            const quote = (qc && qc.quote) || item.quote || ''
            const page = qc ? qc.page : item.page
            return h('div', { key: idx, className: 'cd-review-item' },
              h('div', { className: 'cd-fact-top' },
                h('span', { className: 'cd-badge cd-badge-warn' }, entry && entry.type === 'obligation' ? '实体义务' : '诉讼攻防'),
                item.priority ? h('span', { className: 'cd-badge' }, item.priority) : null,
                (item.claimId || (entry && entry.claimId)) ? h('span', { className: 'cd-badge cd-badge-muted' }, '诉请 ' + (item.claimId || entry.claimId)) : null),
              h('div', { className: 'cd-fact-matter' }, title),
              h('div', { className: 'cd-fact-sub' }, '未通过原因：' + ((entry && entry.reason) || '未知')),
              quote ? h('div', { className: 'cd-fact-sub' }, '模型引文：“' + quote + '”' + (page ? '（第 ' + page + ' 页）' : '')) : null,
              item.courtView ? h('div', { className: 'cd-fact-sub' }, '模型标注法院态度：' + item.courtView + (item.courtQuote ? '（理由引文：“' + item.courtQuote + '”）' : '')) : null,
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 6 } },
                h('button', { type: 'button', className: 'cd-btn cd-btn-primary cd-btn-sm', onClick: function () { approvePending(idx) } }, '批准入库'),
                h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { discardPending(idx) } }, '丢弃')))
          })) : null

        const eventList = analysis && !analysis.error && analysis.events.length
          ? analysis.events.map(function (e) {
            return h('div', { key: e.id, className: 'cd-event' },
              h('b', null, e.id + (e.time ? ' · ' + e.time : '')), '　', e.actor + ' → ' + e.counterparty + '：' + e.trigger + '；' + (e.beforeKind ? CONCEPTS[e.beforeKind].zh : '—') + ' → ' + (e.afterKind ? CONCEPTS[e.afterKind].zh : '—') + (e.remedy ? '；救济：' + e.remedy : ''),
              h('button', { type: 'button', className: 'cd-iconbtn', title: '删除事件 ' + e.id, onClick: function () { removeEvent(e.id) } }, '×'))
          })
          : h('div', { className: 'cd-empty' }, '暂无事件。事件用于记录“什么行为/事件使何种位置改变”，例如许可、解除、撤销、违约。')
        const eventsCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '04 · 动态事件'), h('span', { className: 'cd-mini' }, '状态改变 + 触发 + 救济')),
          h('details', null,
            h('summary', { className: 'cd-linkbtn' }, '＋ 添加事件'),
            h('form', { onSubmit: addEvent },
              h('div', { className: 'cd-grid3' },
                h('div', null, h('label', { className: 'cd-label' }, '时间（可选）'), h('input', { className: 'cd-input', value: eventForm.time, onChange: function (e) { setEF('time', e.target.value) } })),
                h('div', null, h('label', { className: 'cd-label' }, '行动者'), h('select', { className: 'cd-select', value: safeActor, onChange: function (e) { setEF('actor', e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
                h('div', null, h('label', { className: 'cd-label' }, '相对人'), h('select', { className: 'cd-select', value: safeEventCp, onChange: function (e) { setEF('counterparty', e.target.value) } }, eventOthers.map(function (p) { return h('option', { key: p, value: p }, p) })))),
              h('label', { className: 'cd-label' }, '触发事件 / 行为'), h('input', { className: 'cd-input', value: eventForm.trigger, placeholder: '例：乙向甲送达合同解除通知', onChange: function (e) { setEF('trigger', e.target.value) } }),
              h('div', { className: 'cd-grid2' },
                h('div', null, h('label', { className: 'cd-label' }, '涉及事项'), h('input', { className: 'cd-input', value: eventForm.matter, placeholder: '例：货款支付请求', onChange: function (e) { setEF('matter', e.target.value) } })),
                h('div', null, h('label', { className: 'cd-label' }, '救济 / 后果（可选）'), h('input', { className: 'cd-input', value: eventForm.remedy, placeholder: '例：恢复原状或赔偿损失', onChange: function (e) { setEF('remedy', e.target.value) } }))),
              h('div', { className: 'cd-grid2' },
                h('div', null, h('label', { className: 'cd-label' }, '前位置'), h('select', { className: 'cd-select', value: eventForm.beforeKind, onChange: function (e) { setEF('beforeKind', e.target.value) } }, h('option', { value: '' }, '（不填）'), ORDER.map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) }))),
                h('div', null, h('label', { className: 'cd-label' }, '后位置'), h('select', { className: 'cd-select', value: eventForm.afterKind, onChange: function (e) { setEF('afterKind', e.target.value) } }, h('option', { value: '' }, '（不填）'), ORDER.map(function (k) { return h('option', { key: k, value: k }, CONCEPTS[k].zh + ' · ' + CONCEPTS[k].en) })))),
              h('div', { className: 'cd-toolbar-row' }, h('button', { type: 'submit', className: 'cd-btn cd-btn-primary' }, '＋ 添加事件')))),
          eventList)

        // ===================== 深度解析卡片 =====================
        function renderDeepCard() {
          const d = deep
          const pack = active ? audits[active.id] : null
          const llm = llmInfo
          const providers = llm && Array.isArray(llm.providers) ? llm.providers : []
          const models = llm && Array.isArray(llm.models) ? llm.models : []
          const modelIds = models.map(function (m) { return m.id })
          if (d.model && modelIds.indexOf(d.model) < 0) modelIds.unshift(d.model)
          const providerIds = providers.map(function (p) { return p.id })
          if (d.provider && providerIds.indexOf(d.provider) < 0) providerIds.unshift(d.provider)
          const withDocCount = library.cases.filter(function (c) { return c.documentText && String(c.documentText).trim() }).length
          const apiHint = apiInfo.checked && !apiInfo.ok
            ? h('div', { className: 'cd-doc-warn' }, '本机插件后端不可用：' + apiInfo.error + ' 深度解析依赖 DSH 客户端内置的插件后端（/dsh-claim-defense-matrix/api）；本地规则建模、上传识别与导出不受影响。')
            : null
          const modeHint = d.mode === 'host'
            ? (llm && llm.hostLlm === false
              ? '未检测到宿主 llm 服务（' + ((llm.warnings || []).join('；') || '宿主未配置模型') + '）；可改用 OpenAI 兼容接口（如本机 Ollama）。'
              : '复用 DSH 已配置的模型，密钥由宿主管理，无需填写。' + (llm && llm.defaultSelection ? ' 当前默认：' + llm.defaultSelection.provider + ' / ' + llm.defaultSelection.model : '（尚未读取到默认模型，可点刷新）'))
            : d.mode === 'openai'
              ? '调用 OpenAI 兼容 /chat/completions：本地 Ollama 默认 http://127.0.0.1:11434/v1（模型如 qwen2.5:7b）；云端填对应 baseUrl 与模型名。API Key 默认只驻留在本页内存与后端进程内存，勾选“把 API Key 保存到本机后端配置”才写入配置文件（接口不回显明文）。' + (d.hasSavedKey ? ' 后端已保存过 Key。' : '')
              : '仅本地规则：上传后由确定性规则生成初稿，不调用模型；深度解析按钮不可用。'
          const modeRow = h('div', { className: 'cd-grid3' },
            h('div', null,
              h('label', { className: 'cd-label' }, '解析方式'),
              h('select', { id: 'cd-deep-mode', className: 'cd-select', value: d.mode, onChange: function (e) { setDeepField('mode', e.target.value) } },
                h('option', { value: 'host' }, '宿主模型（复用 DSH 已配置模型，无需 Key）'),
                h('option', { value: 'openai' }, 'OpenAI 兼容接口（本地 Ollama / 云端）'),
                h('option', { value: 'local' }, '仅本地规则（0 token，不调用模型）'))),
            d.mode === 'host'
              ? h('div', null,
                h('label', { className: 'cd-label' }, '宿主 provider'),
                h('select', { id: 'cd-deep-provider', className: 'cd-select', value: d.provider || '', onChange: function (e) { setDeepField('provider', e.target.value) } },
                  h('option', { value: '' }, '（默认）'),
                  providerIds.map(function (id) { return h('option', { key: id, value: id }, id) })))
              : d.mode === 'openai'
                ? h('div', null,
                  h('label', { className: 'cd-label' }, '接口地址 baseUrl（含 /v1）'),
                  h('input', { id: 'cd-deep-openai-base', className: 'cd-input', value: d.baseUrl || '', placeholder: 'http://127.0.0.1:11434/v1', onChange: function (e) { setDeepField('baseUrl', e.target.value) } }))
                : h('div', null, h('label', { className: 'cd-label' }, '离线'), h('div', { className: 'cd-mini' }, '本地规则引擎已内置于页面，无需网络。')),
            d.mode === 'host'
              ? h('div', null,
                h('label', { className: 'cd-label' }, '宿主模型'),
                h('select', { id: 'cd-deep-model', className: 'cd-select', value: d.model || '', onChange: function (e) { setDeepField('model', e.target.value) } },
                  h('option', { value: '' }, '（默认）'),
                  modelIds.map(function (id) { return h('option', { key: id, value: id }, id) })))
              : d.mode === 'openai'
                ? h('div', null,
                  h('label', { className: 'cd-label' }, '模型名称'),
                  h('input', { id: 'cd-deep-openai-model', className: 'cd-input', value: d.cloudModel || '', placeholder: 'qwen2.5:7b', onChange: function (e) { setDeepField('cloudModel', e.target.value) } }))
                : h('div', null, h('label', { className: 'cd-label' }, '当前模型'), h('div', { className: 'cd-mini' }, '无（仅规则）')))
          const optionRow = h('div', { className: 'cd-grid3' },
            h('div', null,
              h('label', { className: 'cd-label' }, '扫描件 OCR（本地 OCR 服务）'),
              h('label', { className: 'cd-check', style: { marginTop: 0 } },
                h('input', { id: 'cd-deep-ocr-toggle', type: 'checkbox', checked: !!d.useOcr, onChange: function (e) { setDeepField('useOcr', !!(e && e.target && e.target.checked)) } }),
                'PDF 某页文字少于 30 字时调用 OCR'),
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 4 } },
                h('input', { id: 'cd-deep-ocr-url', className: 'cd-input', style: { flex: '1 1 160px' }, value: d.ocrUrl || '', placeholder: 'http://127.0.0.1:8866/ocr', onChange: function (e) { setDeepField('ocrUrl', e.target.value) } }),
                h('button', { type: 'button', id: 'cd-deep-ocr-check', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: checkOcr }, '检测 OCR 服务')),
              ocrCheck ? h('div', { className: 'cd-mini', style: { marginTop: 4 } }, ocrCheck.ok ? ('OCR 服务' + (ocrCheck.service && ocrCheck.service.ready === false ? '在线（引擎尚未加载）' : '就绪')) : ('OCR 不可用：' + (ocrCheck.error || ocrCheck.hint || ('HTTP ' + ocrCheck.status)))) : null),
            h('div', null,
              h('label', { className: 'cd-label' }, '抽取选项'),
              h('label', { className: 'cd-check', style: { marginTop: 0 } },
                h('input', { id: 'cd-deep-critic', type: 'checkbox', checked: d.llmCritic !== false, onChange: function (e) { setDeepField('llmCritic', !!(e && e.target && e.target.checked)) } }),
                'LLM Critic 复核（额外 1 次模型调用）'),
              h('label', { className: 'cd-check' },
                h('input', { id: 'cd-deep-auto', type: 'checkbox', checked: !!d.autoDeep, onChange: function (e) { setDeepField('autoDeep', !!(e && e.target && e.target.checked)) } }),
                '上传后立即深度解析（默认关闭，按需计费）')),
            h('div', null,
              h('label', { className: 'cd-label' }, '设置'),
              d.mode === 'openai'
                ? h('input', { id: 'cd-deep-apikey', type: 'password', autoComplete: 'off', className: 'cd-input', style: { marginBottom: 4 }, value: d.apiKey || '', placeholder: d.hasSavedKey ? '后端已保存 Key（留空则沿用已保存值）' : '本地 Ollama 可留空；云端填 API Key', onChange: function (e) { setDeepField('apiKey', e.target.value) } })
                : null,
              d.mode === 'openai'
                ? h('label', { className: 'cd-check', style: { marginTop: 0 } },
                  h('input', { id: 'cd-deep-save-key', type: 'checkbox', checked: !!d.saveApiKey, onChange: function (e) { setDeepField('saveApiKey', !!(e && e.target && e.target.checked)) } }),
                  '把 API Key 保存到本机后端配置')
                : null,
              h('div', { className: 'cd-toolbar-row', style: { marginTop: 4 } },
                h('button', { type: 'button', id: 'cd-deep-save', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: saveDeepSettings }, '保存设置到后端'),
                d.mode === 'host' ? h('button', { type: 'button', id: 'cd-deep-refresh', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { refreshModels(false) } }, '↻ 刷新宿主模型') : null)))
          const actionRow = h('div', { className: 'cd-toolbar-row' },
            h('button', { type: 'button', id: 'cd-deep-run', className: 'cd-btn cd-btn-primary', disabled: running || d.mode === 'local' || !active.documentText, onClick: runDeepActive }, '▶ 深度解析当前案例'),
            h('button', { type: 'button', id: 'cd-deep-batch', className: 'cd-btn cd-btn-ghost', disabled: running || d.mode === 'local' || withDocCount === 0, onClick: runDeepBatch }, '▶▶ 批量深度解析（' + withDocCount + ' 个有原文的案例）'),
            h('button', { type: 'button', id: 'cd-deep-cancel', className: 'cd-btn cd-btn-ghost', disabled: !running, onClick: cancelDeep }, '■ 取消'),
            h('span', { className: 'cd-mini' }, active.documentText ? (d.mode === 'local' ? '当前为仅本地规则' : '将调用：' + modelLabelOf(d)) : '当前案例无原文，请先上传文书'))
          const progressBox = run ? h('div', { className: 'cd-progress', id: 'cd-deep-progress' },
            h('div', { className: 'cd-progress-bar' }, h('i', { style: { width: Math.max(0, Math.min(100, Number(run.percent) || 0)) + '%' } })),
            h('div', null, (run.batch ? '批量 ' + run.batch.index + '/' + run.batch.total + ' · ' : '') + Math.round(Number(run.percent) || 0) + '% · ' + (run.message || '')),
            run.running ? null : h('div', { className: 'cd-mini', style: { marginTop: 4 } }, '状态：' + (run.phase === 'done' ? '完成' : run.phase === 'aborted' ? '已取消' : run.phase === 'error' ? '出错' : '空闲'))) : null
          const auditRow = pack ? h('div', { className: 'cd-doc-meta', style: { marginTop: 8, alignItems: 'center' } },
            h('span', null, '最近一次深度解析：' + (pack.model || (pack.audit && pack.audit.model) || '模型')),
            pack.promptVersion ? h('span', null, pack.promptVersion) : null,
            pack.schemaVersion ? h('span', null, pack.schemaVersion) : null,
            pack.audit && Array.isArray(pack.audit.calls) ? h('span', null, '模型调用 ' + pack.audit.calls.length + ' 次') : null,
            h('span', null, '待人工确认 ' + ((pack.pendingReview || []).length) + ' 条'),
            h('button', { type: 'button', id: 'cd-deep-audit-download', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: downloadAudit }, '下载审计包 JSON'),
            h('button', { type: 'button', id: 'cd-deep-audit-save', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: saveAuditBackend }, '审计包落盘到本机'))
            : h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '当前案例尚未运行深度解析。每次运行的 prompt、模型原始输出、Critic 问题与待确认队列都保存在本页内存的审计包中（不写入 localStorage、不上传），可下载 JSON 或由本机后端落盘，用于论文复现。')
          const warningsBox = pack && pack.warnings && pack.warnings.length
            ? h('details', { className: 'cd-unmatched' },
              h('summary', null, '解析警告（' + pack.warnings.length + '）'),
              h('ul', { className: 'cd-issue-list' }, pack.warnings.map(function (w, i) { return h('li', { key: i }, w) })))
            : null
          return h('section', { className: 'cd-card cd-deep-card', id: 'cd-deep-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '深度解析 · 模型结构化抽取（可选 · 按需计费）'),
              h('span', { className: 'cd-mini' }, (apiInfo.checked ? (apiInfo.ok ? '本机后端已连接' : '本机后端不可用') : '正在检测本机后端…') + ' · 当前：' + (d.mode === 'local' ? '仅本地规则' : modelLabelOf(d)))),
            apiHint,
            modeRow,
            optionRow,
            h('div', { className: 'cd-mini', style: { marginTop: 8 } }, modeHint),
            actionRow,
            progressBox,
            auditRow,
            warningsBox)
        }
        const deepCard = renderDeepCard()

        // ===================== 核心矩阵（沿用 v1 交互） =====================
        const matrixCard = h('section', { className: 'cd-card cd-matrix-focus' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '05 · 核心 · 请求权—抗辩矩阵（主张方 → 相对方 × 8 位置）'),
            h('span', { className: 'cd-mini' }, '只计明示主张 · 蓝标为对方同事项交锋主张')),
          h('div', { className: 'cd-toolbar-row', style: { marginTop: 0, marginBottom: 10 } },
            h('span', { className: 'cd-mini' }, '查看：'),
            h('select', { className: 'cd-select', style: { maxWidth: 150 }, value: safePairHolder, onChange: function (e) { setPairHolder(e.target.value); setSelected(null) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) })),
            h('span', { className: 'cd-mini' }, '向'),
            h('select', { className: 'cd-select', style: { maxWidth: 150 }, value: safePairOther, onChange: function (e) { setPairOther(e.target.value); setSelected(null) } }, pairOthers.map(function (p) { return h('option', { key: p, value: p }, p) }))),
          (function () {
            const row = analysis && !analysis.error ? analysis.rows.find(function (r) { return r.party === safePairHolder && r.other === safePairOther }) : null
            if (!row) return h('div', { className: 'cd-empty' }, '选择一对主体后显示矩阵。')
            const headCells = [h('div', { key: 'corner', className: 'cd-mlabel' }, '主张方 → 相对方')].concat(ORDER.map(function (k) {
              return h('div', { key: k, className: 'cd-mheadcell' + (CONCEPTS[k].tier === 'second' ? ' is-second' : '') }, h('span', { className: 'cd-zh' }, CONCEPTS[k].zh), h('span', { className: 'cd-en' }, CONCEPTS[k].en))
            }))
            const cells = row.cells.map(function (cell) {
              const cls = ['cd-cell']
              if (cell.explicit.length) cls.push('has-explicit')
              if (cell.incoming.length) cls.push('has-derived')
              if (selected && selected.party === row.party && selected.other === row.other && selected.kind === cell.kind) cls.push('is-selected')
              return h('button', { key: cell.kind, type: 'button', className: cls.join(' '), title: row.party + ' 对 ' + row.other + ' 的' + CONCEPTS[cell.kind].zh, onClick: function () { selectCell(row.party, row.other, cell.kind) } },
                cell.explicit.length ? h('span', { className: 'cd-chip' }, '明示 ' + cell.explicit.length) : null,
                cell.incoming.length ? h('span', { className: 'cd-chip cd-chip-de' }, '对方交锋 ' + cell.incoming.length) : null,
                !cell.explicit.length && !cell.incoming.length ? h('span', { className: 'cd-dash' }, '·') : null)
            })
            return h('div', { className: 'cd-matrix-scroll' },
              h('div', { className: 'cd-mrow cd-mhead' }, headCells),
              h('div', { className: 'cd-mrow' }, h('div', { className: 'cd-party' }, row.party, h('small', null, '向 ' + row.other)), cells))
          })(),
          (function () {
            if (!selected || !analysis || analysis.error) return h('div', { className: 'cd-selected cd-selected-empty' }, '点击矩阵任一格或主张标签：查看释义、证明责任分配、同主体互斥项、本条来源以及对方同事项的交锋主张。')
            const row = analysis.rows.find(function (r) { return r.party === selected.party && r.other === selected.other })
            const cell = row && row.cells.find(function (c) { return c.kind === selected.kind })
            if (!cell) return null
            const sc = CONCEPTS[cell.kind]
            const guide = GUIDES[cell.kind]
            const ref = CORE.reference(cell.kind)
            const reasons = []
            cell.explicit.forEach(function (f) {
              reasons.push(h('div', { key: 'ex-' + f.id, className: 'cd-why-item' }, h('b', null, '明示 ' + f.id), (f.courtView ? '（法院：' + courtViewLabelOf(f.courtView) + '）' : ''), '：就「' + f.matter + '」，' + fillRoles(guide.rationale, row.party, row.other) + (f.note ? '（备注：' + f.note + '）' : '')))
            })
            cell.incoming.forEach(function (f) {
              reasons.push(h('div', { key: 'in-' + f.id, className: 'cd-why-item' }, h('b', null, '对方交锋 ' + f.id), '：' + row.other + ' 在同一事项「' + f.matter + '」提出「' + CONCEPTS[f.kind].zh + '」——' + (f.note || f.matter)))
            })
            return h('div', { className: 'cd-selected' },
              h('div', { className: 'cd-selected-kicker' }, '已选位置'),
              h('div', { className: 'cd-selected-title' }, row.party + ' 对 ' + row.other + ' · ' + sc.zh + ' ', h('small', null, sc.en + ' · ' + sc.alias)),
              h('p', null, sc.meaning),
              h('div', { className: 'cd-selected-row' }, h('b', null, '举证责任：'), ref.burden),
              h('div', { className: 'cd-selected-row' }, h('b', null, '规则关系：'), '同主体互斥项：' + (sc.incompatible.length ? sc.incompatible.map(function (k) { return CONCEPTS[k].zh }).join('、') : '无（与其他位置按审查顺位或备位分层处理）') + '　｜　' + (sc.tier === 'second' ? '第二阶（抗辩防御线）' : '第一阶（发生与变动主线）')),
              reasons.length ? h('div', { className: 'cd-why-list' }, reasons) : h('div', { className: 'cd-guide-empty' }, '这一格暂无明示来源；可按下方判断标准与要件把主张录进来。'),
              h('div', { className: 'cd-guide-grid' },
                h('div', { className: 'cd-guide-box' }, h('div', { className: 'cd-guide-title' }, '为什么归入「' + sc.zh + '」？'), h('div', { className: 'cd-guide-standard' }, guide.standard), h('div', { className: 'cd-caution' }, '注意：' + guide.caution)),
                h('div', { className: 'cd-guide-box' }, h('div', { className: 'cd-guide-title' }, '成立 / 改为「' + sc.zh + '」需要什么？'), h('ul', { className: 'cd-needs' }, guide.requirements.map(function (n, i) { return h('li', { key: i }, n) })))))
          })(),
          (function () {
            if (!analysis || analysis.error) return null
            const links = analysis.contestations.filter(function (c) { return c.claimant === safePairHolder && c.defender === safePairOther || c.defender === safePairHolder && c.claimant === safePairOther })
            if (!links.length) return h('div', { className: 'cd-mini', style: { marginTop: 10 } }, '当前主体对暂无跨主体对抗连线（双方对同一事项分别提出进攻与防御主张时会自动连线）。')
            return h('div', { style: { marginTop: 14 } },
              h('div', { className: 'cd-subtitle', style: { marginBottom: 6 } }, '跨主体争点对抗连线（' + links.length + '）'),
              links.map(function (c) {
                return h('div', { key: c.id, className: 'cd-event' },
                  h('b', null, c.id + (c.type === 'rebuttal' ? ' · 再抗辩' : ' · 攻防')), '　', c.claimant + '：「' + CONCEPTS[c.claimKind].zh + '」 ↔ ' + c.defender + '：「' + CONCEPTS[c.defenseKind].zh + '」',
                  h('div', { className: 'cd-mini', style: { marginTop: 3 } }, '争点焦点：' + c.issueFocus + (c.courtView ? ' ｜ 法院态度：' + c.courtView : '')))
              }))
          })(),
          h('div', { className: 'cd-tags', style: { marginTop: 10 } }, PAIRS.map(function (p) { return h('span', { key: p.id, className: 'cd-mini' }, p.label) })))

        const matters = analysis && !analysis.error && analysis.matters.length
          ? analysis.matters.map(function (m) {
            return h('article', { key: m.key, className: 'cd-matter is-' + m.status },
              h('div', { className: 'cd-matter-head' },
                h('div', { className: 'cd-matter-title' }, h('b', null, '事项'), m.label + (m.event ? ' / ' + m.event : '')),
                h('span', { className: 'cd-badge ' + (m.status === 'conflict' ? 'cd-badge-conflict' : m.status === 'warning' ? 'cd-badge-warning' : m.status === 'contested' ? 'cd-badge-consistent' : '') }, m.statusLabel)),
              m.sides.map(function (side) {
                return h('div', { key: side.party + '|' + side.other, className: 'cd-side' },
                  h('div', { className: 'cd-side-title' }, side.party + ' 对 ' + side.other),
                  h('div', { className: 'cd-side-row' }, side.explicit.length ? side.explicit.map(function (f) { return h('span', { key: f.id, className: 'cd-tag' }, CONCEPTS[f.kind].zh + ' · ' + f.id) }) : h('span', { className: 'cd-mini' }, '无')))
              }),
              m.reviewAdvice ? h('div', { className: 'cd-mini', style: { marginTop: 6, color: '#bcd3f2' } }, m.reviewAdvice) : null,
              m.issues.map(function (issue, i) { return h('div', { key: i, className: 'cd-issue ' + issue.level }, (issue.level === 'error' ? '冲突 · ' : '提示 · ') + issue.message) }))
          })
          : h('div', { className: 'cd-empty' }, '暂无事项。只有同一事项（matter）与同一法律阶段/主备位（event）的主张会互相比对。')
        const transRows = analysis && !analysis.error && analysis.translations.length
          ? analysis.translations.map(function (t) {
            return h('div', { key: t.factId, className: 'cd-trans' },
              h('b', null, t.factId + '「' + t.label + '」'), ' → 录入：' + t.kindLabel + '；候选：' + (t.candidateLabels.length ? t.candidateLabels.join(' / ') : '未内置') + '；信任度：' + t.confidence + '；状态：' + (TSTATUS[t.status] || t.status),
              h('small', null, t.caveat))
          })
          : h('div', { className: 'cd-empty' }, '未填写中文法分类。工具不会把“请求权/形成权/抗辩权”机械等同于单一位置。')
        const compareCard = h('section', { className: 'cd-card' },
          h('div', { className: 'cd-panel-head' },
            h('h2', { className: 'cd-panel-title' }, '06 · 一致性校验与中文法分类对照'),
            h('span', { className: 'cd-mini' }, '同主体查矛盾 · 跨主体识争点')),
          h('div', { className: 'cd-compare-section' },
            h('h3', { className: 'cd-subtitle' }, '事项组校验与审查顺位'),
            h('div', { className: 'cd-mini', style: { marginBottom: 8 } }, '同主体正面矛盾才判为冲突；跨主体攻防对抗识别为争点；备位抗辩请用「顺位/主备位」分栏。'),
            matters),
          h('div', { className: 'cd-compare-section' },
            h('h3', { className: 'cd-subtitle' }, '中文法分类对照（只作候选）'),
            h('div', { className: 'cd-mini', style: { marginBottom: 8 } }, '分类 ≠ 规范正当性。'),
            transRows,
            h('div', { className: 'cd-fact-sub', style: { marginTop: 8 } }, '看的是攻防立场与要件，不是标签：先区分「否认事实」与「规范抗辩」，再按发生 → 障碍 → 消灭 → 阻止/行使 → 再抗辩 → 救济的顺位审查。')))

        const exportCard = h('section', { className: 'cd-card cd-export' },
          h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '08 · 当前案例导出'), h('span', { className: 'cd-mini' }, 'Markdown · 本地生成')),
          h('div', { className: 'cd-export-actions' },
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: copyMemo }, '复制 Markdown'),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: downloadMemo }, '下载 .md'),
            h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: downloadReasoning }, '下载说理报告 .md')),
          h('details', { className: 'cd-memo-details' }, h('summary', null, '展开 Markdown 预览'), h('pre', { className: 'cd-memo' }, analysis && !analysis.error ? analysis.markdown : '当前案例存在错误，无法生成预览。')))

        // ===================== 标签页：权利义务 · 诉请 =====================
        function renderObligationsTab() {
          const claims = active.claims || []
          const obligations = active.obligations || []
          const claimsCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '诉请清单（claims）· 裁判结果'),
              h('span', { className: 'cd-mini' }, claims.length + ' 项 · 结果口径：支持 / 部分支持 / 不支持 / 法院未回应')),
            claims.length
              ? h('div', { className: 'cd-obl-list' }, claims.map(function (cl) {
                return h('div', { key: cl.id, className: 'cd-obl-item' },
                  h('div', { className: 'cd-fact-top' },
                    h('span', { className: 'cd-fid' }, cl.id),
                    h('span', { className: 'cd-fact-holder' }, (cl.claimant || '') + ' → ' + (cl.respondent || '')),
                    cl.amount ? h('span', { className: 'cd-badge' }, '金额 ' + cl.amount) : null,
                    cl.proceduralStage ? h('span', { className: 'cd-badge cd-badge-muted' }, cl.proceduralStage) : null,
                    h('button', { type: 'button', className: 'cd-iconbtn', title: '删除诉请 ' + cl.id, onClick: function () { removeClaim(cl.id) } }, '×')),
                  h('div', { className: 'cd-fact-matter' }, cl.text),
                  h('div', { className: 'cd-grid3' },
                    h('div', null, h('label', { className: 'cd-label' }, '裁判结果 outcome'),
                      h('select', { className: 'cd-select', 'data-claim-outcome': cl.id, value: courtViewLabelOf(cl.outcome), onChange: function (e) { updateClaim(cl.id, { outcome: e.target.value }) } },
                        h('option', { value: '' }, '（未标注）'),
                        COURT_VIEW_OPTIONS.map(function (v) { return h('option', { key: v, value: v }, v) }))),
                    h('div', null, h('label', { className: 'cd-label' }, '结果理由（可选）'),
                      h('input', { className: 'cd-input', value: cl.outcomeReason || '', placeholder: '例：本院认为……予以支持', onChange: function (e) { updateClaim(cl.id, { outcomeReason: e.target.value }) } })),
                    h('div', null, h('label', { className: 'cd-label' }, '诉请依据（可选）'),
                      h('input', { className: 'cd-input', value: cl.basis || '', placeholder: '例：民法典第577条 / 借款合同第3条', onChange: function (e) { updateClaim(cl.id, { basis: e.target.value }) } }))),
                  h('div', { className: 'cd-fact-sub', style: { marginTop: 4 } }, [
                    cl.outcomeQuote ? '裁判理由引文：“' + cl.outcomeQuote + '”' : '',
                    cl.quote ? '诉请引文：“' + cl.quote + '”' : '',
                    cl.page ? '第 ' + cl.page + ' 页' : '',
                    cl.verification ? '核验：' + verifLabel(cl.verification) : '',
                  ].filter(Boolean).join(' · ')))
              }))
              : h('div', { className: 'cd-empty' }, '暂无诉请。可手工添加，或由深度解析 Pass 1 自动识别；要件检视与采纳率都要以诉请为锚点。'),
            h('details', null,
              h('summary', { className: 'cd-linkbtn' }, '＋ 添加诉请'),
              h('form', { onSubmit: submitClaim },
                h('div', { className: 'cd-grid3' },
                  h('div', null, h('label', { className: 'cd-label' }, '诉请方'), h('select', { id: 'cd-claim-claimant', className: 'cd-select', value: claimClaimant, onChange: function (e) { setClaimField('claimant', e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
                  h('div', null, h('label', { className: 'cd-label' }, '相对方'), h('select', { className: 'cd-select', value: claimRespondent, onChange: function (e) { setClaimField('respondent', e.target.value) } }, claimOthers.map(function (p) { return h('option', { key: p, value: p }, p) }))),
                  h('div', null, h('label', { className: 'cd-label' }, '金额（可选）'), h('input', { className: 'cd-input', value: claimDraft.amount, placeholder: '例：200000', onChange: function (e) { setClaimField('amount', e.target.value) } }))),
                h('label', { className: 'cd-label' }, '诉请内容'), h('input', { id: 'cd-claim-text', className: 'cd-input', value: claimDraft.text, placeholder: '例：请求判令被告偿还借款本金20万元及利息', onChange: function (e) { setClaimField('text', e.target.value) } }),
                h('label', { className: 'cd-label' }, '诉请依据（可选）'), h('input', { className: 'cd-input', value: claimDraft.basis, placeholder: '例：民法典第667条、第675条', onChange: function (e) { setClaimField('basis', e.target.value) } }),
                h('div', { className: 'cd-toolbar-row' }, h('button', { type: 'submit', className: 'cd-btn cd-btn-primary' }, '＋ 添加诉请')))))

          const obligationForm = h('form', { className: 'cd-subpanel', onSubmit: submitObligation },
            h('div', { className: 'cd-subhead' },
              h('h3', { className: 'cd-subtitle' }, oblEditId ? '编辑实体义务 ' + oblEditId : '添加实体义务（双账本 · 账本 A）'),
              h('span', { className: 'cd-mini' }, '只记录当事人之间真实存在的债权债务/给付义务，不把诉讼主张写成已确定义务')),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '债务人 debtor'), h('select', { id: 'cd-obl-debtor', className: 'cd-select', value: oblDebtor, onChange: function (e) { setOblField('debtor', e.target.value) } }, parties.map(function (p) { return h('option', { key: p, value: p }, p) }))),
              h('div', null, h('label', { className: 'cd-label' }, '债权人 creditor'), h('select', { id: 'cd-obl-creditor', className: 'cd-select', value: oblCreditor, onChange: function (e) { setOblField('creditor', e.target.value) } }, oblCreditorCands.map(function (p) { return h('option', { key: p, value: p }, p) }))),
              h('div', null, h('label', { className: 'cd-label' }, '义务人类型'), h('select', { className: 'cd-select', value: oblDraft.obligorType || '主债务人', onChange: function (e) { setOblField('obligorType', e.target.value) } }, OBLIGOR_TYPES.map(function (v) { return h('option', { key: v, value: v }, v) })))),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '义务类型'), h('select', { className: 'cd-select', value: oblDraft.obligationType || '给付金钱', onChange: function (e) { setOblField('obligationType', e.target.value) } }, OBLIGATION_TYPES.map(function (v) { return h('option', { key: v, value: v }, v) }))),
              h('div', null, h('label', { className: 'cd-label' }, '事项 / 标的'), h('input', { className: 'cd-input', value: oblDraft.matter, placeholder: '例：借款本金', onChange: function (e) { setOblField('matter', e.target.value) } })),
              h('div', null, h('label', { className: 'cd-label' }, '金额（可选，元）'), h('input', { className: 'cd-input', value: oblDraft.amount, placeholder: '例：200000', onChange: function (e) { setOblField('amount', e.target.value) } }))),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '履行期（可选）'), h('input', { className: 'cd-input', value: oblDraft.dueDate, placeholder: 'YYYY-MM-DD', onChange: function (e) { setOblField('dueDate', e.target.value) } })),
              h('div', null, h('label', { className: 'cd-label' }, '来源类型'), h('select', { className: 'cd-select', value: oblDraft.sourceType || '合同', onChange: function (e) { setOblField('sourceType', e.target.value) } }, SOURCE_TYPES.map(function (v) { return h('option', { key: v, value: v }, v) }))),
              h('div', null, h('label', { className: 'cd-label' }, '义务状态'), h('select', { className: 'cd-select', value: oblDraft.status || '存续', onChange: function (e) { setOblField('status', e.target.value) } }, OBLIGATION_STATUS.map(function (v) { return h('option', { key: v, value: v }, v) })))),
            h('label', { className: 'cd-label' }, '义务内容'), h('input', { id: 'cd-obl-content', className: 'cd-input', value: oblDraft.content, placeholder: '例：乙应于2023年6月1日前向甲偿还借款本金20万元', onChange: function (e) { setOblField('content', e.target.value) } }),
            h('label', { className: 'cd-label' }, '来源依据（可选）'), h('input', { className: 'cd-input', value: oblDraft.sourceBasis, placeholder: '例：借款合同第3条 / 民法典第667条', onChange: function (e) { setOblField('sourceBasis', e.target.value) } }),
            h('div', { className: 'cd-toolbar-row' },
              h('button', { type: 'submit', id: 'cd-obl-submit', className: 'cd-btn cd-btn-primary' }, oblEditId ? '保存修改 ' + oblEditId : '＋ 添加义务'),
              oblEditId ? h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: cancelEditObligation }, '取消编辑') : null))

          const obligationCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '实体权利义务账本（obligations）'),
              h('span', { className: 'cd-mini' }, obligations.length + ' 条 · 与攻防事实分账记录，用于义务三元组评测')),
            obligations.length
              ? h('div', { className: 'cd-obl-list', style: { marginBottom: 12 } }, obligations.map(function (o) {
                const nb = Array.isArray(o.normBasis) ? o.normBasis.join('、') : (o.normBasis || '')
                return h('div', { key: o.id, className: 'cd-obl-item' },
                  h('div', { className: 'cd-fact-top' },
                    h('span', { className: 'cd-fid' }, o.id),
                    o.claimId ? h('span', { className: 'cd-badge cd-badge-muted' }, '诉请 ' + o.claimId) : null,
                    h('span', { className: 'cd-fact-holder' }, (o.debtor || '') + ' → ' + (o.creditor || '') + ' · ' + (o.obligationType || '')),
                    o.status ? h('span', { className: 'cd-badge' }, o.status) : null,
                    o.annotationStatus === '人工已核' ? h('span', { className: 'cd-badge cd-badge-ok' }, '人工已核') : h('span', { className: 'cd-badge cd-badge-muted' }, '机器初稿'),
                    h('button', { type: 'button', className: 'cd-iconbtn', title: '删除义务 ' + o.id, onClick: function () { removeObligation(o.id) } }, '×')),
                  h('div', { className: 'cd-fact-matter' }, o.content || o.matter || ''),
                  h('div', { className: 'cd-fact-sub' }, [
                    o.amount ? '金额：' + o.amount + (o.amountUnit || '') : '',
                    o.dueDate ? '履行期：' + o.dueDate : '',
                    o.sourceType ? '来源：' + o.sourceType + (o.sourceBasis ? '（' + o.sourceBasis + '）' : '') : '',
                    o.obligorType ? '义务人类型：' + o.obligorType : '',
                    o.matter ? '事项：' + o.matter : '',
                    nb ? '规范：' + nb : '',
                    o.verification ? '核验：' + verifLabel(o.verification) : '',
                    o.page ? '第 ' + o.page + ' 页' : '',
                  ].filter(Boolean).join(' · ')),
                  o.quote ? h('div', { className: 'cd-fact-sub', style: { marginTop: 3 } }, '原文“' + o.quote + '”') : null,
                  h('div', { className: 'cd-toolbar-row', style: { marginTop: 6 } },
                    h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { locateInDoc(o, o.id) } }, '查看原文'),
                    o.annotationStatus === '人工已核' ? null : h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { markOblVerified(o.id) } }, '标为人工已核'),
                    h('button', { type: 'button', className: 'cd-btn cd-btn-ghost cd-btn-sm', onClick: function () { startEditObligation(o) } }, '编辑')))
              }))
              : h('div', { className: 'cd-empty', style: { marginBottom: 12 } }, '暂无实体义务条目。深度解析会按诉请抽取借贷/买卖/保证等实体义务；也可手工添加。'),
            obligationForm)
          return h('div', null, claimsCard, obligationCard)
        }

        // ===================== 标签页：要件检视与说理 =====================
        function renderReasoningTab() {
          const rep = active.reasoning || null
          const baseDates = active.legalDates || {}
          const reviews = rep && Array.isArray(rep.claimReviews) ? rep.claimReviews : []
          const critics = rep && Array.isArray(rep.criticFindings) ? rep.criticFindings : []
          const headline = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '要件检视与说理（确定性规则 + Critic 复核）'),
              h('span', { className: 'cd-mini' }, rep ? ((rep.templateLabel || '') + (rep.generatedAt ? ' · 生成于 ' + rep.generatedAt : '')) : '尚未生成')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('button', { type: 'button', id: 'cd-reasoning-generate', className: 'cd-btn cd-btn-primary', onClick: generateReasoning }, '↻ 生成本地要件检视'),
              h('button', { type: 'button', id: 'cd-reasoning-download', className: 'cd-btn cd-btn-ghost', onClick: downloadReasoning }, '⇩ 下载说理报告 .md'),
              h('span', { className: 'cd-mini' }, '基于当前条目与本地要件模板（借贷/买卖/合同通则/保证/侵权），按关键词与八位置归属；不调用模型。')),
            rep ? h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '请求权基础线索：' + (rep.basisLabel || '未识别') + '；要件模板：' + (rep.templateLabel || rep.templateId || '') + '；关键日期：事实/合同 ' + (baseDates.factDate || baseDates.contractDate || '未填') + ' · 受理 ' + (baseDates.filingDate || '未填') + ' · 裁判 ' + (baseDates.judgmentDate || '未填')) : null,
            h('div', { className: 'cd-mini', style: { marginTop: 6 } }, rep && rep.method ? '方法：' + rep.method : '深度解析会自动生成要件树；手工案例可点「生成本地要件检视」。'))

          const criticCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, 'Critic 复核问题'), h('span', { className: 'cd-mini' }, critics.length + ' 条')),
            critics.length
              ? h('ul', { className: 'cd-issue-list' }, critics.map(function (it, i) {
                return h('li', { key: i }, '[' + (it.severity || 'medium') + '] ' + (it.message || '') + ((it.relatedIds || []).length ? '（关联：' + it.relatedIds.join('、') + '）' : '') + (it.type ? ' · ' + it.type : '') + (it.source === 'llm' ? ' · LLM' : ''))
              }))
              : h('div', { className: 'cd-empty' }, '暂无复核问题（运行深度解析或「生成本地要件检视」后生成；确定性问题：法条时点不适用/日期缺失、法院态度缺说理引文、备位缺假设语气、诉请结果缺失、防御条目法院态度缺失、要件事实缺失等）。'))

          const reviewCards = reviews.length
            ? reviews.map(function (cr) {
              return h('section', { key: cr.claimId, className: 'cd-card' },
                h('div', { className: 'cd-panel-head' },
                  h('h2', { className: 'cd-panel-title' }, '诉请 ' + (cr.claimId || '') + '：' + (cr.claimText || '')),
                  h('span', { className: 'cd-mini' }, (cr.claimant || '') + ' → ' + (cr.respondent || '') + ' · 裁判结果：' + (cr.outcome || '未标注') + ' · ' + (cr.overall || ''))),
                h('div', { className: 'cd-table-wrap' },
                  h('table', { className: 'cd-table' },
                    h('thead', null, h('tr', null, ['要件', '侧别', '举证方', '状态', '匹配条目', '分析', '规范'].map(function (t) { return h('th', { key: t }, t) }))),
                    h('tbody', null, (cr.elements || []).map(function (e) {
                      const ids = (e.matchedFactIds || []).concat(e.matchedDefenseIds || [])
                      return h('tr', { key: e.elementId || e.name },
                        h('td', null, e.name || ''),
                        h('td', null, e.side || ''),
                        h('td', null, e.burdenParty || ''),
                        h('td', null, e.statusLabel || e.status || ''),
                        h('td', null, ids.length ? ids.join('、') : '—'),
                        h('td', null, e.analysis || ''),
                        h('td', null, (e.normCitations || []).join('、')))
                    })))),
                (cr.unassignedFactIds && cr.unassignedFactIds.length) ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '未归入任何要件的条目：' + cr.unassignedFactIds.join('、')) : null,
                cr.summary ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '要件小结：共 ' + cr.summary.total + ' 项；获支持/部分支持 ' + cr.summary.established + '；争点/抗辩回应 ' + cr.summary.contested + '；未见对应主张 ' + cr.summary.missing) : null)
            })
            : h('div', { className: 'cd-empty' }, '尚未生成要件检视。点击上方「生成本地要件检视」，或先运行深度解析（会一并生成要件树与 Critic 问题）。')

          const normCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' },
              h('h2', { className: 'cd-panel-title' }, '本地法条检索与时点适用（RAG）'),
              h('span', { className: 'cd-mini' }, '内置 ' + (KB.NORMS ? KB.NORMS.length : 0) + ' 条 · 不联网 · 缺日期判 unknown_date')),
            h('div', { className: 'cd-grid3' },
              h('div', null, h('label', { className: 'cd-label' }, '检索词 / 条号'), h('input', { id: 'cd-norm-query', className: 'cd-input', value: normQuery, placeholder: '例：民间借贷 利率 / 第577条 / 诉讼时效', onChange: function (e) { setNormQuery(e.target.value) } })),
              h('div', null, h('label', { className: 'cd-label' }, '法律事实/合同日期（可覆盖）'), h('input', { id: 'cd-norm-factdate', className: 'cd-input', value: normDates.factDate, placeholder: baseDates.factDate || baseDates.contractDate || 'YYYY-MM-DD', onChange: function (e) { setNormDates(function (prev) { return Object.assign({}, prev, { factDate: e.target.value }) }) } })),
              h('div', null, h('label', { className: 'cd-label' }, '一审受理日期（可覆盖）'), h('input', { id: 'cd-norm-filingdate', className: 'cd-input', value: normDates.filingDate, placeholder: baseDates.filingDate || 'YYYY-MM-DD', onChange: function (e) { setNormDates(function (prev) { return Object.assign({}, prev, { filingDate: e.target.value }) }) } }))),
            h('div', { className: 'cd-toolbar-row' },
              h('button', { type: 'button', id: 'cd-norm-search', className: 'cd-btn cd-btn-primary', onClick: searchNormNow }, '检索本地法条库'),
              h('input', { id: 'cd-norm-judgmentdate', className: 'cd-input', style: { maxWidth: 190 }, value: normDates.judgmentDate, placeholder: '裁判日期 ' + (baseDates.judgmentDate || 'YYYY-MM-DD'), onChange: function (e) { setNormDates(function (prev) { return Object.assign({}, prev, { judgmentDate: e.target.value }) }) } }),
              h('span', { className: 'cd-mini' }, '民间借贷解释按一审受理日期选版本（2020-08-20 / 2021-01-01 两次修正），跨 2020-08-20 合同提示利率分段；未填日期不会默认视为适用。')),
            normResults ? h('div', { style: { marginTop: 10 } },
              h('div', { className: 'cd-mini', style: { marginBottom: 4 } }, '检索「' + normResults.query + '」：' + normResults.items.length + ' 条；时点参数：事实 ' + (normResults.dates.factDate || '未填') + ' / 受理 ' + (normResults.dates.filingDate || '未填') + ' / 裁判 ' + (normResults.dates.judgmentDate || '未填')),
              normResults.items.length ? normResults.items.map(function (n) {
                const txt = String(n.text || '')
                return h('div', { key: n.normId || n.id, className: 'cd-norm-item' },
                  h('div', { className: 'cd-norm-title' }, n.citation + '　' + (n.docNumber || '') + (n.version ? ' ' + n.version : '')),
                  h('div', { className: 'cd-fact-sub', style: { marginTop: 2 } }, (n.fullLaw || n.law || '') + '｜有效期间 ' + (n.effectiveFrom || '?') + ' ~ ' + (n.effectiveTo || '现行（或附条件）')),
                  h('div', { style: { marginTop: 3 } },
                    h('span', { className: 'cd-badge ' + (/applicable|general/.test(String(n.applicability || '')) ? 'cd-badge-ok' : n.applicability === 'inapplicable' ? 'cd-badge-conflict' : 'cd-badge-warn') }, n.applicabilityLabel || n.applicability || ''),
                    ' ', n.applicabilityNote || ''),
                  txt ? h('div', { className: 'cd-fact-sub', style: { marginTop: 3 } }, txt.slice(0, 420) + (txt.length > 420 ? '…' : '')) : null,
                  (n.matchedKeywords && n.matchedKeywords.length) ? h('div', { className: 'cd-fact-sub', style: { marginTop: 2 } }, '命中关键词：' + n.matchedKeywords.join('、')) : null)
              }) : h('div', { className: 'cd-empty' }, '未命中任何条文。请换关键词（如“民间借贷 利率”“合同解除”“保证期间”“诉讼时效”）或直接输入条号（如“第577条”）。'))
              : h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '输入检索词后点击「检索本地法条库」，结果会显示现行有效期间与本案时点下的适用状态（applicable / conditional / inapplicable / unknown_date / general）。'))
          return h('div', null, headline, criticCard, reviewCards, normCard)
        }

        // ===================== 标签页：评测与导出 =====================
        function renderEvalReport() {
          if (!evalReport) return null
          const rep = evalReport
          const fm = rep.factMacro || {}
          const t = rep.totals || {}
          const macroRows = [
            ['八位置 Macro-F1（案均，主指标）', fmtNum(fm.positionMacroF1)],
            ['八位置 Macro-F1（严格：仅金标准出现类别）', fmtNum(fm.positionMacroF1Strict)],
            ['八位置 micro P / R / F1（案均）', fmtNum(fm.microPrecision) + ' / ' + fmtNum(fm.microRecall) + ' / ' + fmtNum(fm.microF1)],
            ['池化 micro P / R / F1（factMicro）', fmtNum(rep.factMicro.precision) + ' / ' + fmtNum(rep.factMicro.recall) + ' / ' + fmtNum(rep.factMicro.f1)],
            ['对方主体准确率', fmtNum(fm.counterpartyAccuracy)],
            ['matter 完全一致率', fmtNum(fm.matterExactAccuracy)],
            ['顺位（主位 / 备位 / 独立 / 空）准确率', fmtNum(fm.priorityAccuracy)],
            ['诉请归属（claimId）准确率', fmtNum(fm.targetClaimAccuracy)],
            ['法院态度准确率', fmtNum(fm.courtViewAccuracy)],
            ['“部分支持”专项 F1', fmtNum(fm.partialSupportF1)],
            ['引文页码锚点命中率', fmtNum(fm.anchorHitRate)],
            ['缺引文比例', fmtNum(fm.missingQuoteRate)],
            ['虚构抗辩率（未匹配预测防御条目 / 全部预测防御条目）', fmtNum(fm.hallucinatedDefenseRate)],
            ['遗漏抗辩率（未匹配金标准防御条目 / 全部金标准防御条目）', fmtNum(fm.omittedDefenseRate)],
            ['义务三元组池化 P / R / F1', fmtNum(rep.obligationMicro.precision) + ' / ' + fmtNum(rep.obligationMicro.recall) + ' / ' + fmtNum(rep.obligationMicro.f1)],
            ['要件覆盖率（案均；应以标注 expectedElementIds 为准）', fmtNum(fm.elementCoverage)],
            ['法条引用 normId P / R / F1', fmtNum(fm.normPrecision) + ' / ' + fmtNum(fm.normRecall) + ' / ' + fmtNum(fm.normF1)],
            ['法条时点适用正确率（可判定引用）', fmtNum(fm.normTimeAccuracy)],
            ['防御采纳率（全部提出 = 分母，预测）', fmtRate(fm.adoptionRateAllPred)],
            ['防御采纳率（法院实际回应 = 分母，预测）', fmtRate(fm.adoptionRateRespondedPred)],
            ['防御采纳率（全部提出 = 分母，金标准）', fmtRate(fm.adoptionRateAllGold)],
            ['防御采纳率（法院实际回应 = 分母，金标准）', fmtRate(fm.adoptionRateRespondedGold)],
          ]
          return h('div', null,
            h('section', { className: 'cd-card' },
              h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '③ 评测结果'), h('span', { className: 'cd-mini' }, 'gold ' + rep.caseCount + ' 案 · 匹配到预测 ' + rep.matchedCaseCount + ' 案')),
              h('div', { className: 'cd-kv' },
                h('div', { className: 'cd-kv-item' }, h('b', null, rep.factMicro.f1 == null ? '—' : fmtNum(rep.factMicro.f1)), h('span', null, '池化八位置 F1')),
                h('div', { className: 'cd-kv-item' }, h('b', null, fm.positionMacroF1 == null ? '—' : fmtNum(fm.positionMacroF1)), h('span', null, '八位置 Macro-F1（案均）')),
                h('div', { className: 'cd-kv-item' }, h('b', null, fmtRate(fm.anchorHitRate)), h('span', null, '引文页码锚点命中率')),
                h('div', { className: 'cd-kv-item' }, h('b', null, t.normTimeViolations || 0), h('span', null, '法条时点违规（可核验 ' + (t.normTimeChecked || 0) + ' 条 / 未评估 ' + (t.normTimeUnevaluated || 0) + '）'))),
              (rep.missingPred && rep.missingPred.length) ? h('div', { className: 'cd-doc-warn' }, '未匹配到预测的 gold 案件（按全部漏检计）：' + rep.missingPred.join('、')) : null,
              (rep.unmatchedPred && rep.unmatchedPred.length) ? h('div', { className: 'cd-mini', style: { marginBottom: 6 } }, '预测中多出、未参与评测的案件：' + rep.unmatchedPred.join('、')) : null,
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, h('th', null, '指标'), h('th', null, '数值'))),
                  h('tbody', null, macroRows.map(function (r, i) { return h('tr', { key: i }, h('td', null, r[0]), h('td', null, r[1])) })))),
              h('h3', { className: 'cd-subtitle', style: { marginTop: 12 } }, '八位置逐类（池化 P/R/F1 + 案均 F1）'),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['位置', 'gold', 'pred', 'TP', 'FP', 'FN', 'P', 'R', 'F1', '案均 F1（案数）'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, EVAL.KIND_KEYS.map(function (k) {
                    const v = (rep.perKind && rep.perKind[k]) || {}
                    return h('tr', { key: k },
                      h('td', null, CONCEPTS[k] ? CONCEPTS[k].zh : k), h('td', null, v.gold), h('td', null, v.pred), h('td', null, v.tp), h('td', null, v.fp), h('td', null, v.fn),
                      h('td', null, fmtNum(v.precision)), h('td', null, fmtNum(v.recall)), h('td', null, fmtNum(v.f1)), h('td', null, fmtNum(v.macroF1) + '（' + (v.cases || 0) + '）'))
                  })))),
              rep.bootstrap ? h('div', null,
                h('h3', { className: 'cd-subtitle', style: { marginTop: 12 } }, '聚类 bootstrap 95% CI（按 groupId 聚类重抽 ' + rep.bootstrap.iterations + ' 次，seed=' + rep.bootstrap.seed + '，' + rep.bootstrap.clusters + ' 组）'),
                h('div', { className: 'cd-table-wrap' },
                  h('table', { className: 'cd-table' },
                    h('thead', null, h('tr', null, ['指标', '点估计', '95% 下限', '95% 上限', '有效案件数'].map(function (x) { return h('th', { key: x }, x) }))),
                    h('tbody', null, Object.keys(rep.bootstrap.metrics || {}).map(function (m) {
                      const b = rep.bootstrap.metrics[m] || {}
                      return h('tr', { key: m }, h('td', null, m), h('td', null, fmtNum(b.point)), h('td', null, fmtNum(b.lo)), h('td', null, fmtNum(b.hi)), h('td', null, b.n))
                    }))))) : null,
              rep.bootstrap ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '注：bootstrap 针对案均指标（factMacro.microF1 等）；池化 factMicro 不作为重抽对象。') : null,
              h('h3', { className: 'cd-subtitle', style: { marginTop: 12 } }, '逐案指标'),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['caseId', '标题', '分组', '匹配', 'Gold', 'Pred', '匹配数', 'micro F1', 'Macro F1', '锚点命中', '时点正确'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, (rep.perCase || []).map(function (r) {
                    const m = r.metrics || {}
                    return h('tr', { key: r.caseId },
                      h('td', null, r.caseId), h('td', null, r.title || ''), h('td', null, r.groupId || ''), h('td', null, r.matched ? '是' : '否'),
                      h('td', null, m.goldFacts), h('td', null, m.predFacts), h('td', null, m.matchedFacts),
                      h('td', null, fmtNum(m.microF1)), h('td', null, fmtNum(m.positionMacroF1)), h('td', null, fmtNum(m.anchorHitRate)), h('td', null, fmtNum(m.normTimeAccuracy)))
                  })))),
              h('details', { className: 'cd-unmatched' },
                h('summary', null, '指标口径说明（' + ((rep.notes || []).length) + ' 条）'),
                h('ul', { className: 'cd-issue-list' }, (rep.notes || []).map(function (n, i) { return h('li', { key: i }, n) })))))
        }

        function renderEvaluationTab() {
          const preds = currentPredCorpus()
          const verifiedCases = library.cases.filter(isCaseReviewed)
          const withDoc = library.cases.filter(function (c) { return c.documentText && String(c.documentText).trim() }).length
          const totalFacts = library.cases.reduce(function (n, c) { return n + ((c.facts || []).length) }, 0)
          const verifiedFacts = library.cases.reduce(function (n, c) { return n + ((c.facts || []).filter(function (f) { return f && f.annotationStatus === '人工已核' }).length) }, 0)
          const pendingTotal = library.cases.reduce(function (n, c) { return n + ((c.pendingReview || []).length) }, 0)
          const completeness = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '复核完成度（案例库）'), h('span', { className: 'cd-mini' }, '机器初稿 ≠ 研究数据')),
            h('div', { className: 'cd-kv' },
              h('div', { className: 'cd-kv-item' }, h('b', null, library.cases.length), h('span', null, '案例总数')),
              h('div', { className: 'cd-kv-item' }, h('b', null, withDoc + ' / ' + library.cases.length), h('span', null, '已保存原文（可算引文锚点命中）')),
              h('div', { className: 'cd-kv-item' }, h('b', null, verifiedFacts + ' / ' + totalFacts), h('span', null, '攻防条目人工已核')),
              h('div', { className: 'cd-kv-item' }, h('b', null, pendingTotal), h('span', null, '待人工确认队列剩余')),
              h('div', { className: 'cd-kv-item' }, h('b', null, verifiedCases.length), h('span', null, '全部条目已核、可入 gold 草稿的案例'))),
            h('div', { className: 'cd-mini' }, '「导出 gold 草稿」只取全部攻防条目均为人工已核的案例，并附带 documentText / pageRanges 与按案号去审级归一的 groupId；草稿须按 evaluation/README-标注指南.md 逐条复核后才可作为金标准。'))
          const goldCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '① 金标准（gold.json）'), h('span', { className: 'cd-mini' }, gold.cases.length ? gold.name + ' · ' + gold.cases.length + ' 案' : '未导入')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-gold-file' }, '导入 gold JSON'),
              h('input', { id: 'cd-gold-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handleGoldFile }),
              h('button', { type: 'button', id: 'cd-gold-draft', className: 'cd-btn cd-btn-ghost', onClick: exportGoldDraft }, '导出 gold 草稿（人工已核 ' + verifiedCases.length + ' 案）')),
            h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '格式 cdm-gold-v2（见 evaluation/README-标注指南.md 与 evaluation/gold.sample.json）；同纠纷一二审/再审须同一 groupId。'),
            gold.cases.length ? h('div', { className: 'cd-mini', style: { marginTop: 4 } }, 'gold 案件：' + gold.cases.slice(0, 6).map(function (c, i) { return (c.caseId || c.id || ('CASE-' + (i + 1))) + '「' + (c.title || '') + '」' }).join('；') + (gold.cases.length > 6 ? ' 等' : '')) : null)
          const predCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '② 预测语料'), h('span', { className: 'cd-mini' }, '当前 ' + preds.length + ' 案')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('select', { id: 'cd-pred-source', className: 'cd-select', style: { maxWidth: 280 }, value: predSource, onChange: function (e) { setPredSource(e.target.value) } },
                h('option', { value: 'library' }, '案例库全部（' + library.cases.length + ' 案）'),
                h('option', { value: 'verified' }, '仅全部条目人工已核的案例（' + verifiedCases.length + ' 案）'),
                h('option', { value: 'import' }, '导入的预测 JSON（' + predImport.cases.length + ' 案）')),
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-pred-file' }, '导入预测 JSON'),
              h('input', { id: 'cd-pred-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handlePredFile })),
            predImport.name ? h('div', { className: 'cd-mini', style: { marginTop: 6 } }, '已导入预测文件：' + predImport.name) : null,
            h('div', { className: 'cd-toolbar-row' },
              h('button', { type: 'button', id: 'cd-eval-run', className: 'cd-btn cd-btn-primary', onClick: runEvalNow }, '▶ 运行评测（指标 + 聚类 bootstrap）'),
              h('button', { type: 'button', id: 'cd-eval-export-json', className: 'cd-btn cd-btn-ghost', disabled: !evalReport, onClick: exportEvalReport }, '⇩ 评测报告 JSON'),
              h('button', { type: 'button', id: 'cd-eval-export-csv', className: 'cd-btn cd-btn-ghost', disabled: !evalReport, onClick: exportEvalCsv }, '⇩ 逐案指标 CSV')),
            h('div', { className: 'cd-mini', style: { marginTop: 6 } }, 'CSV 与 LaTeX 论文表格亦可用命令行：node scripts/evaluate.mjs --gold ... --pred ... --out report.json，再 python scripts/export_paper_tables.py --report report.json --outdir tables。'))
          const kappaCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, "④ 双人标注一致性（Cohen's kappa）"), h('span', { className: 'cd-mini' }, '两份独立标注按 caseId||factId 对齐')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-annot-a-file' }, annotA.cases.length ? ('标注者 A：' + annotA.name + '（' + annotA.cases.length + ' 案）') : '导入标注者 A JSON'),
              h('input', { id: 'cd-annot-a-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handleAnnotAFile }),
              h('label', { className: 'cd-btn cd-btn-ghost cd-filebtn', htmlFor: 'cd-annot-b-file' }, annotB.cases.length ? ('标注者 B：' + annotB.name + '（' + annotB.cases.length + ' 案）') : '导入标注者 B JSON'),
              h('input', { id: 'cd-annot-b-file', type: 'file', accept: '.json', style: { display: 'none' }, onChange: handleAnnotBFile }),
              h('button', { type: 'button', id: 'cd-kappa-run', className: 'cd-btn cd-btn-primary', onClick: runKappa }, '计算 kappa')),
            kappaReport ? h('div', null,
              h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '对齐事实 ' + kappaReport.alignedFacts + ' 条（A ' + kappaReport.factsInA + ' / B ' + kappaReport.factsInB + '）。' + (kappaReport.notes || []).join(' ')),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['字段', 'n', 'Po（观察一致率）', 'Pe（期望一致率）', 'kappa', 'Landis & Koch 区间'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, Object.keys(kappaReport.fields || {}).map(function (f) {
                    const k = kappaReport.fields[f] || {}
                    return h('tr', { key: f }, h('td', null, f), h('td', null, k.n), h('td', null, fmtNum(k.po)), h('td', null, fmtNum(k.pe)), h('td', null, fmtNum(k.kappa)), h('td', null, k.interpretation))
                  }).concat(kappaReport.claimsOutcome ? [h('tr', { key: 'claimsOutcome' }, h('td', null, 'claims.outcome'), h('td', null, kappaReport.claimsOutcome.n), h('td', null, fmtNum(kappaReport.claimsOutcome.po)), h('td', null, fmtNum(kappaReport.claimsOutcome.pe)), h('td', null, fmtNum(kappaReport.claimsOutcome.kappa)), h('td', null, kappaReport.claimsOutcome.interpretation))] : []))))) : null)
          const splitCard = h('section', { className: 'cd-card' },
            h('div', { className: 'cd-panel-head' }, h('h2', { className: 'cd-panel-title' }, '⑤ 防泄漏分组切分与分层复核子样本'), h('span', { className: 'cd-mini' }, '同纠纷 groupId 不跨 train/dev/test')),
            h('div', { className: 'cd-toolbar-row', style: { marginTop: 0 } },
              h('button', { type: 'button', id: 'cd-split-run', className: 'cd-btn cd-btn-ghost', onClick: runSplit }, '分组切分 7:1.5:1.5 并下载 JSON'),
              h('span', { className: 'cd-mini' }, (gold.cases.length ? '基于 gold（' + gold.cases.length + ' 案）' : '基于当前预测语料（' + preds.length + ' 案）') + '；按 groupId / 案号去审级归一分组')),
            splitInfo ? h('div', null,
              h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '训练 ' + splitInfo.counts.train + ' / 验证 ' + splitInfo.counts.dev + ' / 测试 ' + splitInfo.counts.test + '；防泄漏检查：' + (splitInfo.leakageOk ? '通过' : '未通过（' + (splitInfo.leakedGroups || []).join('、') + '）')),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['groupId', 'split', 'strata', 'caseIds'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, (splitInfo.groups || []).map(function (g) { return h('tr', { key: g.groupId }, h('td', null, g.groupId), h('td', null, g.split), h('td', null, g.strata || ''), h('td', null, (g.caseIds || []).join('、'))) }))))) : null,
            h('div', { className: 'cd-toolbar-row' },
              h('label', { className: 'cd-label', style: { margin: 0 } }, '分层复核子样本数量'),
              h('input', { id: 'cd-sub-n', className: 'cd-input', style: { maxWidth: 90 }, value: subN, onChange: function (e) { setSubN(e.target.value) } }),
              h('button', { type: 'button', id: 'cd-sub-run', className: 'cd-btn cd-btn-ghost', onClick: runSubsample }, '按案由分层抽取并下载 JSON'),
              h('span', { className: 'cd-mini' }, '种子 2026；用于双人标注复核子样本（详见标注指南中的分层验证说明）。')),
            subInfo ? h('div', null,
              h('div', { className: 'cd-mini', style: { marginTop: 8 } }, '已抽取 ' + subInfo.n + ' / ' + subInfo.requested + ' 案：' + (subInfo.selected || []).slice(0, 12).join('、') + ((subInfo.selected || []).length > 12 ? ' 等' : '')),
              h('div', { className: 'cd-table-wrap' },
                h('table', { className: 'cd-table' },
                  h('thead', null, h('tr', null, ['案由分层', '总体', '抽样'].map(function (x) { return h('th', { key: x }, x) }))),
                  h('tbody', null, Object.keys(subInfo.strata || {}).map(function (k) { const s = subInfo.strata[k]; return h('tr', { key: k }, h('td', null, k), h('td', null, s.population), h('td', null, s.sampled)) }))))) : null)
          return h('div', null, completeness, h('div', { className: 'cd-eval-grid' }, goldCard, predCard), renderEvalReport(), kappaCard, splitCard)
        }

        // ===================== 最终渲染 =====================
        const tabDefs = [
          { id: 'matrix', label: '攻防矩阵' },
          { id: 'obligations', label: '权利义务 · 诉请（' + ((active.obligations || []).length) + ' / ' + ((active.claims || []).length) + '）' },
          { id: 'reasoning', label: '要件检视与说理' },
          { id: 'evaluation', label: '评测与导出' },
        ]
        const tabBar = h('nav', { className: 'cd-tabs', role: 'tablist', 'aria-label': '工作台视图' }, tabDefs.map(function (t) {
          return h('button', {
            key: t.id, type: 'button', id: 'cd-tab-' + t.id, role: 'tab', 'aria-selected': viewTab === t.id ? 'true' : 'false',
            className: 'cd-tab' + (viewTab === t.id ? ' is-active' : ''), onClick: function () { setViewTab(t.id) },
          }, t.label)
        }))
        const errorBanner = analysis && analysis.error ? h('div', { className: 'cd-status cd-error' }, '当前案例解析错误：' + analysis.error) : null
        const matrixTab = h('div', null,
          h('div', { className: 'cd-intro-grid' }, titleCard, docCard),
          matrixCard,
          h('div', { className: 'cd-lower-grid' },
            h('div', null, factsCard, pendingCard, eventsCard),
            h('div', null, compareCard, exportCard)))
        let tabBody
        if (viewTab === 'obligations') tabBody = renderObligationsTab()
        else if (viewTab === 'reasoning') tabBody = renderReasoningTab()
        else if (viewTab === 'evaluation') tabBody = renderEvaluationTab()
        else tabBody = matrixTab

        return h('div', { className: 'cd-root' },
          h('style', null, CSS + CSS_EXTRA),
          h('div', { className: 'cd-shell' },
            h('aside', { className: 'cd-rail' },
              h('div', { className: 'cd-brand' },
                h('div', { className: 'cd-kicker' }, 'Claim–Defense Matrix · v2.0'),
                h('h1', { className: 'cd-brand-title' }, '请求权—抗辩', h('span', null, '攻防矩阵')),
                h('p', { className: 'cd-brand-sub' }, '文书诉辩 → 八位置攻防 → 双账本（攻防 + 实体义务）→ 要件说理 → 实证评测')),
              h('div', { className: 'cd-no-bill' }, h('i', null), '本地规则 0 token · 深度解析按需调用'),
              coreCard),
            h('main', { className: 'cd-stage' },
              h('header', { className: 'cd-stage-head' },
                h('div', null,
                  h('div', { className: 'cd-kicker' }, 'Multi-case Modeler · v2'),
                  h('h1', { className: 'cd-title' }, '请求权—抗辩', h('span', null, '攻防矩阵')),
                  h('p', { className: 'cd-sub' }, 'v2：PDF 版面重排与 OCR 接入、按诉请的大模型结构化抽取（逐字引文硬校验 + 待人工确认队列）、实体权利义务账本与诉请清单、本地法条 RAG 与要件树 + Critic 复核、完整评测工具链（八位置 Macro-F1 / 虚构与遗漏抗辩率 / 引文页码锚点 / 法条时点适用 / 双人 kappa / 防泄漏分组切分）。默认本地规则 0 token，深度解析按需调用模型。')),
                h('div', { className: 'cd-mini cd-saved' }, savedAt ? '本地已保存 ' + savedAt : '本地自动保存 · 不上传')),
              topMetrics,
              errorBanner,
              deepCard,
              tabBar,
              tabBody,
              h('footer', { className: 'cd-footer' },
                h('span', null, '研究辅助：自动识别与模型初稿须人工复核；分类落格不等于规范正当性；引文未通过硬校验的条目不会自动入库。'),
                h('span', null, '案例库保存在此浏览器本地；深度解析仅在手动触发时调用所配置的模型。')))))
      }

      function apply(ctx) {
        ctx.slots.inject('main', function () {
          return ctx.slots.register(
            { name: 'main', key: 'claim-defense-workbench', inject: function () { return { workbench: true } } },
            ClaimDefenseWorkbench
          )
        })
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register(
            { name: 'sidebar.panellist', id: 'claim-defense-workbench', order: 61, label: function () { return '请求权抗辩矩阵' } },
            function ClaimDefenseIcon(props) {
              const size = (props && props.size) || 16
              return h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: size, height: size, borderRadius: 3, background: '#b68432', color: '#fff', fontSize: Math.max(9, Math.round(size * 0.62)), fontWeight: 700, fontFamily: 'sans-serif' } }, '抗')
            }
          )
        })
      }

      return { inject: ['slots'], apply: apply }
    },
  })
})()
