# 01. 工具定位與互動模式規格書

- **npm 套件名稱 (Package Name)**：`@loviusc/sa-qa`
- **CLI 指令名稱 (CLI Name)**：`sa-qa`
- **終端使用者互動型態 (Interaction Mode)**：`workbench`
- **目標受眾**：單一測試負責人（SA、QA 或 PM）

## 核心痛點與價值主張
依賴 `@loviusc/sa-spec` 結構化規格產出可追溯、分層風險、支援 5 語系 i18n 且可依場景匯出互動 HTML / CSV / PDF 的零依賴 QA 測試工作台，並為未來 AI 自動實測預留標準化介面。

---

## 1. 產品定位與 SDLC 生態

`@loviusc/sa-qa` 與 `@loviusc/sa-spec` 組成完整的規格驅動開發與驗收閉環：

```text
@loviusc/sa-spec（把需求說清楚）
    │  產出 srs.md / uml/*.puml / openapi.yaml / db-schema.md / handoff.md / map
    ▼
Coding Agent / OpenSpec（把需求做出來）
    │  依據 handoff.md 完成前後端與 API 實作
    ▼
@loviusc/sa-qa（把驗收測完整）
    │  產出可追溯測試案例、風險分級清單與可選格式人工測試載體
    ▼
人工測試驗收 / 未來 AI 自動實測（Stage 2~3）
```

本工具定位為**輕量級、零外部 npm 依賴的 QA 測試設計與驗收工作台**，解決以下痛點：
- **測試與規格脫節**：直接讀取 `sa-spec` 既有 `REQ-*` 產出物，避免人工重讀散落文件或 AI 憑空幻想測試案例。
- **重產覆蓋測試紀錄**：將「靜態測試案例庫」與「動態測試執行輪次」物理分離，規格改版時不覆蓋既有測試結果。
- **人工測試載體僵化**：依使用場景自由匯出離線單檔互動 HTML、Excel 相容 CSV、正式簽核 PDF 或純 Markdown。

---

## 2. 獨立工作區與 `sa-spec` 目錄綁定／遺失重詢機制

### 2.1 單一負責人獨立工作區
- `@loviusc/sa-qa` 採用**獨立 QA 工作區**與**單一負責人負責制**。
- 所有專案設定集中於工作區根目錄的 `.sa-qa.json`，**不建立**多人本機覆蓋檔（無 `.sa-qa.local.json`），保持設定單純且為唯一真理之源（Single Source of Truth）。

### 2.2 初始化與遺失重詢規則
1. **初始化詢問**：執行 `sa-qa init`（或 AI 對話 `qai`）後，CLI 與 AI 必須依序確認：
   - **鎖定語言**：`zh-TW`、`zh-CN`、`en`、`ja`、`ko`（未帶 `--lang` 時必問）。
   - **上游 `sa-spec` 目錄路徑**：詢問 `sa-spec` 專案路徑（支援相對路徑或絕對路徑，推薦相對路徑），並即時驗證該目錄是否合法（檢查是否存在 `project/index.md`、`project/system-spec.md` 或 `project/REQ-*` 目錄），同時自動偵測上游語言作為建議提示。
   - **預設匯出偏好（選填）**：設定預設匯出格式（`html` / `csv` / `pdf` / `md`），執行時仍可隨時切換。
2. **路徑遺失防呆（Path Guardrail）**：
   - 每次執行任何依賴規格的指令（`qap`、`qag`、`qad`、`verify`、`diff`）前，必須先檢核 `.sa-qa.json` 內的 `specDir` 是否仍存在且包含有效 `sa-spec` 結構。
   - 若上游目錄被移動、改名、刪除或失效：**立即安全停止，嚴禁憑空猜測路徑或使用過期假設生成案例**，並主動重新詢問使用者輸入新的 `sa-spec` 目錄；驗證合法後更新 `.sa-qa.json` 再繼續執行。

### 2.3 `.sa-qa.json` 設定檔欄位規格
```json
{
  "tool": "@loviusc/sa-qa",
  "version": "0.1.0",
  "lang": "zh-TW",
  "mode": "workbench",
  "specDir": "../my-spec",
  "defaultExport": "html",
  "categories": ["UI", "BIZ", "FLOW", "EDGE", "PERM"],
  "updatedAt": "2026-12-03T00:00:00.000Z"
}
```

---

## 3. 測試分類與 `sa-spec` 來源對應

採用 **5 大主分類 ＋ 1 個關聯回歸標記**，各分類邊界明確，避免 AI 重複出題：

