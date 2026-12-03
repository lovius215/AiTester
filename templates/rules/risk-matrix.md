# 風險分級與回歸範圍規則 (Risk Matrix & Regression Rules)

1. **風險分級定義**：
   - `P0 Critical`：身分認證、權限越界 (`PERM`)、金流／帳務核心、不可逆資料寫入，或 `sa-spec map` 判定為 HIGH 風險。上線前必測且不可有未結 `Fail`/`Blocked`。
   - `P1 High`：主要業務流程 (`FLOW`)、API 契約與重要邊緣保護 (`EDGE`)。
   - `P2 Medium`：一般 UI 互動與非阻塞狀態顯示。
   - `P3 Low`：文案微調或無 UI 需求之 `N/A` 標記項。
2. **風險依據**：每條案例必須記錄一句可追溯的 `riskReason`。
3. **關聯回歸 (`REG`)**：依 `sa-spec` 共享 API Path / DB Table（1-hop / 2-hop）標記 `isRegression: true` 與 `impactScope`，於 `qa:run` 時優先納入回歸輪次。
