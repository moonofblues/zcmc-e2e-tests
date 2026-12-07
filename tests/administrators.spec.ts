import { test, expect } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import { PATHS, TITLE_END, tableRows, resultsFooter, rowCheckboxes, dialog, cancelDialog } from './helpers/admin-modules';

// Admin / Staff Portal: Administrators (/admin/users and /admin/users/create). IDs are TC-ADMIN-*. Read-only.
// The rows hold staff names and emails: these tests only count rows. Delete is opened and cancelled; Create and Delete in the dialog are never pressed.
// Seen by hand on 2026-12-07. Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

test.describe('Administrators list (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.admins, page.getByRole('heading', { name: 'Administrators' }).first());
    await expect(tableRows(page).first()).toBeVisible({ timeout: 20_000 });
  });

  test('TC-ADMIN-001: the list opens with its columns', async ({ page }) => {
    await expect(page).toHaveTitle('Administrators' + TITLE_END);
    await expect(page.getByRole('link', { name: 'New Administrator' })).toBeVisible();
    for (const col of ['Name', 'Email', 'Status']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(rowCheckboxes(page)).not.toHaveCount(0);
  });

  test('TC-ADMIN-002: the list pages after 10 administrators', async ({ page }) => {
    await expect(resultsFooter(page)).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Per page' }).first().locator('option')).toHaveText(['5', '10', '25', '50']);
    const next = page.getByRole('button', { name: 'Go to page 2' });
    test.skip(!(await next.isVisible().catch(() => false)), 'Fewer than 11 administrators');
    await expect(next).toBeVisible();
  });

  test('TC-ADMIN-003: the built-in Administrator row cannot be deleted', async ({ page }) => {
    const rows = await tableRows(page).count();
    // One Delete button less than rows on a full page: the built-in account has none.
    await expect(page.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(rows - 1);
  });

  // Seen 2026-12-07: no search box, unlike the other lists.
  test('TC-ADMIN-004: the list has a search like the other lists', async ({ page }) => {
    test.fail(true, 'Open defect: no search box and no filter (confirm whether it is wanted)');
    await expect(page.getByPlaceholder('Search')).toBeVisible();
  });
});

test.describe('Create Administrator form (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.adminCreate, page.getByRole('heading', { name: 'Create Administrator' }).first());
  });

  test('TC-ADMIN-005: the create form shows its fields and buttons', async ({ page }) => {
    await expect(page).toHaveTitle('Create Administrator' + TITLE_END);
    await expect(page.getByText('Name', { exact: false }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Select an option' })).toBeVisible();
    await expect(page.getByLabel(/Email/)).toBeVisible();
    await expect(page.getByLabel(/Phone/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create & create another' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
  });

  test('TC-ADMIN-006: Cancel returns to the list', async ({ page }) => {
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/admin\/users$/);
  });

  // Written from the inventory. They press Create or Delete. Not executed.
  test.fixme('TC-ADMIN-007: Create with empty fields shows required messages', async () => {
    // Click Create with nothing filled. Expect messages for Name, Email and Phone.
  });

  test.fixme('TC-ADMIN-008: the Email field rejects a wrong format and a duplicate', async () => {
    // Needs a Create click for each value.
  });

  test.fixme('TC-ADMIN-009: a new administrator is created and listed', async () => {
    // Creates an account. Throw-away staff account only. Delete it afterwards.
  });

  // The first row (probably the signed-in account) has no Delete, so the first Delete button belongs to another account.
  test('TC-ADMIN-010: a row Delete asks for confirmation and Cancel keeps the account', async ({ page }) => {
    const before = await tableRows(page).count();
    await page.locator('tbody').getByRole('button', { name: 'Delete', exact: true }).first().click();
    await expect(dialog(page).getByRole('heading', { name: 'Delete Administrator' })).toBeVisible();
    await expect(dialog(page).getByText('Are you sure you would like to do this?')).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
  });

  test.fixme('TC-ADMIN-011: confirming Delete removes the account', async () => {
    // Deletes data. Test account only.
  });
});
