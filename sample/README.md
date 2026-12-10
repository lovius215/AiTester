# `@loviusc/sa-qa` 5-Language i18n CLI Simulation Samples

本目錄使用真實 CLI（`node ../bin/sa-qa.js`）依 5 種支援語系完整跑過一次端到端 QA 工作流程，方便直接點開檢視各語系產出的檔案與互動測試板。

![@loviusc/sa-qa 離線互動 HTML 測試板實測預覽（繁體中文）](../docs/html-board.zh-TW.png)

## 目錄結構

```text
sample/
├── upstream-spec/       # 各語系對應的上游 @loviusc/sa-spec 模擬規格（含 REQ-001 UI+API+DB、REQ-002 純後端 --no-ui 觸發 REG、_deprecated）
├── zh-TW/               # 繁體中文 QA 工作區
├── zh-CN/               # 简体中文 QA 工作區
├── en/                  # English QA 工作區
├── ja/                  # 日本語 QA 工作區
└── ko/                  # 한국어 QA 工作區
```

## 每個語系實際執行的完整指令清單

1. `sa-qa templates --list --lang <lang>`
2. `sa-qa init --lang <lang> --spec-dir ../upstream-spec/<lang> --format html`
3. `sa-qa config --format html`
4. `sa-qa instructions plan --with-rules`
5. `sa-qa gen --all`
6. `sa-qa verify --strict`
7. `sa-qa run v1.0-sit --env Staging --build v1.0.0 --format all`
8. `sa-qa export RUN-20261210-v1-0-sit --format html --risk P0,P1 --output qa/exports/p0-p1-smoke.html`
9. `sa-qa sync latest --from sample-results.json`
10. `sa-qa sync latest --from sample-merge-teammate.json --merge`
11. `sa-qa export RUN-20261210-v1-0-sit --format all`
12. `sa-qa run v1.0-retest --from-failed latest --env Staging --build v1.0.1 --format html`
13. `sa-qa diff` & `sa-qa diff --json`
14. `sa-qa status` & `sa-qa doctor` & `sa-qa check`
15. `sa-qa upgrade --dry-run`

> 💡 **關於 `sa-qa commit`**：因本 `sample/` 目錄位於主套件 Git Repository 內，未在子資料夾執行 `git init` 與 `sa-qa commit`。於獨立 QA 專案工作區執行 `sa-qa commit -m "test: update QA results"` 時，會依序檢查衝突標記、執行 `verify`、更新 `qa/index.md` 並建立 Git commit。

---

## 各語系產出檔案快速檢視

| 語系 | 總覽索引 | 互動測試板 (SIT) | 煙霧測試板 (P0/P1) | 失敗缺陷彙整 | 重測輪次 | 完整 CLI 執行紀錄 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `zh-TW` | [qa/index.md](./zh-TW/qa/index.md) | [SIT HTML](./zh-TW/qa/test-runs/RUN-20261210-v1-0-sit/exports/RUN-20261210-v1-0-sit.html) | [P0/P1 HTML](./zh-TW/qa/exports/p0-p1-smoke.html) | [defects.md](./zh-TW/qa/test-runs/RUN-20261210-v1-0-sit/defects.md) | [retest checklist](./zh-TW/qa/test-runs/RUN-20261210-v1-0-retest/checklist.md) | [cli-simulation.log](./zh-TW/cli-simulation.log) |
| `zh-CN` | [qa/index.md](./zh-CN/qa/index.md) | [SIT HTML](./zh-CN/qa/test-runs/RUN-20261210-v1-0-sit/exports/RUN-20261210-v1-0-sit.html) | [P0/P1 HTML](./zh-CN/qa/exports/p0-p1-smoke.html) | [defects.md](./zh-CN/qa/test-runs/RUN-20261210-v1-0-sit/defects.md) | [retest checklist](./zh-CN/qa/test-runs/RUN-20261210-v1-0-retest/checklist.md) | [cli-simulation.log](./zh-CN/cli-simulation.log) |
| `en` | [qa/index.md](./en/qa/index.md) | [SIT HTML](./en/qa/test-runs/RUN-20261210-v1-0-sit/exports/RUN-20261210-v1-0-sit.html) | [P0/P1 HTML](./en/qa/exports/p0-p1-smoke.html) | [defects.md](./en/qa/test-runs/RUN-20261210-v1-0-sit/defects.md) | [retest checklist](./en/qa/test-runs/RUN-20261210-v1-0-retest/checklist.md) | [cli-simulation.log](./en/cli-simulation.log) |
| `ja` | [qa/index.md](./ja/qa/index.md) | [SIT HTML](./ja/qa/test-runs/RUN-20261210-v1-0-sit/exports/RUN-20261210-v1-0-sit.html) | [P0/P1 HTML](./ja/qa/exports/p0-p1-smoke.html) | [defects.md](./ja/qa/test-runs/RUN-20261210-v1-0-sit/defects.md) | [retest checklist](./ja/qa/test-runs/RUN-20261210-v1-0-retest/checklist.md) | [cli-simulation.log](./ja/cli-simulation.log) |
| `ko` | [qa/index.md](./ko/qa/index.md) | [SIT HTML](./ko/qa/test-runs/RUN-20261210-v1-0-sit/exports/RUN-20261210-v1-0-sit.html) | [P0/P1 HTML](./ko/qa/exports/p0-p1-smoke.html) | [defects.md](./ko/qa/test-runs/RUN-20261210-v1-0-sit/defects.md) | [retest checklist](./ko/qa/test-runs/RUN-20261210-v1-0-retest/checklist.md) | [cli-simulation.log](./ko/cli-simulation.log) |
