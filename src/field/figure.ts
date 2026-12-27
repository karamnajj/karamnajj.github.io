/**
 * The human figure, described as signed distance functions.
 *
 * Units are "heads": the figure is 8 tall, feet at y = 0, facing +z. Only the +x half is
 * described. The other half comes from evaluating at |x|. No model file is involved.
 */
import { createRandom } from './random';

/** Region 0 is bone and skin. Every other index is a muscle the app tracks. */
export const REGIONS = [
  'none', 'chest_upper', 'chest_mid', 'chest_lower', 'anterior_deltoid', 'lateral_deltoid',
  'posterior_deltoid', 'biceps', 'triceps', 'forearms', 'rectus_abdominis', 'obliques',
  'rhomboids', 'latissimus_dorsi', 'spinal_erectors', 'gluteus', 'quadriceps', 'hamstrings',
  'calves', 'adductors',
] as const;
export type Region = (typeof REGIONS)[number];

export const FIGURE_HEIGHT = 8;
type Vec3 = [number, number, number];

interface Ellipsoid {
  region: number;
  centre: Vec3;
  radii: Vec3;
  /** Tilt around z then x, stored as sines and cosines. */
  sz: number; cz: number; sx: number; cx: number;
}

const parts: Ellipsoid[] = [];
function add(region: Region, centre: Vec3, radii: Vec3, tiltZ = 0, tiltX = 0): void {
  parts.push({
    region: REGIONS.indexOf(region), centre, radii,
    sz: Math.sin(tiltZ), cz: Math.cos(tiltZ), sx: Math.sin(tiltX), cx: Math.cos(tiltX),
  });
}

// Skull, neck, trunk
add('none', [0, 7.5, 0.02], [0.36, 0.47, 0.43]);
add('none', [0, 7.2, 0.14], [0.25, 0.28, 0.27]);
add('none', [0, 6.8, -0.04], [0.22, 0.42, 0.23]);
add('none', [0, 5.9, 0], [0.7, 0.95, 0.4]);
add('none', [0, 4.95, 0], [0.5, 0.75, 0.32]);
add('none', [0.1, 4.3, 0], [0.5, 0.42, 0.34]);
// Arm and leg cores, joints, hands and feet
add('none', [1.2, 5.65, 0], [0.13, 0.7, 0.13], 0.3);
add('none', [1.42, 5.0, -0.02], [0.13, 0.17, 0.14]);
add('none', [1.61, 4.45, 0.04], [0.1, 0.7, 0.1], 0.27);
add('none', [1.83, 3.66, 0.1], [0.09, 0.22, 0.15], 0.15);
add('none', [1.85, 3.38, 0.14], [0.07, 0.22, 0.12], 0.02);
add('none', [1.75, 3.6, 0.24], [0.05, 0.17, 0.05], -0.15);
add('none', [0.45, 3.2, 0], [0.2, 1.05, 0.2], 0.05);
add('none', [0.5, 2.14, 0.06], [0.17, 0.24, 0.18]);
add('none', [0.53, 1.2, 0.02], [0.13, 0.95, 0.13], 0.02);
add('none', [0.55, 0.32, -0.05], [0.11, 0.24, 0.13]);
add('none', [0.59, 0.12, 0.17], [0.15, 0.12, 0.4]);

