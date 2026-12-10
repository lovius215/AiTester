# QA 测试覆盖与轮次总览

- **Tool**: `@loviusc/sa-qa` v0.1.2
- **Language**: `zh-CN`
- **Upstream `sa-spec`**: `../upstream-spec/zh-CN`

## 测试用例库 (Test Cases)

| 需求编号 | 标题 | 用例数 | Spec Hash | File |
| :--- | :--- | :---: | :--- | :--- |
| REQ-001 | 会员登录与认证 | 6 | `655e4b579d05` | [REQ-001-user-login.md](./test-cases/REQ-001-user-login.md) |
| REQ-002 | 账号锁定状态清理定时任务 | 5 | `1c256aa02c1d` | [REQ-002-batch-job.md](./test-cases/REQ-002-batch-job.md) |

## 测试执行轮次 (Test Runs)

| 轮次编号 | 环境 / 版本 | 用例数 | 通过率 | Checklist |
| :--- | :--- | :---: | :---: | :--- |
| RUN-20261210-v1-0-sit | Staging / v1.0.0 | 11 | 20% | [checklist.md](./test-runs/RUN-20261210-v1-0-sit/checklist.md) |
| RUN-20261210-v1-0-retest | Staging / v1.0.1 | 2 | 0% | [checklist.md](./test-runs/RUN-20261210-v1-0-retest/checklist.md) |
