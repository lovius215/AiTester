# REQ-001 會員登入與認證 — Test Cases

- **需求編號**: `REQ-001`
- **reqDir**: `REQ-001-user-login`
- **Spec Hash**: `3712c14ac452`
- **hasUi**: `true`
- **案例數**: 6

| TC-ID | 分類 | 回歸標記 | 風險 | 標題 | 執行模式 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ001-UI-001 | UI | - | P2 | 會員登入與認證 - 驗證前端畫面元件、表單防呆與錯誤狀態顯示 | ui-browser |
| TC-REQ001-BIZ-001 | BIZ | REG (REQ-002) | P0 | 驗證核心業務邏輯與 API / DB 契約一致性 (正確帳號密碼登入回傳 HTTP 200 與 accessToken) | api |
| TC-REQ001-BIZ-002 | BIZ | REG (REQ-002) | P0 | 驗證核心業務邏輯與 API / DB 契約一致性 (錯誤密碼連續 5 次鎖定帳號 15 分鐘並回傳 HTTP 423) | api |
| TC-REQ001-FLOW-001 | FLOW | REG (REQ-002) | P1 | 會員登入與認證 - 驗證端到端主要流程與狀態轉換順序 | ui-browser |
| TC-REQ001-EDGE-001 | EDGE | - | P1 | 會員登入與認證 - 驗證邊界值、空值、超長字串與重複送出冪等性 | api |
| TC-REQ001-PERM-001 | PERM | - | P0 | 會員登入與認證 - 驗證未登入存取、跨角色越權 (IDOR) 與敏感資料保護 | api |

---

## TC-REQ001-UI-001: 會員登入與認證 - 驗證前端畫面元件、表單防呆與錯誤狀態顯示
- **reqId**: REQ-001
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P2
- **riskReason**: 核心功能流程與 API/DB 資料正確性驗證
- **sourceRef**: `REQ-001-user-login/uml/wireframe.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 已部署對應前端版本並可開啟目標畫面
- **steps**:
  - 1. 檢視畫面欄位與按鈕是否符合 wireframe.puml
  - 2. 未填必填欄位直接送出
  - 3. 觸發錯誤狀態檢視提示文字與 Loading/Empty 狀態
- **expectedResult**: 畫面元素完整、必填防呆攔截成功且錯誤訊息與規格一致

## TC-REQ001-BIZ-001: 驗證核心業務邏輯與 API / DB 契約一致性 (正確帳號密碼登入回傳 HTTP 200 與 accessToken)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 核心功能流程與 API/DB 資料正確性驗證; 與既有需求共享 API/DB 關聯，需執行回歸驗證 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 資料庫已初始化且目標測試資料已備妥 (users)
- **steps**:
  - 1. 準備合法請求資料呼叫對應 API 或功能
  - 2. 檢查 HTTP 回應狀態碼與 JSON Payload
  - 3. 檢查目標資料表寫入結果
  - Target: /api/v1/auth/login
- **expectedResult**: 正確帳號密碼登入回傳 HTTP 200 與 accessToken

## TC-REQ001-BIZ-002: 驗證核心業務邏輯與 API / DB 契約一致性 (錯誤密碼連續 5 次鎖定帳號 15 分鐘並回傳 HTTP 423)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 核心功能流程與 API/DB 資料正確性驗證; 與既有需求共享 API/DB 關聯，需執行回歸驗證 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 資料庫已初始化且目標測試資料已備妥 (users)
- **steps**:
  - 1. 準備合法請求資料呼叫對應 API 或功能
  - 2. 檢查 HTTP 回應狀態碼與 JSON Payload
  - 3. 檢查目標資料表寫入結果
  - Target: /api/v1/auth/login
- **expectedResult**: 錯誤密碼連續 5 次鎖定帳號 15 分鐘並回傳 HTTP 423

## TC-REQ001-FLOW-001: 會員登入與認證 - 驗證端到端主要流程與狀態轉換順序
- **reqId**: REQ-001
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P1
- **riskReason**: 與既有需求共享 API/DB 關聯，需執行回歸驗證
- **sourceRef**: `REQ-001-user-login/uml/sequence.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 已具備完整前置角色帳號與初始狀態資料
- **steps**:
  - 1. 依 UML 循序／狀態圖依序執行主要業務步驟
  - 2. 嘗試非法狀態轉換或中斷後重新操作
- **expectedResult**: 主要流程順利完成，非法狀態轉換應被系統安全阻擋

## TC-REQ001-EDGE-001: 會員登入與認證 - 驗證邊界值、空值、超長字串與重複送出冪等性
- **reqId**: REQ-001
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 防範邊界輸入異常、併發重複寫入或服務不穩定
- **sourceRef**: `REQ-001-user-login/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 目標端點與測試帳號可正常存取
- **steps**:
  - 1. 輸入空值、超長字元、特殊符號與 Emoji 測試邊界檢查
  - 2. 短時間內連續重複送出請求或觸發頻率限制
- **expectedResult**: 系統回傳明確 4xx 驗證／限流錯誤，不產生髒資料或 500 異常

## TC-REQ001-PERM-001: 會員登入與認證 - 驗證未登入存取、跨角色越權 (IDOR) 與敏感資料保護
- **reqId**: REQ-001
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 涉及身分認證、角色權限或帳號安全規則
- **sourceRef**: `REQ-001-user-login/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 備妥未登入、一般角色、停用帳號與跨帳號測試資料
- **steps**:
  - 1. 未帶認證憑證呼叫受保護功能
  - 2. 使用停用帳號或跨帳號 ID 嘗試存取/修改他人資源
  - 3. 檢查 API Response 與系統 Log
- **expectedResult**: 未認證回傳 401、停用/越權回傳 403，且密碼與 Secret 不外洩
