'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  TEST_CATEGORIES,
  RISK_LEVELS,
  EXECUTION_MODES,
  ensureDir,
  readConfig,
  formatDateStamp
} = require('./config');
const { getLangPack, t } = require('./i18n');
const {
  ensureValidSpecDir,
  extractEndpointsFromOpenApi,
  extractTablesFromDbSchema
} = require('./spec-bridge');

function sanitizeSlug(input) {
  return String(input || 'run')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'run';
}

function readOptionalFile(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

function extractEndpoints(openapiText) {
  return extractEndpointsFromOpenApi(openapiText);
}

function extractTables(dbText) {
  return extractTablesFromDbSchema(dbText);
}

function extractAcceptanceLines(srsText) {
  const lines = String(srsText || '').split(/\r?\n/);
  const items = [];
  let inAc = false;
  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      inAc = /(驗收條件|验收条件|Acceptance|受入条件|인수 조건)/i.test(line);
      continue;
    }
    if (inAc && /^\s*[-*]\s+/.test(line)) {
      items.push(line.replace(/^\s*[-*]\s+(?:\[[ xX]\]\s*)?/, '').trim());
    }
  }
  return items;
}

function localizedTemplatesForCase(lang) {
  const map = {
    'zh-TW': {
      uiNaTitle: '純後端需求無 UI 畫面（自動標註 N/A）',
      uiNaPre: '上游 handoff.md 已標註無 UI 介面需求',
      uiNaStep: '確認本需求無前端頁面與 wireframe.puml',
      uiNaExp: 'UI 測試不適用，標記為 N/A',
      uiTitle: '驗證前端畫面元件、表單防呆與錯誤狀態顯示',
      uiPre: '已部署對應前端版本並可開啟目標畫面',
      uiStep: '1. 檢視畫面欄位與按鈕是否符合 wireframe.puml\n2. 未填必填欄位直接送出\n3. 觸發錯誤狀態檢視提示文字與 Loading/Empty 狀態',
      uiExp: '畫面元素完整、必填防呆攔截成功且錯誤訊息與規格一致',
      bizTitle: '驗證核心業務邏輯與 API / DB 契約一致性',
      bizPre: '資料庫已初始化且目標測試資料已備妥',
      bizStep: '1. 準備合法請求資料呼叫對應 API 或功能\n2. 檢查 HTTP 回應狀態碼與 JSON Payload\n3. 檢查目標資料表寫入結果',
      bizExp: '回應狀態碼與欄位符合 openapi.yaml，DB 資料寫入正確',
      flowTitle: '驗證端到端主要流程與狀態轉換順序',
      flowPre: '已具備完整前置角色帳號與初始狀態資料',
      flowStep: '1. 依 UML 循序／狀態圖依序執行主要業務步驟\n2. 嘗試非法狀態轉換或中斷後重新操作',
      flowExp: '主要流程順利完成，非法狀態轉換應被系統安全阻擋',
      edgeTitle: '驗證邊界值、空值、超長字串與重複送出冪等性',
      edgePre: '目標端點與測試帳號可正常存取',
      edgeStep: '1. 輸入空值、超長字元、特殊符號與 Emoji 測試邊界檢查\n2. 短時間內連續重複送出請求或觸發頻率限制',
      edgeExp: '系統回傳明確 4xx 驗證／限流錯誤，不產生髒資料或 500 異常',
      permTitle: '驗證未登入存取、跨角色越權 (IDOR) 與敏感資料保護',
      permPre: '備妥未登入、一般角色、停用帳號與跨帳號測試資料',
      permStep: '1. 未帶認證憑證呼叫受保護功能\n2. 使用停用帳號或跨帳號 ID 嘗試存取/修改他人資源\n3. 檢查 API Response 與系統 Log',
      permExp: '未認證回傳 401、停用/越權回傳 403，且密碼與 Secret 不外洩',
      reasonAuth: '涉及身分認證、角色權限或帳號安全規則',
      reasonCore: '核心功能流程與 API/DB 資料正確性驗證',
      reasonEdge: '防範邊界輸入異常、併發重複寫入或服務不穩定',
      reasonReg: '與既有需求共享 API/DB 關聯，需執行回歸驗證'
    },
    'zh-CN': {
      uiNaTitle: '纯后端需求无 UI 界面（自动标注 N/A）',
      uiNaPre: '上游 handoff.md 已标注无 UI 界面需求',
      uiNaStep: '确认本需求无前端页面与 wireframe.puml',
      uiNaExp: 'UI 测试不适用，标记为 N/A',
      uiTitle: '验证前端界面组件、表单防呆与错误状态显示',
      uiPre: '已部署对应前端版本并可打开目标页面',
      uiStep: '1. 检查界面字段与按钮是否符合 wireframe.puml\n2. 未填必填字段直接提交\n3. 触发错误状态检查提示文案',
      uiExp: '界面元素完整、必填拦截生效且错误提示与规格一致',
      bizTitle: '验证核心业务逻辑与 API / DB 契约一致性',
      bizPre: '数据库已初始化且目标测试数据已准备',
      bizStep: '1. 准备合法请求数据调用对应 API\n2. 检查 HTTP 状态码与 Payload\n3. 检查数据库写入结果',
      bizExp: '响应符合 openapi.yaml，数据库写入正确',
      flowTitle: '验证端到端主流程与状态流转顺序',
      flowPre: '已具备前置角色账号与初始状态数据',
      flowStep: '1. 按 UML 时序/状态图依次执行主流程\n2. 尝试非法状态流转',
      flowExp: '主流程成功完成，非法状态流转被安全拦截',
      edgeTitle: '验证边界值、空值、超长字符与重复提交幂等性',
      edgePre: '目标接口与测试账号可正常访问',
      edgeStep: '1. 输入空值、超长字符串、特殊符号与 Emoji\n2. 短时间内连续重复提交或触发限流',
      edgeExp: '返回明确 4xx 错误，不产生脏数据或 500 异常',
      permTitle: '验证未登录访问、跨角色越权 (IDOR) 与敏感数据保护',
      permPre: '准备未登录、普通角色、停用账号与跨账号数据',
      permStep: '1. 未携带凭证访问受保护接口\n2. 尝试越权访问或使用停用账号操作\n3. 检查响应与日志',
      permExp: '未认证返回 401、越权/停用返回 403，密码与 Secret 不泄露',
      reasonAuth: '涉及身份认证、角色权限或账号安全规则',
      reasonCore: '核心功能流程与 API/DB 数据正确性验证',
      reasonEdge: '防范边界输入异常、并发重复写入或服务异常',
      reasonReg: '与既有需求共享 API/DB 关联，需回归验证'
    },
    en: {
      uiNaTitle: 'Pure backend requirement without UI (auto-marked N/A)',
      uiNaPre: 'Upstream handoff.md specifies no UI interface requirements',
      uiNaStep: 'Verify no frontend screens or wireframe.puml exist for this requirement',
      uiNaExp: 'UI testing not applicable; mark status as N/A',
      uiTitle: 'Verify UI elements, required validation, and error/loading states',
      uiPre: 'Target frontend build is deployed and accessible',
      uiStep: '1. Verify layout fields and actions match wireframe.puml\n2. Submit with missing required fields\n3. Trigger error state and verify messages',
      uiExp: 'All UI elements render properly and validation/error states match spec',
      bizTitle: 'Verify core business logic and API / DB contract consistency',
      bizPre: 'Database is seeded with baseline test records',
      bizStep: '1. Send valid request payload to target endpoint\n2. Verify HTTP status code and response schema\n3. Verify persisted DB rows and audit logs',
      bizExp: 'Response matches openapi.yaml and DB state is updated accurately',
      flowTitle: 'Verify end-to-end workflow and state transitions',
      flowPre: 'Required role accounts and initial workflow state exist',
      flowStep: '1. Execute main sequence/state transitions per UML\n2. Attempt invalid state transition or interrupted retry',
      flowExp: 'Valid flow succeeds and invalid transitions are rejected safely',
      edgeTitle: 'Verify boundary values, empty/oversized inputs, and idempotency',
      edgePre: 'Target endpoint and test data are available',
      edgeStep: '1. Test empty strings, max+1 length, special chars, and Emoji\n2. Trigger rapid duplicate submissions / rate limiting',
      edgeExp: 'System returns deterministic 4xx errors without 500 or corrupted data',
      permTitle: 'Verify unauthenticated access, IDOR, disabled account, and secret masking',
      permPre: 'Prepare anonymous, standard user, disabled account, and peer user IDs',
      permStep: '1. Call protected endpoint without credentials\n2. Attempt cross-user access (IDOR) or login with disabled account\n3. Inspect response and logs',
      permExp: 'Returns 401/403 as specified; passwords and secrets never leak',
      reasonAuth: 'Covers authentication, RBAC, or sensitive data security rules',
      reasonCore: 'Verifies primary functional acceptance criteria and API/DB contracts',
      reasonEdge: 'Guards against malformed inputs, race conditions, and rate limits',
      reasonReg: 'Shares API/DB dependencies with peer requirements; regression required'
    },
    ja: {
      uiNaTitle: 'バックエンド専用要件のため UI なし（N/A 自動マーク）',
      uiNaPre: '上流 handoff.md に UI 要件なしと明記されている',
      uiNaStep: 'フロントエンド画面と wireframe.puml が存在しないことを確認する',
      uiNaExp: 'UI テスト対象外のため N/A とする',
      uiTitle: 'UI コンポーネント、必須チェック、エラー状態表示の検証',
      uiPre: '対象フロントエンド環境がデプロイ済みであること',
      uiStep: '1. 項目とボタンが wireframe.puml と一致するか確認\n2. 必須項目未入力で送信\n3. エラー・ローディング状態を確認',
      uiExp: '全要素が正しく表示され、バリデーションとエラー文言が仕様通りである',
      bizTitle: 'コアビジネスロジックと API / DB 契約整合性の検証',
      bizPre: 'DB に基準テストデータが準備されていること',
      bizStep: '1. 正常なリクエストを送信\n2. HTTP ステータスとレスポンススキーマを確認\n3. DB 更新結果を確認',
      bizExp: 'openapi.yaml 通りにレスポンスが返り、DB が正確に更新される',
      flowTitle: 'E2E メインフローと状態遷移順序の検証',
      flowPre: '必要なロールアカウントと初期状態データが準備されていること',
      flowStep: '1. UML に沿って正常フローを実行\n2. 不正な状態遷移や中断リトライを試行',
      flowExp: '正常フローが完了し、不正な状態遷移が安全に拒否される',
      edgeTitle: '境界値、空値、長大文字列、重複送信の冪等性検証',
      edgePre: '対象エンドポイントが利用可能であること',
      edgeStep: '1. 空文字・最大長超過・特殊記号・絵文字を入力\n2. 短時間の連続送信およびレート制限を検証',
      edgeExp: '4xx エラーが適切に返却され、500 エラーや不正データが発生しない',
      permTitle: '未認証アクセス、IDOR 越権、無効アカウント及び機密情報保護の検証',
      permPre: '未認証・一般ユーザー・無効アカウント・他ユーザーIDを準備',
      permStep: '1. 認証なしで保護 API を呼出\n2. 他ユーザーデータ変更 (IDOR) や無効アカウント操作を試行\n3. レスポンスとログを確認',
      permExp: '401/403 が適切に返却され、パスワードや Secret が漏洩しない',
      reasonAuth: '認証・認可およびセキュリティ境界に関わる高リスク領域',
      reasonCore: '主要受け入れ基準と API/DB 契約の整合性検証',
      reasonEdge: '異常入力・競合・レート制限による障害防止',
      reasonReg: '他要件と API/DB を共有するため回帰テストが必要'
    },
    ko: {
      uiNaTitle: '순수 백엔드 요구사항으로 UI 없음 (N/A 자동 표시)',
      uiNaPre: '상위 handoff.md에 UI 인터페이스 요구사항 없음으로 명시됨',
      uiNaStep: '프론트엔드 화면 및 wireframe.puml 부재 확인',
      uiNaExp: 'UI 테스트 해당 없음(N/A) 처리',
      uiTitle: 'UI 요소, 필수 입력 검증 및 오류/로딩 상태 표시 검증',
      uiPre: '대상 프론트엔드 빌드가 배포되어 접근 가능함',
      uiStep: '1. 화면 필드 및 버튼이 wireframe.puml과 일치하는지 확인\n2. 필수 항목 누락 상태로 제출\n3. 오류 메시지 확인',
      uiExp: '모든 UI 요소와 검증 메시지가 명세와 일치함',
      bizTitle: '핵심 비즈니스 로직 및 API / DB 계약 정합성 검증',
      bizPre: 'DB에 기본 테스트 데이터가 준비됨',
      bizStep: '1. 유효한 요청 데이터로 API 호출\n2. HTTP 상태 코드 및 응답 스키마 확인\n3. DB 저장 결과 확인',
      bizExp: 'openapi.yaml과 일치하는 응답 반환 및 DB 정상 반영',
      flowTitle: 'E2E 주요 워크플로우 및 상태 전이 검증',
      flowPre: '필요한 역할 계정 및 초기 상태 데이터 준비됨',
      flowStep: '1. UML 순서에 따라 주요 흐름 실행\n2. 비정상 상태 전이 시도',
      flowExp: '정상 흐름은 완료되고 비정상 상태 전이는 차단됨',
      edgeTitle: '경계값, 빈 값, 초과 길이, 중복 요청 멱등성 검증',
      edgePre: '대상 엔드포인트 및 테스트 계정 준비됨',
      edgeStep: '1. 빈 값, 최대 길이 초과, 특수문자 및 이모지 입력\n2. 단시간 중복 요청 및 속도 제한 테스트',
      edgeExp: '500 오류나 오염 데이터 없이 명확한 4xx 응답 반환',
      permTitle: '미인증 접근, 권한 우회(IDOR), 비활성 계정 및 민감정보 보호 검증',
      permPre: '미인증, 일반 사용자, 비활성 계정, 타인 ID 데이터 준비',
      permStep: '1. 인증 토큰 없이 보호된 API 호출\n2. 타인 리소스 접근(IDOR) 및 비활성 계정 시도\n3. 응답 및 로그 점검',
      permExp: '401/403 반환 및 비밀번호/Secret 미노출 확인',
      reasonAuth: '인증, 권한 경계 및 보안 규칙과 직결되는 고위험 영역',
      reasonCore: '핵심 인수 조건 및 API/DB 계약 정합성 검증',
      reasonEdge: '경계 입력 오류, 동시성 중복 및 속도 제한 장애 예방',
      reasonReg: '타 요구사항과 API/DB를 공유하므로 회귀 테스트 필요'
    }
  };
  return map[lang] || map['zh-TW'];
}

