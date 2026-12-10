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

## 1. 빠른 시작 및 사전 조건

### 상위 `sa-spec` 디렉터리 구조 요구사항
`sa-qa`는 상위 [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) 디렉터리(루트 또는 `project/`)에서 최소한 다음 파일들을 읽습니다:
```text
my-spec/
└── project/
    ├── index.md
    ├── system-spec.md
    └── REQ-001-user-login/
        ├── srs.md            # 요구사항 명세 및 인수 조건
        ├── openapi.yaml      # API 계약 (선택: BIZ/EDGE 및 REG 탐지)
        ├── db-schema.md      # 테이블 정의 (선택: 공유 테이블 REG 탐지)
        ├── handoff.md        # 인수인계 문서 ("UI 인터페이스 없음" 명시 시 UI 자동 N/A)
        └── uml/*.puml        # wireframe.puml / sequence.puml 등
```
> 💡 **아직 `sa-spec` 프로젝트가 없다면?** 저장소에 포함된 [`./sample/upstream-spec/ko`](./sample/upstream-spec/ko)를 `--spec-dir`로 지정해 전체 흐름을 바로 체험할 수 있습니다.

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang ko --spec-dir ../my-spec --format html
```

인자 없이 `sa-qa init`을 실행하면 다음을 대화형으로 확인합니다:
1. 고정 언어 (`zh-TW`, `zh-CN`, `en`, `ja`, `ko`)
2. 상위 `sa-spec` 디렉터리 경로 (즉시 유효성 검증)
3. 기본 내보내기 형식 (`html`, `csv`, `pdf`, `md`)

### 초기화 후 QA 워크스페이스 구조
```text
my-qa/
├── .sa-qa.json               # 단일 담당자 설정 (언어, specDir, defaultExport)
├── AGENTS.md                 # AI 에이전트 협업 가이드 (동적 규칙 로드)
├── readme.md                 # 워크스페이스 빠른 안내
└── qa/
    ├── index.md              # 자동 갱신되는 커버리지 및 실행 이력 요약
    ├── spec-gaps.md          # 상위 명세 미정의/모순 항목 기록 (추측 금지)
    ├── test-cases/           # 정적 테스트 케이스 (REQ-xxx-*.md, specHash 포함)
    └── test-runs/            # 독립 실행 이력 (gen으로 덮어쓰지 않음)
        └── RUN-YYYYMMDD-<label>/
            ├── run.json      # 실행 원시 데이터 (Pending/Pass/Fail/Blocked/N/A)
            ├── checklist.md  # 체크리스트 (Markdown)
            ├── defects.md    # Fail / Blocked 자동 집계 리포트
            └── exports/      # 내보낸 .html / .csv / .pdf / .md 파일
```

## 2. 상위 경로 가드레일 및 분리 아키텍처
- `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 실행 전 `specDir`을 검증하며, 디렉터리가 이동·유실된 경우 **즉시 중지하고 새 경로를 다시 질문**합니다.
- 규칙과 템플릿은 CLI에 내장되어(`sa-qa instructions` / `rules` / `templates`) 워크스페이스에 `skills/`나 `rules/` 폴더를 만들지 않습니다.
- **케이스와 실행 이력 분리**: `qa/test-cases/`를 재생성해도 `qa/test-runs/`의 기존 테스트 기록은 절대 덮어쓰이지 않습니다.

## 3. 오프라인 인터랙티브 HTML 테스트 보드

`sa-qa run` 또는 `sa-qa export --format html` 실행 시 서버나 로그인 없이 브라우저로 바로 열어 테스트할 수 있는 **단일 파일 오프라인 HTML 테스트 보드**가 생성됩니다:

![@loviusc/sa-qa 오프라인 인터랙티브 HTML 테스트 보드（한국어）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/html-board.ko.png)

- **실시간 진행률·7대 KPI·릴리스 차단 경고**: 전체 건수, 진행률, `Pass` / `Fail` / `Blocked` / `N/A`, 통과율을 표시하며 `P0`/`P1`에 Fail 또는 Blocked가 있으면 상단에 붉은 차단 경고 배너가 표시됩니다.
- **원클릭 상태 변경 및 자동 입력**: 상단에 테스터 이름과 환경/빌드를 입력하면 각 카드 버튼 클릭 시 테스터, `수동 검증(humanVerified)`, ISO 타임스탬프가 자동 채워집니다(`Pending`으로 되돌리면 시간과 검증 표시 초기화).
- **다차원 필터 및 간략 보기**: 분류, 위험도, 상태, 키워드 검색, **미실행만 보기 (Pending)**, **간략 보기**(절차 접기, 제목 클릭 시 개별 펼치기) 지원.
- **원클릭 Bug Markdown 복사**: `Fail` / `Blocked` 선택 시 "Bug Markdown 복사" 버튼이 나타나 재현 절차·기대 결과·실제 결과·출처를 Jira/GitHub 이슈용으로 바로 복사합니다.
- **안전한 `localStorage` 자동 저장 및 보드 내보내기**: 브라우저에 진행 상태를 자동 저장하며(`baseUpdatedAt` 비교로 최신 동기화 결과를 구버전 임시저장이 덮어쓰지 않도록 보호), 보드에서 직접 **결과 JSON 내보내기**(`sa-qa sync` / `--merge`용), **CSV 내보내기(Excel)**, **인쇄/PDF 저장**(CLI `--format pdf`는 브라우저 미설치 시 `.printable.html`로 자동 대체)이 가능합니다.

