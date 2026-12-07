import { test, expect, type Page } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import {
  PATHS, TITLE_END, tableRows, resultsFooter, searchFor, activeFilters,
  removeFirstFilterChip, openFilterPanel, rowCheckboxes, dialog, cancelDialog,
} from './helpers/admin-modules';

// Admin / Staff Portal: Users (applicant accounts, /admin/users-list). IDs are TC-USERS-*. Read-only.
// The rows hold real applicants' names, emails and phone numbers: these tests only count rows and read link targets.
// Delete selected and Verify via PhilSys are opened and cancelled; Delete and Verify Now are never pressed. Seen by hand on 2026-12-07 (page 2 and the filter on 2026-12-07, the details page on 2026-12-03).
// Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const statusSelect = (page: Page) => page.getByRole('combobox', { name: 'Status', exact: true });
const philsysSelect = (page: Page) => page.getByRole('combobox', { name: 'PhilSys Status' });

test.describe('Users list (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.users, page.getByRole('heading', { name: "User's Lists" }).first());
    await expect(tableRows(page).first()).toBeVisible({ timeout: 20_000 });
  });

  test('TC-USERS-001: the page opens with its columns', async ({ page }) => {
    await expect(page).toHaveTitle("User's Lists" + TITLE_END);
    await expect(page.getByPlaceholder('Search')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filter' })).toBeVisible();
    for (const col of ['Status', 'Name', 'Contact informations', 'Gender', 'Total Application Filed', 'Device Session', 'PhilSys Status']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'View', exact: true }).first()).toBeVisible();
  });

  test('TC-USERS-002: the footer and the page size show the paging', async ({ page }) => {
    await expect(resultsFooter(page)).toBeVisible();
    const size = page.getByRole('combobox', { name: 'Per page' }).first();
    await expect(size.locator('option')).toHaveText(['5', '10', '25', '50']);
  });

  test('TC-USERS-003: page 2 shows the remaining users', async ({ page }) => {
    const page2 = page.getByRole('button', { name: 'Go to page 2' });
    test.skip(!(await page2.isVisible().catch(() => false)), 'Fewer than 11 users');
    await page2.click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/^Showing 11 to \d+ of \d+ results$/)).toBeVisible();
  });

  test('TC-USERS-004: a search with no match shows a chip and the empty state', async ({ page }) => {
    await searchFor(page, 'zzzxx');
    await expect(activeFilters(page)).toBeVisible();
    await expect(page.getByText('Search: zzzxx')).toBeVisible();
    await expect(page.getByText('No Applicants Found')).toBeVisible();
  });

  test('TC-USERS-005: removing the search chip restores the list', async ({ page }) => {
    await searchFor(page, 'zzzxx');
    await expect(page.getByText('No Applicants Found')).toBeVisible();
    await removeFirstFilterChip(page);
    await expect(page.getByPlaceholder('Search')).toHaveValue('');
    await expect(tableRows(page).first()).toBeVisible();
  });

  test('TC-USERS-006: the filter panel lists its three filters', async ({ page }) => {
    await openFilterPanel(page);
    await expect(page.getByRole('checkbox', { name: 'Is featured' })).toBeVisible();
    await expect(statusSelect(page).locator('option')).toHaveText(['All', 'Active', 'Inactive']);
    await expect(philsysSelect(page).locator('option')).toHaveText(['All', 'Auto-Verified', 'Pending Manual Review']);
    await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible();
  });

  // Defect seen 2026-12-07: "Is featured" is a leftover on a users filter.
  test('TC-USERS-007: the filter panel has no Is featured option', async ({ page }) => {
    test.fail(true, 'Open defect: the Is featured checkbox is shown (confirm with the team)');
    await openFilterPanel(page);
    await expect(page.getByRole('checkbox', { name: 'Is featured' })).toHaveCount(0);
  });

  // Defect confirmed by hand 2026-12-07: Status Active returns 0 rows although every visible row has the green icon,
  // and Status Inactive also returns 0 rows (14 users in total), so TC-USERS-009 below passes for the wrong reason.
  test('TC-USERS-008: Status Active lists the active users', async ({ page }) => {
    test.fail(true, 'Open defect: Status Active and Status Inactive both return 0 rows');
    await openFilterPanel(page);
    await statusSelect(page).selectOption({ label: 'Active' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Status: Active')).toBeVisible();
    await expect(tableRows(page).first()).toBeVisible();
    await expect(page.getByText('No Applicants Found')).toBeHidden();
  });

  test('TC-USERS-009: Status Inactive shows the empty state when nobody is inactive', async ({ page }) => {
    await openFilterPanel(page);
    await statusSelect(page).selectOption({ label: 'Inactive' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Status: Inactive')).toBeVisible();
    await expect(page).toHaveURL(/filters(\[|%5B)status/);
  });

  test('TC-USERS-010: applying a filter returns the list to page 1', async ({ page }) => {
    const page2 = page.getByRole('button', { name: 'Go to page 2' });
    test.skip(!(await page2.isVisible().catch(() => false)), 'Fewer than 11 users');
    await page2.click();
    await expect(page).toHaveURL(/page=2/);
    await openFilterPanel(page);
    await statusSelect(page).selectOption({ label: 'Inactive' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page).not.toHaveURL(/page=2/);
  });

  // Defect confirmed by hand 2026-12-07 (Auto-Verified and Pending Manual Review): a red toast "An error occurred", no chip, still 14 results.
  test('TC-USERS-011: the PhilSys Status filter applies and shows a chip', async ({ page }) => {
    test.fail(true, 'Open defect: applying PhilSys Status shows an error toast, no chip and no change');
    await openFilterPanel(page);
    await philsysSelect(page).selectOption({ label: 'Pending Manual Review' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText(/PhilSys Status:/)).toBeVisible();
  });

  // Seen once on 2026-12-07 (Reset left PhilSys Status showing the old value) and not reproduced by hand the same day.
  // It is a plain test now. Check it again after TC-USERS-011 is fixed.
  test('TC-USERS-012: Reset clears every filter control', async ({ page }) => {
    await openFilterPanel(page);
    await philsysSelect(page).selectOption({ label: 'Auto-Verified' });
    await page.getByRole('button', { name: 'Reset' }).first().click();
    await expect(philsysSelect(page)).toHaveValue('');
  });

  test('TC-USERS-013: ticking a row shows the selection bar and a Bulk actions menu', async ({ page }) => {
    await rowCheckboxes(page).first().check();
    await expect(page.getByText('1 record selected')).toBeVisible();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    await expect(page.getByRole('button', { name: 'Delete selected' })).toBeVisible();
    // Do not click Delete selected: these are real accounts.
    await page.mouse.click(5, 5);
    await page.getByRole('button', { name: 'Deselect all' }).click();
    await expect(page.getByText(/records? selected/)).toBeHidden();
  });

  test('TC-USERS-014: View opens the applicant details page', async ({ page }) => {
    const href = await page.getByRole('link', { name: 'View', exact: true }).first().getAttribute('href');
    expect(href).toMatch(/\/admin\/users-list\/\d+$/);
    // Only the address is checked: the details page shows personal data.
  });

  test('TC-USERS-015: Delete selected asks for confirmation and Cancel keeps the users', async ({ page }) => {
    const before = await tableRows(page).count();
    await rowCheckboxes(page).first().check();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    await page.getByRole('button', { name: 'Delete selected' }).click();
    await expect(dialog(page).getByRole('heading', { name: "Delete selected User's Lists" })).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
    await page.getByRole('button', { name: 'Deselect all' }).click();
  });

  test('TC-USERS-018: Verify via PhilSys opens a form with two methods and Cancel changes nothing', async ({ page }) => {
    const href = await page.getByRole('link', { name: 'View', exact: true }).first().getAttribute('href');
    await page.goto(href!);
    await page.getByRole('button', { name: 'Verify via PhilSys' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Verify Applicant via PhilSys API' })).toBeVisible();
    await expect(dialog(page).getByText('Tier I')).toBeVisible();
    await expect(dialog(page).getByText('Tier II')).toBeVisible();
    await dialog(page).getByText('Tier II').click();
    await expect(dialog(page).getByText(/PhilSys Card Number (PCN) or QR Value/)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Verify Now' })).toBeVisible();
    // Tier I is prefilled with the applicant's personal data: it is never read. Verify Now calls the PhilSys API and is never pressed.
    await cancelDialog(page);
  });

  test('TC-USERS-019: the rows offer View but no row Delete', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'View', exact: true }).first()).toBeVisible();
    await expect(page.locator('tbody').getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);
  });

  // Written from the inventory. They delete or verify real applicant accounts. Not executed.

  test.fixme('TC-USERS-016: confirming Delete selected removes the users', async () => {
    // Deletes data. Test user only.
  });

  test.fixme('TC-USERS-017: Verify via PhilSys starts a verification on the details page', async () => {
    // Acts on a real record. Test user with Pending Manual Review only.
  });
});
