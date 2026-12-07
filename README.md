# ZCMC Recruitment Portal: Playwright tests

Automated tests for the **live** site <https://recruitment.zcmc.online/>.

## Continue on another PC
This repo has one branch per system. The Recruitment System tests are on the branch `recruitment-system`.
```
git clone -b recruitment-system https://github.com/moonofblues/zcmc-e2e-tests.git
cd zcmc-e2e-tests
npm run setup
```
`npm run setup` runs `npm install`, `npx playwright install chromium` and `node scripts/restore-skills.mjs`. The last one downloads the Claude Code skills (`.agents/skills`, linked from `.claude/skills`) from the commits pinned in `skills-lock.json`; they are not stored in the repo. Needs Node 22+, git and internet. Open the folder in Claude Code afterwards: `CLAUDE.md` tells it what to do, and **`TODO.md` lists what is blocked and what is left**.

Secrets are NOT in the repo. Create them yourself:
1. `.env`: copy `.env.example` and fill it in.
2. `admin-state.json`: sign in by hand and save the session (see "Admin login" below). Never commit it.

`test-results/` is committed on purpose so the last run can be inspected from any PC. Running the tests rewrites that folder, so `git status` will show changes after a run.

## Rules for a live system
- Tests are read-only except the final-submit group `TC-REG-031` to `TC-REG-033`, which creates a real account and is skipped unless `RUN_FULL_REGISTRATION=1`. Use a NEW `TEST_EMAIL` for every run. The email `zcmc.pwtest01@mailinator.com` is already registered.
- `TC-REG-010` to `TC-REG-030` and `TC-REG-034` to `TC-REG-035` walk through registration Steps 1-7 but stop before Finish Registration. The site may still save a draft after Step 1.
- The Portal Gateway tests (`TC-LOGIN-009` to `TC-LOGIN-015`) sign in once each with an existing account. They skip unless `TEST_LOGIN_EMAIL` and `TEST_LOGIN_PASSWORD` are set in `.env`.
- The Admin / Staff Job Posts tests (`TC-JP-001` to `TC-JP-074`, file `tests/admin-job-posts.spec.ts`) are read-only except two groups that run only with `ALLOW_JOB_POST_WRITES=1`: the "writes" group (`TC-JP-045`, `TC-JP-047`, `TC-JP-048`) creates and deletes a real "PW TEST" post, and the publish/edit/view group (`TC-JP-055` to `TC-JP-069`, run in order) creates one PW TEST post, publishes it for a short time and deletes it. **While it is published, real applicants can see it on `/jobs`.** Run that group at a quiet time. All Job Posts tests skip unless `ADMIN_STORAGE_STATE` is set (see "Admin login" below).
- Tests run one at a time (`workers: 1`) to avoid loading the site.
- Use throwaway data only. Mailinator inboxes are public.
- Keep credentials in `.env` (git-ignored). Copy `.env.example` to `.env`.

## Setup (already done on this machine)
```
npm install
npx playwright install chromium
```

## Run
```
npm test                 # everything
npm run test:landing     # landing page + buttons
npm run test:jobs        # job browsing
npm run test:register    # registration form checks
npm run test:login       # login
npm run report           # open the HTML report
```
Full registration (creates a real account): `$env:RUN_FULL_REGISTRATION="1"; npm run test:register`

Admin / Staff Job Posts (read-only): `npx playwright test tests/admin-job-posts.spec.ts`
Job Posts including the tests that create and delete a post: `$env:ALLOW_JOB_POST_WRITES="1"; npx playwright test tests/admin-job-posts.spec.ts`

## Specs and what each needs

There is no required run order. The specs do not depend on each other: each one checks its own prerequisites and skips itself with a message if they are missing. Playwright runs the files one at a time (`workers: 1`) in alphabetical order, and that order is not intentional.

### Suggested order (not required)

The numbers match the CSV files in `test-cases/`. The order follows the user journey and goes from the safest specs to the ones that write. Run one step at a time and stop at the first surprise: the site is live.

