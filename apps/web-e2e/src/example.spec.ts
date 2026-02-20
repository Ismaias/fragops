import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

const validLogFixture = resolve(
  __dirname,
  '../../api/test/e2e/fixtures/logs/valid-multi-match.log',
);
const invalidLogFixture = resolve(
  __dirname,
  '../../api/test/e2e/fixtures/logs/invalid-time-order.log',
);

test('renders top logo', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByTestId('shell-logo')).toBeVisible();
});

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
  await page.getByTestId('matches-row').first().click();

  await expect(page.getByTestId('ranking-warning')).toBeVisible();
});

test('filters matches as user types match id', async ({ page }) => {
  await page.goto('/');

  await page.getByTestId('upload-file-input').setInputFiles(validLogFixture);
  await page.getByTestId('upload-submit-button').click();
  await expect(page.getByTestId('matches-row').first()).toBeVisible();

  await page
    .getByTestId('matches-filter-match-id')
    .fill('unlikely-match-id-xyz');
  await expect(page.getByText('Nenhuma partida encontrada')).toBeVisible();
});

test('layout stays without horizontal overflow on key breakpoints', async ({
  page,
}) => {
  const widths = [1440, 1024, 375];

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );

    expect(hasOverflow).toBeFalsy();
  }
});
