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

## 1. 快速开始

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang zh-CN --spec-dir ../my-spec --format html
```

直接运行 `sa-qa init` 将交互询问：
1. 锁定语言（`zh-TW`、`zh-CN`、`en`、`ja`、`ko`）
2. 上游 `sa-spec` 项目目录路径（并即时校验有效性）
3. 默认导出格式（`html` / `csv` / `pdf` / `md`）

## 2. 上游目录丢失防呆与单一负责人制
- 配置集中存储于 `.sa-qa.json`。
- 运行 `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 前强制校验 `specDir` 是否存在。若目录移动或失效，立即安全停止并重新询问新路径，严禁臆测用例。

## 3. 用例库与测试轮次分离 & 按场景导出
- **测试用例库**（`qa/test-cases/REQ-xxx-*.md`）：含 `TC-ID`、`sourceRef`、`specHash`、风险分级（`P0`~`P3`）与依据、`executionMode`（预留 `manual` / `api` / `ui-browser`）。
- **测试执行轮次**（`qa/test-runs/RUN-xxx/`）：含 `run.json`（5 态：`Pending` / `Pass` / `Fail` / `Blocked` / `N/A`；`executorType`：`human` / `ai`）、`checklist.md`、`defects.md`。
- **按场景导出与复测**：`sa-qa run <label>` 默认按 `defaultExport` 自动导出（`--no-export` 关闭）；`sa-qa run <label> --from-failed latest` 一键仅提取上轮 Fail/Blocked 建立复测轮次；`sa-qa sync latest --from <results.json|csv>` 回写结果；`sa-qa gen --force` 强制覆盖既有用例。

## 4. AI 对话指令与标准 CLI
- AI 对话：`qai` (`qa:init`) → `qap` (`qa:plan`) → `qag` (`qa:gen`) → `qar` (`qa:run`) → `qas` (`qa:sync`) → `qad` (`qa:diff`) → `qac` (`qa:commit`)，预留 `qae` (`qa:exec`)。
- CLI：`init`、`config`、`gen`、`run`、`export`、`sync`、`diff`、`verify`、`commit`、`upgrade`、`status`、`doctor`、`instructions`、`rules`、`templates`。

## License
MIT
