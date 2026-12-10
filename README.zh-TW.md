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

## 1. 快速開始與前置條件

### 上游 `sa-spec` 目錄要求
`sa-qa` 會讀取上游 [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) 專案目錄（指向根目錄或 `project/` 皆可），最少需包含 `project/index.md`、`system-spec.md` 與 `REQ-xxx-*/`（`srs.md`、`openapi.yaml`、`db-schema.md`、`handoff.md`、`uml/*.puml`）。
> 💡 若尚未建立 `sa-spec` 專案，可直接將 `--spec-dir` 指向本專案內建的 [`./sample/upstream-spec/zh-TW`](./sample/upstream-spec/zh-TW) 立即體驗。

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang zh-TW --spec-dir ../my-spec --format html
```

若執行 `sa-qa init` 不帶參數，工具將依序互動詢問：
1. 鎖定語言（`zh-TW`、`zh-CN`、`en`、`ja`、`ko`）
2. 上游 `sa-spec` 專案目錄路徑（並立即驗證合法性）
3. 預設匯出載體（`html` / `csv` / `pdf` / `md`）

### 初始化後的 QA 工作區結構
```text
my-qa/
├── .sa-qa.json               # 單一負責人設定（語系、specDir、defaultExport）
├── AGENTS.md                 # AI Agent 協作規範入口
├── readme.md                 # 工作區速查說明
└── qa/
    ├── index.md              # 自動維護的覆蓋率與輪次總覽表
    ├── spec-gaps.md          # 上游未定義規格缺口紀錄
    ├── test-cases/           # 靜態測試案例庫（REQ-xxx-*.md，含 specHash）
    └── test-runs/            # 歷次獨立測試輪次（run.json, checklist.md, defects.md, exports/）
```

## 2. 上游目錄遺失防呆與極簡架構
- 執行 `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 前必先驗證 `specDir` 是否存在；若目錄遺失或移動，立即安全停止並重新詢問新路徑，不憑空猜測。
- 完整規範與範本內建於 CLI（透過 `sa-qa instructions` / `rules` / `templates` 動態讀取），工作區不會建立 `skills/` 或 `rules/` 資料夾。
- **案例庫與執行輪次分離**：`qa/test-cases/` 更新與重產永不覆蓋 `qa/test-runs/` 既有測試紀錄。

## 3. 離線互動 HTML 測試板 (Interactive HTML Board)

執行 `sa-qa run` 或 `sa-qa export --format html` 會產生**單一離線 HTML 互動測試板**，免架設伺服器、免登入即可用瀏覽器直接點測：

![@loviusc/sa-qa 離線互動 HTML 測試板預覽（繁體中文）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/html-board.zh-TW.png)

- **進度條、7 項 KPI 與上線阻擋警示**：即時顯示總數、已測進度、`Pass` / `Fail` / `Blocked` / `N/A` 與通過率；有 `P0`/`P1` 未結 Fail/Blocked 時頂部亮起紅色阻擋警示。
- **一鍵 5 態點測**：頂部輸入「目前測試者」與「環境／版本」後，卡片點擊狀態按鈕即自動填入測試者、勾選 `人工覆核 (humanVerified)` 與 ISO 時間戳（點回 `Pending` 自動清除時間戳與覆核）。
- **多維篩選與精簡模式**：支援分類、風險、狀態、關鍵字搜尋、**只看未測 (Pending)** 與 **精簡模式（收合步驟，點標題單獨展開）**。
- **一鍵複製 Bug Markdown**：標記 `Fail` / `Blocked` 時顯示「複製 Bug Markdown」按鈕，直接複製含步驟、預期與實際結果的缺陷單貼到 Jira / GitHub Issues。
- **本機自動暫存與防覆蓋**：進度自動存於 `localStorage`（含 `baseUpdatedAt` 防舊草稿覆蓋新版 `sync` 結果），板內可直接 **匯出結果 JSON**、**匯出 Excel CSV** 與 **列印／另存 A4 PDF**（無本機瀏覽器執行 `sa-qa export --format pdf` 時亦會自動退回 `.printable.html`）。

## 4. AI 對話工作流與終端機 CLI

- **在 AI 編輯器中如何使用**：以支援 `AGENTS.md` 的 AI 工具（Cursor / Claude Code / Codex / Antigravity）開啟 `my-qa/` 後，在聊天視窗輸入 `qap REQ-001` 或 `qag REQ-001`，AI 即依 `AGENTS.md` 自動呼叫 `sa-qa instructions` 載入規則。
- **CLI 與 AI 的分工**：終端機 `sa-qa gen` 可 0-Token 快速產出 5 類案例骨架；搭配 AI `qap → qag` 則能深度解析 `openapi.yaml` / `uml/*.puml` 補齊細緻測試步驟，並將缺口記於 `qa/spec-gaps.md`。

