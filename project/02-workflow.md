# 02. 業務流程與產出文件結構設計

## 觸發方式與互動模式
- **互動模式**：`workbench`（混合工作台模式：AI 對話視窗以階段指令與自然語言推進測試設計，終端機提供確定性 CLI 執行初始化、路徑檢查、驗證、差異偵測、匯出與歸檔）
- **AI 對話指令集**：7 組核心指令（對齊 `sa-spec` 3 碼簡寫風格）＋ 1 組未來 AI 自動實測預留指令

---

## 1. AI 對話指令對照表

| 指令 | 簡寫 | 核心職責 | 前置檢查與關鍵行為 |
| :--- | :--- | :--- | :--- |
| `qa:init` | `qai` | 初始化工作區與綁定規格目錄 | 檢查 `.sa-qa.json` 與 Git 狀態；依序詢問鎖定語系（5 語系）、上游 `sa-spec` 目錄與預設匯出格式，驗證 `sa-spec` 結構有效後寫入設定 |
| `qa:plan` | `qap` | 測試範圍規劃與規格缺口分析 | **必須先驗證 `specDir` 存在且有效**；讀取目標 `REQ-xxx` 及 `sa-spec map` 爆炸半徑，列出風險分佈、回歸範圍與規格缺口（寫入 `qa/spec-gaps.md`），不直接盲產案例 |
| `qa:gen` | `qag` | 產出／增量更新測試案例庫 | 驗證 `specDir` 有效後，依 `qap` 規劃產出 `qa/test-cases/REQ-xxx-<slug>.md`（含 `UI/BIZ/FLOW/EDGE/PERM` 及 `REG` 標記），寫入來源 `specHash`，並執行 `sa-qa verify` 確保無佔位符與幻覺引用 |
| `qa:run` | `qar` | 建立測試輪次與依場景匯出載體 | 建立獨立 `qa/test-runs/RUN-YYYYMMDD-<label>/`（支援 `--risk P0,P1` 或 `--req REQ-001` 篩選），依使用者本次選擇匯出 `html` / `csv` / `pdf` / `md`，絕不修改或覆蓋舊輪次 |
| `qa:sync` | `qas` | 匯入測試結果與整理缺陷報告 | 匯入來自互動 HTML 匯出之 JSON、CSV 或手動更新結果，更新 `run.json` 與 `checklist.md`，計算通過率與阻擋項，並為 `Fail` 案例自動整理結構化 `defects.md` |
| `qa:diff` | `qad` | 偵測上游規格異動與棄用 | 驗證 `specDir` 後，比對 `sa-spec` 各 `REQ-*` 現行 Hash 與 `_deprecated/` 紀錄；標記過期案例為 `STALE` 並提示需重測之 `REG` 回歸清單 |
| `qa:commit` | `qac` | 驗證與 Git 安全歸檔 | 執行 `sa-qa verify --strict` 通過後，自動重整 `qa/index.md`、建立格式為 `test(REQ-xxx): ...` 之 Git commit，若有設定 remote 則安全推送 |
| *(預留)* `qa:exec` | `qae` | *(未來 Stage 2~3 擴充)* AI 自動實測 | 依 `executionMode` 匯出 API / Playwright 測試腳本，或由 AI Agent 在環境白名單保護下實測並以 `executorType: "ai"` 回寫 `run.json` |

---

## 2. 狀態機與執行流程圖

```text
[初始化]
  sa-qa init / qa:init (qai)
    ├─ 詢問 5 語系 (zh-TW / zh-CN / en / ja / ko)
    ├─ 詢問上游 sa-spec 目錄並驗證合法性
    └─ 詢問預設匯出選項 (html / csv / pdf / md)
           │
           ▼
[每次規格依賴指令前置守衛: specDir Guardrail]
  檢查 .sa-qa.json 中的 specDir 是否存在且包含有效 sa-spec 結構
    ├─ 遺失 / 失效 ──▶ 立即安全停止 ─▶ 重新詢問新目錄 ─▶ 驗證通過更新 .sa-qa.json
    └─ 有效 ──────────▶ 繼續執行
           │
           ▼
[規劃] qa:plan (qap)
  讀取目標 REQ-* + sa-spec map 1-hop/2-hop 風險
    ├─ 發現規格未定義或矛盾 ─▶ 寫入 qa/spec-gaps.md + 提出最多 3 題待釐清 ─▶ 等待確認
    └─ 範圍明確 ─────────────▶ 進入產案
           │
           ▼
[產案] qa:gen (qag)
  產出/更新 qa/test-cases/REQ-xxx-<slug>.md (含 specHash) ─▶ sa-qa verify
           │
           ▼
[執行與匯出] qa:run (qar)
  建立獨立 qa/test-runs/RUN-xxx/ ─▶ 依場景選擇匯出 (html / csv / pdf / md)
           │
           ▼
[人工/未來AI實測與回寫] qa:sync (qas)
  匯入結果 ─▶ 更新 run.json / checklist.md ─▶ Fail 案例自動彙整 defects.md
           │
           ▼
[變更偵測與歸檔] qa:diff (qad) ◀─▶ qa:commit (qac)
```

