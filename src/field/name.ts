/** Turns the page's own <h1> into grain positions, so the grains land exactly on the letters. */
import { arrange, sharedOrder } from './forms';
import { createRandom } from './random';

export function sampleName(heading: HTMLElement, count: number): Float32Array {
  const box = heading.getBoundingClientRect();
  const scale = Math.min(2, 1600 / Math.max(box.width, 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(box.width * scale);
  canvas.height = Math.ceil(box.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const out = new Float32Array(count * 4);
  if (!ctx) return out;

  const style = getComputedStyle(heading);
  ctx.scale(scale, scale);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  // Canvas only takes keywords here. 'ultra-expanded' is 200%, which the font caps at its own 150%.
  ctx.fontStretch = Number.parseFloat(style.getPropertyValue('font-stretch')) > 100 ? 'ultra-expanded' : 'normal';
  ctx.letterSpacing = style.letterSpacing;
  ctx.textBaseline = 'alphabetic';
  for (const line of heading.querySelectorAll('span')) {
    const rect = line.getBoundingClientRect();
    const text = (line.textContent ?? '').toUpperCase();
    const m = ctx.measureText(text);
    // CSS centres the font's ascent + descent inside the line box.
    const baseline = rect.top - box.top + (rect.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    ctx.fillText(text, rect.left - box.left, baseline);
  }

  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const inside: number[] = [];
  for (let i = 0; i < width * height; i++) if (data[i * 4 + 3]! > 127) inside.push(i);
  if (inside.length === 0) return out;

  // Walk the letter pixels at an even stride. Random picks would clump and leave holes.
  const random = createRandom(5);
  for (let i = 0; i < count; i++) {
    const p = inside[Math.floor(((i + random()) / count) * inside.length)]!;
    const x = ((p % width) + random()) / scale, y = (Math.floor(p / width) + random()) / scale;
    // Relative to the heading's centre, in units of its width.
    out.set([(x - box.width / 2) / box.width, (box.height / 2 - y) / box.width, 0, 0], i * 4);
  }
  return arrange([out], count, (i) => out[i * 4]! + (random() - 0.5) * 0.12, sharedOrder(count))[0]!;
}
