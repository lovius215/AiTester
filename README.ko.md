# @loviusc/sa-qa (`sa-qa`) — 한국어 가이드

[![npm version](https://img.shields.io/npm/v/@loviusc/sa-qa.svg)](https://www.npmjs.com/package/@loviusc/sa-qa)
[![Companion: @loviusc/sa-spec](https://img.shields.io/npm/v/@loviusc/sa-spec.svg?label=sa-spec)](https://www.npmjs.com/package/@loviusc/sa-spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

> 자매 패키지 [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec)과 연동되는 무의존성 QA 테스트 설계 및 수동 인수 테스트 CLI 워크벤치입니다. 5대 분류(`UI` / `BIZ` / `FLOW` / `EDGE` / `PERM` + `REG` 회귀) 기반 테스트 케이스를 생성하고, 시나리오에 따라 오프라인 대화형 HTML, CSV, PDF 또는 Markdown으로 내보낼 수 있습니다.
>
> 🔗 **연동 워크플로우**: [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) (시스템 분석 및 명세) → 개발 구현 → **`@loviusc/sa-qa`** (테스트 설계 및 인수 검증)

<p align="center">
  <b>🌐 Languages:</b>
  <a href="./README.zh-TW.md"><b>繁體中文</b></a> |
  <a href="./README.zh-CN.md"><b>简体中文</b></a> |
  <a href="./README.en.md"><b>English</b></a> |
  <a href="./README.ja.md"><b>日本語</b></a> |
  <a href="./README.ko.md"><b>한국어</b></a>
</p>

---

## 1. 빠른 시작

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang ko --spec-dir ../my-spec --format html
```

인자 없이 `sa-qa init`을 실행하면 다음을 대화형으로 확인합니다:
1. 고정 언어 (`zh-TW`, `zh-CN`, `en`, `ja`, `ko`)
2. 상위 `sa-spec` 디렉터리 경로 (즉시 유효성 검증)
3. 기본 내보내기 형식 (`html`, `csv`, `pdf`, `md`)

## 2. 상위 경로 누락 가드레일 및 단일 담당자 구조
- 모든 설정은 `.sa-qa.json`에 저장됩니다.
- `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 실행 전 `specDir`을 검증하며, 디렉터리가 이동되거나 유실된 경우 **즉시 중지하고 새 경로를 다시 질문**합니다.
- 규칙과 템플릿은 CLI에 내장되어(`sa-qa instructions` / `rules` / `templates`) 워크스페이스에 `skills/`나 `rules/` 폴더를 만들지 않습니다.

## 3. 케이스 라이브러리와 실행 이력 분리 & 시나리오별 내보내기
- **테스트 케이스** (`qa/test-cases/`): `TC-ID`, `sourceRef`, `specHash`, 위험도(`P0`~`P3`) 관리.
- **테스트 실행 이력** (`qa/test-runs/RUN-xxx/`): `run.json`(5가지 상태: `Pending`, `Pass`, `Fail`, `Blocked`, `N/A`), `checklist.md`, `defects.md`를 독립 보관.
- **시나리오별 내보내기 및 재테스트**: `sa-qa run <label>`은 기본 형식으로 자동 내보내기(`--no-export`로 비활성화), `sa-qa run <label> --from-failed latest`로 이전 Fail/Blocked만 재테스트 실행 생성, `sa-qa sync latest --from <results.json|csv>`로 결과 동기화, `sa-qa gen`은 `--force` 없이는 기존 케이스를 보호합니다.

## 4. AI 대화 명령어
`qai` (`qa:init`) → `qap` (`qa:plan`) → `qag` (`qa:gen`) → `qar` (`qa:run`) → `qas` (`qa:sync`) → `qad` (`qa:diff`) → `qac` (`qa:commit`) (향후 AI 자동 실행용 `qae` / `qa:exec` 예약).

## 5. 전체 워크플로우 다이어그램

![@loviusc/sa-qa 엔드투엔드 QA 워크플로우（한국어）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.ko.svg)

```text
sa-spec ─▶ qai / init (언어 고정 + specDir 검증) ─▶ qap (범위 계획 + spec-gaps.md) ─▶ qag / gen (5대 분류 + REG)
  ─▶ qar / run (독립 실행 + HTML/CSV/PDF/MD) ─▶ 수동/AI 테스트 ─▶ qas / sync (run.json + defects.md) ─▶ --from-failed 재테스트 ─▶ qac / commit
```

## 6. 실전 예제 (`REQ-001` 회원 로그인)

```bash
# 1. QA 워크스페이스 초기화 및 상위 sa-spec 연결
mkdir my-qa && cd my-qa
sa-qa init --lang ko --spec-dir ../my-spec --format html

# 2. UI / BIZ / FLOW / EDGE / PERM 케이스 생성 및 0-Token 검증
sa-qa gen --all
sa-qa verify

# 3. P0/P1 테스트 실행 생성 (오프라인 대화형 HTML 보드 자동 내보내기)
sa-qa run v1.0-sit --risk P0,P1 --env Staging --build v1.0.0 --tester Alice

# 4. 브라우저에서 저장한 결과 JSON 동기화 및 defects.md 자동 생성
sa-qa sync latest --from RUN-20261203-v1-0-sit-results.json

# 5. 수정 후 Fail/Blocked 항목만 추출해 재테스트 실행 생성 및 커밋
sa-qa run v1.0-retest --from-failed latest --tester Alice
sa-qa verify && sa-qa commit -m "test(REQ-001): v1.0 SIT 및 재테스트 완료"
```

## License
MIT
