import { test, expect, type Page } from '@playwright/test';
import { STATE, enterApplicantPortal, enterHrMpsb, switchModule } from './helpers/application-flow';

// HR-MPSB Panel extras (/hRMPSBportal/applicant-info). IDs are TC-MPSBX-*. They add to TC-MPSB-001 to 003 in hr-mpsb.spec.ts.
// Read-only. Generate RDR is never clicked (its label is "Generate"). Seen by hand on 2026-12-07 with the test account.
// Never run before: expect small selector fixes. Needs the saved login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const openUserMenu = (page: Page) => page.getByRole('button', { name: 'User menu' }).click();

test.describe('HR-MPSB Panel (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterHrMpsb(page);
  });

  test('TC-MPSBX-001: the panel opens with one menu item and a documentary review report', async ({ page }) => {
    await expect(page).toHaveTitle('Applications Lists - ZCMC Recruitment Portal');
    await expect(page).toHaveURL(/\/hRMPSBportal\/applicant-info$/);
    await expect(page.getByRole('link', { name: 'Applications Lists' })).toBeVisible();
    await expect(page.getByText('Report on the documentary review')).toBeVisible();
    await expect(page.getByText('Published Postings')).toBeVisible();
    await expect(page.locator('aside').getByRole('link')).toHaveCount(1); // TODO: check the sidebar container on the first run
  });

  test('TC-MPSBX-002: the Published Postings table has four columns and its toolbar', async ({ page }) => {
    for (const col of ['Job Position', 'Place of Assignment', 'Applicants Count', 'Interview Date']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filter' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Column manager' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Generate RDR' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Per page' }).first()).toHaveValue('10');
  });

  test('TC-MPSBX-003: the filter panel filters by Interview Date', async ({ page }) => {
    await page.getByRole('button', { name: 'Filter' }).click();
    await expect(page.getByText('Filters', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Interview Date')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Filter' }).click();
  });

  test('TC-MPSBX-004: the column manager lists four columns and locks Applicants Count', async ({ page }) => {
    await page.getByRole('button', { name: 'Column manager' }).click();
    for (const col of ['Job Position', 'Place of Assignment', 'Applicants Count', 'Interview Date']) {
      await expect(page.getByRole('checkbox', { name: col })).toBeVisible();
    }
    await expect(page.getByRole('checkbox', { name: 'Applicants Count' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Apply columns' })).toBeVisible();
    await page.getByRole('button', { name: 'Column manager' }).click();
  });

  test('TC-MPSBX-005: the user menu offers themes, Switch Module and Sign out only', async ({ page }) => {
    await openUserMenu(page);
    for (const name of ['Enable light theme', 'Enable dark theme', 'Enable system theme', 'Switch Module', 'Sign out']) {
      await expect(page.getByRole('button', { name })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Settings' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Action Logs' })).toHaveCount(0);
    await openUserMenu(page);
  });
});

test.describe('Module switch message', () => {
  // Seen 2026-12-07: the messages read "Switched to applicant module" and "Switched to hrmpsb module".
  // Switching changes the session's active module. The other specs enter their own module through the helpers, so the order does not matter.
  test('TC-MPSBX-006: the message after switching names the module in plain words', async ({ page }) => {
    test.fail(true, 'Open defect: the message reads "Switched to hrmpsb module" (lower case, internal name)');
    await enterApplicantPortal(page);
    await switchModule(page, 'HR-MPSB Panel');
    await expect(page.getByText(/Switched to (the )?HR-MPSB Panel/)).toBeVisible();
  });
});

test.describe('Written from the inventory, not executed', () => {
  test.fixme('TC-MPSBX-007: published postings with applicants are listed', async () => {
    // Blocked by TC-MPSB-003: the panel shows "No published job posts" although the Admin Dashboard counts 1 active posting.
  });

  test.fixme('TC-MPSBX-008: Generate RDR produces the report for the selected posting', async () => {
    // The button's own label is Generate. Needs a posting with applicants and the user's go-ahead.
  });

  test.fixme('TC-MPSBX-009: the Interview Date filter narrows the postings', async () => {
    // Needs a posting with an interview date. Pick the date, Apply filters, then Reset.
  });
});
