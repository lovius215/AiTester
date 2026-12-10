# RUN-20261210-v1-0-sit — Test Run Checklist

- **Run ID**: `RUN-20261210-v1-0-sit`
- **Env / Build**: Staging / v1.0.0
- **Created**: 2026-12-10T14:52:05.887Z
- **Pass Rate**: 20% (Pass: 2, Fail: 1, Blocked: 1, Pending: 6, N/A: 1)

| TC-ID | Category | Risk | Title | Status | Tester | Tested At | Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ001-UI-001 | UI | P2 | User Login & Authentication - Verify UI elements, required validation, and error/loading states | Pass | Bob | 2026-12-10T10:20:00.000Z | - |
| TC-REQ001-BIZ-001 | BIZ (REG) | P0 | Verify core business logic and API / DB contract consistency (Valid credentials return HTTP 200 with accessToken) | Pass | Alice | 2026-12-10T10:00:00.000Z | - |
| TC-REQ001-BIZ-002 | BIZ (REG) | P0 | Verify core business logic and API / DB contract consistency (Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423) | Fail | Alice | 2026-12-10T10:05:00.000Z | BUG-101 |
| TC-REQ001-FLOW-001 | FLOW (REG) | P1 | User Login & Authentication - Verify end-to-end workflow and state transitions | Blocked | Alice | 2026-12-10T10:10:00.000Z | BUG-102 |
| TC-REQ001-EDGE-001 | EDGE | P1 | User Login & Authentication - Verify boundary values, empty/oversized inputs, and idempotency | Pending | - | - | - |
| TC-REQ001-PERM-001 | PERM | P0 | User Login & Authentication - Verify unauthenticated access, IDOR, disabled account, and secret masking | Pending | - | - | - |
| TC-REQ002-UI-001 | UI | P3 | Expired Lockout Cleanup Batch - Pure backend requirement without UI (auto-marked N/A) | N/A | - | - | - |
| TC-REQ002-BIZ-001 | BIZ (REG) | P0 | Verify core business logic and API / DB contract consistency (Daily job unlocks accounts whose 15-minute lockout has expired) | Pending | - | - | - |
| TC-REQ002-FLOW-001 | FLOW (REG) | P1 | Expired Lockout Cleanup Batch - Verify end-to-end workflow and state transitions | Pending | - | - | - |
| TC-REQ002-EDGE-001 | EDGE | P1 | Expired Lockout Cleanup Batch - Verify boundary values, empty/oversized inputs, and idempotency | Pending | - | - | - |
| TC-REQ002-PERM-001 | PERM | P0 | Expired Lockout Cleanup Batch - Verify unauthenticated access, IDOR, disabled account, and secret masking | Pending | - | - | - |

---

### TC-REQ001-UI-001: User Login & Authentication - Verify UI elements, required validation, and error/loading states
- **Status**: `Pass` | **Risk**: P2 (Verifies primary functional acceptance criteria and API/DB contracts) | **Source Ref**: `REQ-001-user-login/uml/wireframe.puml`
- **Preconditions & Test Data**: Target frontend build is deployed and accessible
- **Steps**: 1. Verify layout fields and actions match wireframe.puml ; 2. Submit with missing required fields ; 3. Trigger error state and verify messages
- **Expected Result**: All UI elements render properly and validation/error states match spec
- **Actual Result**: Form required validation and inline error banner render correctly

### TC-REQ001-BIZ-001: Verify core business logic and API / DB contract consistency (Valid credentials return HTTP 200 with accessToken)
- **Status**: `Pass` | **Risk**: P0 (Verifies primary functional acceptance criteria and API/DB contracts; Shares API/DB dependencies with peer requirements; regression required (REQ-002)) | **Source Ref**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **Preconditions & Test Data**: Database is seeded with baseline test records (users)
- **Steps**: 1. Send valid request payload to target endpoint ; 2. Verify HTTP status code and response schema ; 3. Verify persisted DB rows and audit logs ; Target: /api/v1/auth/login
- **Expected Result**: Valid credentials return HTTP 200 with accessToken
- **Actual Result**: HTTP 200 & JWT accessToken issued

### TC-REQ001-BIZ-002: Verify core business logic and API / DB contract consistency (Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423)
- **Status**: `Fail` | **Risk**: P0 (Verifies primary functional acceptance criteria and API/DB contracts; Shares API/DB dependencies with peer requirements; regression required (REQ-002)) | **Source Ref**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **Preconditions & Test Data**: Database is seeded with baseline test records (users)
- **Steps**: 1. Send valid request payload to target endpoint ; 2. Verify HTTP status code and response schema ; 3. Verify persisted DB rows and audit logs ; Target: /api/v1/auth/login
- **Expected Result**: Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423
- **Actual Result**: Returned HTTP 500 instead of 423 after 5 failed attempts
- **Defect ID**: BUG-101

