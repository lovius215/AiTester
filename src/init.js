'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline/promises');
const {
  PACKAGE_NAME,
  CLI_NAME,
  VERSION,
  SUPPORTED_LANGS,
  DEFAULT_LANG,
  EXPORT_FORMATS,
  DEFAULT_EXPORT,
  ensureDir,
  readConfig,
  writeConfig
} = require('./config');
const { parseStrictLang, normalizeLang, t, getLangPack } = require('./i18n');
const { resolveSpecDir, toStoredSpecDir, validateSpecDir } = require('./spec-bridge');
const { ensureGitInit } = require('./git');

async function defaultPromptFn(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await rl.question(question);
  } finally {
    rl.close();
  }
}

function parseLangChoice(raw) {
  const s = String(raw || '').trim();
  if (!s) return DEFAULT_LANG;
  const idx = { '1': 'zh-TW', '2': 'zh-CN', '3': 'en', '4': 'ja', '5': 'ko' };
  if (idx[s]) return idx[s];
  return normalizeLang(s);
}

function parseExportChoice(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return DEFAULT_EXPORT;
  const idx = { '1': 'html', '2': 'csv', '3': 'pdf', '4': 'md' };
  if (idx[s]) return idx[s];
  return EXPORT_FORMATS.includes(s) ? s : DEFAULT_EXPORT;
}

