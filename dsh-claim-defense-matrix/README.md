# dsh-claim-defense-matrix 2.0.0

> 请求权—抗辩矩阵 v2 · 双账本攻防建模与实证评测工作台（DSH host 工具 + Client-UI + 本机插件后端）
>
> 本插件由 `dsh-hohfeld-matrix` 独立改造而来（v1 为请求权基础与抗辩层级矩阵），包名、host 工具、全局变量、静态路由、后端路由与 localStorage 存储键全部独立，可与原霍菲尔德插件及 v1 并存、互不影响。
>
> **v2 的定位**：v1 的本地确定性规则只适合做快速预览，无法精准识别 PDF 案件事实与权利义务关系，说理能力也有限。v2 保留全本地 0 token 的规则引擎作为第二本账，新增「PDF 版面重排 + OCR → LLM 结构化抽取 + 引文逐字硬校验 → 本地法条 RAG 与时点判断 → 要件树与 Critic 复核 → 双账本人工核验 → 金标准评测」的完整链路，面向**法律实证论文的数据生产与可复现评测**。

---

## 一、快速开始（5 步）

1. **备份旧版**：若 `C:\deepseek\dsh-claim-defense-matrix` 已安装 v1，请先改名备份（如 `dsh-claim-defense-matrix-v1-backup`），不要把 v2 直接覆盖到正在使用的目录。
2. **解压**：把 `dsh-claim-defense-matrix-2.0.0.zip` 解压到固定目录，得到 `C:\deepseek\dsh-claim-defense-matrix\`。包内 `lib/client.js` 已预构建，开箱即用。
3. **链接并启用**：在 DSH 插件管理中用本地目录链接（`link:C:\deepseek\dsh-claim-defense-matrix`）加载，启用后刷新 Web 界面。要求 DSH `>=0.2.2-rc.3`。
4. **选择解析方式**（界面顶部「深度解析」卡片，默认 host）：
   - **宿主模型**：直接复用 DSH 已配置的模型，密钥由宿主管理，无需填写；点「↻ 刷新宿主模型」读取 provider/model 列表。
   - **OpenAI 兼容接口**：本地 Ollama（`http://127.0.0.1:11434/v1`，模型如 `qwen2.5:7b`）或云端 OpenAI 兼容服务；API Key 默认仅驻内存，勾选「把 API Key 保存到本机后端配置」才写入 `~/.dsh/plugin-data/claim-defense-matrix/settings.json`（权限 `0o600`，接口不回显明文）。
   - **仅本地规则**：0 token，不调用模型，适合离线快速预览。
5. **上传文书 → 深度解析 → 人工核验 → 导出**：点「＋ 批量上传案例文书（含 PDF）」上传 `.pdf/.docx/.txt/.md/.html/.json`，本地规则先生成初稿；再点「▶ 深度解析当前案例」。所有机器条目默认标记「机器初稿」，须逐条点「标为人工已核」后才计入评测的“已核”语料。界面入口：左侧栏 **「请求权抗辩矩阵」**（图标“抗”），与原「霍菲尔德矩阵」分开显示。

---

## 二、模型结构：八位置攻防矩阵

只记录**明示主张**（不自动生成对方未提出的抗辩“推定事实”），区分**同主体内在矛盾**与**跨主体诉讼争点**。

| 分组 | 位置 key | 中文名 | 含义与举证责任定位 |
| --- | --- | --- | --- |
| 第一阶（发生与变动主线） | `occurAssert` | 发生主张 | 权利发生要件事实已满足；主张方负本证责任 |
| 第一阶 | `denyFact` | 事实否认 | 质疑对方要件事实真伪（否认而非抗辩）；本证仍在对方，己方以反证动摇 |
| 第一阶 | `formation` | 形成变动 | 主张单方意思表示变动法律关系（解除、撤销、抵销、追认）；主张方就作出与到达举证 |
| 第一阶 | `remedyClaim` | 救济请求 | 次生/转化救济（损害赔偿、恢复原状、违约金调整等）；主张方本证 |
| 第二阶（抗辩防御线） | `barrierDef` | 障碍抗辩 | 权利自始不发生（合同无效、行为能力欠缺、未经追认的无权代理等）；抗辩方本证 |
| 第二阶 | `extinctDef` | 消灭抗辩 | 权利曾发生但已消灭（清偿、抵销、免除、混同等）；抗辩方本证 |
| 第二阶 | `barDef` | 阻止抗辩 | 权利存在但不得强制实现（时效抗辩、同时履行、先履行、不安、先诉抗辩）；抗辩方本证 |
| 第二阶 | `rebuttal` | 再抗辩 | 针对在先抗辩的再防御（如第 195 条时效中断、提供担保）；再抗辩方本证 |