| 代碼 | 分類名稱 | 測試聚焦範圍（邊界定義） | 主要 `sa-spec` 來源依據 |
| :--- | :--- | :--- | :--- |
| `UI` | **介面測試** | 畫面元件存在性、必填防呆、按鈕啟停、Loading / Empty / Error 狀態、錯誤文案、RWD 破版（純後端 `--no-ui` 需求自動標註 `N/A`） | `uml/wireframe.puml`、`srs.md` 畫面規格、`handoff.md` UI 段落 |
| `BIZ` | **業務邏輯測試** | 單一功能計算規則、API Request/Response 契約、HTTP 狀態碼、DB 寫入與唯一性約束、稽核 Log | `srs.md` 功能需求與驗收條件、`openapi.yaml`、`db-schema.md` |
| `FLOW` | **流程測試** | 多步驟串聯、狀態機合法與非法轉換（如已取消不可付款）、中斷恢復、跨 `REQ-*` E2E 業務流程 | `uml/sequence.puml`、`uml/state.puml`、`uml/activity.puml`、`refs.md` |
| `EDGE` | **極端邊緣測試** | 邊界值（0 / 負數 / 空字串 / 超長 / Emoji 與特殊字元）、Double Submit 冪等性、併發競態、斷網與 Timeout | `openapi.yaml` Schema 限制、`db-schema.md` 欄位長度、`srs.md` 非功能需求 |
| `PERM` | **權限與資安測試** | 未登入存取阻擋、跨角色越權（IDOR）、停用/鎖定帳號攔截、敏感欄位（密碼 / JWT / Secret）不外洩至 Response 或 Log | `srs.md` 使用者與角色、`handoff.md` 角色與權限及開發限制 |
| `REG` | **關聯回歸標記（標籤）** | 依據 `sa-spec map` 的 1-hop / 2-hop 爆炸半徑，標記因本次需求異動而必須連動複測的既有核心案例 | `sa-spec map --json`、`project/refs.md`、`project/_deprecated/` |

---

## 4. 案例庫與執行輪次分離及資料欄位規格

為確保重產或修訂測試案例時不覆蓋既有測試紀錄，並支援多輪次（SIT / UAT / Regression）反覆驗收，資料架構區分為兩層：

- **設計期案例庫（`qa/test-cases/REQ-xxx-<slug>.md`）**：跟隨上游 `sa-spec` 需求演進，記錄來源 `spec_hash` 與標準化案例。
- **執行期輪次（`qa/test-runs/RUN-YYYYMMDD-<label>/`）**：每次測試輪次獨立建立目錄（含 `run.json`、`checklist.md`、`defects.md` 及依場景產出的 `exports/`）。

### 4.1 設計期欄位（AI 依 `sa-spec` 產出）
1. **案例編號 (`tcId`)**：固定編碼，格式 `TC-REQ001-BIZ-001`（便於開立 Defect 與追蹤）。
2. **來源追溯 (`sourceRef`)**：標註明確來源檔案與章節（如 `REQ-001/srs.md#驗收條件`、`REQ-001/openapi.yaml#POST /api/v1/auth/login`），供 0-Token `verify` 查驗真實性。
3. **測試分類 (`category`)**：`UI` / `BIZ` / `FLOW` / `EDGE` / `PERM`。
4. **回歸標記 (`isRegression` / `impactScope`)**：是否帶有 `REG` 標籤及對應受影響之 `REQ-xxx`。
5. **測試風險 (`risk`) 與風險依據 (`riskReason`)**：分級為 `P0 Critical`、`P1 High`、`P2 Medium`、`P3 Low`，並附一句可追溯風險依據（如「涉及 JWT 認證與帳號鎖定規則」或「`sa-spec map` 判定為 HIGH 風險」）。
6. **前置條件與測試資料 (`preconditions`)**：明確列出執行前須備妥之帳號狀態、DB 資料或環境條件。
7. **操作步驟 (`steps`)** 與 **預期結果 (`expectedResult`)**：條列化、可明確判定通過與否。
8. **執行模式建議 (`executionMode`)**：`manual` / `api` / `ui-browser`（預留給未來 Stage 2~3 自動化與 AI 實測使用）。

### 4.2 執行期欄位（測試輪次 `run.json` 與清單記錄）
1. **測試完成狀態 (`status`)**：5 態標準枚舉——`Pending`（未測）、`Pass`（通過）、`Fail`（失敗）、`Blocked`（受阻）、`N/A`（不適用）。
2. **測試者 (`tester`)** 與 **執行者型態 (`executorType`)**：`human` 或 `ai`（搭配選用之 `humanVerified: boolean` 人工覆核標記）。
3. **測試時間 (`testedAt`)**：ISO 8601 時間戳。
4. **測試環境與建置版本 (`env` / `buildVersion`)**：例如 `Staging / v1.2.3`，確保紀錄可追溯至特定測試版本。
5. **實際結果與佐證 (`actualResult` / `evidence`)**：特別於 `Fail` / `Blocked` 時記錄實際回應、錯誤訊息或截圖路徑。
6. **關聯缺陷 (`defectId`)**：對應之 Issue / Bug 單號（如 `BUG-104`），便於修復後追蹤複測。