| # | Spec | CSV | Command |
|---|---|---|---|
| 1 | `landing.spec.ts` | `1-Landing Page.csv` | `npx playwright test tests/landing.spec.ts` |
| 2 | `landing-buttons.spec.ts` | `2-Landing Buttons.csv` | `npx playwright test tests/landing-buttons.spec.ts` |
| 3 | `jobs.spec.ts` | `3-Job Browsing.csv` | `npx playwright test tests/jobs.spec.ts` |
| 4 | `register.spec.ts` | `4-Registration.csv` | `npx playwright test tests/register.spec.ts` |
| 5 | `login.spec.ts` | `5-Login.csv` | `npx playwright test tests/login.spec.ts` |
| 6 | `applicant-applications.spec.ts` (and `apply-job.spec.ts`) | `6-Applicant Portal.csv` | `npx playwright test tests/applicant-applications.spec.ts tests/apply-job.spec.ts` |
| 7 | `admin-applications.spec.ts` | `7-HR Applications.csv` | `npx playwright test tests/admin-applications.spec.ts` |
| 8 | `admin-applications-part2.spec.ts` | `8-HR Applications Part 2.csv` | `npx playwright test tests/admin-applications-part2.spec.ts` |
| 9 | `hr-mpsb.spec.ts` | `9-HR-MPSB Panel.csv` | `npx playwright test tests/hr-mpsb.spec.ts` |
| 10 | `calendar-schedules.spec.ts` | `10-Calendar Schedules.csv` | `npx playwright test tests/calendar-schedules.spec.ts` |
| 11 | `email-templates.spec.ts` | `11-Email Templates.csv` | `npx playwright test tests/email-templates.spec.ts` |
| 12 | `sms-templates.spec.ts` | `12-Sms Templates.csv` | `npx playwright test tests/sms-templates.spec.ts` |
| 13 | `action-logs.spec.ts` | `13-Action Logs.csv` | `npx playwright test tests/action-logs.spec.ts` |
| 14 | `exam-management.spec.ts` | `14-Exam Management.csv` | `npx playwright test tests/exam-management.spec.ts` |
| 15 | `examinee-management.spec.ts` | `15-Examinee Management.csv` | `npx playwright test tests/examinee-management.spec.ts` |
| 16 | `users.spec.ts` | `16-Users.csv` | `npx playwright test tests/users.spec.ts` |
| 17 | `hrmpsb-list.spec.ts` | `17-HRMPSB.csv` | `npx playwright test tests/hrmpsb-list.spec.ts` |
| 18 | `administrators.spec.ts` | `18-Administrators.csv` | `npx playwright test tests/administrators.spec.ts` |
| 19 | `dashboard.spec.ts` | `19-Dashboard.csv` | `npx playwright test tests/dashboard.spec.ts` |
| 20 | `settings.spec.ts` | `20-Settings.csv` | `npx playwright test tests/settings.spec.ts` |
| 21 | `admin-extras.spec.ts` | `21-Admin Extras.csv` | `npx playwright test tests/admin-extras.spec.ts` |
| 22 | `applicant-portal-extras.spec.ts` | `22-Applicant Portal Extras.csv` | `npx playwright test tests/applicant-portal-extras.spec.ts` |
| 23 | `hrmpsb-panel-extras.spec.ts` | `23-HRMPSB Panel Extras.csv` | `npx playwright test tests/hrmpsb-panel-extras.spec.ts` |

- `npm run test:ordered` runs steps 1 to 23 in this order (each step is its own Playwright call, because Playwright sorts file arguments alphabetically). It keeps going after a failed step and prints a PASS/FAIL summary. Options: `-- --stop` stops at the first failed step, `-- --from 6` starts at step 6, `-- --list` only prints the steps and runs nothing. It never sets the write flags.
- Steps 6 to 23 need `ADMIN_STORAGE_STATE`. A step where every test skipped itself (no saved login) is listed as `SKIP` in the summary, not `PASS`. Steps 1 to 3 need nothing, so they are the best first run.
- The specs that write (`admin-job-posts.spec.ts` with `ALLOW_JOB_POST_WRITES=1`, `application-journey.spec.ts`, the full registration) are not in this list. Run them last and only when you decide to.
- The saved login is a server-side module session: never run two of the admin specs at the same time, and do not open the site in another browser with the same login while a spec runs.

