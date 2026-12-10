'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const readline = require('node:readline/promises');
const { readConfig, writeConfig } = require('./config');
const { t } = require('./i18n');

async function defaultPromptFn(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await rl.question(question);
  } finally {
    rl.close();
  }
}

function resolveSpecDir(cwd, specDir) {
  if (!specDir || !String(specDir).trim()) return '';
  const raw = String(specDir).trim();
  return path.isAbsolute(raw) ? path.normalize(raw) : path.resolve(cwd, raw);
}

function toStoredSpecDir(cwd, resolvedRoot) {
  const rel = path.relative(cwd, resolvedRoot);
  if (!rel) return '.';
  if (!rel.startsWith('..') || rel.split(path.sep).filter((p) => p === '..').length <= 3) {
    return rel;
  }
  return resolvedRoot;
}

function detectUpstreamLang(projectDir) {
  const sysPath = path.join(projectDir, 'system-spec.md');
  if (!fs.existsSync(sysPath)) return 'unknown';
  const content = fs.readFileSync(sysPath, 'utf8');
  const parenMatch = content.match(/\((zh-TW|zh-CN|en|ja|ko)\)/);
  if (parenMatch) return parenMatch[1];
  const tokenMatch = content.match(/(?:^|[\s:：`(])(zh-TW|zh-CN|en|ja|ko)(?:$|[\s),.`])/m);
  if (tokenMatch) return tokenMatch[1];
  if (/English/i.test(content)) return 'en';
  if (/简体中文/.test(content)) return 'zh-CN';
  if (/繁體中文/.test(content)) return 'zh-TW';
  if (/日本語/.test(content)) return 'ja';
  if (/한국어/.test(content)) return 'ko';
  return 'unknown';
}

function listFilesRecursive(dirPath, base = dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const results = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'Thumbs.db' || entry.name === 'desktop.ini') {
      continue;
    }
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, base));
    } else if (entry.isFile()) {
      results.push(path.relative(base, full).replace(/\\/g, '/'));
    }
  }
  return results;
}

function computeReqSpecHash(reqDir, files) {
  const hash = crypto.createHash('sha256');
  for (const rel of files) {
    const full = path.join(reqDir, rel);
    hash.update(rel);
    hash.update('\0');
    hash.update(fs.readFileSync(full));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 12);
}

