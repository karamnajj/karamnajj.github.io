/** Owns the WebGL side: textures, the two shader passes and the frame loop. */
import {
  BufferAttribute, BufferGeometry, Camera, Color, CustomBlending, DataTexture, FloatType, GLSL3, HalfFloatType,
  Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, RawShaderMaterial, RGBAFormat, Scene,
  Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, type IUniform,
} from 'three';
import { trainedOnPhrases, trainedOnTweets } from '../data/results';
import { pick, REGIONS, type Region } from './figure';
import { laneShare, type FormData } from './forms';
import { sampleName } from './name';
import placeSource from './shaders/place.glsl?raw';
import physicsSource from './shaders/physics.frag?raw';
import vertexSource from './shaders/grain.vert?raw';
import fragmentSource from './shaders/grain.frag?raw';

export const FORMS = ['name', 'figure', 'sequence', 'plate', 'rest'] as const;
export type FormName = (typeof FORMS)[number];

const MIN_GRAINS = 9000;
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
/** CSS colours are used as they are. The page isn't colour managed, so nothing is converted. */
const paint = (name: string) => {
  const hex = Number.parseInt(token(name).slice(1), 16);
  return new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
};

export interface Stats { fps: number; grains: number; form: string }

export interface FieldOptions {
  canvas: HTMLCanvasElement;
  side: number;
  forms: FormData;
  onLost: () => void;
  onRestored: () => void;
}

export class Field {
  /** Set by the scroll timeline. The drawn stage follows it within a few frames. */
  targetStage = 0;
  stage = 0;
  yaw = -0.45;
  stats: Stats = { fps: 0, grains: 0, form: 'name' };

  private readonly renderer: WebGLRenderer;
  private readonly count: number;
  private readonly slots: HTMLElement[];
  private readonly heading: HTMLElement;
  private readonly plateSection: HTMLElement;
  /** A range hugs the lines of text, where an element's own box runs the full column width. */
  private readonly quiet = [...document.querySelectorAll<HTMLElement>('[data-quiet]')].map((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range;
  });
  private readonly shared: Record<string, IUniform>;
  private readonly physics: RawShaderMaterial;
  private readonly grains: RawShaderMaterial;
  private readonly points: Points<BufferGeometry, RawShaderMaterial>;
  private readonly drawScene = new Scene();
  private readonly physicsScene = new Scene();
  private readonly camera = new Camera();
  private states: [WebGLRenderTarget, WebGLRenderTarget];
  private view = new Vector2(1, 1);
  private regionTargets = REGIONS.map(() => new Vector3());
  private pointer = { x: 0, y: 0, vx: 0, vy: 0, seen: 0, inside: false };
  private hover: Region | null = null;
  private model = 1;
  private frame = 0;
  private last = 0;
  private slow = 0;
  private samples: number[] = [];
  private paused = false;
  private lost = false;

