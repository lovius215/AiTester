# REQ-002 잠금 만료 계정 정리 배치 — Test Cases

- **요구사항 ID**: `REQ-002`
- **reqDir**: `REQ-002-batch-job`
- **Spec Hash**: `6dc20e014ae3`
- **hasUi**: `false`
- **케이스 수**: 5

| TC-ID | 분류 | 회귀 | 위험도 | 제목 | 실행 모드 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ002-UI-001 | UI | - | P3 | 잠금 만료 계정 정리 배치 - 순수 백엔드 요구사항으로 UI 없음 (N/A 자동 표시) | manual |
| TC-REQ002-BIZ-001 | BIZ | REG (REQ-001) | P0 | 핵심 비즈니스 로직 및 API / DB 계약 정합성 검증 (매일 새벽 15분 잠금이 만료된 계정을 자동 해제한다) | api |
| TC-REQ002-FLOW-001 | FLOW | REG (REQ-001) | P1 | 잠금 만료 계정 정리 배치 - E2E 주요 워크플로우 및 상태 전이 검증 | api |
| TC-REQ002-EDGE-001 | EDGE | - | P1 | 잠금 만료 계정 정리 배치 - 경계값, 빈 값, 초과 길이, 중복 요청 멱등성 검증 | api |
| TC-REQ002-PERM-001 | PERM | - | P0 | 잠금 만료 계정 정리 배치 - 미인증 접근, 권한 우회(IDOR), 비활성 계정 및 민감정보 보호 검증 | api |

---

## TC-REQ002-UI-001: 잠금 만료 계정 정리 배치 - 순수 백엔드 요구사항으로 UI 없음 (N/A 자동 표시)
- **reqId**: REQ-002
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P3
- **riskReason**: 상위 handoff.md에 UI 인터페이스 요구사항 없음으로 명시됨
- **sourceRef**: `REQ-002-batch-job/handoff.md`
- **executionMode**: manual
- **defaultStatus**: N/A
- **preconditions**: 상위 handoff.md에 UI 인터페이스 요구사항 없음으로 명시됨
- **steps**:
  - 프론트엔드 화면 및 wireframe.puml 부재 확인
- **expectedResult**: UI 테스트 해당 없음(N/A) 처리

## TC-REQ002-BIZ-001: 핵심 비즈니스 로직 및 API / DB 계약 정합성 검증 (매일 새벽 15분 잠금이 만료된 계정을 자동 해제한다)
- **reqId**: REQ-002
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P0
- **riskReason**: 핵심 인수 조건 및 API/DB 계약 정합성 검증; 타 요구사항과 API/DB를 공유하므로 회귀 테스트 필요 (REQ-001)
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: DB에 기본 테스트 데이터가 준비됨 (users)
- **steps**:
  - 1. 유효한 요청 데이터로 API 호출
  - 2. HTTP 상태 코드 및 응답 스키마 확인
  - 3. DB 저장 결과 확인
- **expectedResult**: 매일 새벽 15분 잠금이 만료된 계정을 자동 해제한다

## TC-REQ002-FLOW-001: 잠금 만료 계정 정리 배치 - E2E 주요 워크플로우 및 상태 전이 검증
- **reqId**: REQ-002
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P1
- **riskReason**: 타 요구사항과 API/DB를 공유하므로 회귀 테스트 필요
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 필요한 역할 계정 및 초기 상태 데이터 준비됨
- **steps**:
  - 1. UML 순서에 따라 주요 흐름 실행
  - 2. 비정상 상태 전이 시도
- **expectedResult**: 정상 흐름은 완료되고 비정상 상태 전이는 차단됨

## TC-REQ002-EDGE-001: 잠금 만료 계정 정리 배치 - 경계값, 빈 값, 초과 길이, 중복 요청 멱등성 검증
- **reqId**: REQ-002
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 경계 입력 오류, 동시성 중복 및 속도 제한 장애 예방
- **sourceRef**: `REQ-002-batch-job/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 대상 엔드포인트 및 테스트 계정 준비됨
- **steps**:
  - 1. 빈 값, 최대 길이 초과, 특수문자 및 이모지 입력
  - 2. 단시간 중복 요청 및 속도 제한 테스트
- **expectedResult**: 500 오류나 오염 데이터 없이 명확한 4xx 응답 반환

## TC-REQ002-PERM-001: 잠금 만료 계정 정리 배치 - 미인증 접근, 권한 우회(IDOR), 비활성 계정 및 민감정보 보호 검증
- **reqId**: REQ-002
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 인증, 권한 경계 및 보안 규칙과 직결되는 고위험 영역
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 미인증, 일반 사용자, 비활성 계정, 타인 ID 데이터 준비
- **steps**:
  - 1. 인증 토큰 없이 보호된 API 호출
  - 2. 타인 리소스 접근(IDOR) 및 비활성 계정 시도
  - 3. 응답 및 로그 점검
- **expectedResult**: 401/403 반환 및 비밀번호/Secret 미노출 확인