### TC-REQ001-FLOW-001: User Login & Authentication - Verify end-to-end workflow and state transitions
- **Status**: `Blocked` | **Risk**: P1 (Shares API/DB dependencies with peer requirements; regression required) | **Source Ref**: `REQ-001-user-login/uml/sequence.puml`
- **Preconditions & Test Data**: Required role accounts and initial workflow state exist
- **Steps**: 1. Execute main sequence/state transitions per UML ; 2. Attempt invalid state transition or interrupted retry
- **Expected Result**: Valid flow succeeds and invalid transitions are rejected safely
- **Actual Result**: Staging SMTP test service is currently down
- **Defect ID**: BUG-102

### TC-REQ001-EDGE-001: User Login & Authentication - Verify boundary values, empty/oversized inputs, and idempotency
- **Status**: `Pending` | **Risk**: P1 (Guards against malformed inputs, race conditions, and rate limits) | **Source Ref**: `REQ-001-user-login/db-schema.md#users`
- **Preconditions & Test Data**: Target endpoint and test data are available
- **Steps**: 1. Test empty strings, max+1 length, special chars, and Emoji ; 2. Trigger rapid duplicate submissions / rate limiting
- **Expected Result**: System returns deterministic 4xx errors without 500 or corrupted data

### TC-REQ001-PERM-001: User Login & Authentication - Verify unauthenticated access, IDOR, disabled account, and secret masking
- **Status**: `Pending` | **Risk**: P0 (Covers authentication, RBAC, or sensitive data security rules) | **Source Ref**: `REQ-001-user-login/srs.md`
- **Preconditions & Test Data**: Prepare anonymous, standard user, disabled account, and peer user IDs
- **Steps**: 1. Call protected endpoint without credentials ; 2. Attempt cross-user access (IDOR) or login with disabled account ; 3. Inspect response and logs
- **Expected Result**: Returns 401/403 as specified; passwords and secrets never leak

### TC-REQ002-UI-001: Expired Lockout Cleanup Batch - Pure backend requirement without UI (auto-marked N/A)
- **Status**: `N/A` | **Risk**: P3 (Upstream handoff.md specifies no UI interface requirements) | **Source Ref**: `REQ-002-batch-job/handoff.md`
- **Preconditions & Test Data**: Upstream handoff.md specifies no UI interface requirements
- **Steps**: Verify no frontend screens or wireframe.puml exist for this requirement
- **Expected Result**: UI testing not applicable; mark status as N/A

### TC-REQ002-BIZ-001: Verify core business logic and API / DB contract consistency (Daily job unlocks accounts whose 15-minute lockout has expired)
- **Status**: `Pending` | **Risk**: P0 (Verifies primary functional acceptance criteria and API/DB contracts; Shares API/DB dependencies with peer requirements; regression required (REQ-001)) | **Source Ref**: `REQ-002-batch-job/srs.md`
- **Preconditions & Test Data**: Database is seeded with baseline test records (users)
- **Steps**: 1. Send valid request payload to target endpoint ; 2. Verify HTTP status code and response schema ; 3. Verify persisted DB rows and audit logs
- **Expected Result**: Daily job unlocks accounts whose 15-minute lockout has expired

### TC-REQ002-FLOW-001: Expired Lockout Cleanup Batch - Verify end-to-end workflow and state transitions
- **Status**: `Pending` | **Risk**: P1 (Shares API/DB dependencies with peer requirements; regression required) | **Source Ref**: `REQ-002-batch-job/srs.md`
- **Preconditions & Test Data**: Required role accounts and initial workflow state exist
- **Steps**: 1. Execute main sequence/state transitions per UML ; 2. Attempt invalid state transition or interrupted retry
- **Expected Result**: Valid flow succeeds and invalid transitions are rejected safely

### TC-REQ002-EDGE-001: Expired Lockout Cleanup Batch - Verify boundary values, empty/oversized inputs, and idempotency
- **Status**: `Pending` | **Risk**: P1 (Guards against malformed inputs, race conditions, and rate limits) | **Source Ref**: `REQ-002-batch-job/db-schema.md#users`
- **Preconditions & Test Data**: Target endpoint and test data are available
- **Steps**: 1. Test empty strings, max+1 length, special chars, and Emoji ; 2. Trigger rapid duplicate submissions / rate limiting
- **Expected Result**: System returns deterministic 4xx errors without 500 or corrupted data

### TC-REQ002-PERM-001: Expired Lockout Cleanup Batch - Verify unauthenticated access, IDOR, disabled account, and secret masking
- **Status**: `Pending` | **Risk**: P0 (Covers authentication, RBAC, or sensitive data security rules) | **Source Ref**: `REQ-002-batch-job/srs.md`
- **Preconditions & Test Data**: Prepare anonymous, standard user, disabled account, and peer user IDs
- **Steps**: 1. Call protected endpoint without credentials ; 2. Attempt cross-user access (IDOR) or login with disabled account ; 3. Inspect response and logs
- **Expected Result**: Returns 401/403 as specified; passwords and secrets never leak
