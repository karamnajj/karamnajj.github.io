/** Loaded after the page is usable. Anything that fails here leaves the static page in charge. */
import { Field } from './field';
import type { FormData } from './forms';
import { connectScroll } from './scroll';

const root = document.documentElement;

/** Grain texture side. Grains = side squared. */
function chooseSide(): number {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const width = window.innerWidth;
  if (width < 600) return memory <= 4 ? 144 : 176;
  if (width < 1100 || memory <= 4) return 200;
  return 256;
}

function buildInWorker(count: number): Promise<FormData> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<FormData>) => { resolve(e.data); worker.terminate(); };
    worker.onerror = (e) => { reject(new Error(e.message)); worker.terminate(); };
    worker.postMessage(count);
  });
}

export async function boot(): Promise<Field> {
  const side = chooseSide();
  const [forms] = await Promise.all([
    buildInWorker(side * side),
    document.fonts.load('850 100px Anybody'),
    document.fonts.ready,
  ]);
  const field = new Field({
    canvas: document.querySelector<HTMLCanvasElement>('#field')!,
    side,
    forms,
    onLost: () => root.classList.remove('field', 'field-live'),
    onRestored: () => root.classList.add('field', 'field-live'),
  });
  connectScroll(field);
  field.start();
  // Hand over once the grains sit on the letters. Until then the real text stays visible.
  setTimeout(() => root.classList.add('field-live'), 60);
  return field;
}
