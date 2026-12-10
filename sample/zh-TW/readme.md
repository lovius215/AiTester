# QA Test Workspace (@loviusc/sa-qa)

- **Language**: `zh-TW` (繁體中文 (zh-TW))
- **Upstream `sa-spec`**: `../upstream-spec/zh-TW`
- **Default Export**: `html`

## Quick Commands
- `sa-qa status` — View test coverage and run progress
- `sa-qa diff` — Check upstream `sa-spec` changes (`STALE` / `UNCOVERED` / `DEPRECATED`)
- `sa-qa export <run-id> --format html|csv|pdf|md` — Export test checklist for your scenario
- `sa-qa sync <run-id> --from <result.json|result.csv>` — Import execution results and generate `defects.md`
- `sa-qa verify` — Run 0-Token traceability & schema verification
