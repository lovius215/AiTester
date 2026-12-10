# RUN-20261210-v1-0-sit — Defects Report (Failed Cases)

- **Env / Build**: Staging / v1.0.0
- **Total Fail / Blocked**: 2

## [P0] BUG-101 — TC-REQ001-BIZ-002: Verify core business logic and API / DB contract consistency (Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423)
- **Status**: Fail
- **REQ-ID**: `REQ-001`
- **Source Ref**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **Tester**: Alice (human) | **Tested At**: 2026-12-10T10:05:00.000Z
- **Expected Result**: Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423
- **Actual Result**: Returned HTTP 500 instead of 423 after 5 failed attempts

## [P1] BUG-102 — TC-REQ001-FLOW-001: User Login & Authentication - Verify end-to-end workflow and state transitions
- **Status**: Blocked
- **REQ-ID**: `REQ-001`
- **Source Ref**: `REQ-001-user-login/uml/sequence.puml`
- **Tester**: Alice (human) | **Tested At**: 2026-12-10T10:10:00.000Z
- **Expected Result**: Valid flow succeeds and invalid transitions are rejected safely
- **Actual Result**: Staging SMTP test service is currently down
