# REQ-002 ロック状態解除バッチ処理 — Test Cases

- **要件ID**: `REQ-002`
- **reqDir**: `REQ-002-batch-job`
- **Spec Hash**: `40072f4fd456`
- **hasUi**: `false`
- **件数**: 5

| TC-ID | 分類 | 回帰 | リスク | タイトル | 実行モード |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ002-UI-001 | UI | - | P3 | ロック状態解除バッチ処理 - バックエンド専用要件のため UI なし（N/A 自動マーク） | manual |
| TC-REQ002-BIZ-001 | BIZ | REG (REQ-001) | P0 | コアビジネスロジックと API / DB 契約整合性の検証 (毎日深夜に15分経過したアカウントロックを自動解除する) | api |
| TC-REQ002-FLOW-001 | FLOW | REG (REQ-001) | P1 | ロック状態解除バッチ処理 - E2E メインフローと状態遷移順序の検証 | api |
| TC-REQ002-EDGE-001 | EDGE | - | P1 | ロック状態解除バッチ処理 - 境界値、空値、長大文字列、重複送信の冪等性検証 | api |
| TC-REQ002-PERM-001 | PERM | - | P0 | ロック状態解除バッチ処理 - 未認証アクセス、IDOR 越権、無効アカウント及び機密情報保護の検証 | api |

---

## TC-REQ002-UI-001: ロック状態解除バッチ処理 - バックエンド専用要件のため UI なし（N/A 自動マーク）
- **reqId**: REQ-002
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P3
- **riskReason**: 上流 handoff.md に UI 要件なしと明記されている
- **sourceRef**: `REQ-002-batch-job/handoff.md`
- **executionMode**: manual
- **defaultStatus**: N/A
- **preconditions**: 上流 handoff.md に UI 要件なしと明記されている
- **steps**:
  - フロントエンド画面と wireframe.puml が存在しないことを確認する
- **expectedResult**: UI テスト対象外のため N/A とする

## TC-REQ002-BIZ-001: コアビジネスロジックと API / DB 契約整合性の検証 (毎日深夜に15分経過したアカウントロックを自動解除する)
- **reqId**: REQ-002
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P0
- **riskReason**: 主要受け入れ基準と API/DB 契約の整合性検証; 他要件と API/DB を共有するため回帰テストが必要 (REQ-001)
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: DB に基準テストデータが準備されていること (users)
- **steps**:
  - 1. 正常なリクエストを送信
  - 2. HTTP ステータスとレスポンススキーマを確認
  - 3. DB 更新結果を確認
- **expectedResult**: 毎日深夜に15分経過したアカウントロックを自動解除する

## TC-REQ002-FLOW-001: ロック状態解除バッチ処理 - E2E メインフローと状態遷移順序の検証
- **reqId**: REQ-002
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-001
- **risk**: P1
- **riskReason**: 他要件と API/DB を共有するため回帰テストが必要
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 必要なロールアカウントと初期状態データが準備されていること
- **steps**:
  - 1. UML に沿って正常フローを実行
  - 2. 不正な状態遷移や中断リトライを試行
- **expectedResult**: 正常フローが完了し、不正な状態遷移が安全に拒否される

## TC-REQ002-EDGE-001: ロック状態解除バッチ処理 - 境界値、空値、長大文字列、重複送信の冪等性検証
- **reqId**: REQ-002
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 異常入力・競合・レート制限による障害防止
- **sourceRef**: `REQ-002-batch-job/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 対象エンドポイントが利用可能であること
- **steps**:
  - 1. 空文字・最大長超過・特殊記号・絵文字を入力
  - 2. 短時間の連続送信およびレート制限を検証
- **expectedResult**: 4xx エラーが適切に返却され、500 エラーや不正データが発生しない

## TC-REQ002-PERM-001: ロック状態解除バッチ処理 - 未認証アクセス、IDOR 越権、無効アカウント及び機密情報保護の検証
- **reqId**: REQ-002
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 認証・認可およびセキュリティ境界に関わる高リスク領域
- **sourceRef**: `REQ-002-batch-job/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 未認証・一般ユーザー・無効アカウント・他ユーザーIDを準備
- **steps**:
  - 1. 認証なしで保護 API を呼出
  - 2. 他ユーザーデータ変更 (IDOR) や無効アカウント操作を試行
  - 3. レスポンスとログを確認
- **expectedResult**: 401/403 が適切に返却され、パスワードや Secret が漏洩しない