| AI 對話指令 | 簡寫 | 用途說明 |
| :--- | :--- | :--- |
| `qa:init` | `qai` | 鎖定 5 語系、綁定 `sa-spec` 目錄與預設匯出格式 |
| `qa:plan` | `qap` | 讀 `REQ-xxx` 規劃範圍與風險，未定義規格寫入 `qa/spec-gaps.md` |
| `qa:gen` | `qag` | 產出/深寫 `qa/test-cases/REQ-xxx-*.md` 並跑 `verify` |
| `qa:run` | `qar` | 建立獨立測試輪次並依場景匯出 `html` / `csv` / `pdf` / `md` |
| `qa:sync` | `qas` | 匯入 JSON/CSV 結果回寫 `run.json` 並自動彙整 `defects.md` |
| `qa:diff` | `qad` | 比對 `sa-spec` 異動與 `_deprecated/`（偵測 `STALE` / `UNCOVERED` / `DEPRECATED`） |
| `qa:commit` | `qac` | `verify` 通過後更新 `qa/index.md` 並安全 Git commit / push |
| *(預留)* `qa:exec` | `qae` | 未來 Stage 2~3 擴充：自動化腳本或 AI 安全白名單實測回寫 |

## 5. 完整工作流程圖

![@loviusc/sa-qa 端到端 QA 測試工作流程（繁體中文）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.zh-TW.svg)

```text
sa-spec ─▶ qai / init (鎖定語系 + 驗證 specDir) ─▶ qap (範圍規劃 + spec-gaps.md) ─▶ qag / gen (5 類 + REG)
  ─▶ qar / run (獨立輪次 + HTML/CSV/PDF/MD) ─▶ HTML 互動點測/CSV編修 ─▶ qas / sync [--merge] (run.json + defects.md) ─▶ --from-failed 複測 ─▶ qac / commit
```

## 6. 完整實戰範例（以 `REQ-001` 會員登入 + `REQ-002` 批次作業為例）

```bash
# Step 1. 初始化並綁定上游 sa-spec
mkdir my-qa && cd my-qa
sa-qa init --lang zh-TW --spec-dir ../my-spec --format html
# 🔗 已綁定上游 sa-spec 目錄：../my-spec（偵測到 2 個需求，上游語系：zh-TW）

# Step 2. 產出 UI / BIZ / FLOW / EDGE / PERM (+ REG) 案例並執行嚴格驗證（純後端 UI 自動標為 N/A）
sa-qa gen --all
sa-qa verify --strict

# Step 3. 建立 SIT 測試輪次（匯出全格式）與 P0/P1 煙霧測試板
sa-qa run v1.0-sit --env Staging --build v1.0.0 --format all
sa-qa export latest --format html --risk P0,P1 --output qa/exports/p0-p1-smoke.html

# Step 4. 用瀏覽器打開 exports/RUN-xxx.html 點測並下載 results.json（或編輯匯出的 .csv）
# Step 5. 回寫結果（自動產生 defects.md）、團隊安全合併 (--merge) 並刷新報表
sa-qa sync latest --from ~/Downloads/RUN-20261210-v1-0-sit-results.json
sa-qa sync latest --from ~/Downloads/teammate-results.json --merge
sa-qa export latest --format all

# Step 6. 修復後一鍵只抽 Fail/Blocked 開複測輪次，檢查規格異動與環境健康並提交歸檔
sa-qa run v1.0-retest --from-failed latest --env Staging --build v1.0.1 --format html
sa-qa diff && sa-qa status && sa-qa doctor
sa-qa verify && sa-qa commit -m "test(REQ-001): 完成 v1.0 SIT 驗收與複測"
```

## 7. 5 語系實跑範例目錄 (`sample/`)

專案附帶 5 語系完整實跑範例，無需先跑指令即可直接檢視產出的案例、`defects.md`、`cli-simulation.log` 與互動 HTML 測試板：
- [sample/README.md — 5 語系範例總覽](./sample/README.md)
- 語系工作區：[繁體中文 (`zh-TW`)](./sample/zh-TW/) | [简体中文 (`zh-CN`)](./sample/zh-CN/) | [English (`en`)](./sample/en/) | [日本語 (`ja`)](./sample/ja/) | [한국어 (`ko`)](./sample/ko/)

## 8. 安裝與移除腳本

- macOS / Linux：`./scripts/install.sh`、`./scripts/install.sh --local`、`./scripts/update.sh`、`./scripts/uninstall.sh`
- Windows：`scripts\install.bat`、`scripts\install.bat --local`、`scripts\update.bat`、`scripts\uninstall.bat`

## License
MIT