Run a single spec with `npx playwright test tests/<file>`.

| Spec | Covers | Needs (in `.env`) | Writes to the live site? |
|---|---|---|---|
| `landing.spec.ts` | Landing page | nothing | No |
| `landing-buttons.spec.ts` | Landing page buttons | nothing | No |
| `jobs.spec.ts` | Job browsing | a published job, otherwise it skips | No |
| `register.spec.ts` | Registration | Nothing for TC-REG-001 to 030, 034, 035. `RUN_FULL_REGISTRATION=1` for TC-REG-031 to 033. Optional: `TEST_EMAIL`, `TEST_PASSWORD`, `TEST_MOBILE`, `TEST_EXISTING_EMAIL` (defaults exist) | Full flow creates a real account. The other cases stop before Finish Registration, but the site may save a draft after Step 1 |
| `login.spec.ts` | Login | `TEST_LOGIN_EMAIL`, `TEST_LOGIN_PASSWORD`, and `TEST_APPLICANT_ONLY_EMAIL` / `TEST_APPLICANT_ONLY_PASSWORD` for the applicant-only case | No |
| `apply-job.spec.ts` | Apply Now from the public page | a published job, `ADMIN_STORAGE_STATE` | No |
| `applicant-applications.spec.ts` | Applicant Portal pages | `ADMIN_STORAGE_STATE`. The account needs access to the Applicant Portal module. TC-APPPORTAL-003 skips if the account already has applications | No |
| `admin-applications.spec.ts` | HR Applications | `ADMIN_STORAGE_STATE` | No |
| `admin-applications-part2.spec.ts` | HR Applications: sorting, column manager, View page tabs, Generate Reports, Review Auto-Rejections, Not Qualified tab (TC-APPADM-063 to 092). Several tests skip when the data is missing | `ADMIN_STORAGE_STATE` | No |
| `calendar-schedules.spec.ts` | Calendar Schedules (TC-CAL-001 to 029). Opens the Set Interview Schedule dialog but only cancels it | `ADMIN_STORAGE_STATE` | No |
| `email-templates.spec.ts` | Email Templates list and create form (TC-EMAIL-001 to 016) | `ADMIN_STORAGE_STATE` | No |
| `sms-templates.spec.ts` | Sms Templates list and create form (TC-SMS-001 to 012) | `ADMIN_STORAGE_STATE` | No |
| `action-logs.spec.ts` | Action Logs (TC-LOGS-001 to 015) | `ADMIN_STORAGE_STATE` | No |
| `exam-management.spec.ts` | Exam Management list and exam builder (TC-EXAM-001 to 038). Delete and Duplicate dialogs are opened and cancelled. The builder draft in localStorage is cleared after each test | `ADMIN_STORAGE_STATE` | No |
| `examinee-management.spec.ts` | Examinee and Session Management (TC-EXMEE-001 to 024). Rename Batch and Reset for New Batch dialogs are only cancelled | `ADMIN_STORAGE_STATE` | No |
| `users.spec.ts` | Users list (TC-USERS-001 to 017) | `ADMIN_STORAGE_STATE` | No |
| `hrmpsb-list.spec.ts` | HRMPSB list and create form (TC-HRMPSB-001 to 013). Separate from `hr-mpsb.spec.ts` (TC-MPSB-*) | `ADMIN_STORAGE_STATE` | No |
| `administrators.spec.ts` | Administrators list (TC-ADMIN-001 to 011) | `ADMIN_STORAGE_STATE` | No |
| `dashboard.spec.ts` | Dashboard and its two analytics pages (TC-DASH-001 to 020). Never reads the candidates table | `ADMIN_STORAGE_STATE` | No |
| `settings.spec.ts` | Settings, 7 tabs (TC-SET-001 to 021). Dialogs are cancelled, never saved | `ADMIN_STORAGE_STATE` | No |
| `admin-extras.spec.ts` | Job Posts list gaps, email template Edit page, Exam Result dialog (TC-XTRA-001 to 013) | `ADMIN_STORAGE_STATE` | No |
| `applicant-portal-extras.spec.ts` | Applicant Portal gaps: Examinations bell, job details dialog, Apply Now search, My Files, Account Settings, user menu (TC-APPX-001 to 023). Switches the session to the Applicant Portal module | `ADMIN_STORAGE_STATE` | No |
| `hrmpsb-panel-extras.spec.ts` | HR-MPSB Panel gaps: columns, filter, column manager, user menu, module switch message (TC-MPSBX-001 to 009). Never clicks Generate RDR | `ADMIN_STORAGE_STATE` | No |
| `hr-mpsb.spec.ts` | HR MPSB Panel | `ADMIN_STORAGE_STATE` | No |
| `admin-job-posts.spec.ts` | HR Job Posts | `ADMIN_STORAGE_STATE`. The create, publish and delete tests also need `ALLOW_JOB_POST_WRITES=1` | Only with `ALLOW_JOB_POST_WRITES=1` |
| `application-journey.spec.ts` | Full apply-to-review journey | `RUN_APPLICATION_JOURNEY=1`, `ADMIN_STORAGE_STATE`, `E2E_APPLICANT_EMAIL` | Yes, creates a real application |

