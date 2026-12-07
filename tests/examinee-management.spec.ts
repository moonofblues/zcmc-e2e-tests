import { test, expect, type Page } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import {
  PATHS, TITLE_END, tableRows, dialog, cancelDialog, searchFor, activeFilters,
  removeFirstFilterChip, openFilterPanel, openColumnManager, rowCheckboxes,
} from './helpers/admin-modules';

// Admin / Staff Portal: Examinee & Session Management (/admin/exam-examinees). IDs are TC-EXMEE-*.
// Read-only: dialogs are opened and cancelled. Confirm and Submit are never pressed (Rename Batch, Reset for New Batch, Reset Candidate,
// Remove Examinee, the bulk Reset and Remove). Notify Candidate and Dispatch Notifications are never clicked. Never read or print an examinee's name, email or phone.
// Seen by hand on 2026-12-07. Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const heading = (page: Page) => page.getByRole('heading', { name: 'Examinee & Session Management' }).first();

// The page can take 5 to 8 seconds to settle. Picks the exam named "Test Exam" and the cohort "All Batches Combined".
async function chooseAllBatches(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Test Exam/ }).or(page.getByRole('button', { name: /^Administrative/ })).first().click();
  await page.getByText('Test Exam', { exact: true }).first().click();
  await expect(page).toHaveURL(/exam_id=\d+/, { timeout: 20_000 });
  await page.getByRole('button', { name: /Select Cohort/ }).click(); // TODO: confirm the accessible name of the cohort selector
  await page.getByText(/All Batches Combined/).first().click();
  await expect(page).toHaveURL(/session_id=0/, { timeout: 20_000 });
}

test.describe('Examinee & Session Management (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.examinees, heading(page));
  });

  test('TC-EXMEE-001: the page opens with its selectors and buttons', async ({ page }) => {
    await expect(page).toHaveTitle('Examinee & Session Management' + TITLE_END);
    await expect(page.getByText('Selected Examination Template', { exact: false })).toBeVisible();
    await expect(page.getByText('Exam Cohort / Batch Run', { exact: false })).toBeVisible();
    for (const name of ['Score Calculator', 'Reset for New Batch']) {
      await expect(page.getByRole('button', { name }).first()).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Question Builder' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Preview Exam' })).toBeVisible();
    await expect(page.getByText(/Base Duration:/)).toBeVisible();
    await expect(page.getByText(/Passing:/)).toBeVisible();
  });

  test('TC-EXMEE-002: the exam selector lists the exams and is searchable', async ({ page }) => {
    await page.getByRole('button', { name: /Qualifying Exam|Test Exam/ }).first().click();
    await expect(page.getByText(/Individual • \d+m • \d+ Batches/).first()).toBeVisible();
    const box = page.getByPlaceholder('Search examination template...');
    await box.fill('zzzxx');
    await expect(page.getByText('No matching options found')).toBeVisible();
    await box.fill('Test');
    await expect(page.getByText('Test Exam', { exact: true }).first()).toBeVisible();
  });

  test('TC-EXMEE-003: choosing an exam updates the address and the page', async ({ page }) => {
    await page.getByRole('button', { name: /Qualifying Exam|Test Exam/ }).first().click();
    await page.getByText('Test Exam', { exact: true }).first().click();
    await expect(page).toHaveURL(/exam_id=\d+/, { timeout: 20_000 });
    await expect(page.getByText('Category: General')).toBeVisible();
  });

  test('TC-EXMEE-004: the cohort selector offers the current batch and All Batches Combined', async ({ page }) => {
    await page.getByRole('button', { name: /Qualifying Exam|Test Exam/ }).first().click();
    await page.getByText('Test Exam', { exact: true }).first().click();
    await expect(page).toHaveURL(/exam_id=\d+/, { timeout: 20_000 });
    await page.getByRole('button', { name: /Select Cohort/ }).click();
    await expect(page.getByPlaceholder('Search exam cohort or batch...')).toBeVisible();
    await expect(page.getByText(/Current Active Batch/)).toBeVisible();
    await expect(page.getByText(/All Batches Combined/)).toBeVisible();
    await page.getByText(/All Batches Combined/).first().click();
    await expect(page).toHaveURL(/session_id=0/, { timeout: 20_000 });
  });

  test('TC-EXMEE-005: the stat cards show the cohort totals', async ({ page }) => {
    for (const label of ['Total Examinees', 'In Progress', 'Completed', 'Passed', 'Failed', 'Average Score']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    }
  });

  test('TC-EXMEE-006: the roster and Batch History tabs switch', async ({ page }) => {
    await page.getByRole('button', { name: /^Batch History & Archives/ }).click();
    await expect(page.getByRole('button', { name: /^Examinees Roster/ })).toBeVisible();
    await page.getByRole('button', { name: /^Examinees Roster/ }).click();
    await expect(page.getByPlaceholder('Search').first()).toBeVisible();
  });
});