function extractTitleFromSrs(srsContent, fallbackSlug) {
  const match = String(srsContent || '').match(/^#\s+(?:REQ-\d+\s+)?(.+)$/m);
  return match ? match[1].trim() : fallbackSlug;
}

function extractStatusFromSrs(srsContent) {
  const match = String(srsContent || '').match(/(?:狀態|状态|Status|ステータス|상태)\s*[:：]\s*([^\r\n]+)/i);
  return match ? match[1].trim() : 'Unknown';
}

const NON_TABLE_HEADINGS = new Set([
  'overview',
  'summary',
  'notes',
  'note',
  'migration',
  'migrations',
  'index',
  'indexes',
  'constraints',
  'changelog',
  'schema',
  'tables',
  'relations',
  'relationships'
]);

function detectHasUi(reqDir, handoffContent, files, srsContent = '') {
  const noUiPattern = /(無\s*UI\s*介面需求|无\s*UI\s*界面需求|No\s*UI\s*(?:interface\s*)?requirements?|UI\s*なし|UI\s*인터페이스\s*없음)/i;
  if (noUiPattern.test(handoffContent || '') || noUiPattern.test(srsContent || '')) {
    return false;
  }
  if (files.some((f) => f === 'uml/wireframe.puml' || f.endsWith('wireframe.puml'))) {
    return true;
  }
  const uiSpecPattern = /(^##\s+(?:UI\b|畫面|画面|Screen|Wireframe)|畫面規格|画面规格|畫面元素|画面元素|UI\s*規格|UI\s*仕様|UI\s*명세)/im;
  if (uiSpecPattern.test(srsContent || '') || uiSpecPattern.test(handoffContent || '')) {
    return true;
  }
  return false;
}

function extractEndpointsFromOpenApi(openapiText) {
  const matches = String(openapiText || '').match(/^\s{2,}['"]?(\/[^\s:'"]+)['"]?\s*:/gm) || [];
  const seen = new Set();
  for (const m of matches) {
    const cleaned = m.trim().replace(/:$/, '').trim().replace(/^['"]|['"]$/g, '');
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
    }
  }
  return Array.from(seen);
}

function extractTablesFromDbSchema(dbText) {
  const matches = String(dbText || '').match(/^##\s+`?([a-zA-Z][a-zA-Z0-9_]*)`?\s*$/gm) || [];
  const seen = new Set();
  for (const m of matches) {
    const name = m.replace(/^##\s+/, '').replace(/`/g, '').trim();
    if (name && !NON_TABLE_HEADINGS.has(name.toLowerCase()) && !seen.has(name)) {
      seen.add(name);
    }
  }
  return Array.from(seen);
}

function extractEntitiesForImpact(reqDir, files) {
  const entities = new Set();
  if (files.includes('openapi.yaml')) {
    const api = fs.readFileSync(path.join(reqDir, 'openapi.yaml'), 'utf8');
    for (const ep of extractEndpointsFromOpenApi(api)) {
      entities.add(`api:${ep}`);
    }
  }
  if (files.includes('db-schema.md')) {
    const db = fs.readFileSync(path.join(reqDir, 'db-schema.md'), 'utf8');
    for (const tbl of extractTablesFromDbSchema(db)) {
      entities.add(`db:${tbl}`);
    }
  }
  return entities;
}

function scanRequirements(projectDir) {
  if (!fs.existsSync(projectDir)) return { reqs: [], deprecatedIds: [] };
  const entries = fs.readdirSync(projectDir, { withFileTypes: true });
  const reqDirs = entries
    .filter((e) => e.isDirectory() && /^REQ-\d+/i.test(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const reqs = [];
  const entityMap = new Map();

  for (const dirEntry of reqDirs) {
    const fullDir = path.join(projectDir, dirEntry.name);
    const idMatch = dirEntry.name.match(/^(REQ-\d+)(?:-(.+))?$/i);
    const id = idMatch ? idMatch[1].toUpperCase() : dirEntry.name;
    const slug = idMatch && idMatch[2] ? idMatch[2] : dirEntry.name.toLowerCase();
    const files = listFilesRecursive(fullDir);
    const srsPath = path.join(fullDir, 'srs.md');
    const handoffPath = path.join(fullDir, 'handoff.md');
    const srsContent = fs.existsSync(srsPath) ? fs.readFileSync(srsPath, 'utf8') : '';
    const handoffContent = fs.existsSync(handoffPath) ? fs.readFileSync(handoffPath, 'utf8') : '';
    const specHash = computeReqSpecHash(fullDir, files);
    const entities = extractEntitiesForImpact(fullDir, files);
    for (const ent of entities) {
      if (!entityMap.has(ent)) entityMap.set(ent, []);
      entityMap.get(ent).push(id);
    }

    reqs.push({
      id,
      slug,
      dirName: dirEntry.name,
      dirPath: fullDir,
      title: extractTitleFromSrs(srsContent, slug),
      status: extractStatusFromSrs(srsContent),
      hasUi: detectHasUi(fullDir, handoffContent, files, srsContent),
      files,
      specHash,
      entities: Array.from(entities),
      relatedReqs: []
    });
  }

  for (const req of reqs) {
    const related = new Set();
    for (const ent of req.entities) {
      for (const peer of entityMap.get(ent) || []) {
        if (peer !== req.id) related.add(peer);
      }
    }
    req.relatedReqs = Array.from(related).sort();
  }

  const deprecatedDir = path.join(projectDir, '_deprecated');
  const deprecatedIds = [];
  if (fs.existsSync(deprecatedDir)) {
    for (const entry of fs.readdirSync(deprecatedDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const m = entry.name.match(/^(REQ-\d+)/i);
        if (m) deprecatedIds.push(m[1].toUpperCase());
      }
    }
  }

  return { reqs, deprecatedIds: deprecatedIds.sort() };
}

function validateSpecDir(resolvedPath) {
  if (!resolvedPath || !fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isDirectory()) {
    return { valid: false, error: 'DIRECTORY_NOT_FOUND' };
  }

  // Support pointing to sa-spec repo root (with project/) or directly to project/
  const candidateProjectDir = fs.existsSync(path.join(resolvedPath, 'project'))
    && fs.statSync(path.join(resolvedPath, 'project')).isDirectory()
    ? path.join(resolvedPath, 'project')
    : resolvedPath;

  const specRoot = candidateProjectDir === resolvedPath
    ? path.dirname(resolvedPath)
    : resolvedPath;

  const hasIndex = fs.existsSync(path.join(candidateProjectDir, 'index.md'));
  const hasSystemSpec = fs.existsSync(path.join(candidateProjectDir, 'system-spec.md'));
  const { reqs, deprecatedIds } = scanRequirements(candidateProjectDir);

  if (!hasIndex && !hasSystemSpec && reqs.length === 0) {
    return { valid: false, error: 'NOT_A_SA_SPEC_DIR' };
  }

  return {
    valid: true,
    specRoot: candidateProjectDir === resolvedPath ? resolvedPath : specRoot,
    projectDir: candidateProjectDir,
    detectedLang: detectUpstreamLang(candidateProjectDir),
    reqs,
    deprecatedIds
  };
}

/**
 * Ensures .sa-qa.json points to an existing, valid sa-spec directory.
 * If missing/invalid:
 * - Interactive / promptFn provided: stops current action, prompts user for a new path, validates and persists.
 * - Non-interactive: stops safely with SPEC_DIR_MISSING.
 */
async function ensureValidSpecDir({
  cwd = process.cwd(),
  lang = null,
  overrideSpecDir = null,
  promptFn = null,
  interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY)
} = {}) {
  const cfg = readConfig(cwd);
  const activeLang = lang || cfg.lang;
  const candidateRaw = overrideSpecDir || cfg.specDir || '';
  const resolved = resolveSpecDir(cwd, candidateRaw);
  const check = validateSpecDir(resolved);

  if (check.valid) {
    if (overrideSpecDir && cfg.exists) {
      const stored = toStoredSpecDir(cwd, check.specRoot);
      const updatedCfg = writeConfig(cwd, { specDir: stored });
      const { renderWorkspaceAgentsMd } = require('./init');
      fs.writeFileSync(path.join(cwd, 'AGENTS.md'), renderWorkspaceAgentsMd(updatedCfg.lang, stored), 'utf8');
    }
    return {
      ok: true,
      specDir: candidateRaw || '.',
      ...check
    };
  }

  const canAsk = typeof promptFn === 'function' || interactive;
  if (!canAsk) {
    return {
      ok: false,
      code: 'SPEC_DIR_MISSING',
      currentSpecDir: candidateRaw || '(unset)',
      error: check.error || 'DIRECTORY_NOT_FOUND',
      actionRequired: 'STOP_AND_ASK_USER_FOR_SPEC_DIR',
      message: t(activeLang, 'specDirMissingStop', candidateRaw || '(unset)')
    };
  }

  const askFn = typeof promptFn === 'function' ? promptFn : defaultPromptFn;
  let currentInput = candidateRaw || '(unset)';
  for (let attempt = 0; attempt < 5; attempt++) {
    const answer = await askFn(t(activeLang, 'askSpecDirMissingPrompt', currentInput));
    const trimmed = String(answer || '').trim();
    if (!trimmed) {
      currentInput = '(empty)';
      continue;
    }
    const nextResolved = resolveSpecDir(cwd, trimmed);
    const nextCheck = validateSpecDir(nextResolved);
    if (nextCheck.valid) {
      const stored = toStoredSpecDir(cwd, nextCheck.specRoot);
      if (cfg.exists) {
        const updatedCfg = writeConfig(cwd, { specDir: stored });
        const { renderWorkspaceAgentsMd } = require('./init');
        fs.writeFileSync(path.join(cwd, 'AGENTS.md'), renderWorkspaceAgentsMd(updatedCfg.lang, stored), 'utf8');
      }
      console.log(t(activeLang, 'specDirUpdated', stored));
      return {
        ok: true,
        updated: true,
        specDir: stored,
        ...nextCheck
      };
    }
    currentInput = trimmed;
  }

  return {
    ok: false,
    code: 'SPEC_DIR_MISSING',
    currentSpecDir: currentInput,
    error: 'MAX_ATTEMPTS_EXCEEDED',
    actionRequired: 'STOP_AND_ASK_USER_FOR_SPEC_DIR',
    message: t(activeLang, 'specDirMissingStop', currentInput)
  };
}

module.exports = {
  NON_TABLE_HEADINGS,
  extractEndpointsFromOpenApi,
  extractTablesFromDbSchema,
  resolveSpecDir,
  toStoredSpecDir,
  detectUpstreamLang,
  scanRequirements,
  validateSpecDir,
  ensureValidSpecDir
};
