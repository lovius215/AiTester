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

## 1. 快速上手與前置條件 (Quick Start)

### 上游 `sa-spec` 目錄要求
`sa-qa` 會讀取上游 [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) 專案目錄（指向根目錄或 `project/` 皆可），最少具備以下結構：
```text
my-spec/
└── project/
    ├── index.md
    ├── system-spec.md
    └── REQ-001-user-login/
        ├── srs.md            # 需求規格與驗收條件
        ├── openapi.yaml      # API 契約（選填，用於 BIZ/EDGE 與 REG 關聯分析）
        ├── db-schema.md      # 資料表設計（選填，用於共享資料表 REG 偵測）
        ├── handoff.md        # 交接說明（標註「無 UI 介面需求」時自動標記 N/A）
        └── uml/*.puml        # wireframe.puml / sequence.puml 等圖檔
```
> 💡 **還沒有 `sa-spec` 專案想先試玩？** 可以直接將 `--spec-dir` 指到本專案內建的 [`./sample/upstream-spec/zh-TW`](./sample/upstream-spec/zh-TW) 立即體驗完整流程！

### 安裝與初始化
```bash
# 1. 全域安裝
npm install -g @loviusc/sa-qa

# 2. 建立獨立 QA 測試工作區並初始化（互動詢問語系、sa-spec 目錄與預設匯出格式）
mkdir my-qa && cd my-qa
sa-qa init
```

也可直接帶參數一鍵初始化：

```bash
sa-qa init --lang zh-TW --spec-dir ../my-spec --format html
```

### 初始化後的 QA 工作區結構
```text
my-qa/
├── .sa-qa.json               # 單一測試負責人設定（語系、specDir、defaultExport）
├── AGENTS.md                 # AI Agent 協作規範入口（引導載入動態規則與指令）
├── readme.md                 # 工作區速查說明
└── qa/
    ├── index.md              # 自動維護的案例庫覆蓋與輪次總覽表
    ├── spec-gaps.md          # [待 SA 確認] 上游規格缺口紀錄（嚴禁腦補）
    ├── test-cases/           # 靜態測試案例庫（REQ-xxx-<slug>.md，含 specHash）
    └── test-runs/            # 歷次獨立測試輪次（永不被 gen 覆蓋）
        └── RUN-YYYYMMDD-<label>/
            ├── run.json      # 輪次原始執行資料（Pending/Pass/Fail/Blocked/N/A）
            ├── checklist.md  # 可讀執行清單
            ├── defects.md    # 自動彙整 Fail / Blocked 缺陷報告
            └── exports/      # 產出的 .html / .csv / .pdf / .md 檔
```

---

## 2. 核心設計與特色

1. **獨立工作區 + 上游 `sa-spec` 目錄遺失防呆**：
   - 單一測試負責人設定集中於 `.sa-qa.json`。
   - `init` 後主動驗證上游 `sa-spec` 專案結構；每次執行 `gen` / `diff` / `verify` / `qap` / `qag` / `qad` 前若發現 `sa-spec` 目錄搬移或失效，**立即安全停止並重新詢問新路徑**。
2. **比照 `sa-spec` 的極簡工作區架構**：
   - 工作區內不複製 `skills/` 與 `rules/` 資料夾，完整規範與 5 語系範本內建於 CLI（透過 `sa-qa instructions` / `sa-qa rules` / `sa-qa templates` 動態讀取）。
3. **5 大測試分類 + `REG` 關聯回歸**：
   - `UI`（介面測試；純後端 `--no-ui` 自動標註 `N/A`）
   - `BIZ`（業務邏輯測試）
   - `FLOW`（流程與狀態機測試）
   - `EDGE`（極端邊緣與冪等測試）
   - `PERM`（權限與資安 IDOR 測試）
   - `REG`（依 `sa-spec` 共享 API/DB 關聯自動標註之回歸測試）
4. **案例庫與執行輪次分離（永不覆蓋測試紀錄）**：
   - `qa/test-cases/` 隨規格更新；`qa/test-runs/RUN-xxx/` 獨立封存每次 SIT / UAT / 複測紀錄。
