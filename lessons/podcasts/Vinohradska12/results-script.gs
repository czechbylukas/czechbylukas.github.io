// Google Apps Script for Vinohradská 12 exercise results.
// Setup: in a new Google Sheet open Extensions > Apps Script, paste this file, change TOKEN,
// then Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
// Copy the web app URL into RESULTS_ENDPOINT in index.html and report.html.

const TOKEN = 'CHANGE-ME-TO-A-LONG-SECRET';
const SUBMISSIONS_SHEET = 'Submissions';
const WRONG_SHEET = 'WrongAnswers';
const SUBMISSION_HEADERS = ['id', 'timestamp', 'episode', 'episodeTitle', 'level', 'total', 'correct'];
const WRONG_HEADERS = ['submissionId', 'timestamp', 'episode', 'level', 'exercise', 'question', 'prompt', 'student', 'expected', 'correct'];
const SUMMARY_SHEET = 'Souhrn';
const SUMMARY_HEADERS = ['Epizoda', 'Úroveň', 'Cvičení', 'Otázka', 'Správná odpověď (celé znění)', 'Špatně (počet)', 'Pokusů', 'Špatně %', 'Všechny špatné odpovědi (počet)'];

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body.action === 'submit') return saveSubmission_(body);
  if (body.token !== TOKEN) return jsonOut_({ ok: false, error: 'unauthorized' });
  if (body.action === 'delete') return deleteSubmission_(body.id);
  if (body.action === 'clear') return clearAll_();
  return jsonOut_({ ok: false, error: 'unknown action' });
}

function doGet(e) {
  if (!e.parameter.token || e.parameter.token !== TOKEN) return jsonOut_({ ok: false, error: 'unauthorized' });
  return jsonOut_({
    ok: true,
    submissions: rowsAsObjects_(submissionsSheet_()),
    wrong: rowsAsObjects_(wrongSheet_())
  });
}

function saveSubmission_(s) {
  const now = new Date();
  submissionsSheet_().appendRow([s.id, now, s.episode, s.episodeTitle, s.level, s.total, s.correct]);
  const wrong = wrongSheet_();
  const rows = (s.wrong || []).map(w => [s.id, now, s.episode, s.level, w.exercise, w.question, w.prompt, w.student, w.expected, w.correct]);
  if (rows.length > 0) {
    wrong.getRange(wrong.getLastRow() + 1, 1, rows.length, WRONG_HEADERS.length).setValues(rows);
  }
  rebuildSummary_();
  return jsonOut_({ ok: true });
}

function deleteSubmission_(id) {
  deleteRowsWhere_(submissionsSheet_(), id);
  deleteRowsWhere_(wrongSheet_(), id);
  rebuildSummary_();
  return jsonOut_({ ok: true });
}

function clearAll_() {
  [submissionsSheet_(), wrongSheet_()].forEach(sh => {
    if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
  });
  rebuildSummary_();
  return jsonOut_({ ok: true });
}

// Every submission answers all questions of its episode and level, so attempts = submissions for that pair.
function rebuildSummary_() {
  const attempts = {};
  rowsAsObjects_(submissionsSheet_()).forEach(s => {
    const key = s.episode + '|' + s.level;
    attempts[key] = (attempts[key] || 0) + 1;
  });

  const groups = {};
  rowsAsObjects_(wrongSheet_()).forEach(w => {
    const key = [w.episode, w.level, w.exercise, w.question].join('|');
    const g = groups[key] || (groups[key] = { ...w, wrong: 0, answers: {} });
    g.wrong++;
    g.answers[w.student] = (g.answers[w.student] || 0) + 1;
  });

  const rows = Object.values(groups)
    .sort((a, b) => b.wrong - a.wrong)
    .map(g => {
      const tries = attempts[g.episode + '|' + g.level] || g.wrong;
      const allWrong = Object.entries(g.answers)
        .sort((a, b) => b[1] - a[1])
        .map(([answer, n]) => `• ${answer} (${n}×)`)
        .join('\n');
      return [g.episode, g.level, g.exercise, `${g.question}. ${g.prompt}`, g.correct || g.expected,
        g.wrong, tries, Math.round(100 * g.wrong / tries) + ' %', allWrong];
    });

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SUMMARY_SHEET);
  if (!sh) sh = ss.insertSheet(SUMMARY_SHEET, 0);
  sh.clear();
  sh.getRange(1, 1, 1, SUMMARY_HEADERS.length).setValues([SUMMARY_HEADERS]).setFontWeight('bold');
  sh.setFrozenRows(1);
  if (rows.length > 0) {
    sh.getRange(2, 1, rows.length, SUMMARY_HEADERS.length).setValues(rows);
  }
}

// Public wrapper: Apps Script hides functions whose names end in "_" from the Run menu.
function rebuildSummary() { rebuildSummary_(); }

// Column A holds the submission id in both sheets. Walk bottom-up so row numbers stay valid.
function deleteRowsWhere_(sh, id) {
  const values = sh.getDataRange().getValues();
  for (let r = values.length - 1; r >= 1; r--) {
    if (String(values[r][0]) === String(id)) sh.deleteRow(r + 1);
  }
}

function submissionsSheet_() { return getOrCreateSheet_(SUBMISSIONS_SHEET, SUBMISSION_HEADERS); }
function wrongSheet_() { return getOrCreateSheet_(WRONG_SHEET, WRONG_HEADERS); }

function getOrCreateSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  } else {
    // Sheets created earlier may lack newer columns; append any missing header.
    const have = sh.getLastColumn() > 0 ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
    headers.forEach(h => {
      if (have.indexOf(h) === -1) {
        have.push(h);
        sh.getRange(1, have.length).setValue(h);
      }
    });
  }
  return sh;
}

function rowsAsObjects_(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
