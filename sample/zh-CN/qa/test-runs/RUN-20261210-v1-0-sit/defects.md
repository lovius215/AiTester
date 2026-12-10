# RUN-20261210-v1-0-sit — 失败用例与缺陷汇总 (Defects Report)

- **环境 / 版本**: Staging / v1.0.0
- **Total Fail / Blocked**: 2

## [P0] BUG-101 — TC-REQ001-BIZ-002: 验证核心业务逻辑与 API / DB 契约一致性 (错误密码连续 5 次锁定账号 15 分钟并返回 HTTP 423)
- **状态**: Fail
- **需求编号**: `REQ-001`
- **来源追溯**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **测试者**: Alice (human) | **测试时间**: 2026-12-10T10:05:00.000Z
- **预期结果**: 错误密码连续 5 次锁定账号 15 分钟并返回 HTTP 423
- **实际结果**: 错误密码返回 HTTP 500 而非 423

## [P1] BUG-102 — TC-REQ001-FLOW-001: 会员登录与认证 - 验证端到端主流程与状态流转顺序
- **状态**: Blocked
- **需求编号**: `REQ-001`
- **来源追溯**: `REQ-001-user-login/uml/sequence.puml`
- **测试者**: Alice (human) | **测试时间**: 2026-12-10T10:10:00.000Z
- **预期结果**: 主流程成功完成，非法状态流转被安全拦截
- **实际结果**: Staging 测试账号邮件服务尚未启动
