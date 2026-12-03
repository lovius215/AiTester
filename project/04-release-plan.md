# 04. npm 套件組裝與驗收發布計畫

## 產出與發布設定
- **目標輸出路徑**：`.`（當前專案根目錄原地組裝 `@loviusc/sa-qa` 零外部依賴 npm 套件）
- **Node.js 版本需求**：`>= 18.0.0`（Pure CommonJS，零外部執行期依賴）

---

## 1. 目標 npm 套件交付結構

執行 `gts`（`tool:scaffold` / `genaitool pack`）並完成客製化實作後，根目錄將具備以下可發布結構：

```text
.
├── package.json                  # @loviusc/sa-qa, bin: { "sa-qa": "./bin/sa-qa.js" }
├── bin/
│   └── sa-qa.js                  # CLI 入口點
├── src/
│   ├── cli.js                    # 指令路由（init, upgrade, export, sync, diff, verify, status, doctor, commit, instructions, rules, templates）
│   ├── config.js                 # .sa-qa.json 讀寫與單人負責設定管理
│   ├── spec-bridge.js            # 上游 sa-spec 目錄驗證、遺失重詢、REQ-* 解析與 specHash 計算
│   ├── i18n.js                   # 5 語系字典（zh-TW, zh-CN, en, ja, ko）
│   ├── validator.js              # 0-Token verify（TC-ID 唯一、sourceRef 真實性、無佔位符、run.json Schema）
│   ├── exporter.js               # 依場景匯出互動 HTML 測試板 / UTF-8 BOM CSV / A4 PDF / Markdown
│   ├── sync.js                   # 結果 JSON/CSV 匯入回寫 run.json、checklist.md 與 defects.md
│   ├── diff.js                   # 上游規格異動偵測（STALE / UNCOVERED / DEPRECATED）
│   ├── instructions.js           # 內建完整規範與規則動態輸出（比照 sa-spec）
│   └── git.js                    # 安全 Git commit / push（衝突保護、pre-commit 護欄）
├── templates/
│   ├── AGENTS.md                 # 工作區精簡入口模板（5 語系渲染，不含實體 skills/rules）
│   ├── rules/                    # 套件內建規則（由 sa-qa rules 動態讀取）
│   └── qa/                       # 5 語系測試案例、輪次清單、HTML 測試板與缺陷報告模板
├── scripts/
│   ├── install.sh / .bat
│   ├── update.sh / .bat
│   └── uninstall.sh / .bat
├── .github/workflows/
│   └── publish.yml               # Node test + verify + npm publish 自動化流程
├── readme.md                     # 5 語系導覽主入口
├── README.{zh-TW,zh-CN,en,ja,ko}.md
└── test/
    └── cli.test.js               # node:test 單元與整合測試（以真實 sa-spec 範例驗證）
```

---

## 2. 實作與發布里程碑

1. **階段 1（`gta`，目前階段）**：完成 `project/01-spec.md` ~ `04-release-plan.md` 規格起草並通過 `genaitool verify`，交由使用者確認定位、流程與欄位。
2. **階段 2（`gts` 腳手架組裝）**：呼叫 `genaitool pack` 原地組裝標準 npm 套件骨架與 5 語系 README。
3. **階段 3（核心領域模組實作）**：
   - 實作 `init` 互動流程（詢問 5 語系、詢問 `sa-spec` 目錄、詢問預設匯出選項）。
   - 實作 `spec-bridge.js` 上游目錄遺失防呆與重詢流程。
   - 實作 5 語系 `instructions` / `rules` / `templates` 內建動態載入機制。
   - 實作 `exporter.js`（離線單檔互動 HTML 測試板、UTF-8 BOM CSV、0-Token A4 PDF、Markdown）與 `sync.js` 回寫引擎。
   - 實作 `diff.js` 規格 Hash 比對與 `validator.js` 0-Token `verify`。
4. **階段 4（端到端驗證與整合測試）**：
   - 使用真實的 `/Users/lovius/git/sa-spec/examples/basic-login` 作為上游 `specDir` 執行隔離測試。
   - 測試路徑遺失時的安全停止與重新詢問邏輯。
   - 驗證 `html` / `csv` / `pdf` / `md` 四種匯出與 `sync` 回寫完整閉環。
5. **階段 5（`gtc` 歸檔與發布）**：通過所有測試後執行 `genaitool commit` 歸檔，推上 GitHub Tag 觸發 `.github/workflows/publish.yml` 或手動 `npm publish --access public`。

---

## 3. 驗收檢查表（雙軌驗證清單）

### 程式上的驗證（Technical / Code Verification）
- [ ] 本設計專案通過 0-Token `genaitool verify` 檢查（無 `{{...}}` 佔位符與失效引用）
- [ ] 執行 `genaitool build` / `genaitool pack` 原地組裝完整可發布的 npm 套件結構
- [ ] `npm run check` 與 `node --test test/*.test.js` 全數通過（涵蓋 `init`、`specDir` 遺失阻擋、`export` 4 種格式、`sync`、`diff`、`verify`）
- [ ] `npm pack --dry-run` 確認打包檔案清單完整且無敏感資訊或工作區暫存檔外洩
- [ ] 驗證 `sa-qa init` 建立之使用者工作區乾淨（不含 `skills/` 與 `rules/` 資料夾，僅存 `.sa-qa.json`、`AGENTS.md`、`readme.md`、`qa/`）

### 業務邏輯上的驗證（Business Logic Verification）
- [ ] `init` 後確實詢問並驗證上游 `sa-spec` 目錄；目錄被移除或改名後能安全停止並重新詢問
- [ ] 測試案例明確區分 `UI`、`BIZ`、`FLOW`、`EDGE`、`PERM` 五大類及 `REG` 回歸標記，且純後端 `--no-ui` 自動略過 `UI`
- [ ] 重產 `qa/test-cases/` 時完整保留既有 `qa/test-runs/` 測試者、測試時間、狀態與缺陷紀錄
- [ ] 匯出格式為可選選項（`html` / `csv` / `pdf` / `md`），HTML 測試板可離線勾選並匯出 JSON 回寫 `qa:sync`
- [ ] 5 語系（`zh-TW`、`zh-CN`、`en`、`ja`、`ko`）README、CLI 提示、內建範本與匯出介面標頭完整一致且無語系混雜
- [ ] 準備透過 GitHub Actions (`.github/workflows/publish.yml`) 或 `npm publish --access public` 發布至 npm