---

## 3. 核心階段詳細作業步驟

1. **初始化與目錄綁定（`sa-qa init` / `qai`）**：
   - 步驟 1：檢查目前目錄是否為 Git repository，未初始化則自動執行 `git init`（與 `sa-spec` 一致）。
   - 步驟 2：若指令未傳入 `--lang`，列出 `zh-TW`、`zh-CN`、`en`、`ja`、`ko` 詢問使用者鎖定語系。
   - 步驟 3：詢問上游 `sa-spec` 專案目錄位置（例如 `../my-spec`）；驗證該目錄下是否存在 `project/index.md` 或 `project/REQ-*`，並讀取 `project/system-spec.md` 顯示偵測到的上游語言與需求數量。
   - 步驟 4：詢問使用者常用的預設匯出載體（`html` / `csv` / `pdf` / `md`），建立 `.sa-qa.json`、`AGENTS.md`、`readme.md` 與 `qa/` 目錄骨架。
2. **路徑遺失檢查與自動重詢機制（Path Guardrail）**：
   - 執行 `qap`、`qag`、`qad`、`sa-qa diff`、`sa-qa verify` 時，先驗證 `.sa-qa.json` 的 `specDir` 是否可存取且具備 `sa-spec` 核心檔案。
   - 若因目錄搬移、改名或刪除而找不到，立即中止原作業並輸出明確提示：引導使用者輸入新路徑；驗證成功後覆寫 `.sa-qa.json` 的 `specDir` 與 `updatedAt`，再恢復執行。
3. **測試規劃與缺口回報（`qap`）**：
   - 執行 `sa-qa spec-check <REQ-xxx>` 取得該需求之 `srs.md`、`uml/`、`openapi.yaml`、`db-schema.md`、`handoff.md`，以及 `sa-spec map --focus REQ-xxx --json` 的關聯爆炸半徑。
   - 若上游標記 `--no-ui` 或「無 UI 介面需求」，在規劃中明確將 `UI` 分類標記為「不適用（純後端需求）」。
   - 若推導邊緣情境或權限規則時發現上游規格未定義，嚴禁自行編造預期結果，必須記錄至 `qa/spec-gaps.md` 並提出最多 3 個關鍵問題。
4. **測試案例產出（`qag`）**：
   - 僅更新 `qa/test-cases/REQ-xxx-<slug>.md`，記錄當前所有來源檔案計算出的 `specHash`。
   - 嚴禁更動 `qa/test-runs/` 下任何已存在的歷史測試輪次紀錄。
5. **建立測試輪次與依場景匯出（`qar` / `sa-qa export`）**：
   - 依使用者指定之輪次名稱（如 `v1.0-sit`）、風險篩選（如僅測 `P0,P1` 煙霧測試）或需求篩選（如 `REQ-001`）從 `qa/test-cases/` 複製快照至 `qa/test-runs/RUN-YYYYMMDD-<label>/run.json`。
   - 依據使用者當下選擇的場景格式產出對應檔案至 `exports/`：
     - `--format html`：單檔離線互動 HTML 測試板。
     - `--format csv`：UTF-8 BOM CSV 表格。
     - `--format pdf`：0-Token A4 測試計畫/報告 PDF。
     - `--format md`：純 Markdown 檢核總表。
6. **結果同步與缺陷整理（`qas` / `sa-qa sync`）**：
   - 讀取使用者從 HTML 測試板匯出的結果 JSON（或 CSV / 手動編輯的 `run.json`），校驗 `status` 屬於 `Pending | Pass | Fail | Blocked | N/A`。
   - 重新生成 `checklist.md` 與統計摘要（總案例數、執行率、Pass Rate、`P0/P1` 未通過阻擋數），並將所有 `Fail` 案例彙整至 `defects.md`。