function renderWorkspaceAgentsMd(lang, specDir) {
  const lp = getLangPack(lang);
  if (lang === 'en') {
    return `# ${PACKAGE_NAME} QA Agent Guide

- **Locked Language**: \`${lang}\` (${lp.langName})
- **Responsibility**: Single QA owner workspace
- **Upstream sa-spec Directory**: \`${specDir || '(not configured yet)'}\`

## Dynamic Instruction Loading (No local skills/ or rules/ folders)
All QA rules and templates are built into \`${CLI_NAME}\`. Before executing any QA stage, ALWAYS run:
- \`${CLI_NAME} instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json\`
- \`${CLI_NAME} rules [name|all] --list\`
- \`${CLI_NAME} templates [name] --lang ${lang}\`

## Mandatory Guardrails
1. **Upstream Path Check**: Before running \`qap\`, \`qag\`, \`qad\`, or \`verify\`, verify \`specDir\` in \`.sa-qa.json\`. If missing or invalid, **STOP immediately** and ask the user for the updated \`sa-spec\` directory path.
2. **Case Library vs. Test Runs**: \`qa:gen\` (\`qag\`) writes only to \`qa/test-cases/\`. Never overwrite existing execution records in \`qa/test-runs/\`.
3. **No Fabrication**: Record undefined behaviors in \`qa/spec-gaps.md\` instead of guessing expected results.
4. **Scenario-Based Export**: Let the user choose \`html\`, \`csv\`, \`pdf\`, or \`md\` when exporting checklists.
`;
  }
  if (lang === 'zh-CN') {
    return `# ${PACKAGE_NAME} QA 协作规范入口

- **锁定语言**：\`${lang}\` (${lp.langName})
- **负责模式**：单一 QA 负责人工作区
- **上游 sa-spec 目录**：\`${specDir || '(尚未设置)'}\`

## 动态规范加载（工作区不保留 skills/ 与 rules/ 文件夹）
所有完整测试规范与模板均内置于 \`${CLI_NAME}\` CLI 中。执行任务前请先运行：
- \`${CLI_NAME} instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json\`
- \`${CLI_NAME} rules [name|all] --list\`
- \`${CLI_NAME} templates [name] --lang ${lang}\`

## 核心铁律
1. **上游目录防呆**：执行 \`qap\`、\`qag\`、\`qad\`、\`verify\` 前必须先校验 \`.sa-qa.json\` 中的 \`specDir\`；若目录丢失或无效，**立即安全停止**并重新询问用户输入新路径。
2. **案例库与轮次隔离**：\`qa:gen\`（\`qag\`）仅能更新 \`qa/test-cases/\`，严禁覆盖 \`qa/test-runs/\` 中既有的人工/AI 测试记录。
3. **防幻觉缺口回报**：上游未定义的边界规则写入 \`qa/spec-gaps.md\`，严禁自行脑补预期结果。
4. **按场景选择导出**：依用户使用场景提供 \`html\`、\`csv\`、\`pdf\`、\`md\` 导出选项。
`;
  }
  if (lang === 'ja') {
    return `# ${PACKAGE_NAME} QA エージェントガイド

- **固定言語**：\`${lang}\` (${lp.langName})
- **運用体制**：単一 QA 担当者ワークスペース
- **上流 sa-spec ディレクトリ**：\`${specDir || '(未設定)'}\`

## 動的ルール読み込み（skills/ と rules/ フォルダは配置しません）
すべてのテスト規範とテンプレートは \`${CLI_NAME}\` CLI に内蔵されています。タスク実行前に必ず以下を実行してください：
- \`${CLI_NAME} instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json\`
- \`${CLI_NAME} rules [name|all] --list\`
- \`${CLI_NAME} templates [name] --lang ${lang}\`

## 必須ガードレール
1. **上流パス検証**：\`qap\`・\`qag\`・\`qad\`・\`verify\` の前に \`.sa-qa.json\` の \`specDir\` を確認し、見つからない場合は**即座に停止してユーザーに新しいパスを再確認**してください。
2. **ケースとランの分離**：\`qa:gen\`（\`qag\`）は \`qa/test-cases/\` のみを更新し、\`qa/test-runs/\` の既存記録を上書きしてはなりません。
3. **推測の禁止**：仕様に未定義の動作は \`qa/spec-gaps.md\` に記録し、期待結果を捏造しないでください。
4. **シナリオ別エクスポート**：利用シーンに応じて \`html\` / \`csv\` / \`pdf\` / \`md\` を選択して出力します。
`;
  }
  if (lang === 'ko') {
    return `# ${PACKAGE_NAME} QA 에이전트 가이드

- **고정 언어**：\`${lang}\` (${lp.langName})
- **운영 방식**：단일 QA 담당자 워크스페이스
- **상위 sa-spec 디렉터리**：\`${specDir || '(미설정)'}\`

## 동적 규칙 로드 (로컬 skills/ 및 rules/ 폴더 미생성)
모든 테스트 규칙과 템플릿은 \`${CLI_NAME}\` CLI에 내장되어 있습니다. 작업 전에 반드시 실행하세요:
- \`${CLI_NAME} instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json\`
- \`${CLI_NAME} rules [name|all] --list\`
- \`${CLI_NAME} templates [name] --lang ${lang}\`

## 필수 가드레일
1. **상위 경로 검증**：\`qap\`, \`qag\`, \`qad\`, \`verify\` 실행 전 \`.sa-qa.json\`의 \`specDir\`을 검증하고, 경로가 없으면 **즉시 중지 후 사용자에게 새 경로를 다시 질문**하세요.
2. **케이스와 실행 이력 분리**：\`qa:gen\`(\`qag\`)은 \`qa/test-cases/\`만 수정하며 \`qa/test-runs/\`의 기존 기록을 덮어쓰지 않습니다.
3. **추측 금지**：상위 명세에 없는 동작은 \`qa/spec-gaps.md\`에 기록하고 기대 결과를 지어내지 마세요.
4. **시나리오별 내보내기**：사용 환경에 맞춰 \`html\`, \`csv\`, \`pdf\`, \`md\` 형식을 선택하여 내보냅니다.
`;
  }
  // zh-TW default
  return `# ${PACKAGE_NAME} QA 協作規範入口

- **鎖定語言**：\`${lang}\` (${lp.langName})
- **負責模式**：單一 QA 負責人工作區
- **上游 sa-spec 目錄**：\`${specDir || '(尚未設定)'}\`

## 動態規範載入（工作區不保留 skills/ 與 rules/ 資料夾）
所有完整測試規範與範本皆內建於 \`${CLI_NAME}\` CLI 中。執行任務前請先呼叫：
- \`${CLI_NAME} instructions <init|plan|gen|run|sync|diff|commit|exec> --with-rules --json\`
- \`${CLI_NAME} rules [name|all] --list\`
- \`${CLI_NAME} templates [name] --lang ${lang}\`

## 核心鐵律
1. **上游目錄防呆**：執行 \`qap\`、\`qag\`、\`qad\`、\`verify\` 前必須先檢核 \`.sa-qa.json\` 中的 \`specDir\`；若目錄遺失或失效，**立即安全停止**並重新詢問使用者輸入新路徑。
2. **案例庫與輪次隔離**：\`qa:gen\`（\`qag\`）僅能更新 \`qa/test-cases/\`，嚴禁覆蓋 \`qa/test-runs/\` 中既有的人工／AI 測試紀錄。
3. **防幻覺缺口回報**：上游未定義的邊界規則寫入 \`qa/spec-gaps.md\`，嚴禁自行腦補預期結果。
4. **依場景選擇匯出**：依使用者使用場景提供 \`html\`、\`csv\`、\`pdf\`、\`md\` 匯出選項。
`;
}

