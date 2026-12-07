import { test, expect } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { ADMIN_PATHS, TITLE_SUFFIX, enterAdminPage } from './helpers/admin-pages';

// Admin / Staff Portal: Action Logs (/admin/action-logs-page). IDs are TC-LOGS-*. Read-only.
// Seen by hand on 2026-12-03. The log lists staff names and emails: these tests never read or print them.
// Needs the saved admin login (ADMIN_STORAGE_STATE).
// The custom dropdowns in the filter panel are a TODO to confirm on the first run.

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const TIMESTAMP = /\d{2}:\d{2} (AM|PM) [A-Za-z]+ \d{1,2},\s?\d{4}/;

test.describe('Action Logs (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.actionLogs, page.getByRole('heading', { name: 'Action Logs' }).first());
  });

  test('TC-LOGS-001: Action Logs opens from the user menu', async ({ page }) => {
    await page.goto(ADMIN_PATHS.generateReport);
    await page.getByRole('button', { name: 'User menu' }).click();
    for (const item of ['Settings', 'Switch Module', 'Action Logs', 'Sign out']) {
      await expect(page.getByText(item, { exact: true }).first()).toBeVisible();
    }
    await page.getByRole('link', { name: 'Action Logs' }).click();
    await expect(page).toHaveURL(/\/admin\/action-logs-page$/);
    await expect(page).toHaveTitle('Action Logs' + TITLE_SUFFIX);
  });

  test('TC-LOGS-002: the log table has User, Action and Remarks columns and a Filter button', async ({ page }) => {
    await expect(page.getByText('Action Audit Logs')).toBeVisible();
    for (const col of ['User', 'Action', 'Remarks']) {
      await expect(page.getByText(col, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Filter' })).toBeVisible();
  });

  test('TC-LOGS-003: the log records the main kinds of action', async ({ page }) => {
    // Login entries exist because this session logged in. The job posting kinds (Create, Update, Publish, Unpublish,
    // Delete Job Posting) were seen on page 2 on 2026-12-03 but depend on past data, so only these are asserted.
    await expect(page.getByText('Login', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Logged as /).first()).toBeVisible();
  });

  test('TC-LOGS-004: the newest entries come first', async ({ page }) => {
    const stamps = await page.getByText(TIMESTAMP).allInnerTexts();
    expect(stamps.length).toBeGreaterThan(1);
    const times = stamps.map((s) => {
      const m = /(\d{2}:\d{2} (?:AM|PM)) ([A-Za-z]+ \d{1,2}),\s?(\d{4})/.exec(s)!;
      return Date.parse(`${m[2]}, ${m[3]} ${m[1]}`);
    });
    for (let i = 1; i < times.length; i++) expect(times[i - 1]).toBeGreaterThanOrEqual(times[i]);
  });

  test('TC-LOGS-005: each entry shows a relative time and an exact date and time', async ({ page }) => {
    await expect(page.getByText(/\d+ (second|minute|hour|day|week|month)s? ago/).first()).toBeVisible();
    await expect(page.getByText(TIMESTAMP).first()).toBeVisible();
  });

  test('TC-LOGS-006: the filter panel has Module and User', async ({ page }) => {
    await page.getByRole('button', { name: 'Filter' }).click();
    await expect(page.getByRole('heading', { name: 'Filters' })).toBeVisible();
    await expect(page.getByText('Module', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('User', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();
  });

  test('TC-LOGS-007: applying a Module filter narrows the log and shows an active filter', async ({ page }) => {
    await page.getByRole('button', { name: 'Filter' }).click();
    // TODO: confirm the Module dropdown selector. It is a custom select showing "All".
    await page.getByText('All', { exact: true }).first().click();
    await expect(page.getByPlaceholder('Start typing to search...')).toBeVisible();
    for (const module of ['Authentication', 'Job Posting', 'HRMPSB', 'Application', 'Generate Report', 'Email Templates', 'Administrator', 'Exam Management']) {
      await expect(page.getByText(module, { exact: true }).first()).toBeVisible();
    }
    await page.getByText('Authentication', { exact: true }).first().click();
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Module: Authentication')).toBeVisible();
    await expect(page.getByText('Viewed File', { exact: true })).toHaveCount(0);
  });

  test('TC-LOGS-008: Reset clears the filter', async ({ page }) => {
    await page.getByRole('button', { name: 'Filter' }).click();
    await page.getByText('All', { exact: true }).first().click();
    await page.getByText('Authentication', { exact: true }).first().click();
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Module: Authentication')).toBeVisible();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.getByText('Module: Authentication')).toHaveCount(0);
  });

  test('TC-LOGS-009: paging uses Previous and Next and a per-page selector', async ({ page }) => {
    const next = page.getByRole('button', { name: 'Next' });
    test.skip(!(await next.isVisible()), 'Fewer entries than one page');
    await expect(page.getByText('Per page')).toBeVisible();
    await next.click();
    await expect(page).toHaveURL(/[?&]page=2/);
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(page.getByRole('button', { name: 'Previous' })).toHaveCount(0);
  });

  test.fixme('TC-LOGS-010: the User filter lists the staff and filters the log', async () => {
    // Staff names are personal data: assert only that the list is not empty and that the result count changes.
  });

  test.fixme('TC-LOGS-011: Module and User filters combine', async () => {
    // Same note as TC-LOGS-010.
  });

  // Defect seen 2026-12-03: a Viewed File entry shows a very long raw file link. test.fail until fixed.
  test('TC-LOGS-012: Viewed File entries show a readable remark', async ({ page }) => {
    const viewed = page.getByText('Viewed File', { exact: true }).first();
    test.skip(!(await viewed.isVisible()), 'No Viewed File entry on the first page');
    test.fail(true, 'Open defect: the remark is a very long raw file link');
    const row = page.getByRole('row').filter({ has: viewed }).first();
    await expect(row).not.toContainText(/https?:\/\/\S{100,}/);
  });

  // Seen 2026-12-03: an HRMPSB login shows the user "Unknown User". test.fail until confirmed.
  test('TC-LOGS-013: an action with no user is labelled clearly', async ({ page }) => {
    const unknown = page.getByText('Unknown User').first();
    test.skip(!(await unknown.isVisible()), 'No "Unknown User" entry on the first page');
    test.fail(true, 'Open defect: "Unknown User" with no email');
    await expect(unknown).toHaveCount(0);
  });

  test.fixme('TC-LOGS-014: actions in other modules create log entries', async () => {
    // Needs safe actions on a test record in each module (see TODO.md item 6).
  });

  test.fixme('TC-LOGS-015: the Action Logs page is blocked for roles without access', async () => {
    // Needs a second account with a role that may not see logs.
  });
});
