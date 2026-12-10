'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  PACKAGE_NAME,
  CLI_NAME,
  VERSION,
  SUPPORTED_LANGS,
  EXPORT_FORMATS,
  TEST_CATEGORIES,
  RISK_LEVELS,
  RUN_STATUSES,
  EXECUTOR_TYPES,
  EXECUTION_MODES,
  CONFIG_FILE,
  readConfig
} = require('./config');
const { t } = require('./i18n');
const { ensureValidSpecDir } = require('./spec-bridge');
const { loadAllTestCases, loadAllTestRuns, computeRunStats } = require('./cases');

function scanPlaceholdersInMarkdown(filePath, cwd) {
  const issues = [];
  const rel = path.relative(cwd, filePath);
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;
    const stripped = line.replace(/`+[^`]*`+/g, '');
    const match = stripped.match(/\{\{[^{}\r\n]+\}\}/);
    if (match) {
      issues.push({
        type: 'UNFILLED_PLACEHOLDER',
        file: rel,
        line: i + 1,
        detail: match[0]
      });
    }
  }
  return issues;
}

function listMarkdownFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...listMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(full);
    }
  }
  return files;
}

function isSafeExistingFile(baseDir, candidatePath) {
  if (!baseDir || !candidatePath) return false;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(candidatePath);
  const rel = path.relative(resolvedBase, resolvedTarget);
  if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) return false;
  return fs.existsSync(resolvedTarget) && fs.statSync(resolvedTarget).isFile();
}

function validateSourceRef(sourceRef, specCheck) {
  if (!sourceRef) return false;
  const rawPath = String(sourceRef).split('#')[0].trim();
  if (!rawPath) return false;

  const direct = path.join(specCheck.projectDir, rawPath);
  if (isSafeExistingFile(specCheck.projectDir, direct)) return true;

  // Allow REQ-001/srs.md shorthand resolving to REQ-001-slug/srs.md
  const parts = rawPath.split('/');
  if (parts.length >= 2) {
    const reqPrefix = parts[0].toUpperCase();
    const rest = parts.slice(1).join('/');
    const matchedReq = specCheck.reqs.find(
      (r) => r.id.toUpperCase() === reqPrefix || r.dirName.toUpperCase() === reqPrefix
    );
    if (matchedReq && isSafeExistingFile(matchedReq.dirPath, path.join(matchedReq.dirPath, rest))) {
      return true;
    }
  }
  return false;
}

async function runVerify({ cwd = process.cwd(), flags = {}, promptFn = null } = {}) {
  const cfg = readConfig(cwd);
  const lang = cfg.lang;
  const issues = [];
  const warnings = [];

  if (!flags.json) {
    console.log(t(lang, 'verifyStart'));
  }

  const cfgPath = path.join(cwd, CONFIG_FILE);
  if (!fs.existsSync(cfgPath)) {
    issues.push({ type: 'MISSING_CONFIG', file: '.sa-qa.json', detail: 'Run `sa-qa init` first.' });
  } else {
    let rawCfg = null;
    try {
      rawCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    } catch (err) {
      issues.push({ type: 'CORRUPTED_CONFIG', file: '.sa-qa.json', detail: err && err.message ? err.message : 'Invalid JSON' });
    }
    if (rawCfg !== null && (typeof rawCfg !== 'object' || Array.isArray(rawCfg))) {
      issues.push({ type: 'CORRUPTED_CONFIG', file: '.sa-qa.json', detail: '.sa-qa.json root must be a JSON object' });
    } else if (rawCfg) {
      if (!SUPPORTED_LANGS.includes(rawCfg.lang)) {
        issues.push({ type: 'INVALID_LANG', file: '.sa-qa.json', detail: String(rawCfg.lang) });
      }
      if (!EXPORT_FORMATS.includes(rawCfg.defaultExport)) {
        issues.push({ type: 'INVALID_EXPORT_FORMAT', file: '.sa-qa.json', detail: String(rawCfg.defaultExport) });
      }
    }
  }

  if (fs.existsSync(path.join(cwd, 'skills')) || fs.existsSync(path.join(cwd, 'rules'))) {
    warnings.push({
      type: 'LEGACY_SKILLS_RULES_DIR',
      detail: 'Workspace should stay clean without local skills/ or rules/ directories.'
    });
  }

  let specCheck = { ok: false, reqs: [], deprecatedIds: [] };
  if (!flags['skip-spec']) {
    specCheck = await ensureValidSpecDir({
      cwd,
      lang,
      overrideSpecDir: flags['spec-dir'] || flags.specDir,
      promptFn,
      ...(flags.json ? { interactive: false } : {})
    });
    if (!specCheck.ok) {
      issues.push({
        type: 'SPEC_DIR_MISSING',
        file: '.sa-qa.json',
        detail: specCheck.message
      });
    }
  }

  // Scan placeholders in qa/
  for (const mdFile of listMarkdownFiles(path.join(cwd, 'qa'))) {
    issues.push(...scanPlaceholdersInMarkdown(mdFile, cwd));
  }

  // Validate test-cases
  const seenTcIds = new Set();
  const caseFiles = loadAllTestCases(cwd);
  const reqMap = new Map((specCheck.reqs || []).map((r) => [r.id.toUpperCase(), r]));

  for (const cf of caseFiles) {
    const rel = path.relative(cwd, cf.file);
    if (cf.cases.length === 0) {
      issues.push({ type: 'EMPTY_CASE_FILE', file: rel, detail: 'No TC-* test cases found.' });
    }

    if (specCheck.ok && cf.reqId) {
      const upstream = reqMap.get(cf.reqId.toUpperCase());
      if (!upstream) {
        issues.push({
          type: 'ORPHAN_REQ',
          file: rel,
          detail: `Requirement ${cf.reqId} not found in upstream sa-spec.`
        });
      } else if (cf.specHash && upstream.specHash !== cf.specHash) {
        const msg = `Spec hash mismatch for ${cf.reqId} (recorded=${cf.specHash}, current=${upstream.specHash}).`;
        if (flags.strict) {
          issues.push({ type: 'STALE_SPEC_HASH', file: rel, detail: msg });
        } else {
          warnings.push({ type: 'STALE_SPEC_HASH', file: rel, detail: msg });
        }
      }
    }

    for (const c of cf.cases) {
      if (!/^TC-[A-Z0-9]+-(?:UI|BIZ|FLOW|EDGE|PERM)-\d{3,}$/.test(c.tcId)) {
        issues.push({ type: 'INVALID_TC_ID', file: rel, detail: c.tcId });
      }
      if (seenTcIds.has(c.tcId)) {
        issues.push({ type: 'DUPLICATE_TC_ID', file: rel, detail: c.tcId });
      }
      seenTcIds.add(c.tcId);

      if (!TEST_CATEGORIES.includes(c.category)) {
        issues.push({ type: 'INVALID_CATEGORY', file: rel, detail: `${c.tcId}: ${c.category}` });
      }
      const idCatMatch = String(c.tcId || '').match(/^TC-[A-Z0-9]+-(UI|BIZ|FLOW|EDGE|PERM)-\d{3,}$/);
      if (idCatMatch && idCatMatch[1] !== c.category) {
        issues.push({
          type: 'CATEGORY_MISMATCH',
          file: rel,
          detail: `${c.tcId} category "${c.category}" does not match TC-ID category "${idCatMatch[1]}"`
        });
      }
      if (!RISK_LEVELS.includes(c.risk)) {
        issues.push({ type: 'INVALID_RISK', file: rel, detail: `${c.tcId}: ${c.risk}` });
      }
      if (!EXECUTION_MODES.includes(c.executionMode)) {
        issues.push({ type: 'INVALID_EXECUTION_MODE', file: rel, detail: `${c.tcId}: ${c.executionMode}` });
      }
      if (!String(c.steps || '').trim()) {
        issues.push({ type: 'EMPTY_STEPS', file: rel, detail: `${c.tcId} has empty steps` });
      }
      if (!String(c.expectedResult || '').trim()) {
        issues.push({ type: 'EMPTY_EXPECTED_RESULT', file: rel, detail: `${c.tcId} has empty expectedResult` });
      }
      if (!c.sourceRef) {
        issues.push({ type: 'MISSING_SOURCE_REF', file: rel, detail: c.tcId });
      } else if (specCheck.ok && !validateSourceRef(c.sourceRef, specCheck)) {
        issues.push({ type: 'BROKEN_SOURCE_REF', file: rel, detail: `${c.tcId} -> ${c.sourceRef}` });
      }
    }
  }

  // Validate test-runs directly (never silently swallow malformed run.json)
  const runsRoot = path.join(cwd, 'qa', 'test-runs');
  if (fs.existsSync(runsRoot)) {
    for (const entry of fs.readdirSync(runsRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      const runDir = path.join(runsRoot, entry.name);
      const runJsonPath = path.join(runDir, 'run.json');
      const rel = path.relative(cwd, runJsonPath);

      if (!fs.existsSync(runJsonPath)) {
        issues.push({ type: 'MISSING_RUN_JSON', file: path.relative(cwd, runDir), detail: 'run.json is missing in test-run directory' });
        continue;
      }

      let run;
      try {
        run = JSON.parse(fs.readFileSync(runJsonPath, 'utf8'));
      } catch (err) {
        issues.push({ type: 'CORRUPTED_RUN_JSON', file: rel, detail: err && err.message ? err.message : 'Invalid JSON' });
        continue;
      }

      if (!run || typeof run !== 'object' || Array.isArray(run)) {
        issues.push({ type: 'CORRUPTED_RUN_JSON', file: rel, detail: 'run.json root must be a JSON object' });
        continue;
      }

      if (typeof run.runId !== 'string' || !run.runId.trim()) {
        issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: 'runId must be a non-empty string' });
      }
      if (typeof run.createdAt !== 'string' || Number.isNaN(Date.parse(run.createdAt))) {
        issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: 'createdAt must be a valid ISO date string' });
      }
      if (!Number.isInteger(run.schemaVersion) || run.schemaVersion < 1) {
        issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: 'schemaVersion must be an integer >= 1' });
      }
      if (!Array.isArray(run.items)) {
        issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: 'items must be an array' });
        continue;
      }

      const seenRunTcIds = new Set();
      for (let idx = 0; idx < run.items.length; idx++) {
        const it = run.items[idx];
        if (!it || typeof it !== 'object' || Array.isArray(it)) {
          issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: `items[${idx}] must be an object` });
          continue;
        }
        if (typeof it.tcId !== 'string' || !/^TC-[A-Z0-9]+-(?:UI|BIZ|FLOW|EDGE|PERM)-\d{3,}$/.test(it.tcId)) {
          issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: `items[${idx}].tcId invalid: ${it.tcId}` });
        } else {
          if (seenRunTcIds.has(it.tcId)) {
            issues.push({ type: 'DUPLICATE_RUN_TC_ID', file: rel, detail: it.tcId });
          }
          seenRunTcIds.add(it.tcId);
        }

        if (!TEST_CATEGORIES.includes(it.category)) {
          issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: `${it.tcId || idx}: invalid category ${it.category}` });
        }
        if (!RISK_LEVELS.includes(it.risk)) {
          issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: `${it.tcId || idx}: invalid risk ${it.risk}` });
        }
        if (!RUN_STATUSES.includes(it.status)) {
          issues.push({ type: 'INVALID_RUN_STATUS', file: rel, detail: `${it.tcId || idx}: ${it.status}` });
        }
        if (typeof it.executorType !== 'string' || !EXECUTOR_TYPES.includes(it.executorType)) {
          issues.push({ type: 'INVALID_EXECUTOR_TYPE', file: rel, detail: `${it.tcId || idx}: ${it.executorType}` });
        }
        if (it.humanVerified !== undefined && typeof it.humanVerified !== 'boolean') {
          issues.push({ type: 'INVALID_RUN_SCHEMA', file: rel, detail: `${it.tcId || idx}: humanVerified must be boolean` });
        }
        if (it.status === 'Fail' && !String(it.actualResult || '').trim() && !String(it.defectId || '').trim()) {
          warnings.push({ type: 'FAIL_WITHOUT_DETAILS', file: rel, detail: `${it.tcId} marked Fail without actualResult or defectId` });
        }
      }
    }
  }

  const ok = issues.length === 0;
  const result = { ok, issues, warnings, caseFileCount: caseFiles.length, totalCases: seenTcIds.size };

  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const w of warnings) {
      console.warn(`⚠️ [${w.type}] ${w.file ? `${w.file}: ` : ''}${w.detail}`);
    }
    if (ok) {
      console.log(t(lang, 'verifyPass'));
    } else {
      console.error(t(lang, 'verifyFail', issues.length));
      for (const iss of issues) {
        console.error(`  - [${iss.type}] ${iss.file || ''}${iss.line ? `#L${iss.line}` : ''}: ${iss.detail}`);
      }
    }
  }

  return result;
}

function runSelfCheck(repoRoot) {
  const requiredFiles = [
    'package.json',
    'bin/sa-qa.js',
    'src/config.js',
    'src/i18n.js',
    'src/spec-bridge.js',
    'src/init.js',
    'src/cases.js',
    'src/exporter.js',
    'src/sync.js',
    'src/diff.js',
    'src/validator.js',
    'src/instructions.js',
    'src/git.js',
    'src/upgrade.js',
    'src/cli.js',
    'templates/gitignore.template',
    'templates/rules/test-design.md',
    'templates/rules/risk-matrix.md',
    'templates/rules/spec-gaps.md',
    'templates/rules/export-and-sync.md',
    'templates/rules/ai-execution-guardrails.md',
    'templates/rules/review.md',
    'scripts/install.sh',
    'scripts/update.sh',
    'scripts/uninstall.sh',
    'scripts/install.bat',
    'scripts/update.bat',
    'scripts/uninstall.bat',
    'readme.md',
    'README.zh-TW.md',
    'README.zh-CN.md',
    'README.en.md',
    'README.ja.md',
    'README.ko.md',
    'docs/workflow.zh-TW.svg',
    'docs/workflow.zh-CN.svg',
    'docs/workflow.en.svg',
    'docs/workflow.ja.svg',
    'docs/workflow.ko.svg'
  ];

  const missing = requiredFiles.filter((f) => !fs.existsSync(path.join(repoRoot, f)));
  if (missing.length > 0) {
    console.error(`❌ Self-check failed. Missing package files: ${missing.join(', ')}`);
    return { ok: false, missing };
  }

  const jsFiles = requiredFiles.filter((f) => f.endsWith('.js'));
  for (const jf of jsFiles) {
    const res = spawnSync(process.execPath, ['--check', path.join(repoRoot, jf)], { encoding: 'utf8' });
    if (res.status !== 0) {
      console.error(`❌ Syntax error in ${jf}: ${res.stderr}`);
      return { ok: false, syntaxError: jf };
    }
  }

  console.log(`✅ ${PACKAGE_NAME}@${VERSION} self-check passed (${requiredFiles.length} core files & ${jsFiles.length} JS syntax checks verified).`);
  return { ok: true, checked: requiredFiles.length };
}

async function runStatus({ cwd = process.cwd(), subcommand = 'status', flags = {} } = {}) {
  if (flags.self) {
    return runSelfCheck(path.join(__dirname, '..'));
  }

  const cfg = readConfig(cwd);
  const lang = cfg.lang;
  const caseFiles = loadAllTestCases(cwd);
  const runs = loadAllTestRuns(cwd);
  const totalCases = caseFiles.reduce((sum, cf) => sum + cf.cases.length, 0);

  if (!flags.json) {
    console.log(t(lang, 'statusTitle'));
    console.log(`  - Package: ${PACKAGE_NAME} v${VERSION} (${CLI_NAME})`);
    console.log(`  - Locked Language: ${cfg.lang}`);
    console.log(`  - Default Export: ${cfg.defaultExport}`);
    console.log(`  - Upstream specDir: ${cfg.specDir || '(unset)'}`);
    console.log(`  - Test Case Files: ${caseFiles.length} (${totalCases} cases)`);
    console.log(`  - Test Runs: ${runs.length}`);
    for (const r of runs) {
      const st = computeRunStats(r.items);
      console.log(`    * ${r.runId}: ${st.passRate}% Pass (${st.Pass}/${st.applicable}, Fail=${st.Fail}, Blocked=${st.Blocked})`);
    }
  }

  if (subcommand === 'doctor') {
    const { findBrowserExecutable } = require('./exporter');
    const { hasGitInstalled } = require('./git');
    const browser = findBrowserExecutable();
    const specCheck = await ensureValidSpecDir({
      cwd,
      lang,
      ...(flags.json ? { interactive: false } : {})
    });
    const doctorInfo = {
      node: process.version,
      git: hasGitInstalled(),
      pdfBrowser: browser || 'not found (will fallback to printable HTML)',
      specDirValid: specCheck.ok,
      specDir: cfg.specDir || '(unset)'
    };
    if (flags.json) {
      console.log(JSON.stringify(doctorInfo, null, 2));
    } else {
      console.log(`  - Node.js: ${doctorInfo.node}`);
      console.log(`  - Git: ${doctorInfo.git ? 'installed' : 'missing'}`);
      console.log(`  - PDF Browser: ${doctorInfo.pdfBrowser}`);
      console.log(`  - specDir Health: ${doctorInfo.specDirValid ? '✅ valid' : '⚠️ missing/invalid'}`);
    }
    return { ok: true, ...doctorInfo };
  }

  const summary = {
    ok: true,
    package: PACKAGE_NAME,
    version: VERSION,
    lang: cfg.lang,
    defaultExport: cfg.defaultExport,
    specDir: cfg.specDir,
    caseFiles: caseFiles.length,
    totalCases,
    runs: runs.length
  };
  if (flags.json) {
    console.log(JSON.stringify(summary, null, 2));
  }
  return summary;
}

module.exports = {
  runVerify,
  runSelfCheck,
  runStatus
};
