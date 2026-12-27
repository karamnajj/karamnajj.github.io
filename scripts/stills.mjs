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

async function still(form, name, { size = [1440, 900], scale = 1.25, radio, quality = 62 } = {}) {
  const page = await open(...size, scale);
  await page.addStyleTag({ content: 'html,body,#contact{background:transparent!important}.over *,.bar,.colophon{visibility:hidden!important}' });
  if (radio) await page.evaluate(([n, v]) => document.querySelector(`input[name="${n}"][value="${v}"]`).click(), radio);
  const clip = await page.evaluate(async (f) => {
    const el = document.querySelector(`[data-form="${f}"]`);
    if (f === 'rest') scrollTo(0, document.body.scrollHeight);
    else { const r = el.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight * 0.53); }
    const box = el.getBoundingClientRect();
    if (f === 'plate') el.style.transform = 'scale(0.74)'; // corners reach past the slot when it's turned
    window.__field.quiet.length = 0; // nothing to protect: the text is hidden
    await new Promise((r) => setTimeout(r, 2600));
    window.__field.yaw = -0.45;
    await new Promise((r) => setTimeout(r, 60));
    const y = Math.max(0, box.y);
    return { x: Math.max(0, box.x), y, width: Math.min(innerWidth, box.width), height: Math.min(innerHeight - y, box.height) };
  }, form);
  const png = await page.screenshot({ clip, omitBackground: true });
  await page.close();
  const info = await sharp(png).webp({ quality, alphaQuality: 60, effort: 6 }).toFile(`public/stills/${name}.webp`);
  console.log(name, info.width, info.height, `${Math.round(info.size / 1024)} kB`);
}

async function shot(path, width, height, scale, css) {
  const page = await open(width, height, scale);
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(1200);
  await sharp(await page.screenshot()).png({ palette: true, quality: 85 }).toFile(path);
}

const phone = { size: [390, 844], scale: 2 };
const jobs = [
  ...[0, 1, 2, 3].map((d) => () => still('figure', `figure-${d}`, { radio: ['day', String(d)] })),
  ...['tweets', 'phrases'].flatMap((m) => [
    () => still('sequence', `sequence-${m}`, { radio: ['model', m], quality: 45, scale: 1 }),
    () => still('sequence', `sequence-${m}-narrow`, { ...phone, radio: ['model', m], quality: 45 }),
  ]),
  () => still('plate', 'plate'),
  () => still('rest', 'rest'),
  () => still('rest', 'rest-narrow', phone),
  () => shot('public/og.png', 1200, 630, 1, '.bar,.actions{display:none!important}.hero .wrap{padding-top:0!important}'),
  () => shot('docs/screenshot.png', 1440, 900, 1, ''),
];
// Four pages at a time, so the laptop keeps its memory.
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close();
