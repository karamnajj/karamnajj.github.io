precision highp float;
uniform float uPlateEdge;  // device pixels from the bottom, where the dark section starts
uniform vec3 uSand;
in vec3 vColor;
in float vAlpha;
out vec4 result;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = dot(p, p);
  float edge = fwidth(r) + 0.08;
  float cover = 1.0 - smoothstep(1.0 - edge, 1.0, r);
  if (cover * vAlpha < 0.01) discard;
  // Below the edge the page is a black plate, so ink turns to sand. Per pixel, so a grain
  // on the border is half and half.
  float onPlate = step(gl_FragCoord.y, uPlateEdge);
  vec3 lit = mix(uSand, vColor * 1.5, clamp((max(vColor.r, max(vColor.g, vColor.b)) - 0.2) * 1.4, 0.0, 0.75));
  vec3 color = mix(vColor, lit, onPlate);
  float a = cover * vAlpha;
  result = vec4(color * a, a);
}
