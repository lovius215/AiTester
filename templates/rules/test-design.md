# 測試設計規則 (Test Design Rules)

1. **5 大分類明確邊界（避免重複出題）**：
   - `UI`：畫面元素、表單必填防呆、Loading / Empty / Error 狀態、錯誤文案。若 `handoff.md` 標註「無 UI 介面需求」（`--no-ui`），自動標註 `N/A`，嚴禁編造畫面測試。
   - `BIZ`：單一功能計算規則、API Request/Response 契約、HTTP 狀態碼、DB 寫入與約束。
   - `FLOW`：多步驟串聯、狀態機合法/非法轉換、失敗重試與跨 `REQ-*` E2E 流程。
   - `EDGE`：邊界值（0 / 負數 / 空值 / 超長 / Emoji 與特殊字元）、Double Submit 冪等性、併發與頻率限制。
   - `PERM`：未登入攔截（401）、跨角色越權 IDOR（403）、停用帳號與敏感資料遮罩。
2. **來源追溯**：每筆案例必附 `sourceRef` 指向 `sa-spec` 實存檔案（`srs.md`、`openapi.yaml`、`db-schema.md`、`handoff.md`、`uml/*.puml`）。
3. **案例庫與執行輪次分離**：`qa:gen` (`qag`) 只能更新 `qa/test-cases/`，嚴禁改寫 `qa/test-runs/` 既有紀錄。
