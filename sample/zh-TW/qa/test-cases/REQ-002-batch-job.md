# REQ-002 帳號鎖定狀態清理排程 — Test Cases

- **需求編號**: `REQ-002`
- **reqDir**: `REQ-002-batch-job`
- **Spec Hash**: `e941d7b17984`
- **hasUi**: `false`
- **案例數**: 5

| TC-ID | 分類 | 回歸標記 | 風險 | 標題 | 執行模式 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ002-UI-001 | UI | - | P3 | 帳號鎖定狀態清理排程 - 純後端需求無 UI 畫面（自動標註 N/A） | manual |
| TC-REQ002-BIZ-001 | BIZ | REG (REQ-001) | P0 | 驗證核心業務邏輯與 API / DB 契約一致性 (每日凌晨自動解鎖已逾 15 分鐘鎖定之帳號) | api |
| TC-REQ002-FLOW-001 | FLOW | REG (REQ-001) | P1 | 帳號鎖定狀態清理排程 - 驗證端到端主要流程與狀態轉換順序 | api |
| TC-REQ002-EDGE-001 | EDGE | - | P1 | 帳號鎖定狀態清理排程 - 驗證邊界值、空值、超長字串與重複送出冪等性 | api |
| TC-REQ002-PERM-001 | PERM | - | P0 | 帳號鎖定狀態清理排程 - 驗證未登入存取、跨角色越權 (IDOR) 與敏感資料保護 | api |

---

## TC-REQ002-UI-001: 帳號鎖定狀態清理排程 - 純後端需求無 UI 畫面（自動標註 N/A）
- **reqId**: REQ-002
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P3
- **riskReason**: 上游 handoff.md 已標註無 UI 介面需求
- **sourceRef**: `REQ-002-batch-job/handoff.md`
- **executionMode**: manual
- **defaultStatus**: N/A
- **preconditions**: 上游 handoff.md 已標註無 UI 介面需求
- **steps**:
  - 確認本需求無前端頁面與 wireframe.puml
- **expectedResult**: UI 測試不適用，標記為 N/A

## TC-REQ002-BIZ-001: 驗證核心業務邏輯與 API / DB 契約一致性 (每日凌晨自動解鎖已逾 15 分鐘鎖定之帳號)
- **reqId**: REQ-002
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P0
- **riskReason**: 核心功能流程與 API/DB 資料正確性驗證; 與既有需求共享 API/DB 關聯，需執行回歸驗證 (REQ-001)
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 資料庫已初始化且目標測試資料已備妥 (users)
- **steps**:
  - 1. 準備合法請求資料呼叫對應 API 或功能
  - 2. 檢查 HTTP 回應狀態碼與 JSON Payload
  - 3. 檢查目標資料表寫入結果
- **expectedResult**: 每日凌晨自動解鎖已逾 15 分鐘鎖定之帳號

## TC-REQ002-FLOW-001: 帳號鎖定狀態清理排程 - 驗證端到端主要流程與狀態轉換順序
- **reqId**: REQ-002
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P1
- **riskReason**: 與既有需求共享 API/DB 關聯，需執行回歸驗證
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 已具備完整前置角色帳號與初始狀態資料
- **steps**:
  - 1. 依 UML 循序／狀態圖依序執行主要業務步驟
  - 2. 嘗試非法狀態轉換或中斷後重新操作
- **expectedResult**: 主要流程順利完成，非法狀態轉換應被系統安全阻擋

## TC-REQ002-EDGE-001: 帳號鎖定狀態清理排程 - 驗證邊界值、空值、超長字串與重複送出冪等性
- **reqId**: REQ-002
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 防範邊界輸入異常、併發重複寫入或服務不穩定
- **sourceRef**: `REQ-002-batch-job/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 目標端點與測試帳號可正常存取
- **steps**:
  - 1. 輸入空值、超長字元、特殊符號與 Emoji 測試邊界檢查
  - 2. 短時間內連續重複送出請求或觸發頻率限制
- **expectedResult**: 系統回傳明確 4xx 驗證／限流錯誤，不產生髒資料或 500 異常

## TC-REQ002-PERM-001: 帳號鎖定狀態清理排程 - 驗證未登入存取、跨角色越權 (IDOR) 與敏感資料保護
- **reqId**: REQ-002
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 涉及身分認證、角色權限或帳號安全規則
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 備妥未登入、一般角色、停用帳號與跨帳號測試資料
- **steps**:
  - 1. 未帶認證憑證呼叫受保護功能
  - 2. 使用停用帳號或跨帳號 ID 嘗試存取/修改他人資源
  - 3. 檢查 API Response 與系統 Log
- **expectedResult**: 未認證回傳 401、停用/越權回傳 403，且密碼與 Secret 不外洩