function renderWorkspaceReadme(lang, specDir, defaultExport) {
  const lp = getLangPack(lang);
  return `# QA Test Workspace (${PACKAGE_NAME})

- **Language**: \`${lang}\` (${lp.langName})
- **Upstream \`sa-spec\`**: \`${specDir || '(not configured)'}\`
- **Default Export**: \`${defaultExport}\`

## Quick Commands
- \`${CLI_NAME} status\` — View test coverage and run progress
- \`${CLI_NAME} diff\` — Check upstream \`sa-spec\` changes (\`STALE\` / \`UNCOVERED\` / \`DEPRECATED\`)
- \`${CLI_NAME} export <run-id> --format html|csv|pdf|md\` — Export test checklist for your scenario
- \`${CLI_NAME} sync <run-id> --from <result.json|result.csv>\` — Import execution results and generate \`defects.md\`
- \`${CLI_NAME} verify\` — Run 0-Token traceability & schema verification
`;
}

function renderSpecGapsHeader(lang) {
  const lp = getLangPack(lang);
  return `# ${lp.mdLabels.gapsTitle}

${lp.mdLabels.gapsIntro}

| Gap ID | REQ-ID | ${lp.mdLabels.category} | Description | Impact | ${lp.mdLabels.status} |
| :--- | :--- | :--- | :--- | :--- | :--- |
`;
}

async function runInit({
  cwd = process.cwd(),
  flags = {},
  promptFn = null,
  interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY)
} = {}) {
  const canAsk = typeof promptFn === 'function' || interactive;
  const askFn = typeof promptFn === 'function' ? promptFn : defaultPromptFn;
  const existingCfg = readConfig(cwd);

  let lang;
  if (flags.lang !== undefined) {
    const strictLang = parseStrictLang(flags.lang);
    if (!strictLang) {
      console.error(`Unsupported language: "${flags.lang}". Supported: ${SUPPORTED_LANGS.join(', ')}`);
      return { ok: false, code: 'INVALID_LANG', value: flags.lang };
    }
    lang = strictLang;
  } else {
    lang = existingCfg.exists ? existingCfg.lang : DEFAULT_LANG;
  }

  let prevalidatedFormat = null;
  if (flags.format !== undefined) {
    const fmt = String(flags.format).toLowerCase();
    if (!EXPORT_FORMATS.includes(fmt)) {
      console.error(`Unsupported export format: "${flags.format}". Supported: ${EXPORT_FORMATS.join(', ')}`);
      return { ok: false, code: 'INVALID_FORMAT', value: flags.format };
    }
    prevalidatedFormat = fmt;
  }

  if (flags.lang === undefined && canAsk) {
    const ans = await askFn(t(lang, 'askLangPrompt'));
    lang = parseLangChoice(ans);
  }

  console.log(t(lang, 'initStart'));

  let specDirRaw = flags['spec-dir'] || flags.specDir || (existingCfg.exists ? existingCfg.specDir : '');
  let specValidation = specDirRaw ? validateSpecDir(resolveSpecDir(cwd, specDirRaw)) : { valid: false };

  if ((!specDirRaw || !specValidation.valid) && canAsk) {
    let attempts = 0;
    while (attempts < 5) {
      const promptText = attempts === 0 && !specDirRaw
        ? t(lang, 'askSpecDirPrompt')
        : t(lang, 'askSpecDirMissingPrompt', specDirRaw || '(empty)');
      const ans = await askFn(promptText);
      const trimmed = String(ans || '').trim();
      attempts++;
      if (!trimmed) {
        specDirRaw = '';
        continue;
      }
      const check = validateSpecDir(resolveSpecDir(cwd, trimmed));
      if (check.valid) {
        specDirRaw = toStoredSpecDir(cwd, check.specRoot);
        specValidation = check;
        break;
      }
      specDirRaw = trimmed;
    }
  } else if (specValidation.valid) {
    specDirRaw = toStoredSpecDir(cwd, specValidation.specRoot);
  }

  let defaultExport = prevalidatedFormat !== null
    ? prevalidatedFormat
    : (existingCfg.exists ? existingCfg.defaultExport : DEFAULT_EXPORT);
  if (flags.format === undefined && canAsk) {
    const ans = await askFn(t(lang, 'askExportPrompt'));
    defaultExport = parseExportChoice(ans);
  }

  const gitRes = ensureGitInit(cwd);

  ensureDir(cwd);
  ensureDir(path.join(cwd, 'qa'));
  ensureDir(path.join(cwd, 'qa', 'test-cases'));
  ensureDir(path.join(cwd, 'qa', 'test-runs'));

  const gitignoreSrc = path.join(__dirname, '..', 'templates', 'gitignore.template');
  const gitignoreDest = path.join(cwd, '.gitignore');
  if (!fs.existsSync(gitignoreDest) && fs.existsSync(gitignoreSrc)) {
    fs.copyFileSync(gitignoreSrc, gitignoreDest);
  }

  const savedCfg = writeConfig(cwd, {
    lang,
    specDir: specValidation.valid ? specDirRaw : (specDirRaw || ''),
    defaultExport
  });

  fs.writeFileSync(path.join(cwd, 'AGENTS.md'), renderWorkspaceAgentsMd(lang, savedCfg.specDir), 'utf8');

  const readmePath = path.join(cwd, 'readme.md');
  if (!fs.existsSync(readmePath) || flags.force) {
    fs.writeFileSync(readmePath, renderWorkspaceReadme(lang, savedCfg.specDir, defaultExport), 'utf8');
  }

  const gapsPath = path.join(cwd, 'qa', 'spec-gaps.md');
  if (!fs.existsSync(gapsPath)) {
    fs.writeFileSync(gapsPath, renderSpecGapsHeader(lang), 'utf8');
  }

  const tcKeep = path.join(cwd, 'qa', 'test-cases', '.gitkeep');
  if (!fs.existsSync(tcKeep)) fs.writeFileSync(tcKeep, '', 'utf8');
  const trKeep = path.join(cwd, 'qa', 'test-runs', '.gitkeep');
  if (!fs.existsSync(trKeep)) fs.writeFileSync(trKeep, '', 'utf8');

  const { rebuildQaIndex } = require('./cases');
  rebuildQaIndex(cwd, lang);

  if (specValidation.valid) {
    console.log(t(lang, 'specDirValidated', savedCfg.specDir, specValidation.reqs.length, specValidation.detectedLang));
  } else if (savedCfg.specDir) {
    console.warn(t(lang, 'specDirMissingStop', savedCfg.specDir));
  }

  console.log(t(lang, 'initDone'));

  return {
    ok: true,
    version: VERSION,
    config: savedCfg,
    specValid: specValidation.valid,
    git: gitRes
  };
}

