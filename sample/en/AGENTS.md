# @loviusc/sa-qa QA Agent Guide

- **Locked Language**: `en` (English (en))
- **Responsibility**: Single QA owner workspace
- **Upstream sa-spec Directory**: `../upstream-spec/en`

## Dynamic Instruction Loading (No local skills/ or rules/ folders)
All QA rules and templates are built into `sa-qa`. Before executing any QA stage, ALWAYS run:
- `sa-qa instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json`
- `sa-qa rules [name|all] --list`
- `sa-qa templates [name] --lang en`

## Mandatory Guardrails
1. **Upstream Path Check**: Before running `qap`, `qag`, `qad`, or `verify`, verify `specDir` in `.sa-qa.json`. If missing or invalid, **STOP immediately** and ask the user for the updated `sa-spec` directory path.
2. **Case Library vs. Test Runs**: `qa:gen` (`qag`) writes only to `qa/test-cases/`. Never overwrite existing execution records in `qa/test-runs/`.
3. **No Fabrication**: Record undefined behaviors in `qa/spec-gaps.md` instead of guessing expected results.
4. **Scenario-Based Export**: Let the user choose `html`, `csv`, `pdf`, or `md` when exporting checklists.
