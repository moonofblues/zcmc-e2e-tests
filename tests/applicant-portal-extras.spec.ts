import { test, expect, type Page } from '@playwright/test';
import { STATE, PATHS, enterApplicantPortal } from './helpers/application-flow';

// Applicant Portal extras (/portal/*). IDs are TC-APPX-*. They add to TC-APPLY-*, TC-APPPORTAL-* (the pages themselves are covered there).
// Read-only: dialogs are opened and closed, nothing is uploaded, saved or downloaded. Never read or print the account's name, email or profile values.
// Seen by hand on 2026-12-07 with the test account. Never run before: expect small selector fixes. Needs the saved login (ADMIN_STORAGE_STATE).
// The test account had one job open (the test post ATTORNEY I), no application, and one document on a past-deadline application.

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const dialog = (page: Page) => page.getByRole('dialog');
const jobRow = (page: Page) => page.locator('tbody tr').first();
const openUserMenu = (page: Page) => page.getByRole('button', { name: 'User menu' }).click();

test.describe('Examinations bell', () => {
  test('TC-APPX-001: the bell shows an empty state when no exam is active', async ({ page }) => {
    await enterApplicantPortal(page, PATHS.portalApply);
    await page.getByRole('button', { name: 'Examinations' }).click();
    await expect(page.getByText('Examinations & Account Alerts')).toBeVisible();
    await expect(page.getByText('No Active Exams')).toBeVisible(); // fails if the account has an exam scheduled: use an account without one
    await expect(page.getByText('There are no active or scheduled examinations right now.')).toBeVisible();
    expect(await page.getByRole('link', { name: 'View Applications' }).getAttribute('href')).toMatch(/\/portal\/track-applications$/);
  });
});

test.describe('Apply Now (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterApplicantPortal(page, PATHS.portalApply);
    await expect(jobRow(page)).toBeVisible({ timeout: 20_000 });
  });

  test('TC-APPX-003: View on a job opens the job details dialog', async ({ page }) => {
    await page.getByRole('button', { name: 'View', exact: true }).first().click();
    await expect(dialog(page).getByText('Job Post Information')).toBeVisible();
    for (const label of ['Published Date', 'Submission Deadline', 'Salary Grade', 'Monthly Compensation', 'Employment Type', 'Place of Assignment', 'Job Description']) {
      await expect(dialog(page).getByText(label, { exact: true })).toBeVisible();
    }
    await expect(dialog(page).getByText('Job Qualifications')).toBeVisible();
    await expect(dialog(page).getByText('File Information')).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'View Sample' })).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Close' }).last().click();
    await expect(dialog(page)).toBeHidden();
  });

  // Seen 2026-12-07: the table said "XX - Surgery Complex" and the dialog said "Medical Service". Ask the team which is right.
  test('TC-APPX-004: the Assignment in the table matches the Place of Assignment in the dialog', async ({ page }) => {
    test.fail(true, 'Open defect: the table and the dialog show different places');
    const inTable = (await jobRow(page).locator('td').nth(4).innerText()).trim(); // TODO: check the column index on the first run
    await page.getByRole('button', { name: 'View', exact: true }).first().click();
    const inDialog = dialog(page).getByText('Place of Assignment', { exact: true }).locator('xpath=following::*[1]');
    await expect(inDialog).toContainText(inTable.replace(/^.*?-\s*/, ''));
  });

  test('TC-APPX-005: the vacancy count is spelled correctly', async ({ page }) => {
    test.fail(true, 'Open defect: the row reads "2 vacancyies"');
    await expect(jobRow(page)).not.toContainText('vacancyies');
  });

  test('TC-APPX-006: a search with no match shows a chip and an empty table', async ({ page }) => {
    await page.getByPlaceholder('Search').first().fill('zzzxx');
    await expect(page.getByText('Active filters')).toBeVisible();
    await expect(page.getByText('Search: zzzxx')).toBeVisible();
    await expect(page.locator('tbody tr').filter({ has: page.getByRole('button', { name: 'View', exact: true }) })).toHaveCount(0);
  });

  test('TC-APPX-007: the no-match message fits a search', async ({ page }) => {
    test.fail(true, 'Open defect: the message says there are no open positions at all');
    await page.getByPlaceholder('Search').first().fill('zzzxx');
    await expect(page.getByText('No Open Positions Available')).toBeHidden();
  });

  test('TC-APPX-008: clearing the search restores the job list', async ({ page }) => {
    const search = page.getByPlaceholder('Search').first();
    await search.fill('zzzxx');
    await expect(page.getByText('Search: zzzxx')).toBeVisible();
    await search.fill('');
    await expect(page.getByText('Active filters')).toBeHidden();
    await expect(page.getByRole('button', { name: 'View', exact: true }).first()).toBeVisible();
  });

  test('TC-APPX-009: the page size offers 5, 10, 25 and 50', async ({ page }) => {
    const size = page.getByRole('combobox', { name: 'Per page' }).first();
    await expect(size.locator('option')).toHaveText(['5', '10', '25', '50']);
    await expect(size).toHaveValue('10');
  });
});

