// Renders the fallback stills, the Open Graph image and the README screenshot from the live site.
// Run after a build: node scripts/stills.mjs, then build again.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const base = process.env.BASE ?? 'http://localhost:4330/';
mkdirSync('public/stills', { recursive: true });
mkdirSync('docs', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });

async function open(width, height, scale) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.goto(base);
  await page.waitForFunction(() => window.__field, null, { timeout: 20000 });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  await page.waitForTimeout(1600);
  return page;
}

async function still(form, name) {
  const page = await open(1440, 900, 1.5);
  await page.addStyleTag({ content: 'html,body,#contact{background:transparent!important}.over *,.bar,.colophon{visibility:hidden!important}' });
  const clip = await page.evaluate(async (f) => {
    const el = document.querySelector(`[data-form="${f}"]`);
    if (f === 'rest') scrollTo(0, document.body.scrollHeight);
    else { const r = el.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight * 0.53); }
    window.__field.yaw = -0.55;
    window.__field.quiet.length = 0; // nothing to protect: the text is hidden
    await new Promise((r) => setTimeout(r, 1200));
    window.__field.yaw = -0.45;
    await new Promise((r) => setTimeout(r, 60));
    const r = el.getBoundingClientRect();
    return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(1440, r.width), height: Math.min(900 - Math.max(0, r.y), r.height) };
  }, form);
  const png = await page.screenshot({ clip, omitBackground: true });
  const info = await sharp(png).webp({ quality: 72, alphaQuality: 70 }).toFile(`public/stills/${name}.webp`);
  console.log(name, info.width, info.height, `${Math.round(info.size / 1024)} kB`);
}

async function shot(path, width, height, scale, css) {
  const page = await open(width, height, scale);
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(1200);
  await sharp(await page.screenshot()).png({ palette: true, quality: 85 }).toFile(path);
}

await Promise.all([
  still('figure', 'figure'), still('sequence', 'sequence'), still('plate', 'plate'), still('rest', 'rest'),
  shot('public/og.png', 1200, 630, 1, '.bar,.actions{display:none!important}.hero .wrap{padding-top:0!important}'),
  shot('docs/screenshot.png', 1440, 900, 1, ''),
]);
await browser.close();