  constructor(private readonly options: FieldOptions) {
    const { canvas, side, forms } = options;
    this.count = side * side;
    this.heading = document.querySelector<HTMLElement>('[data-form="name"]')!;
    this.slots = FORMS.map((f) => document.querySelector<HTMLElement>(`[data-form="${f}"]`)!);
    this.plateSection = document.querySelector<HTMLElement>('#contact')!;

    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor(new Color(0, 0, 0), 0);
    this.renderer.autoClear = true;

    const texture = (data: Float32Array) => {
      const t = new DataTexture(data as Float32Array<ArrayBuffer>, side, side, RGBAFormat, FloatType);
      t.minFilter = t.magFilter = NearestFilter;
      t.needsUpdate = true;
      return t;
    };
    this.shared = {
      uName: { value: texture(sampleName(this.heading, this.count)) },
      uFigure: { value: texture(forms.figure) },
      uSequence: { value: texture(forms.sequence) },
      uPlates: { value: texture(forms.plates) },
      uSeeds: { value: texture(forms.seeds) },
      uSlots: { value: FORMS.map(() => new Vector4()) },
      uStage: { value: 0 },
      uTime: { value: 0 },
      uYaw: { value: this.yaw },
      uModel: { value: 1 },
      uShareA: { value: new Vector3(...laneShare(trainedOnPhrases)) },
      uShareB: { value: new Vector3(...laneShare(trainedOnTweets)) },
      uDepth: { value: 1200 },
      uState: { value: null },
    };

    this.physics = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `${placeSource}\n${physicsSource}`,
      depthTest: false,
      uniforms: {
        ...this.shared,
        uPointer: { value: new Vector4() },
        uPresence: { value: 0 }, uPush: { value: 1 },
        uReach: { value: 90 },
        uDelta: { value: 1 / 60 },
      },
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), this.physics);
    quad.frustumCulled = false;
    this.physicsScene.add(quad);

    this.grains = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: `${placeSource}\n${vertexSource}`,
      fragmentShader: fragmentSource,
      depthTest: false,
      transparent: true,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        ...this.shared,
        uFigureNormal: { value: texture(forms.figureNormal) },
        uView: { value: this.view },
        uPixelRatio: { value: 1 },
        uGrains: { value: [2, 2, 2, 2, 2] },
        uArrive: { value: 0 },
        uRegions: { value: REGIONS.map(() => paint('ink-soft')) },
        uHover: { value: -1 },
        uHoverMix: { value: 0 },
        uQuiet: { value: Array.from({ length: 28 }, () => new Vector4()) },
        uQuietCount: { value: 0 },
        uInk: { value: paint('ink') },
        uGround: { value: paint('ground') },
        uTruth: { value: [paint('lapis'), paint('ink-soft'), paint('ochre')] },
        uPlateEdge: { value: 0 },
        uSand: { value: paint('sand') },
      },
    });
    // The vertex shader reads gl_VertexID, so this buffer is never sampled. Three needs it to know the count.
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.count * 3), 3));
    this.points = new Points(geometry, this.grains);
    this.points.frustumCulled = false;
    this.drawScene.add(this.points);

    this.states = [this.createState(), this.createState()];
    this.resize();
    this.stats.grains = this.count;

    // Phones change the viewport height when the address bar slides away.
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('webglcontextlost', this.handleLost);
    canvas.addEventListener('webglcontextrestored', this.handleRestored);
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('pointermove', this.handlePointer, { passive: true });
    window.addEventListener('pointerdown', this.handlePointer, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.handleLeave);
    window.addEventListener('pointerup', this.handleUp, { passive: true });
    window.addEventListener('pointercancel', this.handleUp, { passive: true });
  }

  private createState(): WebGLRenderTarget {
    const side = this.options.side;
    const full = this.renderer.extensions.has('EXT_color_buffer_float');
    return new WebGLRenderTarget(side, side, {
      type: full ? FloatType : HalfFloatType, format: RGBAFormat,
      minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false, stencilBuffer: false,
    });
  }

  start(): void {
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Rebuild what depends on layout. Width changes re-sample the name. */
  resize(): void {
    const w = this.options.canvas.clientWidth, h = this.options.canvas.clientHeight;
    if (w === 0 || h === 0) return;
    const widthChanged = w !== this.view.x;
    this.view.set(w, h);
    const ratio = Math.min(window.devicePixelRatio || 1, w < 860 ? 2 : 1.75);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.shared.uDepth!.value = Math.max(w, h) * 1.5;
    this.set('uPixelRatio', ratio);
    if (widthChanged && this.stats.fps > 0) this.resampleName();
    this.set('uGrains', this.grainSizes());
    this.physics.uniforms.uReach!.value = Math.min(110, Math.max(56, w * 0.07));
  }

  /** Diameter per form: enough to cover the form's area with the grains that are visible in it. */
  private grainSizes(): number[] {
    const [name, figure, sequence] = this.slots.map((s) => s.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
    const cover = (area: number, share: number, k: number, min: number, max: number) =>
      Math.min(max, Math.max(min, Math.sqrt(area / (this.count * share)) * k));
    const tall = Math.min(figure.height * 0.94, figure.width * 2);
    return [
      cover(name.width * name.height * 0.55, 1, 2.15, 1.7, 4.4),
      cover(tall * tall * 0.16, 0.5, 2.05, 1.8, 4.4),
      cover(sequence.width * sequence.height * 0.25, 1, 1.75, 1.8, 3),
      2, 2,
    ];
  }

  private resampleName(): void {
    const texture = this.shared.uName!.value as DataTexture;
    (texture.image as { data: Float32Array }).data.set(sampleName(this.heading, this.count));
    texture.needsUpdate = true;
  }

  /** Colours per muscle, as CSS token names. */
  setRegions(tokens: Partial<Record<Region, string>>): void {
    REGIONS.forEach((r, i) => {
      const t = tokens[r];
      if (t) this.regionTargets[i] = paint(t);
    });
  }

  setModel(model: 'phrases' | 'tweets'): void { this.model = model === 'tweets' ? 1 : 0; }
  setHover(region: Region | null): void { this.hover = region; }

  /** The muscle at a viewport position, or null. */
  regionAt(clientX: number, clientY: number): Region | null {
    if (Math.abs(this.stage - 1) > 0.12) return null;
    const box = this.slots[1]!.getBoundingClientRect();
    const size = Math.min(box.height * 0.94, box.width * 2);
    return pick(
      (clientX - box.left - box.width / 2) / size,
      -(clientY - box.top - box.height / 2) / size,
      this.yaw,
    );
  }

  private set(name: string, value: unknown): void { this.grains.uniforms[name]!.value = value; }

  private readLayout(): void {
    const { x: w, y: h } = this.view;
    const slots = this.shared.uSlots!.value as Vector4[];
    this.slots.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      slots[i]!.set(r.left + r.width / 2 - w / 2, h / 2 - r.top - r.height / 2, r.width, r.height);
    });
    const quiet = this.grains.uniforms.uQuiet!.value as Vector4[];
    let n = 0;
    for (const range of this.quiet) {
      if (n === quiet.length) break;
      const r = range.getBoundingClientRect();
      if (r.width === 0 || r.bottom < -30 || r.top > h + 30) continue;
      quiet[n++]!.set(r.left + r.width / 2 - w / 2, h / 2 - r.top - r.height / 2, r.width / 2, r.height / 2);
    }
    this.set('uQuietCount', n);
    this.set('uPlateEdge', (h - this.plateSection.getBoundingClientRect().top) * this.renderer.getPixelRatio());
  }

  private readonly tick = (now: number): void => {
    if (this.paused || this.lost) return;
    this.frame = requestAnimationFrame(this.tick);
    const elapsed = now - this.last;
    this.last = now;
    this.measure(elapsed);
    this.advance(Math.min(elapsed / 1000, 0.05));
  };

  private advance(dt: number): void {
    const follow = (rate: number) => 1 - Math.exp(-dt * rate);
    this.stage += (this.targetStage - this.stage) * follow(14);
    if (Math.abs(this.targetStage - this.stage) < 0.0004) this.stage = this.targetStage;
    this.stats.form = FORMS[Math.round(this.stage)]!;

    // The figure turns slowly, and waits while someone is pointing at a muscle.
    if (this.hover === null) this.yaw += dt * 0.24;
    this.shared.uStage!.value = this.stage;
    this.shared.uTime!.value = ((this.shared.uTime!.value as number) + dt) % 3600;
    this.shared.uYaw!.value = this.yaw;
    this.shared.uModel!.value += (this.model - (this.shared.uModel!.value as number)) * follow(2.6);

    const u = this.grains.uniforms;
    u.uArrive!.value = Math.min(1, (u.uArrive!.value as number) + dt / 0.9);
    if (this.hover) u.uHover!.value = REGIONS.indexOf(this.hover);
    u.uHoverMix!.value += ((this.hover ? 1 : 0) - (u.uHoverMix!.value as number)) * follow(9);
    (u.uRegions!.value as Vector3[]).forEach((c, i) => c.lerp(this.regionTargets[i]!, follow(5)));

    this.readLayout();
    this.simulate(dt);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.drawScene, this.camera);
  }

  private simulate(dt: number): void {
    const p = this.pointer, u = this.physics.uniforms;
    (u.uPointer!.value as Vector4).set(p.x, p.y, p.vx, p.vy);
    p.vx *= Math.exp(-dt * 9);
    p.vy *= Math.exp(-dt * 9);
    u.uPresence!.value += ((p.inside ? 1 : 0) - (u.uPresence!.value as number)) * (1 - Math.exp(-dt * 8));
    u.uPush!.value = 1 - 0.88 * Math.max(0, 1 - Math.abs(this.stage - 1) * 2);
    // Two fixed-ish half steps keep the spring stable when a frame is late.
    u.uDelta!.value = dt / 2;
    for (let i = 0; i < 2; i++) {
      this.shared.uState!.value = this.states[0].texture;
      this.renderer.setRenderTarget(this.states[1]);
      this.renderer.render(this.physicsScene, this.camera);
      this.states.reverse();
    }
    this.shared.uState!.value = this.states[0].texture;
  }

  /** Track frame time, and draw fewer grains if this device can't keep up. */
  private measure(elapsed: number): void {
    if (elapsed <= 0 || elapsed > 500) return;
    this.samples.push(elapsed);
    if (this.samples.length < 40) return;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const median = sorted[20]!;
    this.samples.length = 0;
    this.stats.fps = Math.round(1000 / median);
    this.slow = median > 21 ? this.slow + 1 : 0;
    if (this.slow >= 2 && this.stats.grains > MIN_GRAINS) {
      this.slow = 0;
      this.stats.grains = Math.max(MIN_GRAINS, Math.floor(this.stats.grains * 0.7));
      this.points.geometry.setDrawRange(0, this.stats.grains);
    }
  }

  private readonly handlePointer = (e: PointerEvent): void => {
    const x = e.clientX - this.view.x / 2, y = this.view.y / 2 - e.clientY;
    const p = this.pointer, dt = Math.max((e.timeStamp - p.seen) / 1000, 0.004);
    if (p.inside && dt < 0.2) {
      p.vx += ((x - p.x) / dt - p.vx) * 0.4;
      p.vy += ((y - p.y) / dt - p.vy) * 0.4;
    }
    Object.assign(p, { x, y, seen: e.timeStamp, inside: true });
  };
  private readonly handleLeave = (): void => { this.pointer.inside = false; };
  private readonly handleUp = (e: PointerEvent): void => { if (e.pointerType !== 'mouse') this.pointer.inside = false; };

  private readonly handleVisibility = (): void => {
    this.paused = document.hidden;
    cancelAnimationFrame(this.frame);
    if (!this.paused && !this.lost) this.start();
  };

  private readonly handleLost = (e: Event): void => {
    e.preventDefault(); // without this the browser never restores the context
    this.lost = true;
    cancelAnimationFrame(this.frame);
    this.options.onLost();
  };

  private readonly handleRestored = (): void => {
    // Three uploads textures and programs again. The physics state is gone, so start it from rest.
    this.states.forEach((s) => s.dispose());
    this.states = [this.createState(), this.createState()];
    this.lost = false;
    this.options.onRestored();
    if (!document.hidden) this.start();
  };
}
