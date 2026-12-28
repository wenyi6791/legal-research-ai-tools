# dsh-hohfeld-matrix

> 霍菲尔德法律关系矩阵 · 案例建模画布  
> 一个插件同时提供 **host 工具** 与 **Client-UI**：本地确定性引擎，零外部 API，¥0 运行成本。

## 功能

- **八概念速查**：权利 Claim-right / 义务 Duty / 特权 Privilege / 无权利 No-right / 权力 Power / 责任 Liability / 豁免 Immunity / 无能力 Disability，含对应关系（correlative）、对立关系（opposite）、中文释义与例子。
- **事实录入**：选择主体（甲或乙）对相对人主张的霍菲尔德位置，填写同一事项 `matter` 与备注；支持添加、删除、互换甲乙、重置画布。
- **2 × 8 关系矩阵**：甲、乙各占一行、八个位置各一列；录入的一方为「明示」，对方由对应关系自动补全为「推定」。点任意格可看概念释义、来源事实与对应/对立关系。
- **点开说明：为什么归入 + 要成立/改成它需要什么**：点击矩阵任意格、事实条目的类型标签（或 02 概念提示框里的「点开…」链接），详情区会显示：
  - **为什么归入「权利」等位置？**——该位置的判断问题（形式归类判准）、逐条来源理由：明示事实为何归入该位置（按持有方/相对方、事项与备注说明），以及推定来源由哪一方的事实按哪组对应关系推出；附易混点提醒（例如「权利」要求他人不为，而「特权」是自己可以为）；
  - **要成立 / 改成该位置，需要什么？**——要件清单（如权利：相对人明确、要求内容具体、规范基础、同一事项上对应方的义务闭合）与在工具中的操作步骤（直接录入、由对方推导、删除旧条目后按新类型重新添加）；
  - 空单元格也会显示判准与要件；「归类」是对已录入 `holder + kind + matter` 的形式归类，不会从自然语言事实自动判断法律类型。
- **按事项一致性校验**：仅比较文字完全相同的事项；自动发现
  - 冲突（conflict）：如甲主张权利，乙在同事项却主张特权（与义务对立）；
  - 不对应（mismatch）：双方位置不是霍菲尔德对应面；
  - 同一主体同事项存入对立位置（self-conflict）、同位置重复（duplicate）等提示/错误。
- **案例分析备忘**：自动生成 Markdown 矩阵、事实表、按事项校验清单，可一键复制或下载 `.md`。
- **本地保存**：浏览器 `localStorage` 自动保存当前画布；两个预设帮助快速上手：
  - 「示例 · 土地案」：甲对土地的权利/特权/权力/豁免，自动推定乙的义务/无权利/责任/无能力；
  - 「示例 · 冲突校验」：甲主张权利、乙对自己的进入主张特权 → 1 个冲突。
- **上传案例原文档 · 本地识别 · 0 token**：工作台顶部「00 · 上传案例原文档」可读取 `.docx / .txt / .md / .html`；浏览器本地解压 DOCX 并读 `word/document.xml`（不联网、不调用模型），再用确定性规则把起诉状/合同等原文提炼成候选法律关系（主体映射、事项、八位置类型、置信度、规则编号、依据原句），自动生成 2×8 矩阵。识别报告会显示原文摘要、未自动归类片段与待人工复核提示；PDF/旧 `.doc`/损坏文件会给出清晰错误提示。

> 仅用于教学演示与形式化建模，不构成法律意见。

## 安装

要求 DSH `>=0.2.2-rc.3`。本项目在桌面版 **0.3.0-rc.4** 上实测通过；更新版本可能存在接口变动，安装前请先运行自检。

```powershell
# 将 <本仓库路径> 换成你实际克隆或解压后的绝对路径
dsh plugin --profile desktop add "<本仓库路径>\dsh-hohfeld-matrix"
```

本地路径会以 Junction 链接到 profile 的 `node_modules`。修改源码后重启 DSH 生效；卸载：

```powershell
dsh plugin --profile desktop remove dsh-hohfeld-matrix
```

也可以在 DSH 的插件管理器中选择本地插件目录 `dsh-hohfeld-matrix` 安装。

## 在界面中使用

左侧栏 **霍菲尔德矩阵** → 打开工作台。

0. 「00 · 上传案例原文档」点「＋ 上传案例原文档」选择案件文档（`.docx/.txt/.md/.html`）。文件只在浏览器本地处理，识别 0 token、0 网络；识别报告逐条列出 `F1…` 候选关系与未归类片段，可人工修改后再用。内置 `sample-case.docx`（借款起诉状）可作试跑样本。
1. 在「01 · 案件信息」输入案件标题，或点「示例 · 土地案」/「示例 · 冲突校验」/「清空画布」。
2. 「02 · 添加法律关系」选择主体（甲（对乙）或乙（对甲））、关系类型、行为/客体/事项、可选备注，点「添加到建模画布」。
3. 右侧「04 · 二主体 × 八位置关系矩阵」查看明示/推定格；点格子或 03 事实条目的类型标签，看释义、来源、**为什么归入该位置**以及**成立/改成该位置需要什么**。
4. 下方「05 · 事项级一致性校验」查看每个事项的状态与问题说明。
5. 最下方查看/复制/下载 Markdown 备忘。

