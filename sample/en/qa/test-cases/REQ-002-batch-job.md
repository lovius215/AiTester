# REQ-002 Expired Lockout Cleanup Batch — Test Cases

- **REQ-ID**: `REQ-002`
- **reqDir**: `REQ-002-batch-job`
- **Spec Hash**: `9ccc3648f6b5`
- **hasUi**: `false`
- **Cases**: 5

| TC-ID | Category | Regression | Risk | Title | Execution Mode |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ002-UI-001 | UI | - | P3 | Expired Lockout Cleanup Batch - Pure backend requirement without UI (auto-marked N/A) | manual |
| TC-REQ002-BIZ-001 | BIZ | REG (REQ-001) | P0 | Verify core business logic and API / DB contract consistency (Daily job unlocks accounts whose 15-minute lockout has expired) | api |
| TC-REQ002-FLOW-001 | FLOW | REG (REQ-001) | P1 | Expired Lockout Cleanup Batch - Verify end-to-end workflow and state transitions | api |
| TC-REQ002-EDGE-001 | EDGE | - | P1 | Expired Lockout Cleanup Batch - Verify boundary values, empty/oversized inputs, and idempotency | api |
| TC-REQ002-PERM-001 | PERM | - | P0 | Expired Lockout Cleanup Batch - Verify unauthenticated access, IDOR, disabled account, and secret masking | api |

---

## TC-REQ002-UI-001: Expired Lockout Cleanup Batch - Pure backend requirement without UI (auto-marked N/A)
- **reqId**: REQ-002
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P3
- **riskReason**: Upstream handoff.md specifies no UI interface requirements
- **sourceRef**: `REQ-002-batch-job/handoff.md`
- **executionMode**: manual
- **defaultStatus**: N/A
- **preconditions**: Upstream handoff.md specifies no UI interface requirements
- **steps**:
  - Verify no frontend screens or wireframe.puml exist for this requirement
- **expectedResult**: UI testing not applicable; mark status as N/A

## TC-REQ002-BIZ-001: Verify core business logic and API / DB contract consistency (Daily job unlocks accounts whose 15-minute lockout has expired)
- **reqId**: REQ-002
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P0
- **riskReason**: Verifies primary functional acceptance criteria and API/DB contracts; Shares API/DB dependencies with peer requirements; regression required (REQ-001)
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Database is seeded with baseline test records (users)
- **steps**:
  - 1. Send valid request payload to target endpoint
  - 2. Verify HTTP status code and response schema
  - 3. Verify persisted DB rows and audit logs
- **expectedResult**: Daily job unlocks accounts whose 15-minute lockout has expired

## TC-REQ002-FLOW-001: Expired Lockout Cleanup Batch - Verify end-to-end workflow and state transitions
- **reqId**: REQ-002
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P1
- **riskReason**: Shares API/DB dependencies with peer requirements; regression required
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Required role accounts and initial workflow state exist
- **steps**:
  - 1. Execute main sequence/state transitions per UML
  - 2. Attempt invalid state transition or interrupted retry
- **expectedResult**: Valid flow succeeds and invalid transitions are rejected safely

## TC-REQ002-EDGE-001: Expired Lockout Cleanup Batch - Verify boundary values, empty/oversized inputs, and idempotency
- **reqId**: REQ-002
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: Guards against malformed inputs, race conditions, and rate limits
- **sourceRef**: `REQ-002-batch-job/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Target endpoint and test data are available
- **steps**:
  - 1. Test empty strings, max+1 length, special chars, and Emoji
  - 2. Trigger rapid duplicate submissions / rate limiting
- **expectedResult**: System returns deterministic 4xx errors without 500 or corrupted data

## TC-REQ002-PERM-001: Expired Lockout Cleanup Batch - Verify unauthenticated access, IDOR, disabled account, and secret masking
- **reqId**: REQ-002
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: Covers authentication, RBAC, or sensitive data security rules
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Prepare anonymous, standard user, disabled account, and peer user IDs
- **steps**:
  - 1. Call protected endpoint without credentials
  - 2. Attempt cross-user access (IDOR) or login with disabled account
  - 3. Inspect response and logs
- **expectedResult**: Returns 401/403 as specified; passwords and secrets never leak