### v2 的两个关键解耦

- **争点分组与顺位分层**：`factKey` 仅按归一化 `matter` 聚成争点组；`factStageKey`（`event || priority`）为组内顺位桶。同主体冲突与重复检查只在同一顺位桶内进行；跨主体攻防连线在整个争点组内跨主位/备位进行。这样“未欠款；即便欠款也已清偿”这类合法预备性抗辩不会被误判为内在矛盾。
- **法院态度口径分离**：`courtView` 新标准为 `支持 / 部分支持 / 不支持 / 法院未回应`（兼容 v1 的 `采纳 / 未采纳 / 部分采纳`），与 `annotationStatus`（`机器初稿 / 人工已核 / 待人工确认`）分开存储；`courtView` 有值时必须附“本院认为/裁判主文”段内可逐字核验的 `courtQuote`，否则整条进入待人工确认队列。

---

## 三、双账本与引文硬校验（核心可靠性设计）

| 账本 | 字段载体 | 作用 |
| --- | --- | --- |
| 账本 A · 实体权利义务 | `obligations` | 只记录当事人之间真实存在的债权债务/给付义务，含 `debtor / creditor / obligorType / obligationType / matter / content / amount / dueDate / sourceType / status / guaranteeType / liabilityShare / normBasis / quote / page / spanStart / spanEnd / verification / annotationStatus / claimId`；用于义务三元组 P/R/F1 评测，不把诉讼主张写成已确定义务 |
| 账本 B · 攻防主张 | `facts` | 八位置主张及 `claimId / priority / proceduralStage / modality / targetFactId / defenseFailureType / courtView / courtQuote / courtPage / burden / evidenceIds / normBasis / quote / page / span / verification / annotationStatus` |
| 诉请锚点 | `claims` | 每项诉请的 `claimant / respondent / text / amount / outcome / outcomeReason / outcomeQuote / quote / verification`；要件检视、部分支持专项指标与采纳率均以诉请为锚点 |

**引文硬校验**（`verifyQuoteInDocument`）：每条机器抽取的 `facts`、`obligations`、`claims` 必须带原文 `quote` 与 `page`，归一化忽略空白与标点差异后逐字匹配，有效字符 ≥6；页码错但能在他页找到时自动校正并记 `verification:'page-corrected'` 与 `rawPage`；**找不到、过短、或法院态度说理引文不在“本院认为/裁判主文”段内 → 整条进入「待人工确认」队列，不自动入库**。待确认条目可在界面逐条「批准入库」（记 `human-approved`、`annotationStatus:'人工已核'`）或「丢弃」。

---

## 四、PDF 版面重排与本地 OCR

- `src/extraction.js`：PDF.js 文字层按坐标聚类成行、按阅读顺序重排、清理断行与页码，输出 `pageTexts` 与 `pageRanges`（页码锚点）；DOCX 本地解压读取；扫描页（文字 <30 字）在开启 OCR 时渲染成图片交给本机 OCR 服务。
- 本地 OCR 服务（可选，仅标准库 Python，无需联网）：

```bash
python scripts/ocr_server.py
# 默认监听 127.0.0.1:8866，GET /health、POST /ocr；首次调用时懒加载 PaddleOCR
# 需自行安装 paddleocr 与 paddlepaddle：pip install paddleocr paddlepaddle
```

在界面「扫描件 OCR」勾选后可点「检测 OCR 服务」。OCR 地址仅允许本机回环地址，防止 SSRF；不上传文书到任何外部服务（LLM 调用除外，且由用户显式选择）。

---

## 五、深度解析流水线（3 次模型调用 + 确定性复核）

`src/deep-pipeline.js` 的 `runDeepAnalysis` 固定按以下顺序执行，全部 prompt / 原始输出 / 骨架 / 耗时写入审计包：

1. **Pass 1 · 骨架**：抽取案号、法院、审级、案由、当事人、诉请（`claims`）、关键日期（`contractDate / factDate / filingDate / judgmentDate`）与 `groupId`。
2. **Pass 2 · 逐诉请抽取**：按诉请上下文抽取 `facts`（八位置、主备位、法院态度与说理引文）、`obligations`、法条依据；逐条做引文逐字校验与页码校正；未通过条目进 `pendingReview`。
3. **Pass 3 · LLM Critic**（可关闭）：结合本地确定性 Critic（`runDeterministicCritic`）复核主备位、悬空再抗辩、冲突、裁判说理缺口、缺引文与义务/事实混写等，产出 `criticIssues`。
4. **要件树 + 法条 RAG**：`src/legal-kb.js` 内置 **118 条规范**与 **5 套要件模板**（民间借贷 11 / 买卖合同 11 / 合同一般 9 / 担保 7 / 侵权 7），按案由匹配模板并输出逐要件检视表、举证方、匹配条目与检索规范。

