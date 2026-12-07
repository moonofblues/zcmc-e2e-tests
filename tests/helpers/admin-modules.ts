import { expect, type Locator, type Page } from '@playwright/test';

// Helpers for the account, exam, dashboard and settings pages of the Admin / Staff Portal (files 14 to 21).
// They sit on top of enterAdminPage (admin-pages.ts). Nothing here presses Submit, Confirm, Save, Send or Generate.

export const PATHS = {
  exams: '/admin/exam-templates',
  examCreate: '/admin/exams/create',
  examinees: '/admin/exam-examinees',
  users: '/admin/users-list',
  hrmpsb: '/admin/h-r-m-p-s-b-s',
  admins: '/admin/users',
  adminCreate: '/admin/users/create',
  dashboard: '/admin/admin-dashboard',
  hiredAnalytics: '/admin/total-hired-page',
  trends: '/admin/application-trend-page',
  settings: '/admin/settings',
  jobPosts: '/admin/job-posts',
  emailTemplates: '/admin/email-templates',
  applications: '/admin/applications',
} as const;

export const TITLE_END = ' - ZCMC Recruitment Portal';

export const tableRows = (page: Page): Locator => page.locator('tbody tr');

export const dialog = (page: Page): Locator => page.getByRole('dialog');

// Closes an open dialog with its Cancel button (never Escape: Escape can close a parent dialog).
export async function cancelDialog(page: Page): Promise<void> {
  await dialog(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog(page)).toBeHidden();
}

// "Showing 1 to 10 of 14 results" or "Showing 1 result".
export const resultsFooter = (page: Page): Locator => page.getByText(/^Showing \d+( to \d+ of \d+ results| result)$/).first();

export async function searchFor(page: Page, text: string): Promise<void> {
  const box = page.getByPlaceholder('Search').first();
  await box.fill(text);
  await expect(page).toHaveURL(/search=/, { timeout: 15_000 });
}

// The grey "Active filters" strip with the chip and its remove button.
export const activeFilters = (page: Page): Locator => page.getByText('Active filters');

export async function removeFirstFilterChip(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Remove filter' }).first().click();
}

export async function openFilterPanel(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Filter' }).first().click();
  await expect(page.getByRole('heading', { name: 'Filters' })).toBeVisible();
}

export async function openColumnManager(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Column manager' }).click();
  await expect(page.getByRole('heading', { name: 'Columns' })).toBeVisible();
}

// Row checkboxes are named "Select/deselect item <record id> for bulk actions." The select-all box does not match.
export const rowCheckboxes = (page: Page): Locator => page.getByRole('checkbox', { name: /^Select\/deselect item \d+/ });

// Option labels of a native select.
export async function optionLabels(select: Locator): Promise<string[]> {
  return select.locator('option').allInnerTexts();
}

// Reads a number shown under a stat label (for example "Total Applicants" and its figure). Returns -1 when missing.
export async function numberUnder(page: Page, label: string): Promise<number> {
  const text = await page.getByText(label, { exact: true }).first().locator('xpath=following::*[normalize-space(text())!=""][1]').innerText().catch(() => '');
  const n = /\d+/.exec(text);
  return n ? Number(n[0]) : -1;
}
