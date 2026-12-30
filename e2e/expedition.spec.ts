import { expect, test, type Page } from '@playwright/test';
import facts from '../src/games/satwa/generated/facts.json' with { type: 'json' };
import en from '../src/games/satwa/generated/lines.en.json' with { type: 'json' };
import id from '../src/games/satwa/generated/lines.id.json' with { type: 'json' };

/** Opens the first question as a guest, or as an explorer who is far enough for 8 islands. */
async function open(page: Page, locale: string | undefined, { far = false } = {}) {
  const lines: Record<string, string> = locale === 'id-ID' ? id : en;
  const words = (line: string) => lines[line] ?? '';
  await page.goto('./');
  await page.getByRole('button', { name: words('label.guest') }).waitFor();
  if (far) await seed(page, locale === 'id-ID' ? 'id' : 'en');
  await page.getByRole('button', { name: words(far ? 'label.badge-star' : 'label.guest') }).click();
  await page.getByRole('button', { name: words('label.start') }).click();

  const said = page.locator('[aria-live]');
  await expect(page.getByRole('button', { name: words('label.home') })).toBeVisible();
  const question = await said.textContent();
  const animal = facts.animals.find((one) => words(`animal.${one.id}.ask`) === question);
  if (!animal) throw new Error(`No animal is asked for: ${question ?? ''}`);
  const island = (place: string) =>
    page.getByRole('button', { name: words(`place.${place}.name`), exact: true });
  return { words, said, animal, island, home: island(animal.places[0] ?? '') };
}

/** Ten animals that were right at once, which brings an explorer to the last step. */
async function seed(page: Page, locale: string) {
  await page.evaluate(async (spoken) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('ekspedisi-satwa');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error('The database did not open'));
      };
    });
    const change = db.transaction(['explorers', 'answers'], 'readwrite');
    const explorer = { id: 'far', badge: 'star', colour: 'red', locale: spoken };
    change.objectStore('explorers').put(explorer);
    for (let i = 0; i < 20; i++) {
      const phase = i % 2 ? 'food' : 'place';
      const animal = `earlier-${String(i >> 1)}`;
      const answer = { id: String(i), round: animal, animal, phase, choice: 'x', at: i };
      change.objectStore('answers').put({
        id: String(i),
        explorer: 'far',
        answer: { ...answer, right: true, attempt: 1 },
      });
    }
    await new Promise((resolve) => {
      change.oncomplete = resolve;
    });
    db.close();
  }, locale);
  await page.reload();
}

const middle = async (target: ReturnType<Page['locator']>) => {
  const box = await target.boundingBox();
  if (!box) throw new Error('It is not on the screen');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

interface Spot {
  x: number;
  y: number;
}
async function drag(page: Page, from: Spot, to: Spot) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
}

test('an animal finds its island by tap', async ({ page, locale }, { project }) => {
  const { words, said, animal, home } = await open(page, locale);
  await page.screenshot({ path: `screens/${project.name}-map-2.png` });
  await home.click();
  await expect(said).toHaveText(words(`animal.${animal.id}.home`));
  await page.screenshot({ path: `screens/${project.name}-map-right.png` });

  await page.getByRole('button', { name: words('label.next') }).click();
  await expect(said).not.toHaveText(words(`animal.${animal.id}.home`));
});

test('an animal finds its island by drag, and comes back from the open sea', async ({
  page,
  locale,
}) => {
  const { words, said, animal, home } = await open(page, locale);
  const boat = page.getByTestId('animal');
  const from = await middle(boat);

  await drag(page, from, { x: from.x + 20, y: from.y });
  await expect(said).toHaveText(words(`animal.${animal.id}.ask`));
  await expect.poll(async () => Math.round((await middle(boat)).x)).toBe(Math.round(from.x));

  await drag(page, from, await middle(home));
  await expect(said).toHaveText(words(`animal.${animal.id}.home`));
});

test('an animal is fed in its habitat, by tap and by drag', async ({ page, locale }, {
  project,
}) => {
  const { words, said, animal, home } = await open(page, locale);
  const next = page.getByRole('button', { name: words('label.next') });
  const card = (food: string) =>
    page.getByRole('button', { name: words(`food.${food}.name`), exact: true });
  await home.click();
  await next.click();
  await expect(said).toContainText(words(`habitat.${animal.habitat}.here`));
  await page.screenshot({ path: `screens/${project.name}-food.png` });

  // A card that is let go beside the animal comes back, and isn't a pick.
  const from = await middle(card(animal.food));
  await drag(page, from, { x: from.x, y: from.y - 30 });
  await expect(said).toContainText(words(`habitat.${animal.habitat}.here`));

  const wrong = animal.wrongFoods.map(card);
  for (const food of wrong) if (await food.isVisible()) await food.click();
  await expect(said).toHaveText(/Coba makanan lain|Try another food/);

  await drag(page, await middle(card(animal.food)), await middle(page.getByTestId('hungry')));
  await expect(said).toHaveText(words(`animal.${animal.id}.eats`));
  await page.screenshot({ path: `screens/${project.name}-fed.png` });
  await next.click();
  await expect(said).toContainText(words(`animal.${animal.id}.fun`));
  await page.screenshot({ path: `screens/${project.name}-page.png` });

  await page.getByRole('button', { name: words('label.home') }).click();
  await page.getByRole('button', { name: words('label.journal') }).click();
  await expect(page.getByRole('button', { name: words(`animal.${animal.id}.name`) })).toBeVisible();
  await page.screenshot({ path: `screens/${project.name}-journal.png` });
});

test('an animal finds its island by keyboard, among eight', async ({ page, locale }, {
  project,
}) => {
  const { words, said, animal, island, home } = await open(page, locale, { far: true });
  for (const { id: place } of facts.places) await expect(island(place)).toBeVisible();
  await page.screenshot({ path: `screens/${project.name}-map-8.png` });

  const wrong = facts.places.filter(({ id: place }) => !animal.places.includes(place));
  for (const { id: place } of wrong.slice(0, 3)) {
    await island(place).focus();
    await page.keyboard.press('Enter');
    await expect(island(place)).toHaveAttribute('aria-disabled', 'true');
  }
  await expect(said).toHaveText(words('phrase.glow-place'));
  await page.screenshot({ path: `screens/${project.name}-map-glow.png` });

  await home.focus();
  await page.keyboard.press('Space');
  await expect(said).toHaveText(words(`animal.${animal.id}.home`));
});

test('a screen held upright asks to be turned, and the game waits', async ({ page, locale }, {
  project,
}) => {
  const { words, home } = await open(page, locale);
  const size = page.viewportSize();
  if (!size) throw new Error('There is no screen');
  await page.setViewportSize({ width: size.height, height: size.width });
  await expect(page.getByText(words('phrase.turn')).first()).toBeVisible();
  await expect(home).toBeHidden();
  await page.screenshot({ path: `screens/${project.name}-turn.png` });

  await page.setViewportSize(size);
  await expect(home).toBeVisible();
});
