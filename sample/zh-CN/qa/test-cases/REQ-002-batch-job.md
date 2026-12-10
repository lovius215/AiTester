# REQ-002 账号锁定状态清理定时任务 — Test Cases

- **需求编号**: `REQ-002`
- **reqDir**: `REQ-002-batch-job`
- **Spec Hash**: `1c256aa02c1d`
- **hasUi**: `false`
- **用例数**: 5

| TC-ID | 分类 | 回归标记 | 风险 | 标题 | 执行模式 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ002-UI-001 | UI | - | P3 | 账号锁定状态清理定时任务 - 纯后端需求无 UI 界面（自动标注 N/A） | manual |
| TC-REQ002-BIZ-001 | BIZ | REG (REQ-001) | P0 | 验证核心业务逻辑与 API / DB 契约一致性 (每日凌晨自动解锁已超过 15 分钟锁定的账号) | api |
| TC-REQ002-FLOW-001 | FLOW | REG (REQ-001) | P1 | 账号锁定状态清理定时任务 - 验证端到端主流程与状态流转顺序 | api |
| TC-REQ002-EDGE-001 | EDGE | - | P1 | 账号锁定状态清理定时任务 - 验证边界值、空值、超长字符与重复提交幂等性 | api |
| TC-REQ002-PERM-001 | PERM | - | P0 | 账号锁定状态清理定时任务 - 验证未登录访问、跨角色越权 (IDOR) 与敏感数据保护 | api |

---

## TC-REQ002-UI-001: 账号锁定状态清理定时任务 - 纯后端需求无 UI 界面（自动标注 N/A）
- **reqId**: REQ-002
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P3
- **riskReason**: 上游 handoff.md 已标注无 UI 界面需求
- **sourceRef**: `REQ-002-batch-job/handoff.md`
- **executionMode**: manual
- **defaultStatus**: N/A
- **preconditions**: 上游 handoff.md 已标注无 UI 界面需求
- **steps**:
  - 确认本需求无前端页面与 wireframe.puml
- **expectedResult**: UI 测试不适用，标记为 N/A

## TC-REQ002-BIZ-001: 验证核心业务逻辑与 API / DB 契约一致性 (每日凌晨自动解锁已超过 15 分钟锁定的账号)
- **reqId**: REQ-002
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P0
- **riskReason**: 核心功能流程与 API/DB 数据正确性验证; 与既有需求共享 API/DB 关联，需回归验证 (REQ-001)
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 数据库已初始化且目标测试数据已准备 (users)
- **steps**:
  - 1. 准备合法请求数据调用对应 API
  - 2. 检查 HTTP 状态码与 Payload
  - 3. 检查数据库写入结果
- **expectedResult**: 每日凌晨自动解锁已超过 15 分钟锁定的账号

## TC-REQ002-FLOW-001: 账号锁定状态清理定时任务 - 验证端到端主流程与状态流转顺序
- **reqId**: REQ-002
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P1
- **riskReason**: 与既有需求共享 API/DB 关联，需回归验证
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 已具备前置角色账号与初始状态数据
- **steps**:
  - 1. 按 UML 时序/状态图依次执行主流程
  - 2. 尝试非法状态流转
- **expectedResult**: 主流程成功完成，非法状态流转被安全拦截

## TC-REQ002-EDGE-001: 账号锁定状态清理定时任务 - 验证边界值、空值、超长字符与重复提交幂等性
- **reqId**: REQ-002
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 防范边界输入异常、并发重复写入或服务异常
- **sourceRef**: `REQ-002-batch-job/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 目标接口与测试账号可正常访问
- **steps**:
  - 1. 输入空值、超长字符串、特殊符号与 Emoji
  - 2. 短时间内连续重复提交或触发限流
- **expectedResult**: 返回明确 4xx 错误，不产生脏数据或 500 异常

## TC-REQ002-PERM-001: 账号锁定状态清理定时任务 - 验证未登录访问、跨角色越权 (IDOR) 与敏感数据保护
- **reqId**: REQ-002
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 涉及身份认证、角色权限或账号安全规则
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 准备未登录、普通角色、停用账号与跨账号数据
- **steps**:
  - 1. 未携带凭证访问受保护接口
  - 2. 尝试越权访问或使用停用账号操作
  - 3. 检查响应与日志
- **expectedResult**: 未认证返回 401、越权/停用返回 403，密码与 Secret 不泄露
