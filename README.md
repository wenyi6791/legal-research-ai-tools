# 法学研究 AI 工具：请求权—抗辩矩阵与 DSH 工作流

本仓库包含两类用于法学学习与研究的本地工具：

1. **请求权—抗辩矩阵（`dsh-claim-defense-matrix` 2.0.0）**：自研 DSH 插件，由霍菲尔德法律关系矩阵迭代而来。面向裁判文书的实证编码：把原告的诉请、被告的否认与抗辩、实体义务和法院态度拆成可核验的结构化记录，形成请求权—抗辩八位置矩阵、事实/义务/诉请三套账本，并支持 PDF 版面重排、可选大模型深度解析、引文逐字校验、法条检索与要件检视、评测与 Excel 批量导出。
2. **review-lab-pipelines**：把 `gap-analysis`（研究缺口识别与核验）与 `review-gen`（中文文献综述生成）两条 review-lab 工作流封装为 DSH 技能，含 2 个技能、12 张角色卡。

> 请求权—抗辩矩阵只做形式检查、证据定位与数据生产，不构成法律意见，也不替代规范适用、事实认定与价值判断。机器抽取的条目默认是「机器初稿」，须逐条人工核验后才能进入统计；仅有用户主动点击「深度解析」时才会调用模型并可能产生费用。两个工作流输出也都只是研究辅助，不替代原典、规范与事实核验。

## 这个仓库里有什么

```
.
├─ dsh-claim-defense-matrix/    # 可直接安装的 DeepSeek Harness 插件（v2.0.0）
│  ├─ index.js                  # host：7 个工具、静态资源与 API 路由
│  ├─ lib/client.js             # 已预构建的 Client-UI，开箱即用
│  ├─ src/                      # 内核、文书提取、深度解析、法条库、评测、前端模板
│  ├─ scripts/                  # 前端构建、OCR 服务、评测与论文表格导出
│  ├─ tests/                    # 5 套自动化测试（共 225 项）
│  ├─ vendor/pdfjs/             # PDF.js 静态资源（Apache-2.0）
│  ├─ evaluation/               # 金标准样例、标注指南与评测脚本
│  ├─ package.json
│  ├─ cordis.patch.yml
│  └─ README.md                 # 完整用法、数据结构与局限
├─ review-lab-pipelines/        # gap-analysis + review-gen 两个 DSH 技能
│  ├─ lib/index.js              # 注册两个技能
│  ├─ skills/                   # SKILL.md、12 张角色卡、阶段模板
│  ├─ scripts/verify-install.mjs # 不联网的可移植自检
│  ├─ INSTALL.md                # 安装与排障
│  └─ README.md                 # 用途、来源与差异说明
├─ docs/screenshots/            # 旧版霍菲尔德界面截图（历史归档）
└─ LICENSE
```

原来的 `dsh-hohfeld-matrix`（霍菲尔德法律关系矩阵）已由 v2 请求权—抗辩矩阵替换；旧版文件可在本仓库的历史提交中查看。

## 请求权—抗辩矩阵 v2 能做什么

- **八位置攻防矩阵**：区分「发生主张 / 事实否认 / 形成变动 / 救济请求」与「障碍抗辩 / 消灭抗辩 / 阻止抗辩 / 再抗辩」，只记录明示主张，不虚构对方未提出的抗辩。
- **三套账本**：攻防主张 `facts`、实体权利义务 `obligations` 与诉请 `claims` 分账记录；同一主体在同一阶段的内在矛盾与跨主体的诉讼争点分开检查，主位与备位抗辩不误报为冲突。
- **文书导入与版面重排**：支持 `.pdf`、`.docx`、`.txt`、`.md`、`.html` 与 `.json`；PDF 文字层按版面坐标重排，清理断行与页码，扫描页可选用本机 PaddleOCR 服务。
- **本地规则与可选模型解析**：默认本地规则引擎不调用模型、0 token；用户主动选择后，可走「骨架 → 逐诉请抽取 → Critic」三遍解析，并记录 prompt、原始输出与耗时。
- **引文硬校验**：机器条目须带原文 `quote` 与页码，逐字匹配；页码错误但能在其他页找到时自动校正并标注，找不到或说理引文不在指定段落内的条目进入「待人工确认」队列，不自动入库。
- **法条与要件检视**：内置 118 条规范与 5 套要件模板，覆盖民间借贷、买卖合同、一般合同、担保与侵权；对规范作时点适用判断，缺少日期时明确标为未知而非默认适用。
- **导出与评测**：可导出 15 个工作表的 Excel、审计包 JSON 与 Markdown 备忘；评测工作台可计算八位置 Macro-F1、引文页码锚点命中率、Cohen's kappa、聚类 bootstrap 95% 置信区间，并按同一纠纷 `groupId` 做防泄漏切分。
- **Host 工具**：`claim_defense_reference`、`claim_defense_check_pair`、`claim_defense_case_matrix`、`claim_defense_cases_analyze`、`claim_defense_norm_search`、`claim_defense_element_review`、`claim_defense_evaluate`，便于其他 AI 工作流调用确定性规则。

截图：旧版 `docs/screenshots/hohfeld-workbench.webp` 展示的是霍菲尔德 2 × 8 矩阵，不代表 v2 界面；v2 的功能与界面说明见 [插件 README](dsh-claim-defense-matrix/README.md)。

## gap-analysis 与 review-gen（review-lab-pipelines）

