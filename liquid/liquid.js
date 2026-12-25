// Made by tools/build.mjs from src/js. Change the files there.
(() => {
'use strict';
const room = {};
room['poses'] = (() => {
const lin = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
const win = (u, a, b) => ease(clamp((u - a) / (b - a)));
const WORLDS = {
night: ['#0f6c66', '#021110', 1, '#f1fbf7', 1], teal: ['#28bfaa', '#28bfaa', 0, '#04211e', .30],
day: ['#eff6f2', '#cfe2dc', 0, '#06201d', .55], garnet: ['#6a1024', '#23040c', 1, '#fff1ec', .8],
};
const DROPS = [
{ c: '#2b55e6', d: [.84, .86, -.35, .36], m: [.66, .98, -.3, .24] },
{ c: '#f79a14', d: [.10, .72, .10, .30], m: [-.62, .92, .1, .22] },
{ c: '#17a35f', d: [.97, .02, -.25, .22], m: [.93, .55, -.2, .13] },
{ c: '#d3173c', d: [.48, .36, .00, .62], m: [.12, .74, 0, .40] },
{ c: '#12c4b4', d: [.82, -.06, .25, .32], m: [.60, .22, .2, .24] },
{ c: '#f7e9d2', d: [.03, -.13, .50, .25], m: [-.30, .22, .4, .17] },
{ c: '#ff7d96', d: [.24, .02, .35, .17], m: [-.80, .40, .2, .10] },
{ c: '#ffc93a', d: [-.30, .52, .25, .11], m: [-.10, 1.36, .1, .08] },
{ c: '#7a0f2b', d: [.40, 1.12, -.10, .16], m: [.95, .92, 0, .09] },
].map((d) => ({ ...d, l: lin(d.c) }));
const LOGO = { half: [1, 1], rad: [1, 1, 1, .035], slab: [.28, .27, .11], hole: [1, 1, 0], shack: [0, .24, .05, .3], alb: lin('#ffffff'), mat: [.10, 0, 0, .35], wob: .004 };
const PHONE = { half: [.53, 1.114], rad: [.165, .165, .165, .165], slab: [.052, .036, 0], hole: [0, 1, 0], shack: [0, .24, .05, .3], alb: lin('#0f4a47'), mat: [0, .85, 1, .15], wob: 0 };
const LOCK = { half: [.74, .60], rad: [.25, .25, .25, .25], slab: [.27, .20, .05], hole: [1, .54, .0], shack: [1, .40, .105, .80], alb: lin('#f3fffb'), mat: [.94, 0, 0, .8], wob: .003 };
const BALL = { half: [.6, .6], rad: [.6, .6, .6, .6], slab: [.6, .6, 0], hole: [0, .5, 0], shack: [0, .24, .05, .2], wob: .016 };
const RED = { ...BALL, alb: lin('#d3173c'), mat: [.62, 0, 0, .5] };
const DOT = { ...BALL, alb: lin('#ffffff'), mat: [.10, 0, 0, .3], wob: 0 };
const at = (x, y, z, s, yaw, pitch, roll) => ({ pos: [x, y, z], s, rot: [yaw, pitch, roll] });
const STOPS = {
wide: [
{ ...LOGO, half: [.04, .04], rad: [.04, .04, .04, .04], slab: [.04, .04, 0], hole: [0, 1, 0], ...at(.42, .1, 0, .9, 0, 0, 0) },
{ ...LOGO, ...at(-.065, .12, 0, .84, -.24, .10, 0) },
{ ...PHONE, ...at(.50, -.02, 0, 1.10, -.46, .10, .05) },
{ ...PHONE, ...at(-.46, .26, .3, 1.32, .44, -.10, -.05) },
{ ...PHONE, ...at(.48, .16, .2, 1.24, -.40, -.06, .06) },
{ ...PHONE, ...at(.50, .20, .4, 1.40, -.24, .20, -.09) },
{ ...LOCK, ...at(.52, -.24, 0, 1.18, -.26, .10, .05) },
{ ...LOCK, ...at(.72, -.10, 0, .72, -.40, .14, -.08) },
{ ...RED, ...at(-.60, -.88, 0, .66, 0, 0, 0) },
{ ...DOT, ...at(0, 0, 0, .2, 0, 0, 0) },
],
tall: [
{ ...LOGO, half: [.04, .04], rad: [.04, .04, .04, .04], slab: [.04, .04, 0], hole: [0, 1, 0], ...at(.1, .7, 0, .5, 0, 0, 0) },
{ ...LOGO, ...at(.02, .42, 0, .48, -.26, .10, 0) },
{ ...PHONE, ...at(.05, .98, 0, .92, -.34, .08, .05) },
{ ...PHONE, ...at(-.17, .99, 0, .94, .34, -.04, -.04) },
{ ...PHONE, ...at(.04, 1.00, 0, .92, -.32, .02, .05) },
{ ...PHONE, ...at(.0, .90, 0, .84, -.20, .12, -.06) },
{ ...LOCK, ...at(.02, .66, 0, .72, -.26, .10, .05) },
{ ...LOCK, ...at(.02, .66, 0, .72, -.50, .14, -.04) },   // on phones it leaves with the page (see lift in main.js)
{ ...RED, ...at(.42, 1.14, 0, .46, 0, 0, 0) },
{ ...DOT, ...at(0, 0, 0, .2, 0, 0, 0) },
],
};
const PASS = [
{ all: [.30, .82], half: [.22, .68], hole: [.66, .98], pos: [.1, .8] },
{ all: [.16, .70], hole: [.06, .36], half: [.16, .66], rad: [.2, .66], alb: [.56, .70], mat: [.36, .62], pos: [.14, .86], rot: [.05, .92] },
{ all: [.12, .9] }, { all: [.12, .9] }, { all: [.12, .9] },
{ all: [.38, .80], pos: [.2, .92], rot: [.2, .95], shack: [.60, .92], hole: [.62, .90], alb: [.30, .42] },
{ all: [.0, .62] },
{ all: [.20, .74], shack: [.06, .42], hole: [.06, .40], alb: [.30, .62], mat: [.30, .7], pos: [.08, .64] },
{ all: [.2, .7], pos: [.34, 1], s: [.2, 1], alb: [.35, .7] },
];
const FLOOD = { 0: [.24, .62], 1: [.16, .54], 5: [.42, .78], 7: [.30, .72], 8: [.20, .62], tall: { 0: [.15, .50], 1: [.10, .50], 7: [.24, .66] } };
function bodyAt(stops, i, u) {
const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)], w = PASS[i] || PASS[0], out = {};
for (const k in a) {
const [p, q] = w[k] || w.all, t = win(u, p, q);
out[k] = Array.isArray(a[k]) ? a[k].map((v, j) => mix(v, b[k][j], t)) : mix(a[k], b[k], t);
}
if (i === 1) { out.half[1] = mix(a.half[1], b.half[1], win(u, .10, .50)); out.half[0] = mix(a.half[0], b.half[0], win(u, .26, .74)); }
if (i === 5) out.slab = out.slab.map((v, j) => mix(a.slab[j], b.slab[j], win(u, .34, .66)));
if (i === 7 && stops.wide) { out.pos[1] = mix(a.pos[1], b.pos[1], win(u, .0, .46)); out.pos[0] = mix(a.pos[0], b.pos[0], win(u, .26, .80)); }
const part = (n, p, q) => { out.mat[n] = mix(a.mat[n], b.mat[n], win(u, p, q)); };
if (i === 1) { part(1, .54, .70); part(2, .35, .57); }
if (i === 5) { part(0, .32, .48); part(1, .30, .42); part(2, .38, .56); part(3, .36, .56); }
if (i === 3) out.rot[0] += Math.PI * 2 * win(u, .08, .92) * -1;
const live = [.9, 1, 0, 0, 0, .9, .3, 1, .8][i] || 0;
const [w0, w1] = i === 1 ? [.05, .74] : i === 5 ? [.40, .98] : [.05, .95];
out.wob += .035 * live * Math.sin(Math.PI * win(u, w0, w1)) ** 2;
return out;
}

return { lin, clamp, mix, ease, win, WORLDS, DROPS, STOPS, FLOOD, bodyAt };
})();
room['drops'] = (() => {
const { DROPS, clamp, mix, win } = room['poses'];
const N = DROPS.length;
const SEAL = [[-.47, .23, .15], [.47, -.10, .17], [.36, -.41, .11], [-.49, -.13, .14], [.45, .27, .13], [-.33, -.41, .12], [-.27, .44, .075], [.23, .46, .065], [.02, -.47, .07]];
class Drops {
constructor() {
this.d = DROPS.map((s) => ({ p: null, v: [0, 0, 0], r: 0, rv: 0, s, c: s.l.slice() }));
this.tag = [0, 0, 0]; this.pos = new Float32Array(N * 4); this.col = new Float32Array(N * 3); this.count = N; this.hot = -1;
}
want(k, T, t, b, W, tall, m) {
const s = DROPS[k], i = Math.min(8, Math.floor(T)), u = T - i, m0 = tall ? s.m : s.d, q = this.room ?? 1, h = [m0[0] * (this.short ? .66 : 1), 1.6 - (1.6 - m0[1]) * q, m0[2], m0[3] * q ** .75], a = k * 2.399;
const drift = [Math.sin(t * .31 + a) * .10 + Math.sin(t * .17 + a * 3) * .07, Math.cos(t * .27 + a * 2) * .12, Math.sin(t * .23 + a) * .12].map((x) => x * (tall ? .6 : 1) * q);
const c = b.pos; if (k < 3) this.tag[k] = 0;
if (T < 1.02) {
const g = win(u, .10 + k * .012, .52 + k * .015), ang = g * 1.7;
let x = h[0] * W + drift[0] - c[0] * g, y = h[1] + drift[1] - c[1] * g;
if (g > 0) { const cs = Math.cos(ang), sn = Math.sin(ang), k2 = 1 - g * .72; const x2 = (x * cs - y * sn) * k2, y2 = (x * sn + y * cs) * k2; x = mix(x, x2, g); y = mix(y, y2, g); }
const gone = win(u, .52, .86);
return [x + c[0] * g, y + c[1] * g, h[2] * (1 - g) + drift[2] * (1 - g), T >= 1 ? 0 : h[3] * mix(1, .0, gone) * (1 + g * .1), win(u, .40, .72) * .92];
}
const near = tall ? .62 : 1, far = tall ? Math.max(1, b.s / .74) : 1, side = [[-.86, .62, .15, .15], [-.98, -.10, .25, .20], [-.70, -.86, .1, .13]][k];
const orbit = (sx, r) => side ? [c[0] + sx * side[0] * near * far + drift[0] * .5, c[1] + (tall ? (side[1] * .6 - .28) * b.s / .92 : side[1]) + drift[1] * .5, side[2], r * near, 0] : null;
if (side && T < 4.6) {
const out = win(T, 1.60, 1.95), back = k === 1 ? win(T, 3.55, 4.05) : win(T, 2.2 + k * .1, 2.75 + k * .05);
const sx = k === 1 ? mix(1, -1, win(T, 2.2, 2.9)) : 1, e = out * (1 - back);
this.tag[k] = win(e, .8, 1) * (k === 1 ? 1 - win(T, 2.25, 2.4) + win(T, 2.8, 2.95) : 1);
const o = orbit(sx, side[3] * e); return [mix(c[0], o[0], e), mix(c[1], o[1], e), o[2] * e - .12 * (1 - e), side[3] * near * b.s * win(e, .25, .9), 0];
}
const seal = SEAL[k], on = win(T, 5.32, 5.62), one = win(T, 7.12, 7.5), away = 1 - one;
const x = (seal[0] + Math.sin(t * .5 + a) * .018) * away, y = (seal[1] + Math.cos(t * .43 + a * 2) * .018) * away, z = Math.sin(a * 2 + t * .3) * .05 * away;
return [...[0, 1, 2].map((n) => c[n] + b.s * (m[n] * x + m[3 + n] * y + m[6 + n] * z)), T > 7.6 ? 0 : seal[2] * b.s * on * (1 + one * 1.6) * (k === this.hot ? 1.34 : 1), 0, win(T, 7.15, 7.5)];
}
step(dt, T, t, b, W, tall, ptr, m) {
const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; let still = true, last = 0;
for (let k = 0; k < N; k++) {
const o = this.d[k], w = this.want(k, T, t, b, W, tall, m), free = T < 1 ? 1 - win(T, .05, .5) : 0;
if (ptr.pop && o.p && T < .5) {
const dx = o.p[0] - ptr.pop[0], dy = o.p[1] - ptr.pop[1], l = Math.hypot(dx, dy) + .05, push = 5.5 * Math.exp(-l * l / 2.2);
o.v[0] += dx / l * push; o.v[1] += dy / l * push; o.v[2] += (k % 3 - 1) * push * .3;
}
if (!o.p) { o.p = w.slice(0, 3); o.r = w[3]; }
const tight = T > 4.6 ? 90 : 34 - free * 20, damp = T > 4.6 ? 19 : 8.6 - free * 3.2;
for (let j = 0; j < n; j++) {
const f = [0, 1, 2].map((x) => (w[x] - o.p[x]) * tight - o.v[x] * damp);
if (ptr.on > .01 && free > 0) {
const dx = ptr.x - o.p[0], dy = ptr.y - o.p[1], l = Math.hypot(dx, dy) + 1e-3, pull = free * ptr.on * 15 * Math.exp(-l * l / (tall ? .6 : 1.3));
f[0] += dx / l * pull * clamp(l * 4); f[1] += dy / l * pull * clamp(l * 4); f[2] += (.1 - o.p[2]) * pull;
}
for (let x = 0; x < 3; x++) { o.v[x] += f[x] * h; o.p[x] += o.v[x] * h; }
o.rv += ((w[3] - o.r) * 60 - o.rv * 11) * h; o.r += o.rv * h;
}
if (T > 4.6) for (let x = 0; x < 3; x++) { o.p[x] = mix(o.p[x], w[x], .5); }
const r = Math.max(0, o.r); if (r >= .02) last = k + 1; if (Math.abs(o.v[0]) + Math.abs(o.v[1]) + Math.abs(o.rv) > .003) still = false;
this.pos.set(r < .02 ? [0, 0, -90, 0] : [o.p[0], o.p[1], o.p[2], r], k * 4);
this.col.set(o.s.l.map((c, x) => mix(mix(c, 1, w[4]), DROPS[3].l[x], T > 7 ? w[5] : 0)), k * 3);
}
this.count = last; ptr.pop = null; return still;
}
}

return { Drops };
})();
room['screen'] = (() => {
const { clamp, win } = room['poses'];
const NAMES = ['s-inbox', 's-chat', 's-history', 's-key', 's-lock'], url = (n) => `${document.body.dataset.img}${n}.webp`;
const frames = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
class Screen {
constructor() {
const el = this.el = document.createElement('div'); el.id = 'glass'; el.setAttribute('aria-hidden', 'true');
this.img = NAMES.map((n, i) => { const im = new Image(); im.alt = ''; im.decoding = 'async'; im.width = 786; im.height = 1704; im.style.zIndex = i; el.append(im); return im; });
for (const c of ['tap', 'sheen']) { const d = document.createElement('div'); d.className = c; d.style.zIndex = 9; el.append(d); this[c] = d; }
document.body.append(el); this.loaded = 0; this.key = '';
}
async load(tell) {
if (this.loaded++) return;
for (const [i, im] of this.img.entries()) { im.src = url(NAMES[i]); await im.decode().catch(() => {}); im.there = im.naturalWidth > 1; this.key = ''; tell(); await new Promise((r) => setTimeout(r, 200)); }
}
async warmUp(flood, hero) {
this.busy = true; const el = this.el.style, old = flood.style.cssText;
this.img.forEach((i) => { i.src = url(NAMES[0]); }); await Promise.race([Promise.all(this.img.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 1200))]);
el.cssText += ';visibility:visible;opacity:.01;transform:matrix3d(.6,.05,0,.0002,-.05,.6,0,.0001,0,0,1,0,200,40,0,1)';
this.tap.style.opacity = .3; this.sheen.style.transform = 'translateX(20%)'; await frames(3);
this.img.forEach((i, n) => { i.style.visibility = 'visible'; i.style.clipPath = n ? `circle(${50 - n * 9}% at 50% 60%)` : 'none'; }); await frames(3);
flood.style.cssText = 'visibility:visible;opacity:.01;clip-path:circle(60px at 50% 50%)'; if (scrollY < 40) hero.style.clipPath = 'circle(300vmax at 50% 50%)'; await frames(3); hero.style.clipPath = '';
this.img.forEach((i) => { i.style.visibility = 'hidden'; }); this.tap.style.opacity = 0; el.opacity = 1; el.visibility = 'hidden';
flood.style.cssText = old; this.busy = false; this.key = ''; this.shown = false;
}
hide() { this.el.style.visibility = 'hidden'; this.shown = false; }
size(w) { this.w = Math.round(w); this.h = Math.round(w * 2.168); this.el.style.width = this.w + 'px'; this.el.style.height = this.h + 'px'; }
place(T, b, m, vw, vh, span, cam) {
if (this.busy) return;
const lit = win(T, 1.60, 1.84) * (1 - win(T, 5.26, 5.44)), face = m[8] * (cam - b.pos[2]) - m[6] * b.pos[0] - m[7] * b.pos[1];
if (lit <= 0 || face <= .02) { if (this.shown !== false) { this.el.style.visibility = 'hidden'; this.shown = false; } return; }
const S = vh / span * cam, z = (b.slab[0] + .001) * b.s, ux = 1.0 / this.w * b.s, uy = -2.168 / this.h * b.s;
const col = (j, k) => m[j * 3 + k], o = [0, 1, 2].map((k) => b.pos[k] + col(2, k) * z - .5 * b.s * col(0, k) + 1.084 * b.s * col(1, k));
const f = (x, y, w) => [vw / 2 * w + x * S, vh / 2 * w - y * S, w];
const X = f(col(0, 0) * ux, col(0, 1) * ux, -col(0, 2) * ux), Y = f(col(1, 0) * uy, col(1, 1) * uy, -col(1, 2) * uy), O = f(o[0], o[1], cam - o[2]);
const n = (v) => +(v / O[2]).toFixed(9);
this.el.style.transform = `matrix3d(${n(X[0])},${n(X[1])},0,${n(X[2])},${n(Y[0])},${n(Y[1])},0,${n(Y[2])},0,0,1,0,${n(O[0])},${n(O[1])},0,1)`;
if (this.shown !== true) { this.el.style.visibility = 'visible'; this.shown = true; }
const chat = win(T, 2.20, 2.52), spun = T >= 3.5, hist = spun ? 1 : 0, key = win(T, 4.22, 4.62), lock = win(T, 5.04, 5.24);
const k = [lit, chat, hist, key, lock].map((v) => v.toFixed(3)).join();
this.sheen.style.transform = `translateX(${(-m[2] * 130).toFixed(1)}%)`;
if (k === this.key) return; this.key = k;
const pour = (el, v, x, y) => { el.style.visibility = v > 0 && el.there ? 'inherit' : 'hidden'; el.style.clipPath = v >= 1 ? 'none' : `circle(${(v * 146).toFixed(2)}% at ${x}% ${y}%)`; };
const out = T > 5.25;
pour(this.img[0], out ? 0 : T < 2 ? lit : 1, 50, 100); this.el.style.background = lit < 1 || !this.img[0].there ? '#05080a' : '#fff';
pour(this.img[1], spun ? 0 : chat, 34, 77.7); pour(this.img[2], out ? 0 : hist, 50, 50); pour(this.img[3], out ? 0 : key, 50, 60);
out ? pour(this.img[4], lit * .82, 50, 50) : pour(this.img[4], lock, 50, 90);
const tap = clamp((T - 2.08) / .16); this.tap.style.opacity = tap > 0 && tap < 1 ? Math.sin(tap * Math.PI) * .55 : 0; this.tap.style.transform = `scale(${(1.5 - tap * .8).toFixed(3)})`;
}
}

return { Screen };
})();
room['glsl-shape'] = (() => {
const uniforms = /* glsl */`
precision highp float;
precision highp int;
#define MAXD 9
uniform vec2 uRes;
uniform vec2 uView;
uniform float uTime, uCam, uSpan;
uniform vec4 uD[MAXD];
uniform vec3 uDC[MAXD];
uniform int uN;
uniform float uInside;
uniform float uK, uKB;
uniform float uBody;
uniform vec3 uPos; uniform mat3 uRot;
uniform vec2 uHalf; uniform vec4 uRad;
uniform vec3 uSlab;
uniform vec3 uHole;
uniform vec4 uShack;
uniform float uWob;
uniform vec3 uAlb; uniform vec4 uMat;
uniform vec3 uW0A, uW0B, uW1A, uW1B;
uniform vec3 uFlood;
uniform float uGlow;
uniform vec2 uSteps;
uniform float uLite;
uniform sampler2D uType; uniform vec4 uTypeRect; uniform float uTypeOn;
`;
const shape = /* glsl */`
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float rbox(vec2 p, vec2 b, vec4 r){
r.xy = p.x > 0. ? r.xy : r.zw; r.x = p.y > 0. ? r.x : r.y;
vec2 q = abs(p) - b + r.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r.x;
}
float one(vec2 p){
vec2 q = p; q.y -= clamp(q.y, -.535, .525);
float bar = length(q) - .175;
float top = rbox(p - vec2(.065, .33), vec2(.11, .3745), vec4(.0385, .02, .02, .02));
vec2 a = vec2(-.338, .210), ab = vec2(.36, .336);
vec2 pa = p - a; float t = clamp(dot(pa, ab) / dot(ab, ab), 0., 1.);
float arm = length(pa - ab * t) - .175;
arm = max(arm, max(p.y - .700, p.x - .175));
return min(min(bar, top), arm);
}
float drops(vec3 p){
float d = 1e3;
for (int i = min(uN, 0); i < uN; i++) { d = smin(d, length(p - uD[i].xyz) - uD[i].w, uK); }
return d;
}
float slab(vec3 q){
float d2 = rbox(q.xy, uHalf, uRad);
if (uHole.x > .002) {
float o = one((q.xy - vec2(0., uHole.z)) / uHole.y) + (1. - uHole.x) * .2;
d2 = smax(d2, -o * uHole.y, .035);
}
float e = uSlab.y, h = uSlab.x + uSlab.z * (1. - exp(min(d2, 0.) * 2.6));
vec2 w = vec2(d2, abs(q.z) - h) + e;
float d = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - e;
if (uShack.x > .002) {
float y = q.y - uShack.w; y -= clamp(y, -.34, 0.);
float a = y < 0. ? length(vec2(abs(q.x) - uShack.y, y)) : length(vec2(q.x, y)) - uShack.y;
float s = length(vec2(a, q.z)) - uShack.z;
d = smin(d, s, .13);
}
return d;
}
float ripple(vec3 p){ return uWob * (sin(p.x * 3.1 + uTime * 1.3) * sin(p.y * 2.7 - uTime * 1.1) + .5 * sin(p.y * 4.7 + p.z * 3. + uTime * 1.7)); }
float body(vec3 p){ return slab((p - uPos) * uRot / uBody) * uBody; }
float bodyAway;
float map(vec3 p){
float d = 1e3; bodyAway = 1e3;
if (uInside < .5) d = drops(p);
if (uBody > .003) { bodyAway = body(p); d = uInside < .5 ? smin(d, bodyAway, uKB) : bodyAway; }
return uWob > .0005 ? d + ripple(p) : d;
}
vec2 bounds(vec3 ro, vec3 rd){
vec2 r = vec2(1e3, -1e3);
if (uInside < .5) for (int i = min(uN, 0); i < uN; i++) {
vec3 oc = ro - uD[i].xyz; float b = dot(oc, rd), R = uD[i].w + uK * .55 + uWob * 1.6 + .02;
float h = b * b - dot(oc, oc) + R * R;
if (h > 0. && uD[i].w > .004) { h = sqrt(h); r = vec2(min(r.x, -b - h), max(r.y, -b + h)); }
}
if (uBody > .003) {
float up = uShack.x > .002 ? max(0., uShack.w + uShack.y + uShack.z - uHalf.y) : 0.;
vec3 o = (ro - uPos) * uRot, d = rd * uRot; d += step(abs(d), vec3(1e-5)) * 2e-5; o.y -= up * .5 * uBody;
vec3 b = vec3(uHalf, uSlab.x + uSlab.z) ; b.y += up * .5; b = b * uBody + uKB * .25 + uWob * 1.6 + .02;
vec3 m = 1. / d, n = m * o, k = abs(m) * b, t1 = -n - k, t2 = -n + k;
float a = max(max(t1.x, t1.y), t1.z), c = min(min(t2.x, t2.y), t2.z);
if (a < c && c > 0.) r = vec2(min(r.x, a), max(r.y, c));
}
return r;
}
`;

return { uniforms, shape };
})();
room['glsl-light'] = (() => {
const light = /* glsl */`
uniform float uLamp;
const float WALL = -1.5;
vec3 lin(vec3 c){ return c * (c * (c * .305306 + .682171) + .012523); }
vec3 srgb(vec3 c){ return max(1.055 * pow(max(c, 0.), vec3(.41666)) - .055, 0.); }
vec3 shoulder(vec3 c){ vec3 x = max(c - .68, 0.); return min(c, .68) + .32 * (1. - exp(-x / .32)); }
vec2 toPx(vec3 p){ float s = uView.y / uSpan * uCam / (uCam - p.z); return uView * .5 + vec2(p.x, -p.y) * s; }
vec3 world(vec2 px){
float t = clamp(length(px - uView * vec2(.66, .40)) / (.86 * max(uView.x, uView.y)), 0., 1.);
vec3 a = mix(uW0A, uW0B, t), b = mix(uW1A, uW1B, t);
return lin(mix(b, a, smoothstep(-110., 30., length(px - uFlood.xy) - uFlood.z)));
}
vec4 type(vec2 px){
vec2 uv = (px - uTypeRect.xy) / uTypeRect.zw;
if (uTypeOn < .5 || uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return vec4(0.);
return textureLod(uType, uv, 1.2);
}
float softbox(vec2 p, vec2 c, vec2 h, float s){ vec2 q = abs(p - c) - h; return 1. - smoothstep(-s, s, max(q.x, q.y)); }
vec3 env(vec3 d, vec3 wa, vec3 wb){
vec3 c = mix(wb * .55, wa * 1.25 + .05, smoothstep(-.8, .9, d.y));
if (d.y > .02) { vec2 a = d.xz / d.y; c += softbox(a, vec2(-.55, .75), vec2(.95, .42), .10) * vec3(17., 16.6, 15.6); }
if (d.x > .02) { vec2 a = d.yz / d.x; c += softbox(a, vec2(.1, .35), vec2(1.1, .13), .06) * vec3(11., 11.8, 12.); }
if (d.x < -.02) { vec2 a = d.yz / -d.x; c += softbox(a, vec2(-.15, -.25), vec2(.9, .3), .22) * vec3(3.4, 3., 2.5); }
if (d.y < -.02) { vec2 a = d.xz / -d.y; c += softbox(a, vec2(.2, -.5), vec2(1.1, .5), .5) * (wa + .12) * 1.5; }
return c;
}
vec3 film(float cs, float th){ return .5 + .5 * cos(6.2832 * (th * (1.2 - cs * .75) + vec3(0., .33, .67))); }
struct Mat { vec3 col; float glass, metal, dark, film, den; };
Mat matAt(vec3 p, float away){
vec3 c = vec3(0.); float w = 1e-5, wd = 0., den = 0.;
if (uInside < .5) for (int i = min(uN, 0); i < uN; i++) {
float k = exp(-max(length(p - uD[i].xyz) - uD[i].w, -.05) * 9.) * step(.004, uD[i].w);
c += uDC[i] * k; wd += k; den += k * .82 / max(uD[i].w, .1) * (1. - .7 * smoothstep(.45, .8, min(uDC[i].r, uDC[i].b)));
}
float wb = 0.; Mat m;
if (uBody > .003) { wb = exp(-max(away, -.05) * 14.) * 1.6; c += uAlb * wb; }
w += wd + wb; float b = wb / w;
m.col = c / w; m.glass = mix(mix(.84, .97, smoothstep(.45, .8, min(m.col.r, min(m.col.g, m.col.b)))), uMat.x, b); m.den = (den + wb * .95 / max(uBody * uHalf.x, .1)) / w; m.metal = uMat.y * b; m.film = mix(.5, uMat.w, b); m.dark = 0.;
if (uMat.z > .01 && b > .5) {
vec3 q = (p - uPos) * uRot / uBody;
if (q.z < 0.) {
vec2 g = vec2(-q.x, q.y - .52) / .2; float l = max(rbox(g, vec2(1.), vec4(1., 1., 1., .035)), -one(g));
float k = uMat.z * (1. - smoothstep(-.03, .03, l)); m.col = mix(m.col, vec3(.72, 1., .94), k); m.metal *= 1. - k * .9;
}
vec2 pool = (uHalf - .034) * uMat.z;
if (q.z > 0. && uMat.z > .02) m.dark = 1. - smoothstep(-.006, .006, rbox(q.xy, pool, min(max(uRad - .034, .02) + (1. - uMat.z) * .5, vec4(min(pool.x, pool.y)))));
}
return m;
}
vec3 lamp(vec3 d){ vec2 v = d.xy - vec2(-.42, .62); return vec3(1., .97, .92) * (2.6 * exp(-dot(v, v) * 4.2) + .5 * exp(-dot(v, v) * 1.1)); }
vec3 behind(vec3 p, vec3 d, vec3 wa, vec3 wb, float spread){
if (d.z > -.06) return min(env(d, wa, wb) * .22, vec3(.9)) + lamp(d) * uLamp * (uInside > .5 ? .22 : 1.);
vec3 w = p + d * ((WALL - p.z) / d.z);
vec2 px = toPx(w); vec3 c = world(px);
vec2 s = d.xy * spread * uView.y * .012;
vec4 g = type(px), r = g, b = g; if (uLite < .5) { r = type(px + s); b = type(px - s); }
c = vec3(mix(c.r, r.r, r.a), mix(c.g, g.g, g.a), mix(c.b, b.b, b.a));
return c + lamp(d) * uLamp * (uInside > .5 ? .22 : 1.);
}
vec3 inner(vec3 p, vec3 rd, vec3 wa, vec3 wb){
vec3 n = vec3(0.), c = vec3(0.); float w = 0.;
for (int i = min(uN, 0); i < uN; i++) {
vec3 v = p - uD[i].xyz; float l = length(v), k = exp(-(l - uD[i].w) * 16.) * step(.004, uD[i].w);
n += v / max(l, 1e-4) * k; c += uDC[i] * k; w += k; }
n /= max(length(n), 1e-6); c /= max(w, 1e-6);
float f = .04 + .5 * pow(clamp(1. + dot(n, rd), 0., 1.), 4.);
return c * (.42 + .75 * max(dot(n, normalize(vec3(-.4, .8, .5))), 0.) + .5 * pow(clamp(1. - abs(dot(n, rd)), 0., 1.), 2.)) + env(reflect(rd, n), wa, wb) * f;
}
`;
const fragment = /* glsl */`
out vec4 O;
void main(){
vec2 uv = (gl_FragCoord.xy / uRes * 2. - 1.) * vec2(uView.x / uView.y, 1.);
vec3 ro = vec3(0., 0., uCam), rd = normalize(vec3(uv * uSpan * .5, -uCam));
float px = uSpan / uRes.y;
vec3 w = ro + rd * ((WALL - uCam) / rd.z), wall = vec3(w.xy * .82 + vec2(-.10, .16), 0.);
vec2 b = bounds(ro, rd); float near = 1e3, t = max(b.x, 0.), dw = 1e3, bw = 1e3, bp = 1e3; vec3 p = ro, pn = ro; bool hit = false;
for (int i = min(uN, 0) - 1; i < int(uSteps.x); i++) {
p = i < 0 ? wall : ro + rd * t; float d = map(p);
if (i < 0) { dw = d; bw = bodyAway; if (b.x >= b.y) break; continue; }
if (d < near) { near = d; pn = p; bp = bodyAway; }
if (d < px * .35) { hit = true; bp = bodyAway; break; }
t += d * .94; if (t > b.y) break;
}
if (!hit) p = pn;
float cov = hit ? 1. : clamp(1.15 - near / px, 0., 1.), s = cov < 1. ? 1. / (1. + exp(min((dw - .02) * 8.5, 40.))) : 0.;
vec4 o = vec4(0.); if (cov <= 0. && s <= .004) { O = o; return; }
Mat m;
for (int k = min(uN, 0); k < 2; k++) {
if (k == 0 ? s <= .004 : cov <= 0.) continue;
Mat a = matAt(k == 0 ? wall : p, k == 0 ? bw : bp);
if (k > 0) { m = a; break; }
float g = s * s * 1.5; o.a = s * (1. - uGlow) * .20; o.rgb = srgb(a.col) * g * uGlow * .30 + a.col * g * (1. - uGlow) * .05;
}
if (cov > 0.) {
vec3 n = vec3(0., 0., 1.), n2 = n, tr = rd, q = p, qm = p; float ao = .8, th = 0., dl = 0., mk = 1e3; bool hitIn = false;
for (int j = min(uN, 0); j < 2; j++) {
float e = j == 0 ? max(.0015, px) : .004; vec3 v = vec3(0.);
for (int i = min(uN, 0); i < 5; i++) {
if (i == 4) { v /= max(length(v), 1e-6); if (j > 0 || uLite > .5) break; }
vec3 c = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.);
float d = map(i < 4 ? q + c * e : q + v * .30);
if (i < 4) v += c * d; else ao = clamp(.30 + 2.2 * d, 0., 1.);
}
if (j > 0) { n2 = -v; break; }
n = v; if (m.glass <= .02) break;
tr = refract(rd, n, 1. / 1.36); q = p - n * .012; qm = q;
for (int i = 0; i < int(uSteps.y); i++) {
float d = -map(q), l = d; dl = d;
if (uInside > .5) { float k = drops(q); if (k < mk) { mk = k; qm = q; } if (k < .004) { hitIn = true; break; } l = min(d, k); }
if (d < .003 && (i > 2 || uInside > .5)) break;
l = max(l, uInside > .5 ? .008 : .012); q += tr * l; th += l;
}
if (hitIn || dl >= .02) break;
}
float grown = smoothstep(0., 1.4 * uBody * uView.y / uSpan + .001, uFlood.z);
vec3 wa = lin(mix(uW0A, uW1A, grown)), wb = lin(mix(uW0B, uW1B, grown)), L = normalize(vec3(-.42, .78, .52));
float cs = clamp(dot(n, -rd), 0., 1.), fr = pow(1. - cs, 5.), wrap = clamp(dot(n, L) * .62 + .38, 0., 1.);
vec3 r = env(reflect(rd, n), wa, wb) * mix(.45, 1., ao);
vec3 irid = mix(vec3(1.), film(cs, 1.15 + .25 * sin(p.y * 1.7 + p.x) ) * 1.7, m.film * (.25 + .75 * smoothstep(1., .15, cs)));
vec3 c = m.col * (wrap * 1.05 + (.24 + wa * .35) * ao) + m.col * m.col * pow(1. - cs, 2.) * .45;
if (m.glass > .02) {
float fa = pow(clamp(dot(n, -L) * .5 + .62, 0., 1.), 3.) * (1. - .55 * cs), sealed = 0.; vec3 g = vec3(0.);
if (uInside > .5) sealed = hitIn ? 1. : clamp(1.4 - (mk - .004) / (px * 2.5), 0., 1.);
if (sealed < 1.) {
vec3 d = tr;
if (dl < .02) {
if (uInside < .5) { d = refract(tr, n2, 1.36); if (dot(d, d) < .1) d = reflect(tr, n2); }
else d = normalize(tr - n2 * .12);
}
g = behind(q, d, wa, wb, 1.);
}
if (uInside > .5 && sealed > 0.) g = mix(g, inner(hitIn ? q : qm, tr, wa, wb), sealed);
vec3 ab = exp(-(1.02 - m.col) * th * (uInside > .5 ? .55 : m.den * 1.95));
g = g * ab + m.col * (1. - ab) * (uInside > .5 ? .03 + .07 * wrap : .10 + .34 * wrap);
g += mix(m.col, sqrt(m.col), .35) * fa * (uInside > .5 ? .07 : .85);
c = mix(c, g, m.glass);
}
vec3 f0 = mix(vec3(.045), m.col, m.metal);
c = mix(c, c * .12, m.metal);
c = mix(c, vec3(.006, .009, .010), m.dark); f0 = mix(f0, vec3(.035), m.dark);
c += r * (f0 + (1. - f0) * fr * .85) * mix(irid, vec3(1.), max(m.metal * .6, m.dark));
c += (film(cs, 1.5) - .3) * m.film * pow(1. - cs, 2.5) * .30 * (1. - m.dark);
o = mix(o, vec4(srgb(shoulder(max(c, 0.))), 1.), cov);
}
float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
O = max(o + vec4(vec3(grain / 255.), 0.) * step(.002, o.a + o.r + o.g + o.b), 0.);
}`;

return { light, fragment };
})();
room['gl'] = (() => {
const { uniforms, shape } = room['glsl-shape'];
const { light, fragment } = room['glsl-light'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function start(canvas) {
const gl = canvas.getContext('webgl2');
if (!gl || gl.isContextLost()) throw new Error('no webgl2');
if ((gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision ?? 0) < 23) throw new Error('not precise enough');
const par = gl.getExtension('KHR_parallel_shader_compile');
const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
const vs = make(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }');
const frag = ('#version 300 es\n' + uniforms + shape + light + fragment).replace(/\s*\/\/.*$/gm, '');
const link = (src) => { const pr = gl.createProgram(), fs = make(gl.FRAGMENT_SHADER, src); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); return { pr, fs }; };
const ready = [null, null]; let loc = {}, kind = {};
const done = async ({ pr, fs }, n) => {
if (par) while (!gl.isContextLost() && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) await sleep(25);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.isContextLost() ? 'lost' : gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr) || 'did not link');
const p = { pr, loc: {}, kind: {} };
for (let i = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const a = gl.getActiveUniform(pr, i), k = a.name.replace('[0]', ''); p.loc[k] = gl.getUniformLocation(pr, a.name); p.kind[k] = a.type; }
gl.useProgram(pr); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
ready[n] = p;
};
gl.bindVertexArray(gl.createVertexArray());
const open = frag.replaceAll('uInside > .5', 'false').replaceAll('uInside < .5', 'true'), shut = frag.replaceAll('uInside > .5', 'true').replaceAll('uInside < .5', 'false');
const links = [link(open), link(shut)]; gl.flush();
const first = (async () => { if (!par) await sleep(600); await done(links[0], 0); })();
const all = (async () => { if (!par) { await first; await sleep(400); } await done(links[1], 1); await first; })();
first.catch(() => {}); all.catch(() => {});
const pick = (n) => { const p = ready[n]; loc = p.loc; kind = p.kind; gl.useProgram(p.pr); };
const set = (o) => {
for (const k in o) { const l = loc[k], v = o[k]; if (!l) continue;
switch (kind[k]) {
case gl.FLOAT: gl.uniform1f(l, v); break; case gl.INT: case gl.SAMPLER_2D: gl.uniform1i(l, v); break;
case gl.FLOAT_VEC2: gl.uniform2fv(l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(l, v); break;
case gl.FLOAT_VEC4: gl.uniform4fv(l, v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(l, false, v); break;
} }
};
const texture = (source) => {
const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); source.width = source.height = 0;
return t;
};
return { gl, set, texture, pick, first, all, has: (n) => !!ready[n], use: (t) => gl.bindTexture(gl.TEXTURE_2D, t), draw: () => { gl.viewport(0, 0, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}

return { start };
})();
room['pace'] = (() => {

class Pace {
constructor(gl, dpr, small) {
this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.gl = gl; this.q = []; this.small = small;
this.max = Math.min(dpr, 1.5); this.min = small ? .55 : .5; this.scale = Math.min(1, this.max); this.lite = 0; this.hopeless = false;
if (small && (navigator.deviceMemory ?? 8) <= 2) { this.scale = .7; this.lite = 1; }
this.base = 16.7; this.gpu = 0; this.gaps = []; this.times = []; this.span = 0; this.good = this.bad = this.stuck = 0; this.from = 0; this.top = this.max;
}
learn(gaps) {
if (gaps.length < 9) return; const g = gaps.sort((a, b) => a - b), fast = g[g.length >> 2], slow = g[(g.length * 3) >> 2];
this.base = fast < 17.5 ? Math.max(fast, 6.5) : fast > 31 && slow < 36 ? 33.4 : 16.7;
}
probe(turn) {
const gl = this.gl, t = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
const ms = performance.now() - t; if (turn > 5 || turn === 4) { this.tried = ms; return turn; }
const best = Math.min(ms, this.tried);
if (turn === 5) { this.quarter = best; if (best > 60) this.hopeless = true; return best < 3 ? 3 : turn; }
const full = (best - this.quarter) / .1875;
if (full > 40) { this.scale = this.min; this.lite = 1; if (full * this.min ** 2 * .7 > 60) this.hopeless = true; }
return turn;
}
get steps() { return this.lite ? [this.small ? 24 : 28, 7] : this.small ? [34, 13] : [48, 18]; }
begin() { if (this.ext && this.q.length < 4) { this.cur = this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.cur); } }
end(gap) {
const gl = this.gl; if (this.cur) { gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.q.push(this.cur); this.cur = null; }
while (this.q.length && gl.getQueryParameter(this.q[0], gl.QUERY_RESULT_AVAILABLE)) {
const ns = gl.getQueryParameter(this.q[0], gl.QUERY_RESULT), bad = gl.getParameter(this.ext.GPU_DISJOINT_EXT);
gl.deleteQuery(this.q.shift()); if (!bad && ns > 0) this.times.push(ns / 1e6);
}
if (gap > 0) { this.gaps.push(gap); this.span += gap; }
if (this.gaps.length >= 12 || (this.span > 420 && this.gaps.length > 2)) this.judge();
}
judge() {
const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1], gap = mid(this.gaps), gpu = this.times.length > 2 ? mid(this.times) : 0; this.gaps = []; this.times = []; this.span = 0; this.gpu = gpu;
const late = gap > Math.max(this.base * 1.35, 21), slow = gpu ? gpu > 10.5 : late, awful = gap > 75 && (!gpu || gpu > 30);
if (slow) {
this.good = 0; if (this.rose) { this.top = this.scale / 1.12; this.rose = 0; }
if (!this.bad++) this.from = gap;
if (!gpu && this.bad === 4 && gap > this.from * .88 && gap < 36) { this.base = gap; this.scale = Math.min(1, this.max); this.lite = this.bad = 0; return; }
if (awful && this.scale > this.min) { this.scale = this.min; this.lite = 1; }
else if (this.scale > this.min) { this.scale = Math.max(this.min, this.scale * ((gpu ? gpu / 10.5 : gap / this.base) > 1.7 ? .7 : .85)); if (this.scale < .72) this.lite = 1; }
else if (!this.lite) this.lite = 1;
else if (gap > 45) { if (++this.stuck >= (gap > 90 ? 2 : 4)) this.hopeless = true; }
} else {
this.bad = 0; this.stuck = gap > 110 ? this.stuck + 1 : 0; if (this.stuck > 5) this.hopeless = true;
if (++this.good > 2 && this.rose) this.rose = 0;
const room = gpu ? gpu < 5 : !late && this.good > 3;
if (room && this.good > 3 && this.scale < this.top - .01) { this.scale = Math.min(this.top, this.scale * 1.12); this.good = 0; this.rose = 1; if (this.scale > .85) this.lite = 0; }
}
}
}

return { Pace };
})();
room['type-glass'] = (() => {
function paint(el, dpr) {
const box = el.getBoundingClientRect(), k = Math.min(dpr, 1.5), c = document.createElement('canvas');
c.width = Math.ceil(box.width * k); c.height = Math.ceil(box.height * k);
const g = c.getContext('2d'); g.scale(k, k); g.textBaseline = 'alphabetic';
const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
for (let n; (n = walk.nextNode());) {
if (!n.data.trim()) continue;
const s = getComputedStyle(n.parentElement); g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color;
const m = g.measureText('x'), asc = m.fontBoundingBoxAscent, h = asc + m.fontBoundingBoxDescent;
for (let i = 0; i < n.data.length; i++) {
if (/\s/.test(n.data[i])) continue;
r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue;
g.fillText(n.data[i], b.left - box.left, b.top - box.top + (b.height - h) / 2 + asc);
}
}
return c;
}

return { paint };
})();
room['tags'] = (() => {
const NAMES = document.body.dataset.tags.split('|');
class Tags {
constructor() {
const box = document.createElement('div'); box.id = 'tags'; box.setAttribute('aria-hidden', 'true');
this.el = NAMES.map((n) => { const e = document.createElement('span'); e.textContent = n; box.append(e); return e; });
this.o = [0, 0, 0]; document.body.append(box);
}
place(drops, vw, vh, span, cam, mid) {
this.el.forEach((e, k) => {
const o = Math.round(drops.tag[k] * 100) / 100; if (o !== this.o[k]) { this.o[k] = o; e.style.opacity = o; }
if (!o) return;
const [x, y, z, r] = drops.pos.subarray(k * 4, k * 4 + 4), s = vh / span * cam / (cam - z);
const half = e.offsetWidth / 2, more = Math.max(0, half - r * s - 3) * (x < mid ? -1 : 1), px = Math.min(vw - half - 8, Math.max(half + 8, vw / 2 + x * s + more));
e.style.transform = `translate(${(px - half).toFixed(1)}px, ${(vh / 2 - (y - r) * s + 7).toFixed(1)}px)`;
});
}
}

return { Tags };
})();
room['main'] = (() => {
const { STOPS, WORLDS, FLOOD, bodyAt, clamp, win } = room['poses'];
const { Drops } = room['drops'];
const { Screen } = room['screen'];
const { start } = room['gl'];
const { Pace } = room['pace'];
const { paint } = room['type-glass'];
const { Tags } = room['tags'];
const root = document.documentElement, $ = (s, e = document) => [...e.querySelectorAll(s)];
const SPAN = 3.2, CAM = 6.4, art = new URLSearchParams(location.search).get('art');
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ruler = (h) => { const e = document.createElement('div'); e.style.cssText = `position:absolute;top:0;width:0;height:${h};visibility:hidden;pointer-events:none`; document.body.append(e); return e; };
async function run() {
const small = matchMedia('(max-width: 860px), (pointer: coarse)').matches, debug = location.search.includes('debug'), say = (...a) => debug && console.warn(...a);
const canvas = window.birgappCanvas; canvas.id = 'body'; canvas.setAttribute('aria-hidden', 'true'); document.body.append(canvas);
const screen = new Screen(), drops = new Drops(), tags = new Tags(), low = ruler('100svh');
let R = await start(canvas), gl = R.gl, pace = new Pace(gl, devicePixelRatio, small);
if (art !== null) { pace.scale = pace.max = Math.min(2, devicePixelRatio); pace.judge = () => {}; }
const world = $('#world')[0], flood = $('#flood')[0], bar = document.getElementById('top-bar'), theme = $('meta[name=theme-color]')[0];
const secs = $('.s').map((el) => ({ el, w: WORLDS[el.dataset.world] })), blocks = $('.block'), glass = $('[data-glass]').map((el) => ({ el })), rows = $('dl > div');
let vw, vh, sh, W, tall, lying, stops, max = 0, dirty = true, T = null, last = 0, awake = 0, drew = false, lastBar = 0, barT = 0, flooded = '', ready = false, told = 0, was = 0, opened = 0, odd = false, hover = -1, hot = -1, losses = 0, settle = 0;
secs.forEach((s, n) => { s.g = n && secs[n - 1].w === s.w ? secs[n - 1].g : n; });
const ptr = { x: 0, y: 0, on: 0, want: 0, tx: 0, ty: 0, pop: null, down: null }; let popped = -1e5;
function measure() {
blocks.forEach((b) => { b.o = 1; b.style.opacity = ''; });
vw = root.clientWidth; vh = canvas.clientHeight || innerHeight; sh = low.clientHeight || innerHeight; W = SPAN * vw / vh / 2; tall = matchMedia('(max-aspect-ratio: 1/1)').matches; lying = !tall && vh < 520;
const y0 = scrollY, ih = sh; max = root.scrollHeight - vh;
for (const s of secs) {
const r = s.el.getBoundingClientRect(), top = r.top + y0, over = r.height - ih;
s.a = over > 0 ? top : top + over / 2; s.b = over > 0 ? top + over : s.a; s.a = clamp(s.a, 0, max); s.b = clamp(s.b, 0, max);
}
if (tall) for (const s of secs.slice(2, 7)) { const top = s.el.getBoundingClientRect().top + y0 - .11 * ih; s.a = top; s.b = top + (s === secs[6] ? 0 : .16 * ih); }
secs[0].a = 0; secs.at(-1).a = secs.at(-1).b = max;
secs[0].b = 0; if (!tall) secs[1].b -= (secs[1].b - secs[1].a) * .3;
stops = STOPS[tall ? 'tall' : 'wide'].map((s) => ({ ...s, pos: [s.pos[0] * W, s.pos[1], s.pos[2]] })); stops.wide = !tall;
if (!tall && vw / vh < 1.45) for (const s of stops.slice(2, 8)) s.s *= clamp(vw / vh / 1.45, .72, 1);
const d = $('.dotless')[0].getBoundingClientRect(), fs = parseFloat(getComputedStyle($('.wordmark')[0]).fontSize), e = stops[9];
e.s = fs * .084 / .6 * SPAN / vh; e.pos = [(d.left + fs * .1194 - vw / 2) * SPAN / vh, (vh / 2 - (d.top + d.height / 2 - fs * .309 + y0 - max)) * SPAN / vh, 0];
if (tall) blocks.forEach((b, n) => {
const p = stops[n + 2]; b.rest = .89 * ih - 12 - b.offsetHeight; const edge = SPAN / 2 - (b.rest - (n === 4 ? 34 : 26)) * SPAN / vh;
p.s = Math.min(p.s, n === 4 ? (1.50 - edge) / 1.98 : Math.max(.5, (1.56 - edge) / 2.27));
p.pos[1] = edge + (n === 4 ? .66 : 1.13) * p.s; if (n === 4) stops[7] = { ...stops[7], s: p.s, pos: p.pos.slice() };
});
if (tall) {
const w = $('.one .words')[0], r = w.getBoundingClientRect(), pin = w.parentElement.getBoundingClientRect(), k = parseFloat(getComputedStyle(w).fontSize) / vh / .231, p = stops[1];
p.s *= k; p.pos[1] = SPAN / 2 - (r.top - pin.top + r.height / 2) * SPAN / vh + (p.pos[1] - .486) * k;
}
if (lying) { stops[8].s *= .5; stops[8].pos[0] = 0; stops[8].pos[1] = 1.5; }
else if (!tall && art === null) stops[8].pos[1] = Math.max(-1.2, SPAN / 2 - ($('.money')[0].getBoundingClientRect().bottom + y0 - secs[8].a + .05 * vh) * SPAN / vh - .62 * stops[8].s);
const words = $(tall ? '.hero h1' : '.hero-side')[0].getBoundingClientRect(), free = SPAN / 2 - (vh / 2 - words.top - y0) * SPAN / vh;
drops.room = clamp(free / (tall ? 1.67 : 2.42), .45, 1); drops.short = lying;
screen.size(Math.min(520, vh / SPAN * (tall ? .98 : 1.45)));
for (const g of glass) { const b = g.el.getBoundingClientRect(); if (g.t && g.w === b.width && g.h === b.height) continue; if (g.t) gl.deleteTexture(g.t); g.t = R.texture(paint(g.el, devicePixelRatio)); g.w = b.width; g.h = b.height; }
dirty = true;
}
function lift(y) {
const s = [6, 7, 8].map((n) => secs[n]), up = (px) => Math.min(4.4, px * SPAN / vh);
if (T < 6 || art !== null) return 0;
if (!tall) return T < 7.3 ? 0 : clamp((y - s[2].a) * SPAN / vh, -2.6, 4.4) * (T < 8 ? win(T, 7.28, 7.68) : lying ? 1 : 1 - win(T, 8.30, 8.95));
if (T < 8) return up(clamp(y, s[0].b, s[1].b) - s[0].b) * (1 - win(T, 7.12, 7.85));
return up(Math.max(0, y - s[2].a)) * (1 - win(T, 8.42, 8.97));
}
function where(y) {
for (let i = secs.length - 1; i >= 0; i--) if (y >= secs[i].a) {
if (y <= secs[i].b || i === secs.length - 1) return i;
return i + (y - secs[i].b) / Math.max(1, secs[i + 1].a - secs[i].b);
}
return 0;
}
const rot = ([yaw, pitch, roll]) => {
const [a, b, c] = [yaw, pitch, roll].map(Math.cos), [d, e, f] = [yaw, pitch, roll].map(Math.sin);
return new Float32Array([a * c + d * e * f, b * f, -d * c + a * e * f, -a * f + d * e * c, b * c, d * f + a * e * c, d * b, -e, a * b]);
};
function plain() { for (const s of secs) { s.up = false; s.el.style.cssText = ''; } blocks.forEach((b) => { b.o = 1; b.style.opacity = ''; }); flood.style.visibility = 'hidden'; flooded = ''; root.style.removeProperty('--bar'); lastBar = 0; }
const gaps = [];
function frame(now) {
if (!root.classList.contains('live')) return;
if (pace.hopeless && art === null) return still();
requestAnimationFrame(frame);
const beat = last ? now - last : 16, dt = clamp(beat / 1000, .001, .05); last = now;
if (!ready && scrollY > vh * .3 && !root.classList.contains('late') && !root.classList.contains('soon')) stay(() => root.classList.add('late'));
if (!opened) { if (gaps.length < 90) gaps.push(beat); return; }
let goal = art !== null ? +art : where(scrollY);
const far1 = !R || !R.has(0) ? -9 : R.has(1) ? 9 : 4.6, on = goal <= far1 + .4;
if (on !== ready) { ready = on; settle = art === null ? 6 : 4; if (on) { if (root.classList.contains('late')) { stay(() => { root.classList.remove('late'); root.classList.add('soon'); }); measure(); goal = Math.min(where(scrollY), far1); } T = null; drops.d.forEach((d) => { d.p = null; d.v = [0, 0, 0]; d.rv = 0; }); say('ready after ms', Math.round(now)); } else { root.classList.remove('ready'); plain(); screen.hide(); stay(() => root.classList.add('late')); } }
if (!on) { drew = false; return; }
goal = Math.min(goal, far1);
if (T === null) T = goal;
const d = goal - T; T = Math.abs(d) < 2e-4 ? goal : T + d * (1 - Math.exp(-dt * 8.5));
if (Math.abs(d) > 2e-4) awake = now;
if (document.hidden) { drew = false; return; }
ptr.on += (ptr.want - ptr.on) * (1 - Math.exp(-dt * 4)); ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 9)); ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 9));
const rests = (T >= 2 && T <= 5.02 && now - awake > 1600) || now - awake > 40000 || (T > 8.98 && now - awake > 1600);
if (rests && !dirty) { drew = false; return; }
if (small && !dirty && now - awake > 3000 && (odd = !odd)) { drew = false; return; }
dirty = false;
const t = art !== null ? 10 : 10 + (now - opened) / 1000, i = Math.min(secs.length - 2, Math.floor(T)), u = T - i, b = bodyAt(stops, i, u);
b.rot[0] += ptr.x / W * .10 * ptr.on; b.rot[1] -= ptr.y * .05 * ptr.on;
if (T > .5 && T < 2) b.rot[0] += Math.sin(t * .6) * .10 * (1 - win(T, 1.2, 1.8));
if (T > 5.5) { b.pos[1] += Math.sin(t * .8) * .02 * (1 - win(T, 8.2, 8.7)); b.rot[0] += Math.sin(t * .5) * .08 * (1 - win(T, 7.4, 8)); }
b.pos[1] += lift(scrollY) + (T > 8.9 ? Math.max(0, scrollY - max) * SPAN / vh : 0); b.wob += .05 * Math.exp(-(now - popped) / 380);
if (lying && i === 8 && u > .64) { b.s = stops[9].s; b.pos = [stops[9].pos[0], stops[9].pos[1] - (max - scrollY) * SPAN / vh, 0]; }
if (art !== null && T > 1.5) { b.s *= .74; b.pos[1] = T === 6 ? -.2 : 0; }
light(); const m = rot(b.rot); drops.step(dt, T, t, b, W, tall, ptr, m); tags.place(drops, vw, vh, SPAN, CAM, b.pos[0]);
const wa = secs[i].w, wb = secs[i + 1].w, up = tall && i >= 7, cx = up ? vw * .4 : vw / 2 + b.pos[0] * vh / SPAN, cy = up ? vh * 1.03 : vh / 2 - b.pos[1] * vh / SPAN, [f0, f1] = (tall && FLOOD.tall[i]) || FLOOD[i] || [.34, .74];
const far = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) + 4, f = wa === wb ? 0 : clamp((u - f0) / (f1 - f0));
const gap = Math.max(0, -cy, cy - vh), rad = f <= 0 ? 0 : f >= 1 ? far * 1.01 : gap + (far - gap) * f * f * (1.6 - .6 * f);
const wet = f > 0 && f < 1, mode = i + (wa === wb ? 'same' : wet ? 'wet' : f > 0 ? 'new' : 'old');
if (mode !== flooded || wet) {
if (mode !== flooded) {
world.style.cssText = `--a:${wa[0]};--b:${wa[1]}`; flood.style.cssText = `--a:${wb[0]};--b:${wb[1]};visibility:${f > 0 ? 'visible' : 'hidden'}`;
const here = wa === wb ? [i, i + 1] : wet ? [i, i + 1] : f > 0 ? [i + 1] : [i];
for (const s of secs) {
const st = s.el.style, ok = here.some((h) => s.g === secs[h].g); st.opacity = ok ? '' : 0; st.pointerEvents = ok ? '' : 'none';
s.up = f > 0 && s.g === secs[i + 1].g; st.zIndex = s.up ? 3 : 1; st.clipPath = '';
}
flooded = mode;
}
if (wet) {
flood.style.clipPath = `circle(${rad.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
for (const s of secs) if (s.up) { const r = s.el.getBoundingClientRect(); s.el.style.clipPath = `circle(${rad.toFixed(1)}px at ${(cx - r.left).toFixed(1)}px ${(cy - r.top).toFixed(1)}px)`; }
}
}
if (tall) for (const b of blocks.slice(0, 4)) { const o = clamp(1 + (b.getBoundingClientRect().top - b.rest + 4) / 46); if (b.o !== o) { b.o = o; b.style.opacity = o; } }
if (!tall) blocks.slice(0, 3).forEach((b, n) => { const x = T - n - 2, o = (n === 0 && x < 0) || (n === 2 && x > 0) ? 1 : 1 - win(Math.abs(x), .26, .46); if (b.o !== o) { b.o = o; b.style.opacity = o; } });
const near = f > .5 ? wb : wa; if (near !== lastBar) { lastBar = near; root.style.setProperty('--bar', near[3]); root.style.setProperty('--bar-bg', near[0]); theme.content = near[0]; }
const size = art !== null || settle < 3 ? pace.scale : settle > 4 ? .25 : .5, w = Math.round(vw * size), h = Math.round(vh * size); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
const g = glass[T < .56 ? 0 : 1], gb = g.el.getBoundingClientRect(); R.use(g.t);
R.pick(T > 4.6 && T < 7.6 ? 1 : 0);
R.set({
uRes: [w, h], uView: [vw, vh], uTime: t % 1000, uCam: CAM, uSpan: SPAN, uD: drops.pos, uDC: drops.col, uN: drops.count, uSteps: pace.steps, uLite: pace.lite, uInside: T > 4.6 && T < 7.6 ? 1 : 0, uLamp: wa[4] + (wb[4] - wa[4]) * f,
uK: T > 4.6 ? (.045 + .1 * win(T, 7.1, 7.3)) * b.s : tall ? .22 : .34, uKB: T > 1 && T < 5 ? .12 : .30, uBody: b.half[0] < .045 ? 0 : b.s, uPos: b.pos, uRot: m, uHalf: b.half, uRad: b.rad, uSlab: b.slab, uHole: b.hole, uShack: b.shack,
uWob: b.wob + (T < 1 ? .012 * (1 - u) : 0), uAlb: b.alb, uMat: b.mat, uW0A: rgb(wa[0]), uW0B: rgb(wa[1]), uW1A: rgb(wb[0]), uW1B: rgb(wb[1]), uFlood: [cx, cy, rad || -9],
uGlow: wa[2] + (wb[2] - wa[2]) * f, uType: 0, uTypeRect: [gb.left, gb.top, g.w, g.h], uTypeOn: T < 1.9 && art === null ? 1 : 0,
});
if (settle) { R.draw(); if (art === null && settle > 2) settle = pace.probe(settle); } else { pace.begin(); R.draw(); pace.end(drew ? beat : 0); }
drew = true;
if (settle && !--settle) { root.classList.add('ready'); root.classList.remove('soon'); }
screen.place(T, b, m, vw, vh, SPAN, CAM);
if (debug) window.birgappNow = { T, x: vw / 2 + b.pos[0] * vh / SPAN, y: vh / 2 - b.pos[1] * vh / SPAN, s: b.s * vh / SPAN, half: b.half, drops: drops.pos, n: drops.count };
if (debug && now - was > 60) say('SLOW FRAME', Math.round(now - was), 'at T', T.toFixed(2)); was = now;
if (debug && now - told > 500) { told = now; say('T', T.toFixed(2), 'gpu ms', pace.gpu.toFixed(2), 'scale', pace.scale.toFixed(2), 'lite', pace.lite, 'drops', drops.count); }
}
const move = (e) => { ptr.tx = (e.clientX / vw * 2 - 1) * W; ptr.ty = (.5 - e.clientY / vh) * SPAN; ptr.want = 1; awake = performance.now(); };
addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true });
addEventListener('touchmove', (e) => move(e.touches[0]), { passive: true });
for (const k of ['touchend', 'touchcancel', 'blur']) addEventListener(k, () => { ptr.want = 0; }, { passive: true });
root.addEventListener('pointerleave', () => { ptr.want = 0; });
addEventListener('scroll', () => {
awake = performance.now(); const y = scrollY;
if (Math.abs(y - barT) > 6) { bar.classList.toggle('away', y > barT && y > 80); barT = y; }
bar.classList.toggle('over', y > 80);
}, { passive: true });
addEventListener('focusin', (e) => {
if (!root.classList.contains('live') || !e.target.matches?.(':focus-visible')) return;
const n = secs.findIndex((s) => s.el.contains(e.target)), s = secs[n]; if (n < 0 || n === secs.length - 1) return;
requestAnimationFrame(() => { const r = e.target.getBoundingClientRect(), y = clamp(scrollY + r.top + r.height / 2 - sh / 2, s.a, s.b); if (scrollY < s.a || scrollY > s.b || r.top < 0 || r.bottom > sh) scrollTo({ top: y }); });
});
function light() {
let n = hover;
if (n < 0 && T > 6.4 && T < 7.6) {
if (tall) n = rows.findIndex((r) => { const b = r.getBoundingClientRect(); return b.top < vh * .5 && b.bottom >= vh * .5; });
else if (T < 6.97) n = Math.floor((T - 6.4) / .57 * rows.length);
}
if (n === hot) return; hot = n; rows.forEach((r, k) => r.classList.toggle('hot', k === n)); drops.hot = [0, 1, 2, 5, 4, 6][n] ?? -1;
}
rows.forEach((r, k) => { r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = k; awake = performance.now(); } }); r.addEventListener('pointerleave', () => { hover = -1; }); });
addEventListener('pointerdown', (e) => { ptr.down = [e.clientX, e.clientY, performance.now()]; }, { passive: true });
addEventListener('pointerup', (e) => {
const d = ptr.down; ptr.down = null; if (!d || e.target.closest?.('a, summary, details') || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12 || performance.now() - d[2] > 500) return;
popped = awake = performance.now(); ptr.pop = [(e.clientX / vw * 2 - 1) * W, (.5 - e.clientY / vh) * SPAN];
}, { passive: true });
canvas.addEventListener('webglcontextlost', (e) => {
e.preventDefault(); say('graphics lost'); R = null; if (++losses > 3) return still();
const wait = async () => { for (let s = 0; s < 6 && !R; s++) { while (document.hidden) await sleep(500); await sleep(500); } if (!R) still(); }; wait();
});
canvas.addEventListener('webglcontextrestored', async () => {
try { const r = await start(canvas); await r.first; gl = r.gl; const p = new Pace(gl, devicePixelRatio, small); Object.assign(p, { base: pace.base, scale: Math.min(1, pace.scale), lite: pace.lite }); pace = p; glass.forEach((g) => { g.t = null; }); R = r; measure(); say('graphics back'); r.all.then(() => { dirty = true; }).catch(() => {}); } catch (e) { say(e.message); }
});
let wait = 0; const later = (ms) => { clearTimeout(wait); wait = setTimeout(() => {
if (vw === root.clientWidth && vh === canvas.clientHeight && sh === low.clientHeight && max === root.scrollHeight - vh) return; if (R) measure();
}, ms); };
new ResizeObserver(() => later(60)).observe(document.body); addEventListener('resize', () => later(120));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => { if (e.matches) still(); });
requestAnimationFrame(frame); const mark = (what) => say(what, 'after ms', Math.round(performance.now())); mark('started');
await document.fonts.load('600 40px "Birgapp Display"').catch(() => {});
measure(); if (art !== null) root.classList.add('only-art'); mark('measured');
const warm = art !== null ? 0 : screen.warmUp(flood, secs[0].el).then(() => mark('screen warm'));
const all = R.all.then(() => { mark('lock ready'); dirty = true; }).catch((e) => { if (R && !gl.isContextLost()) { console.error(e); still(); } });
await Promise.race([R.first, sleep(12000).then(() => { throw new Error('too slow to start'); })]); mark('liquid ready');
await Promise.race([Promise.all([all, warm]), sleep(1500)]);
pace.learn(gaps); opened = performance.now(); last = 0; awake = opened; mark('rhythm ' + pace.base.toFixed(1) + ', open'); screen.load(() => { dirty = true; });
}
window.birgappRuns = true;
if (location.protocol === 'file:') $('a[hreflang]').forEach((a) => { a.href += 'index.html'; });
function still() {
if (!root.classList.contains('live')) return;
stay(() => {
root.classList.remove('live', 'ready', 'late', 'soon'); $('.s, .block').forEach((s) => { s.style.cssText = ''; }); $('#body, #glass, #tags').forEach((e) => e.remove());
const bar = document.getElementById('top-bar'); bar.classList.remove('away', 'over'); root.style.removeProperty('--bar'); $('.hot').forEach((e) => e.classList.remove('hot'));
});
}
function stay(change) {
const here = $('.s').map((el) => ({ el, r: el.getBoundingClientRect() })).findLast((s) => s.r.top <= innerHeight * .4), part = here && scrollY > 40 ? clamp((innerHeight * .4 - here.r.top) / here.r.height) : -1;
change(); if (part < 0) return;
const r = here.el.getBoundingClientRect(), y = scrollY + r.top + part * r.height - innerHeight * .4; if (Math.abs(y - scrollY) > 2) scrollTo({ top: y, behavior: 'instant' });
}
if (root.classList.contains('live')) run().catch((e) => { console.warn('The page stays still:', e.message); still(); });

return {  };
})();
})();
