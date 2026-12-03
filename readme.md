# @loviusc/sa-qa (`sa-qa`) — QA 測試設計與驗收工作台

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

## 1. 快速上手 (Quick Start)

```bash
# 1. 全域安裝
npm install -g @loviusc/sa-qa

# 2. 建立獨立 QA 測試工作區並初始化（互動詢問語系、sa-spec 目錄與預設匯出格式）
mkdir my-qa && cd my-qa
sa-qa init
```

也可直接帶參數執行：

```bash
sa-qa init --lang zh-TW --spec-dir ../my-spec --format html
```

---

## 2. 核心設計與特色

1. **獨立工作區 + 上游 `sa-spec` 目錄遺失防呆**：
   - 單一測試負責人設定集中於 `.sa-qa.json`。
   - `init` 後主動驗證上游 `sa-spec` 專案結構（`project/index.md`、`system-spec.md`、`REQ-*`）。
   - 之後每次執行 `gen` / `diff` / `verify` / `qap` / `qag` / `qad` 前若發現 `sa-spec` 目錄搬移或失效，**立即安全停止並重新詢問新路徑**。
2. **比照 `sa-spec` 的極簡工作區架構**：
   - 工作區內不複製 `skills/` 與 `rules/` 資料夾，完整規範與 5 語系範本內建於 CLI（透過 `sa-qa instructions` / `sa-qa rules` / `sa-qa templates` 動態讀取）。
3. **5 大測試分類 + `REG` 關聯回歸**：
   - `UI`（介面測試；純後端 `--no-ui` 自動標註 `N/A`）
   - `BIZ`（業務邏輯測試）
   - `FLOW`（流程與狀態機測試）
   - `EDGE`（極端邊緣與冪等測試）
   - `PERM`（權限與資安 IDOR 測試）
   - `REG`（依 `sa-spec` 共享 API/DB 關聯標註之回歸測試）
4. **案例庫與執行輪次分離（永不覆蓋測試紀錄）**：
   - `qa/test-cases/`：存放隨規格與 `specHash` 演進的靜態案例。
   - `qa/test-runs/RUN-xxx/`：每次 SIT / UAT / 回歸獨立建立輪次（`run.json`、`checklist.md`、`defects.md`）。
5. **依使用場景可選的匯出格式（0-Token）**：
   - `html`：離線單檔互動測試板（篩選、自動填入測試者與時間戳、匯出結果 JSON 回寫）
   - `csv`：UTF-8 BOM Excel / Google Sheets / Jira 相容表格
   - `pdf`：A4 正式驗收報告 PDF（無本機瀏覽器時自動退回可列印 `.printable.html`）
   - `md`：工程師檢視用 Markdown 清單

---

## 3. AI 對話工作流與 CLI 指令

| AI 對話指令 | 簡寫 | 用途說明 |
| :--- | :--- | :--- |
| `qa:init` | `qai` | 鎖定 5 語系、綁定 `sa-spec` 目錄與預設匯出格式 |
| `qa:plan` | `qap` | 讀 `REQ-xxx` 規劃範圍與風險，未定義規格寫入 `qa/spec-gaps.md` |
| `qa:gen` | `qag` | 產出/更新 `qa/test-cases/REQ-xxx-*.md` 並跑 `verify` |
| `qa:run` | `qar` | 建立獨立測試輪次並依場景匯出 `html` / `csv` / `pdf` / `md` |
| `qa:sync` | `qas` | 匯入 JSON/CSV 結果回寫 `run.json` 並自動彙整 `defects.md` |
| `qa:diff` | `qad` | 比對 `sa-spec` 異動與 `_deprecated/`（偵測 `STALE` / `UNCOVERED` / `DEPRECATED`） |
| `qa:commit` | `qac` | `verify` 通過後更新 `qa/index.md` 並安全 Git commit / push |
| *(預留)* `qa:exec` | `qae` | 未來 Stage 2~3 擴充：產出自動化腳本或 AI 安全白名單實測回寫 |

### 常用終端機 CLI 指令

```bash
sa-qa gen --all                                    # 產出全需求測試案例（預設保護既有檔案，覆寫請加 --force）
sa-qa run v1.0-sit --risk P0,P1 --tester Alice     # 建立測試輪次並自動依預設格式匯出（停用請加 --no-export）
sa-qa run v1.0-retest --from-failed latest         # 一鍵只抽上一輪 Fail / Blocked 案例開複測輪次
sa-qa export latest --format csv                   # 依場景改匯出 Excel 相容 CSV
sa-qa sync latest --from results.json              # 回寫測試結果並產出 defects.md（亦可省略 latest 自動讀 JSON runId）
sa-qa diff                                         # 偵測上游 sa-spec 變更
sa-qa verify --strict                              # 0-Token 來源追溯與 Schema 檢核
sa-qa config --spec-dir ../new-spec-path           # 重新綁定上游 sa-spec 目錄
```

---

## 4. 安裝與移除腳本

- macOS / Linux：`./scripts/install.sh`、`./scripts/install.sh --local`、`./scripts/update.sh`、`./scripts/uninstall.sh`
- Windows：`scripts\install.bat`、`scripts\install.bat --local`、`scripts\update.bat`、`scripts\uninstall.bat`

## License
MIT
