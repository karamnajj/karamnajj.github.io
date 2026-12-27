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

  // Every change has its own order. Low values leave first.
  float order;
  float sag = 0.0;      // how far the path dips, in pixels
  float swirl = 0.0;    // how much the air moves them
  if (from == 0) {
    order = clamp((b.y - uSlots[1].y) / uSlots[1].w + 0.5, 0.0, 1.0);  // body fills from the feet
    sag = -70.0; swirl = 46.0;
  } else if (from == 1) {
    order = 1.0 - clamp((a.y - uSlots[1].y) / uSlots[1].w + 0.5, 0.0, 1.0);  // unravels from the head
    sag = 60.0; swirl = 70.0;
  } else if (from == 2) {
    order = 1.0 - flowA;  // the front of the stream leaves first
    sag = -40.0; swirl = 34.0;
  } else {
    order = length(texelFetch(uPlates, id, 0).xy) * 0.7;  // from the middle of the plate out
    sag = 26.0; swirl = 18.0;
  }
  order = mix(order, seed.x, 0.38);

  const float span = 0.5;   // each grain's trip takes half of the scroll distance
  float local = clamp((t - order * (1.0 - span)) / span, 0.0, 1.0);
  float ease = local * local * local * (local * (local * 6.0 - 15.0) + 10.0);
  // Sideways motion leads, the vertical follows: that lag is what reads as weight.
  float late = smoothstep(0.12, 1.0, local);
  late = from == 0 || from == 2 ? late * late * (2.0 - late) : ease;

  float air = sin(local * PI);
  vec3 p = vec3(mix(a.x, b.x, ease), mix(a.y, b.y, late), mix(a.z, b.z, ease));
  vec3 drift = vec3(
    sin(p.y * 0.011 + seed.y * 5.0) + 0.6 * sin(p.y * 0.027 + 2.0),
    cos(p.x * 0.010 + seed.z * 5.0),
    sin(p.x * 0.008 + seed.x * 6.0) * 1.6);
  p += drift * swirl * air * (0.35 + seed.z);
  p.y += sag * air * (0.4 + seed.y);

  return Grain(p, ease, mix(from == 2 ? flowA : 0.5, from == 1 ? flowB : 0.5, ease));
}

vec2 project(vec3 p, out float zoom) {
  zoom = uDepth / max(uDepth - p.z, uDepth * 0.2);
  return p.xy * zoom;
}