`ADMIN_STORAGE_STATE` is the saved login file; see Admin login below. The `.env` variables are listed at the end of this file.

`TC-APPPORTAL-008` and `TC-APPPORTAL-009` are marked as expected failures (`test.fail`) for an open defect. A red result there is not a regression.

The same applies to the other `test.fail` tests (open defects found on 2026-12-03: `TC-CAL-016`, `TC-SMS-004`, `TC-SMS-005`, `TC-LOGS-012`, `TC-LOGS-013`, `TC-APPADM-071`, `075` and `083`). The tests marked `test.fixme` are written but not run, because they save, send or download something. The specs added on 2026-12-03 and 2026-12-07 (files 8, 10 to 23) have never been run (on 2026-12-07 they were only listed with `--list`: 157 tests in files 14 to 21 loaded; a run on a PC without `.env` skipped every test): expect small selector fixes on the first run (spots marked `TODO`). Open defects in files 14 to 21 are marked `test.fail` (for example `TC-EXAM-010`, `033`, `TC-EXMEE-010`, `013`, `020`, `TC-USERS-007`, `008`, `011`, `012`, `TC-HRMPSB-002`, `TC-ADMIN-004`, `TC-DASH-019`, `TC-SET-015`, `TC-XTRA-004`, `009`); some of them are suspected and need a retest by hand.

### The one shared dependency: a published job

`jobs`, `apply-job` and `application-journey` need at least one published job on the live portal. No spec creates one for the others: `admin-job-posts` can publish a test post, but it deletes it at the end. A job has to be posted by hand first (as of 2026-11-20, one test post, ATTORNEY I). If none is posted, these specs skip.

## Admin login
The login page shows a Security Verification challenge (icon selection) that automation must not solve, so the admin tests reuse a login you save once by hand:
```
npx playwright codegen --save-storage=admin-state.json https://recruitment.zcmc.online/login
```
Sign in yourself, solve the challenge, choose the Admin / Staff Portal, then close the browser. Set `ADMIN_STORAGE_STATE=admin-state.json` in `.env`. The file is git-ignored; never commit it. Re-save it when the session expires.

