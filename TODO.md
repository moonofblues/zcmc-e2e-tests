# TODO and handoff (updated 2026-12-07, to continue in a new session or on another PC)

## Session notes, end of 2026-12-07 (read this first)
**Done in this session**
- Retested the open defects by hand on the live site (view-only). Result and the exact steps are in `DEFECTS-TO-CHECK.md`. TC-JP-022: the test is right, the salary data is wrong. TC-USERS-008 is worse than recorded (Active and Inactive both give 0 rows). TC-USERS-011 shows an error toast. TC-USERS-012 did not reproduce and is now Not run. TC-USERS-009 passes for the wrong reason. TC-DASH-021 is not proven.
- Rewrote the steps of the 53 FAILED cases only (Pre-conditions, numbered steps with URLs, expected result per step, the step where it fails, "Verify the fix" in Notes): 38 CSV rows, 13 Job Posts cases in `fill-job-posts-tab.gs` / `update-job-posts-tab.gs`, `TC-REG-032` in `create-test-case-tabs.gs`, `TC-APPLY-008` in `fill-applications-tab.gs`. The passing and Not run cases (about 400) keep their old, shorter steps.
- Fixed nine CSV rows that had an unquoted comma (columns were shifted).
- Added `test-cases/24-Job Posts.csv` (74 rows, generated from the two Job Posts `.gs` files, which are now only history).
- Added `npm run sheet:sync` (`scripts/sync-sheet.mjs`): copies the CSVs into the Google Sheet by Test case ID and header name, never writes Status of an existing row, never overwrites a filled cell with an empty one, never deletes. Dry run by default, `-- --apply` writes. README section "Sync the CSVs to Google Sheets". **Never run against the real sheet yet** (needs the service account setup).
- Added the `/wrap-up` command (`.claude/commands/wrap-up.md`): notes, commit, push and a prompt for the next session.

**To do next, in this order**
1. Set up `sheet:sync` (README: service account, key saved as `google-service-account.json`, `GOOGLE_SHEET_ID` in `.env`, sheet shared with the service account as Editor). Run `npm run sheet:sync` (dry run) and read it. Fix tab names it cannot find in `TAB_NAMES`. Then `npm run sheet:sync -- --apply`.
2. The sync does not write Status. Set by hand in the sheet: `TC-USERS-012` = Not run. Check `TC-USERS-009` and `TC-DASH-021` notes arrived.
3. Check `4-Registration.csv` row `TC-REG-032`: its new steps were written in `create-test-case-tabs.gs`, the CSV may still hold the old text. `TC-APPLY-008` has no CSV (tab `Application Flow`): edit that row in the sheet by hand or add a CSV.
4. Job Posts: from now on edit `24-Job Posts.csv`, not the `.gs` files. The Job Posts cases that write (`TC-JP-046`, `048`, `059`, `065` to `069`) need a PW TEST post: ask before `ALLOW_JOB_POST_WRITES=1`.
5. Retest by hand (not repeated on 2026-12-07): `TC-DASH-004` (maybe a wrong expectation), `TC-DASH-021`, `TC-SET-004`, `TC-XTRA-009`, `TC-APPX-004/005/007/014/019/020`, `TC-MPSBX-006`, and the older failed cases (`TC-CAL-016/026`, `TC-SMS-004/005`, `TC-LOGS-012/013`, `TC-APPADM-029/040/060/062/071/075/083`, `TC-APPPORTAL-008/009`). Their new steps use the earlier observations. `TC-EXMEE-020`: the 110% weight test was not repeated.
6. Known small bug, not fixed (needs a go-ahead): `scripts/run-ordered.mjs` line 74 has `/d+ passed/` and `/d+ skipped/`, they need `\d`. The SKIP detection does not work.
7. Optional: rewrite the steps of the passing and Not run cases the same way (the user limited the 2026-12-07 work to failed cases).
8. First run of the read-only specs (files 14 to 23 have never been run): only when the user says so, with `ADMIN_STORAGE_STATE` set.

**Left uncommitted on purpose:** the tracked `test-results/` files (Playwright output).

Nothing from the application-flow tests or the specs added on 2026-12-03 has been run yet. The cases and results below come from hand walk-throughs of the live site on 2026-11-20, 2026-11-23 and 2026-12-03. The current goal is to write the test cases and scripts for the whole system first, then run the tests (only when the user says so).