// Front of the trunk
add('chest_upper', [0.37, 6.3, 0.24], [0.42, 0.16, 0.17], 0.16);
add('chest_mid', [0.38, 6.03, 0.3], [0.4, 0.19, 0.18], 0.04);
add('chest_lower', [0.34, 5.79, 0.29], [0.34, 0.12, 0.15], -0.1);
for (const [y, r] of [[5.5, 0.15], [5.2, 0.15], [4.9, 0.15]] as const) {
  add('rectus_abdominis', [0.155, y, 0.31], [0.15, r, 0.09]);
}
add('rectus_abdominis', [0.13, 4.5, 0.27], [0.14, 0.28, 0.1]);
add('obliques', [0.44, 5.32, 0.16], [0.16, 0.36, 0.2], 0.2);
add('obliques', [0.42, 4.85, 0.12], [0.17, 0.38, 0.23], -0.1);
// Shoulders and arms
add('anterior_deltoid', [0.86, 6.3, 0.16], [0.19, 0.33, 0.17], 0.25);
add('lateral_deltoid', [1.02, 6.26, 0], [0.19, 0.38, 0.2], 0.25);
add('posterior_deltoid', [0.88, 6.28, -0.17], [0.21, 0.31, 0.17], 0.25);
add('biceps', [1.2, 5.55, 0.11], [0.14, 0.43, 0.14], 0.32);
add('triceps', [1.23, 5.62, -0.1], [0.16, 0.48, 0.15], 0.3);
add('forearms', [1.52, 4.67, 0.03], [0.17, 0.46, 0.16], 0.25);
// Back
add('rhomboids', [0.3, 6.62, -0.08], [0.36, 0.17, 0.17], -0.45);
add('rhomboids', [0.27, 6.15, -0.29], [0.27, 0.42, 0.15], 0.1);
add('latissimus_dorsi', [0.52, 5.62, -0.2], [0.27, 0.62, 0.2], 0.28);
add('spinal_erectors', [0.13, 4.98, -0.27], [0.12, 0.5, 0.11]);
// Hips and legs
add('gluteus', [0.31, 4.12, -0.2], [0.32, 0.36, 0.25]);
add('quadriceps', [0.63, 3.2, 0.09], [0.17, 0.82, 0.2], 0.0);
add('quadriceps', [0.45, 3.2, 0.18], [0.18, 0.86, 0.16], 0.05);
add('quadriceps', [0.35, 2.62, 0.13], [0.13, 0.34, 0.15], 0.1);
add('hamstrings', [0.36, 3.02, -0.15], [0.15, 0.78, 0.17], 0.05);
add('hamstrings', [0.59, 3.02, -0.13], [0.15, 0.78, 0.17], 0.02);
add('adductors', [0.24, 3.5, 0.0], [0.13, 0.48, 0.19], 0.1);
add('calves', [0.43, 1.5, -0.12], [0.14, 0.46, 0.16], 0.02);
add('calves', [0.62, 1.55, -0.1], [0.13, 0.44, 0.15], 0.02);

/** Ellipsoid distance, after Inigo Quilez's bound k0 (k0 - 1) / k1. */
function distanceTo(p: Ellipsoid, x: number, y: number, z: number): number {
  const dx = x - p.centre[0], dy = y - p.centre[1], dz = z - p.centre[2];
  const lx = dx * p.cz + dy * p.sz;
  const ty = -dx * p.sz + dy * p.cz;
  const ly = ty * p.cx + dz * p.sx;
  const lz = -ty * p.sx + dz * p.cx;
  const [a, b, c] = p.radii;
  const k0 = Math.hypot(lx / a, ly / b, lz / c);
  const k1 = Math.hypot(lx / (a * a), ly / (b * b), lz / (c * c));
  return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
}

const BLEND = 0.055;

/** Smooth union of every part: one continuous skin. */
export function skin(x: number, y: number, z: number): number {
  const ax = Math.abs(x);
  let d = 1e3;
  for (const p of parts) {
    // Skip parts that can't reach this height. Tilts are small, so radius + 0.35 is safe.
    if (Math.abs(y - p.centre[1]) > p.radii[1] + 0.35 && d < 1) continue;
    const e = distanceTo(p, ax, y, z);
    const h = Math.max(BLEND - Math.abs(d - e), 0) / BLEND;
    d = Math.min(d, e) - h * h * BLEND * 0.25;
  }
  return d;
}

