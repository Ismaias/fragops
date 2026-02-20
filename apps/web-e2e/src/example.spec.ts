import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

const validLogFixture = resolve(__dirname, '../../api/test/e2e/fixtures/logs/valid-multi-match.log');
const invalidLogFixture = resolve(__dirname, '../../api/test/e2e/fixtures/logs/invalid-time-order.log');

test('uploads a valid log and renders matches list', async ({ page }) => {
  await page.goto('/');

  await page.getByTestId('upload-file-input').setInputFiles(validLogFixture);
  await page.getByTestId('upload-submit-button').click();

  await expect(page.getByText(/Importação concluída/)).toBeVisible();
  await expect(page.getByTestId('matches-table')).toBeVisible();
  await expect(page.getByTestId('matches-row').first()).toBeVisible();
});

test('shows warning when selected match is invalid', async ({ page }) => {
  await page.goto('/');

  await page.getByTestId('upload-file-input').setInputFiles(invalidLogFixture);
  await page.getByTestId('upload-submit-button').click();

  await page.getByTestId('matches-filter-status').selectOption('invalid');
  await page.getByTestId('matches-filter-apply').click();
  await page.getByTestId('matches-row').first().click();

  await expect(page.getByTestId('ranking-warning')).toBeVisible();
});
