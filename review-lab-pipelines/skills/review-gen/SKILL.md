---
name: "review-gen"
version: "0.1.0"
description: "中文文献综述生成流水线（DSH 版）：检索→筛选→提取→大纲→逐节写作→节级评审→润色→终审，4 个研究判断闸口必停人在环。7 张角色卡原样取自 review-lab 的 OpenCode agent（researcher / outline-drafter / writer / reviewer / editor / audit-scribe + orchestrator），由主控用 DSH subagent 派发。适用「写文献综述 / 生成综述初稿 / 整理综述大纲 / 构建文献池 / 逐节写作 / 引用核对 / 修改综述」；依赖 Zotero MCP（未配置时有降级路径）。"
whenToUse: "用户给出选题与文献范围、要求产出 6000–8000 字中文课程作业式综述，或要求续写/修改已有综述时。不适用于：一次性问答式文献罗列、无一手文献可核的综述、纯翻译/润色单段文字。"
---

# review-gen（DSH 版）

## 这是什么，为什么是 skill 而不是 agent preset

review-lab 里这套是 **OpenCode 的项目级 agent**：`primary` 编排者 + `subagent` 角色，靠 `permission` 硬限工具、靠 `question` 工具在闸口停机。DSH 里**没有**等价的「命名子代理注册表」——技能不能注册 agent，角色只能靠**派发话术 + 角色卡**复现。本次公开的包收录 `review-gen` 与 `gap-analysis` 两条工作流，共 12 张角色卡；编排规程写进 SKILL.md，角色正文保留在 `roles/`。

代价（如实说）：OpenCode 的 `permission: {edit: deny}` 是**宿主强制**的；DSH 侧只能靠「角色卡里的纪律 + 主控核对回报」**软约束**。要硬限，得另配 agent preset 收窄工具集——本包不替用户改预设。

## DSH 工具映射（OpenCode → DSH）

| OpenCode | DSH | 备注 |
|---|---|---|
| `task(subagent_type="review-gen/writer")` | `subagent(description, prompt)` | 子代理**不共享本会话上下文**：角色卡全文 + 上游输入 + 落盘路径必须写进 prompt |
| `question` | `ask_user_question` | 只有主控能用；子代理没有，改由「回报里的 ## 待裁决」上抛 |
| `todowrite` | `todo_write` | 主控维护阶段进度 |
| `read` / `edit` / `write` | 同名 | 写范围靠纪律；`audit-scribe` 是唯一有权建目录/写日志的角色 |
| `webfetch` / `websearch` | `web_fetch` / `web_search` | 角色卡写 `deny` 的角色不要用 |
| `zotero_*` (MCP) | 同名 MCP 工具 | **本机 profile 未配 zotero MCP**，见 §外部依赖 |

## 步骤 0 · 定位角色卡目录（每次流水线开始做一次）

1. 先试相对路径 `roles/researcher.md`（技能目录即 resourceBase）。
2. 失败就 `glob` 一次：`**/review-lab-pipelines/skills/review-gen/roles/*.md`（在 DSH profile 的 `node_modules` 下）。
3. 拿到绝对目录后**记进 `review/memory/run.md`**，之后派发一律用绝对路径交给子代理（子代理 cwd 未必同主控）。

## 角色清单（7 张，正文在 `roles/`）

| 角色 | 卡 | 写权限 | 派发时机 |
|---|---|---|---|
| orchestrator | `roles/orchestrator.md` | 无 | **不派发**：本角色就是加载本技能的主会话，规程即本文 |
| researcher | `roles/researcher.md` | 无 | Phase 1：检索、筛选候选、逐篇结构化笔记（笔记正文回传，由 scribe 落盘） |
| outline-drafter | `roles/outline-drafter.md` | 无 | Phase 2：2–3 套候选大纲 → 合并统一 |
| writer | `roles/writer.md` | `review/**` | Phase 3：一次一节，写完即停 |
| reviewer | `roles/reviewer.md` | 无 | 节级评审（<4 分打回，≤3 轮）+ 终审（Snyder 四准则） |
| editor | `roles/editor.md` | `review/**` | Phase 4：润色（不改事实） |
| audit-scribe | `roles/audit-scribe.md` | `review/**` | 全程：建骨架、写 PROGRESS/decisions/search-log、落盘其他角色的产出 |