function generateDraftCasesFromSpec({ lang = 'zh-TW', req }) {
  const lt = localizedTemplatesForCase(lang);
  const srsText = readOptionalFile(path.join(req.dirPath, 'srs.md'));
  const openapiText = readOptionalFile(path.join(req.dirPath, 'openapi.yaml'));
  const dbText = readOptionalFile(path.join(req.dirPath, 'db-schema.md'));
  const endpoints = extractEndpoints(openapiText);
  const tables = extractTables(dbText);
  const acLines = extractAcceptanceLines(srsText);

  const reqNum = req.id.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const hasRelated = Array.isArray(req.relatedReqs) && req.relatedReqs.length > 0;
  const regScope = hasRelated ? req.relatedReqs.join(', ') : '';

  const srsRef = req.files.includes('srs.md') ? `${req.dirName}/srs.md` : `${req.dirName}/${req.files[0] || 'srs.md'}`;
  const apiRef = req.files.includes('openapi.yaml')
    ? `${req.dirName}/openapi.yaml${endpoints[0] ? `#${endpoints[0]}` : ''}`
    : srsRef;
  const dbRef = req.files.includes('db-schema.md')
    ? `${req.dirName}/db-schema.md${tables[0] ? `#${tables[0]}` : ''}`
    : srsRef;
  const flowFile = req.files.find((f) => f.startsWith('uml/') && !f.endsWith('wireframe.puml'));
  const flowRef = flowFile ? `${req.dirName}/${flowFile}` : srsRef;
  const handoffRef = req.files.includes('handoff.md') ? `${req.dirName}/handoff.md` : srsRef;
  const uiRef = req.files.includes('uml/wireframe.puml') ? `${req.dirName}/uml/wireframe.puml` : handoffRef;

  const cases = [];
  const counters = { UI: 1, BIZ: 1, FLOW: 1, EDGE: 1, PERM: 1 };
  const nextId = (cat) => `TC-${reqNum}-${cat}-${String(counters[cat]++).padStart(3, '0')}`;

  // 1. UI
  if (req.hasUi) {
    cases.push({
      tcId: nextId('UI'),
      reqId: req.id,
      category: 'UI',
      isRegression: false,
      impactScope: '',
      risk: 'P2',
      riskReason: lt.reasonCore,
      title: `${req.title} - ${lt.uiTitle}`,
      sourceRef: uiRef,
      preconditions: lt.uiPre,
      steps: lt.uiStep,
      expectedResult: lt.uiExp,
      executionMode: 'ui-browser',
      defaultStatus: 'Pending'
    });
  } else {
    cases.push({
      tcId: nextId('UI'),
      reqId: req.id,
      category: 'UI',
      isRegression: false,
      impactScope: '',
      risk: 'P3',
      riskReason: lt.uiNaPre,
      title: `${req.title} - ${lt.uiNaTitle}`,
      sourceRef: handoffRef,
      preconditions: lt.uiNaPre,
      steps: lt.uiNaStep,
      expectedResult: lt.uiNaExp,
      executionMode: 'manual',
      defaultStatus: 'N/A'
    });
  }

  // 2. BIZ (expand every acceptance criterion from srs.md, fallback to 1 core BIZ case)
  const acTargets = acLines.length > 0 ? acLines : [null];
  for (const ac of acTargets) {
    const bizTitle = ac ? `${lt.bizTitle} (${ac})` : `${req.title} - ${lt.bizTitle}`;
    cases.push({
      tcId: nextId('BIZ'),
      reqId: req.id,
      category: 'BIZ',
      isRegression: hasRelated,
      impactScope: regScope,
      risk: 'P0',
      riskReason: hasRelated ? `${lt.reasonCore}; ${lt.reasonReg} (${regScope})` : lt.reasonCore,
      title: bizTitle,
      sourceRef: apiRef,
      preconditions: lt.bizPre + (tables.length > 0 ? ` (${tables.join(', ')})` : ''),
      steps: lt.bizStep + (endpoints[0] ? `\n- Target: ${endpoints[0]}` : ''),
      expectedResult: ac || lt.bizExp,
      executionMode: 'api',
      defaultStatus: 'Pending'
    });
  }

  // 3. FLOW
  cases.push({
    tcId: nextId('FLOW'),
    reqId: req.id,
    category: 'FLOW',
    isRegression: hasRelated,
    impactScope: regScope,
    risk: 'P1',
    riskReason: hasRelated ? lt.reasonReg : lt.reasonCore,
    title: `${req.title} - ${lt.flowTitle}`,
    sourceRef: flowRef,
    preconditions: lt.flowPre,
    steps: lt.flowStep,
    expectedResult: lt.flowExp,
    executionMode: req.hasUi ? 'ui-browser' : 'api',
    defaultStatus: 'Pending'
  });

  // 4. EDGE
  cases.push({
    tcId: nextId('EDGE'),
    reqId: req.id,
    category: 'EDGE',
    isRegression: false,
    impactScope: '',
    risk: 'P1',
    riskReason: lt.reasonEdge,
    title: `${req.title} - ${lt.edgeTitle}`,
    sourceRef: dbRef,
    preconditions: lt.edgePre,
    steps: lt.edgeStep,
    expectedResult: lt.edgeExp,
    executionMode: 'api',
    defaultStatus: 'Pending'
  });

  // 5. PERM
  cases.push({
    tcId: nextId('PERM'),
    reqId: req.id,
    category: 'PERM',
    isRegression: false,
    impactScope: '',
    risk: 'P0',
    riskReason: lt.reasonAuth,
    title: `${req.title} - ${lt.permTitle}`,
    sourceRef: srsRef,
    preconditions: lt.permPre,
    steps: lt.permStep,
    expectedResult: lt.permExp,
    executionMode: 'api',
    defaultStatus: 'Pending'
  });

  return cases;
}