## Application flow (apply, applicant portal, HR admin)
Read **`TODO.md`** first: it lists what is blocked and what is left to do.
- `tests/apply-job.spec.ts` (`TC-APPLY-*`), `tests/applicant-applications.spec.ts` (`TC-APPPORTAL-*`), `tests/admin-applications.spec.ts` (`TC-APPADM-*`) and `tests/hr-mpsb.spec.ts` (`TC-MPSB-*`) are read-only. They use the same `ADMIN_STORAGE_STATE` login: the account has an Admin Dashboard, an Applicant Portal and an HR-MPSB Panel module, and the tests switch module from the user menu (Switch Module). The switch takes several seconds. Opening an `/admin/...` URL directly while the Applicant Portal module is active redirects to the portal, so the helper always switches first.
- The specs never click the data-changing buttons (Send SMS, Send Email Notification, Mark not qualified, Attach Exam Types, Set for interview, Mark as Hired, Change status, Generate RDR). They only check that those buttons exist.
- `tests/application-journey.spec.ts` (`TC-E2E-*`) applies for a job, checks the applicant portal and checks HR admin. It creates a REAL application and runs only with `RUN_APPLICATION_JOURNEY=1`, `ADMIN_STORAGE_STATE` and `E2E_APPLICANT_EMAIL`. Both journey tests are `test.fixme` (Blocked) until the defects in `TODO.md` are fixed.
- Run: `npm run test:apply`, `npm run test:applications`, `npm run test:journey`.
- The server keeps the active module in the session: do not open the applicant and admin sides in two contexts with the same saved login at the same time.
- Sheet: the application-flow cases are split by role into four tabs. `Application Flow` holds `TC-APPLY-*` and `TC-E2E-*`. `Applicant Portal` (`TC-APPPORTAL-*`), `HR Applications` (`TC-APPADM-*`) and `HR-MPSB Panel` (`TC-MPSB-*`) are filled from the CSVs in `test-cases/` (see "Test case sheet scripts").
- Sheet script (first version, already run): `test-cases/fill-applications-tab.gs`, function `fillApplicationsFlowTab`, fills a tab named exactly `Application Flow`. It still holds the old `TC-APPPORTAL-001` to `007` and `TC-APPADM-001` to `009` rows: delete them by hand from that tab once the new tabs are filled.

## Test case IDs
Every test title starts with an ID that matches the test case document:
`TC-LAND-*` landing, `TC-BTN-*` landing buttons, `TC-JOB-*` jobs (applicant side), `TC-REG-*` registration, `TC-LOGIN-*` login, `TC-JP-*` Job Posts (Admin / Staff portal), `TC-APPLY-*` applying for a job, `TC-APPPORTAL-*` applicant portal, `TC-APPADM-*` HR Applications list, `TC-MPSB-*` HR-MPSB Panel, `TC-E2E-*` full apply-to-HR journey, `TC-EXAM-*` Exam Management, `TC-EXMEE-*` Examinee Management, `TC-USERS-*` Users, `TC-HRMPSB-*` HRMPSB list, `TC-ADMIN-*` Administrators, `TC-DASH-*` Dashboard, `TC-SET-*` Settings, `TC-XTRA-*` admin extras, `TC-APPX-*` applicant portal extras, `TC-MPSBX-*` HR-MPSB Panel extras.