## Status of the coverage work (2026-12-07)
Files added on 2026-12-03 to 2026-12-07. All CSVs have the 11 columns and are numbered in the order of the README "Suggested order" table. `npm run test:ordered` runs the specs in that order (`-- --list` only prints the steps).

| CSV | Spec | Cases |
|---|---|---|
| `8-HR Applications Part 2.csv` | `tests/admin-applications-part2.spec.ts` | `TC-APPADM-063` to `092`: sorting, column manager, View page tabs, Job Position Details, View File, Generate Reports, Review Auto-Rejections, Not Qualified tab |
| `10-Calendar Schedules.csv` | `tests/calendar-schedules.spec.ts` | `TC-CAL-001` to `029` |
| `11-Email Templates.csv` | `tests/email-templates.spec.ts` | `TC-EMAIL-001` to `016` |
| `12-Sms Templates.csv` | `tests/sms-templates.spec.ts` | `TC-SMS-001` to `012` |
| `13-Action Logs.csv` | `tests/action-logs.spec.ts` | `TC-LOGS-001` to `015` |
| `14-Exam Management.csv` | `tests/exam-management.spec.ts` | `TC-EXAM-001` to `038` |
| `15-Examinee Management.csv` | `tests/examinee-management.spec.ts` | `TC-EXMEE-001` to `024` |
| `16-Users.csv` | `tests/users.spec.ts` | `TC-USERS-001` to `017` |
| `17-HRMPSB.csv` | `tests/hrmpsb-list.spec.ts` | `TC-HRMPSB-001` to `013` |
| `18-Administrators.csv` | `tests/administrators.spec.ts` | `TC-ADMIN-001` to `011` |
| `19-Dashboard.csv` | `tests/dashboard.spec.ts` | `TC-DASH-001` to `020` (Dashboard, Position-Based Hiring Analytics, Application Trends) |
| `20-Settings.csv` | `tests/settings.spec.ts` | `TC-SET-001` to `021` |
| `21-Admin Extras.csv` | `tests/admin-extras.spec.ts` | `TC-XTRA-001` to `013` (Job Posts list gaps, email template Edit page, Exam Result dialog) |
| `22-Applicant Portal Extras.csv` | `tests/applicant-portal-extras.spec.ts` | `TC-APPX-001` to `023` (Examinations bell, job details dialog, Apply Now search, My Files, Account Settings, module switch) |
| `23-HRMPSB Panel Extras.csv` | `tests/hrmpsb-panel-extras.spec.ts` | `TC-MPSBX-001` to `009` |

- Files 14 to 23 were written on 2026-12-07 from hand inventories. Later the same day, new cases were added to files 15 (`TC-EXMEE-025` to `029`), 16 (`TC-USERS-018`, `019`), 19 (`TC-DASH-021`) and existing ones were turned from Not run to Passed: `TC-USERS-015`, `TC-HRMPSB-011`, `TC-ADMIN-010`, `TC-DASH-015`, `TC-SET-003`, `TC-SET-004`. They share `tests/helpers/admin-modules.ts`. All are read-only: dialogs are opened and cancelled, never confirmed.
- Helper: `tests/helpers/admin-pages.ts` (admin paths, open the first application, tab counts).
- In the CSVs `Passed` and `Failed` were seen by hand on 2026-12-03. `Not run` was only written from the inventory (needs a save, a send or data we do not have). In the specs, open defects use `test.fail` and the `Not run` cases use `test.fixme`.
- `npx playwright test --list` loads the five new specs (102 tests). They have never been run: expect small selector fixes (spots marked `TODO`: the calendar day cells `[data-date]`, the Action Logs filter dropdowns, the red-dot tooltip, the editor toolbar).
- Priority and Type are at the start of the Notes column (the sheet has no columns for them).

**Inspected end to end (cases and specs written):** Calendar Schedules, Email Templates (list and create form), Sms Templates (list and create form), Action Logs, and in Applications: sort buttons, column manager, View page tabs, Generate Reports, Review Auto-Rejections, Not Qualified tab.