function renderTestCaseFile({ lang = 'zh-TW', req, cases }) {
  const lp = getLangPack(lang);
  const L = lp.mdLabels;
  const lines = [
    `# ${req.id} ${req.title} — Test Cases`,
    '',
    `- **${L.reqId}**: \`${req.id}\``,
    `- **reqDir**: \`${req.dirName}\``,
    `- **${L.specHash}**: \`${req.specHash}\``,
    `- **hasUi**: \`${req.hasUi}\``,
    `- **${L.caseCount}**: ${cases.length}`,
    '',
    `| TC-ID | ${L.category} | ${L.regTag} | ${L.risk} | ${L.title} | ${L.execMode} |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- |`
  ];

  for (const c of cases) {
    const regCell = c.isRegression ? `REG (${c.impactScope || 'impact'})` : '-';
    lines.push(`| ${c.tcId} | ${c.category} | ${regCell} | ${c.risk} | ${c.title.replace(/\|/g, '/')} | ${c.executionMode} |`);
  }

  lines.push('', '---', '');

  for (const c of cases) {
    lines.push(`## ${c.tcId}: ${c.title}`);
    lines.push(`- **reqId**: ${c.reqId}`);
    lines.push(`- **category**: ${c.category}`);
    lines.push(`- **isRegression**: ${Boolean(c.isRegression)}`);
    lines.push(`- **impactScope**: ${c.impactScope || '-'}`);
    lines.push(`- **risk**: ${c.risk}`);
    lines.push(`- **riskReason**: ${c.riskReason}`);
    lines.push(`- **sourceRef**: \`${c.sourceRef}\``);
    lines.push(`- **executionMode**: ${c.executionMode}`);
    lines.push(`- **defaultStatus**: ${c.defaultStatus || 'Pending'}`);
    lines.push(`- **preconditions**: ${c.preconditions}`);
    lines.push(`- **steps**:`);
    for (const sLine of String(c.steps || '').split(/\r?\n/)) {
      if (sLine.trim()) lines.push(`  - ${sLine.trim().replace(/^-\s*/, '')}`);
    }
    lines.push(`- **expectedResult**: ${c.expectedResult}`);
    lines.push('');
  }

  return lines.join('\n');
}

function parseTestCaseFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);

  const reqIdMatch = content.match(/\*\*(?:REQ-ID|需求編號|需求编号|要件ID|요구사항 ID)\*\*\s*[:：]\s*`([^`]+)`/);
  const reqDirMatch = content.match(/\*\*reqDir\*\*\s*[:：]\s*`([^`]+)`/);
  const hashMatch = content.match(/\*\*Spec Hash\*\*\s*[:：]\s*`([^`]+)`/);
  const hasUiMatch = content.match(/\*\*hasUi\*\*\s*[:：]\s*`(true|false)`/);
  const titleMatch = content.match(/^#\s+(REQ-\d+)\s+(.+?)\s+—\s+Test Cases/m);

  const meta = {
    file: filePath,
    fileName: path.basename(filePath),
    reqId: reqIdMatch ? reqIdMatch[1].trim() : (titleMatch ? titleMatch[1] : ''),
    reqTitle: titleMatch ? titleMatch[2].trim() : path.basename(filePath, '.md'),
    reqDir: reqDirMatch ? reqDirMatch[1].trim() : '',
    specHash: hashMatch ? hashMatch[1].trim() : '',
    hasUi: hasUiMatch ? hasUiMatch[1] === 'true' : true,
    cases: []
  };

  let current = null;
  let readingSteps = false;

  for (const line of lines) {
    const h2 = line.match(/^##\s+(TC-[A-Z0-9-]+)\s*[:：]\s*(.+)$/);
    if (h2) {
      if (current) meta.cases.push(current);
      current = {
        tcId: h2[1].trim(),
        title: h2[2].trim(),
        reqId: meta.reqId,
        category: 'BIZ',
        isRegression: false,
        impactScope: '',
        risk: 'P2',
        riskReason: '',
        sourceRef: '',
        executionMode: 'manual',
        defaultStatus: 'Pending',
        preconditions: '',
        steps: '',
        expectedResult: ''
      };
      readingSteps = false;
      continue;
    }

    if (!current) continue;

    const stepsHeader = line.match(/^- \*\*steps\*\*\s*[:：]\s*(.*)$/);
    if (stepsHeader) {
      readingSteps = true;
      const inlineStep = stepsHeader[1].trim();
      if (inlineStep) {
        current.steps = current.steps ? `${current.steps}\n${inlineStep}` : inlineStep;
      }
      continue;
    }

    if (readingSteps) {
      const bulletStep = line.match(/^(?:\s{2,}|\t)([-*])\s+(.*)$/);
      const numberedStep = line.match(/^\s*(\d+[.)])\s+(.*)$/);
      if (bulletStep) {
        const body = bulletStep[2].trim();
        if (body) {
          current.steps = current.steps ? `${current.steps}\n${body}` : body;
        }
        continue;
      }
      if (numberedStep) {
        const body = numberedStep[2].trim();
        if (body) {
          const formatted = `${numberedStep[1]} ${body}`;
          current.steps = current.steps ? `${current.steps}\n${formatted}` : formatted;
        }
        continue;
      }
    }

    const field = line.match(/^- \*\*([a-zA-Z]+)\*\*\s*[:：]\s*(.*)$/);
    if (field) {
      readingSteps = false;
      const key = field[1];
      const val = field[2].replace(/^`|`$/g, '').trim();
      if (key === 'isRegression') {
        current.isRegression = val === 'true';
      } else if (key === 'impactScope') {
        current.impactScope = val === '-' ? '' : val;
      } else if (key in current) {
        current[key] = val;
      }
    }
  }

  if (current) meta.cases.push(current);
  return meta;
}

function loadAllTestCases(cwd) {
  const tcDir = path.join(cwd, 'qa', 'test-cases');
  if (!fs.existsSync(tcDir)) return [];
  const files = fs.readdirSync(tcDir)
    .filter((f) => f.endsWith('.md'))
    .sort();
  return files.map((f) => parseTestCaseFile(path.join(tcDir, f)));
}

function loadAllTestRuns(cwd) {
  const trDir = path.join(cwd, 'qa', 'test-runs');
  if (!fs.existsSync(trDir)) return [];
  const runs = [];
  for (const entry of fs.readdirSync(trDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const jsonPath = path.join(trDir, entry.name, 'run.json');
    if (!fs.existsSync(jsonPath)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      runs.push({ ...data, dirPath: path.join(trDir, entry.name) });
    } catch (_) {}
  }
  runs.sort((a, b) => {
    const ta = Date.parse(a.createdAt || '') || 0;
    const tb = Date.parse(b.createdAt || '') || 0;
    if (ta !== tb) return ta - tb;
    return String(a.runId || '').localeCompare(String(b.runId || ''));
  });
  return runs;
}

function computeRunStats(items = []) {
  const counts = { total: items.length, Pending: 0, Pass: 0, Fail: 0, Blocked: 0, 'N/A': 0 };
  let p0Blocking = 0;
  let p1Blocking = 0;
  for (const item of items) {
    const st = item.status || 'Pending';
    counts[st] = (counts[st] || 0) + 1;
    if ((st === 'Fail' || st === 'Blocked') && item.risk === 'P0') p0Blocking++;
    if ((st === 'Fail' || st === 'Blocked') && item.risk === 'P1') p1Blocking++;
  }
  const applicable = counts.total - counts['N/A'];
  const executed = counts.Pass + counts.Fail + counts.Blocked;
  const passRate = applicable > 0 ? Math.round((counts.Pass / applicable) * 100) : 100;
  return { ...counts, applicable, executed, passRate, p0Blocking, p1Blocking };
}

function renderRunChecklistMarkdown(runData, lang = 'zh-TW') {
  const lp = getLangPack(lang);
  const L = lp.mdLabels;
  const stats = computeRunStats(runData.items);

  const lines = [
    `# ${runData.runId} — ${L.checklistTitle}`,
    '',
    `- **${L.runId}**: \`${runData.runId}\``,
    `- **${L.env}**: ${runData.env || 'Staging'} / ${runData.buildVersion || 'unreleased'}`,
    `- **Created**: ${runData.createdAt}`,
    `- **${L.passRate}**: ${stats.passRate}% (Pass: ${stats.Pass}, Fail: ${stats.Fail}, Blocked: ${stats.Blocked}, Pending: ${stats.Pending}, N/A: ${stats['N/A']})`,
    '',
    `| TC-ID | ${L.category} | ${L.risk} | ${L.title} | ${L.status} | ${L.tester} | ${L.testedAt} | ${L.defectId} |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`
  ];

  for (const it of runData.items) {
    lines.push(
      `| ${it.tcId} | ${it.category}${it.isRegression ? ' (REG)' : ''} | ${it.risk} | ${String(it.title).replace(/\|/g, '/')} | ${it.status} | ${it.tester || '-'} | ${it.testedAt || '-'} | ${it.defectId || '-'} |`
    );
  }

  lines.push('', '---', '');
  for (const it of runData.items) {
    lines.push(`### ${it.tcId}: ${it.title}`);
    lines.push(`- **${L.status}**: \`${it.status}\` | **${L.risk}**: ${it.risk} (${it.riskReason || '-'}) | **${L.sourceRef}**: \`${it.sourceRef}\``);
    lines.push(`- **${L.preconditions}**: ${it.preconditions}`);
    lines.push(`- **${L.steps}**: ${String(it.steps || '').replace(/\r?\n/g, ' ; ')}`);
    lines.push(`- **${L.expected}**: ${it.expectedResult}`);
    if (it.actualResult) lines.push(`- **${L.actual}**: ${it.actualResult}`);
    if (it.defectId) lines.push(`- **${L.defectId}**: ${it.defectId}`);
    lines.push('');
  }

  return lines.join('\n');
}

