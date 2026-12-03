'use strict';

const fs = require('node:fs');
const path = require('node:path');

const pkgJson = require('../package.json');

const PACKAGE_NAME = '@loviusc/sa-qa';
const CLI_NAME = 'sa-qa';
const VERSION = pkgJson.version || '0.1.0';
const DEFAULT_MODE = 'workbench';
const SUPPORTED_LANGS = ['zh-TW', 'zh-CN', 'en', 'ja', 'ko'];
const DEFAULT_LANG = 'zh-TW';
const EXPORT_FORMATS = ['html', 'csv', 'pdf', 'md'];
const DEFAULT_EXPORT = 'html';
const TEST_CATEGORIES = ['UI', 'BIZ', 'FLOW', 'EDGE', 'PERM'];
const RISK_LEVELS = ['P0', 'P1', 'P2', 'P3'];
const RUN_STATUSES = ['Pending', 'Pass', 'Fail', 'Blocked', 'N/A'];
const EXECUTOR_TYPES = ['human', 'ai'];
const EXECUTION_MODES = ['manual', 'api', 'ui-browser'];
const CONFIG_FILE = '.sa-qa.json';

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function defaultConfig(overrides = {}) {
  return {
    tool: PACKAGE_NAME,
    version: VERSION,
    lang: DEFAULT_LANG,
    mode: DEFAULT_MODE,
    specDir: '',
    defaultExport: DEFAULT_EXPORT,
    categories: [...TEST_CATEGORIES],
    updatedAt: new Date().toISOString(),
    ...overrides
  };
}

function readConfig(cwd = process.cwd()) {
  const cfgPath = path.join(cwd, CONFIG_FILE);
  if (!fs.existsSync(cfgPath)) {
    return defaultConfig({ exists: false });
  }
  try {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const lang = SUPPORTED_LANGS.includes(raw.lang) ? raw.lang : DEFAULT_LANG;
    const fmt = EXPORT_FORMATS.includes(raw.defaultExport) ? raw.defaultExport : DEFAULT_EXPORT;
    return {
      ...defaultConfig(),
      ...raw,
      lang,
      defaultExport: fmt,
      categories: Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : [...TEST_CATEGORIES],
      exists: true
    };
  } catch (_) {
    return defaultConfig({ exists: false, corrupted: true });
  }
}

function writeConfig(cwd = process.cwd(), updates = {}) {
  const current = readConfig(cwd);
  const { exists, corrupted, ...cleanCurrent } = current;
  const next = {
    ...cleanCurrent,
    ...updates,
    tool: PACKAGE_NAME,
    version: VERSION,
    mode: DEFAULT_MODE,
    updatedAt: new Date().toISOString()
  };
  const cfgPath = path.join(cwd, CONFIG_FILE);
  fs.writeFileSync(cfgPath, JSON.stringify(next, null, 2) + '\n', 'utf8');
  return next;
}

function formatDateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

module.exports = {
  PACKAGE_NAME,
  CLI_NAME,
  VERSION,
  DEFAULT_MODE,
  SUPPORTED_LANGS,
  DEFAULT_LANG,
  EXPORT_FORMATS,
  DEFAULT_EXPORT,
  TEST_CATEGORIES,
  RISK_LEVELS,
  RUN_STATUSES,
  EXECUTOR_TYPES,
  EXECUTION_MODES,
  CONFIG_FILE,
  ensureDir,
  defaultConfig,
  readConfig,
  writeConfig,
  formatDateStamp
};
