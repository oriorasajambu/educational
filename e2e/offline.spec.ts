import { expect, test } from '@playwright/test';
import facts from '../src/games/satwa/generated/facts.json' with { type: 'json' };
import { enter, press } from './helpers.ts';

test('a whole expedition can be played without internet', async ({ page, context, locale }) => {
  const words = await enter(page, locale);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  await context.setOffline(true);
  await page.reload();
  await press(page, words('label.guest'));
  await press(page, words('label.start'));

  const said = page.locator('[aria-live]');
  const next = page.getByRole('button', { name: words('label.next') });
  while ((await said.textContent()) !== words('phrase.end')) {
    const question = await said.textContent();
    const animal = facts.animals.find(({ id }) => words(`animal.${id}.ask`) === question);
    if (!animal) throw new Error(`No animal is asked for: ${question ?? ''}`);
    const choose = (line: string) =>
      page.getByRole('button', { name: words(line), exact: true }).click();
    await choose(`place.${animal.places[0] ?? ''}.name`);
    await next.click();
    await choose(`food.${animal.food}.name`);
    await next.click();
    await expect(said).toContainText(words(`animal.${animal.id}.fun`));
    await next.click();
    await expect(said).not.toContainText(words(`animal.${animal.id}.fun`));
  }

  // Every picture was there too.
  const hrefs = await page
    .locator('svg image')
    .evaluateAll((images) => images.map((image) => image.getAttribute('href') ?? ''));
  for (const href of hrefs) {
    const status = await page.evaluate(async (url) => (await fetch(url)).status, href);
    expect(status, href).toBe(200);
  }
});