function renderDefectsMarkdown(runData, lang = 'zh-TW') {
  const lp = getLangPack(lang);
  const L = lp.mdLabels;
  const failed = (runData.items || []).filter((it) => it.status === 'Fail' || it.status === 'Blocked');

  const lines = [
    `# ${runData.runId} — ${L.defectsTitle}`,
    '',
    `- **${L.env}**: ${runData.env || 'Staging'} / ${runData.buildVersion || 'unreleased'}`,
    `- **Total Fail / Blocked**: ${failed.length}`,
    ''
  ];

  if (failed.length === 0) {
    lines.push(`> ${L.noDefects}`, '');
    return lines.join('\n');
  }

  for (const it of failed) {
    lines.push(`## [${it.risk}] ${it.defectId ? `${it.defectId} — ` : ''}${it.tcId}: ${it.title}`);
    lines.push(`- **${L.status}**: ${it.status}`);
    lines.push(`- **${L.reqId}**: \`${it.reqId}\``);
    lines.push(`- **${L.sourceRef}**: \`${it.sourceRef}\``);
    lines.push(`- **${L.tester}**: ${it.tester || '-'} (${it.executorType || 'human'}) | **${L.testedAt}**: ${it.testedAt || '-'}`);
    lines.push(`- **${L.expected}**: ${it.expectedResult}`);
    lines.push(`- **${L.actual}**: ${it.actualResult || '(not provided)'}`);
    lines.push('');
  }

  return lines.join('\n');
}

