/** Builds the data behind every form except the name, which needs the page's fonts. */
import { predicted, total, trainedOnPhrases, trainedOnTweets, type Matrix } from '../data/results';
import { sampleFigure } from './figure';
import { createRandom, gaussian, shuffled } from './random';

export interface FormData {
  figure: Float32Array;
  figureNormal: Float32Array;
  sequence: Float32Array;
  plates: Float32Array;
  seeds: Float32Array;
}

/**
 * Give grain i a similar relative place in every form, so neighbours travel together.
 * Points are ranked by `key`, and a shuffle shared by all forms maps rank to grain. Because
 * that shuffle is random, drawing only the first n grains still covers the whole form.
 */
export function arrange(data: Float32Array[], count: number, key: (i: number) => number, order: Uint32Array): Float32Array[] {
  const keys = new Float32Array(count);
  const rank = new Uint32Array(count);
  for (let i = 0; i < count; i++) { keys[i] = key(i); rank[i] = i; }
  rank.sort((a, b) => keys[a]! - keys[b]!);
  return data.map((source) => {
    const out = new Float32Array(source.length);
    for (let r = 0; r < count; r++) {
      const from = rank[r]! * 4;
      out.set(source.subarray(from, from + 4), order[r]! * 4);
    }
    return out;
  });
}

export const ORDER_SEED = 11;
export const sharedOrder = (count: number) => shuffled(count, createRandom(ORDER_SEED));

function pickLane(m: Matrix, truth: 0 | 1 | 2, r: number): number {
  const row = m[truth];
  const n = (row[0] + row[1] + row[2]) * r;
  return n < row[0] ? 0 : n < row[0] + row[1] ? 1 : 2;
}

/** One grain per test tweet, repeated: start phase, true label, lane per model. */
function sequence(count: number, random: () => number): Float32Array {
  const out = new Float32Array(count * 4);
  const all = total(trainedOnTweets);
  const rows = trainedOnTweets.map((r) => (r[0] + r[1] + r[2]) / all) as [number, number, number];
  for (let i = 0; i < count; i++) {
    const t = random();
    const truth = t < rows[0] ? 0 : t < rows[0] + rows[1] ? 1 : 2;
    const r = random();
    out.set([random(), truth, pickLane(trainedOnPhrases, truth, r), pickLane(trainedOnTweets, truth, r)], i * 4);
  }
  return out;
}

/** Share of tweets per lane, so lane height can match lane count. */
export const laneShare = (m: Matrix): [number, number, number] =>
  [0, 1, 2].map((l) => predicted(m, l as 0 | 1 | 2) / total(m)) as [number, number, number];

/** Standing wave on a square plate. Sand collects where this is zero. */
const chladni = (x: number, y: number, n: number, m: number) =>
  Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) + Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);

function plate(count: number, n: number, m: number, spread: number, random: () => number): Float32Array {
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    let x = 0, y = 0;
    for (let k = 0; k < 400; k++) {
      x = random(); y = random();
      // Height over slope is roughly the distance to the still line, so every line gets the
      // same width. Using height alone piles sand up wherever two lines cross.
      const e = 0.002, f = chladni(x, y, n, m);
      const slope = Math.hypot(chladni(x + e, y, n, m) - f, chladni(x, y + e, n, m) - f) / e;
      const d = f / (slope + 1.5) / spread;
      if (random() < Math.exp(-d * d)) break;
    }
    out[i * 2] = x * 2 - 1;
    out[i * 2 + 1] = y * 2 - 1;
  }
  return out;
}

/**
 * A round plate driven from its centre settles into plain rings. Radii follow the zeros of the
 * Bessel function J0, which describes a round vibrating membrane.
 */
function rings(count: number, random: () => number): Float32Array {
  const zeros = [2.405, 5.52, 8.654, 11.792];
  const out = new Float32Array(count * 2);
  const all = zeros.reduce((s, z) => s + z, 0);
  for (let i = 0; i < count; i++) {
    let pickAt = random() * all, k = 0; // longer rings get more sand
    while (k < 3 && pickAt > zeros[k]!) pickAt -= zeros[k++]!;
    const r = zeros[k]! / 11.792 + gaussian(random) * 0.0085, a = random() * Math.PI * 2;
    out[i * 2] = Math.cos(a) * r;
    out[i * 2 + 1] = Math.sin(a) * r;
  }
  return out;
}

/**
 * Pair each plate grain with a ring grain in about the same direction, inner with inner and outer
 * with outer. The lines then bend into rings, where random pairs would only cross as noise.
 */
function pairByDirection(from: Float32Array, to: Float32Array, count: number): Float32Array {
  const rank = (p: Float32Array): Uint32Array => {
    const angle = new Float32Array(count), radius = new Float32Array(count), ids = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const x = p[i * 4]!, y = p[i * 4 + 1]!;
      angle[i] = Math.atan2(y, x); radius[i] = Math.hypot(x, y); ids[i] = i;
    }
    ids.sort((a, b) => angle[a]! - angle[b]!);
    const wedge = Math.ceil(count / 180);
    for (let s = 0; s < count; s += wedge) ids.subarray(s, s + wedge).sort((a, b) => radius[a]! - radius[b]!);
    return ids;
  };
  const a = rank(from), b = rank(to), out = new Float32Array(to.length);
  for (let i = 0; i < count; i++) out.set(to.subarray(b[i]! * 4, b[i]! * 4 + 4), a[i]! * 4);
  return out;
}

export function buildForms(count: number): FormData {
  const random = createRandom(7);
  const order = sharedOrder(count);
  const jitter = createRandom(23);

  const points = sampleFigure(count, 3);
  const [figure, figureNormal] = arrange(
    [points.positions, points.normals], count, (i) => points.positions[i * 4]! + (jitter() - 0.5) * 0.1, order,
  ) as [Float32Array, Float32Array];

  const stream = sequence(count, random);
  const [seq] = arrange([stream], count, (i) => stream[i * 4]!, order) as [Float32Array];

  const sortPlate = (p: Float32Array) => {
    const wide = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) wide.set([p[i * 2]!, p[i * 2 + 1]!, 0, 0], i * 4);
    return arrange([wide], count, (i) => wide[i * 4]! + (jitter() - 0.5) * 0.3, order)[0]!;
  };
  const busy = sortPlate(plate(count, 7, 3, 0.0085, random));
  const calm = pairByDirection(busy, sortPlate(rings(count, random)), count);
  const plates = new Float32Array(count * 4);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    plates.set([busy[i * 4]!, busy[i * 4 + 1]!, calm[i * 4]!, calm[i * 4 + 1]!], i * 4);
    seeds.set([random(), random(), random(), Math.max(-2.5, Math.min(2.5, gaussian(random)))], i * 4);
  }
  return { figure, figureNormal, sequence: seq, plates, seeds };
}
