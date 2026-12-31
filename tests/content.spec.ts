import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('says who, what, where and how to get the CV without scrolling', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Karam Alnajjar');
  await expect(page.getByText('Computer Science student seeking software engineering and AI/ML internships')).toBeInViewport();
  await expect(page.getByText('Hungary, available to work in Budapest', { exact: true })).toBeInViewport();
  await expect(page.getByText('GPA 4.8/5. I build with')).toBeInViewport();
  const main = page.getByRole('region', { name: 'Introduction' });
  for (const name of ['Download CV', 'GitHub', 'LinkedIn', 'Email']) {
    await expect(main.getByRole('link', { name, exact: true })).toBeInViewport();
  }
});

test('all content is in the HTML before any script runs', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  for (const name of ['Karam Alnajjar', 'Training Intelligence', '83.5% accurate, until it reads a whole tweet', 'Tool-calling assistant', 'Gym management API', 'Experience and education', 'Marketing Analytics Intern', 'Skills, and where I used them', 'About', 'Hiring interns? Email me.']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  await expect(page.locator('.still').first()).toBeVisible();
  await context.close();
});

test('the CV downloads as a real PDF', async ({ page, request }) => {
  await page.goto('/');
  const links = page.locator('a[download]');
  expect(await links.count()).toBeGreaterThanOrEqual(3);
  const response = await request.get((await links.first().getAttribute('href'))!);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('application/pdf');
  expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
});

test('every link has a real target', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page.locator('a').evaluateAll((all) => all.map((a) => a.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThan(12);
  for (const href of new Set(hrefs)) {
    if (href.startsWith('#')) await expect(page.locator(href), href).toHaveCount(1);
    else if (href.startsWith('/')) expect((await request.get(href)).status(), href).toBe(200);
    else expect(href).toMatch(/^(https:\/\/(github\.com\/karamnajj|www\.linkedin\.com\/in\/karam-alnajjar)|mailto:[^@\s]+@[^@\s]+$)/);
  }
});

test('search and sharing metadata is complete', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Karam Alnajjar/);
  expect((await page.locator('meta[name="description"]').getAttribute('content'))!.length).toBeGreaterThan(60);
  const og = new URL((await page.locator('meta[property="og:image"]').getAttribute('content'))!);
  expect((await request.get(og.pathname)).status()).toBe(200);
  const person = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(person).toMatchObject({ '@type': 'Person', name: 'Karam Alnajjar' });
  for (const path of ['/sitemap-index.xml', '/robots.txt', '/favicon.svg']) expect((await request.get(path)).status(), path).toBe(200);
});

test('has no accessibility violations axe can find', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('details').evaluateAll((all) => all.forEach((d) => { (d as HTMLDetailsElement).open = true; }));
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
});
