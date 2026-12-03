# 未來 AI 自動實測安全護欄 (AI Execution Guardrails - Stage 2~3)

1. **環境白名單鎖定**：未來啟用 `qa:exec` (`qae`) 時，AI Agent 僅能呼叫設定檔明確允許之測試環境 URL，嚴禁對 Production 環境執行寫入或邊緣壓力測試。
2. **執行者身份透明**：所有由 AI 實測回寫的紀錄必須標記 `executorType: "ai"`，並附上實際請求/回應或截圖佐證路徑。
3. **高風險人工覆核**：所有 `P0 Critical` 案例維持 `humanVerified` 人工覆核門檻，AI 不得單方面核准上線放行。
4. **腳本優先原則**：能轉譯為確定性 `node:test` API 測試或 Playwright E2E 腳本的案例優先編譯成腳本，減少重複執行 Token 消耗。
