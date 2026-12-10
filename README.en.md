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

## 1. Quick Start & Prerequisites

### Upstream `sa-spec` Directory Requirements
`sa-qa` reads an upstream [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) directory (pointing to its root or `project/` folder) with at least:
```text
my-spec/
└── project/
    ├── index.md
    ├── system-spec.md
    └── REQ-001-user-login/
        ├── srs.md            # Requirement spec & acceptance criteria
        ├── openapi.yaml      # API contract (optional; drives BIZ/EDGE & REG detection)
        ├── db-schema.md      # DB tables (optional; drives shared-table REG detection)
        ├── handoff.md        # Handoff notes ("No UI interface requirements" auto-marks UI as N/A)
        └── uml/*.puml        # wireframe.puml / sequence.puml diagrams
```
> 💡 **Don't have an `sa-spec` project yet?** Point `--spec-dir` to the built-in [`./sample/upstream-spec/en`](./sample/upstream-spec/en) directory in this repo to try the entire workflow right away.

### Install & Initialize
```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang en --spec-dir ../my-spec --format html
```

Running `sa-qa init` without flags interactively prompts for:
1. Locked workspace language (`zh-TW`, `zh-CN`, `en`, `ja`, `ko`)
2. Upstream `sa-spec` project directory path (validated immediately)
3. Default export format (`html`, `csv`, `pdf`, or `md`)

### Initialized QA Workspace Layout
```text
my-qa/
├── .sa-qa.json               # Single-owner config (lang, specDir, defaultExport)
├── AGENTS.md                 # AI Agent entrypoint (directs AI to dynamic CLI rules)
├── readme.md                 # Workspace quick reference
└── qa/
    ├── index.md              # Auto-maintained coverage & run summary table
    ├── spec-gaps.md          # Undefined upstream behavior log (anti-hallucination)
    ├── test-cases/           # Static test case library (REQ-xxx-*.md with specHash)
    └── test-runs/            # Isolated execution runs (never overwritten by gen)
        └── RUN-YYYYMMDD-<label>/
            ├── run.json      # Raw run data (Pending/Pass/Fail/Blocked/N/A)
            ├── checklist.md  # Human/Git-readable checklist
            ├── defects.md    # Auto-aggregated Fail / Blocked defects report
            └── exports/      # Generated .html / .csv / .pdf / .md reports
```

## 2. Single-Owner Workspace & Missing Spec Path Guardrail
- All configuration lives in `.sa-qa.json`.
- Before any spec-dependent command (`qap`, `qag`, `qad`, `gen`, `diff`, `verify`), `sa-qa` validates `specDir`. If moved or missing, it **stops safely and re-prompts for the updated path** instead of fabricating cases.
- Built-in rules and templates are served dynamically via `sa-qa instructions`, `sa-qa rules`, and `sa-qa templates` — keeping the workspace clean without local `skills/` or `rules/` folders.
- **Case Library vs. Test Runs**: `qa/test-cases/` updates never overwrite historical records inside `qa/test-runs/`.

## 3. Offline Interactive HTML Test Board

Running `sa-qa run` or `sa-qa export --format html` generates a **self-contained, 100% offline single-file HTML test board** that opens directly in any browser with zero backend server or login required:

![@loviusc/sa-qa Offline Interactive HTML Test Board (English)](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/html-board.en.png)

### Key Features of the HTML Test Board
- **Live Progress & Release Gate Banner**: Displays completion progress bar, 7 KPI cards (`Total Cases`, `Progress`, `Pass`, `Fail`, `Blocked`, `N/A`, `Pass Rate`), and a prominent red **Release Gate Alert** whenever any `P0` or `P1` case is `Fail` or `Blocked`.
- **One-Click Status & Auto-Metadata**: Enter Active Tester & Env/Build once at the top; clicking `Pass`, `Fail`, `Blocked`, or `N/A` on any card automatically populates tester name, checks `Human Verified`, and stamps an ISO timestamp (reverting to `Pending` clears `testedAt` and `humanVerified`).
- **Multi-Filter & Compact Mode**: Filter in real time by Category, Risk, Status, keyword Search, **Pending Only** (auto-hides Pass/N/A), and **Compact Mode** (collapses steps; click a card title to expand individually).
- **One-Click Copy Bug Markdown**: Marking a card `Fail` or `Blocked` reveals a **Copy Bug Markdown** button that copies a structured defect report (Run, Env/Build, Source Spec, Preconditions, Steps, Expected & Actual Result) ready for Jira or GitHub Issues.
- **Safe `localStorage` Auto-Save & Guardrails**: Progress saves automatically in the browser (`baseUpdatedAt` protects newer synced runs from being overwritten by stale local drafts, and clearing local draft requires confirmation).
- **In-Board Exports & Print-Ready PDF**: Download **`results.json`** (for `sa-qa sync` / `--merge`), export **UTF-8 BOM CSV (Excel)**, or **Print / Save PDF** (automatically expands compact cards, prints full multi-line actual results, and preserves status colors; CLI `--format pdf` uses Chrome/Edge headless and falls back to `.printable.html` when unavailable).

