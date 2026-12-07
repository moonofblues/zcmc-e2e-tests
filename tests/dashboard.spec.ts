import { test, expect } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import { PATHS, TITLE_END, tableRows, numberUnder } from './helpers/admin-modules';

// Admin / Staff Portal: Dashboard and its two analytics pages (/admin/admin-dashboard, /admin/total-hired-page, /admin/application-trend-page). IDs are TC-DASH-*.
// The candidates table shows real applicants' names and emails: these tests never read a row. Read-only.
// Seen by hand on 2026-12-07. Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

test.describe('Dashboard (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.dashboard, page.getByRole('heading', { name: 'Dashboard' }).first());
  });

  test('TC-DASH-001: the Dashboard opens with its navigation cards', async ({ page }) => {
    await expect(page).toHaveTitle('Dashboard' + TITLE_END);
    await expect(page.getByText('Published Post:')).toBeVisible();
    await expect(page.getByText('Analytics & Quick Navigation')).toBeVisible();
    await expect(page.getByRole('link', { name: /Position-Based Hiring Analytics/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Application Trends Summary/ })).toBeVisible();
  });

  test('TC-DASH-002: the four metric cards are shown', async ({ page }) => {
    await expect(page.getByText('Application Metrics Overview')).toBeVisible();
    for (const label of ['New Applications Today', 'Total Applicants', 'Active Job Postings', 'Processed Applications']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByText('Registered active applicants')).toBeVisible();
    await expect(page.getByText('Total active published postings')).toBeVisible();
  });

  test('TC-DASH-003: Active Job Postings matches the Published tab of Job Posts', async ({ page }) => {
    const active = await numberUnder(page, 'Active Job Postings');
    await enterAdminPage(page, PATHS.jobPosts, page.getByRole('heading', { name: 'Job Posts' }).first());
    const published = await page.getByRole('tab', { name: /^Published/ }).innerText();
    expect(Number(/(\d+)\s*$/.exec(published.trim())?.[1])).toBe(active);
  });

  test('TC-DASH-005: the Published Post selector lists the posts and is searchable', async ({ page }) => {
    await page.getByRole('combobox').or(page.getByRole('button', { name: /All Job Posts/ })).first().click(); // TODO: check the accessible name of the selector
    await expect(page.getByText('All Job Posts').first()).toBeVisible();
    await expect(page.getByPlaceholder(/Search job posts/i)).toBeVisible();
  });

  test('TC-DASH-006: the Gender chart can switch to the sexual orientation graph', async ({ page }) => {
    await page.getByRole('switch').first().click();
    for (const entry of ['Heterosexual / Straight', 'Homosexual', 'Gay', 'Lesbian', 'Bisexual', 'Pansexual', 'Asexual', 'Queer', 'Other / Not Listed', 'Prefer not to say']) {
      await expect(page.getByText(entry, { exact: true }).first()).toBeVisible();
    }
    await page.getByRole('switch').first().click();
  });

  test('TC-DASH-007: the Age chart groups applicants in four bands', async ({ page }) => {
    await expect(page.getByText('Age Distribution Chart')).toBeVisible();
    for (const band of ['18-24 Yrs', '25-30 Yrs', '31-40 Yrs', '41-60 Yrs']) {
      await expect(page.getByText(band, { exact: true })).toBeVisible();
    }
  });

  test('TC-DASH-008: the Qualified and Disqualified tabs show their counts', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /^Qualified Candidates \d+/ })).toBeVisible();
    const dis = page.getByRole('tab', { name: /^Disqualified Candidates \d+/ });
    await expect(dis).toBeVisible();
    await dis.click();
    await expect(page.getByText('Disqualified Candidates Overview')).toBeVisible();
  });

  test('TC-DASH-009: the candidates table has five columns and two sort buttons', async ({ page }) => {
    for (const col of ['Full Name', 'Position Applied', 'Screening Status', 'Application Status', 'Date Applied']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(page.locator('thead').getByRole('button', { name: 'Full Name' })).toBeVisible();
    await expect(page.locator('thead').getByRole('button', { name: 'Date Applied' })).toBeVisible();
    await expect(page.getByPlaceholder('Search').first()).toBeVisible();
  });

  // Written from the inventory. Typing a no-match term reads nothing personal, so it can be run.
  test('TC-DASH-010: the candidates table search narrows the rows', async ({ page }) => {
    await page.getByPlaceholder('Search').first().fill('zzzxx');
    await expect(tableRows(page)).toHaveCount(0, { timeout: 15_000 }); // TODO: check the empty state text on the first run
  });

  test('TC-DASH-011: the candidates table page size offers 5, 10 and 25', async ({ page }) => {
    const size = page.getByRole('combobox', { name: 'Per page' }).first();
    await expect(size.locator('option')).toHaveText(['5', '10', '25']);
  });

  test('TC-DASH-012: the row menu offers View, View Documents and Send SMS', async ({ page }) => {
    await page.getByRole('button', { name: 'Actions' }).first().click();
    for (const item of ['View', 'View Documents', 'Send SMS']) {
      await expect(page.getByRole('button', { name: item, exact: true }).first()).toBeVisible();
    }
    await page.mouse.click(5, 5);
  });

  test('TC-DASH-014: Manage Applications and Manage Disqualified buttons are shown', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Manage Applications' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Manage Disqualified' })).toBeVisible();
    // Not clicked: they run a page action whose result is unknown (TC-DASH-015).
  });

  // Written from the inventory. Real applicants or an unknown result. Not executed.
  test.fixme('TC-DASH-004: Total Applicants matches the number of users', async () => {
    // Question for the team first: the card showed 8 and the Users list 14 on 2026-12-07.
  });

  test.fixme('TC-DASH-013: Send SMS from the Dashboard opens a dialog and Cancel sends nothing', async () => {
    // Needs a test applicant of ours. Open the dialog and press Cancel.
  });

  test('TC-DASH-015: Manage Applications and Manage Disqualified open the HR Applications list in a new tab', async ({ page }) => {
    for (const name of ['Manage Applications', 'Manage Disqualified']) {
      const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name }).click()]);
      await expect(popup).toHaveURL(/\/admin\/applications/);
      await popup.close();
    }
  });

  // Suspected defect: the new tab showed /admin/applications with no filter. Retest by hand.
  test('TC-DASH-021: Manage Disqualified opens the Not Qualified view', async ({ page }) => {
    test.fail(true, 'Suspected defect: the new tab opens the plain HR Applications list (retest by hand)');
    const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Manage Disqualified' }).click()]);
    await expect(popup.getByRole('tab', { name: /^Not Qualified/ })).toHaveAttribute('aria-selected', 'true');
    await popup.close();
  });
});

