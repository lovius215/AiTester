# @loviusc/sa-qa QA エージェントガイド

- **固定言語**：`ja` (日本語 (ja))
- **運用体制**：単一 QA 担当者ワークスペース
- **上流 sa-spec ディレクトリ**：`../upstream-spec/ja`

## 動的ルール読み込み（skills/ と rules/ フォルダは配置しません）
すべてのテスト規範とテンプレートは `sa-qa` CLI に内蔵されています。タスク実行前に必ず以下を実行してください：
- `sa-qa instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json`
- `sa-qa rules [name|all] --list`
- `sa-qa templates [name] --lang ja`

## 必須ガードレール
1. **上流パス検証**：`qap`・`qag`・`qad`・`verify` の前に `.sa-qa.json` の `specDir` を確認し、見つからない場合は**即座に停止してユーザーに新しいパスを再確認**してください。
2. **ケースとランの分離**：`qa:gen`（`qag`）は `qa/test-cases/` のみを更新し、`qa/test-runs/` の既存記録を上書きしてはなりません。
3. **推測の禁止**：仕様に未定義の動作は `qa/spec-gaps.md` に記録し、期待結果を捏造しないでください。
4. **シナリオ別エクスポート**：利用シーンに応じて `html` / `csv` / `pdf` / `md` を選択して出力します。
