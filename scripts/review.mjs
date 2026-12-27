// Screenshots of every section and the midpoint of every transition, at three widths.
// Usage: node scripts/review.mjs <out-dir> [widths] [shot names]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [out = 'review', widthArg = '1440,768,390', only = ''] = process.argv.slice(2);
const sizes = { 1440: [1440, 900], 768: [768, 1024], 390: [390, 844] };
const names = only ? only.split(',') : null;
mkdirSync(out, { recursive: true });

// Stage values are the midpoints and rests of the particle timeline.
const stages = [['01-hero', 0], ['02-to-figure', 0.5], ['03-figure', 1], ['04-to-sequence', 1.5], ['05-sequence', 2],
  ['06-to-plate', 2.5], ['07-plate', 3], ['08-to-rest', 3.5], ['09-contact', 4]];
const sections = [['10-ti-copy', '.decision'], ['11-screens', '.screens'], ['12-sentiment-copy', '.narrow'],
  ['13-more', '.pair'], ['14-skills', '#skills'], ['15-about', '#about']];

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
// Two pages per width share the work: one for the forms, one for the sections.
await Promise.all(widthArg.split(',').flatMap((w) => [stages, sections].map(async (part) => {
  const [width, height] = sizes[w];
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: width < 600 ? 2 : 1 });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(w, m.text().slice(0, 600)); });
  page.on('pageerror', (e) => console.log(w, 'pageerror', e.message));
  await page.goto(process.env.BASE ?? 'http://localhost:4330/');
  await page.waitForFunction(() => document.documentElement.classList.contains('field-live'), null, { timeout: 20000 });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  await page.waitForTimeout(1300);
  if (w === '1440' && part === stages) console.log(await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  }));
  const shoot = async (name) => { await page.waitForTimeout(450); await page.screenshot({ path: `${out}/${w}-${name}.png` }); };
  for (const [name, stage] of stages) {
    if (part !== stages || (names && !names.includes(name))) continue;
    // Find the scroll position for a stage by bisection: stage only ever grows with scroll.
    await page.evaluate(async (target) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      let lo = 0, hi = document.documentElement.scrollHeight - innerHeight;
      if (target === 0) hi = 0;
      if (target === 4) lo = hi;
      for (let i = 0; i < 11 && hi - lo > 2; i++) {
        const mid = (lo + hi) / 2;
        scrollTo(0, mid); await frame();
        if (window.__field.targetStage < target - 0.001) lo = mid; else hi = mid;
      }
      scrollTo(0, hi + (Number.isInteger(target) && target > 0 && target < 4 ? innerHeight * 0.06 : 0));
    }, stage);
    await shoot(name);
  }
  for (const [name, selector] of sections) {
    if (part !== sections || (names && !names.includes(name))) continue;
    await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - 100); }, selector);
    await shoot(name);
  }
  console.log(w, 'stats', JSON.stringify(await page.evaluate(() => window.__field.stats)),
    'overflow', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
})));
await browser.close();