function rebuildQaIndex(cwd, langOverride = null) {
  const cfg = readConfig(cwd);
  const lang = langOverride || cfg.lang;
  const lp = getLangPack(lang);
  const L = lp.mdLabels;

  const caseFiles = loadAllTestCases(cwd);
  const runs = loadAllTestRuns(cwd);

  const lines = [
    `# ${L.indexTitle}`,
    '',
    `- **Tool**: \`${cfg.tool}\` v${cfg.version}`,
    `- **Language**: \`${lang}\``,
    `- **Upstream \`sa-spec\`**: \`${cfg.specDir || '(unset)'}\``,
    '',
    `## ${L.casesSection}`,
    '',
    `| ${L.reqId} | ${L.title} | ${L.caseCount} | ${L.specHash} | File |`,
    `| :--- | :--- | :---: | :--- | :--- |`
  ];

  if (caseFiles.length === 0) {
    lines.push(`| - | (none) | 0 | - | - |`);
  } else {
    for (const cf of caseFiles) {
      lines.push(`| ${cf.reqId} | ${cf.reqTitle} | ${cf.cases.length} | \`${cf.specHash}\` | [${cf.fileName}](./test-cases/${cf.fileName}) |`);
    }
  }

  lines.push('', `## ${L.runsSection}`, '');
  lines.push(`| ${L.runId} | ${L.env} | ${L.caseCount} | ${L.passRate} | Checklist |`);
  lines.push(`| :--- | :--- | :---: | :---: | :--- |`);

  if (runs.length === 0) {
    lines.push(`| - | - | 0 | - | - |`);
  } else {
    for (const run of runs) {
      const st = computeRunStats(run.items);
      lines.push(`| ${run.runId} | ${run.env || '-'} / ${run.buildVersion || '-'} | ${st.total} | ${st.passRate}% | [checklist.md](./test-runs/${run.runId}/checklist.md) |`);
    }
  }

  lines.push('');
  ensureDir(path.join(cwd, 'qa'));
  fs.writeFileSync(path.join(cwd, 'qa', 'index.md'), lines.join('\n'), 'utf8');
}

