// Measures how readable text is over the live grains: every visible line of text, 40 scroll stops.
// Hides the letters, takes a picture of what is behind them, and compares it with the text colour.
// A pixel counts as bad under 4.5:1. Prints the worst line per size.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const lum = (r, g, b) => {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
mkdirSync('review', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const results = await Promise.all([[1440, 900], [768, 1024], [390, 844], [1080, 1920]].map(async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(process.env.BASE ?? 'http://localhost:4330/');
  await page.waitForFunction(() => window.__field, null, { timeout: 20000 });
  await page.waitForTimeout(1300);
  await page.evaluate(() => {
    const lines = [];
    const walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement;
      if (!walk.currentNode.data.trim() || el.closest('script,style,h1,[hidden],details:not([open]) > :not(summary)')) continue;
      const range = document.createRange(); range.selectNodeContents(walk.currentNode);
      lines.push({ range, color: getComputedStyle(el).color.match(/[\d.]+/g).slice(0, 3).map(Number), text: walk.currentNode.data.trim().slice(0, 40) });
    }
    window.__lines = lines;
  });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}main *{color:transparent!important;text-decoration-color:transparent!important}.bar{visibility:hidden!important}' });
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let worst = { bad: 0 }, checked = 0;
  for (let i = 0; i < 40; i++) {
    await page.evaluate((y) => scrollTo(0, y), (max * i) / 39);
    await page.waitForTimeout(420);
    const boxes = await page.evaluate(() => window.__lines.flatMap(({ range, color, text }) => [...range.getClientRects()]
      .filter((r) => r.width > 4 && r.top > 62 && r.bottom < innerHeight && r.left >= 0 && r.right <= innerWidth)
      .map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), color, text }))));
    const shot = await page.screenshot();
    const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const b of boxes) {
      const ink = lum(...b.color);
      let bad = 0, n = 0;
      for (let y = b.y; y < Math.min(b.y + b.h, info.height); y++) for (let x = b.x; x < Math.min(b.x + b.w, info.width); x++) {
        const o = (y * info.width + x) * 3, back = lum(data[o], data[o + 1], data[o + 2]);
        if ((Math.max(ink, back) + 0.05) / (Math.min(ink, back) + 0.05) < 4.5) bad++;
        n++;
      }
      checked++;
      if (bad / n > worst.bad) worst = { bad: bad / n, text: b.text, stop: i, box: b, shot, stage: await page.evaluate(() => window.__field.stage.toFixed(2)) };
    }
  }
  if (worst.shot) { writeFileSync(`review/contrast-${width}.png`, worst.shot); delete worst.shot; }
  return `${width}x${height}: ${checked} lines, worst ${(worst.bad * 100).toFixed(2)}% bad pixels ${JSON.stringify(worst)}`;
}));
console.log(results.join('\n'));
await browser.close();