7. **規格異動比對（`qad` / `sa-qa diff`）**：
   - 比對目前 `sa-spec` 各 `REQ-*` 檔案雜湊與 `qa/test-cases/` 內記錄的 `specHash`。
   - 偵測新增需求（`UNCOVERED`）、已修改需求（`STALE`）與移至 `project/_deprecated/` 的棄用需求（`DEPRECATED`），提醒執行增量更新與相關 `REG` 回歸輪次。

---

## 4. 標準 CLI 指令集

| 類別 | CLI 指令 | 說明 |
| :--- | :--- | :--- |
| **日常指令** | `sa-qa init [--lang <code>] [--spec-dir <path>] [--format html\|csv\|pdf\|md]` | 初始化獨立 QA 工作區並互動詢問語言與 `sa-spec` 目錄 |
| **日常指令** | `sa-qa upgrade [--dry-run]` | 升級工作區 `AGENTS.md` 與版本鎖定，保留現有語言、`specDir` 與測試資料 |
| **日常指令** | `sa-qa export <run-id\|REQ-xxx> [--format html\|csv\|pdf\|md] [--risk P0,P1] [--output <path>]` | 依使用者場景匯出互動 HTML、UTF-8 BOM CSV、A4 PDF 或 Markdown |
| **日常指令** | `sa-qa sync <run-id> --from <result.json\|result.csv>` | 匯入人工或外部測試結果回寫 `run.json`、`checklist.md` 與 `defects.md` |
| **日常指令** | `sa-qa diff [--fix-path]` | 檢查 `specDir` 有效性、偵測 `sa-spec` 規格異動（`STALE` / `UNCOVERED` / `DEPRECATED`） |
| **日常指令** | `sa-qa verify [--strict] [--json]` | 0-Token 檢核：驗證 `specDir`、無未填佔位符、`TC-ID` 唯一性、來源檔案存在性與 `run.json` Schema |
| **日常指令** | `sa-qa status` / `sa-qa doctor` | 查看覆蓋率、輪次執行進度與 `specDir` / 環境診斷 |
| **日常指令** | `sa-qa commit [-m <msg>]` | 先執行 `verify`，更新 `qa/index.md` 後安全建立 Git commit 並推送 |
| **AI 背景指令** | `sa-qa instructions [init\|plan\|gen\|run\|sync\|diff\|commit] [--with-rules] [--json]` | 供 AI Agent 動態載入工作區狀態、階段步驟與完整內建規範 |
| **AI 背景指令** | `sa-qa rules [name\|all] [--list] [--json]` | 讀取套件內建測試規則（`test-design`、`risk-matrix`、`ui-testing`、`edge-security`、`export-format`、`review`） |
| **AI 背景指令** | `sa-qa templates [name] [--lang <code>] [--list] [--json]` | 讀取對應語系之內建測試案例、執行輪次與缺陷報告範本 |

---

## 5. 終端使用者 QA 工作區產出文件清單

```text
<qa-workspace>/
  .gitignore                  # 排除暫存匯出與作業系統雜檔（不排除 .sa-qa.json）
  .sa-qa.json                 # 單一負責人專案設定：鎖定語系、上游 specDir、預設匯出格式
  AGENTS.md                   # AI 協作入口（指引呼叫 sa-qa instructions / rules，不複製 skills/rules）
  readme.md                   # QA 工作區說明與覆蓋狀態導覽
  qa/
    index.md                  # 全專案測試覆蓋與各輪次進度總表（由 CLI 自動重整）
    spec-gaps.md              # 上游 sa-spec 規格缺口與待釐清事項紀錄（不臆測）
    test-cases/               # 靜態測試案例庫（跟隨 REQ-* 與 specHash 演進）
      REQ-001-user-login.md
    test-runs/                # 動態測試執行輪次（每次執行獨立建夾，永不被 qag 覆蓋）
      RUN-20261203-v1.0-sit/
        run.json              # 機器可讀執行狀態（供 HTML 回寫、統計與未來 AI 實測共用）
        checklist.md          # 人類可讀精簡總覽表與明細
        defects.md            # Fail 案例自動彙整之標準 Bug Report
        exports/              # 依場景選擇匯出之產物
          RUN-20261203-v1.0-sit.html
          RUN-20261203-v1.0-sit.csv
          RUN-20261203-v1.0-sit.pdf
```
