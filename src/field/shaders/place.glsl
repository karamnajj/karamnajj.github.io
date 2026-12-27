// Where a grain belongs, as a pure function of scroll. Both programs include this file:
// the vertex shader draws grains here, the physics shader measures the cursor from here.
// Units are CSS pixels, origin at the centre of the screen, y up.
precision highp float;
precision highp int;
precision highp sampler2D;

uniform sampler2D uName;
uniform sampler2D uFigure;
uniform sampler2D uSequence;
uniform sampler2D uPlates;
uniform sampler2D uSeeds;
uniform vec4 uSlots[5];   // centre x, centre y, width, height of each form's HTML box
uniform float uStage;     // 0 name, 1 figure, 2 sequence, 3 plate, 4 rest
uniform float uTime;
uniform float uYaw;
uniform float uModel;     // 0 trained on phrases, 1 trained on full tweets
uniform vec3 uShareA;
uniform vec3 uShareB;
uniform float uDepth;     // camera distance

const float PI = 3.14159265;

struct Grain {
  vec3 pos;
  float travel;  // 0 at the old form, 1 at the new one
  float flow;    // position along the sequence, for fading its ends
};

vec2 turn(vec2 p, float a) { float s = sin(a), c = cos(a); return vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }

float laneY(float lane, vec3 share, float r) {
  // Lane height matches lane count, so the busiest lane is also the thickest.
  return (lane - 1.0) * 0.335 + (r - 0.5) * share[int(lane + 0.5)] * 0.46;
}

vec3 formAt(int form, ivec2 id, vec4 seed, out float flow) {
  vec4 slot = uSlots[form];
  vec3 p;
  flow = 0.5;
  if (form == 0) {
    p = texelFetch(uName, id, 0).xyz * slot.z;
  } else if (form == 1) {
    p = texelFetch(uFigure, id, 0).xyz;
    p.xz = turn(p.xz, -uYaw);
    p *= min(slot.w * 0.94, slot.z * 2.0);
  } else if (form == 2) {
    vec4 s = texelFetch(uSequence, id, 0);
    flow = fract(s.x + uTime * (0.014 + 0.012 * seed.y));
    // Before the split: three braided strands, the sequence going through the network.
    float strand = floor(seed.x * 3.0);
    float angle = flow * 17.0 - uTime * 0.35 + strand * 2.0 * PI / 3.0;
    float tube = 0.018 + 0.012 * sin(flow * 40.0 - uTime);
    vec2 braid = vec2(sin(angle), cos(angle)) * 0.13 + vec2(seed.w, seed.z * 4.0 - 2.0) * tube;
    // After it: one lane per prediction.
    float swap = smoothstep(0.0, 1.0, clamp(uModel * 1.6 - seed.z * 0.6, 0.0, 1.0));
    float lane = mix(laneY(s.z, uShareA, seed.y), laneY(s.w, uShareB, seed.y), swap);
    float split = smoothstep(0.34, 0.62, flow + (seed.x - 0.5) * 0.05);
    p = vec3((flow - 0.5) * slot.z, mix(braid.x, lane, split) * slot.w, mix(braid.y, (seed.x - 0.5) * 0.08, split) * slot.w);
  } else {
    vec4 s = texelFetch(uPlates, id, 0);
    bool calm = form == 4;
    vec2 q = calm ? s.zw : s.xy;
    q = turn(q, calm ? 0.785 + uTime * 0.006 : 0.35 + uTime * 0.018);
    float tilt = calm ? 1.24 : 0.86;
    float size = calm ? max(slot.z * 0.42, slot.w * 0.9) : min(slot.z, slot.w) * 0.46;
    // The plate never fully stops: grains hop by a pixel or so.
    float hop = abs(sin(uTime * (3.0 + seed.x * 4.0) + seed.y * 40.0)) * (calm ? 0.5 : 1.8) * seed.z;
    p = vec3(q.x, q.y * cos(tilt), -q.y * sin(tilt)) * size + vec3(0.0, hop, 0.0);
  }
  return p + vec3(slot.xy, 0.0);
}

Grain place(ivec2 id) {
  vec4 seed = texelFetch(uSeeds, id, 0);
  int from = int(clamp(floor(uStage), 0.0, 3.0));
  float t = clamp(uStage - float(from), 0.0, 1.0);
  float flowA, flowB;
  vec3 a = formAt(from, id, seed, flowA);
  vec3 b = formAt(from + 1, id, seed, flowB);

  // Every change has its own order, and pours through its own point. Low orders leave first.
  float order;
  vec4 into = uSlots[from + 1];
  vec2 mouth;           // where the stream is narrowest
  float narrow;         // how strongly it is drawn there
  float swirl;          // how much the air moves the grains
  if (from == 0) {
    order = clamp((b.y - into.y) / into.w + 0.5, 0.0, 1.0);  // the body fills from the feet
    mouth = into.xy + vec2(0.0, into.w * 0.62);
    narrow = 0.62; swirl = 34.0;
  } else if (from == 1) {
    order = flowB;  // the start of the sequence fills first
    mouth = into.xy + vec2(into.z * 0.36, into.w * 0.8);
    narrow = 0.9; swirl = 30.0;
  } else if (from == 2) {
    order = clamp(length(b.xy - into.xy) / into.w * 1.6, 0.0, 1.0);  // sand spreads from the middle
    mouth = into.xy + vec2(0.0, into.w * 0.9);
    narrow = 0.95; swirl = 22.0;
  } else {
    order = length(texelFetch(uPlates, id, 0).xy) * 0.7;
    mouth = mix(a.xy, b.xy, 0.5);
    narrow = 0.0; swirl = 9.0;
  }
  order = mix(order, seed.x, from == 3 ? 0.12 : 0.42);

  const float span = 0.48;  // each grain's trip takes about half of the scroll distance
  float local = clamp((t - order * (1.0 - span)) / span, 0.0, 1.0);
  float ease = local * local * local * (local * (local * 6.0 - 15.0) + 10.0);
  // Falling speeds up. Sideways motion leads and the drop follows: that lag reads as weight.
  float drop = from == 3 ? ease : mix(ease, local * local, 0.45 * (1.0 - local));

  // A quadratic curve from the old place to the new one, bent towards the mouth.
  vec2 loose = (vec2(seed.y, seed.z) - 0.5) * vec2(0.16, 0.3) * into.w;
  vec2 bend = mix((a.xy + b.xy) * 0.5, mouth + loose, narrow);
  float air = sin(local * PI);
  vec3 p;
  p.x = mix(mix(a.x, bend.x, ease), mix(bend.x, b.x, ease), ease);
  p.y = mix(mix(a.y, bend.y, drop), mix(bend.y, b.y, drop), drop);
  p.z = mix(a.z, b.z, ease);
  vec3 drift = vec3(
    sin(p.y * 0.011 + seed.y * 5.0) + 0.6 * sin(p.y * 0.027 + 2.0),
    cos(p.x * 0.010 + seed.z * 5.0),
    sin(p.x * 0.008 + seed.x * 6.0) * 1.6);
  p += drift * swirl * air * (0.35 + seed.z);

  return Grain(p, ease, mix(from == 2 ? flowA : 0.5, from == 1 ? flowB : 0.5, ease));
}

vec2 project(vec3 p, out float zoom) {
  zoom = uDepth / max(uDepth - p.z, uDepth * 0.2);
  return p.xy * zoom;
}