5. **依使用場景可選的匯出格式（0-Token）**：
   - `html`：離線單檔互動測試板（篩選、點測、自動暫存與 JSON/CSV/PDF 輸出）
   - `csv`：UTF-8 BOM Excel / Google Sheets / Jira 相容表格（亦支援編輯後直接回寫 `sync`）
   - `pdf`：透過本機 Chrome/Edge 產出 A4 正式驗收報告 PDF（無瀏覽器時自動退回可列印 `.printable.html`）
   - `md`：工程師在 IDE / Git PR 檢視用 Markdown 清單

---

## 3. 離線互動 HTML 測試板 (Interactive HTML Board)

執行 `sa-qa run` 或 `sa-qa export --format html` 會產出**完全離線、單一 HTML 檔案**的互動測試工作台，不需要後端伺服器或登入帳號即可直接打開點測：

![@loviusc/sa-qa 離線互動 HTML 測試板預覽（繁體中文）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/html-board.zh-TW.png)

### HTML 測試板內建功能一覽

- **即時執行進度與上線阻擋警示**：
  - 頂部顯示進度條與 7 項即時 KPI（`總案例數`、`已測進度`、`Pass`、`Fail`、`Blocked`、`N/A`、`通過率`）。
  - 只要有任何 `P0` / `P1` 案例處於 `Fail` 或 `Blocked`，上方立即亮起紅色 **阻擋上線警示橫幅**。
- **單鍵 5 態點測與欄位自動填入**：
  - 在頂部工具列填一次「目前測試者」與「測試環境／版本」，點擊任一張卡片的 `Pass` / `Fail` / `Blocked` / `N/A` 按鈕即自動寫入測試者姓名、勾選 `人工覆核 (humanVerified)` 與 ISO 時間戳；若誤點按回 `Pending` 會自動清空時間戳與覆核狀態。
- **多維篩選與精簡檢視**：
  - 支援依「分類（`UI`/`BIZ`/`FLOW`/`EDGE`/`PERM`）」、「風險（`P0`~`P3`）」、「狀態」、「關鍵字搜尋」即時過濾，並可勾選 **只看未測 (Pending)** 或切換 **精簡模式（收合步驟，點標題可單獨展開）**。
- **一鍵複製 Bug Markdown**：
  - 當卡片狀態設為 `Fail` 或 `Blocked` 時右側顯示紅色 **「複製 Bug Markdown」** 按鈕，一鍵複製含 `Run`、`Env/Build`、`Source Spec`、前置條件、重現步驟、預期與實際結果的 Markdown，直接貼進 Jira / GitHub Issues。
- **本機自動暫存與防覆蓋保護**：
  - 點測進度即時存入瀏覽器 `localStorage`（重新整理不遺失；清除暫存前有確認視窗），並紀錄 `baseUpdatedAt` 防止舊草稿蓋掉新版 `sa-qa sync` 同步後的結果。
- **板內即時匯出與列印**：
  - **匯出結果 JSON**：產生 `RUN-xxx-results.json` 供 `sa-qa sync` 或多人 `sync --merge` 回寫。
  - **匯出 CSV (Excel)**：直接下載含 UTF-8 BOM 與公式防呆的 Excel 相容表格。
  - **列印 / 存為 PDF**：列印時自動展開所有精簡卡片、顯示完整多行實際結果並保留狀態色塊。

---

## 4. 如何使用：AI 對話工作流 vs. 純終端機 CLI

### 如何在 AI 編輯器中使用 `qap` / `qag` 等指令？
- **使用方式**：在支援 `AGENTS.md` 的 AI 開發工具（Cursor、Claude Code、Codex、Antigravity 等）打開 `my-qa/` 工作區，直接在**對話視窗**輸入如 `qap REQ-001` 或 `qag REQ-001`。
- **運作原理**：`AGENTS.md` 會指示 AI 先執行 `sa-qa instructions <stage> --with-rules --json` 動態載入規範與前置防呆檢查，再進行規劃、補齊案例與驗證。
- **純 CLI 與搭配 AI 的差異**：
  - **純終端機 `sa-qa gen`**：0-Token 快速產出 5 類測試案例**結構骨架**與追溯路徑。
  - **搭配 AI 對話（`qap → qag`）**：AI 會深度閱讀 `openapi.yaml` 欄位型別、錯誤碼與 `uml/*.puml` 狀態機，將骨架補寫為真實可測的精細步驟與邊界測試，並將未定義行為寫入 `qa/spec-gaps.md`。

