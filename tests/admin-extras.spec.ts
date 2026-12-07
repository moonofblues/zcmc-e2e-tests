import { test, expect, type Page } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import { PATHS, TITLE_END, tableRows, dialog, cancelDialog, openFilterPanel } from './helpers/admin-modules';

// Admin / Staff Portal extras: Job Posts list gaps, the email template Edit page and the Exam Result dialog. IDs are TC-XTRA-*.
// They add to TC-JP-*, TC-EMAIL-* and TC-APPADM-055. Read-only: dialogs are opened and cancelled. Never read an applicant's name or contact data.
// Seen by hand on 2026-12-07. Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const tabNumber = async (page: Page, name: RegExp): Promise<number> => {
  const text = await page.getByRole('tab', { name }).innerText();
  return Number(/(\d+)\s*$/.exec(text.trim())?.[1] ?? -1);
};

test.describe('Job Posts list gaps (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.jobPosts, page.getByRole('heading', { name: 'Job Posts' }).first());
    await expect(tableRows(page).first()).toBeVisible({ timeout: 20_000 });
  });

  test('TC-XTRA-001: the Job Posts tab counts add up', async ({ page }) => {
    const all = await tabNumber(page, /^All Job Posts/);
    const sum = (await tabNumber(page, /^Published/)) + (await tabNumber(page, /^Unpublished/)) + (await tabNumber(page, /^Filing Closed/));
    expect(all).toBe(sum);
  });

  test('TC-XTRA-002: the Job Posts filter panel has five controls', async ({ page }) => {
    await openFilterPanel(page);
    await expect(page.getByText('Deleted records')).toBeVisible();
    await expect(page.getByText('Created From')).toBeVisible();
    await expect(page.getByText('Published From')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Status' }).locator('option')).toContainText(['Published', 'Unpublished', 'Filing Closed']);
    await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible();
  });

  test('TC-XTRA-003: the Job Posts Status filter narrows the list and shows a chip', async ({ page }) => {
    await openFilterPanel(page);
    await page.getByRole('combobox', { name: 'Status' }).selectOption({ label: 'Published' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Status: Published')).toBeVisible();
    await expect(page).toHaveURL(/filters(\[|%5B)status/);
    await page.getByRole('button', { name: 'Reset' }).first().click();
    await expect(page).not.toHaveURL(/filters/);
  });

  // Defect confirmed by hand 2026-12-07 with all 19 posts on one page (Per page 25): two clicks on the Status header change nothing.
  // Status is the only column with a sort button. The sort call is sortTable('Status') (capital S), which may not match the column name.
  test('TC-XTRA-004: clicking the Status header sorts the Job Posts list', async ({ page }) => {
    test.fail(true, 'Open defect: the Status header does not reorder the rows');
    const header = page.locator('thead').getByRole('button', { name: 'Status' });
    await header.click();
    await header.click();
    await expect(page).toHaveURL(/sort=/);
  });
});

test.describe('Email template Edit page (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.emailTemplates, page.getByRole('heading', { name: /Email Templates/i }).first());
    await expect(tableRows(page).first()).toBeVisible({ timeout: 20_000 });
    await page.getByRole('link', { name: 'Edit', exact: true }).first().click();
    await expect(page).toHaveURL(/\/admin\/email-templates\/\d+\/edit$/);
  });

  test('TC-XTRA-005: the Edit page shows its fields', async ({ page }) => {
    await expect(page).toHaveTitle('Edit email templates' + TITLE_END);
    for (const label of ['Assign status', 'Template name', 'Subject', 'Header color', 'Template content']) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
    await expect(page.getByText('Available Placeholders')).toBeVisible();
    await expect(page.getByText('Use {{variable_name}} for dynamic content')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();
  });

  test('TC-XTRA-006: the placeholders table has Copy buttons', async ({ page }) => {
    await expect(page.getByText('{{ $position }}').first()).toBeVisible();
    await expect(page.getByText('{{ $applicantName }}').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(3);
  });

  test('TC-XTRA-007: Delete on the Edit page asks for confirmation and Cancel keeps the template', async ({ page }) => {
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Delete email templates' })).toBeVisible();
    await expect(dialog(page).getByText('Are you sure you would like to do this?')).toBeVisible();
    await cancelDialog(page);
    await expect(page).toHaveURL(/\/edit$/);
  });

  test('TC-XTRA-008: Cancel returns to the list without saving', async ({ page }) => {
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/\/admin\/email-templates$/);
    await expect(tableRows(page).first()).toBeVisible();
  });

  // Seen 2026-12-07: the heading and the breadcrumb are in lower case.
  test('TC-XTRA-009: the Edit page title and breadcrumb use title case like the other pages', async ({ page }) => {
    test.fail(true, 'Open defect: the heading reads "Edit email templates" and the breadcrumb "email templates"');
    await expect(page.getByRole('heading', { name: 'Edit Email Templates' })).toBeVisible();
  });

  // Written from the inventory. They save or delete a template. Not executed.
  test.fixme('TC-XTRA-010: Save changes stores the edited template', async () => {
    // Needs a test template of ours. Change the subject, Save changes, reload. Then clear a required field and save.
  });

  test.fixme('TC-XTRA-011: confirming Delete on the Edit page removes the template', async () => {
    // Deletes data. Test template only.
  });
});

test.describe('Exam Result dialog (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.applications, page.getByRole('heading', { name: 'Applications' }).first());
    await expect(tableRows(page).first()).toBeVisible({ timeout: 30_000 });
  });

  // Opens the Actions menu of each row until one offers Exam Result. Never reads row text. Returns false when none does.
  async function openExamResult(page: Page): Promise<boolean> {
    const count = await page.getByRole('button', { name: 'Actions' }).count();
    for (let i = 0; i < count; i += 1) {
      await page.getByRole('button', { name: 'Actions' }).nth(i).click();
      const item = page.getByRole('button', { name: 'Exam Result', exact: true });
      if (await item.isVisible().catch(() => false)) {
        await item.click();
        await expect(dialog(page).getByRole('heading', { name: /^Examination Results/ })).toBeVisible({ timeout: 30_000 });
        return true;
      }
      await page.mouse.click(5, 5);
    }
    return false;
  }

  test('TC-XTRA-012: the Exam Result dialog shows the attached exam and a link to the room', async ({ page }) => {
    test.skip(!(await openExamResult(page)), 'No application with an attached exam');
    for (const card of ['ATTACHED EXAMS', 'COMPLETED', 'PASSED', 'FAILED', 'AVERAGE GRADE']) {
      await expect(dialog(page).getByText(card, { exact: true })).toBeVisible();
    }
    await expect(dialog(page).getByText('Attached Examination Breakdown')).toBeVisible();
    await expect(dialog(page).getByRole('link', { name: /Manage Room & Controls/ })).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Close' }).last().click();
    await expect(dialog(page)).toBeHidden();
  });

  test('TC-XTRA-013: Manage Room and Controls opens the examinee page in a new tab', async ({ page }) => {
    test.skip(!(await openExamResult(page)), 'No application with an attached exam');
    const link = dialog(page).getByRole('link', { name: /Manage Room & Controls/ });
    await expect(link).toHaveAttribute('target', '_blank');
    expect(await link.getAttribute('href')).toMatch(/\/admin\/exam-examinees\?.*exam_id=.*session_id=/);
    // Not clicked: it would open a second tab on the same module session.
    await dialog(page).getByRole('button', { name: 'Close' }).last().click();
  });
});
