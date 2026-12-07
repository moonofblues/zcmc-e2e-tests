import { test, expect, type Page } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import { PATHS, TITLE_END, dialog, cancelDialog, tableRows } from './helpers/admin-modules';

// Admin / Staff Portal: Settings (/admin/settings). IDs are TC-SET-*. Read-only: dialogs are opened and cancelled.
// Never press Save Settings, Create, Create & create another, Save changes or Delete. Never read the account name, email or a signatory's name.
// Seen by hand on 2026-12-07. Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const TABS = ['Profile Settings', 'Two-Factor Authentication', 'Sidebar Theme', 'File Types', 'Statuses', 'Selection Templates', 'Signatories'];

const openTab = (page: Page, name: string) => page.getByRole('tab', { name }).click();

test.describe('Settings (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.settings, page.getByRole('heading', { name: 'Settings' }).first());
  });

  test('TC-SET-001: Settings opens with seven tabs and a Save Settings button', async ({ page }) => {
    await expect(page).toHaveTitle('Settings' + TITLE_END);
    await expect(page.getByRole('button', { name: 'Save Settings' })).toBeVisible();
    for (const name of TABS) {
      await expect(page.getByRole('tab', { name })).toBeVisible();
    }
  });

  test('TC-SET-002: Profile Settings shows the account fields and a Change Password switch', async ({ page }) => {
    await expect(page.getByText('Profile Information')).toBeVisible();
    await expect(page.getByText('Update your account name, email, and password.')).toBeVisible();
    await expect(page.getByLabel(/^Name/)).toBeVisible();
    await expect(page.getByLabel(/^Email/)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Change Password' })).toBeVisible();
  });

  test('TC-SET-003: ticking Change Password shows the password fields', async ({ page }) => {
    const box = page.getByRole('checkbox', { name: 'Change Password' });
    await box.check();
    await expect(page.getByLabel(/^Current Password/)).toBeVisible();
    await expect(page.getByLabel(/^New Password/)).toBeVisible();
    await expect(page.getByLabel(/^Confirm Password/)).toBeVisible();
    await box.uncheck();
    await expect(page.getByLabel(/^Current Password/)).toBeHidden();
    // Nothing is typed and Save Settings is never pressed.
  });

  test('TC-SET-004: the Two-Factor tab offers to set up Google Authenticator', async ({ page }) => {
    await openTab(page, 'Two-Factor Authentication');
    await expect(page.getByText('Google Authenticator (TOTP 2FA)')).toBeVisible();
    await expect(page.getByText('Disabled', { exact: true })).toBeVisible();
    // Never clicked: it starts the 2FA enrolment.
    await expect(page.getByRole('button', { name: /Set Up Google Authenticator/ })).toBeVisible();
  });

  test('TC-SET-005: Sidebar Theme offers seven color presets', async ({ page }) => {
    await openTab(page, 'Sidebar Theme');
    await expect(page.getByText('Sidebar Color Palette')).toBeVisible();
    const preset = page.getByRole('combobox', { name: /Color Palette Preset/ });
    await expect(preset.locator('option')).toContainText([
      'Select an option', 'Navy & Amber Accent (Default)', 'Midnight Blue & Forest Green', 'Emerald Dark',
      'Royal Purple & Lavender', 'Charcoal & Crimson', 'Teal Breeze', 'Custom Colors',
    ]);
  });

  test('TC-SET-006: Sidebar Theme has six required color fields', async ({ page }) => {
    await openTab(page, 'Sidebar Theme');
    for (const label of ['Sidebar Background', 'Hover & Active Item BG', 'Accent & Header Color', 'Item Text Color', 'Badge Background', 'Badge Text Color']) {
      await expect(page.getByRole('textbox', { name: new RegExp(`^${label}`) })).toBeVisible();
    }
  });

  test('TC-SET-008: File Types lists the document types with Edit and Delete', async ({ page }) => {
    await openTab(page, 'File Types');
    await expect(page.getByText('File Types Table')).toBeVisible();
    await expect(page.getByRole('button', { name: 'New file types' })).toBeVisible();
    for (const type of ['Personal Data Sheet', 'Application Letter', 'Work Experience Sheet', 'Diploma']) {
      await expect(page.getByText(type, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Edit', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete', exact: true }).first()).toBeVisible();
  });

  test('TC-SET-009: New file types opens a dialog and Cancel adds nothing', async ({ page }) => {
    await openTab(page, 'File Types');
    const before = await tableRows(page).count();
    await page.getByRole('button', { name: 'New file types' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Create File Type' })).toBeVisible();
    await expect(dialog(page).getByLabel(/New file type/)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Create', exact: true })).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Create & create another' })).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
  });

  test('TC-SET-010: Statuses lists the pipeline statuses with a Default column', async ({ page }) => {
    await openTab(page, 'Statuses');
    await expect(page.getByText('Statuses Table')).toBeVisible();
    await expect(page.getByRole('button', { name: 'New statuses' })).toBeVisible();
    await expect(page.getByPlaceholder('Search').first()).toBeVisible();
    for (const col of ['Status', 'Default']) {
      await expect(page.getByText(col, { exact: true }).first()).toBeVisible();
    }
    for (const status of ['Pending', 'For Initial Screening', 'For Shortlisting', 'Shortlisted', 'For Interview', 'Interviewed']) {
      await expect(page.getByText(status, { exact: true }).first()).toBeVisible();
    }
  });

  test('TC-SET-011: New statuses opens a dialog with its fields and Cancel adds nothing', async ({ page }) => {
    await openTab(page, 'Statuses');
    await page.getByRole('button', { name: 'New statuses' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Create Status' })).toBeVisible();
    for (const label of [/New status/, /Is default/, /Is invulnerable/, /Is declined/, /Color status/, /Email Template/, /SMS Template/]) {
      await expect(dialog(page).getByText(label).first()).toBeVisible();
    }
    await cancelDialog(page);
  });

  test('TC-SET-012: Selection Templates lists the dropdown values with search, filter and columns', async ({ page }) => {
    await openTab(page, 'Selection Templates');
    await expect(page.getByRole('button', { name: 'Add Selection Template' })).toBeVisible();
    await expect(page.getByPlaceholder('Search').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filter' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Column manager' }).first()).toBeVisible();
    await expect(page.locator('thead').getByText('Type', { exact: true }).first()).toBeVisible();
    await expect(page.locator('thead').getByText('Content', { exact: true }).first()).toBeVisible();
  });

  test('TC-SET-013: Add Selection Template opens a dialog and Cancel adds nothing', async ({ page }) => {
    await openTab(page, 'Selection Templates');
    await page.getByRole('button', { name: 'Add Selection Template' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Create Selection Template' })).toBeVisible();
    await expect(dialog(page).getByText(/^Type/).first()).toBeVisible();
    await expect(dialog(page).getByText(/^Content/).first()).toBeVisible();
    await cancelDialog(page);
  });

  test('TC-SET-014: Signatories lists the signatories with an Edit button', async ({ page }) => {
    await openTab(page, 'Signatories');
    await expect(page.getByText('Signatories Table')).toBeVisible();
    for (const col of ['Signatory type', 'Name', 'Position', 'Area']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Edit', exact: true }).first()).toBeVisible();
  });

  // Seen 2026-12-07: two RDR rows with identical name, position and area. Only counts rows, never reads a name.
  test('TC-SET-015: each signatory type is listed once', async ({ page }) => {
    test.fail(true, 'Open defect: two RDR rows are listed (confirm whether two RDR signatories are intended)');
    await openTab(page, 'Signatories');
    await expect(page.getByRole('row').filter({ hasText: /^RDR/ })).toHaveCount(1);
  });

  test('TC-SET-016: Edit Signatory opens a dialog and Cancel changes nothing', async ({ page }) => {
    await openTab(page, 'Signatories');
    await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
    await expect(dialog(page).getByRole('heading', { name: /^Edit Signatory for/ })).toBeVisible();
    for (const label of [/Full name/, /Position/, /Email/, /Phone/, /Office/]) {
      await expect(dialog(page).getByText(label).first()).toBeVisible();
    }
    await expect(dialog(page).getByRole('button', { name: 'Save changes' })).toBeVisible();
    await cancelDialog(page);
  });
});

test.describe('Written from the inventory, not executed', () => {
  test.fixme('TC-SET-007: choosing another preset recolors the fields and the sidebar', async () => {
    // Saves a setting for every user (Save Settings). Use a test environment.
  });

  test.fixme('TC-SET-017: Save Settings stores the profile and theme', async () => {
    // Saves data.
  });

  test.fixme('TC-SET-018: Create File Type with an empty field shows a message', async () => {
    // Needs a Create click.
  });

  test.fixme('TC-SET-019: a new file type or status is created and listed', async () => {
    // Writes data used across the system. "PW TEST" rows only; delete them afterwards.
  });

  test.fixme('TC-SET-020: Delete on a file type or status asks for confirmation and Cancel keeps it', async () => {
    // Needs a "PW TEST" row of ours.
  });

  test.fixme('TC-SET-021: confirming Delete on a file type, status or template removes it', async () => {
    // Deletes data. "PW TEST" row only.
  });
});