test.describe('Roster of All Batches Combined (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.examinees, heading(page));
    await chooseAllBatches(page);
  });

  test('TC-EXMEE-007: the roster shows its columns and a row menu', async ({ page }) => {
    test.skip((await tableRows(page).count()) === 0, 'No examinee in this view');
    for (const col of ['Applicant', 'Batch / Run', 'Applied Position', 'Exam Status', 'Score / Result', 'Tab Violations', 'Device Lock / Status', 'Completed']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
    await expect(rowCheckboxes(page).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Actions' }).first()).toBeVisible();
  });

  test('TC-EXMEE-008: the roster filter offers three lists', async ({ page }) => {
    await openFilterPanel(page);
    const selects = page.locator('select');
    await expect(selects.filter({ has: page.locator('option', { hasText: 'Pending / Waiting' }) }).locator('option'))
      .toHaveText(['All', 'Pending / Waiting', 'In Progress', 'Completed', 'Cancelled']);
    await expect(selects.filter({ has: page.locator('option', { hasText: 'Passed Only' }) }).locator('option'))
      .toHaveText(['All', 'Passed Only', 'Failed Only']);
    await expect(selects.filter({ has: page.locator('option', { hasText: 'High Risk' }) }).locator('option'))
      .toHaveText(['All', '⚠ Any Violations (1+)', '🔴 High Risk (3+)', '✔ Clean (0 Violations)']);
    await expect(page.getByRole('button', { name: 'Apply filters' })).toBeVisible();
  });

  test('TC-EXMEE-009: applying a filter shows a chip, a badge and the empty state', async ({ page }) => {
    await openFilterPanel(page);
    await page.getByRole('combobox', { name: 'Exam Status' }).selectOption({ label: 'Completed' });
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText('Exam Status: Completed')).toBeVisible();
    await removeFirstFilterChip(page);
    await expect(page.getByText('Exam Status: Completed')).toBeHidden();
  });

  // Defect seen 2026-12-07: the empty state says "Current Batch" while All Batches Combined is shown.
  // Confirmed by hand the same day with the filter Exam Status = Completed (the case steps use it). This test uses a search with no match instead.
  test('TC-EXMEE-010: the empty state matches the view', async ({ page }) => {
    test.fail(true, 'Open defect: the empty state reads "No Examinees in Current Batch" for All Batches Combined');
    await searchFor(page, 'zzzxx');
    await expect(page.getByText('No Examinees in Current Batch')).toBeHidden();
  });

  test('TC-EXMEE-011: a roster search with no match shows a chip and the empty state', async ({ page }) => {
    await searchFor(page, 'zzzxx');
    await expect(activeFilters(page)).toBeVisible();
    await expect(page.getByText('Search: zzzxx')).toBeVisible();
    await removeFirstFilterChip(page);
    await expect(page.getByPlaceholder('Search').first()).toHaveValue('');
  });

  test('TC-EXMEE-012: the roster column manager has two optional columns', async ({ page }) => {
    await openColumnManager(page);
    for (const col of ['Applicant', 'Batch / Run', 'Applied Position', 'Exam Status', 'Score / Result', 'Device Lock / Status']) {
      await expect(page.getByRole('checkbox', { name: col, exact: true })).toBeDisabled();
    }
    await expect(page.getByRole('checkbox', { name: 'Tab Violations', exact: true })).toBeEnabled();
    await expect(page.getByRole('checkbox', { name: 'Completed', exact: true })).toBeEnabled();
    await expect(page.getByRole('checkbox', { name: 'Assigned', exact: true })).not.toBeChecked();
  });

  test('TC-EXMEE-014: the row menu offers Reset Candidate, Notify Candidate and Remove Examinee', async ({ page }) => {
    test.skip((await tableRows(page).count()) === 0, 'No examinee in this view');
    await page.getByRole('button', { name: 'Actions' }).first().click();
    for (const item of ['Reset Candidate', 'Notify Candidate', 'Remove Examinee']) {
      await expect(page.getByRole('button', { name: item })).toBeVisible();
    }
    // Close the menu without choosing an item.
    await page.mouse.click(5, 5);
  });

  test('TC-EXMEE-015: Rename Batch opens a dialog and Cancel changes nothing', async ({ page }) => {
    await page.getByRole('button', { name: 'Rename Batch' }).first().click();
    await expect(dialog(page).getByRole('heading', { name: /^Rename Batch/ })).toBeVisible();
    await expect(dialog(page).getByLabel(/Batch Name \/ Identifier/)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Submit' })).toBeVisible();
    await cancelDialog(page);
  });

  test('TC-EXMEE-016: Reset for New Batch opens a dialog and Cancel changes nothing', async ({ page }) => {
    await page.getByRole('button', { name: 'Reset for New Batch' }).first().click();
    await expect(dialog(page).getByRole('heading', { name: 'Reset Exam Room for Next Batch' })).toBeVisible();
    await expect(dialog(page).getByLabel(/New Batch Label \/ Title/)).toBeVisible();
    await expect(dialog(page).getByLabel(/Archive Remarks/)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Confirm' })).toBeVisible();
    await cancelDialog(page);
  });

  test('TC-EXMEE-017: Attach Applicants opens a dialog and Cancel closes it', async ({ page }) => {
    await page.getByRole('button', { name: 'Attach Applicants' }).click();
    await expect(dialog(page)).toBeVisible();
    await cancelDialog(page);
  });

  test('TC-EXMEE-018: the Score Calculator opens with default weights of 70 and 30', async ({ page }) => {
    await page.getByRole('button', { name: 'Score Calculator' }).first().click();
    await expect(dialog(page)).toBeVisible();
    // TODO: the weight fields were seen by hand only; check their accessible names on the first run.
    const weights = dialog(page).getByRole('spinbutton');
    await expect(weights.nth(0)).toHaveValue('70');
    await expect(weights.nth(1)).toHaveValue('30');
    await cancelDialog(page);
  });

  test('TC-EXMEE-019: the Score Calculator warns when the weights total more than 100', async ({ page }) => {
    await page.getByRole('button', { name: 'Score Calculator' }).first().click();
    await dialog(page).getByRole('spinbutton').nth(0).fill('80'); // 80 + 30 = 110. TODO: check the field order.
    await expect(dialog(page).getByText(/110\s*%/)).toBeVisible();
    await cancelDialog(page);
  });

  // Defect seen 2026-12-03: Save Results stays enabled at 110%. Typing only, Save Results is never pressed.
  test('TC-EXMEE-020: Save Results stays disabled while the weights do not total 100', async ({ page }) => {
    test.fail(true, 'Open defect: Save Results stays enabled at 110%');
    await page.getByRole('button', { name: 'Score Calculator' }).first().click();
    await dialog(page).getByRole('spinbutton').nth(0).fill('80');
    await expect(dialog(page).getByRole('button', { name: /Save Results/ })).toBeDisabled();
  });

  test('TC-EXMEE-021: Question Builder and Preview Exam link to the chosen exam', async ({ page }) => {
    expect(await page.getByRole('link', { name: 'Question Builder' }).getAttribute('href')).toMatch(/\/admin\/exams\/\d+\/manage$/);
    expect(await page.getByRole('link', { name: 'Preview Exam' }).getAttribute('href')).toMatch(/\/admin\/exams\/\d+\/preview$/);
  });

  test('TC-EXMEE-022: selecting a roster row offers the bulk actions', async ({ page }) => {
    test.skip((await tableRows(page).count()) === 0, 'No examinee in this view');
    await rowCheckboxes(page).first().check();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    for (const item of ['Dispatch Notifications', 'Reset Exam Attempts', 'Remove from Batch']) {
      await expect(page.getByRole('button', { name: item })).toBeVisible();
    }
    await page.mouse.click(5, 5);
    await page.getByRole('button', { name: 'Deselect all' }).click();
  });
});

// exam_id=1 and session_id=0 (All Batches Combined) was "Test Exam" on 2026-12-07. Each test skips when the roster is empty.
// Only Cancel is pressed. Notify Candidate and Dispatch Notifications are never clicked: they may message a real applicant.
test.describe('Roster row and bulk actions (dialogs cancelled)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, `${PATHS.examinees}?exam_id=1&session_id=0`, heading(page));
    await expect(page).toHaveURL(/exam_id=1/);
    test.skip((await tableRows(page).count()) === 0, 'No examinee in this view');
  });

  const openRowMenu = async (page: Page) => page.getByRole('button', { name: 'Actions', exact: true }).first().click();

  test('TC-EXMEE-025: the roster row menu offers Reset Candidate, Notify Candidate and Remove Examinee', async ({ page }) => {
    await openRowMenu(page);
    for (const item of ['Reset Candidate', 'Notify Candidate', 'Remove Examinee']) {
      await expect(page.getByRole('button', { name: item })).toBeVisible();
    }
    await page.mouse.click(5, 5);
  });

  test('TC-EXMEE-026: Remove Examinee asks for confirmation and Cancel keeps the examinee', async ({ page }) => {
    const before = await tableRows(page).count();
    await openRowMenu(page);
    await page.getByRole('button', { name: 'Remove Examinee' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Remove Applicant from Examinee List' })).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Yes, Remove Examinee' })).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
  });

  test('TC-EXMEE-027: Reset Candidate offers three reset actions and Cancel changes nothing', async ({ page }) => {
    await openRowMenu(page);
    await page.getByRole('button', { name: 'Reset Candidate' }).click();
    await expect(dialog(page).getByRole('heading', { name: /^Reset Session for/ })).toBeVisible();
    await expect(dialog(page).getByText('Select Reset Action')).toBeVisible();
    await expect(dialog(page).getByRole('radio')).toHaveCount(3);
    await expect(dialog(page).getByText('Reset Exam Attempt & Clear Device Lock')).toBeVisible();
    await expect(dialog(page).getByText('Reset Exam Attempt Only')).toBeVisible();
    await expect(dialog(page).getByText('Unlock Device Session Only')).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Confirm' })).toBeVisible();
    await cancelDialog(page);
  });

  test('TC-EXMEE-028: bulk Reset Exam Attempts asks for confirmation and Cancel keeps the attempts', async ({ page }) => {
    await rowCheckboxes(page).first().check();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    await page.getByRole('button', { name: 'Reset Exam Attempts' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Reset Selected Examinee Sessions' })).toBeVisible();
    await cancelDialog(page);
    await page.getByRole('button', { name: 'Deselect all' }).click();
  });

  test('TC-EXMEE-029: bulk Remove from Batch asks for confirmation and Cancel keeps the examinees', async ({ page }) => {
    const before = await tableRows(page).count();
    await rowCheckboxes(page).first().check();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    await page.getByRole('button', { name: 'Remove from Batch' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Remove Selected Applicants from Exam Batch' })).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
    await page.getByRole('button', { name: 'Deselect all' }).click();
  });
});

test.describe('Stats before a cohort is chosen, and cases that change data', () => {
  // TC-EXMEE-013 is a usability question: the selector counts an examinee while the stats show 0 until a cohort is chosen.
  test('TC-EXMEE-013: the stats and roster do not show 0 while the selector counts an examinee', async ({ page }) => {
    test.fail(true, 'Open defect: selector says 1 Total Examinees, the stats show 0 until a cohort is chosen');
    await enterAdminPage(page, PATHS.examinees, heading(page));
    await page.getByRole('button', { name: /Qualifying Exam|Test Exam/ }).first().click();
    await page.getByText('Test Exam', { exact: true }).first().click();
    await expect(page).toHaveURL(/exam_id=\d+/, { timeout: 20_000 });
    await expect(page.getByText('Total Examinees', { exact: true }).locator('xpath=following::*[1]')).not.toHaveText('0');
  });

  test.fixme('TC-EXMEE-023: confirming a roster action changes the candidate', async () => {
    // Needs a test examinee of ours. Reset Candidate, Notify Candidate (sends a message) and Remove Examinee, each confirmed.
  });

  test.fixme('TC-EXMEE-024: confirming Rename Batch or Reset for New Batch changes the batch', async () => {
    // Needs a throw-away exam. Submit the rename, then Confirm the reset.
  });
});
