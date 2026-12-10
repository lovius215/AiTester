# @loviusc/sa-qa (`sa-qa`) — 日本語ガイド

[![npm version](https://img.shields.io/npm/v/@loviusc/sa-qa.svg)](https://www.npmjs.com/package/@loviusc/sa-qa)
[![Companion: @loviusc/sa-spec](https://img.shields.io/npm/v/@loviusc/sa-spec.svg?label=sa-spec)](https://www.npmjs.com/package/@loviusc/sa-spec)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

> 姉妹パッケージ [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) と連携するゼロ依存の QA テスト設計・手動受け入れテスト CLI ワークベンチです。5 分類（`UI` / `BIZ` / `FLOW` / `EDGE` / `PERM` + `REG` 回帰）のテストケースを生成し、利用シーンに応じてオフライン対話型 HTML、CSV、PDF、Markdown へ出力できます。
>
> 🔗 **連携ワークフロー**: [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec)（システム分析・仕様作成） → 開発実装 → **`@loviusc/sa-qa`**（テスト設計・受け入れ検証）

<p align="center">
  <b>🌐 Languages:</b>
  <a href="./README.zh-TW.md"><b>繁體中文</b></a> |
  <a href="./README.zh-CN.md"><b>简体中文</b></a> |
  <a href="./README.en.md"><b>English</b></a> |
  <a href="./README.ja.md"><b>日本語</b></a> |
  <a href="./README.ko.md"><b>한국어</b></a>
</p>

---

## 1. クイックスタートと前提条件

### 上流 `sa-spec` ディレクトリの要件
`sa-qa` は上流の [`@loviusc/sa-spec`](https://www.npmjs.com/package/@loviusc/sa-spec) ディレクトリ（ルートまたは `project/`）を参照し、最低限以下の構成を読み込みます：
```text
my-spec/
└── project/
    ├── index.md
    ├── system-spec.md
    └── REQ-001-user-login/
        ├── srs.md            # 要件仕様・受入条件
        ├── openapi.yaml      # API 契約（任意：BIZ/EDGE・REG 検出に使用）
        ├── db-schema.md      # テーブル定義（任意：共有テーブル REG 検出に使用）
        ├── handoff.md        # 引継書（「UI なし」記載時は自動で UI を N/A 化）
        └── uml/*.puml        # wireframe.puml / sequence.puml など
```
> 💡 **まだ `sa-spec` プロジェクトがない場合**：本リポジトリ内の [`./sample/upstream-spec/ja`](./sample/upstream-spec/ja) を `--spec-dir` に指定すれば、すぐ全フローを試せます。

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang ja --spec-dir ../my-spec --format html
```

引数なしで `sa-qa init` を実行すると、以下を対話形式で確認します：
1. 固定言語（`zh-TW` / `zh-CN` / `en` / `ja` / `ko`）
2. 上流 `sa-spec` ディレクトリパス（即座に妥当性を検証）
3. 既定のエクスポート形式（`html` / `csv` / `pdf` / `md`）

### 初期化後の QA ワークスペース構成
```text
my-qa/
├── .sa-qa.json               # 単一担当者設定（言語・specDir・defaultExport）
├── AGENTS.md                 # AI エージェント連携入口（動的ルール読み込みを案内）
├── readme.md                 # ワークスペースクイックガイド
└── qa/
    ├── index.md              # 自動更新されるテストカバレッジ・実行一覧
    ├── spec-gaps.md          # 上流仕様の未定義・矛盾点記録（推測禁止）
    ├── test-cases/           # 静的ケースライブラリ（REQ-xxx-*.md、specHash 付き）
    └── test-runs/            # 独立テストラン（gen による上書き禁止）
        └── RUN-YYYYMMDD-<label>/
            ├── run.json      # 実施結果生データ（Pending/Pass/Fail/Blocked/N/A）
            ├── checklist.md  # チェックリスト（Markdown）
            ├── defects.md    # Fail / Blocked 自動集計レポート
            └── exports/      # 出力された .html / .csv / .pdf / .md
```

## 2. 上流パス欠落ガードレールと分離設計
- `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 実行前に `specDir` を検証し、ディレクトリが移動・削除された場合は**安全に停止して再入力を求めます**。
- 規範とテンプレートは CLI 内蔵（`sa-qa instructions` / `rules` / `templates`）のため、ワークスペースに `skills/` や `rules/` は作成されません。
- **ケースとテストランの分離**：`qa/test-cases/` を再生成しても `qa/test-runs/` の履歴は一切上書きされません。

## 3. オフライン対話型 HTML テストボード

`sa-qa run` または `sa-qa export --format html` を実行すると、サーバー不要・ログイン不要でブラウザからそのまま使える**単一ファイルのオフライン対話型 HTML テストボード**が出力されます：

![@loviusc/sa-qa オフライン対話型 HTML テストボード（日本語）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/html-board.ja.png)

- **進捗バー・7 つの KPI・リリースブロック警告**：総数、実施進捗、`Pass` / `Fail` / `Blocked` / `N/A`、合格率をリアルタイム表示し、`P0`/`P1` の Fail または Blocked が残ると上部に赤い警告バナーを表示します。
- **ワンクリック実施＆メタデータ自動入力**：上部で担当者と環境／ビルドを入力すると、ステータスボタン押下時にテスター名・人手確認（`humanVerified`）・ISO タイムスタンプを自動記録します（`Pending` に戻すと日時と確認フラグをクリア）。
- **多軸フィルター＆コンパクト表示**：分類、リスク、ステータス、キーワード検索、**未実施のみ (Pending)**、**コンパクト表示**（手順を折りたたみ、タイトルクリックで個別展開）に対応。
- **ワンクリック Bug Markdown コピー**：`Fail` / `Blocked` 時に「Bug Markdown をコピー」ボタンが表示され、再現手順・期待結果・実績・参照元を Jira / GitHub Issues 向けにコピーできます。
- **安全な `localStorage` 自動保存＆ボード内出力**：ブラウザに下書きを自動保存（`baseUpdatedAt` 比較で新しい同期結果を古い下書きで上書きしない設計）。ボード上から **結果 JSON 出力**（`sa-qa sync` / `--merge` 用）、**CSV 出力 (Excel)**、**印刷／PDF 保存**（CLI の `--format pdf` は Chrome/Edge 不在時に `.printable.html` へ自動フォールバック）が可能です。

## 4. AI チャットコマンドと CLI の使い分け

- **AI エディタでの使い方**：`AGENTS.md` 対応ツール（Cursor / Claude Code / Codex / Antigravity）で `my-qa/` を開き、チャット欄に `qap REQ-001` や `qag REQ-001` と入力します。AI が `sa-qa instructions` を自動呼び出しして規範を読み込みます。
- **CLI と AI の役割**：ターミナルの `sa-qa gen` は 0-Token で高速にケース骨格を生成し、AI チャット（`qap → qag`）を併用すると `openapi.yaml` や `uml/*.puml` を読み解いて具体的な手順・境界テストを肉付けし、不明点を `qa/spec-gaps.md` に記録します。

| AI チャットコマンド | 短縮 | 用途 |
| :--- | :--- | :--- |
| `qa:init` | `qai` | 5 言語固定、`sa-spec` 紐付け、既定出力形式の設定 |
| `qa:plan` | `qap` | `REQ-xxx` のリスク・回帰範囲を計画し `qa/spec-gaps.md` へ記録 |
| `qa:gen` | `qag` | `qa/test-cases/REQ-xxx-*.md` を生成・拡充し `verify` を実行 |
| `qa:run` | `qar` | 独立テストランを作成し `html` / `csv` / `pdf` / `md` で出力 |
| `qa:sync` | `qas` | JSON / CSV の結果を取り込み `run.json` と `defects.md` を更新 |
| `qa:diff` | `qad` | 上流 `sa-spec` の変更・`_deprecated/` 移動を検知 (`STALE`/`UNCOVERED`/`DEPRECATED`) |
| `qa:commit` | `qac` | `verify` 合格後に `qa/index.md` を更新し安全に Git commit / push |
| *(予約)* `qa:exec` | `qae` | 将来の Stage 2〜3 用：API / Playwright 自動テスト実行連携 |

## 5. ワークフロー図

![@loviusc/sa-qa エンドツーエンド QA ワークフロー（日本語）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.ja.svg)

```text
sa-spec ─▶ qai / init (言語固定 + specDir 検証) ─▶ qap (範囲計画 + spec-gaps.md) ─▶ qag / gen (5分類 + REG)
  ─▶ qar / run (独立ラン + HTML/CSV/PDF/MD) ─▶ HTML ボード実施 / CSV編集 ─▶ qas / sync [--merge] (run.json + defects.md) ─▶ --from-failed 再テスト ─▶ qac / commit
```

## 6. 完全実践例（`REQ-001` ログイン + `REQ-002` バッチ処理）

```bash
# Step 1. 初期化して上流 sa-spec を紐付け
mkdir my-qa && cd my-qa
sa-qa init --lang ja --spec-dir ../my-spec --format html
# 🔗 上流 sa-spec ディレクトリを紐付けました: ../my-spec（要件数: 2、言語: ja）

# Step 2. UI / BIZ / FLOW / EDGE / PERM (+ REG) ケース生成と厳格検証（UI なしは自動で N/A）
sa-qa gen --all
sa-qa verify --strict

# Step 3. SIT テストラン（全形式出力）と P0/P1 スモークテスト用 HTML を生成
sa-qa run v1.0-sit --env Staging --build v1.0.0 --format all
sa-qa export latest --format html --risk P0,P1 --output qa/exports/p0-p1-smoke.html

# Step 4. HTML ボードで実施して JSON を出力（または Excel で .csv を編集）
# Step 5. 結果を同期（defects.md 自動生成）、チーム合流時は --merge で安全マージし再出力
sa-qa sync latest --from ~/Downloads/RUN-20261210-v1-0-sit-results.json
sa-qa sync latest --from ~/Downloads/teammate-results.json --merge
sa-qa export latest --format all

# Step 6. 修正後 Fail/Blocked のみ再テストランを作成し、差分・環境確認後にコミット
sa-qa run v1.0-retest --from-failed latest --env Staging --build v1.0.1 --format html
sa-qa diff && sa-qa status && sa-qa doctor
sa-qa verify && sa-qa commit -m "test(REQ-001): v1.0 SIT および再テスト完了"
```

## 7. 5 言語の実行済みサンプル (`sample/`)

全コマンドを 5 言語で実行した成果物（テストケース、対話型 HTML ボード、`defects.md`、`cli-simulation.log`）をそのまま閲覧できます：
- [sample/README.md — 全言語サンプル一覧](./sample/README.md)
- 各言語ワークスペース：[繁體中文 (`zh-TW`)](./sample/zh-TW/) | [简体中文 (`zh-CN`)](./sample/zh-CN/) | [English (`en`)](./sample/en/) | [日本語 (`ja`)](./sample/ja/) | [한국어 (`ko`)](./sample/ko/)

## 8. インストール・アンインストールスクリプト

- macOS / Linux：`./scripts/install.sh`、`./scripts/install.sh --local`、`./scripts/update.sh`、`./scripts/uninstall.sh`
- Windows：`scripts\install.bat`、`scripts\install.bat --local`、`scripts\update.bat`、`scripts\uninstall.bat`

## License
MIT
