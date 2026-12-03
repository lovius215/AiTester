# @loviusc/sa-qa (`sa-qa`) — English Guide

[![npm version](https://img.shields.io/npm/v/@loviusc/sa-qa.svg)](https://www.npmjs.com/package/@loviusc/sa-qa)
[![Companion: @loviusc/sa-spec](https://img.shields.io/npm/v/@loviusc/sa-spec.svg?label=sa-spec)](https://www.npmjs.com/package/@loviusc/sa-spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

> Zero-dependency QA test design and manual acceptance CLI workbench powered by its companion package [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec). Generates traceable test cases across 5 categories (`UI`, `BIZ`, `FLOW`, `EDGE`, `PERM` + `REG` regression), exports scenario-based artifacts (offline interactive HTML, UTF-8 BOM CSV, A4 PDF, or Markdown), and reserves structured hooks for future AI-driven execution.
>
> 🔗 **Companion Workflow**: [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) (System Analysis & Specs) → Implementation → **`@loviusc/sa-qa`** (QA Test Design & Acceptance)

<p align="center">
  <b>🌐 Languages:</b>
  <a href="./README.zh-TW.md"><b>繁體中文</b></a> |
  <a href="./README.zh-CN.md"><b>简体中文</b></a> |
  <a href="./README.en.md"><b>English</b></a> |
  <a href="./README.ja.md"><b>日本語</b></a> |
  <a href="./README.ko.md"><b>한국어</b></a>
</p>

---

## 1. Quick Start

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang en --spec-dir ../my-spec --format html
```

Running `sa-qa init` interactively prompts for:
1. Locked workspace language (`zh-TW`, `zh-CN`, `en`, `ja`, `ko`)
2. Upstream `sa-spec` project directory path (validated immediately)
3. Default export format (`html`, `csv`, `pdf`, or `md`)

## 2. Single-Owner Workspace & Missing Spec Path Guardrail
- All configuration lives in `.sa-qa.json`.
- Before any spec-dependent command (`qap`, `qag`, `qad`, `gen`, `diff`, `verify`), `sa-qa` validates `specDir`. If the directory is moved or missing, it **stops safely and re-prompts for the updated path** instead of fabricating test cases.
- Built-in rules and templates are served dynamically via `sa-qa instructions`, `sa-qa rules`, and `sa-qa templates` — keeping the QA workspace clean without `skills/` or `rules/` folders.

## 3. Case Library vs. Test Runs & Scenario-Based Exports
- **Test Case Library** (`qa/test-cases/REQ-xxx-*.md`): Tracks `TC-ID`, `sourceRef`, `specHash`, `risk` (`P0`–`P3`) + `riskReason`, and `executionMode` (`manual` / `api` / `ui-browser`). Pure backend `--no-ui` requirements automatically mark UI as `N/A`.
- **Isolated Test Runs** (`qa/test-runs/RUN-xxx/`): Stores `run.json` (5 statuses: `Pending`, `Pass`, `Fail`, `Blocked`, `N/A`; `executorType`: `human` | `ai`), `checklist.md`, and `defects.md`. Regenerating test cases never overwrites run history.
- **Scenario Exports & Retest Loop**: `sa-qa run <label>` auto-exports using `defaultExport` (opt out via `--no-export`); `sa-qa run <label> --from-failed latest` creates a focused retest run from previous Fail/Blocked items; `sa-qa sync latest --from <results.json|csv>` imports results; `sa-qa gen` preserves existing case files unless `--force` is passed.

## 4. AI Chat Workflow & CLI Commands
- AI Chat: `qai` (`qa:init`) → `qap` (`qa:plan`) → `qag` (`qa:gen`) → `qar` (`qa:run`) → `qas` (`qa:sync`) → `qad` (`qa:diff`) → `qac` (`qa:commit`), plus reserved `qae` (`qa:exec`).
- CLI: `init`, `config`, `gen`, `run`, `export`, `sync`, `diff`, `verify`, `commit`, `upgrade`, `status`, `doctor`, `instructions`, `rules`, `templates`.

## 5. End-to-End Workflow Diagram

![@loviusc/sa-qa End-to-End QA Workflow (English)](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.en.svg)

```text
sa-spec ─▶ qai / init (lock lang + validate specDir) ─▶ qap (plan + spec-gaps.md) ─▶ qag / gen (5 categories + REG)
  ─▶ qar / run (isolated run + HTML/CSV/PDF/MD) ─▶ Manual/AI Test ─▶ qas / sync (run.json + defects.md) ─▶ --from-failed retest ─▶ qac / commit
```

## 6. End-to-End Example (`REQ-001` User Login)

```bash
# 1. Initialize QA workspace and bind upstream sa-spec
mkdir my-qa && cd my-qa
sa-qa init --lang en --spec-dir ../my-spec --format html

# 2. Generate UI / BIZ / FLOW / EDGE / PERM test cases and run 0-Token verify
sa-qa gen --all
sa-qa verify

# 3. Create a P0/P1 smoke test run (auto-exports offline interactive HTML board)
sa-qa run v1.0-sit --risk P0,P1 --env Staging --build v1.0.0 --tester Alice

# 4. Sync downloaded JSON results back and auto-generate defects.md
sa-qa sync latest --from RUN-20261203-v1-0-sit-results.json

# 5. Create a focused retest run for Fail/Blocked items only, verify, and commit
sa-qa run v1.0-retest --from-failed latest --tester Alice
sa-qa verify && sa-qa commit -m "test(REQ-001): complete v1.0 SIT & retest"
```

## License
MIT
