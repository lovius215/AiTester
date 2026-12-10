# REQ-001 会員ログイン・認証 — Test Cases

- **要件ID**: `REQ-001`
- **reqDir**: `REQ-001-user-login`
- **Spec Hash**: `47a702bb41c0`
- **hasUi**: `true`
- **件数**: 6

| TC-ID | 分類 | 回帰 | リスク | タイトル | 実行モード |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REQ001-UI-001 | UI | - | P2 | 会員ログイン・認証 - UI コンポーネント、必須チェック、エラー状態表示の検証 | ui-browser |
| TC-REQ001-BIZ-001 | BIZ | REG (REQ-002) | P0 | コアビジネスロジックと API / DB 契約整合性の検証 (正しい認証情報で HTTP 200 と accessToken を返却する) | api |
| TC-REQ001-BIZ-002 | BIZ | REG (REQ-002) | P0 | コアビジネスロジックと API / DB 契約整合性の検証 (パスワードを5回連続で誤ると15分間ロックし HTTP 423 を返却する) | api |
| TC-REQ001-FLOW-001 | FLOW | REG (REQ-002) | P1 | 会員ログイン・認証 - E2E メインフローと状態遷移順序の検証 | ui-browser |
| TC-REQ001-EDGE-001 | EDGE | - | P1 | 会員ログイン・認証 - 境界値、空値、長大文字列、重複送信の冪等性検証 | api |
| TC-REQ001-PERM-001 | PERM | - | P0 | 会員ログイン・認証 - 未認証アクセス、IDOR 越権、無効アカウント及び機密情報保護の検証 | api |

---

## TC-REQ001-UI-001: 会員ログイン・認証 - UI コンポーネント、必須チェック、エラー状態表示の検証
- **reqId**: REQ-001
- **category**: UI
- **isRegression**: false
- **impactScope**: -
- **risk**: P2
- **riskReason**: 主要受け入れ基準と API/DB 契約の整合性検証
- **sourceRef**: `REQ-001-user-login/uml/wireframe.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 対象フロントエンド環境がデプロイ済みであること
- **steps**:
  - 1. 項目とボタンが wireframe.puml と一致するか確認
  - 2. 必須項目未入力で送信
  - 3. エラー・ローディング状態を確認
- **expectedResult**: 全要素が正しく表示され、バリデーションとエラー文言が仕様通りである

## TC-REQ001-BIZ-001: コアビジネスロジックと API / DB 契約整合性の検証 (正しい認証情報で HTTP 200 と accessToken を返却する)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 主要受け入れ基準と API/DB 契約の整合性検証; 他要件と API/DB を共有するため回帰テストが必要 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: DB に基準テストデータが準備されていること (users)
- **steps**:
  - 1. 正常なリクエストを送信
  - 2. HTTP ステータスとレスポンススキーマを確認
  - 3. DB 更新結果を確認
  - Target: /api/v1/auth/login
- **expectedResult**: 正しい認証情報で HTTP 200 と accessToken を返却する

## TC-REQ001-BIZ-002: コアビジネスロジックと API / DB 契約整合性の検証 (パスワードを5回連続で誤ると15分間ロックし HTTP 423 を返却する)
- **reqId**: REQ-001
- **category**: BIZ
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P0
- **riskReason**: 主要受け入れ基準と API/DB 契約の整合性検証; 他要件と API/DB を共有するため回帰テストが必要 (REQ-002)
- **sourceRef**: `REQ-001-user-login/openapi.yaml#/api/v1/auth/login`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: DB に基準テストデータが準備されていること (users)
- **steps**:
  - 1. 正常なリクエストを送信
  - 2. HTTP ステータスとレスポンススキーマを確認
  - 3. DB 更新結果を確認
  - Target: /api/v1/auth/login
- **expectedResult**: パスワードを5回連続で誤ると15分間ロックし HTTP 423 を返却する

## TC-REQ001-FLOW-001: 会員ログイン・認証 - E2E メインフローと状態遷移順序の検証
- **reqId**: REQ-001
- **category**: FLOW
- **isRegression**: true
- **impactScope**: REQ-002
- **risk**: P1
- **riskReason**: 他要件と API/DB を共有するため回帰テストが必要
- **sourceRef**: `REQ-001-user-login/uml/sequence.puml`
- **executionMode**: ui-browser
- **defaultStatus**: Pending
- **preconditions**: 必要なロールアカウントと初期状態データが準備されていること
- **steps**:
  - 1. UML に沿って正常フローを実行
  - 2. 不正な状態遷移や中断リトライを試行
- **expectedResult**: 正常フローが完了し、不正な状態遷移が安全に拒否される

## TC-REQ001-EDGE-001: 会員ログイン・認証 - 境界値、空値、長大文字列、重複送信の冪等性検証
- **reqId**: REQ-001
- **category**: EDGE
- **isRegression**: false
- **impactScope**: -
- **risk**: P1
- **riskReason**: 異常入力・競合・レート制限による障害防止
- **sourceRef**: `REQ-001-user-login/db-schema.md#users`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 対象エンドポイントが利用可能であること
- **steps**:
  - 1. 空文字・最大長超過・特殊記号・絵文字を入力
  - 2. 短時間の連続送信およびレート制限を検証
- **expectedResult**: 4xx エラーが適切に返却され、500 エラーや不正データが発生しない

## TC-REQ001-PERM-001: 会員ログイン・認証 - 未認証アクセス、IDOR 越権、無効アカウント及び機密情報保護の検証
- **reqId**: REQ-001
- **category**: PERM
- **isRegression**: false
- **impactScope**: -
- **risk**: P0
- **riskReason**: 認証・認可およびセキュリティ境界に関わる高リスク領域
- **sourceRef**: `REQ-001-user-login/srs.md`
- **executionMode**: api
- **defaultStatus**: Pending
- **preconditions**: 未認証・一般ユーザー・無効アカウント・他ユーザーIDを準備
- **steps**:
  - 1. 認証なしで保護 API を呼出
  - 2. 他ユーザーデータ変更 (IDOR) や無効アカウント操作を試行
  - 3. レスポンスとログを確認
- **expectedResult**: 401/403 が適切に返却され、パスワードや Secret が漏洩しない