## 目录与产物

```
review/
├─ PROGRESS.md            阶段状态 / 下一步 / 未决问题（每阶段末必更新）
├─ pool.csv               候选池（researcher 回传，scribe 落盘）
├─ 10-pool.md             纳入池 + 排除清单（G-纳入 后）
├─ 30-notes/<item_key>.md  六字段笔记
├─ outline.md             定稿大纲（G-大纲 后）
├─ drafts/sec-XX.md       分节草稿
├─ final/review-v1.md     终稿
├─ memory/decisions.md    闸口裁决表（D-001…）
├─ memory/search-log.md   检索留痕（query｜类型｜top-k｜命中）
└─ memory/run.md          本次运行的角色卡绝对路径 + 工具降级记录
```

`review/` 不存在时**不要自己建**：委托 audit-scribe 建骨架（含 `memory/`、`30-notes/`、`PROGRESS.md` 初始清单），然后从 Phase 0 开始；`review/PROGRESS.md` 已存在则按其「下一步」续跑。

## 派发规程（每个角色都照这个模板）

```
subagent(
  description: "<阶段>-<角色>",
  prompt: """
你是 review-gen 流水线的 <角色>。以下是你的角色卡全文（原文，不得改写）：

<<<roles/<角色>.md 全文>>>

## 本次任务
<一句话：做什么、做到哪个边界停>

## 输入（只给必需，路径均为绝对路径）
- <文件路径>：<一句话说明 + 关键内容摘要>
- <上游回报里的表/清单原样粘贴>

## 落盘
<有写权限的角色：写到 <绝对路径>，写完回报路径>
<无写权限的角色：不要写盘，正文放回报里>

## 回报格式
① 产出（路径或正文）② 依据（锚点/页码/检索式）③ 未决与冲突 ④ 待裁决
"""
)
```

纪律：
- **一个角色一个子代理**，不合并阶段；子代理之间不互相调用。
- 上一步的回报要**原样**进下一步的 prompt（不许主控转述成摘要，除用户明确要求压缩）。
- 子代理回报里出现「## 待裁决」→ 主控**先问人**，再继续；不许自己拍板往下走。
- 派发后核对回报是否满足角色卡的「返回给编排者」段；不满足就打回重做（不代改）。

## 四个闸口（必停，不许连跳两级）

闸口一律用 `ask_user_question` + 把材料写成可读表格；裁决由 audit-scribe 记进 `memory/decisions.md`。

| 闸口 | 位置 | 递给用户的材料 | 等什么决策 | 记录 |
|---|---|---|---|---|
| **G-纳入** | researcher 出候选池后 | `item_key｜标题｜年份｜类型｜摘要首句｜初判｜理由`，含示例行与疑似排除行；拿不准的标「待定」全部递上来 | A 全按初判 / B 改指定条目 / C 扩池补检 | D-001 |
| **G-大纲** | outline-drafter 合并后 | 2–3 套候选大纲（主题式 / 制度演进式 / 问题—对策式），每套列节标题 + 每节 2–3 个论点锚点 + 对应 item_key | A/B/C 选一套 / 指定合并或拆分 | D-002 |
| **G-引用** | 每节 writer 产出后 | 3 条引用核对表：`正文论点｜证据位置(页码)｜原文摘句｜成立?` + 检索质量报告（前 5 条相关性、语义 vs 关键词差异、有无串主题） | A 成立继续 / B 改某条 / C 重写该节 | D-003 起逐节递增 |
| **G-终审** | reviewer 终审后 | Snyder 四准则评分表（完整性/透明性/清晰性/贡献，各 1–5 分 + 理由）+ 问题节清单 + 目录 + 锚点转编号对照表 | A 接受 / B 再改一轮（指明准则）/ C 重来大纲 | 末行 |

交互纪律：闸口给编号（G-纳入-1、D-001…），用户回「通过 / 改 X / 重来」。**一次只推进一个阶段**。

## 阶段流程

