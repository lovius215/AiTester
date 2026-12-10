# REQ-001 会员登录与认证 — Test Cases

- **需求编号**: `REQ-001`
- **reqDir**: `REQ-001-user-login`
- **Spec Hash**: `655e4b579d05`
- **hasUi**: `true`
- **用例数**: 6

| TC-ID | 分类 | 回归标记 | 风险 | 标题 | 执行模式 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ001-UI-001 | UI | - | P2 | 会员登录与认证 - 验证前端界面组件、表单防呆与错误状态显示 | ui-browser |
| TC-REQ001-BIZ-001 | BIZ | REG (REQ-002) | P0 | 验证核心业务逻辑与 API / DB 契约一致性 (正确账号密码登录返回 HTTP 200 与 accessToken) | api |
| TC-REQ001-BIZ-002 | BIZ | REG (REQ-002) | P0 | 验证核心业务逻辑与 API / DB 契约一致性 (错误密码连续 5 次锁定账号 15 分钟并返回 HTTP 423) | api |
| TC-REQ001-FLOW-001 | FLOW | REG (REQ-002) | P1 | 会员登录与认证 - 验证端到端主流程与状态流转顺序 | ui-browser |
| TC-REQ001-EDGE-001 | EDGE | - | P1 | 会员登录与认证 - 验证边界值、空值、超长字符与重复提交幂等性 | api |
| TC-REQ001-PERM-001 | PERM | - | P0 | 会员登录与认证 - 验证未登录访问、跨角色越权 (IDOR) 与敏感数据保护 | api |

---

## TC-REQ001-UI-001: 会员登录与认证 - 验证前端界面组件、表单防呆与错误状态显示
- **reqId**: REQ-001
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P2
- **riskReason**: 核心功能流程与 API/DB 数据正确性验证
- **sourceRef**: `REQ-001-user-login/uml/wireframe.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 已部署对应前端版本并可打开目标页面
- **steps**:
  - 1. 检查界面字段与按钮是否符合 wireframe.puml
  - 2. 未填必填字段直接提交
  - 3. 触发错误状态检查提示文案
- **expectedResult**: 界面元素完整、必填拦截生效且错误提示与规格一致

## TC-REQ001-BIZ-001: 验证核心业务逻辑与 API / DB 契约一致性 (正确账号密码登录返回 HTTP 200 与 accessToken)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 核心功能流程与 API/DB 数据正确性验证; 与既有需求共享 API/DB 关联，需回归验证 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 数据库已初始化且目标测试数据已准备 (users)
- **steps**:
  - 1. 准备合法请求数据调用对应 API
  - 2. 检查 HTTP 状态码与 Payload
  - 3. 检查数据库写入结果
  - Target: /api/v1/auth/login
- **expectedResult**: 正确账号密码登录返回 HTTP 200 与 accessToken

## TC-REQ001-BIZ-002: 验证核心业务逻辑与 API / DB 契约一致性 (错误密码连续 5 次锁定账号 15 分钟并返回 HTTP 423)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 核心功能流程与 API/DB 数据正确性验证; 与既有需求共享 API/DB 关联，需回归验证 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 数据库已初始化且目标测试数据已准备 (users)
- **steps**:
  - 1. 准备合法请求数据调用对应 API
  - 2. 检查 HTTP 状态码与 Payload
  - 3. 检查数据库写入结果
  - Target: /api/v1/auth/login
- **expectedResult**: 错误密码连续 5 次锁定账号 15 分钟并返回 HTTP 423

## TC-REQ001-FLOW-001: 会员登录与认证 - 验证端到端主流程与状态流转顺序
- **reqId**: REQ-001
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P1
- **riskReason**: 与既有需求共享 API/DB 关联，需回归验证
- **sourceRef**: `REQ-001-user-login/uml/sequence.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 已具备前置角色账号与初始状态数据
- **steps**:
  - 1. 按 UML 时序/状态图依次执行主流程
  - 2. 尝试非法状态流转
- **expectedResult**: 主流程成功完成，非法状态流转被安全拦截

## TC-REQ001-EDGE-001: 会员登录与认证 - 验证边界值、空值、超长字符与重复提交幂等性
- **reqId**: REQ-001
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 防范边界输入异常、并发重复写入或服务异常
- **sourceRef**: `REQ-001-user-login/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 目标接口与测试账号可正常访问
- **steps**:
  - 1. 输入空值、超长字符串、特殊符号与 Emoji
  - 2. 短时间内连续重复提交或触发限流
- **expectedResult**: 返回明确 4xx 错误，不产生脏数据或 500 异常

## TC-REQ001-PERM-001: 会员登录与认证 - 验证未登录访问、跨角色越权 (IDOR) 与敏感数据保护
- **reqId**: REQ-001
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 涉及身份认证、角色权限或账号安全规则
- **sourceRef**: `REQ-001-user-login/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 准备未登录、普通角色、停用账号与跨账号数据
- **steps**:
  - 1. 未携带凭证访问受保护接口
  - 2. 尝试越权访问或使用停用账号操作
  - 3. 检查响应与日志
- **expectedResult**: 未认证返回 401、越权/停用返回 403，密码与 Secret 不泄露
