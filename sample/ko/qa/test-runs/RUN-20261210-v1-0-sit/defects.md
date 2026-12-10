# RUN-20261210-v1-0-sit — 결함 리포트 (Failed Cases)

- **환경 / 빌드**: Staging / v1.0.0
- **Total Fail / Blocked**: 2

## [P0] BUG-101 — TC-REQ001-BIZ-002: 핵심 비즈니스 로직 및 API / DB 계약 정합성 검증 (비밀번호 5회 연속 오류 시 15분 계정 잠금 및 HTTP 423 반환)
- **상태**: Fail
- **요구사항 ID**: `REQ-001`
- **출처 참조**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **테스터**: Alice (human) | **테스트 시간**: 2026-12-10T10:05:00.000Z
- **기대 결과**: 비밀번호 5회 연속 오류 시 15분 계정 잠금 및 HTTP 423 반환
- **실제 결과**: 5회 연속 실패 시 423 대신 HTTP 500 반환됨

## [P1] BUG-102 — TC-REQ001-FLOW-001: 회원 로그인 및 인증 - E2E 주요 워크플로우 및 상태 전이 검증
- **상태**: Blocked
- **요구사항 ID**: `REQ-001`
- **출처 참조**: `REQ-001-user-login/uml/sequence.puml`
- **테스터**: Alice (human) | **테스트 시간**: 2026-12-10T10:10:00.000Z
- **기대 결과**: 정상 흐름은 완료되고 비정상 상태 전이는 차단됨
- **실제 결과**: Staging 테스트 메일 서버 미기동으로 진행 불가
