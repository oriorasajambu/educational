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
  await expect(page.getByRole('button').first()).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();

  expect(violations).toEqual([]);
});

test('the first screen speaks the language of the browser', async ({ page, locale }, {
  project,
}) => {
  await page.goto('./');

  const ear = locale === 'id-ID' ? 'Ulangi' : 'Say it again';
  await page.getByRole('button', { name: ear }).click();
  await page.waitForFunction("document.fonts.status === 'loaded'");

  await expect(page.locator('html')).toHaveAttribute('lang', locale === 'id-ID' ? 'id' : 'en');
  await page.screenshot({ path: `screens/${project.name}-explorers.png` });
});

test('an explorer is still there after a reload', async ({ page, locale }, { project }) => {
  const [fresh, boat, use, change] =
    locale === 'id-ID'
      ? ['Baru', 'Perahu', 'Pakai lencana ini', 'Ganti penjelajah']
      : ['New', 'Boat', 'Use this badge', 'Change explorer'];
  await page.goto('./');
  await page.getByRole('button', { name: fresh }).click();
  await page.getByRole('button', { name: boat }).click();
  await page.screenshot({ path: `screens/${project.name}-new-explorer.png` });
  await page.getByRole('button', { name: use }).click();
  await expect(page.getByRole('button', { name: change })).toBeVisible();
  await page.screenshot({ path: `screens/${project.name}-camp.png` });

  await page.reload();
  await page.getByRole('button', { name: boat }).click();
  await expect(page.getByRole('button', { name: change })).toBeVisible();
});
