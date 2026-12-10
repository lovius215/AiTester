'use strict';

const { PACKAGE_NAME, CLI_NAME, VERSION, EXPORT_FORMATS, readConfig } = require('./config');
const { runInit, runConfigCommand } = require('./init');
const { runGen, createTestRun } = require('./cases');
const { runExport } = require('./exporter');
const { runSync } = require('./sync');
const { runDiff } = require('./diff');
const { runVerify, runStatus } = require('./validator');
const { runCommit } = require('./git');
const { runUpgrade } = require('./upgrade');
const { runInstructions, runRules, runTemplates } = require('./instructions');

const VALUE_FLAGS = new Set([
  'lang',
  'spec-dir',
  'specDir',
  'format',
  'risk',
  'req',
  'env',
  'build',
  'tester',
  'label',
  'output',
  'from',
  'from-failed',
  'browser',
  'm'
]);

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  const missingValueFlags = [];

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      flags.help = true;
      continue;
    }
    if (token === '-v' || token === '--version') {
      flags.version = true;
      continue;
    }
    if (token === '-m') {
      if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        flags.m = argv[++i];
      } else {
        flags.m = '';
      }
      continue;
    }
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx > -1) {
        const k = token.slice(2, eqIdx);
        const v = token.slice(eqIdx + 1);
        flags[k] = v;
      } else {
        const k = token.slice(2);
        if (VALUE_FLAGS.has(k)) {
          if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
            flags[k] = argv[++i];
          } else {
            flags[k] = '';
            missingValueFlags.push(k);
          }
        } else {
          flags[k] = true;
        }
      }
      continue;
    }
    positionals.push(token);
  }

  return {
    command: positionals[0] || 'help',
    target: positionals[1] || null,
    rest: positionals.slice(2),
    flags,
    missingValueFlags
  };
}

function printHelp() {
  console.log(`${PACKAGE_NAME} (${CLI_NAME}) v${VERSION}
Zero-dependency QA test design & verification CLI workbench powered by @loviusc/sa-spec

Usage:
  ${CLI_NAME} init [--lang zh-TW|zh-CN|en|ja|ko] [--spec-dir <path>] [--format html|csv|pdf|md]
  ${CLI_NAME} config [--spec-dir <path>] [--lang <code>] [--format html|csv|pdf|md]
  ${CLI_NAME} gen [REQ-xxx|--all] [--spec-dir <path>] [--force]
  ${CLI_NAME} run [label] [--req REQ-001] [--risk P0,P1] [--from-failed <run-id|latest>] [--env Staging] [--build v1.0.0] [--format html|csv|pdf|md] [--no-export]
  ${CLI_NAME} export <run-id|latest|REQ-xxx> [--format html|csv|pdf|md|all] [--risk P0,P1] [--output <path>]
  ${CLI_NAME} sync [run-id|latest] --from <result.json|result.csv> [--merge] [--force]
  ${CLI_NAME} diff [--spec-dir <path>] [--json]
  ${CLI_NAME} verify [--strict] [--skip-spec] [--json]
  ${CLI_NAME} commit [-m <message>] [--no-push]
  ${CLI_NAME} upgrade [--dry-run]
  ${CLI_NAME} status | doctor [--json]
  ${CLI_NAME} check [--self]
  ${CLI_NAME} instructions [init|plan|gen|run|sync|diff|commit|exec] [--with-rules] [--json]
  ${CLI_NAME} rules [name|all] [--list] [--json]
  ${CLI_NAME} templates [name] [--lang <code>] [--list] [--json]
`);
}

async function main(argv = process.argv.slice(2)) {
  const { command, target, flags, missingValueFlags } = parseArgs(argv);

  if (flags.version || command === 'version') {
    console.log(VERSION);
    return 0;
  }

  if (flags.help || command === 'help') {
    printHelp();
    return 0;
  }

  if (missingValueFlags.length > 0) {
    console.error(`Missing value for --${missingValueFlags[0]}`);
    return 1;
  }

  switch (command) {
    case 'init': {
      const res = await runInit({ flags });
      return res.ok ? 0 : 1;
    }
    case 'config': {
      const res = runConfigCommand({ flags });
      return res.ok ? 0 : 2;
    }
    case 'gen': {
      const res = await runGen({ target, flags });
      if (!res.ok) return res.code === 'SPEC_DIR_MISSING' ? 2 : 1;
      return 0;
    }
    case 'run': {
      if (flags.format && !flags['no-export']) {
        const rawFmt = String(flags.format).toLowerCase();
        if (rawFmt !== 'all' && !EXPORT_FORMATS.includes(rawFmt)) {
          console.error(`Invalid export format: ${flags.format}. Supported: ${EXPORT_FORMATS.join(', ')}, all`);
          return 1;
        }
      }
      const cfg = readConfig(process.cwd());
      const res = createTestRun({
        label: target || flags.label || 'manual',
        reqFilter: flags.req,
        riskFilter: flags.risk,
        fromFailed: flags['from-failed'],
        env: flags.env || 'Staging',
        buildVersion: flags.build || 'v0.1.0',
        tester: flags.tester || ''
      });
      if (!res.ok) {
        console.error(res.message);
        return 1;
      }
      if (!flags['no-export']) {
        const expRes = runExport({
          target: res.runId,
          flags: { ...flags, format: flags.format || cfg.defaultExport }
        });
        if (!expRes.ok) return 1;
      }
      return 0;
    }
    case 'export': {
      const res = runExport({ target, flags });
      return res.ok ? 0 : 1;
    }
    case 'sync': {
      const res = runSync({ runId: target, fromPath: flags.from, flags });
      return res.ok ? 0 : 1;
    }
    case 'diff': {
      const res = await runDiff({ flags });
      if (!res.ok) return res.code === 'SPEC_DIR_MISSING' ? 2 : 1;
      return 0;
    }
    case 'verify': {
      const res = await runVerify({ flags });
      return res.ok ? 0 : 1;
    }
    case 'commit': {
      const res = await runCommit({ message: target || flags.m, flags });
      return res.ok ? 0 : 1;
    }
    case 'upgrade':
    case 'update': {
      const res = runUpgrade({ flags });
      return res.ok ? 0 : 1;
    }
    case 'check': {
      if (flags.self) {
        const res = await runStatus({ subcommand: 'check', flags });
        return res.ok ? 0 : 1;
      }
      const res = await runVerify({ flags });
      return res.ok ? 0 : 1;
    }
    case 'status':
    case 'doctor': {
      const res = await runStatus({ subcommand: command, flags });
      return res.ok ? 0 : 1;
    }
    case 'instructions': {
      const res = runInstructions({ target, flags });
      return res ? 0 : 1;
    }
    case 'rules': {
      const res = runRules({ target, flags });
      return res.ok ? 0 : 1;
    }
    case 'templates': {
      const res = runTemplates({ target, flags });
      return res.ok ? 0 : 1;
    }
    default: {
      console.error(`Unknown command: ${command}`);
      printHelp();
      return 1;
    }
  }
}

module.exports = { parseArgs, main };