test.describe('Position-Based Hiring Analytics (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.hiredAnalytics, page.getByRole('heading', { name: 'Position-Based Hiring Analytics' }).first());
  });

  test('TC-DASH-016: the page opens with its filter and KPI cards', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Back to Dashboard' })).toBeVisible();
    await expect(page.getByText('Filter by Published JobPosts')).toBeVisible();
    await expect(page.getByText('Recruitment Status Overview')).toBeVisible();
    for (const status of ['Withdrawn', 'Pending', 'Not Qualified', 'Hired', 'For Initial Screening']) {
      await expect(page.getByText(status, { exact: true }).first()).toBeVisible();
    }
    for (const link of ['View All Applications', 'View Processed', 'View Declined', 'View Pending']) {
      await expect(page.getByRole('link', { name: link })).toBeVisible();
    }
  });

  test('TC-DASH-017: the applicant funnel table has an employment type filter', async ({ page }) => {
    await expect(page.getByText('Job Postings & Applicant Funnel')).toBeVisible();
    await expect(page.getByPlaceholder('Search').first()).toBeVisible();
    await page.getByRole('button', { name: 'Filter' }).first().click();
    const type = page.locator('select').filter({ has: page.locator('option', { hasText: 'Permanent Full-time' }) }).first();
    await expect(type.locator('option')).toHaveText(['All', 'Permanent Full-time', 'Temporary', 'Job Order']);
  });
});

test.describe('Application Trends (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.trends, page.getByRole('heading', { name: 'Application Trends Analysis' }).first());
  });

  test('TC-DASH-018: the page opens with its filters and breakdown table', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Back to Dashboard' })).toBeVisible();
    await expect(page.getByText('Select Position')).toBeVisible();
    await expect(page.getByText('From Date')).toBeVisible();
    await expect(page.getByText('To Date')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Clear Filter' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply Filter' })).toBeVisible();
    await expect(page.getByText('Position Trends Breakdown')).toBeVisible();
    for (const col of ['Position Title', 'Vacancies', 'Applications', 'Place of Assignment', 'Employment Type', 'Published / Closing Date']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
  });

  // Defect seen 2026-12-07 on every load: an error toast and an empty chart.
  test('TC-DASH-019: the page loads without an error and shows its chart', async ({ page }) => {
    test.fail(true, 'Open defect: the toast "An error occurred. Please try again later." shows and the chart stays empty');
    await expect(page.getByText('An error occurred')).toBeHidden({ timeout: 8_000 });
    await expect(page.locator('main canvas, main .apexcharts-canvas').first()).toBeVisible();
  });

  test.fixme('TC-DASH-020: the date filter on Application Trends narrows the data', async () => {
    // Set From and To dates, Apply Filter, then Clear Filter. Blocked by TC-DASH-019 until the page loads without an error.
  });
});
