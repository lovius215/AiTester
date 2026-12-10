'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { EXPORT_FORMATS, ensureDir, readConfig } = require('./config');
const { getLangPack, t } = require('./i18n');
const { loadAllTestCases, loadAllTestRuns, computeRunStats, renderRunChecklistMarkdown } = require('./cases');

function escapeCsvCell(val) {
  let s = String(val === undefined || val === null ? '' : val);
  if (/^[=+@\t]|^-(?!\s*$|[\d.]+\s*$)/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function exportCsv(runData, lang = 'zh-TW') {
  const lp = getLangPack(lang);
  const rows = [lp.csvHeaders.map(escapeCsvCell).join(',')];

  for (const it of runData.items || []) {
    const row = [
      it.tcId,
      it.reqId,
      it.category,
      it.isRegression ? `REG (${it.impactScope || 'impact'})` : 'No',
      it.risk,
      it.riskReason || '',
      it.title,
      it.sourceRef,
      it.preconditions,
      String(it.steps || '').replace(/\r?\n/g, ' | '),
      it.expectedResult,
      it.executionMode || 'manual',
      it.status || 'Pending',
      it.tester || '',
      it.executorType || 'human',
      it.humanVerified ? 'Yes' : 'No',
      it.testedAt || '',
      `${runData.env || ''} / ${runData.buildVersion || ''}`.trim(),
      it.actualResult || '',
      it.defectId || ''
    ];
    rows.push(row.map(escapeCsvCell).join(','));
  }

  return '\uFEFF' + rows.join('\r\n') + '\r\n';
}

function exportMd(runData, lang = 'zh-TW') {
  return renderRunChecklistMarkdown(runData, lang);
}

function exportHtml(runData, lang = 'zh-TW', { printableOnly = false } = {}) {
  const lp = getLangPack(lang);
  const ui = lp.htmlUi;
  const { dirPath: _omitDirPath, ...publicRunData } = runData || {};
  const safeDataJson = JSON.stringify(publicRunData).replace(/<\//g, '<\\/');
  const safeLangJson = JSON.stringify({
    lang,
    ui,
    categories: lp.categories,
    risks: lp.risks,
    statuses: lp.statuses,
    csvHeaders: lp.csvHeaders
  }).replace(/<\//g, '<\\/');

  return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(runData.runId)} — ${escapeHtml(ui.title)}</title>
<style>
  :root {
    --bg: #f8fafc; --card: #ffffff; --text: #0f172a; --muted: #475569;
    --border: #e2e8f0; --accent: #2563eb; --pass: #16a34a; --fail: #dc2626;
    --blocked: #d97706; --pending: #64748b; --na: #94a3b8;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans TC", sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
  .wrap { max-width: 1240px; margin: 0 auto; padding: 20px; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
  h1 { margin: 0; font-size: 22px; }
  .subtitle { color: var(--muted); font-size: 13px; }
  .toolbar, .kpis, .filters { display: grid; gap: 10px; margin-bottom: 12px; }
  .toolbar { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 14px; }
  .kpis { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
  .kpi { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 12px; }
  .kpi .lbl { font-size: 12px; color: var(--muted); }
  .kpi .val { font-size: 22px; font-weight: 700; margin-top: 2px; }
  .progress-wrap { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; }
  .progress-head { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: var(--muted); margin-bottom: 6px; }
  .progress-track { width: 100%; height: 10px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: var(--pass); width: 0%; transition: width 0.2s ease; }
  .blocking-banner { display: none; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; border-radius: 10px; padding: 10px 14px; font-size: 13px; font-weight: 600; margin-bottom: 12px; }
  .blocking-banner.show { display: block; }
  .filters { grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 12px; align-items: end; }
  label { display: block; font-size: 12px; font-weight: 600; color: var(--muted); margin-bottom: 4px; }
  .inline-check { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--text); cursor: pointer; margin-bottom: 0; padding: 6px 0; }
  .inline-check input[type="checkbox"] { width: auto; margin: 0; }
  input, select, textarea { width: 100%; padding: 7px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; font-family: inherit; }
  textarea { min-height: 54px; resize: vertical; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  button { padding: 8px 14px; border-radius: 7px; border: 1px solid var(--border); background: var(--card); cursor: pointer; font-weight: 600; font-size: 13px; }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  button.danger { color: var(--fail); }
  .notice { font-size: 12px; color: var(--muted); margin-bottom: 12px; }
  .case-card { background: var(--card); border: 1px solid var(--border); border-left: 4px solid var(--pending); border-radius: 10px; padding: 14px; margin-bottom: 10px; }
  .case-card.st-Pass { border-left-color: var(--pass); }
  .case-card.st-Fail { border-left-color: var(--fail); }
  .case-card.st-Blocked { border-left-color: var(--blocked); }
  .case-card.st-NA { border-left-color: var(--na); }
  .case-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
  .badges { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #e2e8f0; color: #1e293b; }
  .badge.P0 { background: #fee2e2; color: #991b1b; }
  .badge.P1 { background: #ffedd5; color: #9a3412; }
  .badge.P2 { background: #fef9c3; color: #854d0e; }
  .badge.P3 { background: #f1f5f9; color: #475569; }
  .badge.REG { background: #ede9fe; color: #5b21b6; }
  .badge.st-Pass { background: #dcfce7; color: #166534; }
  .badge.st-Fail { background: #fee2e2; color: #991b1b; }
  .badge.st-Blocked { background: #fef3c7; color: #92400e; }
  .badge.st-Pending { background: #f1f5f9; color: #475569; }
  .badge.st-NA { background: #e2e8f0; color: #475569; }
  .print-actual { display: none; white-space: pre-wrap; word-break: break-word; font-size: 13px; border: 1px solid var(--border); border-radius: 6px; padding: 6px 8px; background: #f8fafc; }
  .tc-title { font-weight: 700; font-size: 15px; margin: 4px 0 8px; cursor: pointer; }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px; font-size: 13px; }
  #caseList.compact .case-card:not(.expanded) .grid-2 { display: none; }
  .box { background: #f8fafc; border: 1px solid var(--border); border-radius: 6px; padding: 8px 10px; white-space: pre-wrap; }
  .status-bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 10px; }
  .st-btn { padding: 5px 11px; font-size: 12px; border-radius: 6px; border: 1px solid var(--border); background: #fff; color: var(--text); }
  .st-btn.active[data-st="Pass"] { background: var(--pass); color: #fff; border-color: var(--pass); }
  .st-btn.active[data-st="Fail"] { background: var(--fail); color: #fff; border-color: var(--fail); }
  .st-btn.active[data-st="Blocked"] { background: var(--blocked); color: #fff; border-color: var(--blocked); }
  .st-btn.active[data-st="Pending"] { background: var(--pending); color: #fff; border-color: var(--pending); }
  .st-btn.active[data-st="N/A"] { background: var(--na); color: #fff; border-color: var(--na); }
  .bug-btn { margin-left: auto; background: #fef2f2; border-color: #fecaca; color: #991b1b; font-size: 12px; padding: 5px 10px; }
  .exec-row { display: grid; grid-template-columns: 2fr 150px 130px 130px 160px; gap: 8px; margin-top: 10px; align-items: start; }
  @media (max-width: 860px) { .exec-row { grid-template-columns: 1fr; } }
  @media print { .actions, .filters, .notice, .no-print, .bug-btn { display: none !important; } textarea.actual-input { display: none !important; } .print-actual { display: block !important; } #caseList.compact .case-card .grid-2 { display: grid !important; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } body { background: #fff; } .case-card { break-inside: avoid; } }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${escapeHtml(ui.title)} — ${escapeHtml(runData.runId)}</h1>
      <div class="subtitle">${escapeHtml(ui.subtitle)} | ${escapeHtml(ui.envLabel)}: ${escapeHtml(runData.env || '-')} / ${escapeHtml(runData.buildVersion || '-')}</div>
    </div>
  </header>

  <div class="toolbar">
    <div>
      <label for="globalTester">${escapeHtml(ui.testerLabel)}</label>
      <input id="globalTester" type="text" placeholder="${escapeHtml(ui.testerPlaceholder)}" />
    </div>
    <div>
      <label for="envInput">${escapeHtml(ui.envLabel)}</label>
      <input id="envInput" type="text" value="${escapeHtml((runData.env || 'Staging') + ' / ' + (runData.buildVersion || 'v0.1.0'))}" />
    </div>
  </div>

  <div class="blocking-banner" id="blockingBanner"></div>

  <div class="progress-wrap">
    <div class="progress-head">
      <span>${escapeHtml(ui.progressLabel || 'Progress')}</span>
      <span id="progressText">0%</span>
    </div>
    <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
  </div>

  <div class="kpis" id="kpiBar"></div>

  <div class="filters no-print">
    <div>
      <label for="fCat">${escapeHtml(ui.filterCategory)}</label>
      <select id="fCat"><option value="">${escapeHtml(ui.allOption)}</option></select>
    </div>
    <div>
      <label for="fRisk">${escapeHtml(ui.filterRisk)}</label>
      <select id="fRisk"><option value="">${escapeHtml(ui.allOption)}</option></select>
    </div>
    <div>
      <label for="fStatus">${escapeHtml(ui.filterStatus)}</label>
      <select id="fStatus"><option value="">${escapeHtml(ui.allOption)}</option></select>
    </div>
    <div>
      <label for="fSearch">Search</label>
      <input id="fSearch" type="text" placeholder="${escapeHtml(ui.searchPlaceholder)}" />
    </div>
    <div>
      <label class="inline-check"><input id="fPendingOnly" type="checkbox" /> <span>${escapeHtml(ui.pendingOnlyLabel || 'Pending Only')}</span></label>
      <label class="inline-check"><input id="fCompactMode" type="checkbox" /> <span>${escapeHtml(ui.compactModeLabel || 'Compact Mode')}</span></label>
    </div>
  </div>

  ${printableOnly ? '' : `<div class="actions no-print">
    <button class="primary" id="btnExportJson">${escapeHtml(ui.btnExportJson)}</button>
    <button id="btnExportCsv">${escapeHtml(ui.btnExportCsv)}</button>
    <button id="btnPrint">${escapeHtml(ui.btnPrint)}</button>
    <button class="danger" id="btnReset">${escapeHtml(ui.btnResetLocal)}</button>
  </div>
  <div class="notice no-print">${escapeHtml(ui.savedNotice)}</div>`}

  <div id="caseList"></div>
</div>

<script>
(function() {
  var RUN_DATA = ${safeDataJson};
  var I18N = ${safeLangJson};
  var PRINTABLE_ONLY = ${printableOnly ? 'true' : 'false'};
  var STORAGE_KEY = 'sa-qa-run-' + RUN_DATA.runId;
  var STATUSES = ['Pending', 'Pass', 'Fail', 'Blocked', 'N/A'];

  if (!PRINTABLE_ONLY) {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        var parsed = JSON.parse(saved);
        var runStamp = RUN_DATA.updatedAt || RUN_DATA.createdAt || '';
        var savedBase = parsed && parsed.baseUpdatedAt ? parsed.baseUpdatedAt : '';
        var isStaleDraft = Boolean(runStamp && savedBase && (Date.parse(runStamp) || 0) > (Date.parse(savedBase) || 0));
        if (parsed && Array.isArray(parsed.items)) {
          var byId = {};
          parsed.items.forEach(function(it) { byId[it.tcId] = it; });
          RUN_DATA.items.forEach(function(it) {
            var s = byId[it.tcId];
            if (s) {
              var allowRestore = !isStaleDraft || (
                Boolean(s.status && s.status !== 'Pending' && !(s.status === 'N/A' && !s.testedAt)) &&
                (it.status === 'Pending' || (Date.parse(s.testedAt || '') || 0) > (Date.parse(it.testedAt || '') || 0))
              );
              if (allowRestore) {
                if (s.status !== undefined) it.status = s.status;
                if (s.tester !== undefined) it.tester = s.tester;
                if (s.testedAt !== undefined) it.testedAt = s.testedAt;
                if (s.actualResult !== undefined) it.actualResult = s.actualResult;
                if (s.defectId !== undefined) it.defectId = s.defectId;
                if (s.executorType !== undefined) it.executorType = s.executorType;
                if (typeof s.humanVerified === 'boolean') it.humanVerified = s.humanVerified;
              }
            }
          });
        }
        if (parsed && parsed.globalTester !== undefined) {
          document.getElementById('globalTester').value = parsed.globalTester;
        }
        if (!isStaleDraft && parsed && parsed.envBuild !== undefined) {
          document.getElementById('envInput').value = parsed.envBuild;
        }
        if (parsed && typeof parsed.compactMode === 'boolean') {
          document.getElementById('fCompactMode').checked = parsed.compactMode;
        }
      }
    } catch (e) {}
  }

  if (!document.getElementById('globalTester').value) {
    for (var ti = 0; ti < RUN_DATA.items.length; ti++) {
      if (RUN_DATA.items[ti] && RUN_DATA.items[ti].tester) {
        document.getElementById('globalTester').value = RUN_DATA.items[ti].tester;
        break;
      }
    }
  }

  function saveLocal() {
    if (PRINTABLE_ONLY) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        runId: RUN_DATA.runId,
        baseUpdatedAt: RUN_DATA.updatedAt || RUN_DATA.createdAt || '',
        globalTester: document.getElementById('globalTester').value,
        envBuild: document.getElementById('envInput').value,
        compactMode: document.getElementById('fCompactMode').checked,
        items: RUN_DATA.items
      }));
    } catch (e) {}
  }

  function applyCompactClass() {
    var listEl = document.getElementById('caseList');
    if (document.getElementById('fCompactMode').checked) {
      listEl.classList.add('compact');
    } else {
      listEl.classList.remove('compact');
    }
  }

  function populateSelect(id, entries) {
    var sel = document.getElementById(id);
    entries.forEach(function(pair) {
      var opt = document.createElement('option');
      opt.value = pair[0];
      opt.textContent = pair[1];
      sel.appendChild(opt);
    });
  }

  populateSelect('fCat', ['UI','BIZ','FLOW','EDGE','PERM'].map(function(c) { return [c, c + ' — ' + (I18N.categories[c] || c)]; }));
  populateSelect('fRisk', ['P0','P1','P2','P3'].map(function(r) { return [r, I18N.risks[r] || r]; }));
  populateSelect('fStatus', STATUSES.map(function(s) { return [s, I18N.statuses[s] || s]; }));

  function parseEnvBuild() {
    var raw = document.getElementById('envInput').value || '';
    var parts = raw.split('/');
    return {
      env: (parts[0] || RUN_DATA.env || '').trim(),
      buildVersion: (parts.slice(1).join('/') || RUN_DATA.buildVersion || '').trim()
    };
  }

  function copyText(text, btn) {
    var doneLabel = I18N.ui.btnCopied || 'Copied!';
    var origLabel = I18N.ui.btnCopyBug || 'Copy Bug Markdown';
    function flash() {
      btn.textContent = doneLabel;
      setTimeout(function() { btn.textContent = origLabel; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(flash).catch(function() { fallbackCopy(text); flash(); });
    } else {
      fallbackCopy(text);
      flash();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function buildBugMarkdown(it) {
    return [
      '### [' + it.risk + '] ' + (it.defectId ? it.defectId + ' — ' : '') + it.tcId + ': ' + it.title,
      '- **Run**: ' + RUN_DATA.runId,
      '- **Env / Build**: ' + document.getElementById('envInput').value,
      '- **Source Spec**: ' + it.sourceRef,
      '- **Status**: ' + it.status + ' | **Tester**: ' + (it.tester || document.getElementById('globalTester').value || '-'),
      '',
      '**Preconditions:**',
      it.preconditions || '-',
      '',
      '**Steps to Reproduce:**',
      it.steps || '-',
      '',
      '**Expected Result:**',
      it.expectedResult || '-',
      '',
      '**Actual Result:**',
      it.actualResult || '(please fill)'
    ].join('\\n');
  }

  function renderKpis() {
    var total = RUN_DATA.items.length;
    var pass = 0, fail = 0, blocked = 0, na = 0, done = 0, p0Block = 0, p1Block = 0;
    RUN_DATA.items.forEach(function(it) {
      if (it.status === 'Pass') { pass++; done++; }
      else if (it.status === 'Fail') { fail++; done++; }
      else if (it.status === 'Blocked') { blocked++; done++; }
      else if (it.status === 'N/A') { na++; done++; }
      if (it.status === 'Fail' || it.status === 'Blocked') {
        if (it.risk === 'P0') p0Block++;
        if (it.risk === 'P1') p1Block++;
      }
    });

    var pct = total > 0 ? Math.round((done / total) * 100) : 0;
    document.getElementById('progressFill').style.width = pct + '%';
    document.getElementById('progressText').textContent = done + ' / ' + total + ' (' + pct + '%)';

    var banner = document.getElementById('blockingBanner');
    if (p0Block > 0 || p1Block > 0) {
      var tpl = I18N.ui.p0BlockingAlert || 'Release Gate Alert: {0} P0 / {1} P1 blocking!';
      banner.textContent = tpl.replace('{0}', String(p0Block)).replace('{1}', String(p1Block));
      banner.className = 'blocking-banner show';
    } else {
      banner.className = 'blocking-banner';
    }

    var applicable = total - na;
    var passRate = applicable > 0 ? Math.round((pass / applicable) * 100) + '%' : '100%';
    var ui = I18N.ui;
    var kpis = [
      [ui.kpiTotal, total],
      [ui.kpiDone, done + ' / ' + total],
      [ui.kpiPass, pass],
      [ui.kpiFail, fail],
      [ui.kpiBlocked, blocked],
      [ui.kpiNA || 'N/A', na],
      [ui.kpiPassRate || 'Pass Rate', passRate]
    ];
    var bar = document.getElementById('kpiBar');
    bar.innerHTML = '';
    kpis.forEach(function(k) {
      var div = document.createElement('div');
      div.className = 'kpi';
      var lbl = document.createElement('div');
      lbl.className = 'lbl';
      lbl.textContent = k[0];
      var val = document.createElement('div');
      val.className = 'val';
      val.textContent = String(k[1]);
      div.appendChild(lbl);
      div.appendChild(val);
      bar.appendChild(div);
    });
  }

  function renderList() {
    var fCat = document.getElementById('fCat').value;
    var fRisk = document.getElementById('fRisk').value;
    var fStatus = document.getElementById('fStatus').value;
    var pendingOnly = document.getElementById('fPendingOnly').checked;
    var q = document.getElementById('fSearch').value.trim().toLowerCase();
    var container = document.getElementById('caseList');
    container.innerHTML = '';

    RUN_DATA.items.forEach(function(it) {
      if (fCat && it.category !== fCat) return;
      if (fRisk && it.risk !== fRisk) return;
      if (fStatus && it.status !== fStatus) return;
      if (pendingOnly && it.status !== 'Pending') return;
      if (q) {
        var hay = (it.tcId + ' ' + it.title + ' ' + it.steps + ' ' + it.expectedResult).toLowerCase();
        if (hay.indexOf(q) === -1) return;
      }

      var card = document.createElement('div');
      card.className = 'case-card st-' + String(it.status || 'Pending').replace('/', '');

      var head = document.createElement('div');
      head.className = 'case-head';
      var badges = document.createElement('div');
      badges.className = 'badges';
      function appendBadge(text, extraClass) {
        var span = document.createElement('span');
        span.className = extraClass ? 'badge ' + extraClass : 'badge';
        span.textContent = String(text || '');
        badges.appendChild(span);
      }
      appendBadge(it.tcId);
      appendBadge(it.category);
      appendBadge(it.risk, it.risk);
      if (it.isRegression) appendBadge('REG', 'REG');
      appendBadge(it.executionMode || 'manual');
      var stBadge = document.createElement('span');
      stBadge.className = 'badge st-badge st-' + String(it.status || 'Pending').replace('/', '');
      stBadge.textContent = I18N.statuses[it.status] || it.status || 'Pending';
      badges.appendChild(stBadge);
      head.appendChild(badges);
      var src = document.createElement('span');
      src.className = 'subtitle';
      src.textContent = I18N.ui.colSource + ': ' + it.sourceRef;
      head.appendChild(src);
      card.appendChild(head);

      var title = document.createElement('div');
      title.className = 'tc-title';
      title.textContent = it.title;
      title.addEventListener('click', function() { card.classList.toggle('expanded'); });
      card.appendChild(title);

      var grid = document.createElement('div');
      grid.className = 'grid-2';
      [['colPreconditions', it.preconditions], ['colSteps', it.steps], ['colExpected', it.expectedResult]].forEach(function(pair) {
        var col = document.createElement('div');
        var lbl = document.createElement('label');
        lbl.textContent = I18N.ui[pair[0]];
        var box = document.createElement('div');
        box.className = 'box';
        box.textContent = pair[1] || '-';
        col.appendChild(lbl);
        col.appendChild(box);
        grid.appendChild(col);
      });
      card.appendChild(grid);

      var statusBar = document.createElement('div');
      statusBar.className = 'status-bar no-print';

      var row = document.createElement('div');
      row.className = 'exec-row';

      var actWrap = document.createElement('div');
      var actLbl = document.createElement('label');
      actLbl.textContent = I18N.ui.colActual;
      var actIn = document.createElement('textarea');
      actIn.className = 'actual-input';
      actIn.value = it.actualResult || '';
      var printAct = document.createElement('div');
      printAct.className = 'print-actual';
      printAct.textContent = it.actualResult || '-';
      actWrap.appendChild(actLbl);
      actWrap.appendChild(actIn);
      actWrap.appendChild(printAct);

      var defWrap = document.createElement('div');
      var defLbl = document.createElement('label');
      defLbl.textContent = I18N.ui.colDefect;
      var defIn = document.createElement('input');
      defIn.type = 'text';
      defIn.value = it.defectId || '';
      defWrap.appendChild(defLbl);
      defWrap.appendChild(defIn);

      var tWrap = document.createElement('div');
      var tLbl = document.createElement('label');
      tLbl.textContent = I18N.ui.colTester;
      var tIn = document.createElement('input');
      tIn.type = 'text';
      tIn.value = it.tester || '';
      tWrap.appendChild(tLbl);
      tWrap.appendChild(tIn);

      var hvWrap = document.createElement('div');
      var hvLbl = document.createElement('label');
      hvLbl.textContent = I18N.ui.colHumanVerified || 'Human Verified';
      var hvCheckLbl = document.createElement('label');
      hvCheckLbl.className = 'inline-check';
      var hvIn = document.createElement('input');
      hvIn.type = 'checkbox';
      hvIn.checked = Boolean(it.humanVerified);
      hvCheckLbl.appendChild(hvIn);
      hvCheckLbl.appendChild(document.createTextNode(' ' + (I18N.ui.colHumanVerified || 'Verified')));
      hvWrap.appendChild(hvLbl);
      hvWrap.appendChild(hvCheckLbl);

      var tsWrap = document.createElement('div');
      var tsLbl = document.createElement('label');
      tsLbl.textContent = I18N.ui.colTestedAt;
      var tsIn = document.createElement('input');
      tsIn.type = 'text';
      tsIn.value = it.testedAt || '';
      tsIn.readOnly = true;
      tsWrap.appendChild(tsLbl);
      tsWrap.appendChild(tsIn);

      var bugBtn = document.createElement('button');
      bugBtn.type = 'button';
      bugBtn.className = 'bug-btn';
      bugBtn.textContent = I18N.ui.btnCopyBug || 'Copy Bug Markdown';
      bugBtn.style.display = (it.status === 'Fail' || it.status === 'Blocked') ? 'inline-block' : 'none';
      bugBtn.addEventListener('click', function() {
        copyText(buildBugMarkdown(it), bugBtn);
      });

      var btnList = [];
      STATUSES.forEach(function(s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'st-btn' + (it.status === s ? ' active' : '');
        b.setAttribute('data-st', s);
        b.textContent = I18N.statuses[s] || s;
        b.addEventListener('click', function() {
          it.status = s;
          var gTester = document.getElementById('globalTester').value.trim();
          it.executorType = 'human';
          if (s !== 'Pending') {
            if (!it.tester && gTester) {
              it.tester = gTester;
              tIn.value = gTester;
            }
            it.humanVerified = true;
            hvIn.checked = true;
            it.testedAt = new Date().toISOString();
          } else {
            it.humanVerified = false;
            hvIn.checked = false;
            it.testedAt = '';
          }
          tsIn.value = it.testedAt;
          var isExp = card.classList.contains('expanded');
          card.className = 'case-card st-' + s.replace('/', '') + (isExp ? ' expanded' : '');
          stBadge.className = 'badge st-badge st-' + s.replace('/', '');
          stBadge.textContent = I18N.statuses[s] || s;
          btnList.forEach(function(other) {
            other.className = 'st-btn' + (other.getAttribute('data-st') === s ? ' active' : '');
          });
          bugBtn.style.display = (s === 'Fail' || s === 'Blocked') ? 'inline-block' : 'none';
          saveLocal();
          renderKpis();
          if (document.getElementById('fPendingOnly').checked && (s === 'Pass' || s === 'N/A')) {
            renderList();
          }
        });
        btnList.push(b);
        statusBar.appendChild(b);
      });
      statusBar.appendChild(bugBtn);
      card.appendChild(statusBar);

      actIn.addEventListener('input', function() {
        it.actualResult = actIn.value;
        printAct.textContent = actIn.value || '-';
        saveLocal();
      });
      defIn.addEventListener('input', function() { it.defectId = defIn.value; saveLocal(); });
      tIn.addEventListener('input', function() { it.tester = tIn.value; saveLocal(); });
      hvIn.addEventListener('change', function() { it.humanVerified = hvIn.checked; saveLocal(); });

      row.appendChild(actWrap);
      row.appendChild(defWrap);
      row.appendChild(tWrap);
      row.appendChild(hvWrap);
      row.appendChild(tsWrap);
      card.appendChild(row);
      container.appendChild(card);
    });
  }

  ['fCat','fRisk','fStatus','fSearch','fPendingOnly'].forEach(function(id) {
    document.getElementById(id).addEventListener('input', renderList);
    document.getElementById(id).addEventListener('change', renderList);
  });
  document.getElementById('globalTester').addEventListener('input', saveLocal);
  document.getElementById('envInput').addEventListener('input', saveLocal);
  document.getElementById('fCompactMode').addEventListener('change', function() {
    applyCompactClass();
    saveLocal();
  });

  function downloadFile(name, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  var btnJson = document.getElementById('btnExportJson');
  if (btnJson) {
    btnJson.addEventListener('click', function() {
      var eb = parseEnvBuild();
      var payload = {
        runId: RUN_DATA.runId,
        env: eb.env,
        buildVersion: eb.buildVersion,
        exportedAt: new Date().toISOString(),
        items: RUN_DATA.items.map(function(it) {
          return {
            tcId: it.tcId,
            status: it.status,
            tester: it.tester || (it.status !== 'Pending' ? document.getElementById('globalTester').value.trim() : ''),
            executorType: it.executorType || 'human',
            humanVerified: Boolean(it.humanVerified),
            testedAt: it.testedAt || '',
            actualResult: it.actualResult || '',
            defectId: it.defectId || ''
          };
        })
      };
      downloadFile(RUN_DATA.runId + '-results.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    });
  }

  var btnCsv = document.getElementById('btnExportCsv');
  if (btnCsv) {
    btnCsv.addEventListener('click', function() {
      function csvEsc(v) {
        var s = String(v == null ? '' : v);
        if (/^[=+@\\t]|^-(?!\\s*$|[\\d.]+\\s*$)/.test(s)) {
          s = "'" + s;
        }
        return /[",\\r\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }
      var lines = [I18N.csvHeaders.map(csvEsc).join(',')];
      var gTesterVal = document.getElementById('globalTester').value.trim();
      RUN_DATA.items.forEach(function(it) {
        lines.push([
          it.tcId, it.reqId, it.category, it.isRegression ? 'REG (' + (it.impactScope || 'impact') + ')' : 'No', it.risk, it.riskReason || '',
          it.title, it.sourceRef, it.preconditions, String(it.steps || '').replace(/\\r?\\n/g, ' | '),
          it.expectedResult, it.executionMode || 'manual', it.status, it.tester || (it.status !== 'Pending' ? gTesterVal : ''),
          it.executorType || 'human', it.humanVerified ? 'Yes' : 'No', it.testedAt || '',
          document.getElementById('envInput').value, it.actualResult || '', it.defectId || ''
        ].map(csvEsc).join(','));
      });
      downloadFile(RUN_DATA.runId + '.csv', '\\uFEFF' + lines.join('\\r\\n'), 'text/csv;charset=utf-8');
    });
  }

  var btnPrint = document.getElementById('btnPrint');
  if (btnPrint) btnPrint.addEventListener('click', function() { window.print(); });

  var btnReset = document.getElementById('btnReset');
  if (btnReset) {
    btnReset.addEventListener('click', function() {
      if (!window.confirm(I18N.ui.confirmReset || 'Clear locally saved draft progress and reload?')) return;
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      location.reload();
    });
  }

  applyCompactClass();
  renderKpis();
  renderList();
})();
</script>
</body>
</html>
`;
}

function findBrowserExecutable(explicitPath = null) {
  if (explicitPath && fs.existsSync(explicitPath)) return explicitPath;
  const candidates = [];
  if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    );
  } else if (process.platform === 'win32') {
    candidates.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
    );
  } else {
    for (const bin of ['google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge']) {
      const res = spawnSync('which', [bin], { encoding: 'utf8' });
      if (res.status === 0 && res.stdout.trim()) {
        candidates.push(res.stdout.trim().split(/\r?\n/)[0]);
      }
    }
  }
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function exportPdf(runData, lang, outPath, options = {}) {
  const html = exportHtml(runData, lang, { printableOnly: true });
  const browser = options.noBrowser ? null : findBrowserExecutable(options.browser);
  ensureDir(path.dirname(outPath));

  if (!browser) {
    const fallbackPath = outPath.replace(/\.pdf$/i, '.printable.html');
    fs.writeFileSync(fallbackPath, html, 'utf8');
    return { ok: true, fallback: true, outputPath: fallbackPath };
  }

  const tmpHtml = path.join(os.tmpdir(), `sa-qa-print-${Date.now()}.html`);
  fs.writeFileSync(tmpHtml, html, 'utf8');
  try {
    const fileUrl = pathToFileURL(tmpHtml).href;
    const res = spawnSync(browser, [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${outPath}`,
      fileUrl
    ], { encoding: 'utf8', timeout: 15000 });

    if (res.status === 0 && fs.existsSync(outPath)) {
      return { ok: true, fallback: false, outputPath: outPath };
    }
    const fallbackPath = outPath.replace(/\.pdf$/i, '.printable.html');
    fs.writeFileSync(fallbackPath, html, 'utf8');
    return { ok: true, fallback: true, outputPath: fallbackPath };
  } finally {
    try { fs.rmSync(tmpHtml, { force: true }); } catch (_) {}
  }
}

function filterRunByRisk(runData, riskFlag) {
  if (!riskFlag) return runData;
  const riskSet = new Set(String(riskFlag).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean));
  if (riskSet.size === 0) return runData;
  return {
    ...runData,
    items: (runData.items || []).filter((it) => riskSet.has(String(it.risk || '').toUpperCase()))
  };
}

function resolveExportSource(cwd, target, flags = {}) {
  const cfg = readConfig(cwd);
  const runs = loadAllTestRuns(cwd);
  const isReqTarget = Boolean(target && /^REQ-\d+/i.test(String(target).trim()));

  if (target && String(target).toLowerCase() !== 'latest' && !isReqTarget) {
    const matchedRun = runs.find((r) => r.runId.toUpperCase() === String(target).toUpperCase());
    if (matchedRun) {
      const filtered = filterRunByRisk(matchedRun, flags.risk);
      if (filtered.items.length === 0) return { error: 'not_found', target };
      return { kind: 'run', runData: filtered, lang: matchedRun.lang || cfg.lang };
    }
    return { error: 'run_not_found', target };
  }

  if (runs.length > 0 && (!target || String(target).toLowerCase() === 'latest')) {
    const latest = runs[runs.length - 1];
    const filtered = filterRunByRisk(latest, flags.risk);
    if (filtered.items.length === 0) return { error: 'not_found', target };
    return { kind: 'run', runData: filtered, lang: latest.lang || cfg.lang };
  }

  // Build preview export from qa/test-cases/ (only for REQ-xxx target or when no runs exist & no specific run target was given)
  const caseFiles = loadAllTestCases(cwd);
  const reqFilter = isReqTarget ? String(target).trim().toUpperCase() : null;
  const riskSet = flags.risk
    ? new Set(String(flags.risk).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))
    : null;

  const items = [];
  for (const cf of caseFiles) {
    if (reqFilter && cf.reqId.toUpperCase() !== reqFilter) continue;
    for (const c of cf.cases) {
      if (riskSet && !riskSet.has(String(c.risk).toUpperCase())) continue;
      items.push({
        ...c,
        status: c.defaultStatus === 'N/A' ? 'N/A' : 'Pending',
        tester: '',
        executorType: 'human',
        humanVerified: false,
        testedAt: '',
        actualResult: '',
        defectId: ''
      });
    }
  }

  if (items.length === 0) return { error: 'not_found', target };

  return {
    kind: 'cases',
    lang: cfg.lang,
    runData: {
      runId: reqFilter || 'TEST-CASES-PREVIEW',
      env: 'Design',
      buildVersion: 'case-library',
      createdAt: new Date().toISOString(),
      items
    }
  };
}

function runExport({ cwd = process.cwd(), target = null, flags = {} } = {}) {
  const cfg = readConfig(cwd);
  const resolved = resolveExportSource(cwd, target, flags);
  if (!resolved || resolved.error) {
    const reason = (resolved && resolved.error) || 'not_found';
    if (reason === 'run_not_found') {
      console.error(`Test run not found: ${target}`);
    } else {
      console.error('No matching test run or test cases found to export.');
    }
    return { ok: false, reason, target };
  }

  const { runData, lang } = resolved;
  const rawFmt = String(flags.format || cfg.defaultExport || 'html').toLowerCase();
  if (flags.format && rawFmt !== 'all' && !EXPORT_FORMATS.includes(rawFmt)) {
    console.error(`Invalid export format: ${flags.format}. Supported: ${EXPORT_FORMATS.join(', ')}, all`);
    return { ok: false, reason: 'invalid_format', format: flags.format };
  }
  const formats = rawFmt === 'all' ? [...EXPORT_FORMATS] : [EXPORT_FORMATS.includes(rawFmt) ? rawFmt : 'html'];

  const defaultDir = resolved.kind === 'run'
    ? path.join(cwd, 'qa', 'test-runs', runData.runId, 'exports')
    : path.join(cwd, 'qa', 'exports');
  ensureDir(defaultDir);

  const outputs = [];
  for (const fmt of formats) {
    const outPath = flags.output && formats.length === 1
      ? (path.isAbsolute(flags.output) ? flags.output : path.join(cwd, flags.output))
      : path.join(defaultDir, `${runData.runId}.${fmt}`);
    ensureDir(path.dirname(outPath));

    if (fmt === 'html') {
      fs.writeFileSync(outPath, exportHtml(runData, lang), 'utf8');
      outputs.push({ format: 'html', path: outPath });
      console.log(t(lang, 'exportDone', 'html', path.relative(cwd, outPath)));
    } else if (fmt === 'csv') {
      fs.writeFileSync(outPath, exportCsv(runData, lang), 'utf8');
      outputs.push({ format: 'csv', path: outPath });
      console.log(t(lang, 'exportDone', 'csv', path.relative(cwd, outPath)));
    } else if (fmt === 'md') {
      fs.writeFileSync(outPath, exportMd(runData, lang), 'utf8');
      outputs.push({ format: 'md', path: outPath });
      console.log(t(lang, 'exportDone', 'md', path.relative(cwd, outPath)));
    } else if (fmt === 'pdf') {
      const pdfRes = exportPdf(runData, lang, outPath, {
        browser: flags.browser,
        noBrowser: Boolean(flags['no-browser'])
      });
      outputs.push({ format: pdfRes.fallback ? 'html-printable' : 'pdf', path: pdfRes.outputPath });
      console.log(t(lang, 'exportDone', pdfRes.fallback ? 'pdf->printable-html' : 'pdf', path.relative(cwd, pdfRes.outputPath)));
    }
  }

  return { ok: true, runId: runData.runId, outputs, stats: computeRunStats(runData.items) };
}

module.exports = {
  escapeCsvCell,
  exportCsv,
  exportMd,
  exportHtml,
  exportPdf,
  findBrowserExecutable,
  runExport
};
