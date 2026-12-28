# 法学研究 AI 工具：霍菲尔德矩阵与 DSH 工作流

本仓库包含两类用于法学学习与研究的本地工具：

1. **霍菲尔德法律关系矩阵**：自研 DSH 插件，把案件事实拆成「主体—法律关系位置—同一事项」，自动补全二主体 × 八位置的对应关系，并按事项检查冲突、缺口与不对应。
2. **review-lab-pipelines**：把 `gap-analysis`（研究缺口识别与核验）与 `review-gen`（中文文献综述生成）两条 review-lab 工作流封装为 DSH 技能，含 2 个技能、12 张角色卡。

> 霍菲尔德矩阵仅用于教学演示与形式化建模，不构成法律意见。它校验的是**你录入之主张的形式一致性**，不是对案件事实或法律结论的实质判断。两个工作流输出也都只是研究辅助，不替代原典、规范与事实核验。

## 这个仓库里有什么

```
.
├─ dsh-hohfeld-matrix/          # 可直接安装的 DeepSeek Harness 插件
│  ├─ index.js                  # host：八概念、对应/对立、校验、矩阵与 3 个工具
│  ├─ lib/client.js             # Client-UI：工作台、详情说明、原文识别、Markdown 备忘
│  ├─ tests/                    # 4 组零网络回归测试 + 示例 TXT/DOCX
│  ├─ package.json
│  ├─ cordis.patch.yml
│  └─ README.md                 # 完整用法、数据结构与局限
├─ review-lab-pipelines/        # gap-analysis + review-gen 两个 DSH 技能
│  ├─ lib/index.js              # 注册两个技能
│  ├─ skills/                   # SKILL.md、12 张角色卡、阶段模板
│  ├─ scripts/verify-install.mjs # 不联网的可移植自检
│  ├─ INSTALL.md                # 安装与排障
│  └─ README.md                 # 用途、来源与差异说明
├─ docs/screenshots/            # 实际界面截图（已裁去侧栏）
└─ LICENSE
```

## 它能做什么

- **八概念速查与归类说明**：权利/请求权、义务、特权、无权利、权力、责任、豁免、无能力；每个位置给出「为什么归入」与「成立/改成它需要什么」。
- **2 × 8 关系矩阵**：明示录入的一方位置，按霍菲尔德对应关系标出对方的推定位置；支持同事项的对立冲突、不对应、自相矛盾和重复提示。
- **案例原文初筛**：`.docx/.txt/.md/.html` 在浏览器本地读取；用透明规则给出候选关系和依据句，0 网络、0 token。识别结果只是待人工复核的初稿。
- **可复核输出**：自动生成 Markdown 案例分析备忘，列出矩阵、事实来源和校验结果。
- **Host 工具**：`hohfeld_reference`、`hohfeld_check_pair`、`hohfeld_case_matrix`，便于其他 AI 工作流调用确定性规则。

截图：输入「甲的土地案」的四个第一/第二阶位置后，系统生成 2 × 8 矩阵；明示为黄、推定为蓝。

![霍菲尔德法律关系矩阵工作台](docs/screenshots/hohfeld-workbench.webp)

## gap-analysis 与 review-gen（review-lab-pipelines）

`review-lab-pipelines` 是同一仓库中的第二个本地插件包，来自课程 `review-lab` 的 OpenCode 工作流，由本人整理为 DSH 的技能 + subagent 派发：

- **gap-analysis**：核验“研究空白”是否成立，并把候选带证据、难度与人工裁决列出（1 个末端闸口，5 张角色卡）。
- **review-gen**：从文献池到有结构、有引用核对的中文综述（4 个研究判断闸口，7 张角色卡）。

安装方式与霍菲尔德插件相同：在 DSH 插件管理器中选择本仓库内 **`review-lab-pipelines` 目录本身**。用法、自检与 Zotero 降级说明详见其 [README](review-lab-pipelines/README.md) 与 [INSTALL.md](review-lab-pipelines/INSTALL.md)。

