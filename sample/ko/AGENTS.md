# @loviusc/sa-qa QA 에이전트 가이드

- **고정 언어**：`ko` (한국어 (ko))
- **운영 방식**：단일 QA 담당자 워크스페이스
- **상위 sa-spec 디렉터리**：`../upstream-spec/ko`

## 동적 규칙 로드 (로컬 skills/ 및 rules/ 폴더 미생성)
모든 테스트 규칙과 템플릿은 `sa-qa` CLI에 내장되어 있습니다. 작업 전에 반드시 실행하세요:
- `sa-qa instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json`
- `sa-qa rules [name|all] --list`
- `sa-qa templates [name] --lang ko`

## 필수 가드레일
1. **상위 경로 검증**：`qap`, `qag`, `qad`, `verify` 실행 전 `.sa-qa.json`의 `specDir`을 검증하고, 경로가 없으면 **즉시 중지 후 사용자에게 새 경로를 다시 질문**하세요.
2. **케이스와 실행 이력 분리**：`qa:gen`(`qag`)은 `qa/test-cases/`만 수정하며 `qa/test-runs/`의 기존 기록을 덮어쓰지 않습니다.
3. **추측 금지**：상위 명세에 없는 동작은 `qa/spec-gaps.md`에 기록하고 기대 결과를 지어내지 마세요.
4. **시나리오별 내보내기**：사용 환경에 맞춰 `html`, `csv`, `pdf`, `md` 형식을 선택하여 내보냅니다.
