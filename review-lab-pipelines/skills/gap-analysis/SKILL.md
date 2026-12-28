---
name: "gap-analysis"
version: "0.1.0"
description: "研究缺口（research gap）识别与核验流水线（DSH 版）：从已定稿的综述语料里三层扫描抽 gap 候选 → 新颖性三档核验（伪空白/相邻/候选真空白）→ 可行性四维侦察（数据/方法/时间/伦理）+ MVR + 贡献预判 → 末端人工逐条裁决，定稿 Gap 证据表。5 张角色卡原样取自 review-lab 的 OpenCode agent（gap-extractor / gap-verifier / gap-scout / audit-scribe + orchestrator）。适用「找研究空白 / 选题风险评估 / 从综述里挖论文题目」。"
whenToUse: "已有 W3 综述终稿（`review/90-final.md`）与文献笔记，用户要从中提炼可做的研究缺口、并判断可行性时。不适用于：没有一手文献综述的选题、纯工程需求分析、需要大规模系统综述（PRISMA）的场合。"
---

# gap-analysis（DSH 版）

## 这条流水线在整条研究链上的位置

`review-gen`（综述）→ **`gap-analysis`（找缺口）**。若另行安装了 `proposal-gen`，可再接续做问题凝练与假设生成。

输入是上游综述的三层资产：终稿 `review/90-final.md`（**必给**）+ `review/30-notes/` 逐篇笔记 + `review/10-pool.md` 文献池（缺时提示补齐后重跑，不硬跑）。

## DSH 工具映射

同 `review-gen` 技能：`task(subagent_type)` → `subagent(description, prompt)`；`question` → `ask_user_question`（仅主控）；`todowrite` → `todo_write`；`zotero_*` 为 MCP 工具（本机未配，见 §外部依赖）。

## 步骤 0 · 定位角色卡目录

`glob` 一次 `**/review-lab-pipelines/skills/gap-analysis/roles/*.md`，拿到绝对路径记进 `gap-analysis/memory/run.md`；之后派发一律传绝对路径。

## 角色清单（5 张，正文在 `roles/`）

| 角色 | 卡 | 写权限 | 职责 |
|---|---|---|---|
| orchestrator | `roles/orchestrator.md` | 无 | **不派发**：即加载本技能的主会话；只编排，不生成 gap、不改核验结论 |
| gap-extractor | `roles/gap-extractor.md` | 无 | 三层扫描（单篇/综述/跨篇）抽候选，六类型标注 + 锚点三件套；**管召回不剪枝** |
| gap-verifier | `roles/gap-verifier.md` | 无 | 三档核验（伪空白/相邻/候选真空白）+ 最近邻逐维对比 + 检索覆盖说明 |
| gap-scout | `roles/gap-scout.md` | 无 | 四维可行性侦察 + MVR 建议 + 贡献类型预判 |
| audit-scribe | `roles/audit-scribe.md` | `gap-analysis/**` | 唯一写入口：建骨架、`20-gaps.md`、`PROGRESS.md`、`memory/decisions.md` |

## 工作目录与产物

```
gap-analysis/
├─ PROGRESS.md        Phase 0–4 状态（启动检查/抽取/核验/侦察/末端闸口）
├─ 20-gaps.md         Gap 证据表（extractor 全量 → verifier 三档 → scout 四维 → 用户裁决）
└─ memory/
   ├─ decisions.md    末端闸口逐条裁决（只追加）
   └─ run.md          角色卡绝对路径、工具降级记录
```

无 `gap-analysis/` 时**委托 audit-scribe 建骨架**，再进入抽取；已有 `PROGRESS.md` 则按其记录续跑。

## 四个阶段