`review-lab-pipelines` 是同一仓库中的另一个本地插件包，来自课程 `review-lab` 的 OpenCode 工作流，由本人整理为 DSH 的技能 + subagent 派发：

- **gap-analysis**：核验“研究空白”是否成立，并把候选带证据、难度与人工裁决列出（1 个末端闸口，5 张角色卡）。
- **review-gen**：从文献池到有结构、有引用核对的中文综述（4 个研究判断闸口，7 张角色卡）。

安装方式与请求权—抗辩矩阵插件相同：在 DSH 插件管理器中选择本仓库内 **`review-lab-pipelines` 目录本身**。用法、自检与 Zotero 降级说明详见其 [README](review-lab-pipelines/README.md) 与 [INSTALL.md](review-lab-pipelines/INSTALL.md)。

这两个流程仅辅助检索、抽取、核验与写作；文献是否纳入、选哪个大纲、保留哪些 gap、最终引用是否成立，由人裁决并承担责任。本次公开的版本仅含这两个技能，不含原包中的 `proposal-gen`。

## 安装请求权—抗辩矩阵插件

要求：DeepSeek Harness `>=0.2.2-rc.3`，以及 Node.js 22+（仅本地测试/开发需要）。本项目在 **DSH 桌面版 0.3.0-rc.4** 实测通过；DSH 仍在快速迭代，更新版本请先运行自检，必要时查看 DSH 官方安装文档。

1. 下载本仓库（`git clone` 或下载 ZIP 后解压）。
2. 在 DSH 的插件管理器中选择本地插件目录 `dsh-claim-defense-matrix`；或在该目录的上一级运行：

   ```powershell
   dsh plugin --profile desktop add "<本仓库路径>\dsh-claim-defense-matrix"
   ```

   若命令名称或 profile 参数随版本变化，以 DSH 官方文档和插件管理器为准。
3. 重启 DSH，侧栏出现「请求权抗辩矩阵」，或代理可调用 `claim_defense_*` host 工具即为加载成功。若之前装过 v1，建议先把旧目录改名备份，再链接 v2。
4. 界面默认使用本地规则（0 token）；需要深度解析时，在顶部选择宿主模型或 OpenAI 兼容接口，并明确点击「深度解析」。API Key 默认只驻留内存。

## 自检

```powershell
cd dsh-claim-defense-matrix
npm test
```

测试覆盖 5 套共 **225 项**：文书提取 29、深度解析与引文校验 39、评测 44、后端服务与路由 39、客户端交互 74。测试在 Node 环境运行，使用模拟模型返回、模拟 OCR 与浏览器桩。

## 一个例子

1. 打开「请求权抗辩矩阵」，上传一份 `.pdf`、`.docx` 或 `.txt` 案例文书；本地规则先生成一份可读初稿，并保留完整原文供回看。
2. 若界面已配置模型，可点击「深度解析当前案例」。本轮产生的事实、义务、诉请会逐条做引文校验；未通过或法院态度说理不在指定段落的条目进入「待人工确认」，不会直接入库。
3. 人工逐条核对：把确认的条目点「标为人工已核」，把错误条目丢弃；同主体矛盾、主备位和跨主体争点可在八位置矩阵中查看。
4. 在「评测与导出」标签建立金标准、计算指标或导出报告；在导出区下载 15 表 Excel 或审计包 JSON，作为论文或案例研习的过程证据。

## 使用边界（请先读）

- **形式校验不等于法教义学结论。** 八位置、主备位、义务/事实分账与引文页码，检查的是“记录是否自洽、是否找得到原文”；规范适用、事实认定与价值权衡仍要回到法律与证据。
- **机器抽取不等于已核实。** 真实文书的 OCR 质量、模型 JSON 稳定性、引文跨页和法院态度段落切分都可能出错；进入统计前必须人工复核。
- **模型调用由用户显式触发。** 本地规则与界面操作 0 token；深度解析会按所选模型计费，并可能把文书内容发送到所选服务。未公开裁判文书与个人信息应先脱敏。
- **测试不等于实机全链路。** 225 项自动化测试使用模拟模型、模拟 OCR 与浏览器桩；尚未在真实 DSH 客户端 + 真实模型 + 真实 PaddleOCR + 真实扫描件上做全链路验证。
- **版本状态。** 当前插件为 v2.0.0，定位仍是研究辅助与数据生产工具，不宣称提高裁判预测准确率。浏览器 `localStorage` 仅保存在本机；不要输入未脱敏的真实当事人信息。

## 许可与致谢

- 项目由作者（GitHub：[@wenyi6791](https://github.com/wenyi6791)）构思、设计验收并维护；开发过程得到 DeepSeek Harness 中 AI 编码助手的辅助。
- 本地规则、原文识别与界面逻辑皆为本地代码；默认不使用外部 API、不产生模型调用费用，只有用户主动开启深度解析时才调用所选模型。
- 项目代码、说明与请求权—抗辩矩阵以 MIT License 发布，详见 [LICENSE](LICENSE)。随包分发的 PDF.js 以其 Apache-2.0 许可发布，许可文本见 `dsh-claim-defense-matrix/vendor/pdfjs/LICENSE`。请求权与抗辩的学理分类属于既有法学讨论；本仓库只对软件实现负责。`review-lab-pipelines/skills` 中来自 review-lab 的角色文本保留其原始来源标注，其权利归原作者；若原作者有异议将调整相应内容。