## Test case sheet scripts
New cases go into the spec and, since 2026-11-23, into a CSV in `test-cases/` that is copied by hand into a tab of the "[QA 2026] Recruitment System" sheet (no new Apps Scripts). Google Sheets will not let a script copy the "Test Cases" tab (it holds a Table), so duplicate it by hand and rename the copy.
- New CSVs have 11 columns: Test case ID, Title, Description, Pre-conditions, Test steps, Expected results, Status, Actual results, Bug Status, Severity, Notes. To fill a tab: clear sample rows from row 10, copy CSV columns A to J (no header) into column A at row 10, then copy column K (Notes) into column AC at row 10. (The older CSVs `1` to `5` have no Pre-conditions column.)
- The CSV files are numbered in the order of the user journey and of the spec list below. Tab names are the file names without the number:
  - `6-Applicant Portal.csv` (`TC-APPPORTAL-001` to `010`), `7-HR Applications.csv` (`TC-APPADM-001` to `062`), `8-HR Applications Part 2.csv` (`TC-APPADM-063` to `092`, paste below the rows of file 7 or in its own tab), `9-HR-MPSB Panel.csv` (`TC-MPSB-001` to `003`).
  - `10-Calendar Schedules.csv` (`TC-CAL-001` to `029`), `11-Email Templates.csv` (`TC-EMAIL-001` to `016`), `12-Sms Templates.csv` (`TC-SMS-001` to `012`), `13-Action Logs.csv` (`TC-LOGS-001` to `015`).
  - `14-Exam Management.csv` (`TC-EXAM-001` to `038`), `15-Examinee Management.csv` (`TC-EXMEE-001` to `024`), `16-Users.csv` (`TC-USERS-001` to `017`), `17-HRMPSB.csv` (`TC-HRMPSB-001` to `013`), `18-Administrators.csv` (`TC-ADMIN-001` to `011`), `19-Dashboard.csv` (`TC-DASH-001` to `020`), `20-Settings.csv` (`TC-SET-001` to `021`), `21-Admin Extras.csv` (`TC-XTRA-001` to `013`), `22-Applicant Portal Extras.csv` (`TC-APPX-001` to `023`), `23-HRMPSB Panel Extras.csv` (`TC-MPSBX-001` to `009`).
  - Status in these new files: `Passed` and `Failed` were seen by hand on 2026-12-03, `Not run` was only written from the inventory.
The Apps Script files below are the earlier approach.
- `test-cases/create-test-case-tabs.gs`, function `fillTestCaseTabs`: Landing Page, Landing Buttons, Job Browsing, Registration, Login.
- `test-cases/fill-job-posts-tab.gs`, function `fillJobPostsTab`: fills the `Job Posts` tab (TC-JP-001 to TC-JP-054). The tab must be named exactly `Job Posts`. A value the sheet's dropdowns reject is left empty and listed in the final message.
- `test-cases/update-job-posts-tab.gs`, function `updateJobPostsTab`: run it AFTER `fillJobPostsTab`. It updates the results of TC-JP-051 to 054 in place (by ID) and adds TC-JP-055 to TC-JP-074 below the last used row. Running it twice adds nothing twice.
Each fill script skips a tab whose row 10 already has data. The Job Posts scripts keep everything inside a single function, so they cannot clash with the other scripts in the Apps Script project (all files in a project share one scope; a clash gives "Identifier ... has already been declared").

## Sync the CSVs to Google Sheets
The CSVs in `test-cases/` are the source. `npm run sheet:sync` copies them into the tabs of the "[QA 2026] Recruitment System" sheet, so nothing is copied by hand any more (one CSV = one tab, tab name = file name without the number; `24-Job Posts.csv` was generated once from the two Job Posts `.gs` files and is now the source for that tab).
- `npm run sheet:sync` is a dry run: it lists the IDs and columns that differ and writes nothing. `npm run sheet:sync -- --apply` writes. `-- --tab "Users"` limits it to one tab.
- Rows are matched by Test case ID and columns by the header text in the sheet. The **Status** of an existing row is never written (a new row gets its Status once). An empty CSV cell never overwrites a filled sheet cell. Nothing is deleted: a row that is only on the tab is listed. The header block of the tab is not touched.
- A tab the script cannot find (for example it is named differently from its file) is listed and skipped. Add an exception to `TAB_NAMES` at the top of `scripts/sync-sheet.mjs`.
- One-time setup: in Google Cloud create a project, enable the Google Sheets API, create a service account and a JSON key. Save the key as `google-service-account.json` in this folder (git-ignored). Share the sheet with the service account's email as Editor. In `.env` set `GOOGLE_SHEET_ID` (the long id in the sheet URL) and `GOOGLE_SERVICE_ACCOUNT_FILE`.
- The key lets whoever holds it edit the sheet: never commit it or paste it in a chat.

