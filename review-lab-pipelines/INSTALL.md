# 安装（本地插件包）

这是 DeepSeek Harness（DSH）的本地 **bundle 插件包**。它包含纯文本与 JavaScript，不依赖某个特定电脑路径，也不包含模型密钥或 Zotero 数据库。

- 包含：`gap-analysis`、`review-gen` 两个技能；12 张角色卡；8 份 review-gen 阶段模板。
- 不包含：`proposal-gen`、MCP 服务、模型密钥、Zotero 数据库；不联网也能安装。
- 安装：选择 **`review-lab-pipelines` 目录本身**作为本地插件，而不是父目录。

## 一、前置

| 项 | 要求 |
| --- | --- |
| DeepSeek Harness | 已有可用的 DSH 安装；本包在桌面版 0.3.0-rc.4 实际使用过 |
| Node.js | 仅运行自检或本地开发时需要，Node 22+ |
| 网络 | 安装和自检不需联网；不需要从 npm 下载依赖 |

## 二、安装

### 方式 A：在 DSH 插件管理器中安装

1. 获取本仓库并解压（若下载 ZIP），得到 `review-lab-pipelines/` 目录；里面应有 `package.json`、`cordis.patch.yml`、`lib/`、`skills/`。
2. 在 DSH 中打开插件管理／扩展页面，选择从**本地目录**安装。
3. 选择 **本目录** `.../legal-research-ai-tools/review-lab-pipelines`，确认安装并启用。
4. 安装后**新开一个会话**，技能列表里应出现 `gap-analysis` 与 `review-gen`。

### 方式 B：使用本地插件命令

如果你所用版本的 DSH 提供本地插件命令，也可在仓库根目录运行（profile 名称和命令随版本可能变化，以你的 DSH 文档为准）：

```powershell
dsh plugin --profile desktop add "<本仓库路径>\review-lab-pipelines"
```

也可以向你的 DSH 助手说：把 `…\review-lab-pipelines` 这个本地目录作为 DSH bundle 插件安装。

## 三、安装后核验

### 包自身自检

在 `review-lab-pipelines` 目录运行：

```powershell
node scripts/verify-install.mjs
```

它以假宿主上下文实际加载入口，核对两个技能能否注册，并核对角色卡数量、SKILL.md 与包元数据。脚本不联网，不依赖原始资料目录。成功时应输出“32 项通过，0 项失败”，退出码 0。

### 宿主侧核验

新建会话后，技能列表应包含：

- `gap-analysis`
- `review-gen`

看到说明技能已注册。随后可直接点名技能（例如“用 gap-analysis 分析这份文献综述的缺口”）。

## 四、使用时的外部依赖

两个技能可在不配置 Zotero MCP 的情况下运行：由用户提供笔记或导出的 PDF / BibTeX / CSV / Markdown 文件，并如实标“无 Zotero 元数据”；不得伪造 Zotero item_key 或页码。

若要配置 Zotero MCP，需要：

1. 在电脑上另行安装可用的 Zotero MCP 服务。
2. 在你的 DSH profile 中配置 `@deepseek-ai/dsh-mcp-client`，命令指向你自己的 Zotero MCP 可执行文件（`serve` 子命令），并按其文档设置环境变量。具体路径以你的安装为准。

## 五、排障

| 现象 | 处理 |
| --- | --- |
| 技能列表里没有两个技能 | 先确认插件 enabled，然后**新开一个会话**；再跑 `node scripts/verify-install.mjs`。 |
| 日志出现 `TypeError: this is not a function` | 确认安装的是本仓库当前版本，入口用成员调用 `logger.warn(...)` 写日志。 |
| 启停命令报 `unknown-plugin` | 使用已安装条目的 entryId（通常形如 `include:review-lab-pipelines`），而不是包名作为插件 id。 |
| 想临时关闭 | 在插件管理器禁用该插件，或使用 DSH 对 bundle 的卸载/禁用操作。 |
| 想彻底移除 | 用 DSH 的 remove bundle 操作；是否保留解压目录不影响卸载。 |

若版本升级后宿主接口变化，先看 `lib/index.js` 的 `apply` 是否仍被宿主按普通函数调用，并运行自检确认。技能仅注册入口；派发角色时 DSH 的 subagent 工具仍需在宿主中可用。
