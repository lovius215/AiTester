# @loviusc/sa-qa QA 協作規範入口

- **鎖定語言**：`zh-TW` (繁體中文 (zh-TW))
- **負責模式**：單一 QA 負責人工作區
- **上游 sa-spec 目錄**：`../upstream-spec/zh-TW`

## 動態規範載入（工作區不保留 skills/ 與 rules/ 資料夾）
所有完整測試規範與範本皆內建於 `sa-qa` CLI 中。執行任務前請先呼叫：
- `sa-qa instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json`
- `sa-qa rules [name|all] --list`
- `sa-qa templates [name] --lang zh-TW`

## 核心鐵律
1. **上游目錄防呆**：執行 `qap`、`qag`、`qad`、`verify` 前必須先檢核 `.sa-qa.json` 中的 `specDir`；若目錄遺失或失效，**立即安全停止**並重新詢問使用者輸入新路徑。
2. **案例庫與輪次隔離**：`qa:gen`（`qag`）僅能更新 `qa/test-cases/`，嚴禁覆蓋 `qa/test-runs/` 中既有的人工／AI 測試紀錄。
3. **防幻覺缺口回報**：上游未定義的邊界規則寫入 `qa/spec-gaps.md`，嚴禁自行腦補預期結果。
4. **依場景選擇匯出**：依使用者使用場景提供 `html`、`csv`、`pdf`、`md` 匯出選項。
