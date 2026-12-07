// Runs the read-only specs one step at a time, in the order of the README "Suggested order" table.
// Playwright sorts file arguments alphabetically, so each step is its own `playwright test` call.
//
//   npm run test:ordered              run steps 1 to 23, keep going after a failed step, print a summary
//   npm run test:ordered -- --stop    stop at the first failed step
//   npm run test:ordered -- --list    print the steps without running anything
//   npm run test:ordered -- --from 6  start at step 6 (steps 1 to 5 skipped)
//
// The specs that write to the live site are NOT in this list: admin-job-posts.spec.ts, application-journey.spec.ts and the
// full registration. Their flags (ALLOW_JOB_POST_WRITES, RUN_APPLICATION_JOURNEY, RUN_FULL_REGISTRATION) are never set here.
// Steps 6 to 23 need ADMIN_STORAGE_STATE in .env (README, Admin login). Run it from the project root.

import { spawn } from 'node:child_process';

// Runs one `playwright test` call, streams its output live and keeps a copy to read the totals.
function runStep(files) {
  return new Promise((resolve) => {
    let out = '';
    const p = spawn('npx', ['playwright', 'test', ...files], { shell: true, stdio: ['inherit', 'pipe', 'inherit'] });
    p.stdout.on('data', (d) => { out += d; process.stdout.write(d); });
    p.on('close', (code) => resolve({ code, out }));
  });
}

const STEPS = [
  ['Landing page', ['tests/landing.spec.ts']],
  ['Landing buttons', ['tests/landing-buttons.spec.ts']],
  ['Job browsing', ['tests/jobs.spec.ts']],
  ['Registration (read-only cases)', ['tests/register.spec.ts']],
  ['Login', ['tests/login.spec.ts']],
  ['Applicant Portal and apply', ['tests/applicant-applications.spec.ts', 'tests/apply-job.spec.ts']],
  ['HR Applications', ['tests/admin-applications.spec.ts']],
  ['HR Applications part 2', ['tests/admin-applications-part2.spec.ts']],
  ['HR-MPSB Panel', ['tests/hr-mpsb.spec.ts']],
  ['Calendar Schedules', ['tests/calendar-schedules.spec.ts']],
  ['Email Templates', ['tests/email-templates.spec.ts']],
  ['Sms Templates', ['tests/sms-templates.spec.ts']],
  ['Action Logs', ['tests/action-logs.spec.ts']],
  ['Exam Management', ['tests/exam-management.spec.ts']],
  ['Examinee Management', ['tests/examinee-management.spec.ts']],
  ['Users', ['tests/users.spec.ts']],
  ['HRMPSB list', ['tests/hrmpsb-list.spec.ts']],
  ['Administrators', ['tests/administrators.spec.ts']],
  ['Dashboard', ['tests/dashboard.spec.ts']],
  ['Settings', ['tests/settings.spec.ts']],
  ['Admin Extras', ['tests/admin-extras.spec.ts']],
  ['Applicant Portal Extras', ['tests/applicant-portal-extras.spec.ts']],
  ['HR-MPSB Panel Extras', ['tests/hrmpsb-panel-extras.spec.ts']],
];

const args = process.argv.slice(2);
const stopOnFail = args.includes('--stop');
const listOnly = args.includes('--list');
const fromIdx = args.indexOf('--from');
const from = fromIdx >= 0 ? Number(args[fromIdx + 1]) : 1;
if (!Number.isInteger(from) || from < 1 || from > STEPS.length) {
  console.error(`--from needs a step number between 1 and ${STEPS.length}`);
  process.exit(2);
}

const plan = STEPS.map(([name, files], i) => ({ n: i + 1, name, files })).filter((s) => s.n >= from);

if (listOnly) {
  for (const s of plan) console.log(`${String(s.n).padStart(2)}. ${s.name}: ${s.files.join(' ')}`);
  process.exit(0);
}

const results = [];
for (const s of plan) {
  console.log(`\n=== Step ${s.n}/${STEPS.length}: ${s.name} ===`);
  const r = await runStep(s.files);
  const ok = r.code === 0;
  // A step where every test skipped itself (for example no saved login) exits 0 but proved nothing.
  const skipped = ok && !/d+ passed/.test(r.out) && /d+ skipped/.test(r.out);
  results.push({ ...s, ok, skipped });
  if (!ok && stopOnFail) {
    console.log(`\nStopped at step ${s.n} (--stop).`);
    break;
  }
}

console.log('\n=== Summary ===');
for (const r of results) console.log(`${r.skipped ? 'SKIP' : r.ok ? 'PASS' : 'FAIL'}  ${String(r.n).padStart(2)}. ${r.name}`);
if (results.some((r) => r.skipped)) console.log('SKIP = every test in the step skipped itself (check ADMIN_STORAGE_STATE in .env and the skip messages above).');
const notRun = plan.length - results.length;
if (notRun > 0) console.log(`${notRun} step(s) not run.`);
console.log('A red step is not always a regression: open defects are marked test.fail, and see the README "Specs" notes.');
process.exit(results.every((r) => r.ok) && notRun === 0 ? 0 : 1);