async function runGen({ cwd = process.cwd(), target = null, flags = {}, promptFn = null } = {}) {
  const cfg = readConfig(cwd);
  const lang = cfg.lang;
  const specCheck = await ensureValidSpecDir({
    cwd,
    lang,
    overrideSpecDir: flags['spec-dir'] || flags.specDir,
    promptFn,
    ...(flags.json ? { interactive: false } : {})
  });

  if (!specCheck.ok) {
    console.error(specCheck.message);
    return specCheck;
  }

  const targetUpper = target ? String(target).trim().toUpperCase() : '';
  const selectedReqs = targetUpper && targetUpper !== 'ALL' && !flags.all
    ? specCheck.reqs.filter((r) => r.id === targetUpper || r.dirName.toUpperCase() === targetUpper || r.slug.toUpperCase() === targetUpper)
    : specCheck.reqs;

  if (selectedReqs.length === 0) {
    console.error(`No matching requirements found in ${specCheck.projectDir} for target "${target}".`);
    return { ok: false, code: 'REQ_NOT_FOUND', target };
  }

  ensureDir(path.join(cwd, 'qa', 'test-cases'));
  const generated = [];
  const skipped = [];

  for (const req of selectedReqs) {
    const outName = `${req.dirName}.md`;
    const outPath = path.join(cwd, 'qa', 'test-cases', outName);
    const relPath = path.relative(cwd, outPath);

    if (fs.existsSync(outPath) && !flags.force) {
      skipped.push({ reqId: req.id, file: relPath });
      console.warn(t(lang, 'genSkipped', relPath));
      continue;
    }

    const cases = generateDraftCasesFromSpec({ lang, req });
    const md = renderTestCaseFile({ lang, req, cases });
    fs.writeFileSync(outPath, md, 'utf8');
    generated.push({ reqId: req.id, file: relPath, count: cases.length });
    console.log(t(lang, 'genDone', relPath, cases.length));
  }

  rebuildQaIndex(cwd, lang);
  return { ok: true, generated, skipped };
}