function runConfigCommand({ cwd = process.cwd(), flags = {} } = {}) {
  const cfg = readConfig(cwd);
  let lang = cfg.lang;
  const updates = {};

  if (flags.lang !== undefined) {
    const strictLang = parseStrictLang(flags.lang);
    if (!strictLang) {
      console.error(`Unsupported language: "${flags.lang}". Supported: ${SUPPORTED_LANGS.join(', ')}`);
      return { ok: false, code: 'INVALID_LANG', value: flags.lang };
    }
    lang = strictLang;
    updates.lang = lang;
  }

  if (flags.format !== undefined) {
    const fmt = String(flags.format).toLowerCase();
    if (!EXPORT_FORMATS.includes(fmt)) {
      console.error(`Unsupported export format: "${flags.format}". Supported: ${EXPORT_FORMATS.join(', ')}`);
      return { ok: false, code: 'INVALID_FORMAT', value: flags.format };
    }
    updates.defaultExport = fmt;
  }

  const rawSpec = flags['spec-dir'] || flags.specDir;
  if (rawSpec) {
    const resolved = resolveSpecDir(cwd, rawSpec);
    const check = validateSpecDir(resolved);
    if (!check.valid) {
      console.error(t(lang, 'specDirMissingStop', rawSpec));
      return { ok: false, code: 'SPEC_DIR_INVALID', error: check.error };
    }
    updates.specDir = toStoredSpecDir(cwd, check.specRoot);
    console.log(t(lang, 'specDirUpdated', updates.specDir));
  }

  const next = writeConfig(cwd, updates);
  fs.writeFileSync(path.join(cwd, 'AGENTS.md'), renderWorkspaceAgentsMd(next.lang, next.specDir), 'utf8');
  if (updates.lang || updates.defaultExport) {
    console.log(`✅ Updated config: lang=${next.lang}, defaultExport=${next.defaultExport}`);
  }
  return { ok: true, config: next };
}

module.exports = {
  renderWorkspaceAgentsMd,
  renderWorkspaceReadme,
  renderSpecGapsHeader,
  runInit,
  runConfigCommand
};
