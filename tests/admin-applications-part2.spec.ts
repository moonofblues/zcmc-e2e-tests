import { test, expect, type Page } from '@playwright/test';
import { STATE, enterAdminApplications } from './helpers/application-flow';
import { ADMIN_PATHS, TITLE_SUFFIX, enterAdminPage, openFirstApplication, tabCount } from './helpers/admin-pages';

// Admin / Staff Portal: Applications module, second part (sorting, column manager, View page tabs, reports,
// Review Auto-Rejections, Not Qualified tab). IDs are TC-APPADM-063 to 092. Read-only.
// Seen by hand on 2026-12-03. The list and the View page show real applicants' personal data:
// these tests never read or print names, emails or phone numbers. Nothing is confirmed, submitted or downloaded.
// Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

async function openColumnManager(page: Page) {
  await page.getByRole('button', { name: 'Column manager' }).click();
  await expect(page.getByRole('heading', { name: 'Columns' })).toBeVisible();
}

test.describe('Applications list: sorting and columns (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminApplications(page);
  });

  test('TC-APPADM-063: Applicant Details sorts ascending, descending, then clears', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Applicant Details' });
    await button.click();
    await expect(page).toHaveURL(/sort=applicant\.name(%3A|:)asc/);
    await button.click();
    await expect(page).toHaveURL(/sort=applicant\.name(%3A|:)desc/);
    await button.click();
    await expect(page).not.toHaveURL(/sort=/);
  });

  test('TC-APPADM-064: Date Applied sorts ascending, descending, then clears', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Date Applied' });
    await button.click();
    await expect(page).toHaveURL(/sort=created_at(%3A|:)asc/);
    await button.click();
    await expect(page).toHaveURL(/sort=created_at(%3A|:)desc/);
    await button.click();
    await expect(page).not.toHaveURL(/sort=/);
  });

  test('TC-APPADM-065: the Updated at column has its own sort control', async ({ page }) => {
    await openColumnManager(page);
    await page.getByRole('checkbox', { name: 'Updated at' }).check();
    await page.getByRole('button', { name: 'Apply columns' }).click();
    await expect(page.getByRole('button', { name: 'Updated at' })).toBeVisible();
    // The sorting itself was not clicked by hand. The column choice is reset at the end.
    await openColumnManager(page);
    await page.getByRole('checkbox', { name: 'Updated at' }).uncheck();
    await page.getByRole('button', { name: 'Apply columns' }).click();
  });

  test('TC-APPADM-066: Apply columns adds the Updated at column at the end of the table', async ({ page }) => {
    await openColumnManager(page);
    await page.getByRole('checkbox', { name: 'Updated at' }).check();
    await page.getByRole('button', { name: 'Apply columns' }).click();
    await page.keyboard.press('Escape');
    const headers = page.getByRole('columnheader');
    await expect(headers.last()).toContainText('Updated at');
    await openColumnManager(page);
    await page.getByRole('checkbox', { name: 'Updated at' }).uncheck();
    await page.getByRole('button', { name: 'Apply columns' }).click();
  });

  test('TC-APPADM-067: the column manager has eight locked and two optional columns', async ({ page }) => {
    await openColumnManager(page);
    for (const locked of ['Applicant Details', 'PhilSys', 'Demographics', 'Addresses', 'Contact Info', 'Position Applied', 'Status', 'Date Applied']) {
      await expect(page.getByRole('checkbox', { name: locked, exact: true })).toBeDisabled();
    }
    for (const optional of ['Attached Exam(s)', 'Updated at']) {
      await expect(page.getByRole('checkbox', { name: optional, exact: true })).toBeEnabled();
    }
    await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply columns' })).toBeVisible();
  });

  test.fixme('TC-APPADM-068: the per-page selector and paging work with more than 10 applications', async () => {
    // Only 4 applications existed on 2026-12-03. Needs more than 10.
  });
});

