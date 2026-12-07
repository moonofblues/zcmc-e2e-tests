import { test, expect } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { ADMIN_PATHS, TITLE_SUFFIX, enterAdminPage } from './helpers/admin-pages';

// Admin / Staff Portal: Sms Templates (/admin/sms-templates and /create). IDs are TC-SMS-*. Read-only.
// Seen by hand on 2026-12-03: the list was empty. Nothing here presses Create. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

test.describe('Sms Templates list (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.smsTemplates, page.getByRole('heading', { name: 'Sms Templates' }).first());
  });

  test('TC-SMS-001: the list opens with heading, columns and the New button', async ({ page }) => {
    await expect(page).toHaveTitle('Sms Templates' + TITLE_SUFFIX);
    await expect(page.getByRole('link', { name: 'New sms templates' }).or(page.getByRole('button', { name: 'New sms templates' }))).toBeVisible();
    await expect(page.getByPlaceholder('Search')).toBeVisible();
    for (const col of ['Template Name', 'Assigned Statuses', 'Created At']) {
      await expect(page.getByText(col, { exact: true })).toBeVisible();
    }
  });

  test('TC-SMS-002: with no templates the list shows an empty state', async ({ page }) => {
    const empty = page.getByText('No SMS Templates Found');
    test.skip(!(await empty.isVisible()), 'At least one SMS template exists');
    await expect(empty).toBeVisible();
    await expect(page.getByText('Create a new SMS template to automate SMS notifications on status changes.')).toBeVisible();
  });
});

test.describe('Create Sms Templates form (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.smsTemplateCreate, page.getByRole('heading', { name: 'Create Sms Templates' }).first());
  });

  test('TC-SMS-003: the form opens with its fields and two placeholders', async ({ page }) => {
    await expect(page).toHaveTitle('Create Sms Templates' + TITLE_SUFFIX);
    for (const label of ['Assign status', 'Template name', 'Available Placeholders', 'SMS Content']) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
    await expect(page.getByText('{{ $position }}').first()).toBeVisible();
    await expect(page.getByText('{{ $applicantName }}').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Create', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create & create another' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
  });

  // Defect seen 2026-12-03: the email form says "Assign status*", the SMS form has no asterisk. test.fail until decided.
  test('TC-SMS-004: Assign status is marked as required like on the email form', async ({ page }) => {
    test.fail(true, 'Open defect: no required mark on Assign status (confirm whether it is optional)');
    await expect(page.getByText('Assign status*').first()).toBeVisible();
  });

  // Seen 2026-12-03: no character counter next to SMS Content. test.fail until confirmed.
  test('TC-SMS-005: the SMS content box shows a character counter', async ({ page }) => {
    test.fail(true, 'Open defect: no character counter (confirm whether one is wanted)');
    await page.getByRole('textbox', { name: /SMS Content/ }).fill('Test message');
    await expect(page.getByText(/\d+\s*(\/\s*160|characters?)/i)).toBeVisible();
  });

  // Written from the inventory. Each one saves data, sends an SMS or needs data we do not have. Not executed.
  test.fixme('TC-SMS-006: create with required fields empty shows messages', async () => {
    // Click Create with nothing filled. Expect messages for Template name and SMS Content.
  });

  test.fixme('TC-SMS-007: a valid SMS template is created and listed', async () => {
    // Writes data. Use the name "PW TEST" and delete it afterwards.
  });

  test.fixme('TC-SMS-008: SMS content boundary: 160, 161 and very long messages', async () => {
    // Needs a save to see the limit.
  });

  test.fixme('TC-SMS-009: emoji and non-Latin characters are handled', async () => {
    // Needs a save.
  });

  test.fixme('TC-SMS-010: search and sort work once templates exist', async () => {
    // Needs at least two templates.
  });

  test.fixme('TC-SMS-011: a placeholder is replaced when the SMS is sent', async () => {
    // Sends a real SMS: test application only.
  });

  test.fixme('TC-SMS-012: Cancel leaves the form without creating a template', async () => {
    // Handle the "Leave site?" dialog with page.on('dialog') before running this.
  });
});
