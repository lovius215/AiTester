'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  PACKAGE_NAME,
  CLI_NAME,
  VERSION,
  SUPPORTED_LANGS,
  TEST_CATEGORIES,
  RISK_LEVELS,
  RUN_STATUSES,
  readConfig
} = require('./config');
const { normalizeLang, getLangPack } = require('./i18n');
const { resolveSpecDir, validateSpecDir } = require('./spec-bridge');
const { renderWorkspaceAgentsMd, renderSpecGapsHeader } = require('./init');

const STAGE_ALIASES = {
  init: 'init',
  qai: 'init',
  'qa:init': 'init',
  plan: 'plan',
  qap: 'plan',
  'qa:plan': 'plan',
  gen: 'gen',
  qag: 'gen',
  'qa:gen': 'gen',
  run: 'run',
  qar: 'run',
  'qa:run': 'run',
  sync: 'sync',
  qas: 'sync',
  'qa:sync': 'sync',
  diff: 'diff',
  qad: 'diff',
  'qa:diff': 'diff',
  commit: 'commit',
  qac: 'commit',
  'qa:commit': 'commit',
  exec: 'exec',
  qae: 'exec',
  'qa:exec': 'exec'
};

const STAGE_CONFIG = {
  init: {
    stage: 'init',
    command: 'qa:init (qai)',
    requiresSpecDir: false,
    summary: '初始化獨立 QA 工作區、鎖定 5 語系、詢問並驗證上游 sa-spec 目錄及預設匯出格式。',
    recommendedRules: ['test-design', 'export-and-sync'],
    steps: [
      '確認或初始化 Git repository（不重複 init）。',
      '若尚未指定語系，列出 5 種語言 (zh-TW, zh-CN, en, ja, ko) 請使用者選擇。',
      '詢問上游 sa-spec 目錄路徑並驗證其有效性，寫入單一負責人設定檔 .sa-qa.json。',
      '詢問預設匯出場景格式 (html / csv / pdf / md)，建立乾淨工作區（不含 skills/ 或 rules/）。'
    ]
  },
  plan: {
    stage: 'plan',
    command: 'qa:plan (qap)',
    requiresSpecDir: true,
    summary: '讀取指定 REQ-xxx 與關聯影響，盤點風險分佈與回歸範圍，並將規格缺口寫入 qa/spec-gaps.md。',
    recommendedRules: ['test-design', 'risk-matrix', 'spec-gaps'],
    steps: [
      '前置檢查：驗證 .sa-qa.json 的 specDir 是否存在且有效；若遺失立即安全停止並重新詢問新路徑。',
      '讀取目標 REQ-xxx 的 srs.md、uml/*.puml、openapi.yaml、db-schema.md 與 handoff.md，以及跨需求共享實體。',
      '檢查是否為純後端（handoff.md 標註無 UI），決定 UI 測試是否標為 N/A。',
      '若發現規格未定義或矛盾，寫入 qa/spec-gaps.md 並提出最多 3 個關鍵問題，嚴禁腦補預期結果。'
    ]
  },
  gen: {
    stage: 'gen',
    command: 'qa:gen (qag)',
    requiresSpecDir: true,
    summary: '產出或增量更新 qa/test-cases/REQ-xxx-<slug>.md，涵蓋 5 大分類與 REG 標記並通過 0-Token verify。',
    recommendedRules: ['test-design', 'risk-matrix', 'spec-gaps', 'review'],
    steps: [
      '前置檢查：驗證 specDir 有效；若遺失立即停止並重新詢問。',
      '僅寫入 qa/test-cases/，嚴禁覆蓋 qa/test-runs/ 既有執行紀錄。',
      '依 UI / BIZ / FLOW / EDGE / PERM 五分類與 REG 回歸標籤編製標準 TC-ID、sourceRef、riskReason 與執行模式。',
      '執行 sa-qa verify 確認零佔位符、TC-ID 唯一且來源追溯真實有效。'
    ]
  },
  run: {
    stage: 'run',
    command: 'qa:run (qar)',
    requiresSpecDir: false,
    summary: '建立獨立測試輪次目錄 qa/test-runs/RUN-xxx/ 並依使用場景匯出 html / csv / pdf / md。',
    recommendedRules: ['export-and-sync'],
    steps: [
      '確認本次測試範圍（全量、指定 REQ-* 或依 --risk P0,P1 篩選煙霧測試）與環境版本標籤。',
      '建立獨立輪次 run.json、checklist.md 與 defects.md（永不覆蓋歷史輪次）。',
      '詢問並依使用者場景執行 sa-qa export <runId> --format html|csv|pdf|md。'
    ]
  },
  sync: {
    stage: 'sync',
    command: 'qa:sync (qas)',
    requiresSpecDir: false,
    summary: '匯入人工測試板 JSON/CSV 結果回寫 run.json，統計通過率並自動彙整 Fail 案例至 defects.md。',
    recommendedRules: ['export-and-sync', 'review'],
    steps: [
      '執行 sa-qa sync <runId> --from <result.json|result.csv> 驗證 5 態狀態並回寫。',
      '檢視 P0/P1 阻擋項與 defects.md，必要時協助整理給開發團隊的修復交接摘要。'
    ]
  },
  diff: {
    stage: 'diff',
    command: 'qa:diff (qad)',
    requiresSpecDir: true,
    summary: '比對上游 sa-spec 異動與 _deprecated/，標出 STALE、UNCOVERED 與 DEPRECATED 清單。',
    recommendedRules: ['test-design', 'risk-matrix'],
    steps: [
      '前置檢查：驗證 specDir 存活與有效；遺失則安全停止並重新詢問新路徑。',
      '執行 sa-qa diff --json 檢查所有 REQ-* 的 specHash 與 _deprecated/ 狀態。',
      '列出需重產的 STALE 案例與受影響的 REG 回歸項目。'
    ]
  },
  commit: {
    stage: 'commit',
    command: 'qa:commit (qac)',
    requiresSpecDir: false,
    summary: '執行 0-Token verify 通過後更新 qa/index.md，並安全建立 Git commit 與遠端同步。',
    recommendedRules: ['review'],
    steps: [
      '執行 sa-qa verify 確認測試案例與執行輪次結構完全合法。',
      '執行 sa-qa commit -m "test: ..." 安全提交並處理衝突檢查。'
    ]
  },
  exec: {
    stage: 'exec',
    command: 'qa:exec (qae) [Reserved Stage 2~3]',
    requiresSpecDir: true,
    summary: '預留給未來 AI 自動化實測：編譯 API/Playwright 腳本或於安全白名單內執行實測回寫。',
    recommendedRules: ['ai-execution-guardrails', 'export-and-sync'],
    steps: [
      '確認目標環境 URL 屬於非 Production 白名單，嚴禁對 Production 執行寫入或邊緣壓力測試。',
      '回寫結果必須標記 executorType: "ai" 並附佐證，P0 Critical 案例保留 humanVerified 人工覆核。'
    ]
  }
};