---

## 5. 依使用場景可選的匯出格式

所有測試資料以 Markdown 與 `run.json` 作為 Single Source of Truth，再透過 `sa-qa export`（或 `qar`）依使用者當下場景選擇產出載體：

| 格式選項 | 適用使用場景 | 產出特性（零外部 npm 依賴） |
| :--- | :--- | :--- |
| `html` | **PM / QA 離線人工點測** | 單一自包含互動式 HTML 測試板：支援依 `Category` / `Risk` / `Status` 篩選、點選 5 態狀態、自動帶入測試者與時間戳、填寫實際結果與 Defect ID，並一鍵匯出標準結果 JSON 回寫 `qa:sync` |
| `csv` | **Excel / Google Sheets / Jira 匯入** | 帶 UTF-8 BOM 之標準 CSV，確保 Windows Excel 中文/日文/韓文不亂碼，欄位依鎖定語系輸出 |
| `pdf` | **正式驗收簽核與結案歸檔** | 0-Token 轉換產生排版整潔之 A4 PDF 測試計畫書或輪次驗收報告 |
| `md` | **工程師於 IDE / Git PR 直接檢視** | 精簡總覽表（含 `tcId`、分類、風險、標題、狀態、測試者、時間、Defect）搭配可展開明細段落 |

---

## 6. 5 語系 i18n 規範與 CLI 內建規範架構

### 6.1 5 語系完整支援
- **支援語系**：`zh-TW`（繁體中文，預設）、`zh-CN`（简体中文）、`en`（English）、`ja`（日本語）、`ko`（한국어）。
- **涵蓋範圍**：
  1. 套件 5 國語言說明文件（`readme.md` + `README.{zh-TW,zh-CN,en,ja,ko}.md`）。
  2. CLI 終端機互動提示、錯誤訊息與進度摘要。
  3. 內建規則、測試案例範本與測試報告範本。
  4. 匯出載體介面與欄位標頭（HTML 互動測試板按鈕與篩選器、CSV 表頭、PDF 標題）。
- **單一語言純粹性與技術名詞保留**：鎖定專案語言後全工作區 100% 統一語系，嚴禁混雜；業界標準技術名詞（如 `REST API`、`OpenAPI`、`JWT`、`OAuth 2.0`、`SQL`、`JSON`、`CSV`、`HTML`、`PDF`、`IDOR`、`P0~P3`、`E2E`）強制保留原生英文。

### 6.2 比照 `@loviusc/sa-spec` 的 CLI 內建規範架構
- 終端使用者執行 `sa-qa init` 時，工作區僅建立乾淨的入口與資料骨架（`AGENTS.md`、`.sa-qa.json`、`readme.md`、`qa/`），**不複製 `skills/` 與 `rules/` 資料夾至使用者工作區**。
- 所有完整測試分析規範、補充規則與 5 語系範本皆內建於 `@loviusc/sa-qa` CLI 套件內，由 AI Agent 透過 `sa-qa instructions`、`sa-qa rules`、`sa-qa templates` 即時動態讀取，避免使用者專案目錄膨脹或規則副本與套件升級脫鉤。

---

## 7. 未來 AI 介入測試分階段演進路線

本工具在 v1 聚焦高品質測試案例產出與人工測試載體體驗，同時透過標準化欄位為後續 AI 介入預留無痛升級路徑：

1. **Stage 1（v1 立即落地）— 設計與整理期 AI**：
   - AI 讀取 `sa-spec` 產出 `UI / BIZ / FLOW / EDGE / PERM` 測試案例與 `spec-gaps.md`。
   - 規格異動時自動標記 `STALE` 案例與回歸範圍。
   - 人工測完匯入結果後，AI 自動將簡短 `Fail` 備註整理為結構化 `defects.md` 供開發修復。
2. **Stage 2（中期擴充）— 腳本編譯 AI**：
   - 依 `executionMode: api` 案例產出零依賴 `node:test` + `fetch` API 測試腳本；依 `executionMode: ui-browser` 產出 Playwright E2E 腳本骨架，實現「AI 寫一次腳本，後續 0-Token 重跑回歸」。
3. **Stage 3（遠期擴充 `qa:exec` / `qae`）— Agentic 實測 AI**：
   - AI Agent 依據案例直接呼叫 API 或操作瀏覽器（Chrome DevTools / Playwright）實測並擷取證據，透過統一 `run.json` Schema 回寫 `Pass` / `Fail`（標記 `executorType: "ai"`）。
   - **安全護欄**：強制 URL 白名單檢查（嚴禁對 Production 環境執行寫入或邊緣轟炸測試），且 `P0 Critical` 案例維持 `humanVerified` 人工覆核門檻。
