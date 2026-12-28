# review-lab-pipelines

把 `review-lab` 的 **gap-analysis** 与 **review-gen** 两条 OpenCode 工作流打包为 DeepSeek Harness（DSH）技能的本地插件包：2 个技能、12 张角色卡（review-gen 7 张，gap-analysis 5 张）。

- **gap-analysis**：从已定稿综述、文献池与笔记中抽取研究缺口候选，逐条核验新颖性与可行性，最后由人逐条裁决。1 个末端人工闸口，5 张角色卡。
- **review-gen**：从文献检索、筛选、笔记、大纲到逐节写作和审校的中文文献综述流水线。4 个研究判断闸口，7 张角色卡。

> 本次公开版只收录上述两条工作流；原包中的 proposal-gen 不在此仓库。原始角色材料来自课程本地资料，角色卡保留其来源标注（`roles/*.md` 的 frontmatter `source:`）。本仓库的打包代码与说明以 MIT License 发布；原始角色文本的权利归原作者，若原作者有不同安排请联系调整。

## 结构

```text
review-lab-pipelines/
├─ package.json              # DSH bundle 元数据；main → lib/index.js
├─ cordis.patch.yml          # 自注册补丁（无 !!js）
├─ lib/index.js              # 注册 review-gen、gap-analysis 两个技能
├─ skills/
│  ├─ gap-analysis/          # SKILL.md + roles/（5 张角色卡）
│  ├─ review-gen/            # SKILL.md + roles/（7 张角色卡）+ references/（8 份阶段模板）
├─ scripts/verify-install.mjs # 不联网、不依赖原始资料目录的可移植自检
├─ INSTALL.md
└─ README.md
```

## 安装

在已安装 DeepSeek Harness 的电脑上，获取本仓库后把 **`review-lab-pipelines` 目录本身**作为本地插件安装（不要选父目录）。可在 DSH 的插件管理界面选择本地插件目录，或使用你所用版本的本地插件安装命令。安装后新开一个会话，技能列表中应出现 `gap-analysis` 与 `review-gen`。具体步骤和排障见 [INSTALL.md](INSTALL.md)。

## 使用

- 说“用 gap-analysis 核查这份综述里的研究缺口”或直接点名技能。
- 说“用 review-gen 写一篇文献综述”并给出范围、文献文件或检索要求。

两个技能都会在关键研究判断处停下来问用户，而不是自动决定纳入哪些文献、采用哪个大纲、留下哪些 gap。它们需要用户提供本地文献；DSH 默认不带 Zotero MCP，此时按各 `SKILL.md` 的降级路径使用导出的 PDF、BibTeX、CSV 或笔记文件，并如实标“无 Zotero 元数据”。

## 自检

在 `review-lab-pipelines` 目录中运行：

```powershell
node scripts/verify-install.mjs
```

脚本只读本地文件、使用假的宿主上下文调用入口，核对：包元数据、自注册补丁、入口未静态导入宿主包、角色卡数量与结构、两个 SKILL.md、入口能注册两个带 `resourceBase` 的技能。期望退出码 0，末行为“32 项通过，0 项失败”。

本包在 DSH 桌面版 0.3.0-rc.4 实际使用，2026-12-28 在 Node v24.22.2 上自检通过。

## 与 OpenCode 版的差异（如实说明）

| OpenCode | DSH 打包版 |
| --- | --- |
| `permission.edit: deny` 由宿主硬拦 | 写权限写进角色卡纪律 + 主控核对；仍约定 `audit-scribe` 是唯一写入口 |
| `task: "review-gen/*"` 白名单 | 技能里只列对应角色，靠派发规程约束 |
| 子角色 `question: deny` | 子代理通过“## 待裁决”上抛，由主控问用户 |
| `zotero_*` MCP 工具 | 若 profile 未配 MCP，则使用用户导出的 PDF/BibTeX/CSV/笔记；所有笔记标“无 Zotero 元数据” |

DSH 对角色工具权限的约束比 OpenCode 的宿主硬拦截更软；研究判断闸口仍需用户本人裁决，不能把 AI 的候选、评审或证据标注当作已经核验的结论。

## 排障

若安装后技能列表不出现，先确认：

1. 在插件管理界面看到的是 `review-lab-pipelines` 且 enabled；命令中的 entryId 通常形如 `include:review-lab-pipelines`。
2. **新开一个会话**（技能清单在会话创建时生成）。
3. 运行 `node scripts/verify-install.mjs` 看包是否完整。
4. 若日志出现 `TypeError: this is not a function`，说明落到了很旧版本入口的 logger 调用方式；本仓库入口使用成员调用 `logger.warn(...)`，请确认安装的是本目录当前版本。

## 来源与致谢

- 工作流编排与角色卡来自课程 `review-lab` 的 OpenCode agents；本包把编排规程映射为 DSH 技能与 subagent 派发，仅收录 gap-analysis、review-gen 两条并清理公开文档中的本机路径。
- 打包与自检脚本在 DeepSeek Harness 中整理和验证。
