// Syncs the CSV files in test-cases/ to the Google Sheet "[QA 2026] Recruitment System".
//
//   npm run sheet:sync                   dry run: lists what would change, writes nothing
//   npm run sheet:sync -- --apply        writes the changes
//   npm run sheet:sync -- --tab "Users"  only the tab whose name matches (also with --apply)
//
// Rules (agreed with the owner):
//   - One CSV = one tab. The tab name is the file name without the "14-" prefix and ".csv". Case, spaces and dashes are ignored
//     when matching, so "Sms Templates" finds "SMS Templates". Add an exception to TAB_NAMES below if a tab is named differently.
//   - Rows are matched by Test case ID. Columns are matched by the header text in the sheet (Notes is column AC, not the 11th).
//   - The Status column of an existing row is NEVER written. A new row (ID not on the tab yet) gets its Status from the CSV once.
//   - An empty CSV cell never overwrites a filled sheet cell, so results typed by hand in the sheet are safe.
//   - Nothing is deleted. A row on the tab that is not in the CSV is only listed.
//   - The header block (rows above the table) and every other column are not touched.
//   - Values are written as plain text (RAW), so a step like "=1" is never read as a formula.
// Setup: see README.md ("Sync the CSVs to Google Sheets"). Needs GOOGLE_SHEET_ID and GOOGLE_SERVICE_ACCOUNT_FILE in .env.

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse/sync';
import { google } from 'googleapis';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CSV_DIR = join(ROOT, 'test-cases');

// CSV file name (without "NN-" and ".csv") -> exact tab name, only for tabs whose name does not match its file.
const TAB_NAMES = {
  // 'Exam Management': 'Exams',
};