## Host 工具（LLM 可直接调用）

| 工具 | 作用 |
|---|---|
| `hohfeld_reference` | 不传参数返回八概念完整速查；传 `kind` 查询单个概念的意义、对应/对立、例子，以及 `guide`（`standard` 归类问题、`rationale` 理由模板、`requirements` 成立/改成该位置的要件、`caution` 易混点）。 |
| `hohfeld_check_pair` | `aKind` = 甲对乙的位置，`bKind` = 乙对甲的位置；返回 `consistent` / `conflict` / `mismatch`、期望对应位置与中文理由。 |
| `hohfeld_case_matrix` | 输入 `{ title?, facts: [{ id?, holder: "甲"|"乙", kind, matter, note? }] }`；返回结构化矩阵 `{ ok, title, parties, facts, rows, matters, issues, stats }` 与 `markdown` 备忘。 |

示例：

```json
{
  "title": "甲的土地案",
  "facts": [
    { "id": "L1", "holder": "甲", "kind": "claimRight", "matter": "乙进入甲的土地", "note": "排除他人进入" },
    { "id": "L2", "holder": "甲", "kind": "privilege", "matter": "甲自己进入该土地", "note": "自己使用" },
    { "id": "L3", "holder": "甲", "kind": "power", "matter": "许可乙进入或转让该土地", "note": "单方改变法律关系" },
    { "id": "L4", "holder": "甲", "kind": "immunity", "matter": "改变甲对该土地的法律地位", "note": "不受乙单方支配" }
  ]
}
```

## 目录

```
dsh-hohfeld-matrix/
├─ package.json        # dsh.bundle.patch + dsh.client 声明，exports 显式列出 core 文件
├─ cordis.patch.yml    # - insert: id=hohfeld-matrix, name=dsh-hohfeld-matrix
├─ index.js            # host：概念表、GUIDES（归类理由/成立要件）、checkPair、analyzeCase、3 个 tools.register + output schema/render
├─ lib/
│  └─ client.js        # Client-UI：window.__ModuleLoader__.load + React h 工作台，内嵌同规则 CORE + GUIDES/fillRoles + 本地原文上传识别
├─ tests/              # 四组可移植测试 + 示例 TXT/DOCX
└─ README.md
```

`lib/client.js` 顶部 IIFE 末尾把同规则内核暴露为 `window.__hohfeldCore`（`ORDER`、`CONCEPTS`、`PAIRS`、`GUIDES`、`fillRoles`、`analyzeCase`、`checkPair`、`extractFromText`、`extractDocxText`、`readCaseDocumentFile`、`normalizeDocumentText`）供对拍与教学查看；UI 本身注册到 `main`（key `hohfeld-workbench`）与 `sidebar.panellist`（id `hohfeld-workbench`，label「霍菲尔德矩阵」）。

## 测试

在仓库根目录或 `dsh-hohfeld-matrix` 目录中，用 Node.js 22 及以上版本运行：

```powershell
node tests/hohfeld-host-test.mjs
node tests/hohfeld-client-test.mjs
node tests/hohfeld-guide-test.mjs
node tests/hohfeld-import-test.mjs
```

四组测试于 2026-12-28 在 Node v24.22.2 上全部通过：

- `hohfeld-host-test.mjs`：`HOHFELD HOST TESTS: PASS`，含土地案、冲突案、非法输入/自相矛盾/重复的断言。
- `hohfeld-client-test.mjs`：`HOHFELD CLIENT TESTS: PASS`，验证 bundle 契约、注入 slots、client/host 备忘逐字一致、最小 React 渲染树 smoke、`window.__hohfeldCore` 对拍。
- `hohfeld-guide-test.mjs`：`HOHFELD GUIDE TESTS: PASS`，验证 8 概念 GUIDES 完整性、host/client 逐项一致、`fillRoles` 占位符替换、host `reference()` 返回 guide，以及选中明示格/推定格/空格的详情渲染。
- `hohfeld-import-test.mjs`：`HOHFELD IMPORT TESTS: PASS`，验证 `.txt` / 真实 `.docx` 原文在**禁止 fetch 的 Node vm** 中本地解压、提炼出同样 7 条关系、直接交给 `analyzeCase` 生成矩阵（`facts 7 / matters 7 / conflicts 0`）、错误格式提示、以及识别区源码不含任何网络/模型端点。

仓库根目录的 `docs/screenshots/hohfeld-workbench.webp` 是实际桌面界面的脱敏裁剪图。`tests/sample-case.txt` 与 `tests/sample-case.docx` 是一份虚构的借款起诉状，可用于试跑本地原文识别。

## 成本

- 零外部网络请求、零付费 API、零模型调用。所有计算（包括 DOCX 原文解压与识别）为普通 JavaScript 函数，100% 确定性，**案例上传识别消耗 0 token**。
- 运行成本 ¥0，在本机完全离线可用。
- 原文识别的边界：规则 v1 只依据当事人别名、诉讼/禁止/授权/责任等显性线索提炼初稿；不会自动理解复杂法律推理，可能出现误归类或同义事项未合并，界面与报告均提示“识别结果只是初稿，请逐条核对”，也可在矩阵中手工修改。