function getRulesDir() {
  return path.join(__dirname, '..', 'templates', 'rules');
}

function listAvailableRules() {
  const dir = getRulesDir();
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))
    .sort();
}

function readRuleContent(name) {
  const safeName = String(name || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const filePath = path.join(getRulesDir(), `${safeName}.md`);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath, 'utf8');
}

function runRules({ target = null, flags = {} } = {}) {
  const names = listAvailableRules();
  if (flags.list || (!target && !flags.all)) {
    if (flags.json) {
      console.log(JSON.stringify({ rules: names }, null, 2));
    } else {
      console.log(`Available built-in rules (${names.length}):`);
      for (const n of names) console.log(`  - ${n}`);
    }
    return { ok: true, rules: names };
  }

  const selected = target === 'all' || flags.all ? names : [String(target)];
  const loaded = {};
  for (const name of selected) {
    const content = readRuleContent(name);
    if (!content) {
      console.error(`Rule not found: ${name}`);
      return { ok: false, missing: name };
    }
    loaded[name] = content;
  }

  if (flags.json) {
    console.log(JSON.stringify({ rules: loaded }, null, 2));
  } else {
    for (const [n, c] of Object.entries(loaded)) {
      console.log(`\n=== RULE: ${n} ===\n${c}`);
    }
  }
  return { ok: true, loaded };
}

function buildBuiltinTemplates(lang) {
  const lp = getLangPack(lang);
  const L = lp.mdLabels;
  return {
    agents: renderWorkspaceAgentsMd(lang, '../my-spec'),
    'spec-gaps': renderSpecGapsHeader(lang),
    'test-case': [
      `# REQ-001 Sample Requirement — Test Cases`,
      '',
      `- **${L.reqId}**: \`REQ-001\``,
      `- **${L.specHash}**: \`000000000000\``,
      '',
      `## TC-REQ001-BIZ-001: Sample Case`,
      `- **category**: BIZ`,
      `- **risk**: P0`,
      `- **riskReason**: Sample reason`,
      `- **sourceRef**: \`REQ-001/srs.md\``,
      `- **executionMode**: api`,
      `- **preconditions**: Baseline seeded data`,
      `- **steps**:`,
      `  - Step 1`,
      `- **expectedResult**: Expected outcome`
    ].join('\n'),
    'run-result-json': JSON.stringify({
      runId: 'RUN-YYYYMMDD-sample',
      exportedAt: '2026-12-03T00:00:00.000Z',
      items: [
        {
          tcId: 'TC-REQ001-BIZ-001',
          status: 'Pass',
          tester: 'QA-Owner',
          executorType: 'human',
          humanVerified: true,
          testedAt: '2026-12-03T01:00:00.000Z',
          actualResult: 'Matched expected response',
          defectId: ''
        }
      ]
    }, null, 2)
  };
}