test.describe('Track Applications (read-only)', () => {
  test('TC-APPX-010: the table lists its five columns', async ({ page }) => {
    await enterApplicantPortal(page, PATHS.portalTrack);
    for (const col of ['Job Position', 'Monthly Salary & Assignment', 'Status', 'Remarks / Interview Details', 'Last Update']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search').first()).toBeVisible();
  });
});

test.describe('My Files (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterApplicantPortal(page, PATHS.portalFiles);
    test.skip((await page.locator('tbody tr').count()) === 0, 'The account has no submitted document');
  });

  test('TC-APPX-012: the table lists five columns and three row buttons', async ({ page }) => {
    for (const col of ['File Name', 'File Type', 'File Size', 'Application Details', 'Last Updated']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Update File' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'View File' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Column manager' }).click();
    for (const locked of ['File Name', 'File Type', 'File Size']) {
      await expect(page.getByRole('checkbox', { name: locked })).toBeDisabled();
    }
    await expect(page.getByRole('button', { name: 'Apply columns' })).toBeVisible();
    await page.getByRole('button', { name: 'Column manager' }).click();
  });

  test('TC-APPX-013: Update File after the deadline shows CHANGES NOT ALLOWED', async ({ page }) => {
    await page.getByRole('button', { name: 'Update File' }).first().click();
    const notAllowed = dialog(page).getByText('CHANGES NOT ALLOWED');
    test.skip(!(await notAllowed.isVisible({ timeout: 5_000 }).catch(() => false)), 'The application is not past its deadline');
    await expect(dialog(page).getByText('This application has passed its deadline and can no longer be updated.')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog(page)).toBeHidden();
  });

  // Seen 2026-12-07: nothing visible happened. Suspected blocked pop-up. Retest by hand.
  test('TC-APPX-014: View File shows the document', async ({ page }) => {
    test.fail(true, 'Suspected defect: View File opens nothing visible (a link to javascript:void(0))');
    const popup = page.waitForEvent('popup', { timeout: 5_000 }).catch(() => null);
    await page.getByRole('link', { name: 'View File' }).first().click();
    const opened = (await popup) !== null || (await dialog(page).isVisible());
    expect(opened).toBe(true);
  });

  test('TC-APPX-015: Download points to the file and opens in a new tab', async ({ page }) => {
    const link = page.getByRole('link', { name: 'Download' }).first();
    expect(await link.getAttribute('href')).toMatch(/\/downloadfile\//);
    await expect(link).toHaveAttribute('target', '_blank');
    // Not clicked: it saves a file.
  });
});

test.describe('Account Settings (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterApplicantPortal(page, PATHS.portalSettings);
  });

  test('TC-APPX-017: the profile header and the seven tabs are shown', async ({ page }) => {
    await expect(page.getByText('UMIS VERIFIED PROFILE')).toBeVisible();
    await expect(page.getByText('Google Authenticator (TOTP 2FA)')).toBeVisible();
    await expect(page.getByText('Disabled', { exact: true })).toBeVisible();
    for (const name of ['Personal Information', 'Educational Background', 'Eligibilities', 'Work Experiences', 'Trainings', 'Voluntary Works', 'References']) {
      await expect(page.getByRole('tab', { name })).toBeVisible();
    }
  });

  test('TC-APPX-018: Personal Information shows the profile with most fields locked', async ({ page }) => {
    for (const label of ['First name', 'Last name', 'Date of birth', 'Civil status', 'Email', 'Phone']) {
      await expect(page.getByLabel(label, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByLabel('First name', { exact: true })).toBeDisabled();
    await expect(page.getByText('Same as residential address')).toBeVisible();
    // Values are never read.
  });

  // Seen 2026-12-07: no Save, Update or Submit button on the page. It may save by itself: confirm with the team.
  test('TC-APPX-019: the editable fields on Account Settings can be saved', async ({ page }) => {
    test.fail(true, 'Suspected defect: no Save button found (confirm whether the page saves by itself)');
    await expect(page.getByRole('button', { name: /^(Save|Update|Submit)/ }).first()).toBeVisible();
  });

  // Seen 2026-12-07 for an account with no records. An account with records makes this pass: then remove test.fail.
  test('TC-APPX-020: an empty profile tab shows a message', async ({ page }) => {
    test.fail(true, 'Open defect: the tabs show only their heading when there are no records');
    await page.getByRole('tab', { name: 'Educational Background' }).click();
    await expect(page.getByRole('tabpanel').filter({ hasText: 'Educational background' })).toContainText(/no .*record|nothing|not yet|empty/i);
  });
});

test.describe('User menu and module switch (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterApplicantPortal(page, PATHS.portalApply);
  });

  test('TC-APPX-021: the user menu offers light, dark and system themes', async ({ page }) => {
    await openUserMenu(page);
    for (const name of ['Enable light theme', 'Enable dark theme', 'Enable system theme']) {
      await expect(page.getByRole('button', { name })).toBeVisible();
    }
    await openUserMenu(page);
  });

  test('TC-APPX-022: Security & Account Settings opens the same page as Account Settings', async ({ page }) => {
    await openUserMenu(page);
    const security = await page.getByRole('link', { name: 'Security & Account Settings' }).getAttribute('href');
    const settings = await page.getByRole('link', { name: 'Account Settings', exact: true }).first().getAttribute('href');
    expect(security).toMatch(/\/portal\/account-settings$/);
    expect(settings).toBe(security);
  });

  test('TC-APPX-023: Switch Module lists the modules the account can use', async ({ page }) => {
    await openUserMenu(page);
    await page.getByRole('button', { name: 'Switch Module' }).click();
    await expect(dialog(page).getByText('Switch Access Module')).toBeVisible();
    await expect(dialog(page).getByText('Select the system module you wish to access.')).toBeVisible();
    await expect(dialog(page).getByText('Available Modules')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/portal\//);
  });
});

test.describe('Written from the inventory, not executed', () => {
  test.fixme('TC-APPX-002: the Online Examination Notice appears when an exam is active', async () => {
    // Needs an active exam for a test examinee. Close and Remind Me Later.
  });

  test.fixme('TC-APPX-011: Track Applications shows an application with its status and interview details', async () => {
    // The test account has no application. Needs one (see TC-E2E-001).
  });

  test.fixme('TC-APPX-016: Update File before the deadline opens the upload form', async () => {
    // Needs an application with an open deadline. Saving writes data.
  });
});
