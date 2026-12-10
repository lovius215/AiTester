# RUN-20261210-v1-0-sit — 失敗案例與缺陷彙整 (Defects Report)

- **環境 / 版本**: Staging / v1.0.0
- **Total Fail / Blocked**: 2

## [P0] BUG-101 — TC-REQ001-BIZ-002: 驗證核心業務邏輯與 API / DB 契約一致性 (錯誤密碼連續 5 次鎖定帳號 15 分鐘並回傳 HTTP 423)
- **狀態**: Fail
- **需求編號**: `REQ-001`
- **來源追溯**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **測試者**: Alice (human) | **測試時間**: 2026-12-10T10:05:00.000Z
- **預期結果**: 錯誤密碼連續 5 次鎖定帳號 15 分鐘並回傳 HTTP 423
- **實際結果**: 錯誤密碼回傳 HTTP 500 而非 423

## [P1] BUG-102 — TC-REQ001-FLOW-001: 會員登入與認證 - 驗證端到端主要流程與狀態轉換順序
- **狀態**: Blocked
- **需求編號**: `REQ-001`
- **來源追溯**: `REQ-001-user-login/uml/sequence.puml`
- **測試者**: Alice (human) | **測試時間**: 2026-12-10T10:10:00.000Z
- **預期結果**: 主要流程順利完成，非法狀態轉換應被系統安全阻擋
- **實際結果**: Staging 測試帳號信箱服務尚未啟動
