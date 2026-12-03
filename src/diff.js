'use strict';

const { readConfig } = require('./config');
const { ensureValidSpecDir } = require('./spec-bridge');
const { loadAllTestCases } = require('./cases');

async function runDiff({ cwd = process.cwd(), flags = {}, promptFn = null } = {}) {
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
    if (flags.json) {
      console.log(JSON.stringify(specCheck, null, 2));
    } else {
      console.error(specCheck.message);
    }
    return specCheck;
  }

  const caseFiles = loadAllTestCases(cwd);
  const casesByReq = new Map(caseFiles.map((cf) => [cf.reqId.toUpperCase(), cf]));
  const deprecatedSet = new Set(specCheck.deprecatedIds.map((d) => d.toUpperCase()));

  const upToDate = [];
  const stale = [];
  const uncovered = [];
  const deprecated = [];

  for (const req of specCheck.reqs) {
    const existing = casesByReq.get(req.id.toUpperCase());
    if (!existing) {
      uncovered.push({ reqId: req.id, title: req.title, specHash: req.specHash, hasUi: req.hasUi });
    } else if (existing.specHash !== req.specHash) {
      stale.push({
        reqId: req.id,
        title: req.title,
        recordedHash: existing.specHash,
        currentHash: req.specHash,
        relatedReqs: req.relatedReqs
      });
    } else {
      upToDate.push({ reqId: req.id, title: req.title, specHash: req.specHash, caseCount: existing.cases.length });
    }
  }

  for (const cf of caseFiles) {
    if (deprecatedSet.has(cf.reqId.toUpperCase())) {
      deprecated.push({ reqId: cf.reqId, file: cf.fileName, reason: 'MOVED_TO_DEPRECATED' });
    }
  }

  const result = {
    ok: true,
    specDir: specCheck.specDir,
    detectedLang: specCheck.detectedLang,
    summary: {
      upToDate: upToDate.length,
      stale: stale.length,
      uncovered: uncovered.length,
      deprecated: deprecated.length
    },
    upToDate,
    stale,
    uncovered,
    deprecated
  };

  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`🔎 Spec Diff (${specCheck.specDir}):`);
    console.log(`  - UP_TO_DATE: ${upToDate.length}`);
    console.log(`  - STALE: ${stale.length}${stale.length ? ` (${stale.map((s) => s.reqId).join(', ')})` : ''}`);
    console.log(`  - UNCOVERED: ${uncovered.length}${uncovered.length ? ` (${uncovered.map((u) => u.reqId).join(', ')})` : ''}`);
    console.log(`  - DEPRECATED: ${deprecated.length}${deprecated.length ? ` (${deprecated.map((d) => d.reqId).join(', ')})` : ''}`);
  }

  return result;
}

module.exports = { runDiff };