try { process.loadEnvFile(join(ROOT, '.env')); } catch { /* .env is optional when the variables are already set */ }

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const onlyIdx = args.indexOf('--tab');
const ONLY = onlyIdx >= 0 ? args[onlyIdx + 1] : '';
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const text = (s) => String(s ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const KEY_FILE = process.env.GOOGLE_SERVICE_ACCOUNT_FILE;
if (!SHEET_ID || !KEY_FILE) {
  console.error('Set GOOGLE_SHEET_ID and GOOGLE_SERVICE_ACCOUNT_FILE in .env (see README, "Sync the CSVs to Google Sheets").');
  process.exit(1);
}
const keyPath = join(ROOT, KEY_FILE);
if (!existsSync(keyPath)) {
  console.error(`Service account key not found: ${keyPath}`);
  process.exit(1);
}

const colLetter = (n) => {
  let s = '';
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
  return s;
};
const quoteTab = (t) => `'${t.replace(/'/g, "''")}'`;

const auth = new google.auth.GoogleAuth({ keyFile: keyPath, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
const sheets = google.sheets({ version: 'v4', auth });

// ---- 1. CSV files -> tab names
const files = readdirSync(CSV_DIR).filter((f) => f.toLowerCase().endsWith('.csv'))
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
const jobs = [];
for (const file of files) {
  const base = file.replace(/\.csv$/i, '').replace(/^\d+-/, '');
  const csvName = TAB_NAMES[base] ?? base;
  if (ONLY && norm(csvName) !== norm(ONLY) && norm(base) !== norm(ONLY)) continue;
  const records = parse(readFileSync(join(CSV_DIR, file), 'utf8'), { bom: true, columns: true, skip_empty_lines: true });
  jobs.push({ file, csvName, records });
}
if (jobs.length === 0) { console.error(ONLY ? `No CSV matches --tab "${ONLY}".` : 'No CSV files found.'); process.exit(1); }

// ---- 2. the tabs of the spreadsheet
const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties(title,gridProperties(rowCount,columnCount),sheetId)' });
const tabs = meta.data.sheets.map((s) => s.properties);
const tabByNorm = new Map(tabs.map((t) => [norm(t.title), t]));

const matched = [];
const missing = [];
for (const job of jobs) {
  const tab = tabByNorm.get(norm(job.csvName));
  if (tab) matched.push({ ...job, tab }); else missing.push(job);
}

// ---- 3. read every matched tab in one call
const read = matched.length
  ? await sheets.spreadsheets.values.batchGet({
      spreadsheetId: SHEET_ID,
      ranges: matched.map((j) => quoteTab(j.tab.title)),
      valueRenderOption: 'FORMATTED_VALUE',
    })
  : { data: { valueRanges: [] } };

const data = [];          // values.batchUpdate payload
const report = [];
const extraRows = [];     // rows to add to the grid: { sheetId, count }
let changedCells = 0, newRows = 0;

matched.forEach((job, i) => {
  const grid = read.data.valueRanges[i].values ?? [];
  const title = job.tab.title;

  // header row: the row whose first cell is "Test case ID"
  const headerIdx = grid.findIndex((r) => norm(r[0]) === 'testcaseid');
  if (headerIdx < 0) { report.push(`${title}: SKIPPED, no header row with "Test case ID" in column A`); return; }
  const headerRow = grid[headerIdx];
  const colOf = new Map();
  headerRow.forEach((h, c) => { if (h && !colOf.has(norm(h))) colOf.set(norm(h), c + 1); });

  const csvCols = Object.keys(job.records[0] ?? {});
  const usable = [];
  const noCol = [];
  for (const name of csvCols) {
    const c = colOf.get(norm(name));
    if (c) usable.push({ name, col: c }); else noCol.push(name);
  }
  const idCol = colOf.get('testcaseid');
  const statusCol = colOf.get('status');

  // rows of the tab by ID
  const rowOf = new Map();
  let lastUsed = headerIdx + 1; // 1-based row number of the header
  for (let r = headerIdx + 1; r < grid.length; r += 1) {
    const id = String(grid[r][idCol - 1] ?? '').trim();
    if (id) { rowOf.set(id, r + 1); lastUsed = r + 1; }
  }
  const csvIds = new Set(job.records.map((x) => String(x['Test case ID']).trim()));
  const sheetOnly = [...rowOf.keys()].filter((id) => !csvIds.has(id));

  const lines = [];
  let cells = 0, added = 0, kept = 0;
  let nextRow = lastUsed + 1;

  for (const rec of job.records) {
    const id = String(rec['Test case ID']).trim();
    const row = rowOf.get(id);
    if (row) {
      const cur = grid[row - 1] ?? [];
      const diff = [];
      for (const { name, col } of usable) {
        if (norm(name) === 'testcaseid' || col === statusCol) continue; // never rewrite the ID or Status of an existing row
        const want = text(rec[name]);
        const have = text(cur[col - 1]);
        if (want === '') { if (have !== '') kept += 1; continue; }
        if (want === have) continue;
        diff.push(name);
        data.push({ range: `${quoteTab(title)}!${colLetter(col)}${row}`, values: [[want]] });
      }
      if (diff.length) { cells += diff.length; lines.push(`    ${id}: ${diff.join(', ')}`); }
    } else {
      const row2 = nextRow; nextRow += 1; added += 1;
      for (const { name, col } of usable) {
        const want = text(rec[name]);
        if (want === '') continue;
        data.push({ range: `${quoteTab(title)}!${colLetter(col)}${row2}`, values: [[want]] });
      }
      lines.push(`    ${id}: NEW row ${row2}`);
    }
  }

  if (nextRow - 1 > job.tab.gridProperties.rowCount) {
    extraRows.push({ sheetId: job.tab.sheetId, count: nextRow - 1 - job.tab.gridProperties.rowCount });
  }
  changedCells += cells; newRows += added;

  const head = `${title}  <-  ${job.file}: ${cells} cell(s) to change, ${added} new row(s)`;
  report.push(head);
  report.push(...lines);
  if (noCol.length) report.push(`    (no column named ${noCol.join(', ')} on the tab: not synced)`);
  if (kept) report.push(`    (${kept} filled sheet cell(s) left alone because the CSV cell is empty)`);
  if (sheetOnly.length) report.push(`    (on the tab but not in the CSV, left alone: ${sheetOnly.join(', ')})`);
});

for (const m of missing) report.push(`${m.file}: NO TAB named "${m.csvName}". Rename the tab, or add it to TAB_NAMES in scripts/sync-sheet.mjs. Skipped.`);

console.log(report.join('\n'));
console.log(`\n${APPLY ? 'APPLY' : 'DRY RUN'}: ${changedCells} cell(s) to change, ${newRows} new row(s), ${missing.length} CSV file(s) without a tab.`);

if (!APPLY) {
  console.log('Nothing was written. Run again with  -- --apply  to write.');
  process.exit(0);
}
if (data.length === 0) { console.log('Already in sync. Nothing to write.'); process.exit(0); }

// ---- 4. write
if (extraRows.length) {
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: { requests: extraRows.map((e) => ({ appendDimension: { sheetId: e.sheetId, dimension: 'ROWS', length: e.count } })) },
  });
}
for (let i = 0; i < data.length; i += 400) {
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: { valueInputOption: 'RAW', data: data.slice(i, i + 400) },
  });
}
console.log(`Written: ${data.length} cell(s).`);
