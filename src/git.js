'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { readConfig } = require('./config');
const { t } = require('./i18n');

function runGit(args, cwd = process.cwd()) {
  return spawnSync('git', args, { cwd, encoding: 'utf8' });
}

function hasGitInstalled() {
  const res = spawnSync('git', ['--version'], { encoding: 'utf8' });
  return res.status === 0;
}

function isGitRepo(cwd = process.cwd()) {
  const res = runGit(['rev-parse', '--is-inside-work-tree'], cwd);
  return res.status === 0 && String(res.stdout).trim() === 'true';
}

function ensureGitInit(cwd = process.cwd()) {
  if (!hasGitInstalled()) {
    return { installed: false, initialized: false };
  }
  if (isGitRepo(cwd)) {
    return { installed: true, initialized: true, alreadyRepo: true };
  }
  const initRes = runGit(['init'], cwd);
  return { installed: true, initialized: initRes.status === 0, alreadyRepo: false };
}

function hasConflictMarkers(content) {
  const normalized = String(content || '').replace(/\r\n/g, '\n');
  return /^<{7}(?:\s|$)/m.test(normalized)
    || /^>{7}(?:\s|$)/m.test(normalized)
    || /^\|{7}(?:\s|$)/m.test(normalized);
}

function findConflictFiles(cwd = process.cwd()) {
  const conflicts = new Set();
  const checkDirs = ['qa', 'project'];
  const rootFiles = ['.sa-qa.json', 'AGENTS.md', 'readme.md', '.gitignore'];

  const scanFile = (fullPath) => {
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) return;
    const content = fs.readFileSync(fullPath, 'utf8');
    if (hasConflictMarkers(content)) {
      conflicts.add(path.relative(cwd, fullPath).replace(/\\/g, '/'));
    }
  };

  for (const rf of rootFiles) {
    scanFile(path.join(cwd, rf));
  }

  const scanDir = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(full);
      } else if (entry.isFile() && /\.(md|json|csv|html|yaml|yml|puml|txt)$/i.test(entry.name)) {
        scanFile(full);
      }
    }
  };
  for (const d of checkDirs) {
    scanDir(path.join(cwd, d));
  }

  if (isGitRepo(cwd)) {
    const unmerged = runGit(['diff', '--name-only', '--diff-filter=U'], cwd);
    if (unmerged.status === 0 && unmerged.stdout) {
      for (const line of unmerged.stdout.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed) conflicts.add(trimmed.replace(/\\/g, '/'));
      }
    }
  }

  return Array.from(conflicts).sort();
}

function getDefaultRemote(cwd = process.cwd()) {
  const res = runGit(['remote'], cwd);
  if (res.status !== 0) return null;
  const remotes = String(res.stdout).trim().split(/\r?\n/).filter(Boolean);
  if (remotes.includes('origin')) return 'origin';
  return remotes[0] || null;
}

async function runCommit({ cwd = process.cwd(), message = '', flags = {} } = {}) {
  const cfg = readConfig(cwd);
  const lang = cfg.lang;
  const { runVerify } = require('./validator');
  const { rebuildQaIndex } = require('./cases');

  if (!isGitRepo(cwd)) {
    console.error('Git repository is not initialized.');
    return { ok: false, reason: 'not_git_repo' };
  }

  const conflicts = findConflictFiles(cwd);
  if (conflicts.length > 0) {
    console.error(`⛔ Git conflict markers detected in: ${conflicts.join(', ')}. Safely stopped.`);
    return { ok: false, reason: 'git_conflicts', conflicts };
  }

  const verifyRes = await runVerify({ cwd, flags: { ...flags, 'skip-spec': Boolean(flags['skip-spec']) } });
  if (!verifyRes.ok && !flags.force) {
    return { ok: false, reason: 'verify_failed', issues: verifyRes.issues };
  }

  rebuildQaIndex(cwd, lang);

  const stageTargets = ['.gitignore', '.sa-qa.json', 'AGENTS.md', 'readme.md', 'qa']
    .filter((p) => fs.existsSync(path.join(cwd, p)));
  if (stageTargets.length === 0) {
    console.log('ℹ️ Nothing to stage.');
    return { ok: true, committed: false };
  }

  const addRes = runGit(['add', ...stageTargets], cwd);
  if (addRes.status !== 0) {
    console.error(addRes.stderr || addRes.stdout);
    return { ok: false, reason: 'git_add_failed' };
  }

  const diffRes = runGit(['diff', '--cached', '--quiet'], cwd);
  if (diffRes.status === 0) {
    console.log('ℹ️ Nothing to commit, working tree clean.');
    return { ok: true, committed: false };
  }

  const commitMsg = message || flags.m || 'test: update QA test cases and execution records';
  const commitRes = runGit(['commit', '-m', commitMsg], cwd);
  if (commitRes.status !== 0) {
    console.error(commitRes.stderr || commitRes.stdout);
    return { ok: false, reason: 'git_commit_failed' };
  }

  console.log(t(lang, 'commitDone', commitMsg));

  const remote = getDefaultRemote(cwd);
  let pushed = false;
  if (remote && !flags['no-push']) {
    const branchRes = runGit(['branch', '--show-current'], cwd);
    const branch = String(branchRes.stdout || '').trim();
    if (branch) {
      const pullRes = runGit(['pull', '--no-rebase', remote, branch], cwd);
      if (pullRes.status !== 0 && /CONFLICT/i.test(pullRes.stdout + pullRes.stderr)) {
        console.error('⛔ Merge conflict occurred during git pull. Safely stopped.');
        return { ok: false, reason: 'pull_conflict' };
      }
      const pushRes = runGit(['push', '-u', remote, branch], cwd);
      if (pushRes.status === 0) {
        pushed = true;
      } else {
        console.warn(`⚠️ Local commit succeeded, but git push failed: ${pushRes.stderr || pushRes.stdout}`);
      }
    }
  }

  return { ok: true, committed: true, message: commitMsg, pushed };
}

module.exports = {
  runGit,
  hasGitInstalled,
  isGitRepo,
  ensureGitInit,
  hasConflictMarkers,
  findConflictFiles,
  getDefaultRemote,
  runCommit
};
