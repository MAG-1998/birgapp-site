// GLSL for the garden: film frames bent by movement and depth, the phone's glass, the pollen.
const head = `#version 300 es
precision highp float;
float down(float from, float to, float x) { return 1. - smoothstep(from, to, x); }      // 1 up to "from", 0 after "to"
`;

export const FULL_VS = head + `
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

// Reads the small map of a frame: panel 0 and 1 movement, panel 2 nearness (1/depth).
const MAP = `
uniform vec2 uMap;
float panel(sampler2D m, vec2 uv, float k) { float h = .5 / uMap.y; return texture(m, vec2(clamp(uv.x, .5 / uMap.x, 1. - .5 / uMap.x), (clamp(uv.y, h, 1. - h) + k) / 3.)).r; }`;

export const FILM_FS = head + `
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB, uMA, uMB;
uniform vec3 uSA, uSB;            // scale of movement x, y and of nearness
uniform vec4 uCover;              // screen point to picture point: scale, offset
uniform vec4 uNight;              // how dark the left side, the foot, the top and all of it are, where words stand
uniform vec3 uWave;               // a touch: where, and how many seconds ago
uniform vec2 uShift, uPointer, uRes, uHeart;
uniform vec2 uSlide;              // from A to B the lens also slides sideways; the map of movement does not know of it
uniform float uT, uNear, uTime, uWipe, uGlow, uLift, uFine, uEnd, uRise; uniform vec2 uBase;
uniform mat3 uNow, uToA, uToB, uInA, uInB; uniform float uGlass;   // the rising phone: from the picture to the phone now, in A and in B, and back; its nearness (rise.js)
${MAP}
const vec3 GREY = vec3(.3, .59, .11), GOLD = vec3(1., .74, .30), NIGHT = vec3(.018, .035, .098);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nearness(vec2 p) { return mix(panel(uMA, p, 2.) * uSA.z, panel(uMB, p, 2.) * uSB.z, uT); }
vec2 through(mat3 m, vec2 p) { vec3 q = m * vec3(p, 1.); return q.xy / q.z; }
float phone(vec2 uv, float edge) {             // 1 on the phone, 0 further than "edge" from its glass
  vec2 size = vec2(.4613, 1.), q = abs((uv - .5) * size) - size * .5 + .0625;
  return down(edge - .018, edge, length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .0625);
}
float inside(vec2 p) { return down(.485, .5, abs(p.x - .5)) * down(.485, .5, abs(p.y - .5)); }
float front(sampler2D m, vec3 s, vec2 p) { return smoothstep(1.05, 1.1, panel(m, p, 2.) * s.z / uGlass); }       // what stands before the phone: the sewn words
// Between two pictures while the phone rises: the phone from both at its own place, the rest from the picture in which it is not covered.
vec3 rising(vec2 p, vec2 mv) {
  float fA = front(uMA, uSA, p), fB = front(uMB, uSB, p), inA = phone(through(uInA, p), .062) * (1. - fA), inB = phone(through(uInB, p), .062) * (1. - fB);
  mv = mix(mv, uSlide, max(inA, inB));
  float a = (1. - uT) * (1. - inA) + 1e-4, b = uT * (1. - inB) + 1e-4;
  vec3 behind = (texture(uA, p - mv * uT).rgb * a + texture(uB, p + mv * (1. - uT)).rgb * b) / (a + b);
  vec2 uv = through(uNow, p), pa = through(uToA, uv), pb = through(uToB, uv);
  a = (1. - uT) * inside(pa) * (1. - front(uMA, uSA, pa)); b = uT * inside(pb) * (1. - front(uMB, uSB, pb));
  vec3 glass = (texture(uA, pa).rgb * a + texture(uB, pb).rgb * b + vec3(.004, .005, .010) * .02) / (a + b + .02);
  return mix(behind, glass, phone(uv, .034) * (1. - mix(fA, fB, uT)));
}
void main() {
  vec2 square = vec2(uRes.x / uRes.y, 1.);
  float alpha = 1., rim = 0.;
  if (uWipe < 1.) {               // the next shot opens like a flower
    vec2 c = (vUv - uHeart) * square;
    float a = atan(c.y, c.x) * 6. + uWipe * 1.4, r = length(c), size = smoothstep(0., .45, uWipe);
    float petal = pow(abs(cos(a)), .55) * .20 + pow(abs(sin(a)), 3.) * .07;
    float d = r - uWipe * uWipe * 2.25 * (.80 + petal) * max(1., square.x * .75);
    alpha = down(-.003, .003, d);
    rim = exp(-abs(d) * mix(420., 60., size)) * smoothstep(0., .05, uWipe) * (1. - smoothstep(.85, 1., uWipe));
    if (alpha < .003 && rim < .01) discard;
  }
  vec2 f = vUv * uCover.xy + uCover.zw;
  vec2 w = (vUv - uWave.xy) * square; float wr = length(w) + 1e-4, far = (wr - uWave.z * .75) * 11.;       // the touch runs outwards through the threads
  float ring = exp(-far * far) * exp(-uWave.z * 2.) * step(uWave.z, 3.);
  f += w / wr * ring * .016;
  vec2 p = f + uShift * (nearness(f) - uNear);
  if (uFine > .5) p = f + uShift * (nearness(p) - uNear);
  vec2 mv = (vec2(panel(uMA, p, 0.), panel(uMA, p, 1.)) - .50196) * 2.008 * uSA.xy + uSlide, pa = p - mv * uT, pb = p + mv * (1. - uT);
  vec3 c = (uRise > .5 ? rising(p, mv) : mix(texture(uA, pa).rgb, texture(uB, pb).rgb, uT)) * uLift;

  if (uFine > .5) {
    float l = dot(c, GREY), warm = clamp((c.r - c.b) * 2.2, 0., 1.), around = 0.;
    vec2 px = 2.5 / vec2(textureSize(uA, 0));
    around += dot(texture(uA, pa - px).rgb + texture(uA, pa + px).rgb, GREY) * .25;
    around += dot(texture(uA, pa + px * vec2(1., -1.)).rgb + texture(uA, pa + px * vec2(-1., 1.)).rgb, GREY) * .25;
    float tick = .5 + .5 * sin(uTime * 1.7 + p.x * 90. + p.y * 61. + uShift.x * 260.);
    c += vec3(1., .84, .54) * smoothstep(.10, .30, l - around) * warm * (tick * tick * tick * .9 + ring * 1.4);   // gold catches the light
  }
  vec2 q = (vUv - uPointer) * square;
  c *= 1. + uGlow * exp(-dot(q, q) * 5.) + ring * .55;                                                          // the lantern in your hand

  float day = (1. - uNight.x * down(.12, .66, vUv.x)) * (1. - uNight.y * smoothstep(.42, .92, vUv.y))
            * (1. - uNight.z * down(.02, .52, vUv.y)) * (1. - uNight.w);
  c = mix(NIGHT + c * .10, c, day);
  c = mix(c, NIGHT, uBase.y * .88 * smoothstep(uBase.x - .045, uBase.x + .02, vUv.y));      // behind the words under "bir" and "gap"
  c = mix(c, NIGHT, max(uEnd * smoothstep(.84, .965, f.y), min(1., uEnd * 2.) * smoothstep(.985, 1., f.y)));         // on squarish screens the picture ends above the foot of the page
  vec2 v = vUv - .5; c *= 1. - dot(v, v) * .42;
  c += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 160.;
  o = vec4(c * alpha + rim * GOLD, alpha + rim * .6 * (1. - alpha));
}`;

export const GLASS_VS = head + `
uniform vec4 uCorner[4];           // clip x, y and distance
out vec2 vUv;
void main() { vec4 c = uCorner[gl_VertexID]; vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(c.xy * c.z, 0., c.z); }`;

export const GLASS_FS = head + `
in vec2 vUv; out vec4 o;
uniform sampler2D uFrom, uTo; uniform float uStep, uOn, uTilt; uniform vec3 uFoot;
// Four crisp samples inside the pixel: small letters stay readable.
vec3 crisp(sampler2D t, vec2 uv) { vec2 a = dFdx(vUv), b = dFdy(vUv); return .25 * (texture(t, uv + a * .125 + b * .375, -1.1).rgb + texture(t, uv - a * .375 + b * .125, -1.1).rgb + texture(t, uv + a * .375 - b * .125, -1.1).rgb + texture(t, uv - a * .125 - b * .375, -1.1).rgb); }
void main() {
  vec2 size = vec2(.4613, 1.), q = abs((vUv - .5) * size) - size * .5 + .0625; float d = length(max(q, 0.)) - .0625, e = fwidth(d);
  float k = uStep * uStep * (3. - 2. * uStep), x = 1. - k;               // the next screen slides over, as in the app
  vec3 a = crisp(uFrom, vec2(vUv.x + k * .28, vUv.y)) * (1. - .45 * k), b = crisp(uTo, vec2(vUv.x - x, vUv.y));
  vec3 c = vUv.x > x ? b : a * (1. - .35 * k * exp((vUv.x - x) * 14.));
  float sheen = down(0., .16, abs(vUv.x * .5 + vUv.y * .32 - .18 - uTilt)); c = c * .965 + sheen * .035;
  c = mix(c, vec3(.022, .042, .11), uFoot.x * down(.20 + uFoot.z, .36 + uFoot.z, gl_FragCoord.y / uFoot.y));     // on tablets the words stand over its lower end
  o = vec4(c, 1.) * down(-1.6 * e, 0., d) * uOn;
}`;

export const POLLEN_VS = head + `
layout(location = 0) in vec4 aSeed;
uniform vec3 uLo, uHi, uPos; uniform vec4 uQuat, uCover, uLens;   // lens: zoom, shift x, shift y, longer side / width
uniform vec2 uShift, uRes, uAspect; uniform float uNear, uTime, uPx, uAmount, uLeft; uniform sampler2D uMA; uniform vec3 uSA;
out float vA; out vec3 vC; out float vSoft;
${MAP}
void main() {
  vec3 w = fract(aSeed.xyz + uTime * vec3(.006, -.004, .005) * (.4 + aSeed.w)); vec3 p = mix(uLo, uHi, w);
  p += .22 * sin(uTime * (.25 + aSeed.w * .4) + aSeed.yzx * 40.);
  vec3 d = p - uPos; vec4 q = vec4(-uQuat.xyz, uQuat.w); vec3 t = 2. * cross(q.xyz, d); vec3 v = d + q.w * t + cross(q.xyz, t);
  float z = -v.z; gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vA = 0.; vC = vec3(0.); vSoft = 1.;
  if (z < .5 || aSeed.w > uAmount) return;
  vec2 f = vec2(.5) + (v.xy / z * uLens.x - uLens.yz) * uAspect * vec2(1., -1.);
  float n = 1. / z, scene = panel(uMA, f, 2.) * uSA.z; f -= uShift * (n - uNear);
  vec2 s = (f - uCover.zw) / uCover.xy; gl_Position = vec4(s.x * 2. - 1., 1. - s.y * 2., 0., 1.);
  float blur = abs(n - uNear) * 62. * uPx, core = (1.3 + 2.2 * fract(aSeed.w * 7.)) * uPx * clamp(n * 6., .5, 2.); float size = min(core + blur, 64. * uPx); gl_PointSize = size;
  float edge = smoothstep(0., .06, w.x) * down(.94, 1., w.x) * smoothstep(0., .06, w.y) * down(.94, 1., w.y) * smoothstep(0., .1, w.z) * down(.9, 1., w.z);
  vA = edge * (1. - uLeft * down(.2, .62, s.x)) * clamp(pow(core / size, 1.15) * 1.5, .035, 1.) * smoothstep(scene * .97, scene * 1.04, n) * (.55 + .45 * sin(uTime * (.6 + aSeed.x) + aSeed.y * 30.));
  vC = mix(vec3(1., .78, .38), vec3(.62, .95, .88), step(.72, fract(aSeed.w * 13.))); vSoft = clamp(3. / size, .04, .5);
}`;

export const POLLEN_FS = head + `
in float vA; in vec3 vC; in float vSoft; out vec4 o;
void main() { float r = length(gl_PointCoord - .5) * 2.; float a = down(1. - vSoft * 2., 1., r) * (.75 + .35 * r); o = vec4(vC * a * vA, 0.); }`;