这两个流程仅辅助检索、抽取、核验与写作；文献是否纳入、选哪个大纲、保留哪些 gap、最终引用是否成立，由人裁决并承担责任。本次公开的版本仅含这两个技能，不含原包中的 `proposal-gen`。

## 安装霍菲尔德矩阵插件

要求：DeepSeek Harness `>=0.2.2-rc.3`，以及 Node.js 22+（仅本地测试/开发需要）。本项目在 **DSH 桌面版 0.3.0-rc.4** 实测通过；DSH 仍在快速迭代，更新版本请先运行自检，必要时查看 DSH 官方安装文档。

1. 下载本仓库（`git clone` 或下载 ZIP 后解压）。
2. 在 DSH 的插件管理器中选择本地插件目录 `dsh-hohfeld-matrix`；或在该目录的上一级运行：

   ```powershell
   dsh plugin --profile desktop add "<本仓库路径>\dsh-hohfeld-matrix"
   ```

   若命令名称或 profile 参数随版本变化，以 DSH 官方文档和插件管理器为准。
3. 重启 DSH，侧栏出现「霍菲尔德矩阵」，或代理可调用三个 host 工具即为加载成功。

## 自检

```powershell
cd dsh-hohfeld-matrix
npm test
```

也可逐个运行 `node tests/hohfeld-host-test.mjs` 等四个文件。期望看到：

```
HOHFELD HOST TESTS: PASS
HOHFELD CLIENT TESTS: PASS
HOHFELD GUIDE TESTS: PASS
HOHFELD IMPORT TESTS: PASS
```

2026-12-28 在 Node v24.22.2 上四组测试全部退出 0。测试覆盖了概念/对立关系、土地案与冲突案、UI 注册与客户/host 规则一致、八概念指南、以及 TXT 与真实 DOCX 在禁止 fetch 的环境下的本地提取。

## 一个例子

1. 打开「霍菲尔德矩阵」，点击示例「示例 · 土地案」：甲对乙主张权利/特权/权力/豁免，对方自动推定出义务/无权利/责任/无能力。
2. 点右侧任一格查看该位置的含义、明示或推定来源与归类要件。
3. 点「示例 · 冲突校验」：甲主张权利而乙主张特权，同事项上系统报出 1 个 conflict。
4. 点「上传案例原文档」选一份 `.docx/.txt/.md`：规则 v1 会给出候选事实、置信度和依据句；逐条核对后才加入矩阵。可用 `tests/sample-case.docx`（虚构借款起诉状）试跑。
5. 在底部复制或下载 Markdown 备忘，作为论文或案例研习的过程证据。

## 使用边界（请先读）

- **形式校验不等于法教义学结论。** 同一事项上是否有权利，取决于规范基础与事实认定；矩阵只能检查你录入的位置之间是否自洽。
- **同事项按文字完全相同匹配。** 「乙进入甲的土地」与「乙擅自进入甲的住宅」不会被自动视为同一事项；需人工统一表述。
- **录入和归类由人负责。** 工具不会从自然语言事实自动判定法律类型；上传识别仅是规则初稿，可能误归类、遗漏或未合并同义事项。
- **尚未做真实裁判文书的效度验证。** 当前验证对象是教学示例与虚构的借款起诉状样本；不宣称提高裁判预测准确率。
- **原型状态。** v0.1.0 为单插件 demo，无云端同步；浏览器 `localStorage` 仅保存在本机；不要输入未脱敏的真实当事人信息。

## 许可与致谢

- 项目由作者（GitHub：[@wenyi6791](https://github.com/wenyi6791)）构思、设计验收并维护；开发过程得到 DeepSeek Harness 中 AI 编码助手的辅助。
- 规则校验、原文识别与 UI 皆为本地代码，不使用外部 API、不产生模型调用费用。
- 打包代码、说明与霍菲尔德矩阵以 MIT License 发布，详见 [LICENSE](LICENSE)。霍菲尔德八概念的学理归属属于法理学既有讨论；本仓库只对软件实现负责。`review-lab-pipelines/skills` 中来自 review-lab 的角色文本保留其原始来源标注，其权利归原作者；若原作者有异议将调整相应内容。
