# REQ-001 User Login & Authentication — Test Cases

- **REQ-ID**: `REQ-001`
- **reqDir**: `REQ-001-user-login`
- **Spec Hash**: `457b64887f90`
- **hasUi**: `true`
- **Cases**: 6

| TC-ID | Category | Regression | Risk | Title | Execution Mode |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ001-UI-001 | UI | - | P2 | User Login & Authentication - Verify UI elements, required validation, and error/loading states | ui-browser |
| TC-REQ001-BIZ-001 | BIZ | REG (REQ-002) | P0 | Verify core business logic and API / DB contract consistency (Valid credentials return HTTP 200 with accessToken) | api |
| TC-REQ001-BIZ-002 | BIZ | REG (REQ-002) | P0 | Verify core business logic and API / DB contract consistency (Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423) | api |
| TC-REQ001-FLOW-001 | FLOW | REG (REQ-002) | P1 | User Login & Authentication - Verify end-to-end workflow and state transitions | ui-browser |
| TC-REQ001-EDGE-001 | EDGE | - | P1 | User Login & Authentication - Verify boundary values, empty/oversized inputs, and idempotency | api |
| TC-REQ001-PERM-001 | PERM | - | P0 | User Login & Authentication - Verify unauthenticated access, IDOR, disabled account, and secret masking | api |

---

## TC-REQ001-UI-001: User Login & Authentication - Verify UI elements, required validation, and error/loading states
- **reqId**: REQ-001
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P2
- **riskReason**: Verifies primary functional acceptance criteria and API/DB contracts
- **sourceRef**: `REQ-001-user-login/uml/wireframe.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: Target frontend build is deployed and accessible
- **steps**:
  - 1. Verify layout fields and actions match wireframe.puml
  - 2. Submit with missing required fields
  - 3. Trigger error state and verify messages
- **expectedResult**: All UI elements render properly and validation/error states match spec

## TC-REQ001-BIZ-001: Verify core business logic and API / DB contract consistency (Valid credentials return HTTP 200 with accessToken)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: Verifies primary functional acceptance criteria and API/DB contracts; Shares API/DB dependencies with peer requirements; regression required (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Database is seeded with baseline test records (users)
- **steps**:
  - 1. Send valid request payload to target endpoint
  - 2. Verify HTTP status code and response schema
  - 3. Verify persisted DB rows and audit logs
  - Target: /api/v1/auth/login
- **expectedResult**: Valid credentials return HTTP 200 with accessToken

## TC-REQ001-BIZ-002: Verify core business logic and API / DB contract consistency (Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: Verifies primary functional acceptance criteria and API/DB contracts; Shares API/DB dependencies with peer requirements; regression required (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Database is seeded with baseline test records (users)
- **steps**:
  - 1. Send valid request payload to target endpoint
  - 2. Verify HTTP status code and response schema
  - 3. Verify persisted DB rows and audit logs
  - Target: /api/v1/auth/login
- **expectedResult**: Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423

## TC-REQ001-FLOW-001: User Login & Authentication - Verify end-to-end workflow and state transitions
- **reqId**: REQ-001
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P1
- **riskReason**: Shares API/DB dependencies with peer requirements; regression required
- **sourceRef**: `REQ-001-user-login/uml/sequence.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: Required role accounts and initial workflow state exist
- **steps**:
  - 1. Execute main sequence/state transitions per UML
  - 2. Attempt invalid state transition or interrupted retry
- **expectedResult**: Valid flow succeeds and invalid transitions are rejected safely

## TC-REQ001-EDGE-001: User Login & Authentication - Verify boundary values, empty/oversized inputs, and idempotency
- **reqId**: REQ-001
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: Guards against malformed inputs, race conditions, and rate limits
- **sourceRef**: `REQ-001-user-login/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Target endpoint and test data are available
- **steps**:
  - 1. Test empty strings, max+1 length, special chars, and Emoji
  - 2. Trigger rapid duplicate submissions / rate limiting
- **expectedResult**: System returns deterministic 4xx errors without 500 or corrupted data

## TC-REQ001-PERM-001: User Login & Authentication - Verify unauthenticated access, IDOR, disabled account, and secret masking
- **reqId**: REQ-001
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: Covers authentication, RBAC, or sensitive data security rules
- **sourceRef**: `REQ-001-user-login/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: Prepare anonymous, standard user, disabled account, and peer user IDs
- **steps**:
  - 1. Call protected endpoint without credentials
  - 2. Attempt cross-user access (IDOR) or login with disabled account
  - 3. Inspect response and logs
- **expectedResult**: Returns 401/403 as specified; passwords and secrets never leak
