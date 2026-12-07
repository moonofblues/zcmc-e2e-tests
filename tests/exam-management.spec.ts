import { test, expect } from '@playwright/test';
import { STATE } from './helpers/application-flow';
import { enterAdminPage } from './helpers/admin-pages';
import {
  PATHS, TITLE_END, tableRows, dialog, cancelDialog, resultsFooter, searchFor, activeFilters,
  removeFirstFilterChip, openColumnManager, rowCheckboxes,
} from './helpers/admin-modules';

// Admin / Staff Portal: Exam Management list and exam builder (/admin/exam-templates, /admin/exams/create). IDs are TC-EXAM-*.
// Read-only: dialogs are opened and cancelled, nothing is confirmed or saved. Seen by hand on 2026-12-07.
// Never run before: expect small selector fixes. Needs the saved admin login (ADMIN_STORAGE_STATE).

test.skip(!STATE, 'Set ADMIN_STORAGE_STATE in .env (see README, Admin login)');
test.use({ storageState: STATE || undefined });

const DRAFT_KEY = 'zcmc_exam_draft_untitled';

test.describe('Exam Management list (read-only)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.exams, page.getByRole('heading', { name: 'Exam Management' }).first());
    await expect(tableRows(page).first()).toBeVisible({ timeout: 20_000 });
  });

  test('TC-EXAM-001: the list opens with its heading and columns', async ({ page }) => {
    await expect(page).toHaveTitle('Exam Management' + TITLE_END);
    await expect(page.getByRole('link', { name: 'New Exam Template' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Examinee Management' }).first()).toBeVisible();
    await expect(page.getByPlaceholder('Search')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Column manager' })).toBeVisible();
    for (const col of ['Exam Title', 'Category', 'Duration', 'Timer Policy', 'Session Status', 'Passing Score', 'Sections', 'Total Questions', 'Examinees', 'Total Points', 'Active']) {
      await expect(page.locator('thead').getByText(col, { exact: true })).toBeVisible();
    }
  });

  test('TC-EXAM-002: each row offers Manage Examinees, Manage Exam, Preview, Duplicate and Delete', async ({ page }) => {
    const n = await tableRows(page).count();
    for (const name of ['Manage Examinees', 'Manage Exam', 'Preview']) {
      await expect(page.getByRole('link', { name, exact: true })).toHaveCount(n);
    }
    for (const name of ['Duplicate', 'Delete']) {
      await expect(page.getByRole('button', { name, exact: true })).toHaveCount(n);
    }
  });

  test('TC-EXAM-003: in the column manager only Created can be switched', async ({ page }) => {
    await openColumnManager(page);
    await expect(page.getByRole('checkbox', { name: 'Created' })).toBeEnabled();
    await expect(page.getByRole('checkbox', { name: 'Created' })).not.toBeChecked();
    for (const col of ['Exam Title', 'Category', 'Duration', 'Timer Policy', 'Session Status', 'Passing Score', 'Sections', 'Total Questions', 'Examinees', 'Total Points', 'Active']) {
      await expect(page.getByRole('checkbox', { name: col, exact: true })).toBeDisabled();
    }
    await expect(page.getByRole('button', { name: 'Apply columns' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible();
  });

  test('TC-EXAM-004: applying the Created column adds it and unticking removes it', async ({ page }) => {
    await openColumnManager(page);
    await page.getByRole('checkbox', { name: 'Created' }).check();
    await page.getByRole('button', { name: 'Apply columns' }).click();
    await expect(page.locator('thead').getByText('Created', { exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Created' }).uncheck();
    await page.getByRole('button', { name: 'Apply columns' }).click();
    await expect(page.locator('thead').getByText('Created', { exact: true })).toBeHidden();
  });

  test('TC-EXAM-005: sorting by Exam Title cycles asc, desc and off', async ({ page }) => {
    const header = page.locator('thead').getByRole('button', { name: 'Exam Title' });
    await header.click();
    await expect(page).toHaveURL(/sort=title(%3A|:)asc/);
    await header.click();
    await expect(page).toHaveURL(/sort=title(%3A|:)desc/);
    await header.click();
    await expect(page).not.toHaveURL(/sort=/);
  });

  test('TC-EXAM-006: sorting by Duration sets the sort parameter', async ({ page }) => {
    const header = page.locator('thead').getByRole('button', { name: 'Duration' });
    await header.click();
    await expect(page).toHaveURL(/sort=duration_minutes(%3A|:)asc/);
    await header.click();
    await expect(page).toHaveURL(/sort=duration_minutes(%3A|:)desc/);
    await header.click();
    await expect(page).not.toHaveURL(/sort=/);
  });

  test('TC-EXAM-007: Passing Score and Total Points sort buttons set their sort', async ({ page }) => {
    for (const [name, key] of [['Passing Score', 'passing_percentage'], ['Total Points', 'total_points']] as const) {
      const header = page.locator('thead').getByRole('button', { name });
      await header.click();
      await expect(page).toHaveURL(new RegExp(`sort=${key}(%3A|:)asc`));
      await header.click();
      await expect(page).toHaveURL(new RegExp(`sort=${key}(%3A|:)desc`));
      await header.click();
      await expect(page).not.toHaveURL(/sort=/);
    }
  });

  test('TC-EXAM-008: search narrows the list by title', async ({ page }) => {
    const first = (await tableRows(page).first().getByRole('link').first().innerText()).trim();
    test.skip(first.length < 4, 'No usable title to search for');
    await searchFor(page, first.slice(0, 4));
    await expect(tableRows(page).first()).toContainText(first.slice(0, 4), { ignoreCase: true });
    await expect(resultsFooter(page)).toBeVisible();
  });

  test('TC-EXAM-009: a search with no match shows the empty state and a chip', async ({ page }) => {
    await searchFor(page, 'zzzxx');
    await expect(activeFilters(page)).toBeVisible();
    await expect(page.getByText('Search: zzzxx')).toBeVisible();
    await expect(page.getByText('No Exam Templates Found')).toBeVisible();
  });

  // Defect seen 2026-12-07: the empty state for a search tells the user to create a first template.
  test('TC-EXAM-010: the no-match message fits a search', async ({ page }) => {
    test.fail(true, 'Open defect: the text says "Create your first exam template" although templates exist');
    await searchFor(page, 'zzzxx');
    await expect(page.getByText(/Create your first exam template/)).toBeHidden();
  });

  test('TC-EXAM-011: removing the search chip restores the list', async ({ page }) => {
    const before = await tableRows(page).count();
    await searchFor(page, 'zzzxx');
    await expect(page.getByText('No Exam Templates Found')).toBeVisible();
    await removeFirstFilterChip(page);
    await expect(page.getByPlaceholder('Search')).toHaveValue('');
    await expect(tableRows(page)).toHaveCount(before);
  });

  test('TC-EXAM-012: the page size offers 5, 10, 25 and 50', async ({ page }) => {
    const size = page.getByRole('combobox', { name: 'Per page' }).first();
    await expect(size.locator('option')).toHaveText(['5', '10', '25', '50']);
    await size.selectOption('5');
    await expect(size).toHaveValue('5');
    await size.selectOption('10');
  });

  test('TC-EXAM-013: ticking a row shows the selection bar', async ({ page }) => {
    await rowCheckboxes(page).first().check();
    await expect(page.getByText('1 record selected')).toBeVisible();
    const total = await rowCheckboxes(page).count();
    await page.getByRole('button', { name: /^Select all \d+/ }).click();
    await expect(page.getByText(`${total} records selected`)).toBeVisible();
    await page.getByRole('button', { name: 'Deselect all' }).click();
    await expect(page.getByText(/records? selected/)).toBeHidden();
  });

  test('TC-EXAM-014: the Bulk actions menu has only Delete selected', async ({ page }) => {
    await rowCheckboxes(page).first().check();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    await expect(page.getByRole('button', { name: 'Delete selected' })).toBeVisible();
    await page.getByRole('button', { name: 'Deselect all' }).click();
  });

  test('TC-EXAM-015: Delete selected asks for confirmation and Cancel keeps the exams', async ({ page }) => {
    const before = await tableRows(page).count();
    await rowCheckboxes(page).first().check();
    await page.getByRole('button', { name: 'Bulk actions' }).first().click();
    await page.getByRole('button', { name: 'Delete selected' }).click();
    await expect(dialog(page).getByText('Delete selected Exam Management')).toBeVisible();
    await expect(dialog(page).getByText('Are you sure you would like to do this?')).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Delete' })).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
    await page.getByRole('button', { name: 'Deselect all' }).click();
  });

  test('TC-EXAM-016: a row Delete asks for confirmation and Cancel keeps the exam', async ({ page }) => {
    const before = await tableRows(page).count();
    await page.getByRole('button', { name: 'Delete', exact: true }).first().click();
    await expect(dialog(page).getByRole('heading', { name: /^Delete / })).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
  });

  test('TC-EXAM-017: Duplicate asks for confirmation and Cancel creates nothing', async ({ page }) => {
    const before = await tableRows(page).count();
    await page.getByRole('button', { name: 'Duplicate', exact: true }).first().click();
    await expect(dialog(page).getByRole('heading', { name: 'Duplicate' })).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Confirm' })).toBeVisible();
    await cancelDialog(page);
    await expect(tableRows(page)).toHaveCount(before);
  });

  // Written from the inventory. These save, delete or copy data. Not executed.
  test.fixme('TC-EXAM-018: confirming Delete removes the exam', async () => {
    // Needs a throw-away exam "PW TEST". Click Delete on its row, then Delete in the dialog.
  });

  test.fixme('TC-EXAM-019: confirming Duplicate creates a copy', async () => {
    // Needs a throw-away exam "PW TEST". Confirm, check the copy, then delete the copy.
  });

  test('TC-EXAM-020: Manage Examinees opens the examinee page for that exam', async ({ page }) => {
    const href = await page.getByRole('link', { name: 'Manage Examinees', exact: true }).first().getAttribute('href');
    expect(href).toMatch(/\/admin\/exam-examinees\?exam_id=\d+/);
  });

  test('TC-EXAM-021: Preview and Manage Exam link to that exam', async ({ page }) => {
    expect(await page.getByRole('link', { name: 'Preview', exact: true }).first().getAttribute('href')).toMatch(/\/admin\/exams\/\d+\/preview$/);
    expect(await page.getByRole('link', { name: 'Manage Exam', exact: true }).first().getAttribute('href')).toMatch(/\/admin\/exams\/\d+\/manage$/);
  });
});

test.describe('Exam builder (draft only, nothing is saved)', () => {
  test.beforeEach(async ({ page }) => {
    await enterAdminPage(page, PATHS.examCreate, page.getByPlaceholder('Enter Exam Title...'));
  });

  // The builder keeps its draft in localStorage. Clear it so one test does not leak into the next.
  test.afterEach(async ({ page }) => {
    await page.evaluate((key) => localStorage.removeItem(key), DRAFT_KEY).catch(() => undefined);
  });

  test('TC-EXAM-022: New Exam Template opens the builder', async ({ page }) => {
    await expect(page.getByText('Untitled Exam Template').first()).toBeVisible();
    await expect(page.getByText('Saved in browser')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save Exam', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Subjects & Questions/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Exam Settings & Details' })).toBeVisible();
    await expect(page.getByText('Question Navigator', { exact: false })).toBeVisible();
  });

  test('TC-EXAM-023: a new builder starts with one multiple choice question', async ({ page }) => {
    await expect(page.getByPlaceholder('e.g. Part I: General Knowledge')).toBeVisible();
    await expect(page.locator('select').first()).toHaveValue('multiple_choice');
    for (const opt of ['Option A', 'Option B', 'Option C', 'Option D']) {
      await expect(page.getByPlaceholder(opt, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Add Another Option' })).toBeVisible();
    await expect(page.getByPlaceholder(/Type the question prompt here/)).toBeVisible();
  });

  test('TC-EXAM-024: the question type list has five types', async ({ page }) => {
    await expect(page.locator('select').first().locator('option')).toHaveText([
      'Multiple Choice (Single Answer)', 'Multiple Answers (Checkboxes)', 'True or False', 'Identification / Short Answer', 'Essay / Open-Ended',
    ]);
  });

  test('TC-EXAM-025: Multiple Answers shows checkboxes', async ({ page }) => {
    await page.locator('select').first().selectOption('multiple_answer');
    await expect(page.getByText('OPTIONS (CHECK ALL THAT ARE CORRECT ANSWERS)')).toBeVisible();
    await expect(page.getByText('Multi-Select', { exact: true }).first()).toBeVisible();
  });

  test('TC-EXAM-026: True or False shows two answer cards', async ({ page }) => {
    await page.locator('select').first().selectOption('true_false');
    await expect(page.getByText('SELECT THE CORRECT STATEMENT')).toBeVisible();
    await expect(page.getByText('True', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('False', { exact: true }).first()).toBeVisible();
  });

  test('TC-EXAM-027: Identification asks for the correct answer text', async ({ page }) => {
    await page.locator('select').first().selectOption('identification');
    await expect(page.getByText('CORRECT ANSWER TEXT')).toBeVisible();
    await expect(page.getByPlaceholder('Option A', { exact: true })).toHaveCount(0);
  });

  test('TC-EXAM-028: Essay shows a grading rubric and a manual review note', async ({ page }) => {
    await page.locator('select').first().selectOption('essay');
    await expect(page.getByText('GRADING RUBRIC / SAMPLE ANSWER')).toBeVisible();
    await expect(page.getByText('Essay questions require manual evaluation and review by HRMPSB examiners.')).toBeVisible();
  });

  test('TC-EXAM-029: Add Another Option adds a fifth option', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Another Option' }).click();
    await expect(page.getByPlaceholder('Option E', { exact: true })).toBeVisible();
    await expect(page.getByText('5 options')).toBeVisible();
  });

  test('TC-EXAM-030: Add Question and Add New Subject update the Question Navigator', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Question' }).first().click();
    await expect(page.getByText('Added Question to Part I: General Knowledge')).toBeVisible();
    await expect(page.getByText('2 Qs')).toBeVisible();
    await page.getByRole('button', { name: 'Add New Subject' }).first().click();
    await expect(page.getByText('Part II: Professional Competency').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /2 Parts/ })).toBeVisible();
  });

  test('TC-EXAM-031: Preview shows the draft as an applicant and Edit Builder returns', async ({ page }) => {
    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByText('Previewing Exam as an Applicant')).toBeVisible();
    await expect(page.getByText('Answers will not be graded')).toBeVisible();
    await page.getByRole('button', { name: 'Edit Builder' }).click();
    await expect(page.getByPlaceholder('Enter Exam Title...')).toBeVisible();
  });

  test('TC-EXAM-032: the Exam Settings tab shows its fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Exam Settings & Details' }).click();
    await expect(page.getByText('General Exam Template Details')).toBeVisible();
    for (const label of ['EXAM TITLE', 'TIME LIMIT (MINUTES)', 'PASSING PERCENTAGE (%)', 'PUBLICATION STATUS']) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
    await expect(page.getByText('Batch & Cohort Delivery Configuration')).toBeVisible();
    for (const preset of ['Morning Shift', 'Afternoon Shift', 'Nurses Cohort', 'Admin Staff', 'Special / Retake']) {
      await expect(page.getByRole('button', { name: new RegExp(preset) })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Rename Batch' })).toBeVisible();
    await expect(page.getByText('Shuffle Question Order')).toBeVisible();
    await expect(page.getByText('Shuffle Option Choices')).toBeVisible();
    await expect(page.getByText('Individual Timer (Rolling)')).toBeVisible();
    await expect(page.getByText('Global Synchronized (Batch)')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Proceed to Subjects & Questions' })).toBeVisible();
  });

  // Defect: 150 is accepted as a passing percentage (seen 2026-12-03 and 2026-12-07). Nothing is saved.
  test('TC-EXAM-033: the passing percentage must be 100 or less', async ({ page }) => {
    test.fail(true, 'Open defect: 150 is accepted and the preview shows Pass: 150%');
    await page.getByRole('button', { name: 'Exam Settings & Details' }).click();
    await page.getByRole('spinbutton').nth(1).fill('150'); // TODO: check the field order (time limit, then passing percentage)
    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByText('Pass: 150%')).toBeHidden();
  });

  test('TC-EXAM-034: the builder keeps a draft in the browser', async ({ page }) => {
    await page.getByRole('button', { name: 'Add New Subject' }).first().click();
    await expect(page.getByText('Part II: Professional Competency').first()).toBeVisible();
    await page.reload();
    await expect(page.getByText('Saved in browser')).toBeVisible();
    await expect(page.getByText('Part II: Professional Competency').first()).toBeVisible();
  });

  test('TC-EXAM-035: the back link leaves the builder without a prompt when nothing was typed', async ({ page }) => {
    await page.getByRole('link', { name: 'Back to Exam Templates' }).click();
    await expect(page).toHaveURL(/\/admin\/exam-templates$/);
  });

  // Written from the inventory. Each one presses Save or Rename Batch. Not executed.
  test.fixme('TC-EXAM-036: Save Exam with an empty form shows required messages', async () => {
    // Click Save Exam with nothing filled. Expect messages for the title, question text and correct answer.
  });

  test.fixme('TC-EXAM-037: a valid exam is saved and listed', async () => {
    // Writes data. Title "PW TEST", one question with a correct answer. Delete it afterwards.
  });

  test.fixme('TC-EXAM-038: Rename Batch in the builder changes the batch title', async () => {
    // Type a batch name on Exam Settings and click Rename Batch.
  });
});
