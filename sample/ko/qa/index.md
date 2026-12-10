# QA 테스트 커버리지 및 실행 목록

- **Tool**: `@loviusc/sa-qa` v0.1.2
- **Language**: `ko`
- **Upstream `sa-spec`**: `../upstream-spec/ko`

## 테스트 케이스 라이브러리 (Test Cases)

| 요구사항 ID | 제목 | 케이스 수 | Spec Hash | File |
| :--- | :--- | :---: | :--- | :--- |
| REQ-001 | 회원 로그인 및 인증 | 6 | `bf36eeff05c4` | [REQ-001-user-login.md](./test-cases/REQ-001-user-login.md) |
| REQ-002 | 잠금 만료 계정 정리 배치 | 5 | `6dc20e014ae3` | [REQ-002-batch-job.md](./test-cases/REQ-002-batch-job.md) |

## 테스트 실행 이력 (Test Runs)

| 실행 ID | 환경 / 빌드 | 케이스 수 | 통과율 | Checklist |
| :--- | :--- | :---: | :---: | :--- |
| RUN-20261210-v1-0-sit | Staging / v1.0.0 | 11 | 20% | [checklist.md](./test-runs/RUN-20261210-v1-0-sit/checklist.md) |
| RUN-20261210-v1-0-retest | Staging / v1.0.1 | 2 | 0% | [checklist.md](./test-runs/RUN-20261210-v1-0-retest/checklist.md) |
