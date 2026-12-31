import { expect, test, type Page } from '@playwright/test';

interface Probe { stage: number; targetStage: number; yaw: number; stats: { fps: number; grains: number; form: string } }
declare global { interface Window { __field?: Probe } }

async function live(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__field && document.documentElement.classList.contains('field-live'), null, { timeout: 30_000 });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
}
const stageAt = async (page: Page, y: number) => {
  await page.evaluate((top) => scrollTo(0, top), y);
  await page.waitForTimeout(150);
  await expect.poll(() => page.evaluate(() => Math.abs(window.__field!.stage - window.__field!.targetStage)), { timeout: 15_000 }).toBe(0);
  return page.evaluate(() => window.__field!.stage);
};

test('scroll position alone decides the stage, in both directions', async ({ page }) => {
  await live(page);
  const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const stops = [0, 0.06, 0.2, 0.4, 0.55, 0.75, 0.9, 1].map((f) => Math.round(f * height));
  const down: number[] = [];
  for (const y of stops) down.push(await stageAt(page, y));
  const up: number[] = [];
  for (const y of [...stops].reverse()) up.unshift(await stageAt(page, y));
  expect(up).toEqual(down);
  expect(down[0]).toBe(0);
  expect(down.at(-1)).toBeCloseTo(4, 2);
  expect([...down].sort((a, b) => a - b)).toEqual(down);
});

test('a muscle can be picked on the figure and in the list', async ({ page }) => {
  await live(page);
  await page.locator('.figure-slot').evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 80));
  await expect.poll(() => page.evaluate(() => window.__field!.stage), { timeout: 15_000 }).toBeCloseTo(1, 1);
  await page.evaluate(() => { window.__field!.yaw = 0; });
  const box = (await page.locator('.figure-slot').boundingBox())!;
  // Upper thigh, facing the camera: 41% of the figure's height, just off centre.
  const size = Math.min(box.height * 0.94, box.width * 2);
  await page.mouse.click(box.x + box.width / 2 + size * 0.062, box.y + box.height / 2 + size * 0.1);
  await expect(page.locator('#muscle-name')).toHaveText('Quads');
  await expect(page.locator('#muscle-state')).toHaveText('Recovering, trained 3 days ago');

  await page.getByText('All muscles as a list').click();
  await page.getByRole('button', { name: /Biceps/ }).click();
  await expect(page.locator('#muscle-name')).toHaveText('Biceps');
  await page.getByRole('radio', { name: '2 days' }).check({ force: true });
  await expect(page.locator('#muscle-state')).toHaveText('Fresh, trained 4 days ago');
});

test('switching the sentiment model updates the numbers', async ({ page }) => {
  await live(page);
  await expect(page.locator('#model-accuracy')).toHaveText('68.4%');
  await page.getByRole('radio', { name: 'picked phrases' }).check({ force: true });
  await expect(page.locator('#model-accuracy')).toHaveText('57.1%');
  await expect(page.locator('[data-lane="1"]')).toHaveText('3003');
});

test('under the hood shows live numbers and closes with Escape', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) <= 860, 'the panel is for wide screens');
  await live(page);
  const toggle = page.getByRole('button', { name: 'Under the hood' });
  await toggle.click();
  await expect(page.locator('#hood-fps')).toHaveText(/^\d+$/, { timeout: 25_000 });
  await expect(page.locator('#hood-count')).toHaveText(/^[\d,]+$/);
  await expect(page.locator('#hood-form')).toHaveText('Name');
  await page.keyboard.press('Escape');
  await expect(page.locator('#hood-panel')).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('losing the WebGL context shows the static page, restoring it brings the grains back', async ({ page }) => {
  await live(page);
  await page.evaluate(() => {
    const ext = document.querySelector<HTMLCanvasElement>('#field')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    (window as Window & { __lose?: WEBGL_lose_context }).__lose = ext;
    ext.loseContext();
  });
  await expect(page.locator('html')).not.toHaveClass(/field/);
  await expect(page.locator('#name')).toHaveCSS('opacity', '1');
  await page.evaluate(() => (window as Window & { __lose?: WEBGL_lose_context }).__lose!.restoreContext());
  await expect(page.locator('html')).toHaveClass(/field-live/);
});

test('grains stay out of the text', async ({ page }) => {
  await live(page);
  // Halfway through the first change, where most grains are in the air behind the hero text.
  await page.evaluate(() => scrollTo(0, innerHeight * 0.55));
  await page.waitForTimeout(1200);
  const role = page.locator('.role');
  await role.evaluate((el) => { el.style.color = 'transparent'; });
  const png = (await role.screenshot()).toString('base64');
  const darkest = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const px = ctx.getImageData(0, 0, image.width, image.height).data;
    let min = 255;
    for (let i = 0; i < px.length; i += 4) min = Math.min(min, px[i + 1]!);
    return min;
  }, png);
  // Ground is 223. Ink text on 170 still has a contrast ratio above 7.
  expect(darkest).toBeGreaterThan(170);
});