## 4. AI Chat Workflow vs. CLI Usage

### How do AI chat commands (`qap`, `qag`, etc.) work?
- **Where to run**: Open `my-qa/` in any `AGENTS.md`-aware AI coding tool (Cursor, Claude Code, Codex, Antigravity) and type `qap REQ-001` or `qag REQ-001` in chat. The AI reads `AGENTS.md` and calls `sa-qa instructions <stage> --with-rules --json` automatically.
- **CLI vs. AI**: Running `sa-qa gen` in terminal creates a fast 0-Token structural skeleton; pairing it with AI (`qap → qag`) inspects `openapi.yaml` fields, error codes, and `uml/*.puml` state machines to enrich concrete steps and log spec gaps into `qa/spec-gaps.md`.

| AI Chat Command | Alias | Purpose |
| :--- | :--- | :--- |
| `qa:init` | `qai` | Lock 5-language setting, bind `sa-spec`, and set default export format |
| `qa:plan` | `qap` | Analyze `REQ-xxx` scope/risk and log undefined specs in `qa/spec-gaps.md` |
| `qa:gen` | `qag` | Generate/enrich `qa/test-cases/REQ-xxx-*.md` and run `verify` |
| `qa:run` | `qar` | Create an isolated test run and export `html` / `csv` / `pdf` / `md` |
| `qa:sync` | `qas` | Import JSON/CSV execution results into `run.json` & build `defects.md` |
| `qa:diff` | `qad` | Compare upstream `sa-spec` hashes & `_deprecated/` (`STALE`/`UNCOVERED`/`DEPRECATED`) |
| `qa:commit` | `qac` | Verify, rebuild `qa/index.md`, and safely commit/push via Git |
| *(Reserved)* `qa:exec` | `qae` | Future Stage 2–3 hook for API/Playwright script generation & AI execution |

## 5. End-to-End Workflow Diagram

![@loviusc/sa-qa End-to-End QA Workflow (English)](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.en.svg)

```text
sa-spec ─▶ qai / init (lock lang + validate specDir) ─▶ qap (plan + spec-gaps.md) ─▶ qag / gen (5 categories + REG)
  ─▶ qar / run (isolated run + HTML/CSV/PDF/MD) ─▶ HTML Board / CSV Edit ─▶ qas / sync [--merge] (run.json + defects.md) ─▶ --from-failed retest ─▶ qac / commit
```

## 6. Complete End-to-End Example (`REQ-001` Login + `REQ-002` Batch Job)

```bash
# Step 1. Initialize QA workspace and bind upstream sa-spec
mkdir my-qa && cd my-qa
sa-qa init --lang en --spec-dir ../my-spec --format html
# 🔗 Bound upstream sa-spec directory: ../my-spec (2 requirements found, upstream lang: en)

# Step 2. Generate UI / BIZ / FLOW / EDGE / PERM (+ REG) cases and run strict verify
sa-qa gen --all                                     # pure backend UI is auto-marked N/A
sa-qa verify --strict

# Step 3. Create an SIT test run (export all formats) + a P0/P1 smoke HTML board
sa-qa run v1.0-sit --env Staging --build v1.0.0 --format all
sa-qa export latest --format html --risk P0,P1 --output qa/exports/p0-p1-smoke.html

# Step 4. Test in exports/RUN-xxx.html (or edit exported .csv in Excel/Sheets) & download results.json
# Step 5. Sync results (generates defects.md), safely merge teammate results (--merge), and refresh exports
sa-qa sync latest --from ~/Downloads/RUN-20261210-v1-0-sit-results.json
sa-qa sync latest --from ~/Downloads/teammate-results.json --merge
sa-qa export latest --format all

# Step 6. Retest only Fail/Blocked items, check spec diff & workspace health, then commit
sa-qa run v1.0-retest --from-failed latest --env Staging --build v1.0.1 --format html
sa-qa diff && sa-qa status && sa-qa doctor
sa-qa verify && sa-qa commit -m "test(REQ-001): complete v1.0 SIT & retest"
```

## 7. 5-Language Live Sample Workspaces (`sample/`)

Explore ready-made end-to-end outputs across all 5 languages (upstream specs, generated cases, interactive HTML boards, `defects.md`, and `cli-simulation.log`):
- [sample/README.md — All 5 Languages](./sample/README.md)
- Language Workspaces: [繁體中文 (`zh-TW`)](./sample/zh-TW/) | [简体中文 (`zh-CN`)](./sample/zh-CN/) | [English (`en`)](./sample/en/) | [日本語 (`ja`)](./sample/ja/) | [한국어 (`ko`)](./sample/ko/)

## 8. Install & Uninstall Scripts

- macOS / Linux: `./scripts/install.sh`, `./scripts/install.sh --local`, `./scripts/update.sh`, `./scripts/uninstall.sh`
- Windows: `scripts\install.bat`, `scripts\install.bat --local`, `scripts\update.bat`, `scripts\uninstall.bat`

## License
MIT
