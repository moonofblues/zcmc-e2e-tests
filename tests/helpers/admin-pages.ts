import { expect, type Locator, type Page } from '@playwright/test';
import { enterModule } from './application-flow';

// Helpers for the other Admin / Staff Portal pages (calendar, templates, action logs, reports).
// They reuse enterModule from application-flow.ts: the saved login must be switched to the Admin Dashboard module.

export const ADMIN_PATHS = {
  calendar: '/admin/calendar-schedules',
  emailTemplates: '/admin/email-templates',
  emailTemplateCreate: '/admin/email-templates/create',
  smsTemplates: '/admin/sms-templates',
  smsTemplateCreate: '/admin/sms-templates/create',
  actionLogs: '/admin/action-logs-page',
  generateReport: '/admin/generate-report',
  applications: '/admin/applications',
} as const;

export function enterAdminPage(page: Page, path: string, marker: Locator): Promise<void> {
  return enterModule(page, 'Admin Dashboard', path, marker);
}

// The page title of every admin page ends with this.
export const TITLE_SUFFIX = ' - ZCMC Recruitment Portal';

// Opens the first row's Actions menu on /admin/applications and clicks View.
// Never reads a name, email or phone number. Returns false when the list has no row.
export async function openFirstApplication(page: Page): Promise<boolean> {
  const actions = page.getByRole('button', { name: 'Actions' }).first();
  if (!(await actions.isVisible().catch(() => false))) return false;
  await actions.click();
  await page.getByRole('link', { name: 'View', exact: true }).first().click();
  await expect(page).toHaveURL(/\/admin\/applications\/\d+$/, { timeout: 20_000 });
  return true;
}

// The count shown in a tab name such as "Education 3". Returns -1 when the tab is not found.
export async function tabCount(page: Page, label: string): Promise<number> {
  const tab = page.getByRole('tab', { name: new RegExp(`^${label}`) }).first();
  if (!(await tab.isVisible().catch(() => false))) return -1;
  const text = await tab.innerText();
  return Number(/(\d+)\s*$/.exec(text.trim())?.[1] ?? 0);
}
