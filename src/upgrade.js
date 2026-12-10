'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { VERSION, readConfig, writeConfig } = require('./config');
const { t } = require('./i18n');
const { renderWorkspaceAgentsMd } = require('./init');

function runUpgrade({ cwd = process.cwd(), flags = {} } = {}) {
  const cfg = readConfig(cwd);
  const lang = cfg.lang;
  const dryRun = Boolean(flags['dry-run']);

  if (cfg.corrupted) {
    console.error('Corrupted .sa-qa.json. Fix JSON syntax before running `sa-qa upgrade`.');
    return { ok: false, reason: 'corrupted_config' };
  }

  if (!cfg.exists) {
    console.error('Workspace is not initialized (.sa-qa.json not found). Run `sa-qa init` first.');
    return { ok: false, reason: 'not_initialized' };
  }

  const agentsPath = path.join(cwd, 'AGENTS.md');
  const nextAgents = renderWorkspaceAgentsMd(lang, cfg.specDir);

  if (dryRun) {
    console.log(`[dry-run] Would upgrade .sa-qa.json to v${VERSION} (preserve lang=${lang}, specDir=${cfg.specDir || '(unset)'}) and update AGENTS.md.`);
    return { ok: true, dryRun: true, version: VERSION, lang, specDir: cfg.specDir };
  }

  writeConfig(cwd, { lang, specDir: cfg.specDir, defaultExport: cfg.defaultExport });
  fs.writeFileSync(agentsPath, nextAgents, 'utf8');

  console.log(t(lang, 'upgradeDone', VERSION));
  return { ok: true, dryRun: false, version: VERSION, lang, specDir: cfg.specDir };
}

module.exports = { runUpgrade };
