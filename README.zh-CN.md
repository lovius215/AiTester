# @loviusc/sa-qa (`sa-qa`) — 简体中文说明书

[![npm version](https://img.shields.io/npm/v/@loviusc/sa-qa.svg)](https://www.npmjs.com/package/@loviusc/sa-qa)
[![Companion: @loviusc/sa-spec](https://img.shields.io/npm/v/@loviusc/sa-spec.svg?label=sa-spec)](https://www.npmjs.com/package/@loviusc/sa-spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

> 零外部依赖的 QA 测试设计与人工验收 CLI 工作台：直接对接上游配套工具 [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) 规格产出可追溯 5 类测试用例（`UI` / `BIZ` / `FLOW` / `EDGE` / `PERM` + `REG` 回归），按使用场景导出离线交互 HTML、CSV、PDF 或 Markdown，并预留未来 AI 自动实测接口。
>
> 🔗 **配套工作流**：[`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec)（系统分析与规格产出） → 开发实现 → **`@loviusc/sa-qa`**（测试设计与人工验收）

<p align="center">
  <b>🌐 Languages:</b>
  <a href="./README.zh-TW.md"><b>繁體中文</b></a> |
  <a href="./README.zh-CN.md"><b>简体中文</b></a> |
  <a href="./README.en.md"><b>English</b></a> |
  <a href="./README.ja.md"><b>日本語</b></a> |
  <a href="./README.ko.md"><b>한국어</b></a>
</p>

---

## 1. 快速开始与前置条件

### 上游 `sa-spec` 目录要求
`sa-qa` 会读取上游 [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) 项目目录（指向根目录或 `project/` 均可），最少需包含 `project/index.md`、`system-spec.md` 与 `REQ-xxx-*/`（`srs.md`、`openapi.yaml`、`db-schema.md`、`handoff.md`、`uml/*.puml`）。
> 💡 若尚未建立 `sa-spec` 项目，可直接将 `--spec-dir` 指向本仓库自带的 [`./sample/upstream-spec/zh-CN`](./sample/upstream-spec/zh-CN) 立即体验。

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang zh-CN --spec-dir ../my-spec --format html
```

直接运行 `sa-qa init` 将交互询问：
1. 锁定语言（`zh-TW`、`zh-CN`、`en`、`ja`、`ko`）
2. 上游 `sa-spec` 项目目录路径（并即时校验有效性）
3. 默认导出格式（`html` / `csv` / `pdf` / `md`）

### 初始化后的 QA 工作区结构
```text
my-qa/
├── .sa-qa.json               # 单一负责人配置（语系、specDir、defaultExport）
├── AGENTS.md                 # AI Agent 协作规范入口
├── readme.md                 # 工作区速查说明
└── qa/
    ├── index.md              # 自动维护的覆盖率与轮次总览表
    ├── spec-gaps.md          # 上游未定义规格缺口记录
    ├── test-cases/           # 静态测试用例库（REQ-xxx-*.md，含 specHash）
    └── test-runs/            # 历次独立测试轮次（run.json, checklist.md, defects.md, exports/）
```

## 2. 上游目录丢失防呆与极简架构
- 运行 `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 前强制校验 `specDir` 是否存在；若目录移动或失效，立即安全停止并重新询问新路径，严禁臆测用例。
- 完整规范与模板内置于 CLI（通过 `sa-qa instructions` / `rules` / `templates` 动态读取），工作区不创建 `skills/` 或 `rules/` 文件夹。
- **用例库与测试轮次分离**：`qa/test-cases/` 更新与重产永不覆盖 `qa/test-runs/` 既有测试记录。

## 3. 离线交互 HTML 测试板 (Interactive HTML Board)

运行 `sa-qa run` 或 `sa-qa export --format html` 会生成**单文件离线 HTML 交互测试板**，无需搭建服务器或登录账号，直接用浏览器打开即可点测：

![@loviusc/sa-qa 离线交互 HTML 测试板预览（简体中文）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/html-board.zh-CN.png)

- **进度条、7 项 KPI 与阻断上线警示**：实时展示总用例数、已测进度、`Pass` / `Fail` / `Blocked` / `N/A` 与通过率；当存在未闭环 `P0`/`P1` Fail 或 Blocked 时顶部亮起红色阻断警示横幅。
- **一键 5 态点测与自动填充**：顶部输入“当前测试者”和“测试环境／版本”后，点击卡片状态按钮自动写入测试者、勾选 `人工复核 (humanVerified)` 及 ISO 时间戳（点回 `Pending` 自动清空时间戳与复核状态）。
- **多维筛选与精简模式**：支持分类、风险、状态、关键词搜索、**只看未测 (Pending)** 及 **精简模式（收起步骤，点击标题单独展开）**。
- **一键复制 Bug Markdown**：标记为 `Fail` / `Blocked` 时显示“复制 Bug Markdown”按钮，一键复制含前置条件、复现步骤、预期与实际结果的 Markdown 贴到 Jira / GitHub Issues。
- **本地自动暂存与防覆盖保护**：进度实时保存在 `localStorage`（记录 `baseUpdatedAt` 防止旧草稿覆盖新版 `sync` 结果），板内支持直接 **导出结果 JSON**、**导出 Excel CSV** 以及 **打印／存为 PDF**（无本地浏览器执行 `sa-qa export --format pdf` 时自动退回 `.printable.html`）。

## 4. AI 对话工作流与终端 CLI

- **在 AI 编辑器中如何使用**：使用支持 `AGENTS.md` 的 AI 工具（Cursor / Claude Code / Codex / Antigravity）打开 `my-qa/` 后，在聊天框输入 `qap REQ-001` 或 `qag REQ-001`，AI 即依 `AGENTS.md` 自动调用 `sa-qa instructions` 加载规范。
- **CLI 与 AI 的分工**：终端 `sa-qa gen` 可 0-Token 快速产出 5 类用例骨架；搭配 AI `qap → qag` 则能深度解析 `openapi.yaml` / `uml/*.puml` 补齐精细测试步骤，并将缺口记录于 `qa/spec-gaps.md`。

| AI 对话指令 | 简写 | 用途说明 |
| :--- | :--- | :--- |
| `qa:init` | `qai` | 锁定 5 语系、绑定 `sa-spec` 目录与默认导出格式 |
| `qa:plan` | `qap` | 读 `REQ-xxx` 规划范围与风险，未定义规格写入 `qa/spec-gaps.md` |
| `qa:gen` | `qag` | 产出/深写 `qa/test-cases/REQ-xxx-*.md` 并跑 `verify` |
| `qa:run` | `qar` | 建立独立测试轮次并按场景导出 `html` / `csv` / `pdf` / `md` |
| `qa:sync` | `qas` | 导入 JSON/CSV 结果回写 `run.json` 并自动汇总 `defects.md` |
| `qa:diff` | `qad` | 比对 `sa-spec` 变动与 `_deprecated/`（检测 `STALE` / `UNCOVERED` / `DEPRECATED`） |
| `qa:commit` | `qac` | `verify` 通过后更新 `qa/index.md` 并安全 Git commit / push |
| *(预留)* `qa:exec` | `qae` | 未来 Stage 2~3 扩展：自动化脚本或 AI 安全白名单实测回写 |

## 5. 完整工作流程图

![@loviusc/sa-qa 端到端 QA 测试工作流程（简体中文）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.zh-CN.svg)

```text
sa-spec ─▶ qai / init (锁定语系 + 校验 specDir) ─▶ qap (范围规划 + spec-gaps.md) ─▶ qag / gen (5 类 + REG)
  ─▶ qar / run (独立轮次 + HTML/CSV/PDF/MD) ─▶ HTML 交互点测/CSV编辑 ─▶ qas / sync [--merge] (run.json + defects.md) ─▶ --from-failed 复测 ─▶ qac / commit
```

## 6. 完整实战示例（以 `REQ-001` 会员登录 + `REQ-002` 定时任务为例）

```bash
# Step 1. 初始化并绑定上游 sa-spec
mkdir my-qa && cd my-qa
sa-qa init --lang zh-CN --spec-dir ../my-spec --format html
# 🔗 已绑定上游 sa-spec 目录：../my-spec（检测到 2 个需求，上游语系：zh-CN）

# Step 2. 产出 UI / BIZ / FLOW / EDGE / PERM (+ REG) 用例并执行严格验证（纯后端 UI 自动标为 N/A）
sa-qa gen --all
sa-qa verify --strict

# Step 3. 建立 SIT 测试轮次（导出全格式）与 P0/P1 冒烟测试板
sa-qa run v1.0-sit --env Staging --build v1.0.0 --format all
sa-qa export latest --format html --risk P0,P1 --output qa/exports/p0-p1-smoke.html

# Step 4. 用浏览器打开 exports/RUN-xxx.html 点测并下载 results.json（或编辑导出的 .csv）
# Step 5. 回写结果（自动生成 defects.md）、团队安全合并 (--merge) 并刷新报表
sa-qa sync latest --from ~/Downloads/RUN-20261210-v1-0-sit-results.json
sa-qa sync latest --from ~/Downloads/teammate-results.json --merge
sa-qa export latest --format all

# Step 6. 修复后一键只抽 Fail/Blocked 开复测轮次，检查规格变更与环境健康并提交归档
sa-qa run v1.0-retest --from-failed latest --env Staging --build v1.0.1 --format html
sa-qa diff && sa-qa status && sa-qa doctor
sa-qa verify && sa-qa commit -m "test(REQ-001): 完成 v1.0 SIT 验收与复测"
```

## 7. 5 语系实跑示例目录 (`sample/`)

项目附带 5 语系完整实跑示例，无需先运行命令即可直接预览生成的用例、`defects.md`、`cli-simulation.log` 与交互 HTML 测试板：
- [sample/README.md — 5 语系示例总览](./sample/README.md)
- 语系工作区：[繁體中文 (`zh-TW`)](./sample/zh-TW/) | [简体中文 (`zh-CN`)](./sample/zh-CN/) | [English (`en`)](./sample/en/) | [日本語 (`ja`)](./sample/ja/) | [한국어 (`ko`)](./sample/ko/)

## 8. 安装与卸载脚本

- macOS / Linux：`./scripts/install.sh`、`./scripts/install.sh --local`、`./scripts/update.sh`、`./scripts/uninstall.sh`
- Windows：`scripts\install.bat`、`scripts\install.bat --local`、`scripts\update.bat`、`scripts\uninstall.bat`

## License
MIT
