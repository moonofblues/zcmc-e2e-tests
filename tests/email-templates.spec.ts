import { test, expect } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { ADMIN_PATHS, TITLE_SUFFIX, enterAdminPage } from './helpers/admin-pages';

// Admin / Staff Portal: Email Templates (/admin/email-templates and /create). IDs are TC-EMAIL-*. Read-only.
// Seen by hand on 2026-12-03. Nothing here presses Create. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

test.describe('Email Templates list (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.emailTemplates, page.getByRole('heading', { name: 'Email Templates' }).first());
  });

  test('TC-EMAIL-001: the list opens with heading and the New button', async ({ page }) => {
    await expect(page).toHaveTitle('Email Templates' + TITLE_SUFFIX);
    await expect(page.getByRole('link', { name: 'New email templates' })).toBeVisible();
    await expect(page.getByText('List', { exact: true }).first()).toBeVisible(); // breadcrumb Email Templates > List
  });

  test('TC-EMAIL-002: the list shows the template name, an Edit link and the per-page selector', async ({ page }) => {
    await expect(page.getByText('Template name', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Edit' }).first()).toBeVisible();
    await expect(page.getByText(/Showing \d+ results?/)).toBeVisible();
    const sizes = page.getByRole('combobox').filter({ hasText: /\d+/ }).last();
    for (const n of ['5', '10', '25', '50']) {
      await expect(sizes.locator(`option[value="${n}"]`)).toHaveCount(1);
    }
    // The list has no Search box (seen 2026-12-03).
    await expect(page.getByPlaceholder('Search')).toHaveCount(0);
  });
});

test.describe('Create Email Templates form (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.emailTemplateCreate, page.getByRole('heading', { name: 'Create Email Templates' }).first());
  });

  test('TC-EMAIL-003: the form opens with its fields and buttons', async ({ page }) => {
    await expect(page).toHaveTitle('Create Email Templates' + TITLE_SUFFIX);
    for (const label of ['Assign status', 'Template name', 'Subject', 'Header color', 'Available Placeholders', 'Template content']) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Create', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create & create another' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
  });

  test('TC-EMAIL-004: the Assign status list holds the application statuses and is searchable', async ({ page }) => {
    await page.getByText('Select an option').first().click();
    await expect(page.getByPlaceholder('Start typing to search...')).toBeVisible();
    for (const status of ['Approved For Hire', 'For Initial Screening', 'For Shortlisting', 'Interviewed', 'Not Qualified', 'Onboarded']) {
      await expect(page.getByText(status, { exact: true }).first()).toBeVisible();
    }
    // Close the list without choosing anything.
    await page.getByRole('heading', { name: 'Create Email Templates' }).click();
  });

  test('TC-EMAIL-005: the placeholder table lists three fields with Copy buttons', async ({ page }) => {
    await expect(page.getByText('{{ $position }}').first()).toBeVisible();
    await expect(page.getByText('{{ $applicantName }}').first()).toBeVisible();
    await expect(page.getByText('Pre-employment Data Agreement')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(3);
  });

  test('TC-EMAIL-006: the content editor has a formatting toolbar and a hint', async ({ page }) => {
    await expect(page.getByText('Use {{variable_name}} for dynamic content')).toBeVisible();
    // TODO: the toolbar buttons have no names; count them on the first run (about 23 buttons were seen).
  });

  // Written from the inventory. Each one saves data, sends a message or needs data we do not have. Not executed.
  test.fixme('TC-EMAIL-007: Create with every required field empty shows a message for each', async () => {
    // Click Create with nothing filled. Expect messages for Assign status, Template name, Subject and Template content.
  });

  test.fixme('TC-EMAIL-008: a valid template is created and listed', async () => {
    // Writes data. Use the name "PW TEST" and delete it afterwards.
  });

  test.fixme('TC-EMAIL-009: Create & create another keeps the page open with an empty form', async () => {
    // Writes data.
  });

  test.fixme('TC-EMAIL-010: Cancel leaves the form without creating a template', async () => {
    // Type in the form, click Cancel. By hand the first try froze the browser on a "Leave site?" dialog:
    // handle page.on('dialog') before running this.
  });

  test.fixme('TC-EMAIL-011: a status that already has a template is handled', async () => {
    // Choose "For Shortlisted" (already used) and click Create. Rule to confirm with the team.
  });

  test.fixme('TC-EMAIL-012: placeholders are replaced when the email is sent', async () => {
    // Sends a real email: test application only.
  });

  test.fixme('TC-EMAIL-013: Copy copies the placeholder to the clipboard', async () => {
    // Needs the clipboard permission in the browser context.
  });

  test.fixme('TC-EMAIL-014: header color can be picked and is used in the email', async () => {
    // Needs a sent email.
  });

  test.fixme('TC-EMAIL-015: template content with script or HTML is made safe', async () => {
    // Security case. Needs a save and a preview.
  });

  test.fixme('TC-EMAIL-016: subject and name length limits are handled', async () => {
    // 300 characters in Subject and Template name, then Create.
  });
});