| AI 對話指令 | 簡寫 | 用途說明 |
| :--- | :--- | :--- |
| `qa:init` | `qai` | 鎖定 5 語系、綁定 `sa-spec` 目錄與預設匯出格式 |
| `qa:plan` | `qap` | 讀 `REQ-xxx` 規劃範圍與風險，未定義規格寫入 `qa/spec-gaps.md` |
| `qa:gen` | `qag` | 產出/深寫 `qa/test-cases/REQ-xxx-*.md` 並跑 `verify` |
| `qa:run` | `qar` | 建立獨立測試輪次並依場景匯出 `html` / `csv` / `pdf` / `md` |
| `qa:sync` | `qas` | 匯入 JSON/CSV 結果回寫 `run.json` 並自動彙整 `defects.md` |
| `qa:diff` | `qad` | 比對 `sa-spec` 異動與 `_deprecated/`（偵測 `STALE` / `UNCOVERED` / `DEPRECATED`） |
| `qa:commit` | `qac` | `verify` 通過後更新 `qa/index.md` 並安全 Git commit / push |
| *(預留)* `qa:exec` | `qae` | 未來 Stage 2~3 擴充：產出自動化腳本或 AI 安全白名單實測回寫 |

### 常用終端機 CLI 指令

```bash
sa-qa gen --all                                    # 產出全需求測試案例骨架（預設保護既有檔案，覆寫加 --force）
sa-qa run v1.0-sit --risk P0,P1 --tester Alice     # 建立測試輪次並自動依預設格式匯出（停用加 --no-export）
sa-qa run v1.0-retest --from-failed latest         # 一鍵只抽上一輪 Fail / Blocked 案例開複測輪次
sa-qa export latest --format all                   # 一次匯出 HTML + CSV + PDF（或 .printable.html）+ Markdown
sa-qa sync latest --from results.json --merge      # 匯入 JSON 結果並安全合併（亦支援直接匯入編輯後的 .csv）
sa-qa diff                                         # 偵測上游 sa-spec 變更（STALE / UNCOVERED / DEPRECATED）
sa-qa verify --strict                              # 0-Token 來源追溯、空欄位與 Schema 檢核
sa-qa status && sa-qa doctor                       # 檢視覆蓋統計與本機環境健康檢查
sa-qa config --spec-dir ../new-spec-path           # 重新綁定上游 sa-spec 目錄
```

---

## 5. 完整工作流程圖 (Workflow)

![@loviusc/sa-qa 端到端 QA 測試工作流程（繁體中文）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.zh-TW.svg)

```text
sa-spec (上游規格) ─▶ qai / sa-qa init (鎖定語系 + 驗證 specDir) ─▶ qap (範圍規劃 + qa/spec-gaps.md)
   │
   ▼
qag / sa-qa gen (產出 UI / BIZ / FLOW / EDGE / PERM + REG) ─▶ qar / sa-qa run (獨立輪次 + 匯出 HTML/CSV/PDF/MD)
   │
   ▼
HTML 互動點測 / CSV 編修 ─▶ qas / sa-qa sync [--merge] (回寫 run.json + defects.md) ─▶ --from-failed 複測 ─▶ qac / sa-qa commit
```

---

## 6. 完整實戰範例：從 `sa-spec` 驗收「會員登入 + 批次作業」

假設上游 `sa-spec` 專案位於 `../my-spec`（尚未建立可先改用 `./sample/upstream-spec/zh-TW`），裡面有 `REQ-001-user-login`（有 UI + API + DB）與 `REQ-002-batch-job`（純後端 `--no-ui`，且共享 `users` 資料表）：

### Step 1：初始化 QA 工作區並綁定上游規格
```bash
mkdir my-qa && cd my-qa
sa-qa init --lang zh-TW --spec-dir ../my-spec --format html
# 🔗 已綁定上游 sa-spec 目錄：../my-spec（偵測到 2 個需求，上游語系：zh-TW）
```

### Step 2：產出 5 大分類測試案例並執行嚴格驗證
```bash
sa-qa gen --all
sa-qa verify --strict
```
- `REQ-001` 會產出 `UI` / `BIZ` / `FLOW` / `EDGE` / `PERM` 案例；`REQ-002` 因 `handoff.md` 標註無 UI，其 `UI` 自動設為 `N/A`，且共享 `users` 資料表的項目會自動帶上 `REG` 回歸標記。
- 若搭配 AI（在編輯器聊天框輸入 `qap REQ-001` → `qag REQ-001`），AI 會依規格細節進一步補充測試步驟與資料；重跑 `sa-qa gen` 預設不覆蓋已手工調整的案例（需重置才加 `--force`）。

