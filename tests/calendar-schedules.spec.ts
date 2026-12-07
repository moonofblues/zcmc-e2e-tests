import { test, expect, type Page } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { ADMIN_PATHS, TITLE_SUFFIX, enterAdminPage } from './helpers/admin-pages';

// Admin / Staff Portal: Calendar Schedules (/admin/calendar-schedules). IDs are TC-CAL-*. Read-only.
// Seen by hand on 2026-12-03. Nothing here presses Confirm & Schedule Interview.
// Needs the saved admin login (ADMIN_STORAGE_STATE).
// The calendar looks like FullCalendar; the day-cell selector ([data-date]) is a TODO to confirm on the first run.

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const dialogTitle = (page: Page) => page.getByText('Schedule Applicant Interview', { exact: true });

async function openScheduleDialog(page: Page) {
  await page.getByRole('button', { name: 'Set Interview Schedule' }).click();
  // The dialog can take several seconds to appear: wait, do not click twice.
  await expect(dialogTitle(page)).toBeVisible({ timeout: 15_000 });
}

test.describe('Calendar Schedules (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, ADMIN_PATHS.calendar, page.getByRole('heading', { name: 'Calendar Schedules' }).first());
  });

  test('TC-CAL-001: the page opens with title, heading and the Set Interview Schedule button', async ({ page }) => {
    await expect(page).toHaveTitle('Calendar Schedules' + TITLE_SUFFIX);
    await expect(page.getByText('Coordinate and manage interview schedules, applicant timelines, and HRMPSB panels')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Set Interview Schedule' })).toBeVisible();
  });

  test('TC-CAL-002: three summary cards show Today, Upcoming Pipeline and Total Recorded', async ({ page }) => {
    for (const label of ["Today's Interviews", 'Upcoming Pipeline', 'Total Recorded']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test('TC-CAL-003: the Today Interview Schedule table has its columns, search and per-page selector', async ({ page }) => {
    await expect(page.getByText('Today Interview Schedule')).toBeVisible();
    for (const col of ['Vacant Position', 'Applicant Name', 'Venue', 'Time', 'Live Countdown', 'Remarks', 'Schedule Status']) {
      await expect(page.getByText(col, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search').first()).toBeVisible();
    const sizes = page.getByRole('combobox').filter({ hasText: /\d+/ }).first();
    for (const n of ['5', '10', '25', '50']) {
      await expect(sizes.locator(`option[value="${n}"]`)).toHaveCount(1);
    }
  });

  test('TC-CAL-004: with no interview today the table shows an empty state', async ({ page }) => {
    const empty = page.getByText('No calendar schedules');
    test.skip(!(await empty.isVisible()), 'An interview is set for today');
    await expect(empty).toBeVisible();
  });

  test('TC-CAL-005: the calendar has Month, Week, Day and Agenda views', async ({ page }) => {
    await page.getByRole('button', { name: 'Month view' }).scrollIntoViewIfNeeded();
    await expect(page.getByText('Interview Calendar Grid')).toBeVisible();
    const month = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
    await expect(page.getByText(month, { exact: true }).first()).toBeVisible();
    for (const view of ['Week view', 'Day view', 'Agenda view', 'Month view']) {
      await page.getByRole('button', { name: view }).click();
      await expect(page.getByRole('button', { name: view })).toBeVisible();
    }
    // The title of each view (Week: "Nov 29 - Dec 5, 2026", Day: "December 3, 2026") moves with the date, so it is not matched exactly.
  });

  test('TC-CAL-006: Previous, Next and Today move the calendar', async ({ page }) => {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const here = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    await page.getByRole('button', { name: 'Previous month' }).click();
    await expect(page.getByText(prev, { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Next month' }).click();
    await expect(page.getByText(here, { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Previous month' }).click();
    await page.getByRole('button', { name: 'This month' }).click();
    await expect(page.getByText(here, { exact: true }).first()).toBeVisible();
  });

  test('TC-CAL-007: the Agenda view with no events shows an empty message', async ({ page }) => {
    await page.getByRole('button', { name: 'Agenda view' }).click();
    const empty = page.getByText('No events to display');
    test.skip(!(await empty.isVisible()), 'An event exists in the shown week');
    await expect(empty).toBeVisible();
  });

  test('TC-CAL-008: the Week and Day views show an all-day row and hourly slots', async ({ page }) => {
    for (const view of ['Week view', 'Day view']) {
      await page.getByRole('button', { name: view }).click();
      await expect(page.getByText('all-day')).toBeVisible();
      await expect(page.getByText('12am', { exact: true }).first()).toBeVisible();
    }
  });

  test('TC-CAL-009: Set Interview Schedule opens a dialog with two sections and its default values', async ({ page }) => {
    await openScheduleDialog(page);
    await expect(page.getByText('1. Candidate Selection')).toBeVisible();
    await expect(page.getByText('2. Interview Logistics')).toBeVisible();
    for (const label of ['Position Applied', 'Applicants', 'Interview Date', 'Interview Time', 'HRMPSB Interviewers', 'Interview Venue / Meeting Room']) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
    await expect(page.getByText('Instructions / Remarks for Applicant')).toBeVisible();
    await expect(page.getByText('HR Conference Room, 2nd Floor Admin Building')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirm & Schedule Interview' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialogTitle(page)).toBeHidden();
  });

  test('TC-CAL-010: Applicants stays disabled until a position is chosen', async ({ page }) => {
    await openScheduleDialog(page);
    await expect(page.getByText('Choose a position first')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('TC-CAL-011: the Position Applied list is searchable and shows eligible candidate counts', async ({ page }) => {
    await openScheduleDialog(page);
    await page.getByText('Select a position to filter applicants').click();
    await expect(page.getByPlaceholder('Start typing to search...')).toBeVisible();
    await expect(page.getByText(/\(\d+ eligible candidates?\)/).first()).toBeVisible();
    // Close the list by clicking the dialog title (Escape would close the whole dialog, see TC-CAL-016).
    await dialogTitle(page).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('TC-CAL-012: choosing a position enables a required multi-select of applicants', async ({ page }) => {
    await openScheduleDialog(page);
    await page.getByText('Select a position to filter applicants').click();
    const option = page.getByText(/\([1-9]\d* eligible candidates?\)/).first();
    test.skip(!(await option.isVisible()), 'No position has an eligible candidate');
    await option.click();
    await expect(page.getByText('Select one or more candidates...')).toBeVisible();
    // The dialog is cancelled, nothing is submitted. Applicants' names are never read.
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('TC-CAL-013: the HRMPSB Interviewers list is searchable and shows name and position', async ({ page }) => {
    await openScheduleDialog(page);
    await page.getByText('Select one or more interview panel members...').click();
    await expect(page.getByPlaceholder('Start typing to search...').last()).toBeVisible();
    await expect(page.getByText(/ — /).first()).toBeVisible();
    await dialogTitle(page).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('TC-CAL-014: Cancel closes the dialog and creates nothing', async ({ page }) => {
    const before = await page.getByText('Total Recorded', { exact: true }).locator('xpath=..').innerText();
    await openScheduleDialog(page);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialogTitle(page)).toBeHidden();
    await page.reload();
    const after = await page.getByText('Total Recorded', { exact: true }).locator('xpath=..').innerText();
    expect(after).toBe(before);
  });

  test.fixme('TC-CAL-015: the X button closes the dialog and creates nothing', async () => {
    // Open the dialog, click the Close (X) button, expect the dialog to close. Not tried by hand yet.
  });

  // Defect seen 2026-12-03: Escape with a dropdown open closes the whole dialog. test.fail until fixed.
  test('TC-CAL-016: pressing Escape with a dropdown open closes only the dropdown', async ({ page }) => {
    test.fail(true, 'Open defect: Escape closes the whole dialog and the entries are lost');
    await openScheduleDialog(page);
    await page.getByText('Select one or more interview panel members...').click();
    await page.keyboard.press('Escape');
    await expect(dialogTitle(page)).toBeVisible();
  });

  test('TC-CAL-017: clicking a date on the calendar opens the dialog for that day', async ({ page }) => {
    const now = new Date();
    const day = new Date(now.getFullYear(), now.getMonth(), 20);
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-20`;
    await page.getByRole('button', { name: 'Month view' }).click();
    // TODO: confirm the day-cell selector on the first run (FullCalendar uses data-date).
    await page.locator(`[data-date="${iso}"]`).first().click({ position: { x: 20, y: 40 } });
    const label = day.toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    await expect(page.getByText(`Schedule Interview for ${label}`)).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('TC-CAL-018: clicking a date in the past still opens the scheduling dialog (rule to confirm)', async ({ page }) => {
    const now = new Date();
    const past = new Date(now.getFullYear(), now.getMonth() - 1, 12);
    const iso = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}-12`;
    await page.getByRole('button', { name: 'Previous month' }).click();
    // TODO: confirm the day-cell selector on the first run.
    await page.locator(`[data-date="${iso}"]`).first().click({ position: { x: 20, y: 40 } });
    const label = past.toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    await expect(page.getByText(`Schedule Interview for ${label}`)).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  // The cases below save, send a message or need data we do not have. Written, not executed.
  test.fixme('TC-CAL-019: submitting with a past date is rejected', async () => {
    // Needs a test application. Open the dialog from a past date, fill the required fields, click Confirm & Schedule Interview.
    // Expect a validation message and no event created. Rule to confirm with the team.
  });

  test.fixme('TC-CAL-020: submitting with every required field empty shows a message for each', async () => {
    // Open the dialog, clear the Venue, click Confirm & Schedule Interview.
    // Expect messages for Position Applied, Applicants, HRMPSB Interviewers and Venue; nothing created.
  });

  test.fixme('TC-CAL-021: a valid schedule is created and appears everywhere', async () => {
    // Writes data and may send a message: only with a "PW TEST" application (see TODO.md item 6).
  });

  test.fixme('TC-CAL-022: two applicants can be scheduled in one submit', async () => {
    // Needs a position with two eligible test candidates.
  });

  test.fixme('TC-CAL-023: the same interviewer cannot be booked at the same time twice', async () => {
    // Needs two test applications. Rule to confirm with the team.
  });

  test.fixme('TC-CAL-024: Interview Time accepts boundary values', async () => {
    // 12:00 AM, 11:59 PM and a time already past today. Rule to confirm.
  });

  test.fixme('TC-CAL-025: the Remarks box accepts long text and special characters', async () => {
    // 1000 characters and <b>&"' symbols; needs a submit on a test application.
  });

  // Seen 2026-12-03: Total Recorded showed 3 but no event was found from September to December 2026.
  test.fixme('TC-CAL-026: Total Recorded matches the events that can be found on the calendar', async () => {
    // Ask the team what Total Recorded counts before automating it.
  });

  test.fixme('TC-CAL-027: clicking an existing event shows its details', async () => {
    // Needs a scheduled test interview.
  });

  test.fixme('TC-CAL-028: the Today table search filters by position and applicant', async () => {
    // Needs an interview set for today.
  });

  test.fixme('TC-CAL-029: Live Countdown and Schedule Status update during the day', async () => {
    // Needs an interview later today.
  });
});