**法条时点适用规则**（`checkNormTime`，绝不默认视为适用）：`legalFact` 按 `factDate || contractDate`；`filing` 按 `filingDate` 选择民间借贷解释版本（并处理跨 2020-08-20 利率分段 `conditional`）；`contractUnfinalized` 按法释〔2023〕13 号第 69 条；缺日期一律判 `unknown_date` 并提示补齐。

**可复现参数**：`temperature=0`、记录 `promptVersion='cdm-deep-2026.12-v2'`、`schemaVersion='cdm-schema-v2'`、模型名与调用时间戳；审计包可「下载审计包 JSON」或「审计包落盘到本机」（`POST /audit/save` 写入 `~/.dsh/plugin-data/claim-defense-matrix/audit/`）。

**安全边界**：本机后端仅接受回环 `Host`、同源 `Origin`、`sec-fetch-site !== 'cross-site'`；请求体上限 24 MB；OCR 与 LLM 地址不允许内嵌凭据；错误信息脱敏 `sk-***` / `Bearer ***`。

---

## 六、Excel 批量导出（15 个工作表）

保留 v1 的 9 张表并追加 6 张 v2 表：

1. `案例总览` · 2. `攻防事实明细` · 3. `矩阵宽表` · 4. `争点对抗明细` · 5. `事项组校验` · 6. `动态事件变迁` · 7. `问题清单` · 8. `规范映射` · 9. `说明`
10. `诉请清单` · 11. `实体权利义务` · 12. `要件检视明细` · 13. `推理复核问题` · 14. `规范检索与时点` · 15. `证据锚点与复核`

统计口径提示：`courtView` 提供「全部采纳率」与「含部分支持率」两种分母；建议按 `caseId`（或按同一纠纷 `groupId`）聚类标准误或做案件层面聚合。

---

## 七、评测集与实证工作流

完整标注规范见 `evaluation/README-标注指南.md`。核心流程：

1. **建金标准**：从人工已核案例导出 gold 草稿（或在界面「评测工作台」点「导出 gold 草稿」），字段 `schemaVersion:'cdm-gold-v2'`，含 `documentText / pageRanges / expectedElementIds / expectedElementStatus / expectedNorms`；双人独立标注后仲裁，用 `comparison` 计算 **Cohen's kappa**（Landis & Koch 区间）。
2. **防泄漏切分**：按同一纠纷 `groupId` 分组切分训练/验证/测试，并执行 `assertNoGroupLeakage`；无 `groupId` 时按案号去审级派生。`drawValidationSubsample(cases, n, {seed, strataKey:'causeOfAction'})` 按案由分层抽取复核子样本。
3. **跑评测**：界面「评测工作台」可导入 gold / 预测 JSON、一键评测、导出报告与逐案 CSV；命令行：

```bash
# 主评测 + 200 次聚类 bootstrap 95% CI + 分组切分
node scripts/evaluate.mjs --gold evaluation/gold.json --pred evaluation/sample-predictions.json \
  --out evaluation/report.json --bootstrap 200 --split

# 双人一致性
node scripts/evaluate.mjs --gold evaluation/gold.json --pred evaluation/sample-predictions.json \
  --annotator-b evaluation/annotator-b.sample.json --out evaluation/report.json

# 导出 gold 模板 / 分层抽取复核子样本
node scripts/evaluate.mjs --export-gold-template --from evaluation/sample-predictions.json --gold-out evaluation/gold-template.json
node scripts/evaluate.mjs --subsample 30 --gold evaluation/gold.json --seed 2026 --out evaluation/validation-subsample.json

# 论文用 CSV 与 LaTeX 三线表（booktabs）
python scripts/export_paper_tables.py --report evaluation/report.json --outdir evaluation/tables
```

4. **指标清单**：一对一贪心匹配后八位置 Macro-F1（含严格版）、事实池化 micro、字段准确率（争点事项/主备位/诉请配对/法院态度）、「部分支持」专项 P/R/F1、引文页码锚点命中率、缺引文比例、虚构抗辩率、遗漏抗辩率、义务三元组 P/R/F1、要件覆盖率、法条引用与时点正确率、两种采纳率分母、Cohen's kappa、聚类 bootstrap 95% CI（mulberry32 固定种子）。

