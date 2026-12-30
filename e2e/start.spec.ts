import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { enter, press, wordsIn } from './helpers.ts';

test('the site opens without errors and asks nothing of other sites', async ({
  page,
  baseURL,
  locale,
}) => {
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

  await enter(page, locale);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ekspedisi Satwa Nusantara');
  expect(problems).toEqual([]);
  expect(outsideRequests).toEqual([]);
});

test('the page itself refuses to talk to other sites', async ({ page }) => {
  await page.goto('./');
  const answer = await page.evaluate(() =>
    fetch('https://example.com/', { mode: 'no-cors' }).then(
      () => 'reached',
      () => 'refused',
    ),
  );
  expect(answer).toBe('refused');
});

test('the first screen speaks the language of the browser', async ({ page, locale }, {
  project,
}) => {
  const words = await enter(page, locale);
  await press(page, words('label.repeat'));
  await page.waitForFunction("document.fonts.status === 'loaded'");

  await expect(page.locator('html')).toHaveAttribute('lang', locale === 'id-ID' ? 'id' : 'en');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: `screens/${project.name}-explorers.png` });
});

test('an explorer is still there after a reload', async ({ page, locale }, { project }) => {
  const words = await enter(page, locale);
  await press(page, words('label.new-explorer'));
  await press(page, words('label.badge-boat'));
  await page.screenshot({ path: `screens/${project.name}-new-explorer.png` });
  await press(page, words('label.use-badge'));
  const change = page.getByRole('button', { name: words('label.change-explorer') });
  await expect(change).toBeVisible();
  await page.screenshot({ path: `screens/${project.name}-camp.png` });

  await page.reload();
  await press(page, words('label.badge-boat'));
  await expect(change).toBeVisible();
});

test('the pages for grown-ups work sideways and upright', async ({ page, locale }, { project }) => {
  const words = wordsIn(locale);
  const size = page.viewportSize();
  if (!size) throw new Error('There is no screen');
  const upright = { width: size.height, height: size.width };

  /** Everything fits the width, and the automatic accessibility scan finds nothing. */
  const look = async (name: string) => {
    for (const [way, viewport] of Object.entries({ upright, sideways: size })) {
      await page.setViewportSize(viewport);
      const tooWide = await page
        .locator('.grown-ups')
        .evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth);
      expect(tooWide, `${name}, ${way}`).toBeLessThanOrEqual(0);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({ path: `screens/${project.name}-${name}-${way}.png` });
    }
  };

  await page.goto('./');
  await expect(page.getByRole('button', { name: words('grown-ups.agree') })).toBeVisible();
  await page.waitForFunction("document.fonts.status === 'loaded'");
  await look('start');
  await press(page, words('grown-ups.agree'));
  await press(page, words('label.guest'));
  await press(page, words('label.grown-ups'));
  await look('sum');

  const sum = await page.getByText(/\d+ × \d+/).textContent();
  const [, a, b] = /(\d+) × (\d+)/.exec(sum ?? '') ?? [];
  await page.keyboard.type(String(Number(a) * Number(b)));
  await press(page, words('grown-ups.enter'));
  await expect(page.getByRole('heading', { name: words('grown-ups.page') })).toBeVisible();
  for (const fold of await page.locator('summary').all()) await fold.click();
  await look('page');

  // On a short screen the page scrolls all the way down to the last link.
  await page.getByRole('link', { name: words('grown-ups.makers-link') }).scrollIntoViewIfNeeded();
  await press(page, words('label.home'));
  await expect(page.getByRole('button', { name: words('label.start') })).toBeVisible();
});