- **Phase 0 启动检查**：核对三层资产是否齐（终稿必给；笔记/文献池缺失 → 列出缺什么、请用户补齐，或明确「降级为仅终稿模式」并写进 decisions）；确认 Zotero MCP 可用性；把资产清单与降级决定交 scribe 落盘。
- **Phase 1 抽取**：派 gap-extractor，给：`review/90-final.md` + `30-notes/` 清单 + `10-pool.md`（绝对路径）；要求按密度制产出（每 10 篇池内文献 8–15 条），每条含六类型 + 锚点三件套 + 信号强度；回报附「争议项，建议人先看」。产出交 scribe 落 `20-gaps.md` 全量候选。
- **Phase 2 核验（分批）**：候选 >10 条时**分批**调 gap-verifier（每批约 10 条、强信号优先）；每批传该批全量候选（含锚点原文，不许只给编号）+ 池内文献清单；要求每条给三档判定、最近邻逐维对比、检索覆盖说明。批次结果汇总后统一进 Phase 3。
- **Phase 3 侦察**：把 verifier 的**幸存名单**（伪空白剔除、相邻降权保留）连同三档判定与最近邻对比一起交 gap-scout；要求四维各给三档 + 一句理由、MVR、贡献预判；两维「不可行」建议淘汰。
- **Phase 4 末端闸口（必停）**：见下。

## 末端闸口（唯一的闸口，逐条裁决）

向用户呈现**验证裁决清单**：每条幸存 gap 带 ① 类型标注 ② 锚点摘要（item_key/页码/原文摘句）③ 三档判定 + 最近邻对比（差异声明）④ 四维结论 + MVR ⑤ 贡献类型预判。

用 `ask_user_question` 逐条（或分组，每组 ≤5 条）问：**同意 / 推翻（给理由） / 修正（改成什么）**。裁决与理由由 scribe 逐条记 `memory/decisions.md`（D-001 递增），并回填 `20-gaps.md` 的「用户裁决」列。

**不许**主控代裁；**不许**把「相邻」直接砍掉（相邻要降权保留，砍不砍是人的决定）；verifier 判「伪空白」的项也要**列出来**（附反证线索），供用户复核——误杀真机会代价最高。

## 收尾交接

定稿后报告：幸存 gap 清单（ID / 类型 / 一句话 / 强度 / 用户裁决）、证据表路径、被否决项及理由。下一步（可选）：若另行安装了 `proposal-gen`，可从这份证据表继续押主 gap。

## 派发规程（同 review-gen，摘要）

```
subagent(
  description: "<阶段>-<角色>",
  prompt: """
你是 gap-analysis 流水线的 <角色>。以下是你角色卡全文（原文，不得改写）：
<<<roles/<角色>.md 全文>>>
## 本次任务 / ## 输入（绝对路径 + 上游回报原样粘贴） / ## 落盘 / ## 回报格式
① 产出 ② 依据（锚点/页码/检索式） ③ 未决与冲突 ④ 待裁决
"""
)
```

- 上一步回报**原样**进下一步 prompt（尤其实验：verifier 需要 extractor 的全量候选与锚点；scout 需要 verifier 的幸存名单与三档判定）。
- 子代理回报有「## 待裁决」→ 先问人再继续。
- 回报不满足角色卡「输出」段 → 打回重做，不代改。

## 硬约束

1. gap 必须有锚点三件套（池内 item_key + 章节/页码 + 逐字原文）；无锚点的是「我觉得」，不得产出。
2. 文献范围限 `review/10-pool.md` 池内；extractor 禁 websearch/webfetch，查证权只在 verifier。
3. 区分「作者自陈局限」与「你推断的空白」，标 `自陈`/`推断`。
4. verifier 判伪空白必须有反证线索；确认不了标「存疑，升级人工」。
5. scout 按「社科博士生单干」的尺度侦察，不按实验室团队尺度。
6. 只写 `gap-analysis/**`；`review/**` 只读。

## 外部依赖：Zotero MCP

若当前 DSH profile 未配置 Zotero MCP，走降级路径：用户给 PDF 目录/导出文件，extractor 用 `read` 扫描；所有 gap 锚点标「来源：用户导出，无 Zotero 元数据」；**不许**伪造 item_key 或页码。

## 已知差异（与 review-lab 原版）

权限由 `permission` 硬限改为角色卡纪律 + 主控核对；`question` 改 `ask_user_question`；分批核验由主控串行发起（不并行，避免批次间判定漂移）；状态落 `PROGRESS.md` 而非 OpenCode session。