function runTemplates({ cwd = process.cwd(), target = null, flags = {} } = {}) {
  const cfg = readConfig(cwd);
  const lang = flags.lang ? normalizeLang(flags.lang) : cfg.lang;
  const templates = buildBuiltinTemplates(lang);
  const names = Object.keys(templates);

  if (flags.list || !target) {
    if (flags.json) {
      console.log(JSON.stringify({ lang, templates: names }, null, 2));
    } else {
      console.log(`Available templates (${lang}):`);
      for (const n of names) console.log(`  - ${n}`);
    }
    return { ok: true, lang, templates: names };
  }

  const content = templates[target];
  if (!content) {
    console.error(`Template not found: ${target}`);
    return { ok: false, missing: target };
  }

  if (flags.json) {
    console.log(JSON.stringify({ lang, name: target, content }, null, 2));
  } else {
    console.log(content);
  }
  return { ok: true, lang, name: target, content };
}

function runInstructions({ cwd = process.cwd(), target = null, flags = {} } = {}) {
  const cfg = readConfig(cwd);
  const lang = cfg.lang;
  const stageKey = STAGE_ALIASES[String(target || 'init').toLowerCase()] || 'init';
  const stageCfg = STAGE_CONFIG[stageKey];

  const resolvedSpec = resolveSpecDir(cwd, cfg.specDir);
  const specCheck = cfg.specDir ? validateSpecDir(resolvedSpec) : { valid: false, error: 'UNSET' };
  const specDirMissingAlert = stageCfg.requiresSpecDir && !specCheck.valid;

  const rulesBundle = {};
  if (flags['with-rules']) {
    for (const rName of stageCfg.recommendedRules) {
      const text = readRuleContent(rName);
      if (text) rulesBundle[rName] = text;
    }
  }

  const payload = {
    package: PACKAGE_NAME,
    cli: CLI_NAME,
    version: VERSION,
    workspace: {
      initialized: cfg.exists,
      lang,
      defaultExport: cfg.defaultExport,
      specDir: cfg.specDir || '',
      specDirValid: specCheck.valid,
      specDirMissingAlert,
      actionRequired: specDirMissingAlert ? 'STOP_AND_ASK_USER_FOR_SPEC_DIR' : null,
      upstreamLang: specCheck.valid ? specCheck.detectedLang : null,
      upstreamReqsCount: specCheck.valid ? specCheck.reqs.length : 0
    },
    schemaConstants: {
      languages: SUPPORTED_LANGS,
      categories: TEST_CATEGORIES,
      risks: RISK_LEVELS,
      statuses: RUN_STATUSES
    },
    stage: stageCfg,
    rules: rulesBundle
  };

  if (flags.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    if (specDirMissingAlert) {
      console.log(`⛔ [ACTION REQUIRED: STOP_AND_ASK_USER_FOR_SPEC_DIR]`);
      console.log(`上游 sa-spec 目錄遺失或無效 (${cfg.specDir || 'unset'})。請立即停止並詢問使用者更新路徑後執行 \`sa-qa config --spec-dir <path>\`。\n`);
    }
    console.log(`# ${PACKAGE_NAME} v${VERSION} — ${stageCfg.command}`);
    console.log(`Summary: ${stageCfg.summary}`);
    console.log(`Locked Language: ${lang} | specDir: ${cfg.specDir || '(unset)'} (valid=${specCheck.valid})`);
    console.log('\nSteps:');
    stageCfg.steps.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));
    if (flags['with-rules']) {
      for (const [rn, rc] of Object.entries(rulesBundle)) {
        console.log(`\n--- Rule: ${rn} ---\n${rc}`);
      }
    }
  }

  return payload;
}

module.exports = {
  STAGE_ALIASES,
  STAGE_CONFIG,
  listAvailableRules,
  runRules,
  runTemplates,
  runInstructions
};
