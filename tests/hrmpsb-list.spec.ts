import { test, expect } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import {
  PATHS, tableRows, searchFor, activeFilters, removeFirstFilterChip, openFilterPanel, rowCheckboxes, resultsFooter, dialog, cancelDialog,
} from './helpers/admin-modules';

// Admin / Staff Portal: HRMPSB members list (/admin/h-r-m-p-s-b-s). IDs are TC-HRMPSB-*. Not the HR-MPSB Panel (that is hr-mpsb.spec.ts, TC-MPSB-*).
// The rows hold staff names, emails and phone numbers: these tests only count rows. Delete is opened and cancelled; Delete in the dialog and Restore selected are never pressed.
// Seen by hand on 2026-12-07. Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

test.describe('HRMPSB list (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.hrmpsb, page.getByRole('heading', { name: 'HRMPSB', exact: true }).first());
    await expect(tableRows(page).first()).toBeVisible({ timeout: 20_000 });
  });

  test('TC-HRMPSB-001: the list opens with its heading and columns', async ({ page }) => {
    await expect(page.getByText('Human Resource Merit Promotion and Selection Board List')).toBeVisible();
    await expect(page.getByRole('link', { name: 'New', exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('Search')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filter' })).toBeVisible();
    for (const col of ['Name', 'Position', 'Email', 'Phone', 'Office/Section']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(await tableRows(page).count());
  });

  // Defect seen 2026-12-07: the tab title says HRMPSBS while the heading says HRMPSB.
  test('TC-HRMPSB-002: the page title matches the heading', async ({ page }) => {
    test.fail(true, 'Open defect: the title is "HRMPSBS - ZCMC Recruitment Portal" (extra S)');
    await expect(page).toHaveTitle(/^HRMPSB - ZCMC Recruitment Portal$/);
  });

  test('TC-HRMPSB-003: a search with no match shows a chip and the empty state', async ({ page }) => {
    await searchFor(page, 'zzzxx');
    await expect(activeFilters(page)).toBeVisible();
    await expect(page.getByText('Search: zzzxx')).toBeVisible();
    await expect(page.getByText('No HRMPSB Found')).toBeVisible();
  });

  test('TC-HRMPSB-004: the filter offers a deleted records choice', async ({ page }) => {
    await openFilterPanel(page);
    const trashed = page.getByRole('combobox', { name: 'Deleted records' });
    await expect(trashed.locator('option')).toHaveText(['Without deleted records', 'With deleted records', 'Only deleted records']);
    await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible();
  });

  test('TC-HRMPSB-005: Only deleted records shows the removed members with a restore option', async ({ page }) => {
    await openFilterPanel(page);
    await page.getByRole('combobox', { name: 'Deleted records' }).selectOption({ label: 'Only deleted records' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Only deleted records').last()).toBeVisible();
    await expect(page).toHaveURL(/filters(\[|%5B)trashed/);
    test.skip((await rowCheckboxes(page).count()) === 0, 'No deleted member');
    await expect(page.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);
    await rowCheckboxes(page).first().check();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    await expect(page.getByRole('button', { name: 'Restore selected' })).toBeVisible();
    // Do not click Restore selected.
    await page.mouse.click(5, 5);
    await page.getByRole('button', { name: 'Deselect all' }).click();
  });

  test('TC-HRMPSB-006: Reset in the filter restores the active list', async ({ page }) => {
    const before = await tableRows(page).count();
    await openFilterPanel(page);
    await page.getByRole('combobox', { name: 'Deleted records' }).selectOption({ label: 'Only deleted records' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page).toHaveURL(/filters(\[|%5B)trashed/);
    await page.getByRole('button', { name: 'Reset' }).first().click();
    await expect(page).not.toHaveURL(/trashed/);
    await expect(tableRows(page)).toHaveCount(before);
  });

  test('TC-HRMPSB-007: the page size offers 5, 10, 25 and 50', async ({ page }) => {
    const size = page.getByRole('combobox', { name: 'Per page' }).first();
    await expect(size.locator('option')).toHaveText(['5', '10', '25', '50']);
    await expect(resultsFooter(page)).toBeVisible();
  });

  test('TC-HRMPSB-008: New opens the create form', async ({ page }) => {
    await page.getByRole('link', { name: 'New', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/h-r-m-p-s-b-s\/create/);
    // Nothing is typed here: typing makes the browser ask "Leave site?" on exit, which freezes automation.
    await page.goBack();
  });

  // Seen by hand on 2026-12-03. Choosing a name is a change in the form, so the page asks "Leave site?" on exit.
  test.fixme('TC-HRMPSB-009: choosing a name fills Position, Email, Phone and Office', async () => {
    // Choose a name in the create form, wait about a second, check the four fields are filled. Do not press Create.
  });

  test.fixme('TC-HRMPSB-010: the create form warns about unsaved changes', async () => {
    // Needs a beforeunload dialog handler (page.on("dialog")). Dismiss it, never accept.
  });

  test('TC-HRMPSB-011: a row Delete asks for confirmation and Cancel keeps the member', async ({ page }) => {
    const before = await tableRows(page).count();
    await page.locator('tbody').getByRole('button', { name: 'Delete', exact: true }).first().click();
    await expect(dialog(page).getByRole('heading', { name: 'Delete HRMPSB' })).toBeVisible();
    await expect(dialog(page).getByText('Are you sure you would like to do this?')).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
  });

  // Written from the inventory. They delete, restore or create real staff records. Not executed.

  test.fixme('TC-HRMPSB-012: confirming Delete removes the member and Restore brings it back', async () => {
    // Changes data. Test member only.
  });

  test.fixme('TC-HRMPSB-013: create with empty fields shows required messages and a valid member is created', async () => {
    // Writes data. Press Create with nothing filled, then with a test name.
  });
});
