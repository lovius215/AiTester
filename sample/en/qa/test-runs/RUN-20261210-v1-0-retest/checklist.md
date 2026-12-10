# RUN-20261210-v1-0-retest — Test Run Checklist

- **Run ID**: `RUN-20261210-v1-0-retest`
- **Env / Build**: Staging / v1.0.1
- **Created**: 2026-12-10T14:52:06.173Z
- **Pass Rate**: 0% (Pass: 0, Fail: 0, Blocked: 0, Pending: 2, N/A: 0)

| TC-ID | Category | Risk | Title | Status | Tester | Tested At | Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ001-BIZ-002 | BIZ (REG) | P0 | Verify core business logic and API / DB contract consistency (Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423) | Pending | - | - | BUG-101 |
| TC-REQ001-FLOW-001 | FLOW (REG) | P1 | User Login & Authentication - Verify end-to-end workflow and state transitions | Pending | - | - | BUG-102 |

---

### TC-REQ001-BIZ-002: Verify core business logic and API / DB contract consistency (Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423)
- **Status**: `Pending` | **Risk**: P0 (Verifies primary functional acceptance criteria and API/DB contracts; Shares API/DB dependencies with peer requirements; regression required (REQ-002)) | **Source Ref**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **Preconditions & Test Data**: Database is seeded with baseline test records (users)
- **Steps**: 1. Send valid request payload to target endpoint ; 2. Verify HTTP status code and response schema ; 3. Verify persisted DB rows and audit logs ; Target: /api/v1/auth/login
- **Expected Result**: Five consecutive wrong passwords lock account for 15 minutes and return HTTP 423
- **Defect ID**: BUG-101

### TC-REQ001-FLOW-001: User Login & Authentication - Verify end-to-end workflow and state transitions
- **Status**: `Pending` | **Risk**: P1 (Shares API/DB dependencies with peer requirements; regression required) | **Source Ref**: `REQ-001-user-login/uml/sequence.puml`
- **Preconditions & Test Data**: Required role accounts and initial workflow state exist
- **Steps**: 1. Execute main sequence/state transitions per UML ; 2. Attempt invalid state transition or interrupted retry
- **Expected Result**: Valid flow succeeds and invalid transitions are rejected safely
- **Defect ID**: BUG-102
