// Screenshots of what visitors can do: push the name, pick a muscle, rest, switch model, open the panel.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'review/interactions';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const open = async (options = {}) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(process.env.BASE ?? 'http://localhost:4330/');
  if (!options.reducedMotion) await page.waitForFunction(() => window.__field, null, { timeout: 20000 });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  await page.waitForTimeout(1300);
  return page;
};
const to = (page, selector, top) => page.evaluate(([s, t]) => scrollBy(0, document.querySelector(s).getBoundingClientRect().top - t), [selector, top]);
await Promise.all([
  (async () => {
    const page = await open();
    await page.mouse.move(300, 420);
    await page.mouse.move(760, 400, { steps: 14 });
    await page.screenshot({ path: `${out}/push.png` });
    await page.mouse.move(1300, 800);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/settled.png` });
    await page.locator('#hood-toggle').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/hood.png` });
  })(),
  (async () => {
    const page = await open();
    await to(page, '.figure-slot', 90);
    await page.waitForTimeout(1500);
    const box = await page.locator('.figure-slot').boundingBox();
    const size = Math.min(box.height * 0.94, box.width * 2);
    await page.mouse.move(box.x + box.width / 2 + size * 0.06, box.y + box.height / 2 + size * 0.1);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/hover.png` });
    await page.getByRole('radio', { name: '3 days' }).check({ force: true });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/rested.png` });
  })(),
  (async () => {
    const page = await open();
    await to(page, '.flow-slot', 330);
    await page.waitForTimeout(1500);
    await page.getByRole('radio', { name: 'picked phrases' }).check({ force: true });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/phrases.png` });
  })(),
  ...[[1440, 900], [390, 844]].map(async ([width, height]) => {
    const page = await open({ viewport: { width, height }, reducedMotion: 'reduce' });
    for (const still of await page.locator('.still').all()) { await still.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); }
    await page.screenshot({ path: `${out}/static-${width}.png`, fullPage: true });
  }),
]);
await browser.close();
