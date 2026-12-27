import { expect, test } from '@playwright/test';

for (const width of [360, 390, 768]) {
  test(`nothing runs off the side at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const name = (await page.locator('#name').boundingBox())!;
    expect(name.x + name.width).toBeLessThanOrEqual(width);
  });
}

test('CV and contact stay reachable from the middle of the page', async ({ page }) => {
  await page.goto('/');
  await page.locator('#about').scrollIntoViewIfNeeded();
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'CV', exact: true })).toBeInViewport();
  await expect(nav.getByRole('link', { name: 'Contact' })).toBeInViewport();
});

test('buttons and links in the hero are big enough to tap', async ({ page }) => {
  await page.goto('/');
  for (const box of await page.locator('.hero .button').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().height))) {
    expect(box).toBeGreaterThanOrEqual(44);
  }
});
