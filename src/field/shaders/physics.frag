// One texel per grain: xy = offset from its place, zw = velocity. Pixels and seconds.
uniform sampler2D uState;
uniform vec4 uPointer;   // xy position, zw velocity
uniform float uPresence; // fades in and out as the pointer arrives and leaves
uniform float uReach;
uniform float uPush;     // 1 on the name, gentle on the figure so pointing doesn't hide a muscle
uniform float uDelta;
out vec4 result;

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 state = texelFetch(uState, id, 0);
  vec4 seed = texelFetch(uSeeds, id, 0);
  vec2 offset = state.xy, velocity = state.zw;

  float zoom;
  vec2 home = project(place(id).pos, zoom);
  vec2 away = home + offset - uPointer.xy;
  float dist = max(length(away), 1.0);
  float near = exp(-dist * dist / (uReach * uReach));

  float speed = min(length(uPointer.zw), 2400.0);
  vec2 force = away / dist * near * (1500.0 + speed * 2.6);   // push out of the way
  force += uPointer.zw * near * 3.2;                          // and drag along
  force *= uPush * uPresence / (0.6 + seed.z);                        // heavy grains move less
  force += -offset * 46.0 - velocity * 8.5;                   // damped spring home

  velocity += force * uDelta;
  offset += velocity * uDelta;
  result = vec4(clamp(offset, -900.0, 900.0), clamp(velocity, -4000.0, 4000.0));
}
