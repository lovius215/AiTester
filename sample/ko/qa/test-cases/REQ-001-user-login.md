# REQ-001 회원 로그인 및 인증 — Test Cases

- **요구사항 ID**: `REQ-001`
- **reqDir**: `REQ-001-user-login`
- **Spec Hash**: `bf36eeff05c4`
- **hasUi**: `true`
- **케이스 수**: 6

| TC-ID | 분류 | 회귀 | 위험도 | 제목 | 실행 모드 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ001-UI-001 | UI | - | P2 | 회원 로그인 및 인증 - UI 요소, 필수 입력 검증 및 오류/로딩 상태 표시 검증 | ui-browser |
| TC-REQ001-BIZ-001 | BIZ | REG (REQ-002) | P0 | 핵심 비즈니스 로직 및 API / DB 계약 정합성 검증 (올바른 계정 정보 입력 시 HTTP 200 및 accessToken 반환) | api |
| TC-REQ001-BIZ-002 | BIZ | REG (REQ-002) | P0 | 핵심 비즈니스 로직 및 API / DB 계약 정합성 검증 (비밀번호 5회 연속 오류 시 15분 계정 잠금 및 HTTP 423 반환) | api |
| TC-REQ001-FLOW-001 | FLOW | REG (REQ-002) | P1 | 회원 로그인 및 인증 - E2E 주요 워크플로우 및 상태 전이 검증 | ui-browser |
| TC-REQ001-EDGE-001 | EDGE | - | P1 | 회원 로그인 및 인증 - 경계값, 빈 값, 초과 길이, 중복 요청 멱등성 검증 | api |
| TC-REQ001-PERM-001 | PERM | - | P0 | 회원 로그인 및 인증 - 미인증 접근, 권한 우회(IDOR), 비활성 계정 및 민감정보 보호 검증 | api |

---

## TC-REQ001-UI-001: 회원 로그인 및 인증 - UI 요소, 필수 입력 검증 및 오류/로딩 상태 표시 검증
- **reqId**: REQ-001
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P2
- **riskReason**: 핵심 인수 조건 및 API/DB 계약 정합성 검증
- **sourceRef**: `REQ-001-user-login/uml/wireframe.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 대상 프론트엔드 빌드가 배포되어 접근 가능함
- **steps**:
  - 1. 화면 필드 및 버튼이 wireframe.puml과 일치하는지 확인
  - 2. 필수 항목 누락 상태로 제출
  - 3. 오류 메시지 확인
- **expectedResult**: 모든 UI 요소와 검증 메시지가 명세와 일치함

## TC-REQ001-BIZ-001: 핵심 비즈니스 로직 및 API / DB 계약 정합성 검증 (올바른 계정 정보 입력 시 HTTP 200 및 accessToken 반환)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 핵심 인수 조건 및 API/DB 계약 정합성 검증; 타 요구사항과 API/DB를 공유하므로 회귀 테스트 필요 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: DB에 기본 테스트 데이터가 준비됨 (users)
- **steps**:
  - 1. 유효한 요청 데이터로 API 호출
  - 2. HTTP 상태 코드 및 응답 스키마 확인
  - 3. DB 저장 결과 확인
  - Target: /api/v1/auth/login
- **expectedResult**: 올바른 계정 정보 입력 시 HTTP 200 및 accessToken 반환

## TC-REQ001-BIZ-002: 핵심 비즈니스 로직 및 API / DB 계약 정합성 검증 (비밀번호 5회 연속 오류 시 15분 계정 잠금 및 HTTP 423 반환)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 핵심 인수 조건 및 API/DB 계약 정합성 검증; 타 요구사항과 API/DB를 공유하므로 회귀 테스트 필요 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: DB에 기본 테스트 데이터가 준비됨 (users)
- **steps**:
  - 1. 유효한 요청 데이터로 API 호출
  - 2. HTTP 상태 코드 및 응답 스키마 확인
  - 3. DB 저장 결과 확인
  - Target: /api/v1/auth/login
- **expectedResult**: 비밀번호 5회 연속 오류 시 15분 계정 잠금 및 HTTP 423 반환

## TC-REQ001-FLOW-001: 회원 로그인 및 인증 - E2E 주요 워크플로우 및 상태 전이 검증
- **reqId**: REQ-001
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P1
- **riskReason**: 타 요구사항과 API/DB를 공유하므로 회귀 테스트 필요
- **sourceRef**: `REQ-001-user-login/uml/sequence.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 필요한 역할 계정 및 초기 상태 데이터 준비됨
- **steps**:
  - 1. UML 순서에 따라 주요 흐름 실행
  - 2. 비정상 상태 전이 시도
- **expectedResult**: 정상 흐름은 완료되고 비정상 상태 전이는 차단됨

## TC-REQ001-EDGE-001: 회원 로그인 및 인증 - 경계값, 빈 값, 초과 길이, 중복 요청 멱등성 검증
- **reqId**: REQ-001
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 경계 입력 오류, 동시성 중복 및 속도 제한 장애 예방
- **sourceRef**: `REQ-001-user-login/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 대상 엔드포인트 및 테스트 계정 준비됨
- **steps**:
  - 1. 빈 값, 최대 길이 초과, 특수문자 및 이모지 입력
  - 2. 단시간 중복 요청 및 속도 제한 테스트
- **expectedResult**: 500 오류나 오염 데이터 없이 명확한 4xx 응답 반환

## TC-REQ001-PERM-001: 회원 로그인 및 인증 - 미인증 접근, 권한 우회(IDOR), 비활성 계정 및 민감정보 보호 검증
- **reqId**: REQ-001
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 인증, 권한 경계 및 보안 규칙과 직결되는 고위험 영역
- **sourceRef**: `REQ-001-user-login/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 미인증, 일반 사용자, 비활성 계정, 타인 ID 데이터 준비
- **steps**:
  - 1. 인증 토큰 없이 보호된 API 호출
  - 2. 타인 리소스 접근(IDOR) 및 비활성 계정 시도
  - 3. 응답 및 로그 점검
- **expectedResult**: 401/403 반환 및 비밀번호/Secret 미노출 확인
