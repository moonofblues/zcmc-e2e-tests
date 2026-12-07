# Defects to check by hand

Live system: https://recruitment.zcmc.online. Last retest: 2026-12-07, in the browser, view-only (nothing saved, no Submit / Confirm / Send clicked).
Every row says the exact page, how to see it, and what is wrong. The IDs match the sheets in `test-cases/`.

Status column: **Retested** = seen again on 2026-12-07 with the steps shown. **First seen only** = found during the first inspection and not yet re-checked this round.

Admin / Staff Portal URLs are under https://recruitment.zcmc.online. Sign in as an Administrator first.
The full numbered steps, the expected result after each step, the exact step where the app goes wrong and how to verify a fix are in each case's row (CSV files in `test-cases/`, Job Posts cases in `fill-job-posts-tab.gs` and `update-job-posts-tab.gs`).

## Admin / Staff Portal

| ID | Status | Page (path) | How to see it | What is wrong | Should be |
| --- | --- | --- | --- | --- | --- |
| TC-JP-022 | Retested | Job Posts > New Job Post (`/admin/job-posts/create`) | Open the form. Choose Salary Grade **SG 15**, Salary Step **Step 1**, read Monthly Salary. Change Salary Step to **Step 2** and read it again. Do not save: leaving the page asks "Leave site?", choose Leave. | SG 15 Step 1 shows 38,413 and Step 2 shows 36,997. The higher step pays **less**. Step 1 comes from a different schedule than Steps 2 to 8. SG 16 shows the same pattern. | Each step is higher than the one before. Amounts must match the salary schedule in force (EO 64 s.2024, four tranches 2024 to 2027; third tranche 2026: SG 15 Step 1 42,178, Step 2 42,594). Which tranche applies is for HR / Finance to confirm. |
| TC-EXAM-010 | Retested | Exam Management (`/admin/exam-templates`) | In **Search** type `zzzxx`. | The empty state says "No Exam Templates Found. Create your first exam template to start configuring questions...". That is the message for an empty system, not for a search with no match. | A "no results for your search" message. The "create your first" text only when there are no templates at all. |
| TC-EXAM-033 | Retested | Exam Management > New Exam Template (`/admin/exams/create`) > tab **Exam Settings & Details** | In **Passing Percentage (%)** type `150`. Click **Preview** to see "Pass: 150%". Do not save. | The field has `max=100` but 150 is kept and shown in the preview. The builder also stores it in an autosaved draft (browser local storage key `zcmc_exam_draft_untitled`), so 150 is still there on the next visit. | A value above 100 is refused or corrected, in the field and on save. |
| TC-EXMEE-010 | Retested | Examinee Management, exam "Test Exam" (`/admin/exam-examinees?exam_id=1&session_id=0`, All Batches Combined, 1 examinee) | Scroll to the roster table. Click **Filter**, set **Exam Status** = Completed (no examinee has completed), click **Apply filters**. Undo with the **Reset** inside the filter panel (not "Reset for New Batch"). | The chip shows, but the empty state is titled **"No Examinees in Current Batch"** and says "Attach applicants to this batch...", although All Batches Combined is shown and 1 examinee exists. Test data is fine. | A "no examinees match these filters" message that does not talk about the current batch. |
| TC-EXMEE-013 | Retested | Examinee Management, open `/admin/exam-examinees?exam_id=1` (no `session_id`) | Read the exam box ("Test Exam ... 1 Total Examinees") while the cohort box still says "Select Cohort / Batch Run". Read the **Total Examinees** card and the tab **Examinees Roster (n)**. Opening the page without `exam_id` shows another exam with 0 examinees. | The exam box says 1 but the card shows 0 and the tab reads Examinees Roster (0) until a cohort is chosen. | Both agree, or the page asks for a cohort first. |
| TC-EXMEE-020 | Retested (dialog read, not changed) | Examinee Management > **Score Calculator** (`/admin/exam-examinees?exam_id=1&session_id=0`) | The dialog opens with EXAM #1 weight 70 and EXAM #2 weight 30 ("Total Weight: 100% (Balanced)"). Change the EXAM #1 weight to 80 (total 110) and look at **Save Results**. Do not click it. Put the weight back to 70 and click Close calculator. | First seen 2026-12-03: Save Results stays enabled at 110%. The dialog itself was only read on 2026-12-07, the 110 test was not repeated. | Save Results disabled (or an error) while the weights do not add to 100. |
| TC-USERS-007 | First seen only | Users (`/admin/users-list`) > Filter | Open **Filter**. | A filter called **Is featured** is shown. It does not belong to a users list (it is a Job Posts idea). | Only filters that apply to users. |
| TC-USERS-008 | Retested | Users (`/admin/users-list`) > Filter | Filter > **Status** = Active > Apply filters. Reset. Then **Status** = Inactive > Apply filters. | Active gives 0 rows and "No Applicants Found". **Inactive also gives 0 rows.** The chip shows (Status: Active / Inactive) and the URL gets `filters[status][value]=1` / `0`. The list has 14 users, so one of the two must return rows. | Active and Inactive together return all 14 users. |
| TC-USERS-011 | Retested | Users > Filter | Filter > **PhilSys Status** = Auto-Verified > Apply filters. Repeat with Pending Manual Review. | A red toast **"An error occurred. Please try again later."** appears, no "Active filters" chip is added, the badge stays at 0 and the footer stays "Showing 1 to 10 of 14 results". | The list is filtered and a chip shows the choice. |
| TC-USERS-009 | Questionable pass | Users > Filter | Status = Inactive > Apply filters. | The case expects "no rows when nobody is inactive" and passes, but only because the Status filter returns 0 rows for every value (see TC-USERS-008). Do not trust it until TC-USERS-008 is fixed. | Inactive lists the inactive users, or an empty state only if there are none. |
| TC-USERS-012 | Retested: not reproduced | Users > Filter | Set PhilSys Status, Apply, then **Reset**. | On 2026-12-07 Reset cleared both dropdowns. The earlier observation (PhilSys still Auto-Verified after Reset) did not come back. The case is now Not run, to check again after TC-USERS-011 is fixed. | Reset clears every filter. |
| TC-HRMPSB-002 | Retested | HRMPSB (`/admin/h-r-m-p-s-b-s`) | Open the page and read the browser tab title. | Tab title is **HRMPSBS - ZCMC Recruitment Portal** (extra S, from the page class name). The heading says HRMPSB. | Title **HRMPSB - ZCMC Recruitment Portal**. |
| TC-ADMIN-004 | Retested | Administrators (`/admin/users`) | Open the page. 11 administrators over 2 pages. Look at the table toolbar. | There is no Search box (Users, HRMPSB and Job Posts have one). | A Search box like the other lists. |
| TC-DASH-004 | First seen only | Dashboard (`/admin/admin-dashboard`) | Read the card **Total Applicants** ("Registered active applicants") = 8. Open Users in the sidebar: badge 14. | The two numbers differ and the Users Status filter cannot show which are active (TC-USERS-008). This may be a wrong expectation, not a defect: ask the product owner what "active" means. | A definition both screens agree on. |
| TC-DASH-019 | Retested | Dashboard > **Application Trends Summary** (`/admin/application-trend-page`) | Click the link. | Red toast **"An error occurred. Please try again later."** and the chart area under Filter Options is empty. The Position Trends table below loads. | The trend chart draws, no error toast. |
| TC-DASH-021 | First seen only (not proven) | Dashboard > candidates table (scroll down, it fills after a few seconds) | Click **Manage Disqualified**. A new tab opens. Look at which status tab is selected there. | A new tab opens `/admin/applications` with no filter in the address. Whether the Not Qualified tab is selected was not confirmed, so this may not be a defect. | The Not Qualified tab selected (or a disqualified-only list). |
| TC-SET-004 | First seen only | Settings (`/admin/settings`) > **Two-Factor Authentication** tab | Open the tab right after the **Profile Settings** tab. | The tab was blank once, and normal after reload. Not always reproducible: retest by hand. | The tab content shows every time. |
| TC-SET-015 | Retested | Settings > **Signatories** tab | Scroll to the Signatories Table. | Two rows with the same Signatory type (**RDR**), Position (Supervising Administrative Officer) and Area (Human Resource Management Office). | One row per signatory, or the two differ. |
| TC-XTRA-004 | Retested | Job Posts (`/admin/job-posts`) | Set **Per page** to 25 so all 19 posts show. Click the **Status** column header, then click it again. | **Status is the only sortable column** (Job Position and others have no sort button). Clicking it once or twice leaves the order unchanged (16 Filing Closed, 2 Not set, 1 Published, both ways). | Ascending then descending order. |
| TC-XTRA-009 | First seen only | Email Templates > Edit page | Open an email template. | The link/label reads lowercase "Edit email templates". | Sentence case with a capital E. |

