// The stage: one canvas, three layers (film, phone glass, pollen).
import { FULL_VS, FILM_FS, GLASS_VS, GLASS_FS, POLLEN_VS, POLLEN_FS } from './shaders.js';
import { Film, Pool, texture } from './film.js';
import { open } from './open.js';
import { program, bind } from './gl.js';
import { rise } from './rise.js';

const SPACE = { a: [[-6, -17, .1], [6, 2, 5.5]], b: [[-9, -6, .3], [9, 6, 7]] };   // where pollen flies in each shot
const SPARE = .965;                                                                  // a little picture kept around the edge for the drift

const GLASS = .77;                                                                    // from here on in shot A the glass of the phone may light up
const HELD = 8;                                                                      // pictures kept on the graphics card
const WORDS = { wide: .86, middle: .5355, foot: .93, footTall: .84 };                 // where "bir" and "gap" stand in the picture

export class Stage {
  constructor(canvas, line) {
    // On a machine that would draw all this with its processor the browser gives nothing here, and the still page stays.
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false, failIfMajorPerformanceCaveat: true });
    if (!gl) throw Error('no WebGL2');
    Object.assign(this, { canvas, line, quality: 1, screens: [], heart: [.5, .5], keep: .5, fit: 0, under: 1, side: 0 });
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.film = program(gl, FULL_VS, FILM_FS);
    this.glass = program(gl, GLASS_VS, GLASS_FS);
    this.pollen = program(gl, POLLEN_VS, POLLEN_FS);
    this.blank = gl.createVertexArray();
    this.seeds = this.scatter(300);
    this.warm();
  }

  /** Puts on a film: `doc` says what is in it, `at` gives the place in it. The old one plays on until the first picture of the new one is here. */
  async use(doc, lite, at) {
    const pool = new Pool(this.gl, doc, HELD), a = new Film(doc, 'a', pool, this.line), b = new Film(doc, 'b', pool, this.line);
    const now = at(), [film, f] = now.inB ? [b, now.b * (b.n - 1)] : [a, now.a * (a.n - 1)];
    this.coming?.drop();
    const mine = this.coming = { drop: () => { a.free(); b.free(); pool.free(); } };
    film.seek(f);
    await film.decode(Math.floor(f));
    if (this.coming !== mine) return false;                                             // another one was asked for meanwhile
    this.coming = null;
    if (!film.has(Math.floor(f))) { mine.drop(); throw Error('pictures cannot be shown here'); }
    this.worn?.drop();
    Object.assign(this, { worn: mine, doc, a, b, lite, portrait: doc.size[1] > doc.size[0] });
    this.count = lite ? 90 : this.portrait ? 170 : 300;
    this.resize();
    return true;
  }

  close() {
    this.asked = null;
    this.coming?.drop();
    this.worn?.drop();
    this.coming = this.worn = null;
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  scatter(count) {
    const { gl } = this, seeds = gl.createVertexArray();
    gl.bindVertexArray(seeds);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(count * 4).map(() => Math.random()), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return seeds;
  }

  // Drivers finish a shader at its first use. Use each one now, on one pixel, not in the middle of the walk.
  warm() {
    const { gl } = this;
    gl.viewport(0, 0, 1, 1);
    const small = texture(gl, [8, 16], 5);              // the making of small copies has a shader of its own
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const blend of [false, true]) {
      if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      gl.bindVertexArray(this.blank);
      gl.useProgram(this.film.id);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(this.glass.id);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.seeds);
    gl.useProgram(this.pollen.id);
    gl.drawArrays(gl.POINTS, 0, 1);
    gl.disable(gl.BLEND);
    gl.deleteTexture(small);
  }

  // The app's screens for the phone, one at a time, so that no frame waits for all of them.
  async loadScreens(files) {
    if (this.asked === files[0]) return;
    const asked = this.asked = files[0], { gl } = this, sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    for (const [i, file] of files.entries()) {
      try {
        const pic = await open(await (await fetch(file)).blob()), size = [pic.naturalWidth || pic.width, pic.naturalHeight || pic.height];
        await new Promise(requestAnimationFrame);
        if (this.asked !== asked) return pic.close();
        const t = texture(gl, size, Math.floor(Math.log2(size[1])) + 1);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, pic);
        gl.generateMipmap(gl.TEXTURE_2D);
        if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        pic.close();
        if (this.screens[i]) gl.deleteTexture(this.screens[i]);
        this.screens[i] = t;
      } catch { setTimeout(() => { if (this.asked === asked) this.asked = null; }, 2000); return; }      // the line is gone: ask again later
    }
  }

  setQuality(q) { this.quality = Math.max(this.lite ? .6 : .5, Math.min(1, q)); this.resize(); }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, most = (this.portrait ? 1.7e6 : 3.2e6) * (this.lite ? .5 : 1);
    this.px = Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(most / (w * h))) * this.quality;
    const W = Math.round(w * this.px), H = Math.round(h * this.px);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.frameTo(this.keep, this.fit, this.under, this.side);
  }

  // Which part of the picture fills the screen: screen point to picture point, scale and offset.
  // keep: which end a very wide screen keeps. fit: 1 where all of "bir" and "gap" has to be seen, however narrow the screen.
  // under: where the words of the page begin below them, as a share of the screen.
  // side: 1 while the phone stands at the right, so that squarish screens do not cut it.
  frameTo(keep, fit, under, side) {
    Object.assign(this, { keep, fit, under, side });
    const [fw, fh] = this.doc.size, screen = this.canvas.clientWidth / this.canvas.clientHeight, frame = fw / fh, edge = (1 - SPARE) / 2;
    let sx = Math.min(1, screen / frame) * SPARE, sy = Math.min(1, frame / screen) * SPARE, ox, oy;
    const aside = this.portrait ? .5 : .5 + (keep - .5) * .6;          // the two words stand a little right of the middle
    ox = edge + (1 - sx - 2 * edge) * aside;
    oy = edge + (1 - sy - 2 * edge) * keep;
    if (!this.portrait) ox += Math.max(0, .855 - ox - sx) * side;
    this.end = 0;
    if (fit > 0) {                                      // the picture steps back or moves up and ends above the foot of the screen, in the night
      if (!this.portrait && sx < WORDS.wide) {
        const wide = sx + (WORDS.wide - sx) * fit;
        oy += (edge - oy) * fit;
        ox += (WORDS.middle - wide / 2 - ox) * fit;
        sy *= wide / sx;
        sx = wide;
      }
      oy += Math.max(0, (this.portrait ? WORDS.footTall : WORDS.foot) - oy - (under - .025) * sy) * fit;
      this.end = Math.min(1, Math.max(0, sy + oy - .984) * 34);
    }
    this.cover = [sx, sy, ox, oy];
  }

  // s: a, b (film positions), wipe, step (phone screen, fractional), lit, left, foot, top, dim, base, under, keep, fit, time, pointer, sway, glow, wave
  draw(s) {
    const { gl } = this;
    const side = s.lit * (1 - s.wipe);
    if ([s.keep - this.keep, s.fit - this.fit, side - this.side, s.under - this.under].some((d) => Math.abs(d) > .0005)) this.frameTo(s.keep, s.fit, s.under, side);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND);
    this.shown = false;
    const arrived = s.wipe >= .999 && !!this.b.pair(s.b);                // until shot B has a picture, the last one of A stays
    if (!arrived) {
      const a = this.a.shown(s.a);
      this.shot(this.a, a, s, 1);
      if (s.lit > .01 && s.wipe < .999 && a > this.a.n * GLASS) this.phone(s, a);
      if (s.wipe < .4) this.dust(this.a, a, s, 'a', 1 - s.wipe * 2.5);
    }
    if (s.wipe > .001 && this.b.pair(s.b)) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.shot(this.b, s.b, s, arrived ? 1 : s.wipe);
      if (s.wipe > .6) this.dust(this.b, s.b, s, 'b', (s.wipe - .6) * 2.5);
    }
    if (!arrived) this.a.prepare(); else this.b.prepare();
    return this.shown;
  }

  // Things at the focus stand still; the rest moves around them with the visitor's hand.
  look(film, f, s) {
    const c = film.camera(f), k = this.portrait ? .060 : .046;
    return { c, near: 1 / c.focus, shift: [s.sway[0] * k, s.sway[1] * k * (this.portrait ? .5 : 1)] };
  }

  shot(film, f, s, wipe) {
    const pair = film.pair(f);
    if (!pair) return;
    const { gl, film: p } = this, [i, j, t] = pair, v = this.look(film, f, s);
    const A = film.texture(i), B = i === j ? A : film.texture(j);
    gl.useProgram(p.id);
    gl.bindVertexArray(this.blank);
    [A.pic, B.pic, A.map, B.map].forEach((x, k) => bind(gl, k, x));
    gl.uniform1i(p.uA, 0);
    gl.uniform1i(p.uB, 1);
    gl.uniform1i(p.uMA, 2);
    gl.uniform1i(p.uMB, 3);
    gl.uniform2f(p.uMap, ...film.map);
    gl.uniform3f(p.uSA, ...film.scale(i));
    gl.uniform3f(p.uSB, ...film.scale(j));
    gl.uniform4f(p.uCover, ...this.cover);
    gl.uniform2f(p.uShift, ...v.shift);
    gl.uniform1f(p.uNear, v.near);
    gl.uniform1f(p.uT, t);
    gl.uniform2f(p.uSlide, ...film.slide(i, j));
    const up = film === this.a ? rise(film.track, i, j, t) : null;
    gl.uniform1f(p.uRise, up ? 1 : 0);
    if (up) gl.uniform1f(p.uGlass, up.near);
    for (const k in up?.ways) gl.uniformMatrix3fv(p[k], true, up.ways[k]);
    gl.uniform1f(p.uWipe, wipe);
    gl.uniform2f(p.uRes, this.canvas.width, this.canvas.height);
    gl.uniform2f(p.uHeart, ...this.heart);
    gl.uniform2f(p.uPointer, ...s.pointer);
    gl.uniform3f(p.uWave, ...s.wave);
    gl.uniform1f(p.uGlow, s.glow);
    gl.uniform1f(p.uTime, s.time);
    gl.uniform4f(p.uNight, s.left, s.foot, s.top, s.dim);
    gl.uniform1f(p.uLift, film === this.b ? 1.2 : 1);
    gl.uniform1f(p.uFine, this.lite ? 0 : 1);
    gl.uniform1f(p.uEnd, this.end);
    gl.uniform2f(p.uBase, s.under, s.base);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.shown = true;
  }

  phone(s, f) {
    const { gl, glass: p } = this, v = this.look(this.a, f, s), q = v.c.corners, end = this.screens.length - 1;
    const i = Math.min(end, Math.floor(s.step)), j = Math.min(end, i + 1), A = this.screens[i], B = this.screens[j];
    if (!q || !A || !B) return;
    const [sx, sy, ox, oy] = this.cover;
    const corners = [q[0], q[1], q[3], q[2]].flatMap(([x, y, z]) => {
      const n = 1 / z - v.near;
      return [(x - v.shift[0] * n - ox) / sx * 2 - 1, 1 - (y - v.shift[1] * n - oy) / sy * 2, z, 1];
    });
    const middle = (k) => (corners[k] + corners[k + 4] + corners[k + 8] + corners[k + 12]) / 8;
    this.heart = [middle(0) + .5, .5 - middle(1)];               // the next shot opens out of the phone
    gl.useProgram(p.id);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.blank);
    bind(gl, 0, A);
    bind(gl, 1, B);
    gl.uniform1i(p.uFrom, 0);
    gl.uniform1i(p.uTo, 1);
    gl.uniform4fv(p.uCorner, corners);
    gl.uniform1f(p.uStep, i === j ? 0 : s.step - i);
    gl.uniform1f(p.uOn, s.lit);
    gl.uniform1f(p.uTilt, s.sway[0] * .3);
    gl.uniform3f(p.uFoot, this.portrait ? s.foot : 0, this.canvas.height, this.canvas.clientWidth < 600 ? 0 : .03);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dust(film, f, s, shot, amount) {
    const pair = film.pair(f);
    if (!pair) return;
    const { gl, pollen: p } = this, v = this.look(film, f, s), [fw, fh] = this.doc.size, m = Math.max(fw, fh);
    const map = film.texture(pair[0]).map;
    gl.useProgram(p.id);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.seeds);
    bind(gl, 0, map);
    gl.uniform1i(p.uMA, 0);
    gl.uniform2f(p.uMap, ...film.map);
    gl.uniform3f(p.uSA, ...film.scale(pair[0]));
    gl.uniform3f(p.uLo, ...SPACE[shot][0]);
    gl.uniform3f(p.uHi, ...SPACE[shot][1]);
    gl.uniform3f(p.uPos, ...v.c.pos);
    gl.uniform4f(p.uQuat, ...v.c.quat);
    gl.uniform4f(p.uCover, ...this.cover);
    gl.uniform4f(p.uLens, v.c.lens / 36, v.c.shift[0], v.c.shift[1], 0);
    gl.uniform2f(p.uAspect, m / fw, m / fh);
    gl.uniform2f(p.uShift, ...v.shift);
    gl.uniform1f(p.uNear, v.near);
    gl.uniform1f(p.uTime, s.time);
    gl.uniform1f(p.uPx, this.px);
    gl.uniform1f(p.uLeft, s.left);
    gl.uniform1f(p.uAmount, Math.min(1, amount) * (1 - s.dim * .7) * (1 - .75 * s.lit));
    gl.drawArrays(gl.POINTS, 0, this.count);
  }
}
