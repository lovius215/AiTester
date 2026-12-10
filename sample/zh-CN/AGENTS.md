# @loviusc/sa-qa QA 协作规范入口

- **锁定语言**：`zh-CN` (简体中文 (zh-CN))
- **负责模式**：单一 QA 负责人工作区
- **上游 sa-spec 目录**：`../upstream-spec/zh-CN`

## 动态规范加载（工作区不保留 skills/ 与 rules/ 文件夹）
所有完整测试规范与模板均内置于 `sa-qa` CLI 中。执行任务前请先运行：
- `sa-qa instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json`
- `sa-qa rules [name|all] --list`
- `sa-qa templates [name] --lang zh-CN`

## 核心铁律
1. **上游目录防呆**：执行 `qap`、`qag`、`qad`、`verify` 前必须先校验 `.sa-qa.json` 中的 `specDir`；若目录丢失或无效，**立即安全停止**并重新询问用户输入新路径。
2. **案例库与轮次隔离**：`qa:gen`（`qag`）仅能更新 `qa/test-cases/`，严禁覆盖 `qa/test-runs/` 中既有的人工/AI 测试记录。
3. **防幻觉缺口回报**：上游未定义的边界规则写入 `qa/spec-gaps.md`，严禁自行脑补预期结果。
4. **按场景选择导出**：依用户使用场景提供 `html`、`csv`、`pdf`、`md` 导出选项。
