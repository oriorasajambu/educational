import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the site opens without errors and asks nothing of other sites', async ({ page, baseURL }) => {
  const problems: string[] = [];
  const outsideRequests: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('request', (request) => {
    const { origin, protocol } = new URL(request.url());
    if (protocol.startsWith('http') && origin !== new URL(baseURL ?? '').origin) {
      outsideRequests.push(request.url());
    }
  });

  await page.goto('./');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ekspedisi Satwa Nusantara');
  expect(problems).toEqual([]);
  expect(outsideRequests).toEqual([]);
});

test('the page passes the automatic accessibility scan', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();

  expect(violations).toEqual([]);
});
