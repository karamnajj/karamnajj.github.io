import { expect, test } from '@playwright/test';

test('reduced motion gets stills and never loads the 3D code', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const scripts: string[] = [];
  page.on('request', (r) => scripts.push(r.url()));
  await page.goto('/');
  await page.waitForTimeout(1800);
  expect(scripts.filter((u) => u.includes('boot'))).toEqual([]);
  await expect(page.locator('#name')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Under the hood' })).toBeHidden();
  for (const still of await page.locator('.still').all()) {
    await still.scrollIntoViewIfNeeded();
    await expect.poll(() => still.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
});

test('the static pictures follow the controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('radio', { name: '3 days' }).check({ force: true });
  await page.getByRole('radio', { name: 'picked phrases' }).check({ force: true });
  for (const [form, file] of [['figure', 'figure-3'], ['sequence', 'sequence-phrases']]) {
    const image = page.locator(`img[data-still="${form}"]`);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((i: HTMLImageElement) => (i.naturalWidth > 0 ? i.currentSrc : ''))).toContain(`${file}.webp`);
  }
});

test('no WebGL gets the same static page', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForTimeout(1200);
  await expect(page.locator('html')).not.toHaveClass(/field/);
  await expect(page.locator('#name')).toBeVisible();
  await page.locator('.figure-slot').scrollIntoViewIfNeeded();
  await expect(page.locator('.still').first()).toBeVisible();
  // The list still works without the figure.
  await page.getByText('All muscles as a list').click();
  await page.getByRole('button', { name: /Quads/ }).click();
  await expect(page.locator('#muscle-state')).toHaveText('Recovering, trained 3 days ago');
  expect(errors).toEqual([]);
});

test('if the 3D code fails to load, the page falls back', async ({ page }) => {
  await page.route(/boot.*\.js/, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/field/, { timeout: 10_000 });
  await expect(page.locator('#name')).toHaveCSS('opacity', '1');
});
