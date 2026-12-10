'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { RUN_STATUSES, EXECUTOR_TYPES, readConfig } = require('./config');
const { t } = require('./i18n');
const {
  loadAllTestRuns,
  computeRunStats,
  renderRunChecklistMarkdown,
  renderDefectsMarkdown,
  rebuildQaIndex
} = require('./cases');

function unescapeCsvFormula(val) {
  const s = String(val === undefined || val === null ? '' : val);
  return /^'[=+@\t-]/.test(s) ? s.slice(1) : s;
}

function normalizeRunStatus(raw) {
  const cleaned = String(raw === undefined || raw === null ? '' : raw)
    .trim()
    .replace(/^'/, '')
    .split(/\s*\(/)[0]
    .trim();
  if (!cleaned) return '';
  if (RUN_STATUSES.includes(cleaned)) return cleaned;
  const low = cleaned.toLowerCase();
  if (low === 'pass' || low === 'passed' || low === '通過' || low === '通过' || low === '合格' || low === '통과') return 'Pass';
  if (low === 'fail' || low === 'failed' || low === '失敗' || low === '失败' || low === '不合格' || low === '실패') return 'Fail';
  if (low === 'blocked' || low === 'block' || low === '受阻' || low === '阻塞' || low === 'ブロック' || low === '차단') return 'Blocked';
  if (low === 'pending' || low === '未測' || low === '未测' || low === '未実施' || low === '대기') return 'Pending';
  if (low === 'n/a' || low === 'na' || low === '不適用' || low === '不适用' || low === '対象外' || low === '해당 없음' || low === '해당없음') return 'N/A';
  return null; // Explicitly invalid
}

function parseCsvRows(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function parseResultsFromFile(fromPath) {
  const raw = fs.readFileSync(fromPath, 'utf8');
  if (/\.json$/i.test(fromPath)) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch (err) {
      return { ok: false, reason: 'invalid_json', error: err && err.message ? err.message : 'Invalid JSON' };
    }
    const itemsRaw = Array.isArray(data) ? data : (data && (data.items || data.results));
    if (!Array.isArray(itemsRaw)) {
      return { ok: false, reason: 'invalid_json', error: 'JSON must be an array or contain an items/results array' };
    }
    const items = itemsRaw.map((it) => ({
      tcId: String((it && it.tcId) || '').trim(),
      status: it && it.status,
      tester: it && it.tester,
      executorType: it && it.executorType,
      humanVerified: it && it.humanVerified,
      testedAt: it && it.testedAt,
      actualResult: it && it.actualResult,
      defectId: it && it.defectId
    })).filter((it) => it.tcId);

    return {
      ok: true,
      meta: !Array.isArray(data) && data && typeof data === 'object'
        ? {
            runId: typeof data.runId === 'string' ? data.runId.trim() : '',
            env: typeof data.env === 'string' ? data.env.trim() : '',
            buildVersion: typeof data.buildVersion === 'string' ? data.buildVersion.trim() : ''
          }
        : { runId: '', env: '', buildVersion: '' },
      items
    };
  }

  // CSV format
  const rows = parseCsvRows(raw);
  if (rows.length < 2) return { ok: true, meta: { runId: '', env: '', buildVersion: '' }, items: [] };
  const header = rows[0].map((h) => String(h || '').trim());

  const allowFallback = header.length >= 20;
  const findCol = (patterns, fallbackIdx) => {
    const idx = header.findIndex((h) => patterns.some((re) => re.test(h)));
    if (idx >= 0) return idx;
    return allowFallback ? fallbackIdx : -1;
  };

  const idxTc = findCol([/TC-ID/i, /案例編號/, /用例编号/, /テストID/, /케이스 ID/], 0);
  const idxStatus = findCol([/Status/i, /測試狀態/, /测试状态/, /ステータス/, /상태/], 12);
  const idxTester = findCol([/^Tester$/i, /測試者/, /测试者/, /テスター/, /테스터/], 13);
  const idxExecType = findCol([/Executor Type/i, /執行者型態/, /执行者类型/, /実行者種別/, /실행자 유형/], 14);
  const idxVerified = findCol([/Human Verified/i, /人工覆核/, /人工复核/, /人手確認/, /수동 검증/], 15);
  const idxTestedAt = findCol([/Tested At/i, /測試時間/, /测试时间/, /テスト日時/, /테스트 시간/], 16);
  const idxActual = findCol([/Actual/i, /實際結果/, /实际结果/, /実績/, /실제 결과/], 18);
  const idxDefect = findCol([/Defect/i, /關聯缺陷/, /关联缺陷/, /不具合/, /결함/], 19);

  if (idxTc < 0) {
    return { ok: true, meta: { runId: '', env: '', buildVersion: '' }, items: [] };
  }

  const items = [];
  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    if (!cols || cols.length === 0) continue;
    const tcId = String(cols[idxTc] || '').trim();
    if (!tcId) continue;

    const patch = { tcId };
    if (idxStatus >= 0) patch.status = String(cols[idxStatus] || '').trim();
    if (idxTester >= 0) patch.tester = unescapeCsvFormula(String(cols[idxTester] || '').trim());
    if (idxExecType >= 0) {
      const execVal = String(cols[idxExecType] || '').trim();
      if (execVal) patch.executorType = execVal;
    }
    if (idxVerified >= 0) {
      const verifiedStr = String(cols[idxVerified] || '').trim().toLowerCase();
      if (verifiedStr !== '') {
        patch.humanVerified = verifiedStr === 'yes' || verifiedStr === 'true' || verifiedStr === '1';
      }
    }
    if (idxTestedAt >= 0) patch.testedAt = String(cols[idxTestedAt] || '').trim();
    if (idxActual >= 0) patch.actualResult = unescapeCsvFormula(String(cols[idxActual] || '').trim());
    if (idxDefect >= 0) patch.defectId = unescapeCsvFormula(String(cols[idxDefect] || '').trim());
    items.push(patch);
  }
  return { ok: true, meta: { runId: '', env: '', buildVersion: '' }, items };
}

function runSync({ cwd = process.cwd(), runId = null, fromPath = null, flags = {} } = {}) {
  const cfg = readConfig(cwd);
  const lang = cfg.lang;
  const sourceFile = fromPath || flags.from;

  if (!sourceFile) {
    console.error('Usage: sa-qa sync [run-id|latest] --from <result.json|result.csv>');
    return { ok: false, reason: 'missing_args' };
  }

  const absFrom = path.isAbsolute(sourceFile) ? sourceFile : path.join(cwd, sourceFile);
  if (!fs.existsSync(absFrom)) {
    console.error(`Result file not found: ${sourceFile}`);
    return { ok: false, reason: 'source_not_found', fromPath: sourceFile };
  }

  const parsed = parseResultsFromFile(absFrom);
  if (!parsed.ok) {
    console.error(`Failed to parse result file (${sourceFile}): ${parsed.error}`);
    return { ok: false, reason: parsed.reason, error: parsed.error };
  }

  const runs = loadAllTestRuns(cwd);
  let resolvedRunId = runId;
  let matchedRun = null;

  if (!resolvedRunId && parsed.meta.runId) {
    resolvedRunId = parsed.meta.runId;
  }

  if (resolvedRunId && String(resolvedRunId).toLowerCase() === 'latest') {
    if (runs.length === 0) {
      console.error('No test runs found in qa/test-runs/.');
      return { ok: false, reason: 'run_not_found', runId: 'latest' };
    }
    matchedRun = runs[runs.length - 1];
    resolvedRunId = matchedRun.runId;
  } else if (resolvedRunId) {
    matchedRun = runs.find((r) => String(r.runId || '').toUpperCase() === String(resolvedRunId).toUpperCase()) || null;
    if (matchedRun) {
      resolvedRunId = matchedRun.runId;
    }
  }

  if (!resolvedRunId) {
    console.error('Usage: sa-qa sync <run-id|latest> --from <result.json|result.csv>');
    return { ok: false, reason: 'missing_args' };
  }

  if (parsed.meta.runId && parsed.meta.runId.toUpperCase() !== String(resolvedRunId).toUpperCase() && !flags.force) {
    console.error(`⛔ Result file runId (${parsed.meta.runId}) does not match target run (${resolvedRunId}). Pass --force to override.`);
    return {
      ok: false,
      reason: 'run_id_mismatch',
      expected: resolvedRunId,
      actual: parsed.meta.runId
    };
  }

  let runDir = matchedRun ? matchedRun.dirPath : '';
  if (!runDir) {
    const isSafeRunDirName = /^[a-zA-Z0-9._-]+$/.test(resolvedRunId) && resolvedRunId !== '.' && resolvedRunId !== '..';
    if (!isSafeRunDirName) {
      console.error(`Test run not found: ${resolvedRunId}`);
      return { ok: false, reason: 'run_not_found', runId: resolvedRunId };
    }
    runDir = path.join(cwd, 'qa', 'test-runs', resolvedRunId);
  }
  const runJsonPath = path.join(runDir, 'run.json');
  if (!fs.existsSync(runJsonPath)) {
    console.error(`Test run not found: ${resolvedRunId}`);
    return { ok: false, reason: 'run_not_found', runId: resolvedRunId };
  }

  let runData;
  try {
    runData = JSON.parse(fs.readFileSync(runJsonPath, 'utf8'));
  } catch (err) {
    console.error(`Corrupted run.json in ${resolvedRunId}: ${err && err.message ? err.message : err}`);
    return { ok: false, reason: 'corrupted_run_json', runId: resolvedRunId };
  }

  const isMerge = Boolean(flags.merge);
  const byId = new Map(parsed.items.map((it) => [it.tcId, it]));
  const existingTcSet = new Set((runData.items || []).map((it) => it.tcId));
  const warnings = [];
  let updatedCount = 0;

  for (const incoming of parsed.items) {
    if (!existingTcSet.has(incoming.tcId)) {
      warnings.push({ type: 'UNKNOWN_TC_ID', tcId: incoming.tcId });
      console.warn(`⚠️ Unknown TC-ID in result file (not in ${resolvedRunId}): ${incoming.tcId}`);
    }
  }

  if (parsed.meta.env) runData.env = parsed.meta.env;
  if (parsed.meta.buildVersion) runData.buildVersion = parsed.meta.buildVersion;

  for (const item of runData.items || []) {
    const patch = byId.get(item.tcId);
    if (!patch) continue;

    // In --merge mode, protect already-executed items from untouched Pending/N/A snapshots or older timestamps
    if (isMerge) {
      const incomingNorm = (patch.status !== undefined && patch.status !== '')
        ? normalizeRunStatus(patch.status)
        : '';
      if (incomingNorm === 'Pending' && item.status !== 'Pending') {
        continue;
      }
      if (incomingNorm === 'N/A' && !patch.testedAt && item.status !== 'Pending' && item.status !== 'N/A') {
        continue;
      }
      const existingTs = item.testedAt ? Date.parse(item.testedAt) : Number.NaN;
      const incomingTs = patch.testedAt ? Date.parse(patch.testedAt) : Number.NaN;
      if (!Number.isNaN(existingTs) && !Number.isNaN(incomingTs) && incomingTs < existingTs) {
        continue;
      }
    }

    let itemChanged = false;

    if (patch.status !== undefined && patch.status !== '') {
      const normalized = normalizeRunStatus(patch.status);
      if (normalized === null) {
        warnings.push({ type: 'INVALID_STATUS', tcId: item.tcId, value: patch.status });
        console.warn(`⚠️ Ignored invalid status for ${item.tcId}: "${patch.status}"`);
      } else if (normalized && item.status !== normalized) {
        if (!(isMerge && normalized === 'Pending' && item.status !== 'Pending')) {
          item.status = normalized;
          itemChanged = true;
        }
      }
    }

    if (patch.tester !== undefined && patch.tester !== '' && item.tester !== patch.tester) {
      item.tester = patch.tester;
      itemChanged = true;
    }
    if (patch.executorType && EXECUTOR_TYPES.includes(patch.executorType) && item.executorType !== patch.executorType) {
      item.executorType = patch.executorType;
      itemChanged = true;
    }
    if (typeof patch.humanVerified === 'boolean' && Boolean(item.humanVerified) !== patch.humanVerified) {
      if (!(isMerge && patch.humanVerified === false && item.humanVerified === true)) {
        item.humanVerified = patch.humanVerified;
        itemChanged = true;
      }
    }
    if (patch.testedAt && item.testedAt !== patch.testedAt) {
      item.testedAt = patch.testedAt;
      itemChanged = true;
    } else if (itemChanged && item.status !== 'Pending' && !item.testedAt) {
      item.testedAt = new Date().toISOString();
    }
    if (patch.actualResult !== undefined && (item.actualResult || '') !== patch.actualResult) {
      if (!(isMerge && patch.actualResult === '' && Boolean(item.actualResult))) {
        item.actualResult = patch.actualResult;
        itemChanged = true;
      }
    }
    if (patch.defectId !== undefined && (item.defectId || '') !== patch.defectId) {
      if (!(isMerge && patch.defectId === '' && Boolean(item.defectId))) {
        item.defectId = patch.defectId;
        itemChanged = true;
      }
    }

    if (itemChanged) {
      updatedCount++;
    }
  }

  runData.updatedAt = new Date().toISOString();
  const activeLang = runData.lang || lang;
  fs.writeFileSync(runJsonPath, JSON.stringify(runData, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(runDir, 'checklist.md'), renderRunChecklistMarkdown(runData, activeLang), 'utf8');
  fs.writeFileSync(path.join(runDir, 'defects.md'), renderDefectsMarkdown(runData, activeLang), 'utf8');
  rebuildQaIndex(cwd, lang);

  const stats = computeRunStats(runData.items);
  console.log(t(lang, 'syncDone', resolvedRunId, updatedCount, stats.Pass, stats.Fail, stats.Blocked));
  if (stats.p0Blocking > 0 || stats.p1Blocking > 0) {
    console.warn(`⚠️ Release Gate Warning: P0 blocking=${stats.p0Blocking}, P1 blocking=${stats.p1Blocking}`);
  }

  return { ok: true, runId: resolvedRunId, updatedCount, stats, warnings };
}

module.exports = {
  normalizeRunStatus,
  parseCsvRows,
  parseResultsFromFile,
  runSync
};
