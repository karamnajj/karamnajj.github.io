import { describe, muscles, stateLabel, stateToken, type Muscle } from '../data/freshness';
import type { Field } from '../field/field';
import type { Region } from '../field/figure';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const root = document.documentElement;
let field: Field | null = null;
let day = 0;
let selected: Muscle | null = null;

// Copy email
const copy = $<HTMLButtonElement>('#copy');
if (navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const status = $('#copied');
    try {
      await navigator.clipboard.writeText(copy.dataset.email ?? '');
      status.textContent = 'Copied';
    } catch {
      status.textContent = 'Couldn’t copy. The address is on the button.';
    }
    setTimeout(() => { status.textContent = ''; }, 4000);
  });
}

// The static version swaps a rendered picture where the live one repaints its grains.
function setStill(name: string, from: RegExp, to: string): void {
  for (const el of document.querySelectorAll<HTMLImageElement | HTMLSourceElement>(`[data-still="${name}"]`)) {
    const key = el instanceof HTMLImageElement ? 'src' : 'srcset';
    el.setAttribute(key, el.getAttribute(key)!.replace(from, to));
  }
}

// Recovery map
const rows = [...document.querySelectorAll<HTMLButtonElement>('[data-muscle]')];
const nameOf = $('#muscle-name'), stateOf = $('#muscle-state');
const idleState = stateOf.innerHTML;

function paintMuscles(): void {
  const tokens: Partial<Record<Region, string>> = {};
  for (const m of muscles) tokens[m.id as Region] = stateToken[m.states[day]!];
  field?.setRegions(tokens);
  for (const row of rows) {
    const m = muscles.find((x) => x.id === row.dataset.muscle)!;
    row.querySelector('i')!.style.background = `var(--${stateToken[m.states[day]!]})`;
    row.querySelector('.state')!.textContent = stateLabel[m.states[day]!];
  }
}

function show(muscle: Muscle | null): void {
  nameOf.textContent = muscle?.name ?? 'Recovery map';
  if (muscle) stateOf.textContent = describe(muscle, day);
  else stateOf.innerHTML = idleState;
  field?.setHover((muscle?.id as Region | undefined) ?? null);
}

for (const input of document.querySelectorAll<HTMLInputElement>('input[name="day"]')) {
  input.addEventListener('change', () => { day = Number(input.value); paintMuscles(); show(selected); setStill('figure', /-\d/, `-${day}`); });
}
function select(muscle: Muscle | null): void {
  selected = muscle;
  for (const row of rows) row.setAttribute('aria-pressed', String(row.dataset.muscle === muscle?.id));
  show(muscle);
}
for (const row of rows) {
  const m = muscles.find((x) => x.id === row.dataset.muscle)!;
  row.setAttribute('aria-pressed', 'false');
  row.addEventListener('click', () => select(selected === m ? null : m));
  row.addEventListener('pointerenter', () => show(m));
  row.addEventListener('pointerleave', () => show(selected));
}

const slot = $('.figure-slot');
const muscleAt = (e: PointerEvent | MouseEvent) => {
  const id = field?.regionAt(e.clientX, e.clientY);
  return muscles.find((m) => m.id === id) ?? null;
};
slot.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') show(muscleAt(e) ?? selected); });
slot.addEventListener('pointerleave', () => show(selected));
slot.addEventListener('click', (e) => select(muscleAt(e)));

// Sentiment model switch
for (const input of document.querySelectorAll<HTMLInputElement>('input[name="model"]')) {
  input.addEventListener('change', () => {
    const model = input.value as 'phrases' | 'tweets';
    $('#model-accuracy').textContent = input.dataset.accuracy ?? '';
    for (const el of document.querySelectorAll<HTMLElement>('[data-lane]')) el.textContent = el.dataset[model] ?? '';
    field?.setModel(model);
    setStill('sequence', /phrases|tweets/, model);
  });
}

// Under the hood
const toggle = $<HTMLButtonElement>('#hood-toggle'), panel = $('#hood-panel');
const formLabel: Record<string, string> = {
  name: 'Name', figure: 'Recovery figure', sequence: 'Tweet sequence', plate: 'Chladni plate', rest: 'Plate at rest',
};
let timer = 0;
function refreshStats(): void {
  if (!field) return;
  $('#hood-fps').textContent = field.stats.fps ? String(field.stats.fps) : 'measuring';
  $('#hood-count').textContent = field.stats.grains.toLocaleString('en');
  $('#hood-form').textContent = formLabel[field.stats.form] ?? '';
}
function setPanel(open: boolean): void {
  panel.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  clearInterval(timer);
  if (open) { refreshStats(); timer = window.setInterval(refreshStats, 400); }
}
toggle.addEventListener('click', () => setPanel(panel.hidden));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setPanel(false); toggle.focus(); } });

// The 3D layer: only after load, only when the browser is idle, never fatal.
async function startField(): Promise<void> {
  try {
    const { boot } = await import('../field/boot');
    field = await boot();
    paintMuscles();
    const checked = document.querySelector<HTMLInputElement>('input[name="model"]:checked');
    field.setModel((checked?.value ?? 'tweets') as 'phrases' | 'tweets');
    Object.assign(window, { __field: field }); // read by the tests and capture scripts
  } catch (error) {
    console.warn('Particle layer unavailable, showing the static version.', error);
    root.classList.remove('field', 'field-live');
  }
}
if (root.classList.contains('field')) {
  const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
  const go = () => idle(() => void startField(), { timeout: 1500 });
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}