function normalAt(x: number, y: number, z: number): Vec3 {
  const e = 0.012;
  const a = skin(x + e, y - e, z - e), b = skin(x - e, y - e, z + e);
  const c = skin(x - e, y + e, z - e), d = skin(x + e, y + e, z + e);
  const nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

/** Which muscle owns this point, and how close the next one is (to carve grooves). */
export function ownerAt(x: number, y: number, z: number): { region: number; gap: number } {
  const ax = Math.abs(x);
  let best = 1e3, second = 1e3, region = 0;
  for (const p of parts) {
    if (p.region === 0) continue;
    const d = distanceTo(p, ax, y, z);
    if (d < best) { second = best; best = d; region = p.region; }
    else if (d < second) second = d;
  }
  return best < 0.035 ? { region, gap: second - best } : { region: 0, gap: 1 };
}

export interface FigurePoints {
  /** x, y, z, region. Centred, scaled so the figure is 1 unit tall. */
  positions: Float32Array;
  /** x, y, z, unused. */
  normals: Float32Array;
}

/** Scatter points on the parts, then slide each one along the gradient onto the skin. */
export function sampleFigure(count: number, seed: number): FigurePoints {
  const random = createRandom(seed);
  const positions = new Float32Array(count * 4);
  const normals = new Float32Array(count * 4);
  const area = parts.map(({ radii: [a, b, c] }) =>
    4 * Math.PI * (((a * b) ** 1.6 + (a * c) ** 1.6 + (b * c) ** 1.6) / 3) ** (1 / 1.6));
  const totalArea = area.reduce((s, a) => s + a, 0);

  // Random points clump. Keep a minimum distance between neighbours, looked up in a hash grid,
  // and relax it whenever new points stop fitting.
  const cell = 0.03;
  const grid = new Map<number, number[]>();
  const key = (i: number, j: number, k: number) => (i + 128) * 262144 + (j + 64) * 256 + (k + 128);
  let spacing = 4.2 / Math.sqrt(count), rejected = 0;
  const crowded = (x: number, y: number, z: number): boolean => {
    const i = Math.floor(x / cell), j = Math.floor(y / cell), k = Math.floor(z / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      for (const q of grid.get(key(i + a, j + b, k + c)) ?? []) {
        const dx = positions[q * 4]! * FIGURE_HEIGHT - x, dy = (positions[q * 4 + 1]! + 0.5) * FIGURE_HEIGHT - y;
        const dz = positions[q * 4 + 2]! * FIGURE_HEIGHT - z;
        if (dx * dx + dy * dy + dz * dz < spacing * spacing) return true;
      }
    }
    return false;
  };

  let n = 0;
  for (let tries = 0; n < count && tries < count * 14; tries++) {
    let pick = random() * totalArea, k = 0;
    while (k < parts.length - 1 && pick > area[k]!) pick -= area[k++]!;
    const p = parts[k]!;
    // Uniform direction, thinned by local area so long parts are not over-dense at the tips.
    const u = random() * 2 - 1, a = random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const dir: Vec3 = [s * Math.cos(a), u, s * Math.sin(a)];
    const [ra, rb, rc] = p.radii;
    const stretch = Math.hypot(dir[0] / ra, dir[1] / rb, dir[2] / rc) * Math.min(ra, rb, rc);
    if (random() > stretch) continue;
    const lx = dir[0] * ra, ly = dir[1] * rb, lz = dir[2] * rc;
    const ty = ly * p.cx - lz * p.sx, tz = ly * p.sx + lz * p.cx;
    let x = p.centre[0] + lx * p.cz - ty * p.sz;
    let y = p.centre[1] + lx * p.sz + ty * p.cz;
    let z = p.centre[2] + tz;
    if (x < 0) continue;
    // Buried under other parts: this point would never be on the outside.
    if (skin(x, y, z) < -0.05) continue;
    const side = random() < 0.5 ? -1 : 1;
    if (crowded(x * side, y, z)) {
      if (++rejected > count / 16) { rejected = 0; spacing *= 0.9; }
      continue;
    }
    let normal: Vec3 = [0, 0, 1];
    for (let i = 0; i < 2; i++) {
      normal = normalAt(x, y, z);
      const d = skin(x, y, z);
      x -= normal[0] * d; y -= normal[1] * d; z -= normal[2] * d;
    }
    const { region, gap } = ownerAt(x, y, z);
    if (region > 0 && gap < 0.022 && random() < 0.9) continue; // groove
    if (region === 0 && random() < 0.35) continue; // keep skin lighter than muscle
    const at = key(Math.floor((x * side) / cell), Math.floor(y / cell), Math.floor(z / cell));
    const bucket = grid.get(at);
    if (bucket) bucket.push(n); else grid.set(at, [n]);
    positions.set([(x * side) / FIGURE_HEIGHT, y / FIGURE_HEIGHT - 0.5, z / FIGURE_HEIGHT, region], n * 4);
    normals.set([normal[0] * side, normal[1], normal[2], 0], n * 4);
    n++;
  }
  // Fewer hits than asked for: repeat what we have rather than leave grains at the origin.
  for (let i = n; i < count; i++) {
    const j = Math.floor(random() * n);
    positions.copyWithin(i * 4, j * 4, j * 4 + 4);
    normals.copyWithin(i * 4, j * 4, j * 4 + 4);
  }
  return { positions, normals };
}

/**
 * Which muscle is under the pointer. The figure's own distance function is ray-marched on
 * the CPU, so nothing has to be read back from the GPU.
 * Input is in figure units (1 tall, centred), y up, with the figure turned by `yaw`.
 */
export function pick(px: number, py: number, yaw: number): Region | null {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const y = (py + 0.5) * FIGURE_HEIGHT;
  if (y < -0.3 || y > FIGURE_HEIGHT + 0.3) return null;
  let z = 3;
  for (let i = 0; i < 48 && z > -3; i++) {
    const wx = px * FIGURE_HEIGHT;
    const x = wx * c - z * s, fz = wx * s + z * c;
    const d = skin(x, y, fz);
    if (d < 0.03) {
      const { region } = ownerAt(x, y, fz);
      return region === 0 ? null : REGIONS[region]!;
    }
    z -= Math.max(d * 0.9, 0.02);
  }
  return null;
}