## 4. AI 대화 명령어 vs. CLI 활용법

- **AI 에디터에서의 사용법**: `AGENTS.md`를 지원하는 AI 도구(Cursor / Claude Code / Codex / Antigravity)로 `my-qa/`를 열고 채팅창에 `qap REQ-001` 또는 `qag REQ-001`을 입력하면 AI가 `sa-qa instructions`를 호출해 규칙을 로드합니다.
- **CLI와 AI의 역할**: 터미널의 `sa-qa gen`은 0-Token으로 빠르게 케이스 뼈대를 만들고, AI(`qap → qag`)를 함께 사용하면 `openapi.yaml`과 `uml/*.puml`을 분석해 구체적인 단계와 경계 케이스를 보강하며 미정의 사항을 `qa/spec-gaps.md`에 기록합니다.

| AI 대화 명령 | 단축어 | 용도 |
| :--- | :--- | :--- |
| `qa:init` | `qai` | 5개 언어 고정, `sa-spec` 연결 및 기본 내보내기 형식 설정 |
| `qa:plan` | `qap` | `REQ-xxx` 범위·위험 분석 및 미정의 명세를 `qa/spec-gaps.md`에 기록 |
| `qa:gen` | `qag` | `qa/test-cases/REQ-xxx-*.md` 생성/보강 및 `verify` 실행 |
| `qa:run` | `qar` | 독립 테스트 실행 생성 및 `html` / `csv` / `pdf` / `md` 내보내기 |
| `qa:sync` | `qas` | JSON / CSV 결과를 `run.json`에 반영하고 `defects.md` 자동 생성 |
| `qa:diff` | `qad` | 상위 `sa-spec` 변경 및 `_deprecated/` 탐지 (`STALE`/`UNCOVERED`/`DEPRECATED`) |
| `qa:commit` | `qac` | `verify` 통과 후 `qa/index.md` 갱신 및 안전한 Git commit / push |
| *(예약)* `qa:exec` | `qae` | 향후 Stage 2~3용: API / Playwright 자동 실행 연동 |

## 5. 전체 워크플로우 다이어그램

![@loviusc/sa-qa 엔드투엔드 QA 워크플로우（한국어）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.ko.svg)

```text
sa-spec ─▶ qai / init (언어 고정 + specDir 검증) ─▶ qap (범위 계획 + spec-gaps.md) ─▶ qag / gen (5대 분류 + REG)
  ─▶ qar / run (독립 실행 + HTML/CSV/PDF/MD) ─▶ HTML 보드/CSV 편집 ─▶ qas / sync [--merge] (run.json + defects.md) ─▶ --from-failed 재테스트 ─▶ qac / commit
```

## 6. 전체 실전 예제 (`REQ-001` 회원 로그인 + `REQ-002` 배치 작업)

```bash
# Step 1. QA 워크스페이스 초기화 및 상위 sa-spec 연결
mkdir my-qa && cd my-qa
sa-qa init --lang ko --spec-dir ../my-spec --format html
# 🔗 상위 sa-spec 디렉터리가 연결되었습니다: ../my-spec (요구사항 2개, 상위 언어: ko)

# Step 2. UI / BIZ / FLOW / EDGE / PERM (+ REG) 케이스 생성 및 엄격 검증 (UI 없음은 자동 N/A)
sa-qa gen --all
sa-qa verify --strict

# Step 3. SIT 테스트 실행(전체 형식) + P0/P1 스모크 테스트 HTML 생성
sa-qa run v1.0-sit --env Staging --build v1.0.0 --format all
sa-qa export latest --format html --risk P0,P1 --output qa/exports/p0-p1-smoke.html

# Step 4. HTML 보드에서 테스트 후 JSON 내보내기 (또는 Excel에서 .csv 편집)
# Step 5. 결과 동기화(defects.md 자동 생성), 팀 병합 시 --merge 사용 및 리포트 갱신
sa-qa sync latest --from ~/Downloads/RUN-20261210-v1-0-sit-results.json
sa-qa sync latest --from ~/Downloads/teammate-results.json --merge
sa-qa export latest --format all

# Step 6. 수정 후 Fail/Blocked만 재테스트 생성, 명세 변경 및 상태 점검 후 커밋
sa-qa run v1.0-retest --from-failed latest --env Staging --build v1.0.1 --format html
sa-qa diff && sa-qa status && sa-qa doctor
sa-qa verify && sa-qa commit -m "test(REQ-001): v1.0 SIT 및 재테스트 완료"
```

## 7. 5개 언어 실전 샘플 (`sample/`)

5개 언어로 전체 CLI 명령을 실제 실행한 결과물(테스트 케이스, 인터랙티브 HTML 보드, `defects.md`, `cli-simulation.log`)을 바로 확인할 수 있습니다:
- [sample/README.md — 전체 언어 샘플 목록](./sample/README.md)
- 언어별 워크스페이스: [繁體中文 (`zh-TW`)](./sample/zh-TW/) | [简体中文 (`zh-CN`)](./sample/zh-CN/) | [English (`en`)](./sample/en/) | [日本語 (`ja`)](./sample/ja/) | [한국어 (`ko`)](./sample/ko/)

## 8. 설치 및 제거 스크립트

- macOS / Linux: `./scripts/install.sh`, `./scripts/install.sh --local`, `./scripts/update.sh`, `./scripts/uninstall.sh`
- Windows: `scripts\install.bat`, `scripts\install.bat --local`, `scripts\update.bat`, `scripts\uninstall.bat`

## License
MIT
