# 場景匯出與結果同步規則 (Export & Sync Rules)

1. **依場景選用匯出格式**（不強迫單一載體）：
   - `html`：PM / QA 離線單檔互動測試板（支援篩選、自動填寫測試者與時間戳、匯出結果 JSON 回寫）。
   - `csv`：帶 UTF-8 BOM 之 Excel / Google Sheets / Jira 匯入檔。
   - `pdf`：0-Token A4 正式驗收報告（無本機瀏覽器時自動退回可列印 `.printable.html`）。
   - `md`：工程師在 IDE / Git PR 檢視的 Markdown 清單。
2. **5 態執行狀態**：限定 `Pending`、`Pass`、`Fail`、`Blocked`、`N/A`。
3. **缺陷整理**：`sa-qa sync` 回寫後自動依 `Fail` / `Blocked` 案例產出結構化 `defects.md`。