## Applicant Portal and HR-MPSB Panel

Switch module from the user menu (top right) > **Switch Module**.

| ID | Status | Page | What is wrong |
| --- | --- | --- | --- |
| TC-APPX-004 | First seen only | Applicant Portal > Apply Now | Table shows the place of assignment `XX - Surgery Complex`, the job dialog shows `Medical Service` for the same posting. |
| TC-APPX-005 | First seen only | Apply Now > job dialog | Typo: "2 vacancyies". |
| TC-APPX-007 | First seen only | Apply Now > Search with no match | The message says there are no open positions at all. |
| TC-APPX-014 | First seen only | My Files > View File | Nothing opens. |
| TC-APPX-019 | First seen only | Account Settings | No Save button found. |
| TC-APPX-020 | First seen only | Account Settings, empty profile tabs | Only a heading shows, no "nothing added yet" text. |
| TC-MPSBX-006 | First seen only | User menu > Switch Module > HR-MPSB Panel | The message reads "Switched to hrmpsb module" (internal name, lower case). |

## Not defects, but worth asking the team

- TC-MPSB-003: the HR-MPSB Panel shows "No published job posts" while the Admin Dashboard counts 1 active posting.
- The applicant test account has a submitted document but Track Applications shows 0 applications.

## Never clicked on purpose

Notify Candidate, Dispatch Notifications, Verify Now (PhilSys), Generate RDR and Download. They send a message, call an outside service or save a file. Do them only with a test examinee of ours.
