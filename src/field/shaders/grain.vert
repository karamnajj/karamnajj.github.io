uniform sampler2D uState;
uniform sampler2D uFigureNormal;
uniform vec2 uView;
uniform float uPixelRatio;
uniform float uGrains[5];    // grain diameter per form, in pixels
uniform float uArrive;      // 0 to 1 once, when the field first appears
uniform vec3 uRegions[20];
uniform float uHover;       // region index, -1 for none
uniform float uHoverMix;
uniform vec4 uQuiet[28];    // text rectangles: centre and half size
uniform int uQuietCount;
uniform vec3 uInk;
uniform vec3 uGround;
uniform vec3 uTruth[3];
out vec3 vColor;
out float vAlpha;

void main() {
  int side = textureSize(uSeeds, 0).x;
  ivec2 id = ivec2(gl_VertexID % side, gl_VertexID / side);
  vec4 seed = texelFetch(uSeeds, id, 0);
  vec4 state = texelFetch(uState, id, 0);
  Grain g = place(id);

  float zoom;
  vec2 screen = project(g.pos, zoom) + state.xy;
  int from = int(clamp(floor(uStage), 0.0, 3.0));
  float asFigure = from == 0 ? g.travel : from == 1 ? 1.0 - g.travel : 0.0;
  float asStream = from == 1 ? g.travel : from == 2 ? 1.0 - g.travel : 0.0;
  float asPlate = from == 2 ? g.travel : from == 3 ? 1.0 : 0.0;

  // Figure: light it, and drop what faces away so the far side doesn't show through.
  vec4 body = texelFetch(uFigure, id, 0);
  vec3 normal = texelFetch(uFigureNormal, id, 0).xyz;
  normal.xz = turn(normal.xz, -uYaw);
  int region = int(body.w + 0.5);
  float facing = smoothstep(-0.02, 0.28, normal.z);
  float light = clamp(dot(normal, normalize(vec3(-0.5, 0.65, 0.6))), 0.0, 1.0);
  vec3 pigment = region == 0 ? mix(uInk, uGround, 0.32) : uRegions[region];
  float picked = region > 0 && abs(float(region) - uHover) < 0.5 ? 1.0 : 0.0;
  vec3 flesh = mix(pigment * 0.5, mix(pigment, uGround, 0.16), smoothstep(0.05, 0.85, light));
  flesh = mix(flesh, mix(flesh, uGround, 0.62), uHoverMix * (1.0 - picked));

  // Sequence: colour is the true label.
  vec3 truth = uTruth[int(texelFetch(uSequence, id, 0).y + 0.5)];

  // A brushed grain shows the pigment it will carry in the figure.
  float brushed = smoothstep(4.0, 60.0, length(state.xy)) * (region > 0 ? 1.0 : 0.0);
  vec3 color = mix(uInk, uRegions[max(region, 1)], brushed * (1.0 - asPlate) * 0.9);
  color = mix(color, flesh, asFigure);
  color = mix(color, truth, asStream);

  float alpha = mix(1.0, facing, asFigure);
  alpha *= mix(1.0, smoothstep(0.0, 0.06, g.flow) * smoothstep(1.0, 0.95, g.flow), asStream);
  alpha *= smoothstep(seed.x * 0.5, seed.x * 0.5 + 0.5, uArrive);

  // Text protection: inside a text rectangle grains all but vanish.
  float clear = 1.0;
  for (int i = 0; i < uQuietCount; i++) {
    vec2 d = abs(screen - uQuiet[i].xy) - uQuiet[i].zw;
    float away = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    // Each grain has its own reach, so the clearing has a loose edge and not a box around it.
    clear = min(clear, smoothstep(4.0, 14.0 + 96.0 * seed.y, away));
  }
  alpha *= mix(0.035, 1.0, clear);

  float size = mix(uGrains[from], uGrains[from + 1], g.travel) * mix(0.75, 1.3, seed.z * seed.z);
  gl_PointSize = max(size * zoom * uPixelRatio, 1.0);
  vColor = color;
  vAlpha = alpha;
  bool hidden = alpha < 0.01 || any(greaterThan(abs(screen), uView * 0.5 + 12.0));
  gl_Position = hidden ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(screen / (uView * 0.5), 0.0, 1.0);
}