function createTestRun({
  cwd = process.cwd(),
  lang = null,
  label = 'manual',
  reqFilter = null,
  riskFilter = null,
  fromFailed = null,
  env = 'Staging',
  buildVersion = 'v0.1.0',
  tester = ''
} = {}) {
  const cfg = readConfig(cwd);
  const activeLang = lang || cfg.lang;

  const reqSet = reqFilter
    ? new Set(String(reqFilter).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))
    : null;
  const riskSet = riskFilter
    ? new Set(String(riskFilter).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))
    : null;

  let items = [];
  let parentRunId = null;

  if (fromFailed) {
    const existingRuns = loadAllTestRuns(cwd);
    const targetPrev = String(fromFailed).toLowerCase() === 'latest'
      ? existingRuns[existingRuns.length - 1]
      : existingRuns.find((r) => r.runId.toUpperCase() === String(fromFailed).toUpperCase());

    if (!targetPrev) {
      return { ok: false, code: 'RUN_NOT_FOUND', message: `Previous test run not found: ${fromFailed}` };
    }
    parentRunId = targetPrev.runId;
    for (const prev of targetPrev.items || []) {
      if (prev.status !== 'Fail' && prev.status !== 'Blocked') continue;
      if (reqSet && !reqSet.has(String(prev.reqId || '').toUpperCase())) continue;
      if (riskSet && !riskSet.has(String(prev.risk || '').toUpperCase())) continue;
      items.push({
        ...prev,
        status: 'Pending',
        tester: tester || '',
        executorType: 'human',
        humanVerified: false,
        testedAt: '',
        actualResult: '',
        defectId: prev.defectId || ''
      });
    }
    if (items.length === 0) {
      return { ok: false, code: 'NO_FAILED_CASES', message: `No Fail or Blocked cases found in ${parentRunId}.` };
    }
  } else {
    const caseFiles = loadAllTestCases(cwd);
    for (const cf of caseFiles) {
      if (reqSet && !reqSet.has(cf.reqId.toUpperCase())) continue;
      for (const c of cf.cases) {
        if (riskSet && !riskSet.has(String(c.risk).toUpperCase())) continue;
        items.push({
          tcId: c.tcId,
          reqId: c.reqId,
          category: c.category,
          isRegression: Boolean(c.isRegression),
          impactScope: c.impactScope || '',
          risk: c.risk,
          riskReason: c.riskReason,
          title: c.title,
          sourceRef: c.sourceRef,
          preconditions: c.preconditions,
          steps: c.steps,
          expectedResult: c.expectedResult,
          executionMode: c.executionMode || 'manual',
          status: c.defaultStatus === 'N/A' ? 'N/A' : 'Pending',
          tester: tester || '',
          executorType: 'human',
          humanVerified: false,
          testedAt: '',
          actualResult: '',
          defectId: ''
        });
      }
    }
    if (items.length === 0) {
      return { ok: false, code: 'NO_TEST_CASES', message: 'No matching test cases found. Run `sa-qa gen` first.' };
    }
  }

  const runsRoot = path.join(cwd, 'qa', 'test-runs');
  ensureDir(runsRoot);

  const baseId = `RUN-${formatDateStamp()}-${sanitizeSlug(label)}`;
  let runId = baseId;
  let seq = 2;
  while (fs.existsSync(path.join(runsRoot, runId))) {
    runId = `${baseId}-${seq++}`;
  }

  const runDir = path.join(runsRoot, runId);
  ensureDir(runDir);
  ensureDir(path.join(runDir, 'exports'));

  const runData = {
    schemaVersion: 1,
    runId,
    label,
    ...(parentRunId ? { parentRunId } : {}),
    lang: activeLang,
    env,
    buildVersion,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    filters: {
      req: reqFilter || null,
      risk: riskFilter || null,
      fromFailed: parentRunId
    },
    items
  };

  fs.writeFileSync(path.join(runDir, 'run.json'), JSON.stringify(runData, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(runDir, 'checklist.md'), renderRunChecklistMarkdown(runData, activeLang), 'utf8');
  fs.writeFileSync(path.join(runDir, 'defects.md'), renderDefectsMarkdown(runData, activeLang), 'utf8');
  rebuildQaIndex(cwd, activeLang);

  console.log(t(activeLang, 'runCreated', runId, items.length));
  return { ok: true, runId, runDir, runData };
}

module.exports = {
  TEST_CATEGORIES,
  RISK_LEVELS,
  EXECUTION_MODES,
  generateDraftCasesFromSpec,
  renderTestCaseFile,
  parseTestCaseFile,
  loadAllTestCases,
  loadAllTestRuns,
  computeRunStats,
  renderRunChecklistMarkdown,
  renderDefectsMarkdown,
  rebuildQaIndex,
  runGen,
  createTestRun
};