## Known gaps
- One job (ATTORNEY I, a test post) is posted as of 2026-11-20, so `TC-JOB-007` to `TC-JOB-009` no longer skip; their `TODO`s still need filling in. See `TODO.md` for the apply-flow defects (disabled Apply Now on the public page, 404 after Proceed to Application).
- The registration dropdown data (`/api/selection-templates`) is loaded now.
- **Defect:** after Confirm & Finalize the site opens `/verify`, which is blank, and no verification email arrived (`TC-REG-032`, `TC-REG-033`). New accounts cannot be verified, so `TC-LOGIN-016` is blocked.
- The destinations of the portals (`TC-LOGIN-012` to `TC-LOGIN-014`): seen by hand, Applicant `/portal/apply-now`, Admin / Staff `/admin/admin-dashboard`, HR-MPSB Panel `/hRMPSBportal/applicant-info`. The login test cases still need updating.
- **Defect (Open, Low):** raw JavaScript text and a small "404" box are shown under the content of `/portal/apply-now`, `/portal/my-files` and `/portal/account-settings` (`TC-APPLY-008`, `TC-APPPORTAL-008`, `TC-APPPORTAL-009`).
- The HR-MPSB Panel shows "No published job posts" although ATTORNEY I is published on the public site (`TC-MPSB-003`). Ask the team whether that is expected.
- Several registration cases are marked "to confirm" in the Notes column (for example whether Steps 3-6 can be skipped).
- Admin portal destination: the Admin / Staff Portal opens `/admin/admin-dashboard`. The Applicant Portal and the HR-MPSB Panel were inspected on 2026-11-23 (see the application-flow specs). Not inspected yet: Action Logs, and the Manage Applications and Manage Disqualified buttons.
- Job Posts selectors for the custom dropdowns were written from a manual walk-through and never run; expect small fixes on the first run (marked TODO in the spec). `TC-JP-045` also needs a small dummy PDF in `tests/fixtures`.
- **Job Posts defects found by hand on 2026-11-20 (Open):** Step 2 salary is lower than Step 1 (`TC-JP-022`, retested 2026-12-07: the test is right and the salary data is wrong, see `DEFECTS-TO-CHECK.md`); negative Max Applicants and Monthly Salary are accepted (`TC-JP-025`, `TC-JP-026`); required messages do not clear (`TC-JP-043`); raw JavaScript text shows under the create form (`TC-JP-044`); a failed Create returned HTTP 500 and left partial posts, fixed by the developer the same day, re-test (`TC-JP-046`); bulk delete shows a false error toast though the post is deleted (`TC-JP-048`); a published post's Actions menu still offers Publish (`TC-JP-059`); Skills is not shown on View or Edit, re-test before reporting (`TC-JP-066`); the edit form has no Plantilla section and renames the sample attachment (`TC-JP-065`); View does not show Max Applicants (`TC-JP-067`); the public job card shows the Educational Background text instead of the Description (`TC-JP-068`); the tab count badges are stale until a reload (`TC-JP-069`).
- **Job Posts behavior to confirm with the team:** Unpublish clears the published and closing dates (`TC-JP-062`); publishing with a future date leaves the post under Unpublished, with no "Scheduled" status (`TC-JP-057`); new posts get Employment Type "Job Order" although the form has no such field (`TC-JP-050`).
- Not tried yet: Close, bulk Publish selected / Unpublish selected, edit validation and the edit form's Back / View (`TC-JP-070` to `TC-JP-074`), the file size and type limits (`TC-JP-038`), and the date-order cases (`TC-JP-041`, `TC-JP-042`).
- The `.gs` results (Passed / Failed) come from manual exploration. The Playwright tests have not been run.

## .env variables
`BASE_URL`, `TEST_EMAIL`, `TEST_PASSWORD`, `TEST_MOBILE` (registration data), `TEST_EXISTING_EMAIL` (duplicate email test), `TEST_LOGIN_EMAIL` / `TEST_LOGIN_PASSWORD` (existing account for the Portal Gateway), `TEST_APPLICANT_ONLY_EMAIL` / `TEST_APPLICANT_ONLY_PASSWORD` (optional, role test), `ADMIN_STORAGE_STATE` (saved admin login for the Job Posts tests), `ALLOW_JOB_POST_WRITES` (set to `1` to create and delete a "PW TEST" post). See `.env.example`.
