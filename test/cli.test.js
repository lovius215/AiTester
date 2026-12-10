'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { SUPPORTED_LANGS, readConfig } = require('../src/config');
const { t } = require('../src/i18n');
const { runInit, runConfigCommand } = require('../src/init');
const { runGen, createTestRun, loadAllTestCases, loadAllTestRuns, parseTestCaseFile } = require('../src/cases');
const { escapeCsvCell, exportHtml, runExport } = require('../src/exporter');
const { runSync } = require('../src/sync');
const { runDiff } = require('../src/diff');
const { runVerify, runSelfCheck } = require('../src/validator');
const { runInstructions, runRules, runTemplates } = require('../src/instructions');
const { runUpgrade } = require('../src/upgrade');
const { hasConflictMarkers, findConflictFiles, runCommit, runGit } = require('../src/git');
const { parseArgs } = require('../src/cli');
const { scanRequirements } = require('../src/spec-bridge');

const REPO_ROOT = path.resolve(__dirname, '..');
const BIN_PATH = path.join(REPO_ROOT, 'bin', 'sa-qa.js');

function createMockSaSpec(baseDir, { lang = 'zh-TW' } = {}) {
  const projDir = path.join(baseDir, 'project');
  fs.mkdirSync(path.join(projDir, 'REQ-001-user-login', 'uml'), { recursive: true });
  fs.mkdirSync(path.join(projDir, 'REQ-002-batch-job', 'uml'), { recursive: true });
  fs.mkdirSync(path.join(projDir, '_deprecated', 'REQ-000-legacy'), { recursive: true });

  fs.writeFileSync(path.join(projDir, 'index.md'), '# Index\n', 'utf8');
  fs.writeFileSync(path.join(projDir, 'system-spec.md'), `# System Spec\n- 主要語言：${lang}\n`, 'utf8');

  // REQ-001 with UI + API + DB
  fs.writeFileSync(path.join(projDir, 'REQ-001-user-login', 'srs.md'), `# REQ-001 會員登入
- 狀態：已審核

## 驗收條件
- [x] 正確帳密回傳 HTTP 200 與 accessToken
- [x] 錯誤密碼回傳 HTTP 401
`, 'utf8');
  fs.writeFileSync(path.join(projDir, 'REQ-001-user-login', 'openapi.yaml'), `openapi: 3.0.3
paths:
  /api/v1/auth/login:
    post:
      summary: Login
`, 'utf8');
  fs.writeFileSync(path.join(projDir, 'REQ-001-user-login', 'db-schema.md'), `# DB Schema
## users
| id | UUID |
`, 'utf8');
  fs.writeFileSync(path.join(projDir, 'REQ-001-user-login', 'handoff.md'), '# Handoff\n- 實作登入頁與 API。\n', 'utf8');
  fs.writeFileSync(path.join(projDir, 'REQ-001-user-login', 'uml', 'wireframe.puml'), '@startsalt\n{ Login }\n@endsalt\n', 'utf8');
  fs.writeFileSync(path.join(projDir, 'REQ-001-user-login', 'uml', 'sequence.puml'), '@startuml\nAlice -> Auth: login\n@enduml\n', 'utf8');

  // REQ-002 pure backend (--no-ui) sharing users table for REG detection
  fs.writeFileSync(path.join(projDir, 'REQ-002-batch-job', 'srs.md'), `# REQ-002 帳號清理批次作業
- 狀態：已審核

## 驗收條件
- [x] 每日清理過期鎖定狀態
`, 'utf8');
  fs.writeFileSync(path.join(projDir, 'REQ-002-batch-job', 'db-schema.md'), `# DB Schema
## users
| id | UUID |
`, 'utf8');
  fs.writeFileSync(path.join(projDir, 'REQ-002-batch-job', 'handoff.md'), '# Handoff\n- 純後端排程：無 UI 介面需求。\n', 'utf8');

  return baseDir;
}

test('1. self-check passes all core files and syntax checks', () => {
  const res = runSelfCheck(REPO_ROOT);
  assert.equal(res.ok, true);
});