test.describe('Application View page (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminApplications(page);
    const opened = await openFirstApplication(page);
    test.skip(!opened, 'The Applications list has no row');
  });

  test('TC-APPADM-069: the View page shows header buttons, summary and counts', async ({ page }) => {
    await expect(page).toHaveTitle('View applications' + TITLE_SUFFIX);
    for (const name of ['Send Email Notification', 'Mark not qualified', 'Attach Exam Types', 'Set for interview', 'Change status']) {
      await expect(page.getByRole('button', { name })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Back' })).toBeVisible();
    await expect(page.getByText('Applicant Summary')).toBeVisible();
    for (const tab of ['Personal Information', 'Education', 'Experiences', 'Trainings', 'Eligibilities', 'Vol. Work', 'Char. References']) {
      await expect(page.getByRole('tab', { name: new RegExp(tab) })).toBeVisible();
    }
  });

  test('TC-APPADM-070: the Education tab shows the school records', async ({ page }) => {
    test.skip((await tabCount(page, 'Education')) < 1, 'This application has no education record');
    await page.getByRole('tab', { name: /^Education/ }).click();
    for (const label of ['School Level', 'School Name', 'Degree / Course', 'Year From', 'Year To', 'Year Graduated', 'Units Earned', 'Honors Received']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
  });

  // Defect seen 2026-12-03: Year Graduated shows a raw number such as 1721218140. test.fail until fixed.
  test('TC-APPADM-071: the Year Graduated is shown as a date', async ({ page }) => {
    test.skip((await tabCount(page, 'Education')) < 1, 'This application has no education record');
    test.fail(true, 'Open defect: Year Graduated shows a raw timestamp');
    await page.getByRole('tab', { name: /^Education/ }).click();
    await expect(page.getByRole('tabpanel')).not.toContainText(/\b\d{9,}\b/);
  });

  test('TC-APPADM-072: the Trainings tab shows the training records', async ({ page }) => {
    test.skip((await tabCount(page, 'Trainings')) < 1, 'This application has no training record');
    await page.getByRole('tab', { name: /^Trainings/ }).click();
    for (const label of ['Training Seminar Title', 'From', 'To', 'Hours', 'Training Type', 'Sponsored By']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
  });

  test('TC-APPADM-073: the Eligibilities tab shows the eligibility records', async ({ page }) => {
    test.skip((await tabCount(page, 'Eligibilities')) < 1, 'This application has no eligibility record');
    await page.getByRole('tab', { name: /^Eligibilities/ }).click();
    for (const label of ['Eligibility Name', 'Rating / Score', 'Exam Date', 'Exam Place', 'License No.', 'Release Date', 'Validity Date']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
    // The raw rating (75.200000000000003) is covered by TC-APPADM-040.
  });

  test('TC-APPADM-074: the Char. References tab shows the references', async ({ page }) => {
    test.skip((await tabCount(page, 'Char. References')) < 1, 'This application has no character reference');
    await page.getByRole('tab', { name: /^Char\. References/ }).click();
    for (const label of ['Reference Name', 'Position', 'Email', 'Relationship', 'Contact Info', 'Office Address']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
  });

  // Defect seen 2026-12-03: an empty Experiences or Vol. Work tab is a blank panel. test.fail until fixed.
  test('TC-APPADM-075: Experiences and Vol. Work show a message when they are empty', async ({ page }) => {
    const exp = await tabCount(page, 'Experiences');
    const vol = await tabCount(page, 'Vol. Work');
    const emptyTab = exp === 0 ? 'Experiences' : vol === 0 ? 'Vol. Work' : '';
    test.skip(!emptyTab, 'Both tabs hold records on this application');
    test.fail(true, 'Open defect: an empty tab shows a blank panel with no message');
    await page.getByRole('tab', { name: new RegExp(`^${emptyTab.replace('.', '\\.')}`) }).click();
    await expect(page.getByRole('tabpanel')).toContainText(/no .*(record|found|added|experience|work)/i);
  });

  test('TC-APPADM-076: Job Position Details expands in the right panel', async ({ page }) => {
    await page.getByText('Job Position Details', { exact: true }).click();
    for (const label of ['Plantilla Information', 'Place of assignment', 'Employment type', 'Duties and Responsibilities']) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
  });

  test('TC-APPADM-077: Uploaded Documents & Files lists the requirements with View File and Download', async ({ page }) => {
    await expect(page.getByText('Uploaded Documents & Files')).toBeVisible();
    await expect(page.getByText('Current Application Status')).toBeVisible();
    await expect(page.getByText('File requirements')).toBeVisible();
    const view = page.getByRole('link', { name: 'View File' }).first();
    test.skip(!(await view.isVisible()), 'This application has no uploaded file');
    await expect(page.getByRole('link', { name: 'Download' }).first()).toBeVisible();
  });

  test('TC-APPADM-078: View File opens the document in a new tab', async ({ page }) => {
    const view = page.getByRole('link', { name: 'View File' }).first();
    test.skip(!(await view.isVisible()), 'This application has no uploaded file');
    // The view is written to the Action Logs (an entry "Viewed File"). Download is never clicked.
    const [popup] = await Promise.all([page.waitForEvent('popup'), view.click()]);
    await expect(popup).toHaveTitle('Applicant Document');
    await popup.close();
  });

  test.fixme('TC-APPADM-079: Download saves the file', async () => {
    // A download needs the user's yes first (CLAUDE.md). Needs a test application.
  });

  test.fixme('TC-APPADM-080: the View page opens the same dialogs as the row menu', async () => {
    // Open each header button, then Cancel. Never confirm. Same pattern as the row actions in admin-applications.spec.ts.
  });
});

test.describe('Generate Reports and Review Auto-Rejections (read-only)', () => {
  test('TC-APPADM-081: Generate Reports lists five reports', async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.generateReport, page.getByRole('heading', { name: 'Generate Report' }).first());
    await expect(page).toHaveTitle('Generate Report' + TITLE_SUFFIX);
    await expect(page.getByText('Manage and export detailed applicant lists.')).toBeVisible();
    await expect(page.getByText('List of reports')).toBeVisible();
    for (const report of ['List of Applicants', 'List for Interview', 'Assessment Form', 'List of Onboarded', 'RDR (Report of documentary review)']) {
      await expect(page.getByText(report, { exact: true })).toBeVisible();
    }
    // The Generate links are not clicked: it is not known whether they ask for input or run at once.
    await expect(page.getByRole('link', { name: 'Generate' }).or(page.getByRole('button', { name: 'Generate' }))).toHaveCount(5);
  });

  test('TC-APPADM-082: searching the reports filters the list and shows an active filter', async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.generateReport, page.getByRole('heading', { name: 'Generate Report' }).first());
    await page.getByPlaceholder('Search').fill('interview');
    await expect(page.getByText('List for Interview', { exact: true })).toBeVisible();
    await expect(page.getByText('List of Applicants', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Search: interview')).toBeVisible();
  });

  // Defect seen 2026-12-03: the empty state reads "No reports generations". test.fail until fixed.
  test('TC-APPADM-083: the empty report search reads correctly', async ({ page }) => {
    test.fail(true, 'Open defect: the empty message reads "No reports generations"');
    await enterAdminPage(page, ADMIN_PATHS.generateReport, page.getByRole('heading', { name: 'Generate Report' }).first());
    await page.getByPlaceholder('Search').fill('zzzz');
    await expect(page.getByText('No reports found')).toBeVisible();
  });

  test.fixme('TC-APPADM-084: each Generate link asks for its inputs and makes the report', async () => {
    // It may act at once and the five were not clicked by hand. Needs the user's go-ahead and a test application.
  });

  test('TC-APPADM-085: Review Auto-Rejections opens the System Screening Result dialog', async ({ page }) => {
    await enterAdminApplications(page);
    await page.getByRole('button', { name: 'Review Auto-Rejections' }).click();
    // The dialog can take up to 8 seconds: wait, do not click twice.
    await expect(page.getByText('System Screening Result')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/Please select job posts? to view the applications that were flagged/)).toBeVisible();
    await expect(page.getByText('Select Job Post')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('System Screening Result')).toBeHidden();
  });

  test('TC-APPADM-086: the job post list in the dialog is searchable and shows published posts', async ({ page }) => {
    await enterAdminApplications(page);
    await page.getByRole('button', { name: 'Review Auto-Rejections' }).click();
    await expect(page.getByText('System Screening Result')).toBeVisible({ timeout: 20_000 });
    await page.getByText('Select an option').click();
    await expect(page.getByPlaceholder('Start typing to search...')).toBeVisible();
    // Submit is never clicked.
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
  });

  test('TC-APPADM-087: Escape closes the System Screening Result dialog', async ({ page }) => {
    await enterAdminApplications(page);
    await page.getByRole('button', { name: 'Review Auto-Rejections' }).click();
    await expect(page.getByText('System Screening Result')).toBeVisible({ timeout: 20_000 });
    await page.getByText('Select an option').click();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.getByText('System Screening Result')).toBeHidden();
  });

  test.fixme('TC-APPADM-088: Submit without a job post shows a message', async () => {
    // Needs Submit. The dialog text says it only lists flagged applications: confirm with the team before running.
  });

  test.fixme('TC-APPADM-089: Submit with a job post lists the flagged applications', async () => {
    // Same note as TC-APPADM-088. Needs a post with a flagged application.
  });
});