**Update 2026-12-07 (later):** the modules in the two lists below were inspected and now have CSVs and specs (files 14 to 21 in the table above). The lists are kept as the record of what was NOT tried, which is the remaining inventory work:
- Deliberately NOT clicked on 2026-12-07 because they send a message or call an outside service (do them only with a test examinee of ours, with the user's go-ahead): Notify Candidate (row), Dispatch Notifications (bulk), Verify Now in the PhilSys dialog, Generate RDR, Download (saves a file). Notify Candidate was also refused by the permission classifier.
- Not tried yet: Trainings, Voluntary Works and References tabs on the applicant Account Settings, the Update File upload form (needs an application with an open deadline), Track Applications with an application, the Online Examination Notice (needs an active exam), the HR-MPSB Panel with a published job with applicants (blocked by `TC-MPSB-003`).
- Retested by hand on 2026-12-07 and confirmed (details and exact steps in `DEFECTS-TO-CHECK.md` and in each case): Users Status filter returns 0 rows for Active and for Inactive (`TC-USERS-008`, so `TC-USERS-009` passes for the wrong reason); PhilSys filter shows an error toast and does not filter (`TC-USERS-011`); Job Posts Status sort does nothing (`TC-XTRA-004`); Application Trends error toast (`TC-DASH-019`); `TC-JP-022` salary data wrong. `TC-USERS-012` (Reset) did not reproduce and is now Not run.
- Still to retest by hand: Dashboard Total Applicants 8 against 14 users (maybe a wrong expectation: ask what "active" means); Manage Disqualified opening the plain Applications list (`TC-DASH-021`); Settings Two-Factor tab blank once (`TC-SET-004`); applicant View File showing nothing (`TC-APPX-014`); applicant Account Settings with no Save button (`TC-APPX-019`).
- New defects and questions from the applicant and HR-MPSB inventory (2026-12-07): the Apply Now table shows `XX - Surgery Complex` while the job dialog shows `Medical Service` (`TC-APPX-004`); `2 vacancyies` typo (`TC-APPX-005`); the Apply Now no-match message says there are no open positions at all (`TC-APPX-007`); empty profile tabs show only a heading (`TC-APPX-020`); the module switch message reads `Switched to hrmpsb module` (`TC-MPSBX-006`); the test account has a submitted document but Track Applications shows 0 applications (ask the team).

**(Old list, 2026-12-03 to 12-07) Inspected only partly, so NO cases or specs yet (finish the inventory first):**
- Exam Management (`/admin/exam-templates`): list columns, row links, the builder (`/admin/exams/create`, `/admin/exams/N/manage`) with its two tabs and defaults, and the preview (`/admin/exams/N/preview`) were seen. Not tried: the four sort buttons, column manager, search, bulk select, Duplicate and Delete (they may act at once: ask first), what each question type adds, Save validation.
- Examinee & Session Management (`/admin/exam-examinees`): header, selectors, chips, stat cards, roster toolbar, Attach Applicants dialog (cancelled), Score Calculator (weights 70/30, 110% warning), Batch History tab were seen. Not tried: both selectors' options, Filter, Column manager, Rename Batch, Reset for New Batch and Start New Batch (they change data), Remove from Batch.
- Users (`/admin/users-list`): columns, toolbar, filter panel and the applicant details page (`/admin/users-list/N`) were seen. Not tried: applying the filter, search, paging, bulk select, Verify via PhilSys (acts on a real record).
- HRMPSB (`/admin/h-r-m-p-s-b-s`): list and the create form were seen. Choosing a name fills Position, Email, Phone and Office after about a second. The form warns about unsaved changes. Not tried: search, filter, Delete.

**Never inspected:** Administrators (`/admin/users`), Dashboard (`/admin/admin-dashboard`), Settings (`/admin/settings`), the Job Posts list (the older `admin-job-posts.spec.ts` exists), the applicant side extras (bell, Examinations popup, Security & Account Settings), the Exam Result "Manage Room & Controls" link, the email template Edit page.

**New defects and questions found 2026-12-03 (all Low, Open, in the CSVs):** Escape with a dropdown open closes the whole Set Interview Schedule dialog (`TC-CAL-016`); Total Recorded shows 3 but no event is visible from September to December (`TC-CAL-026`, ask what it counts); a past date still opens the scheduling dialog (`TC-CAL-018`, ask the rule); the SMS form has no required mark on Assign status and no character counter (`TC-SMS-004`, `005`); Action Logs shows a long raw file link for Viewed File and "Unknown User" for HRMPSB logins (`TC-LOGS-012`, `013`); the View page shows a raw number for Year Graduated and blank panels for empty Experiences and Vol. Work (`TC-APPADM-071`, `075`); the empty report search reads "No reports generations" (`TC-APPADM-083`); the exam builder accepts a passing percentage of 150 and a negative-looking time limit (not saved); the Score Calculator keeps Save Results enabled when the weights total 110%.

**Working notes for browser sessions:** the saved login is lost when Chrome is closed: log in by hand (Security Verification), then choose the Admin / Staff Portal at the Portal Gateway. A "Leave site?" dialog (typed text in a create form) freezes browser automation: dismiss it by hand and do not retry. Use Cancel, not Escape, to close dialogs. Never record applicants' or staff names, emails or phone numbers.

## What was added
| File | Contents |
|---|---|
| `tests/apply-job.spec.ts` | `TC-APPLY-001` to `008`: public job details, portal Apply Now page, confirm dialog, blocked upload step |
| `tests/applicant-applications.spec.ts` | `TC-APPPORTAL-001` to `010`: top menu, Track Applications, My Files, Account Settings, raw script text, user menu |
| `tests/admin-applications.spec.ts` | `TC-APPADM-001` to `062` (023 and 062 are documented only): HR Applications list (`/admin/applications`), status tabs, search, filters, sort, column manager, bulk actions, row actions (modals opened and closed, never confirmed), View page, View Documents, Exam Result, Generate Report page, Action Logs |
| `tests/hr-mpsb.spec.ts` | `TC-MPSB-001` to `003`: HR-MPSB Panel (`/hRMPSBportal/applicant-info`) |
| `tests/application-journey.spec.ts` | `TC-E2E-001` (start in the portal) and `TC-E2E-002` (start on the main page): apply, check applicant portal, check HR admin. Both `test.fixme` (Blocked) |
| `tests/helpers/application-flow.ts` | shared helpers: module switch (waits for the new module), portal, admin and HR-MPSB entry, job card, counters |
| `tests/fixtures/dummy-application-letter.pdf` | dummy file for the upload step |
| `test-cases/6-Applicant Portal.csv`, `7-HR Applications.csv`, `9-HR-MPSB Panel.csv` | the cases for three new sheet tabs (11 columns, see "Sheet tabs" below) |
| `test-cases/fill-applications-tab.gs` | the first Apps Script, already run once for the `Application Flow` tab. New cases use CSVs instead of scripts |

## Sheet tabs (split by role, decided 2026-11-23)
- `Application Flow`: `TC-APPLY-*` and `TC-E2E-*` only (the process).
- `Applicant Portal`: `TC-APPPORTAL-001` to `010`. `HR Applications`: `TC-APPADM-001` to `062` (the CSV has all 62 rows). `HR-MPSB Panel`: `TC-MPSB-001` to `003`.
- Status of the sheet work: the three CSVs are written but **not pasted yet**. The 16 old `TC-APPPORTAL-001` to `007` and `TC-APPADM-001` to `009` rows must still be deleted by hand from the `Application Flow` tab.
- How to paste a CSV: duplicate the `Test Cases` tab by hand, rename the copy, clear sample rows from row 10. Copy CSV columns A to J (ID through Severity, no header) into column A at row 10. Copy CSV column K (Notes) into column AC at row 10. The CSV has the Pre-conditions column after Description, like the sheet.

## Continue on another PC
1. `git clone -b recruitment-system https://github.com/moonofblues/zcmc-e2e-tests.git`, then `cd zcmc-e2e-tests`
2. `npm run setup` (npm install, Chromium, and the Claude Code skills restored from `skills-lock.json`)
3. Create `.env` from `.env.example` and save `admin-state.json` by hand (README, Admin login: the login has a Security Verification challenge)
4. Open the folder in Claude Code and start from "To do next" below. `CLAUDE.md` has the working rules.

## Blocked: needs a developer
1. **Apply Now is disabled on the public job details page** (`/jobs` > View Details). Seen for the Admin and the Applicant Portal module. No message. -> `TC-APPLY-003`, `TC-E2E-002`. Ask the team whether applying is meant to happen only inside the portal.
2. **Proceed to Application returns 404** (`/portal/application?record=...`) after Apply Now in `/portal/apply-now`. The upload step cannot be reached. -> `TC-APPLY-006`, `TC-APPLY-007`, `TC-E2E-001`. The only job posted (ATTORNEY I) is test data, so **re-test with a properly configured job before reporting**.
3. **Raw JavaScript text is shown under the page content on `/portal/apply-now`, `/portal/my-files`, `/portal/account-settings` and the admin `/admin/applications`** (`TC-APPLY-008`, `TC-APPPORTAL-008`, `TC-APPPORTAL-009`, `TC-APPADM-060`, Low). It looks like a page-wide problem in the layout. The text comes from the file preview script (`newWin.document ...`) and a small "404" box shows under it.
3b. Other defects found 2026-11-23 (all Low, Open): View Documents shows a raw number for Graduated and 75.200000000000003 for a rating (`TC-APPADM-040`); row action modals take 5 to 8 seconds to appear with nothing shown meanwhile (`TC-APPADM-062`, the 3 second target is an assumption); the "N records selected" bar stays when another status tab is opened (`TC-APPADM-029`, confirm it is not intended).
4. **Ask the team:** the HR-MPSB Panel shows "No published job posts" although ATTORNEY I is published on the public site (`TC-MPSB-003`). Does the panel list only postings with applications or interviews?

## To do next (in order)
Write all test cases and scripts first. The first Playwright run comes after that, when the user says so.
0. **Start here (2026-12-07):** files 14 to 21 are written. Finish the "Not tried by hand yet" list in "Status of the coverage work" (add rows to the matching CSV and spec, or a new file from `22-`), show the inventory to the user first (rule in `CLAUDE.md`), then do the first run of files 14 to 21 when the user says so. The five CSVs and the sheet pasting of files `8` and `10` to `13` are not confirmed as pasted into the sheet yet.
1. **Sheet:** the user said on 2026-12-03 that this item is done (the three CSVs were pasted). Not re-checked. Original text: paste the three new CSVs into their tabs and delete the 16 old rows from `Application Flow` (see "Sheet tabs"). If the sheet rejects `Blocked` as a Status in `Application Flow`, add `Blocked` to the dropdown and set the 5 cases (`TC-APPLY-003`, `006`, `007`, `TC-E2E-001`, `002`) by hand.
2. **Skipped or not inspected yet (pick up here on another PC):** see "Pickup list" below. `TC-APPPORTAL-004`, `005` and `TC-APPADM-006` are still `Not run`.
   - `7-HR Applications.csv` now has 62 rows (`TC-APPADM-001` to `062`). If the tab already holds `001` to `014`, paste only rows `015` to `062` below them.
3. **Cases for the rest of the system:** continue writing cases and CSVs for the parts of the system not covered yet. Follow the coverage rule in `CLAUDE.md` (inventory first, then cases). Recommended module order:
   1. Calendar Schedules (Set for interview feeds it)
   2. Exam Management, then Examinee Management (Attach Exam Types feeds them)
   3. Email Templates and Sms Templates (Send Email and Send SMS feed them; the SMS template list was empty)
   4. Users, HRMPSB and Administrators (Account Management)
   5. Dashboard, Action Logs filters and paging, and Settings
   6. Applicant side extras: the bell, the Examinations popup, Security & Account Settings
4. **First run of the read-only tests** (only when the user says so), with `ADMIN_STORAGE_STATE` set (README, Admin login). Expect small selector fixes. Spots marked `TODO` in the specs: `switchModule` in `tests/helpers/application-flow.ts` (dropdown and option selectors were never run) and the accessible names of the filter and column icon buttons.
5. When the apply flow is fixed:
   - Look at the upload page and fill in the `TODO` selectors in `uploadAndSubmit` (file input, Submit button, success message).
   - Remove `test.fixme` from `TC-APPLY-003`, `006`, `007` and `TC-E2E-001`, `002`.
   - Remove `test.fail` from `TC-APPLY-008`, `TC-APPPORTAL-008` and `009` once the raw script text is gone.
   - Update the matching rows in the sheet.
6. Journey data: it currently uses the posted job (`E2E_JOB_TITLE`, default `ATTORNEY I`). Better, as recommended: create a "PW TEST" job post as an admin step (writes group, `ALLOW_JOB_POST_WRITES=1`, as in `TC-JP-055` to `069`), apply to it, then delete it. Do this once the apply flow works. The post is visible to real applicants while published.
7. Cleanup of the test application: HR admin has no obvious delete for applications. Ask the team how test applications are removed (the journey adds a `cleanup` annotation until then).
8. Add the `E2E_APPLICANT_EMAIL` (email of the signed-in account) to `.env` before the journey.

## Done on 2026-11-23
- Direct `/admin/...` URLs do not work while the Applicant Portal module is active: the site redirects to `/portal/apply-now`. The helper switches module first.
- The module switch takes several seconds. The helper now waits for the new module's page (`/admin/`, `/portal/` or `/hRMPSBportal/`).
- Inspected by hand: My Files, Account Settings, the HR filters dialog, column manager (nine columns, Updated at off by default), row Actions menu (nine items), application View page (seven tabs), admin user menu and HR-MPSB Panel.
- The applicant portal has a top menu bar, not a sidebar (`TC-APPPORTAL-001` fixed).

## Pickup list: Applications module (written 2026-11-23)
Method used: every control was opened by hand in Chrome, filled in where safe, then closed with Cancel or Escape. **Nothing was confirmed or submitted.** Modals can take 5 to 8 seconds to appear: wait before deciding a click did nothing, and do not click twice.

**Skipped on purpose (needs a test application of ours, because Confirm changes data or sends a real message):**
- The result of every Confirm / Submit / Send: Change status, Mark as Hired (Confirm Hire), Mark not qualified (all reasons), Attach Exam Types (Submit / Save Exam Attachment), Set for interview, Set for initial screening, Send SMS (Send Message), Acknowledgement Email, Letter of Regret, Custom Message, Review Auto-Rejections (Submit), and each Generate link on `/admin/generate-report`.
- Empty-field validation inside the modals (needs pressing Submit / Confirm).
- Do these once the apply flow works and a "PW TEST" application exists (item 6 above).

**Opened row modals not checked one by one (assumed to follow the same pattern):** Mark not qualified reasons Training, Experience, Eligibility and Incomplete file uploads; the same bulk reasons and bulk email message types (only the menus were seen); the last statuses of the Change status list (at least 16 exist).

**Not inspected yet:**
- The application View page: its header icon buttons, the content of each tab (Education, Experiences, Trainings, Eligibilities, Vol. Work, Char. References), View File and Download.
- The Applicant Details and Date Applied sort buttons; whether Apply columns really adds Updated at to the table; the per-page selector effect; paging with more than 10 rows.
- The "Manage Room & Controls" link in Exam Result; what each of the five reports asks for; the result list of Review Auto-Rejections; Action Logs filters and paging.
- The Not Qualified tab's locked row (why it has no checkbox or menu).
- Other sidebar modules, none inspected: Dashboard, Calendar Schedules, Exam Management, Examinee Management, Users, HRMPSB, Administrators, Email Templates, Sms Templates (the SMS template list was empty), and Settings.
- Applicant side: the bell, the Examinations popup, Security & Account Settings.

**Questions for the team:** is the search meant to match name and email only? Why is the HR-MPSB Panel empty (`TC-MPSB-003`)? Should the selection survive a tab change (`TC-APPADM-029`)? Is 5 to 8 seconds to open a modal expected (`TC-APPADM-062`)?

## Things to remember
- Live system, `workers: 1`. The saved login is a **server-side module session**: never open the applicant side and the admin side in two browser contexts with the same saved login at once. Use one page and switch module.
- The login page has a Security Verification challenge: never solve it by script. Save the login by hand (README, Admin login). Sessions expire: re-save `admin-state.json`.
- The HR Applications list and the View page show real applicants' personal data. The tests never read or print names, emails or phone numbers. Never click Send SMS, Send Email Notification, Mark not qualified, Attach Exam Types, Set for interview, Mark as Hired, Change status or Generate RDR: they send a message or change a real application.
- README "Known gaps" said "No jobs are posted". That is out of date: ATTORNEY I is posted (deadline Dec 8 2026).
- Other open items from before: see README "Known gaps" (registration `/verify` defect, Job Posts defects and cases not tried yet).
- Never commit `.env`, `admin-state.json` or `.auth/` (already in `.gitignore` except `.auth/`).
