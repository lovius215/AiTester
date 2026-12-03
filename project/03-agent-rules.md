# 03. AI Agent 技能引導與防幻覺檢核規則

## 核心規範
- **鎖定語言**：`zh-TW`（繁體中文為本設計專案鎖定語言；而目標工具 `@loviusc/sa-qa` 本身完整支援 `zh-TW`、`zh-CN`、`en`、`ja`、`ko` 5 語系 i18n，終端使用者的 QA 工作區於 `init` 時強制鎖定單一語系且嚴禁混雜，業界標準技術專有名詞如 `REST API`、`OpenAPI`、`JWT`、`SQL`、`CSV`、`HTML`、`PDF`、`IDOR`、`P0~P3` 強制保留原生英文）。
- **領域檢核規則**：
  1. **比照 `sa-spec` 的內建規範動態載入架構**：工作區內僅放置精簡 `AGENTS.md`，不複製 `skills/` 與 `rules/` 目錄；AI Agent 執行任何測試設計任務前，必須先呼叫 `sa-qa instructions <stage> --with-rules` 動態讀取最新規範與對應語系範本。
  2. **單一負責人與 `specDir` 前置檢查鐵律**：所有設定僅存於 `.sa-qa.json`（不產生多人覆蓋檔）。任何依賴規格的動作（`qap`、`qag`、`qad`、`verify`、`diff`）執行前，必先檢核 `.sa-qa.json` 的 `specDir` 是否存在且含合法 `sa-spec` 結構；若目錄遺失或失效，**立即安全停止並主動重新詢問使用者輸入新路徑**，驗證通過更新 `.sa-qa.json` 後方可繼續。
  3. **案例庫與執行輪次嚴格隔離**：`qa:gen`（`qag`）只能建立或更新 `qa/test-cases/` 內的設計期案例；**嚴禁修改或覆蓋 `qa/test-runs/` 底下任何既有的測試執行紀錄**。
  4. **依場景選用匯出格式**：`qa:run`（`qar`）與 `sa-qa export` 不得強迫單一格式，必須依使用者當下場景選擇產出 `html`（離線互動測試板）、`csv`（UTF-8 BOM Excel/Sheets）、`pdf`（A4 簽核報告）或 `md`（純 Markdown 清單）。
  5. **5 大分類邊界與純後端防呆**：嚴格區分 `UI`、`BIZ`、`FLOW`、`EDGE`、`PERM` 職責避免重複出題，並依 `sa-spec map` 標註 `REG` 關聯回歸標籤。若上游 `REQ-xxx` 於 `handoff.md` 標記「無 UI 介面需求」（`--no-ui`），自動將 `UI` 案例標為 `N/A`，嚴禁幻想不存在的畫面元素。
  6. **權限與資安高風險強制審查**：針對具備角色差異或資料存取的 `REQ-xxx`，必產 `PERM` 案例涵蓋未登入、越權（IDOR）、停用帳號與敏感欄位遮罩。
  7. **防幻覺與規格缺口機制（`spec-gaps.md`）**：推導極端邊緣或異常流程時，若上游 `sa-spec` 未定義系統預期行為（例如密碼上限、併發鎖定策略），**嚴禁腦補預期結果**；必須寫入 `qa/spec-gaps.md` 標註 `[待 SA 確認]`，並在 `qap` 階段一次最多提出 3 個關鍵待釐清問題。
  8. **執行前任務清單與雙軌驗證清單**：AI 開始動手前必須先向使用者說明「對需求的理解」與「工作清單」，完成後必須依「程式驗證」與「業務邏輯驗證」雙軌檢查清單逐項核對回報。
- **防幻覺驗收條件**：
  1. **0-Token `sa-qa verify` 結構與真實性閘門**：
     - 工作區內不可殘留未填寫之佔位符（如 `{{...}}`、`TBD`、`待補充`）。
     - 每一筆測試案例皆須具備全工作區唯一的 `tcId`（格式 `TC-REQxxx-<CAT>-NNN`）。
     - 每一筆案例的 `sourceRef` 必須能對應至 `specDir/project/` 內真實存在的 `REQ-xxx` 資料夾與指定規格檔（`srs.md`、`openapi.yaml`、`db-schema.md`、`handoff.md` 或 `uml/*.puml`）。
     - 每個 `qa/test-cases/REQ-xxx-*.md` 須記錄上游檔案計算之 `specHash`；若與目前 `specDir` 不符則標記 `STALE`，不得靜默視為最新。
     - 所有 `qa/test-runs/*/run.json` 必須通過 JSON Schema 檢核：執行狀態限定 `Pending | Pass | Fail | Blocked | N/A`，`executorType` 限定 `human | ai`，且 `Fail` 狀態案例須提醒補充 `actualResult` 或 `defectId`。
  2. **未來 AI 實測安全護欄（預留 Stage 2~3）**：未來啟用 `qa:exec`（`qae`）時，AI 僅能針對設定檔明確授權的測試環境白名單 URL 執行（嚴禁對 Production 執行寫入或壓力邊緣測試），且 `P0 Critical` 案例必須保留 `humanVerified` 人工覆核欄位。

## 反方評測者三大風險審查與防呆
- **風險 1：上游 `sa-spec` 目錄遺失、搬移或偷偷改版導致測試幻覺（Test Drift）**
  - **防呆機制**：實施雙重 0-Token 護欄——執行前強制檢查 `specDir` 存活與結構有效性，失敗即安全停止並重新詢問新路徑；同時比對 `specHash` 與 `project/_deprecated/`，自動標記 `STALE` 與 `DEPRECATED`，杜絕根據不存在或過期規格產出假案例。
- **風險 2：規格修訂重產案例時，意外覆蓋掉 QA 先前辛苦執行的人工測試結果**
  - **防呆機制**：在檔案層與規則層物理隔離「設計期案例庫（`qa/test-cases/`）」與「執行期輪次（`qa/test-runs/`）」。`qag` 僅寫入案例庫；每個測試輪次在建立時複製當下快照為獨立目錄，永不覆蓋歷史 `run.json` 與缺陷紀錄。
- **風險 3：未來 AI 介入執行測試時誤觸 Production 環境、誤判通過或編造測試結果**
  - **防呆機制**：於資料結構明確區分 `executorType: "human" | "ai"` 並強制設定 `humanVerified` 覆核欄位（`P0` 不可由 AI 單方面結案）；`qa:exec` 預留設計強制導入測試環境 URL 白名單鎖定與不可變稽核證據（截圖／回應 Log 路徑），未附佐證不得標記 `Pass` 或 `Fail`。