test.describe('Not Qualified tab (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminApplications(page);
    await page.getByRole('tab', { name: /Not Qualified/ }).click();
    await expect(page).toHaveURL(/tab=disqualified/);
  });

  test('TC-APPADM-090: the Not Qualified tab holds disqualified and withdrawn applications', async ({ page }) => {
    const rows = page.getByText(/NOT QUALIFIED|WITHDRAWN/i);
    test.skip((await rows.count()) === 0, 'No disqualified or withdrawn application');
    await expect(rows.first()).toBeVisible();
  });

  test('TC-APPADM-091: a system-disqualified row has a red dot and a reason instead of checkbox and menu', async ({ page }) => {
    const row = page.getByRole('row').filter({ hasText: /NOT QUALIFIED/ }).first();
    test.skip(!(await row.isVisible()), 'No system-disqualified application');
    await expect(row.getByRole('checkbox')).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Actions' })).toHaveCount(0);
    // TODO: the red dot has no accessible name. Hover the first cell and confirm the tooltip on the first run.
    await row.getByRole('cell').first().hover();
    await expect(page.getByText(/is disqualified/i).first()).toBeVisible();
  });

  test('TC-APPADM-092: a withdrawn row still has its checkbox and Actions menu', async ({ page }) => {
    const row = page.getByRole('row').filter({ hasText: /WITHDRAWN/ }).first();
    test.skip(!(await row.isVisible()), 'No withdrawn application');
    await expect(row.getByRole('checkbox')).toHaveCount(1);
    await expect(row.getByRole('button', { name: 'Actions' })).toBeVisible();
  });
});