### Step 3：建立測試輪次並匯出全格式與「P0/P1 煙霧測試板」
```bash
# 建立完整 SIT 輪次並一次匯出 html / csv / pdf / md
sa-qa run v1.0-sit --env Staging --build v1.0.0 --format all
# 🧪 已建立獨立測試輪次：RUN-20261210-v1-0-sit（共 11 筆案例）

# 另外針對上線門檻匯出一份只含 P0/P1 的煙霧測試 HTML
sa-qa export latest --format html --risk P0,P1 --output qa/exports/p0-p1-smoke.html
```

### Step 4：用離線互動 HTML 測試板（或 Excel CSV）進行人工點測
1. 用瀏覽器打開 `qa/test-runs/RUN-20261210-v1-0-sit/exports/RUN-20261210-v1-0-sit.html`。
2. 在上方輸入目前測試者（例如 `Alice`），依序點擊 `Pass` / `Fail` / `Blocked`；針對失敗案例填入實際結果與 `Defect ID`（也可點 **「複製 Bug Markdown」** 直接貼給 RD）。
3. 點擊 **「匯出結果 JSON（回寫 sa-qa sync）」** 下載 `RUN-20261210-v1-0-sit-results.json`（若團隊偏好用 Excel / Google Sheets 填表，也可編輯匯出的 `.csv` 並直接用於下一步）。

### Step 5：回寫測試結果、支援多人協作合併 (`--merge`) 並更新報表
```bash
# 匯入 Alice 的 JSON 點測結果（或匯入修改後的 CSV：--from edited.csv）
sa-qa sync latest --from ~/Downloads/RUN-20261210-v1-0-sit-results.json
# 🔄 已同步測試結果至 RUN-20261210-v1-0-sit（更新 3 筆，Pass: 1，Fail: 1，Blocked: 1）
# ⚠️ Release Gate Warning: P0 blocking=1, P1 blocking=1

# 若同事 Bob 測完其他案例也匯出 JSON，使用 --merge 安全合併而不覆蓋 Alice 已完成項目
sa-qa sync latest --from ~/Downloads/bob-results.json --merge

# 重新匯出最新 HTML / CSV / PDF / MD 供 PM 與團隊檢視
sa-qa export latest --format all
```
失敗／受阻項目會自動彙整進 `qa/test-runs/RUN-20261210-v1-0-sit/defects.md`。

### Step 6：開發修復後一鍵開複測輪次、檢視規格異動並提交歸檔
```bash
# 僅抽取上一輪 Fail / Blocked 案例建立第二輪複測
sa-qa run v1.0-retest --from-failed latest --env Staging --build v1.0.1 --format html
# 🧪 已建立獨立測試輪次：RUN-20261210-v1-0-retest（共 2 筆案例）

# 隨時檢查上游規格異動、環境健康與總覽，最後驗證並提交 Git
sa-qa diff
sa-qa status && sa-qa doctor
sa-qa verify && sa-qa commit -m "test(REQ-001): 完成 v1.0 SIT 驗收與複測"
```

---

## 7. 5 語系實跑範例目錄 (`sample/`)

專案內附完整實跑範例目錄 [`sample/`](./sample/README.md)，已實際依 5 種支援語系跑完所有 CLI 指令，可直接點開檢視各語系的 `qa/index.md`、`qa/test-cases/*.md`、`defects.md`、互動式 `.html` 測試板與 `cli-simulation.log`：

- [sample/README.md — 5 語系範例總覽](./sample/README.md)
- 語系工作區：[繁體中文 (`zh-TW`)](./sample/zh-TW/) | [简体中文 (`zh-CN`)](./sample/zh-CN/) | [English (`en`)](./sample/en/) | [日本語 (`ja`)](./sample/ja/) | [한국어 (`ko`)](./sample/ko/)

---

## 8. 安裝與移除腳本

- macOS / Linux：`./scripts/install.sh`、`./scripts/install.sh --local`、`./scripts/update.sh`、`./scripts/uninstall.sh`
- Windows：`scripts\install.bat`、`scripts\install.bat --local`、`scripts\update.bat`、`scripts\uninstall.bat`

## License
MIT
