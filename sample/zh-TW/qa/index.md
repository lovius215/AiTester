# QA 測試覆蓋與輪次總覽

- **Tool**: `@loviusc/sa-qa` v0.1.2
- **Language**: `zh-TW`
- **Upstream `sa-spec`**: `../upstream-spec/zh-TW`

## 測試案例庫 (Test Cases)

| 需求編號 | 標題 | 案例數 | Spec Hash | File |
| :--- | :--- | :---: | :--- | :--- |
| REQ-001 | 會員登入與認證 | 6 | `3712c14ac452` | [REQ-001-user-login.md](./test-cases/REQ-001-user-login.md) |
| REQ-002 | 帳號鎖定狀態清理排程 | 5 | `e941d7b17984` | [REQ-002-batch-job.md](./test-cases/REQ-002-batch-job.md) |

## 測試執行輪次 (Test Runs)

| 輪次編號 | 環境 / 版本 | 案例數 | 通過率 | Checklist |
| :--- | :--- | :---: | :---: | :--- |
| RUN-20261210-v1-0-sit | Staging / v1.0.0 | 11 | 20% | [checklist.md](./test-runs/RUN-20261210-v1-0-sit/checklist.md) |
| RUN-20261210-v1-0-retest | Staging / v1.0.1 | 2 | 0% | [checklist.md](./test-runs/RUN-20261210-v1-0-retest/checklist.md) |