- **Phase 0 立项**：确认选题、Zotero 分类/检索范围、目标字数（默认 6000–8000）、文类与读者；确认 Zotero MCP 是否可用（不可用走 §外部依赖 的降级路径）。
- **Phase 1 检索与筛选**：派 researcher → 回传候选池 + 每篇「为什么进/出」的一句话 → 主控汇总成表 → **G-纳入** → scribe 落盘 `pool.csv` / `10-pool.md`。
- **Phase 2 提取与组织**：派 researcher 逐篇出六字段笔记（核心 3–4 篇读全文，默认前 10 页；扫描件只读摘要并标「仅摘要」）→ scribe 落盘 `30-notes/` → 派 outline-drafter 出 2–3 套候选并合并 → **G-大纲** → scribe 落盘 `outline.md`。
- **Phase 3 逐节写作**：对每节派 writer（一次一节）→ 派 reviewer 节级评审（<4 分打回 writer 重写，**≤3 轮**）→ **G-引用** → 通过后进下一节。全部节完成后拼草稿。
- **Phase 4 润色与终审**：派 editor 润色（只改语言/结构/衔接，不改事实）→ 派 reviewer 按 Snyder 四准则终审（任一准则 <3 分 → 问题节重评，最多 3 轮）→ **G-终审** → scribe 出 `final/review-v1.md` 并把锚点一次性转编号引用。
- **收尾**：报告终稿路径、字数、四准则分数、未决引用、下一步建议；`PROGRESS.md` 写「已完成」。

## 引用规则（硬约束，写进每个 writer/reviewer 的 prompt）

1. 只用池内文献与由它们生成的笔记；池外文献一律不进正文。
2. 写作期用「作者(年份)《完整标题》(p.X)」作语义锚点；终稿一次性转编号引用。
3. 没实际读过的不写「据某文」；只读摘要的标「仅摘要」，不写具体页码。
4. 每条引用给「正文论点 / 证据位置(页码) / 原文摘句」三元组。
5. 润色不改事实；Editor 只改语言、结构与衔接。
6. 中文写作，术语首次出现给英文原文。
7. 任何「没搜到 / 工具报错」原样告诉用户，**不许用常识补文献**。

## 外部依赖：Zotero MCP

若当前 DSH profile **尚未配置** Zotero MCP，有两条路：

- **A 配 MCP（推荐，能力完整）**：在当前 profile 里加 `@deepseek-ai/dsh-mcp-client` 行，命令填你本机 Zotero MCP 可执行文件的路径，参数 `serve`，env `PYTHONUTF8=1`、`HF_HUB_OFFLINE=1`、`TRANSFORMERS_OFFLINE=1`。改完重启会话才生效；具体命令路径以你的 Zotero MCP 安装为准。
- **B 降级（不配也能跑）**：用户提供 PDF 目录或已导出的 `items.json`/`pool.csv`；researcher 用 `read` + `web_search` 补元数据；所有笔记标「无 Zotero 元数据，来源：用户导出」；不编页码、不编 item_key。

**不许**在降级模式下伪造 `zotero_*` 调用或假装读过全文。

## 断点续跑

1. 每阶段结束立刻更新 `review/PROGRESS.md`（阶段状态、下一步、未决问题）。
2. 每次检索记 `memory/search-log.md`：`query｜检索类型｜top-k｜命中 item_key`。
3. 每个闸口决策记 `memory/decisions.md`：`ID｜时间｜闸口｜我看到的材料摘要｜我的决策｜理由｜影响的下游文件`。
4. 用户说「继续」：先读 `PROGRESS.md`，从「下一步」恢复，重读对应 decisions 行与产出文件，**不重复已完成的闸口**。
5. 停机时正处于闸口 → 重新递上同一份材料、重新等裁决，**不自行假定「通过」**。

## 已知差异（与 review-lab 原版）

| 项 | 原版 | 本包 |
|---|---|---|
| 权限 | `permission` 宿主硬限 | 角色卡纪律 + 主控核对（软约束） |
| 闸口 | `question` 工具 | `ask_user_question`（主控），子代理只能「待裁决」上抛 |
| 并行 | 可并行 task | 默认串行；确需并行时用多个 `subagent` 同时发，但闸口仍由主控串行处理 |
| 状态 | OpenCode session | `review/PROGRESS.md` + `memory/*.md` |
| 目录 | 项目根 `review/` | 同（先把 DSH 工作目录切到项目根：`working_directory(cd=...)`） |
