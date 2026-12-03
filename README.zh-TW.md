# @loviusc/sa-qa (`sa-qa`) — 繁體中文說明書

[![npm version](https://img.shields.io/npm/v/@loviusc/sa-qa.svg)](https://www.npmjs.com/package/@loviusc/sa-qa)
[![Companion: @loviusc/sa-spec](https://img.shields.io/npm/v/@loviusc/sa-spec.svg?label=sa-spec)](https://www.npmjs.com/package/@loviusc/sa-spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

> 零外部依賴的 QA 測試設計與人工驗收 CLI 工作台：直接串接上游姊妹套件 [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) 規格產出可追溯 5 類測試案例（`UI` / `BIZ` / `FLOW` / `EDGE` / `PERM` + `REG` 回歸），依使用場景匯出離線互動 HTML、CSV、PDF 或 Markdown，並預留未來 AI 自動實測介面。
>
> 🔗 **搭配工作流**：[`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec)（系統分析與規格產出） → 程式開發實作 → **`@loviusc/sa-qa`**（測試設計與人工驗收）

<p align="center">
  <b>🌐 Languages:</b>
  <a href="./README.zh-TW.md"><b>繁體中文</b></a> |
  <a href="./README.zh-CN.md"><b>简体中文</b></a> |
  <a href="./README.en.md"><b>English</b></a> |
  <a href="./README.ja.md"><b>日本語</b></a> |
  <a href="./README.ko.md"><b>한국어</b></a>
</p>

---

## 1. 快速開始

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang zh-TW --spec-dir ../my-spec --format html
```

若執行 `sa-qa init` 不帶參數，工具將依序互動詢問：
1. 鎖定語言（`zh-TW`、`zh-CN`、`en`、`ja`、`ko`）
2. 上游 `sa-spec` 專案目錄路徑（並立即驗證合法性）
3. 預設匯出載體（`html` / `csv` / `pdf` / `md`）

## 2. 上游目錄遺失防呆與單人負責制
- 設定統一存放於工作區 `.sa-qa.json`。
- 執行 `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 前會驗證 `specDir` 是否存在。若上游目錄遺失或無效，系統立即安全停止並重新詢問新路徑，不憑空猜測測試案例。

## 3. 案例庫與執行輪次分離 & 場景匯出
- **測試案例庫**（`qa/test-cases/REQ-xxx-*.md`）：含 `TC-ID`、`sourceRef`、`specHash`、風險分級（`P0`~`P3`）與依據、`executionMode`（預留 `manual` / `api` / `ui-browser`）。
- **測試執行輪次**（`qa/test-runs/RUN-xxx/`）：含 `run.json`（5 態：`Pending` / `Pass` / `Fail` / `Blocked` / `N/A`；`executorType`：`human` / `ai`）、`checklist.md`、`defects.md`。
- **依場景匯出與複測**：`sa-qa run <label>` 預設依 `defaultExport` 自動匯出（`--no-export` 關閉）；`sa-qa run <label> --from-failed latest` 一鍵只抽上輪 Fail/Blocked 開複測輪次；`sa-qa sync latest --from <results.json|csv>` 回寫結果；`sa-qa gen --force` 強制覆寫既有案例。

## 4. AI 對話指令與標準 CLI
- AI 對話：`qai` (`qa:init`) → `qap` (`qa:plan`) → `qag` (`qa:gen`) → `qar` (`qa:run`) → `qas` (`qa:sync`) → `qad` (`qa:diff`) → `qac` (`qa:commit`)，預留 `qae` (`qa:exec`)。
- CLI：`init`、`config`、`gen`、`run`、`export`、`sync`、`diff`、`verify`、`commit`、`upgrade`、`status`、`doctor`、`instructions`、`rules`、`templates`。

## License
MIT