---

## 八、Host 工具与本机后端路由

7 个 host 工具（与原霍菲尔德插件不冲突）：

- `claim_defense_reference` · `claim_defense_check_pair` · `claim_defense_case_matrix` · `claim_defense_cases_analyze`
- `claim_defense_norm_search`（法条检索 + 时点适用）· `claim_defense_element_review`（要件树检视）· `claim_defense_evaluate`（评测指标摘要）

2 组路由：`/dsh-claim-defense-matrix/static/`（PDF.js 静态资源）与 `/dsh-claim-defense-matrix/api/`（`GET /health`、`GET|POST /settings`、`GET /llm/models`、`POST /llm/complete`、`GET /ocr/health`、`POST /ocr`、`POST /audit/save`）。

> 通过对话调用 host 工具可能消耗会话 token；在插件界面操作、上传本地规则识别与导出 Excel 默认不调用模型、不消耗 token；只有点「深度解析」时才按所选模型计费。

---

## 九、源码结构与构建

- `index.js`：host 插件入口，注册 7 个工具、静态路由与 API 路由。
- `lib/core.js`：共享确定性引擎（八位置建模、顺位分层校验、争点连线、证明责任、Markdown、15 表 XLSX 生成）。
- `lib/deep-service.js`：本机后端（宿主/OpenAI 代理、OCR 代理、设置落盘、审计落盘、SSRF 防护）。
- `lib/static.js` + `vendor/pdfjs`：只读分发 PDF.js（Apache-2.0）。
- `src/extraction.js`：PDF 版面重排/OCR 调度/DOCX/文本识别与本地规则初稿。
- `src/legal-kb.js`：118 条规范 + 5 套要件模板 + 时点适用与法条解析。
- `src/deep-pipeline.js`：三遍抽取、引文硬校验、确定性 Critic、要件树报告。
- `src/evaluation.js`：评测指标、kappa、bootstrap、防泄漏切分与分层抽样。
- `src/client-template.js` + `scripts/build-client.mjs` → `lib/client.js`：模板内联 5 个内核模块生成单文件前端产物。修改任一内核模块后运行 `node scripts/build-client.mjs` 重建。
- `scripts/ocr_server.py`、`scripts/evaluate.mjs`、`scripts/export_paper_tables.py`、`evaluation/*`：OCR 服务、评测 CLI 与标注样例。
- `tests/*`：5 套自动化测试（共 225 项），`npm test` 一键运行。

---

## 十、测试覆盖与实机验证说明

已通过 **225 项自动化测试**（Node 环境，浏览器与后端依赖均为桩实现；测试源码随包附在 `tests/`，在插件目录运行 `npm test` 即可复现）：

| 测试套件 | 项数 | 覆盖 |
| --- | ---: | --- |
| `test_extraction.cjs` | 29 | PDF 版面聚类/阅读顺序、分页锚点、OCR 调度、DOCX/TXT、本地规则与法院态度回挂 |
| `test_deep.cjs` | 39 | 三遍 prompt、引文逐字硬校验与页码校正、pendingReview、要件树、Critic、取消信号 |
| `test_eval.cjs` | 44 | 全套指标、kappa、bootstrap CI、groupId 防泄漏、分层抽样、gold 导出 |
| `test_service.mjs` | 39 | API 安全（SSRF/同源/凭据）、host/OpenAI 代理、settings、OCR、audit、7 工具与 2 路由 |
| `test_client.cjs` | 74 | 迷你 React 端到端交互：四标签页、诉请/义务增改、要件检视与法条检索、评测/kappa/切分/子样本、上传与深度解析、待确认队列与原文定位、取消、OCR 检测、配额溢出、15 表 Excel |

**如实说明**：上述测试使用模拟模型返回、模拟 OCR 与浏览器桩，**尚未在真实 DSH 客户端 + 真实模型（宿主或 Ollama/云端）+ 真实 PaddleOCR + 真实扫描版 PDF 上做实机验证**。首次安装后建议按以下清单自测：① 宿主模型列表读取与一次真实深度解析；② 引文页码锚点与实际 PDF 预览是否一致；③ 扫描件 OCR 识别质量；④ 真实文书的「待人工确认」队列误报率；⑤ 本地法条时点判断与现行法条核对。论文使用前请务必人工复核全部进入统计的条目。
