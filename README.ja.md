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

## 1. クイックスタート

```bash
npm install -g @loviusc/sa-qa
mkdir my-qa && cd my-qa
sa-qa init --lang ja --spec-dir ../my-spec --format html
```

引数なしで `sa-qa init` を実行すると、以下を対話形式で確認します：
1. 固定言語（`zh-TW` / `zh-CN` / `en` / `ja` / `ko`）
2. 上流 `sa-spec` ディレクトリパス（即座に妥当性を検証）
3. 既定のエクスポート形式（`html` / `csv` / `pdf` / `md`）

## 2. 上流パス欠落ガードレールと単一担当者モデル
- 設定は `.sa-qa.json` に一元管理されます。
- `qap` / `qag` / `qad` / `gen` / `diff` / `verify` 実行前に `specDir` を検証し、ディレクトリが移動・削除された場合は**安全に停止して再入力を求めます**。
- 規範とテンプレートは CLI 内蔵（`sa-qa instructions` / `rules` / `templates`）のため、ワークスペースに `skills/` や `rules/` は作成されません。

## 3. ケースライブラリとテストラン分離・シーン別出力
- **ケースライブラリ** (`qa/test-cases/`)：`TC-ID`、`sourceRef`、`specHash`、リスク（`P0`〜`P3`）を管理。
- **テストラン** (`qa/test-runs/RUN-xxx/`)：`run.json`（5 状態：`Pending` / `Pass` / `Fail` / `Blocked` / `N/A`）、`checklist.md`、`defects.md` を独立保持。
- **シーン別出力と再テスト**：`sa-qa run <label>` は既定形式で自動出力（`--no-export` で無効化）；`sa-qa run <label> --from-failed latest` で前回の Fail/Blocked のみ再テストラン作成；`sa-qa sync latest --from <results.json|csv>` で結果同期；`sa-qa gen` は `--force` 指定時のみ既存ケースを上書き。

## 4. AI チャットコマンド
`qai` (`qa:init`) → `qap` (`qa:plan`) → `qag` (`qa:gen`) → `qar` (`qa:run`) → `qas` (`qa:sync`) → `qad` (`qa:diff`) → `qac` (`qa:commit`)（将来拡張用 `qae` / `qa:exec` 予約済み）。

## 5. ワークフロー図

![@loviusc/sa-qa エンドツーエンド QA ワークフロー（日本語）](https://raw.githubusercontent.com/lovius215/AiTester/master/docs/workflow.ja.svg)

```text
sa-spec ─▶ qai / init (言語固定 + specDir 検証) ─▶ qap (範囲計画 + spec-gaps.md) ─▶ qag / gen (5分類 + REG)
  ─▶ qar / run (独立ラン + HTML/CSV/PDF/MD) ─▶ 手動/AI 実施 ─▶ qas / sync (run.json + defects.md) ─▶ --from-failed 再テスト ─▶ qac / commit
```

## 6. 実践例（`REQ-001` ユーザーログイン）

```bash
# 1. 初期化して上流 sa-spec を紐付け
mkdir my-qa && cd my-qa
sa-qa init --lang ja --spec-dir ../my-spec --format html

# 2. UI / BIZ / FLOW / EDGE / PERM ケース生成と 0-Token 検証
sa-qa gen --all
sa-qa verify

# 3. P0/P1 テストランを作成（オフライン対話型 HTML ボードを自動出力）
sa-qa run v1.0-sit --risk P0,P1 --env Staging --build v1.0.0 --tester Alice

# 4. ブラウザから出力した JSON を取り込み defects.md を自動生成
sa-qa sync latest --from RUN-20261203-v1-0-sit-results.json

# 5. 修正後、Fail/Blocked のみを抽出して再テストランを作成し記録
sa-qa run v1.0-retest --from-failed latest --tester Alice
sa-qa verify && sa-qa commit -m "test(REQ-001): v1.0 SIT および再テスト完了"
```

## License
MIT
