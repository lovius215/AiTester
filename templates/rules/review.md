# 雙軌審核清單 (Dual-Track QA Review Checklist)

## 程式與結構驗證 (Technical Checklist)
- `.sa-qa.json` 單一負責人設定有效，且 `specDir` 指向存在之 `sa-spec` 目錄。
- 工作區整潔，未於終端使用者目錄建立實體 `skills/` 或 `rules/` 資料夾。
- `sa-qa verify` 通過：無未填 `{{...}}` 佔位符、`TC-ID` 唯一、`sourceRef` 真實存在、`run.json` 狀態合法。

## 業務邏輯驗證 (Business Checklist)
- `UI / BIZ / FLOW / EDGE / PERM` 五分類邊界清楚，純後端需求之 `UI` 已正確標為 `N/A`。
- `qa/test-cases/` 更新未覆蓋任何 `qa/test-runs/` 既有人工/AI 測試紀錄。
- 上游未定義之預期行為已誠實紀錄於 `qa/spec-gaps.md`，未擅自假設。
- 產出內容 100% 符合鎖定語言，技術專有名詞維持原生英文。