test('2. sa-qa init creates clean single-owner workspace without skills/ or rules/', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-init-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);

    const res = await runInit({
      cwd: qaDir,
      flags: { lang: 'zh-TW', 'spec-dir': specDir, format: 'html' }
    });
    assert.equal(res.ok, true);
    assert.equal(res.specValid, true);

    assert.equal(fs.existsSync(path.join(qaDir, '.sa-qa.json')), true);
    assert.equal(fs.existsSync(path.join(qaDir, '.sa-qa.local.json')), false);
    assert.equal(fs.existsSync(path.join(qaDir, 'AGENTS.md')), true);
    assert.equal(fs.existsSync(path.join(qaDir, 'qa', 'index.md')), true);
    assert.equal(fs.existsSync(path.join(qaDir, 'qa', 'spec-gaps.md')), true);
    assert.equal(fs.existsSync(path.join(qaDir, 'skills')), false);
    assert.equal(fs.existsSync(path.join(qaDir, 'rules')), false);

    const cfg = readConfig(qaDir);
    assert.equal(cfg.lang, 'zh-TW');
    assert.equal(cfg.defaultExport, 'html');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('3. 5-language i18n works across init and built-in templates', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-i18n-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    for (const lang of SUPPORTED_LANGS) {
      const qaDir = path.join(tmp, `qa-${lang}`);
      fs.mkdirSync(qaDir);
      const res = await runInit({ cwd: qaDir, flags: { lang, 'spec-dir': specDir, format: 'csv' } });
      assert.equal(res.ok, true);
      assert.equal(readConfig(qaDir).lang, lang);

      const tpl = runTemplates({ cwd: qaDir, target: 'test-case', flags: { lang } });
      assert.equal(tpl.ok, true);
      assert.ok(tpl.content.includes('TC-REQ001-BIZ-001'));
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('4. gen and verify generate 5 categories, REG tags, and mark pure backend UI as N/A', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-gen-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir, format: 'html' } });

    const genRes = await runGen({ cwd: qaDir, flags: { all: true } });
    assert.equal(genRes.ok, true);
    assert.equal(genRes.generated.length, 2);

    const caseFiles = loadAllTestCases(qaDir);
    const req1 = caseFiles.find((c) => c.reqId === 'REQ-001');
    const req2 = caseFiles.find((c) => c.reqId === 'REQ-002');
    assert.ok(req1 && req2);
    assert.equal(req1.hasUi, true);
    assert.equal(req2.hasUi, false);

    const req1Cats = new Set(req1.cases.map((c) => c.category));
    assert.deepEqual([...req1Cats].sort(), ['BIZ', 'EDGE', 'FLOW', 'PERM', 'UI']);
    assert.equal(req1.cases.filter((c) => c.category === 'BIZ').length, 2);
    assert.equal(req1.cases.some((c) => c.isRegression && c.impactScope.includes('REQ-002')), true);

    const req2Ui = req2.cases.find((c) => c.category === 'UI');
    assert.equal(req2Ui.defaultStatus, 'N/A');

    const verifyRes = await runVerify({ cwd: qaDir, flags: { strict: true } });
    assert.equal(verifyRes.ok, true);
    assert.equal(verifyRes.totalCases, 11);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('5. missing sa-spec directory guardrail stops non-interactive and re-prompts interactively', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-missing-'));
  try {
    const origSpec = createMockSaSpec(path.join(tmp, 'spec-old'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'zh-TW', 'spec-dir': origSpec } });

    // Move upstream directory away so specDir becomes broken
    const movedSpec = path.join(tmp, 'spec-moved');
    fs.renameSync(origSpec, movedSpec);

    // Non-interactive diff CLI should exit 2 with SPEC_DIR_MISSING
    const cliDiff = spawnSync(process.execPath, [BIN_PATH, 'diff', '--json'], { cwd: qaDir, encoding: 'utf8' });
    assert.equal(cliDiff.status, 2);
    const diffPayload = JSON.parse(cliDiff.stdout);
    assert.equal(diffPayload.ok, false);
    assert.equal(diffPayload.code, 'SPEC_DIR_MISSING');

    // Instructions for plan stage should flag SPEC_DIR_MISSING alert
    const instr = runInstructions({ cwd: qaDir, target: 'qap', flags: {} });
    assert.equal(instr.workspace.specDirMissingAlert, true);
    assert.equal(instr.workspace.actionRequired, 'STOP_AND_ASK_USER_FOR_SPEC_DIR');

    // Interactive promptFn asks again (first invalid, then valid movedSpec) and updates .sa-qa.json
    const answers = [path.join(tmp, 'does-not-exist'), movedSpec];
    const recoveredDiff = await runDiff({
      cwd: qaDir,
      promptFn: async () => answers.shift()
    });
    assert.equal(recoveredDiff.ok, true);
    assert.equal(recoveredDiff.summary.uncovered, 2);
    assert.equal(readConfig(qaDir).specDir.includes('spec-moved'), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('6. test runs stay isolated from case regeneration and support html/csv/md exports and sync', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-run-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'zh-TW', 'spec-dir': specDir, format: 'html' } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    // Create P0,P1 smoke test run
    const runRes = createTestRun({
      cwd: qaDir,
      label: 'v1.0-smoke',
      riskFilter: 'P0,P1',
      env: 'Staging',
      buildVersion: 'v1.0.0'
    });
    assert.equal(runRes.ok, true);
    const runId = runRes.runId;
    assert.ok(runRes.runData.items.every((it) => it.risk === 'P0' || it.risk === 'P1'));

    // Export HTML, CSV, MD, and PDF fallback (noBrowser)
    const expRes = runExport({ cwd: qaDir, target: runId, flags: { format: 'all', 'no-browser': true } });
    assert.equal(expRes.ok, true);
    const htmlOut = expRes.outputs.find((o) => o.format === 'html');
    const csvOut = expRes.outputs.find((o) => o.format === 'csv');
    const mdOut = expRes.outputs.find((o) => o.format === 'md');
    assert.ok(htmlOut && csvOut && mdOut);

    const htmlContent = fs.readFileSync(htmlOut.path, 'utf8');
    assert.ok(htmlContent.includes('RUN_DATA'));
    assert.ok(htmlContent.includes('QA 互動測試板'));

    const csvBuf = fs.readFileSync(csvOut.path);
    assert.equal(csvBuf[0], 0xef);
    assert.equal(csvBuf[1], 0xbb);
    assert.equal(csvBuf[2], 0xbf);

    // Sync results via JSON
    const jsonResultPath = path.join(tmp, 'results.json');
    const firstTc = runRes.runData.items[0].tcId;
    const secondTc = runRes.runData.items[1].tcId;
    fs.writeFileSync(jsonResultPath, JSON.stringify({
      runId,
      items: [
        { tcId: firstTc, status: 'Pass', tester: 'Alice', executorType: 'human', humanVerified: true },
        { tcId: secondTc, status: 'Fail', tester: 'Alice', actualResult: 'Returned 500', defectId: 'BUG-42' }
      ]
    }), 'utf8');

    const syncRes = runSync({ cwd: qaDir, runId, fromPath: jsonResultPath });
    assert.equal(syncRes.ok, true);
    assert.equal(syncRes.stats.Pass, 1);
    assert.equal(syncRes.stats.Fail, 1);

    const defectsMd = fs.readFileSync(path.join(qaDir, 'qa', 'test-runs', runId, 'defects.md'), 'utf8');
    assert.ok(defectsMd.includes('BUG-42'));
    assert.ok(defectsMd.includes('Returned 500'));

    // Force-regenerate test-cases and verify test-run records remain intact!
    await runGen({ cwd: qaDir, flags: { all: true, force: true } });
    const runsAfter = loadAllTestRuns(qaDir);
    const preserved = runsAfter.find((r) => r.runId === runId);
    assert.equal(preserved.items.find((i) => i.tcId === firstTc).status, 'Pass');
    assert.equal(preserved.items.find((i) => i.tcId === secondTc).defectId, 'BUG-42');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('7. diff detects STALE when upstream spec changes and DEPRECATED when moved to _deprecated', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-diff-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'zh-TW', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    // Modify REQ-001 srs.md and move REQ-002 to _deprecated
    fs.appendFileSync(path.join(specDir, 'project', 'REQ-001-user-login', 'srs.md'), '\n- [x] 新增 MFA 驗證\n');
    fs.renameSync(
      path.join(specDir, 'project', 'REQ-002-batch-job'),
      path.join(specDir, 'project', '_deprecated', 'REQ-002-batch-job')
    );

    const diffRes = await runDiff({ cwd: qaDir });
    assert.equal(diffRes.ok, true);
    assert.equal(diffRes.summary.stale, 1);
    assert.equal(diffRes.stale[0].reqId, 'REQ-001');
    assert.equal(diffRes.summary.deprecated, 1);
    assert.equal(diffRes.deprecated[0].reqId, 'REQ-002');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('8. rules, instructions --with-rules, and upgrade --dry-run work cleanly', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-misc-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'zh-TW', 'spec-dir': specDir } });

    const rulesRes = runRules({ flags: { list: true } });
    assert.equal(rulesRes.ok, true);
    assert.equal(rulesRes.rules.length, 6);

    const instrRes = runInstructions({ cwd: qaDir, target: 'qap', flags: { 'with-rules': true } });
    assert.equal(instrRes.stage.stage, 'plan');
    assert.ok(instrRes.rules['test-design']);

    const upgRes = runUpgrade({ cwd: qaDir, flags: { 'dry-run': true } });
    assert.equal(upgRes.ok, true);
    assert.equal(upgRes.dryRun, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('9. i18n t() preserves $&/$1/$$ and avoids chained {1} placeholder replacement', () => {
  const out = t('en', 'specDirValidated', '/tmp/$&/$1/{1}/spec', 3, 'zh-TW');
  assert.ok(out.includes('/tmp/$&/$1/{1}/spec'));
  assert.ok(out.includes('3 requirements'));
  assert.ok(out.includes('zh-TW'));
});

test('10. CSV escapeCsvCell prevents formula injection and exportHtml avoids badges.innerHTML', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  assert.equal(escapeCsvCell('@cmd'), "'@cmd");
  assert.equal(escapeCsvCell('-cmd'), "'-cmd");
  assert.equal(escapeCsvCell('-'), '-');
  assert.equal(escapeCsvCell('-42.5'), '-42.5');
  assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');

  const html = exportHtml({ runId: 'RUN-TEST', env: 'Staging', buildVersion: 'v1', items: [] }, 'en');
  assert.equal(html.includes('badges.innerHTML'), false);
  assert.ok(html.includes('appendBadge'));
});

test('11. runVerify detects corrupted run.json, invalid schema, duplicate run tcId, and Fail without details', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-runverify-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });

    // Corrupted run.json must fail verify
    const badRunDir = path.join(qaDir, 'qa', 'test-runs', 'RUN-CORRUPT');
    fs.mkdirSync(badRunDir, { recursive: true });
    fs.writeFileSync(path.join(badRunDir, 'run.json'), '{ invalid json', 'utf8');

    let res = await runVerify({ cwd: qaDir, flags: { json: true } });
    assert.equal(res.ok, false);
    assert.equal(res.issues.some((i) => i.type === 'CORRUPTED_RUN_JSON'), true);

    // Invalid top-level & item schema + duplicate tcId + Fail without details warning
    fs.writeFileSync(path.join(badRunDir, 'run.json'), JSON.stringify({
      runId: '',
      createdAt: 'not-a-date',
      schemaVersion: 0,
      items: [
        {
          tcId: 'TC-REQ001-BIZ-001',
          category: 'BIZ',
          risk: 'P0',
          status: 'Fail',
          executorType: 'human',
          humanVerified: 'yes'
        },
        {
          tcId: 'TC-REQ001-BIZ-001',
          category: 'BIZ',
          risk: 'P0',
          status: 'Pass',
          executorType: 'human'
        }
      ]
    }), 'utf8');

    res = await runVerify({ cwd: qaDir, flags: { json: true } });
    assert.equal(res.ok, false);
    assert.equal(res.issues.some((i) => i.type === 'INVALID_RUN_SCHEMA'), true);
    assert.equal(res.issues.some((i) => i.type === 'DUPLICATE_RUN_TC_ID'), true);
    assert.equal(res.warnings.some((w) => w.type === 'FAIL_WITHOUT_DETAILS'), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('12. git conflict detection supports CRLF, diff3, root config, and ignores Markdown ======= underlines', async () => {
  assert.equal(hasConflictMarkers('Title\n=======\nBody\n'), false);
  assert.equal(hasConflictMarkers('<<<<<<< HEAD\r\na\r\n=======\r\nb\r\n>>>>>>> branch\r\n'), true);
  assert.equal(hasConflictMarkers('<<<<<<< HEAD\na\n||||||| base\nc\n=======\nb\n>>>>>>> branch\n'), true);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-conflict-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });

    // Clean workspace + Setext markdown heading should report 0 conflicts
    fs.writeFileSync(path.join(qaDir, 'qa', 'notes.md'), 'Overview\n=======\nDetails\n', 'utf8');
    assert.deepEqual(findConflictFiles(qaDir), []);

    // Conflict in root .sa-qa.json should be caught
    fs.appendFileSync(path.join(qaDir, '.sa-qa.json'), '\r\n<<<<<<< HEAD\r\n{}\r\n=======\r\n{}\r\n>>>>>>> feat\r\n');
    const found = findConflictFiles(qaDir);
    assert.equal(found.includes('.sa-qa.json'), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('13. runGen protects existing case files without --force, detects bare lang, and syncs AGENTS.md on path recovery', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-p0-gen-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'spec-a'), { lang: 'zh-TW' });
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'zh-TW', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    // Customize REQ-001 test case file
    const req1File = path.join(qaDir, 'qa', 'test-cases', 'REQ-001-user-login.md');
    fs.appendFileSync(req1File, '\n<!-- CUSTOM_QA_NOTE -->\n', 'utf8');

    // Without --force: should skip and preserve custom note
    const skipRes = await runGen({ cwd: qaDir, flags: { all: true } });
    assert.equal(skipRes.ok, true);
    assert.equal(skipRes.skipped.length, 2);
    assert.equal(fs.readFileSync(req1File, 'utf8').includes('CUSTOM_QA_NOTE'), true);

    // With --force: should overwrite
    const forceRes = await runGen({ cwd: qaDir, flags: { all: true, force: true } });
    assert.equal(forceRes.ok, true);
    assert.equal(forceRes.generated.length, 2);
    assert.equal(fs.readFileSync(req1File, 'utf8').includes('CUSTOM_QA_NOTE'), false);

    // Diff should detect bare zh-TW upstream lang (not unknown)
    const diffRes = await runDiff({ cwd: qaDir });
    assert.equal(diffRes.detectedLang, 'zh-TW');

    // Move spec dir and recover interactively -> AGENTS.md must reflect new path
    const movedSpec = path.join(tmp, 'spec-b');
    fs.renameSync(specDir, movedSpec);
    await runDiff({ cwd: qaDir, promptFn: async () => movedSpec });
    const agentsMd = fs.readFileSync(path.join(qaDir, 'AGENTS.md'), 'utf8');
    assert.ok(agentsMd.includes('spec-b'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('14. runExport fails clearly on unknown runId instead of silently exporting preview', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-exp-err-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const badExp = runExport({ cwd: qaDir, target: 'RUN-20261203-typo', flags: { format: 'html' } });
    assert.equal(badExp.ok, false);
    assert.equal(badExp.reason, 'run_not_found');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('15. runSync handles bad JSON, rejects runId mismatch, normalizes statuses, and supports latest/auto-runId', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-sync-hard-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const runRes = createTestRun({ cwd: qaDir, label: 'sit', env: 'Staging', buildVersion: 'v1.0.0' });
    const runId = runRes.runId;
    const tc1 = runRes.runData.items[0].tcId;
    const tc2 = runRes.runData.items[1].tcId;

    // Bad JSON returns structured error (no uncaught throw)
    const badJson = path.join(tmp, 'bad.json');
    fs.writeFileSync(badJson, '{ broken', 'utf8');
    const badRes = runSync({ cwd: qaDir, runId, fromPath: badJson });
    assert.equal(badRes.ok, false);
    assert.equal(badRes.reason, 'invalid_json');

    // Mismatched runId is blocked without --force
    const wrongRunJson = path.join(tmp, 'wrong-run.json');
    fs.writeFileSync(wrongRunJson, JSON.stringify({ runId: 'RUN-OTHER', items: [] }), 'utf8');
    const mismatchRes = runSync({ cwd: qaDir, runId, fromPath: wrongRunJson });
    assert.equal(mismatchRes.ok, false);
    assert.equal(mismatchRes.reason, 'run_id_mismatch');

    // Auto-runId from JSON + lowercase normalization + invalid status warning + env/build & humanVerified sync
    const goodJson = path.join(tmp, 'good.json');
    fs.writeFileSync(goodJson, JSON.stringify({
      runId,
      env: 'UAT',
      buildVersion: 'v1.0.1',
      items: [
        { tcId: tc1, status: 'pass', tester: 'Bob', humanVerified: true },
        { tcId: tc2, status: 'INVALID_STATUS_XYZ' }
      ]
    }), 'utf8');
    const okRes = runSync({ cwd: qaDir, fromPath: goodJson });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.runId, runId);
    assert.equal(okRes.updatedCount, 1);
    assert.equal(okRes.warnings.length, 1);

    const updatedRun = loadAllTestRuns(qaDir).find((r) => r.runId === runId);
    assert.equal(updatedRun.env, 'UAT');
    assert.equal(updatedRun.buildVersion, 'v1.0.1');
    assert.equal(updatedRun.items.find((i) => i.tcId === tc1).status, 'Pass');
    assert.equal(updatedRun.items.find((i) => i.tcId === tc1).humanVerified, true);

    // Sync via 'latest' keyword
    const latestJson = path.join(tmp, 'latest.json');
    fs.writeFileSync(latestJson, JSON.stringify({ items: [{ tcId: tc2, status: 'fail', defectId: 'BUG-99' }] }), 'utf8');
    const latestRes = runSync({ cwd: qaDir, runId: 'latest', fromPath: latestJson });
    assert.equal(latestRes.ok, true);
    assert.equal(latestRes.stats.Fail, 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('16. retest run (--from-failed) extracts only Fail/Blocked cases and CLI run auto-exports unless --no-export', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-retest-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir, format: 'html' } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    // CLI `sa-qa run sit1` should auto-export HTML via defaultExport
    const cliRun = spawnSync(process.execPath, [BIN_PATH, 'run', 'sit1'], { cwd: qaDir, encoding: 'utf8' });
    assert.equal(cliRun.status, 0);
    const runs1 = loadAllTestRuns(qaDir);
    assert.equal(runs1.length, 1);
    const sit1Id = runs1[0].runId;
    assert.equal(fs.existsSync(path.join(qaDir, 'qa', 'test-runs', sit1Id, 'exports', `${sit1Id}.html`)), true);

    // Mark 1 Fail and 1 Blocked in sit1
    const resFile = path.join(tmp, 'sit1-res.json');
    fs.writeFileSync(resFile, JSON.stringify({
      runId: sit1Id,
      items: [
        { tcId: runs1[0].items[0].tcId, status: 'Pass', tester: 'QA' },
        { tcId: runs1[0].items[1].tcId, status: 'Fail', tester: 'QA', defectId: 'BUG-101' },
        { tcId: runs1[0].items[2].tcId, status: 'Blocked', tester: 'QA', actualResult: 'Env down' }
      ]
    }), 'utf8');
    runSync({ cwd: qaDir, runId: sit1Id, fromPath: resFile });

    // Create retest run via CLI with --from-failed latest --no-export
    const cliRetest = spawnSync(process.execPath, [BIN_PATH, 'run', 'retest1', '--from-failed', 'latest', '--no-export'], { cwd: qaDir, encoding: 'utf8' });
    assert.equal(cliRetest.status, 0);
    const runs2 = loadAllTestRuns(qaDir);
    const retest = runs2.find((r) => r.label === 'retest1');
    assert.ok(retest);
    assert.equal(retest.parentRunId, sit1Id);
    assert.equal(retest.items.length, 2);
    assert.ok(retest.items.every((i) => i.status === 'Pending'));
    assert.equal(fs.existsSync(path.join(qaDir, 'qa', 'test-runs', retest.runId, 'exports', `${retest.runId}.html`)), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('17. upgraded interactive HTML board renders quick status buttons, progress bar, textarea, humanVerified, bug copy, and safe localStorage restore', () => {
  const html = exportHtml({
    runId: 'RUN-UX-1',
    env: 'Staging',
    buildVersion: 'v2.0.0',
    items: [
      {
        tcId: 'TC-REQ001-BIZ-001',
        reqId: 'REQ-001',
        category: 'BIZ',
        risk: 'P0',
        title: 'Login test',
        sourceRef: 'REQ-001/srs.md',
        preconditions: 'User exists',
        steps: '1. Submit login',
        expectedResult: '200 OK',
        status: 'Pending',
        humanVerified: false
      }
    ]
  }, 'zh-TW');

  assert.ok(html.includes('id="progressFill"'));
  assert.ok(html.includes('id="blockingBanner"'));
  assert.ok(html.includes('id="fPendingOnly"'));
  assert.ok(html.includes('st-btn'));
  assert.ok(html.includes("document.createElement('textarea')"));
  assert.ok(html.includes('buildBugMarkdown'));
  assert.ok(html.includes('s.defectId !== undefined'));
  assert.ok(html.includes('humanVerified: Boolean(it.humanVerified)'));
  assert.ok(html.includes('id="fCompactMode"'));
  assert.ok(html.includes("s === 'Pass' || s === 'N/A'"));

  // Syntax-check generated inline <script>
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m);
  const tmpJs = path.join(os.tmpdir(), `sa-qa-inline-${Date.now()}.js`);
  try {
    fs.writeFileSync(tmpJs, m[1], 'utf8');
    const syn = spawnSync(process.execPath, ['--check', tmpJs], { encoding: 'utf8' });
    assert.equal(syn.status, 0, syn.stderr);
  } finally {
    fs.rmSync(tmpJs, { force: true });
  }
});

test('18. latest sorts runs chronologically (not alphabetically) and CSV sync counts only genuinely changed rows', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-chrono-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir, format: 'csv' } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const sit = createTestRun({ cwd: qaDir, label: 'z-sit', tester: 'Alice' });
    // Ensure distinct later timestamp even if created within same ms
    const sitJsonPath = path.join(sit.runDir, 'run.json');
    const sitData = JSON.parse(fs.readFileSync(sitJsonPath, 'utf8'));
    sitData.createdAt = '2026-12-03T01:00:00.000Z';
    fs.writeFileSync(sitJsonPath, JSON.stringify(sitData, null, 2), 'utf8');

    // Export CSV and edit only 2 rows
    const exp = runExport({ cwd: qaDir, target: sit.runId, flags: { format: 'csv' } });
    const csvText = fs.readFileSync(exp.outputs[0].path, 'utf8')
      .replace(',Pending,', ',Pass,')
      .replace(',Pending,', ',Fail,');
    const editedCsv = path.join(tmp, 'edited.csv');
    fs.writeFileSync(editedCsv, csvText, 'utf8');

    const syncRes = runSync({ cwd: qaDir, runId: sit.runId, fromPath: editedCsv });
    assert.equal(syncRes.ok, true);
    assert.equal(syncRes.updatedCount, 2);

    // Create alphabetically-earlier retest run ('a-retest' < 'z-sit') with later timestamp
    const retest = createTestRun({ cwd: qaDir, label: 'a-retest', fromFailed: sit.runId });
    const runs = loadAllTestRuns(qaDir);
    assert.equal(runs[runs.length - 1].runId, retest.runId);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('19. export respects --risk on runId, HTML preserves expanded/executorType, prints status/actual, confirms reset, and shows Pass Rate + N/A KPIs', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-exp-fix-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir, format: 'html' } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const runRes = createTestRun({ cwd: qaDir, label: 'all-risks' });
    const expP0 = runExport({ cwd: qaDir, target: runRes.runId, flags: { format: 'html', risk: 'P0' } });
    assert.equal(expP0.ok, true);
    assert.equal(expP0.stats.total > 0, true);
    assert.equal(expP0.stats.total < runRes.runData.items.length, true);

    const html = fs.readFileSync(expP0.outputs[0].path, 'utf8');
    assert.ok(html.includes('st-badge'));
    assert.ok(html.includes('print-actual'));
    assert.ok(html.includes('window.confirm'));
    assert.ok(html.includes("card.classList.contains('expanded')"));
    assert.ok(html.includes("it.executorType || 'human'"));
    assert.ok(html.includes('kpiPassRate'));
    assert.ok(html.includes('kpiNA'));
    assert.ok(html.includes('it.humanVerified = true'));

    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(m);
    const tmpJs = path.join(tmp, 'inline-19.js');
    fs.writeFileSync(tmpJs, m[1], 'utf8');
    const syn = spawnSync(process.execPath, ['--check', tmpJs], { encoding: 'utf8' });
    assert.equal(syn.status, 0, syn.stderr);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('20. runSelfCheck verifies packaged files (including docs/workflow.*.svg) without requiring .github/', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-selfpkg-'));
  try {
    const packMeta = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    for (const relDir of ['bin', 'src', 'templates', 'scripts', 'docs']) {
      fs.cpSync(path.join(REPO_ROOT, relDir), path.join(tmp, relDir), { recursive: true });
    }
    for (const f of ['package.json', 'readme.md', 'README.zh-TW.md', 'README.zh-CN.md', 'README.en.md', 'README.ja.md', 'README.ko.md']) {
      fs.copyFileSync(path.join(REPO_ROOT, f), path.join(tmp, f));
    }
    assert.equal(packMeta.files.includes('docs/*.svg') || packMeta.files.includes('docs/'), true);
    const res = runSelfCheck(tmp);
    assert.equal(res.ok, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('21. sync preserves fields on minimal CSV, normalizes Korean N/A, and --merge protects finished items', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-sync-fix-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'ko', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const runRes = createTestRun({ cwd: qaDir, label: 'collab' });
    const runId = runRes.runId;
    const tc1 = runRes.runData.items[0].tcId;
    const tc2 = runRes.runData.items[1].tcId;

    // Seed tc1 with AI execution + details + defectId
    const seedJson = path.join(tmp, 'seed.json');
    fs.writeFileSync(seedJson, JSON.stringify({
      runId,
      items: [
        { tcId: tc1, status: 'Fail', tester: 'AI-Bot', executorType: 'ai', humanVerified: true, actualResult: '500 Internal Error', defectId: 'BUG-777' }
      ]
    }), 'utf8');
    runSync({ cwd: qaDir, runId, fromPath: seedJson });

    // Import minimal 3-column CSV (missing actualResult, defectId, executorType, humanVerified) + Korean N/A
    const minCsv = path.join(tmp, 'minimal.csv');
    fs.writeFileSync(minCsv, `TC-ID,Status,Tester\n${tc1},Pass,Alice\n${tc2},해당 없음,Alice\n`, 'utf8');
    const minRes = runSync({ cwd: qaDir, runId, fromPath: minCsv });
    assert.equal(minRes.ok, true);

    let afterMin = loadAllTestRuns(qaDir).find((r) => r.runId === runId);
    const it1 = afterMin.items.find((i) => i.tcId === tc1);
    const it2 = afterMin.items.find((i) => i.tcId === tc2);
    assert.equal(it1.status, 'Pass');
    assert.equal(it1.executorType, 'ai');
    assert.equal(it1.humanVerified, true);
    assert.equal(it1.actualResult, '500 Internal Error');
    assert.equal(it1.defectId, 'BUG-777');
    assert.equal(it2.status, 'N/A');

    // Teammate exports full board where tc1 is still Pending, and syncs with --merge -> must NOT overwrite tc1 back to Pending!
    const teammateJson = path.join(tmp, 'teammate.json');
    fs.writeFileSync(teammateJson, JSON.stringify({
      runId,
      items: [
        { tcId: tc1, status: 'Pending', tester: '', humanVerified: false, actualResult: '', defectId: '' },
        { tcId: tc2, status: 'Pass', tester: 'Bob', humanVerified: true }
      ]
    }), 'utf8');
    const mergeRes = runSync({ cwd: qaDir, runId, fromPath: teammateJson, flags: { merge: true } });
    assert.equal(mergeRes.ok, true);

    const afterMerge = loadAllTestRuns(qaDir).find((r) => r.runId === runId);
    assert.equal(afterMerge.items.find((i) => i.tcId === tc1).status, 'Pass');
    assert.equal(afterMerge.items.find((i) => i.tcId === tc1).humanVerified, true);
    assert.equal(afterMerge.items.find((i) => i.tcId === tc1).actualResult, '500 Internal Error');
    assert.equal(afterMerge.items.find((i) => i.tcId === tc2).status, 'Pass');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('22. spec-bridge ignores .DS_Store and Thumbs.db so specHash and diff do not false-trigger STALE', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-dsstore-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    fs.writeFileSync(path.join(specDir, 'project', 'REQ-001-user-login', '.DS_Store'), 'junk', 'utf8');
    fs.writeFileSync(path.join(specDir, 'project', 'REQ-001-user-login', 'uml', 'Thumbs.db'), 'junk', 'utf8');

    const diffRes = await runDiff({ cwd: qaDir });
    assert.equal(diffRes.ok, true);
    assert.equal(diffRes.summary.stale, 0);
    assert.equal(diffRes.summary.upToDate, 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('23. runCommit stages .gitignore and safely skips empty commit even with untracked scratch files', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-git-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });
    runGit(['config', 'user.name', 'Test User'], qaDir);
    runGit(['config', 'user.email', 'test@example.com'], qaDir);

    const firstCommit = await runCommit({ cwd: qaDir, message: 'test: init qa', flags: { 'no-push': true } });
    assert.equal(firstCommit.ok, true);
    assert.equal(firstCommit.committed, true);

    const tracked = runGit(['ls-files', '.gitignore'], qaDir);
    assert.equal(tracked.stdout.trim(), '.gitignore');

    // Add untracked file outside commit targets -> should detect clean staged diff and NOT fail on empty commit
    fs.writeFileSync(path.join(qaDir, 'scratch.txt'), 'temp', 'utf8');
    const secondCommit = await runCommit({ cwd: qaDir, message: 'test: noop', flags: { 'no-push': true } });
    assert.equal(secondCommit.ok, true);
    assert.equal(secondCommit.committed, false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('24. --merge skips entire untouched Pending item (preserves Alice tester/executorType), warns on unknown TC-ID, and unescapes CSV formula quotes', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-merge-deep-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const runRes = createTestRun({ cwd: qaDir, label: 'team-run' });
    const runId = runRes.runId;
    const tc1 = runRes.runData.items[0].tcId;
    const tc2 = runRes.runData.items[1].tcId;

    // Alice finished tc1
    const aliceJson = path.join(tmp, 'alice.json');
    fs.writeFileSync(aliceJson, JSON.stringify({
      runId,
      items: [{ tcId: tc1, status: 'Pass', tester: 'Alice', executorType: 'ai', humanVerified: true, actualResult: '=200 OK' }]
    }), 'utf8');
    runSync({ cwd: qaDir, runId, fromPath: aliceJson });

    // Bob exports HTML (untouched tc1 is Pending, even if Bob's JSON carries tester: "Bob" & executorType: "human")
    const bobJson = path.join(tmp, 'bob.json');
    fs.writeFileSync(bobJson, JSON.stringify({
      runId,
      items: [
        { tcId: tc1, status: 'Pending', tester: 'Bob', executorType: 'human', humanVerified: false },
        { tcId: tc2, status: 'Fail', tester: 'Bob', executorType: 'human', actualResult: '401 missing', defectId: 'BUG-55' },
        { tcId: 'TC-REQ999-BIZ-999', status: 'Pass', tester: 'Bob' }
      ]
    }), 'utf8');
    const mergeRes = runSync({ cwd: qaDir, runId, fromPath: bobJson, flags: { merge: true } });
    assert.equal(mergeRes.ok, true);
    assert.equal(mergeRes.warnings.some((w) => w.type === 'UNKNOWN_TC_ID' && w.tcId === 'TC-REQ999-BIZ-999'), true);

    const afterMerge = loadAllTestRuns(qaDir).find((r) => r.runId === runId);
    const it1 = afterMerge.items.find((i) => i.tcId === tc1);
    assert.equal(it1.status, 'Pass');
    assert.equal(it1.tester, 'Alice');
    assert.equal(it1.executorType, 'ai');
    assert.equal(it1.humanVerified, true);

    // Export CSV -> formula '=200 OK escaped as "'=200 OK" -> re-sync CSV must unescape back to '=200 OK'
    const expCsv = runExport({ cwd: qaDir, target: runId, flags: { format: 'csv' } });
    const csvRaw = fs.readFileSync(expCsv.outputs[0].path, 'utf8');
    assert.ok(csvRaw.includes("'=200 OK"));
    runSync({ cwd: qaDir, runId, fromPath: expCsv.outputs[0].path });
    const afterCsv = loadAllTestRuns(qaDir).find((r) => r.runId === runId);
    assert.equal(afterCsv.items.find((i) => i.tcId === tc1).actualResult, '=200 OK');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('25. HTML restores executorType, resets humanVerified on Pending, omits globalTester on Pending, expands compact print, and PDF passes --no-pdf-header-footer', () => {
  const html = exportHtml({
    runId: 'RUN-CHECK-25',
    env: 'Staging',
    buildVersion: 'v1.2.3',
    items: [
      {
        tcId: 'TC-REQ001-BIZ-001',
        reqId: 'REQ-001',
        category: 'BIZ',
        risk: 'P0',
        title: 'Case 1',
        sourceRef: 'REQ-001/srs.md',
        preconditions: 'Pre',
        steps: 'Step',
        expectedResult: 'Exp',
        status: 'Pending',
        executorType: 'ai',
        humanVerified: false
      }
    ]
  }, 'en');

  assert.ok(html.includes('if (s.executorType !== undefined) it.executorType = s.executorType;'));
  assert.ok(html.includes("it.status !== 'Pending' ? document.getElementById('globalTester').value.trim() : ''"));
  assert.ok(html.includes('it.humanVerified = false;'));
  assert.ok(html.includes('#caseList.compact .case-card .grid-2 { display: grid !important; }'));
  assert.ok(html.includes('print-color-adjust: exact'));

  const exporterSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'exporter.js'), 'utf8');
  assert.ok(exporterSrc.includes("'--no-pdf-header-footer'"));

  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m);
  const tmpJs = path.join(os.tmpdir(), `sa-qa-inline25-${Date.now()}.js`);
  try {
    fs.writeFileSync(tmpJs, m[1], 'utf8');
    const syn = spawnSync(process.execPath, ['--check', tmpJs], { encoding: 'utf8' });
    assert.equal(syn.status, 0, syn.stderr);
  } finally {
    fs.rmSync(tmpJs, { force: true });
  }
});

test('26. runVerify catches corrupted .sa-qa.json and raw invalid lang/defaultExport instead of masking with fallback', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-cfg-verify-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });

    const cfgPath = path.join(qaDir, '.sa-qa.json');
    fs.writeFileSync(cfgPath, JSON.stringify({ lang: 'fr-FR', defaultExport: 'xlsx', specDir }), 'utf8');
    let res = await runVerify({ cwd: qaDir, flags: { json: true, 'skip-spec': true } });
    assert.equal(res.ok, false);
    assert.equal(res.issues.some((i) => i.type === 'INVALID_LANG'), true);
    assert.equal(res.issues.some((i) => i.type === 'INVALID_EXPORT_FORMAT'), true);

    fs.writeFileSync(cfgPath, '{ broken json', 'utf8');
    res = await runVerify({ cwd: qaDir, flags: { json: true, 'skip-spec': true } });
    assert.equal(res.ok, false);
    assert.equal(res.issues.some((i) => i.type === 'CORRUPTED_CONFIG'), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('27. spec-bridge detects UI from srs UI section without wireframe.puml, filters DB non-table headings, and cli handles bare -m safely', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-bridge-cli-'));
  try {
    const proj = path.join(tmp, 'project');
    fs.mkdirSync(path.join(proj, 'REQ-010-dashboard'), { recursive: true });
    fs.mkdirSync(path.join(proj, 'REQ-011-reports'), { recursive: true });

    fs.writeFileSync(path.join(proj, 'REQ-010-dashboard', 'srs.md'), '# REQ-010 Dashboard\n\n## UI / 畫面規格\n- 顯示圖表\n', 'utf8');
    fs.writeFileSync(path.join(proj, 'REQ-010-dashboard', 'db-schema.md'), '# DB\n\n## Overview\n說明\n\n## users\n| id |\n', 'utf8');

    fs.writeFileSync(path.join(proj, 'REQ-011-reports', 'srs.md'), '# REQ-011 Reports\n', 'utf8');
    fs.writeFileSync(path.join(proj, 'REQ-011-reports', 'db-schema.md'), '# DB\n\n## Overview\n說明\n\n## reports\n| id |\n', 'utf8');

    const { reqs } = scanRequirements(proj);
    const req10 = reqs.find((r) => r.id === 'REQ-010');
    const req11 = reqs.find((r) => r.id === 'REQ-011');
    assert.equal(req10.hasUi, true);
    assert.equal(req10.entities.includes('db:Overview'), false);
    assert.equal(req10.entities.includes('db:users'), true);
    assert.deepEqual(req10.relatedReqs, []);
    assert.deepEqual(req11.relatedReqs, []);

    const parsed = parseArgs(['commit', '-m']);
    assert.equal(parsed.command, 'commit');
    assert.equal(parsed.target, null);
    assert.equal(parsed.flags.m, '');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('28. parseTestCaseFile handles full-width colons, inline/numbered steps; runVerify catches empty fields, category mismatch, and path traversal sourceRef', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-verify-hard-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'zh-TW', 'spec-dir': specDir } });

    const goodMd = path.join(qaDir, 'qa', 'test-cases', 'REQ-001-user-login.md');
    fs.writeFileSync(goodMd, `# REQ-001 會員登入 — Test Cases

- **需求編號**：\`REQ-001\`
- **Spec Hash**：\`000000000000\`

## TC-REQ001-BIZ-001：Inline & numbered steps
- **reqId**：REQ-001
- **category**：BIZ
- **risk**：P0
- **riskReason**：Core login validation
- **sourceRef**：\`REQ-001/srs.md\`
- **executionMode**：api
- **preconditions**：Baseline ready
- **steps**：0. Prepare payload
  1. Send login request
  2) Check 200 OK
- **expectedResult**：Returns token
`, 'utf8');

    const parsedGood = parseTestCaseFile(goodMd);
    assert.equal(parsedGood.cases.length, 1);
    assert.ok(parsedGood.cases[0].steps.includes('0. Prepare payload'));
    assert.ok(parsedGood.cases[0].steps.includes('1. Send login request'));
    assert.ok(parsedGood.cases[0].steps.includes('2) Check 200 OK'));

    const passRes = await runVerify({ cwd: qaDir, flags: { json: true } });
    assert.equal(passRes.ok, true);

    // Now test directory sourceRef, path traversal, empty steps/expectedResult, and category mismatch
    fs.writeFileSync(goodMd, `# REQ-001 會員登入 — Test Cases

- **需求編號**: \`REQ-001\`

## TC-REQ001-BIZ-001: Broken fields & directory sourceRef
- **category**: UI
- **risk**: P0
- **sourceRef**: \`REQ-001-user-login\`
- **executionMode**: bad-mode
- **steps**:
- **expectedResult**:

## TC-REQ001-PERM-001: Path traversal sourceRef
- **category**: PERM
- **risk**: P0
- **sourceRef**: \`../upstream-spec/project/index.md\`
- **executionMode**: api
- **steps**:
  - Attempt escape
- **expectedResult**: Blocked
`, 'utf8');

    const failRes = await runVerify({ cwd: qaDir, flags: { json: true } });
    assert.equal(failRes.ok, false);
    const types = new Set(failRes.issues.map((i) => i.type));
    assert.equal(types.has('CATEGORY_MISMATCH'), true);
    assert.equal(types.has('INVALID_EXECUTION_MODE'), true);
    assert.equal(types.has('EMPTY_STEPS'), true);
    assert.equal(types.has('EMPTY_EXPECTED_RESULT'), true);
    assert.equal(failRes.issues.filter((i) => i.type === 'BROKEN_SOURCE_REF').length, 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('29. cases.js uses unified OpenAPI/DB extractors (4-space indent, quoted paths, ignores ## Overview, supports backticks)', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-extractors-'));
  try {
    const proj = path.join(tmp, 'spec', 'project');
    fs.mkdirSync(path.join(proj, 'REQ-020-orders'), { recursive: true });
    fs.writeFileSync(path.join(proj, 'index.md'), '# Index\n', 'utf8');
    fs.writeFileSync(path.join(proj, 'REQ-020-orders', 'srs.md'), '# REQ-020 Orders\n\n## 驗收條件\n- [x] Create order returns 201\n', 'utf8');
    fs.writeFileSync(path.join(proj, 'REQ-020-orders', 'openapi.yaml'), `openapi: 3.0.3
paths:
    "/api/v2/orders":
      post:
        summary: Create order
`, 'utf8');
    fs.writeFileSync(path.join(proj, 'REQ-020-orders', 'db-schema.md'), `# DB Schema

## Overview
General notes

## \`orders\`
| id | UUID |
`, 'utf8');

    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': path.join(tmp, 'spec') } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const [req20] = loadAllTestCases(qaDir);
    const biz = req20.cases.find((c) => c.category === 'BIZ');
    const edge = req20.cases.find((c) => c.category === 'EDGE');
    assert.equal(biz.sourceRef, 'REQ-020-orders/openapi.yaml#/api/v2/orders');
    assert.equal(edge.sourceRef, 'REQ-020-orders/db-schema.md#orders');
    assert.equal(biz.preconditions.includes('Overview'), false);
    assert.equal(biz.preconditions.includes('orders'), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('30. exportHtml guards stale localStorage via baseUpdatedAt, resets testedAt on Pending, aligns CSV export, and rejects invalid --format', async () => {
  const html = exportHtml({
    runId: 'RUN-EXP-30',
    env: 'UAT',
    buildVersion: 'v2.1',
    updatedAt: '2026-12-10T10:00:00.000Z',
    items: [
      {
        tcId: 'TC-REQ001-BIZ-001',
        reqId: 'REQ-001',
        category: 'BIZ',
        isRegression: true,
        impactScope: 'REQ-002',
        risk: 'P0',
        title: 'Case 30',
        sourceRef: 'REQ-001/srs.md',
        preconditions: 'Pre',
        steps: 'Step',
        expectedResult: 'Exp',
        status: 'Pass',
        tester: 'Alice',
        testedAt: '2026-12-10T10:00:00.000Z'
      }
    ]
  }, 'en');

  assert.ok(html.includes('var PRINTABLE_ONLY = false;'));
  assert.ok(html.includes('baseUpdatedAt: RUN_DATA.updatedAt || RUN_DATA.createdAt'));
  assert.ok(html.includes('isStaleDraft'));
  assert.ok(html.includes("it.testedAt = '';"));
  assert.ok(html.includes("it.isRegression ? 'REG (' + (it.impactScope || 'impact') + ')' : 'No'"));

  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m);
  const tmpJs = path.join(os.tmpdir(), `sa-qa-inline30-${Date.now()}.js`);
  try {
    fs.writeFileSync(tmpJs, m[1], 'utf8');
    const syn = spawnSync(process.execPath, ['--check', tmpJs], { encoding: 'utf8' });
    assert.equal(syn.status, 0, syn.stderr);
  } finally {
    fs.rmSync(tmpJs, { force: true });
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-badfmt-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });
    const runRes = createTestRun({ cwd: qaDir, label: 'fmt-check' });
    const badExp = runExport({ cwd: qaDir, target: runRes.runId, flags: { format: 'xlsx' } });
    assert.equal(badExp.ok, false);
    assert.equal(badExp.reason, 'invalid_format');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('31. runSync matches runId case-insensitively, blocks path traversal, supports Korean defect column, and protects newer/executed items during --merge', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-sync31-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'ko', 'spec-dir': specDir } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    const runRes = createTestRun({ cwd: qaDir, label: 'UpperCaseRun' });
    const runId = runRes.runId;
    const tc1 = runRes.runData.items[0].tcId;
    const tc2 = runRes.runData.items[1].tcId;

    // Path traversal runId in JSON must be rejected
    const travJson = path.join(tmp, 'traversal.json');
    fs.writeFileSync(travJson, JSON.stringify({ runId: '../../etc', items: [] }), 'utf8');
    const travRes = runSync({ cwd: qaDir, fromPath: travJson });
    assert.equal(travRes.ok, false);
    assert.equal(travRes.reason, 'run_not_found');

    // Case-insensitive runId + Korean defect header ('결함') in CSV
    const koCsv = path.join(tmp, 'ko.csv');
    fs.writeFileSync(koCsv, `TC-ID,상태,테스터,테스트 시간,결함\n${tc1},Pass,Alice,2026-12-10T12:00:00.000Z,\n${tc2},Fail,Alice,2026-12-10T12:05:00.000Z,BUG-KO-9\n`, 'utf8');
    const syncKo = runSync({ cwd: qaDir, runId: runId.toLowerCase(), fromPath: koCsv });
    assert.equal(syncKo.ok, true);
    assert.equal(syncKo.runId, runId);

    // --merge must reject untouched N/A snapshot (no testedAt) and older timestamp snapshot
    const staleMergeJson = path.join(tmp, 'stale-merge.json');
    fs.writeFileSync(staleMergeJson, JSON.stringify({
      runId,
      items: [
        { tcId: tc1, status: 'N/A', tester: 'Bob' },
        { tcId: tc2, status: 'Pass', tester: 'Bob', testedAt: '2026-12-10T09:00:00.000Z' }
      ]
    }), 'utf8');
    const mergeRes = runSync({ cwd: qaDir, runId, fromPath: staleMergeJson, flags: { merge: true } });
    assert.equal(mergeRes.ok, true);
    assert.equal(mergeRes.updatedCount, 0);

    const after = loadAllTestRuns(qaDir).find((r) => r.runId === runId);
    assert.equal(after.items.find((i) => i.tcId === tc1).status, 'Pass');
    assert.equal(after.items.find((i) => i.tcId === tc2).status, 'Fail');
    assert.equal(after.items.find((i) => i.tcId === tc2).defectId, 'BUG-KO-9');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('32. config rejects invalid lang/format, CLI rejects missing flag values, upgrade detects corrupted config, and commit skips non-git workspace cleanly', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-cli32-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir } });

    // Invalid lang and format should NOT fallback and overwrite valid config
    const badLang = runConfigCommand({ cwd: qaDir, flags: { lang: 'fr-FR' } });
    assert.equal(badLang.ok, false);
    assert.equal(badLang.code, 'INVALID_LANG');
    assert.equal(readConfig(qaDir).lang, 'en');

    const badFmt = runConfigCommand({ cwd: qaDir, flags: { format: 'xlsx' } });
    assert.equal(badFmt.ok, false);
    assert.equal(badFmt.code, 'INVALID_FORMAT');

    // Missing flag value in CLI should fail exit 1 cleanly
    const missingVal = spawnSync(process.execPath, [BIN_PATH, 'run', '--req', '--no-export'], { cwd: qaDir, encoding: 'utf8' });
    assert.equal(missingVal.status, 1);
    assert.ok(missingVal.stderr.includes('Missing value for --req'));

    // Corrupted .sa-qa.json should return corrupted_config in runUpgrade
    fs.writeFileSync(path.join(qaDir, '.sa-qa.json'), '{ broken', 'utf8');
    const upgRes = runUpgrade({ cwd: qaDir });
    assert.equal(upgRes.ok, false);
    assert.equal(upgRes.reason, 'corrupted_config');

    // Non-git directory: runCommit fails cleanly without creating qa/index.md
    const nonGit = path.join(tmp, 'non-git');
    fs.mkdirSync(nonGit);
    const commitRes = await runCommit({ cwd: nonGit, flags: { 'no-push': true } });
    assert.equal(commitRes.ok, false);
    assert.equal(commitRes.reason, 'not_git_repo');
    assert.equal(fs.existsSync(path.join(nonGit, 'qa', 'index.md')), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('33. edge polish: invalid run --format leaves no orphan dir, runInit validates flags, HTML guards stale N/A, zero-indent/blank steps parsed safely, and ..filename sourceRef allowed', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-edge33-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    fs.writeFileSync(path.join(specDir, 'project', 'REQ-001-user-login', '..notes.md'), '# Notes\n', 'utf8');

    const badInitDir = path.join(tmp, 'bad-init');
    fs.mkdirSync(badInitDir);
    const badInitLang = await runInit({ cwd: badInitDir, flags: { lang: 'fr', 'spec-dir': specDir } });
    assert.equal(badInitLang.ok, false);
    assert.equal(badInitLang.code, 'INVALID_LANG');
    assert.equal(fs.existsSync(path.join(badInitDir, '.sa-qa.json')), false);

    const badInitFmt = await runInit({ cwd: badInitDir, flags: { lang: 'en', 'spec-dir': specDir, format: 'xlsx' } });
    assert.equal(badInitFmt.ok, false);
    assert.equal(badInitFmt.code, 'INVALID_FORMAT');

    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir, format: 'html' } });
    await runGen({ cwd: qaDir, flags: { all: true } });

    // CLI `sa-qa run badfmt --format xlsx` must fail BEFORE creating any RUN-* dir
    const badRunCli = spawnSync(process.execPath, [BIN_PATH, 'run', 'badfmt', '--format', 'xlsx'], { cwd: qaDir, encoding: 'utf8' });
    assert.equal(badRunCli.status, 1);
    assert.equal(loadAllTestRuns(qaDir).length, 0);

    // 0-indent numbered steps, blank numbered step ignored, and `..notes.md` sourceRef valid
    const casePath = path.join(qaDir, 'qa', 'test-cases', 'REQ-001-user-login.md');
    fs.writeFileSync(casePath, `# REQ-001 Login — Test Cases

- **REQ-ID**: \`REQ-001\`

## TC-REQ001-BIZ-001: Zero-indent numbered steps
- **category**: BIZ
- **risk**: P0
- **sourceRef**: \`REQ-001/..notes.md\`
- **executionMode**: api
- **steps**:
1. First zero-indent step
  2.   
  3. Second real step
- **expectedResult**: Succeeds
`, 'utf8');

    const parsed = parseTestCaseFile(casePath);
    assert.equal(parsed.cases[0].steps, '1. First zero-indent step\n3. Second real step');
    const verifyRes = await runVerify({ cwd: qaDir, flags: { json: true } });
    assert.equal(verifyRes.ok, true);

    // HTML includes guard against stale untouched N/A & script passes node --check
    const html = exportHtml({ runId: 'RUN-33', env: 'Staging', buildVersion: 'v1', items: [] }, 'en');
    assert.ok(html.includes("!(s.status === 'N/A' && !s.testedAt)"));
    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(m);
    const tmpJs = path.join(tmp, 'inline-33.js');
    fs.writeFileSync(tmpJs, m[1], 'utf8');
    const syn = spawnSync(process.execPath, ['--check', tmpJs], { encoding: 'utf8' });
    assert.equal(syn.status, 0, syn.stderr);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('34. exportHtml strips internal dirPath from RUN_DATA and runInit fails fast on invalid --format before prompting', async () => {
  const html = exportHtml({
    runId: 'RUN-PRIVACY-34',
    dirPath: '/Users/secret-dev/workspace/qa/test-runs/RUN-PRIVACY-34',
    env: 'Staging',
    buildVersion: 'v1.0.0',
    items: []
  }, 'en');
  assert.equal(html.includes('/Users/secret-dev'), false);
  assert.equal(html.includes('"dirPath"'), false);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-qa-test-34-'));
  try {
    const specDir = createMockSaSpec(path.join(tmp, 'upstream-spec'));
    const qaDir = path.join(tmp, 'qa-ws');
    fs.mkdirSync(qaDir);
    await runInit({ cwd: qaDir, flags: { lang: 'en', 'spec-dir': specDir, format: 'html' } });
    await runGen({ cwd: qaDir, flags: { all: true } });
    const runRes = createTestRun({ cwd: qaDir, label: 'privacy' });
    const expRes = runExport({ cwd: qaDir, target: runRes.runId, flags: { format: 'html' } });
    assert.equal(expRes.ok, true);
    const exportedHtml = fs.readFileSync(expRes.outputs[0].path, 'utf8');
    assert.equal(exportedHtml.includes(qaDir), false);
    assert.equal(exportedHtml.includes('"dirPath"'), false);

    // Fail-fast --format check before prompting for specDir
    const initDir = path.join(tmp, 'fail-fast');
    fs.mkdirSync(initDir);
    let promptCalls = 0;
    const badInit = await runInit({
      cwd: initDir,
      flags: { lang: 'en', format: 'xlsx' },
      promptFn: async () => {
        promptCalls++;
        return specDir;
      }
    });
    assert.equal(badInit.ok, false);
    assert.equal(badInit.code, 'INVALID_FORMAT');
    assert.equal(promptCalls, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
