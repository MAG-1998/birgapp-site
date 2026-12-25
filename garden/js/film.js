// The film: loads pictures in small files as the scroll comes near, opens a few around the current one, keeps few in memory.
import { open } from './open.js';
const url = (f) => new URL(`../seq/${f}`, import.meta.url).href;

export class Film {
  constructor(doc, shot, pool, line) {
    Object.assign(this, doc.shots[shot]);          // files: [name, bytes]; frames: [file, start, picture, map, scales]; track: the camera
    Object.assign(this, { shot, pool, line, kind: doc.kind, map: doc.map, size: doc.size, n: doc.shots[shot].frames.length });
    this.packs = new Map();                        // file number: bytes, or the promise of them
    this.ready = new Map();                        // picture number: opened, not yet on the graphics card
    this.busy = new Map();
    this.reach = doc.size[0] * doc.size[1] > 1.2e6 ? 6 : 5;      // how many pictures ahead are opened
    this.at = -1;
    this.dir = 1;
    this.failed = 0;
    this.waitUntil = 0;
    this.stop = new AbortController();
  }

  // A lost connection leaves the last picture standing; the film asks again after a second, then after longer pauses.
  pack(k) {
    if (!this.packs.has(k)) {
      if (performance.now() < this.waitUntil) return Promise.resolve(null);
      this.packs.set(k, fetch(url(this.files[k][0]), { signal: this.stop.signal })
        .then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
        .then((bytes) => { this.failed = 0; this.packs.set(k, bytes); this.line.came(url(this.files[k][0]), bytes.byteLength); return bytes; })
        .catch(() => { this.packs.delete(k); this.waitUntil = performance.now() + 1000 * 2 ** Math.min(this.failed++, 5); return null; }));
    }
    return this.packs.get(k);
  }

  decode(i) {
    if (this.ready.has(i)) return Promise.resolve();
    if (!this.busy.has(i)) this.busy.set(i, this.make(i).finally(() => this.busy.delete(i)));
    return this.busy.get(i);
  }

  async make(i) {
    const [file, start, picBytes, mapBytes] = this.frames[i], buf = await this.pack(file);
    if (!buf || this.gone || (this.at >= 0 && Math.abs(i - this.at) > 24)) return;      // the visitor is already elsewhere
    const part = (from, size, type) => open(new Blob([new Uint8Array(buf, from, size)], { type }));
    const [pic, map] = await Promise.all([part(start, picBytes, this.kind), part(start + picBytes, mapBytes, 'image/webp')]);
    if (this.gone) { pic.close(); map.close(); } else this.ready.set(i, { pic, map });
  }

  // Says where the film is now, and asks for what is needed next.
  seek(f, hurry = 0) {
    const last = this.n - 1, i = Math.max(0, Math.min(last, Math.floor(f))), started = this.at >= 0;
    if (i !== this.at) this.dir = i >= this.at ? 1 : -1;
    this.at = i;
    const ahead = this.reach + hurry, want = [i, i + 1];
    for (let k = 1; k < ahead; k++) want.push(i + (this.dir > 0 ? 1 + k : -k));
    want.push(i - this.dir * 2);
    for (const x of want) if (x >= 0 && x <= last && !this.has(x) && (this.busy.size < 5 || x === i)) this.decode(x).catch(() => {});
    for (const [k, v] of this.ready) if (Math.abs(k - i) > ahead + 3) { v.pic.close(); v.map.close(); this.ready.delete(k); }
    const file = (k) => this.frames[Math.max(0, Math.min(last, k))][0];
    this.pack(file(i));
    if (started) for (const far of [8, 16]) if (i > 0 || far === 8) this.pack(file(i + far * this.dir));
  }

  has(i) { return this.ready.has(i) || this.pool.has(this.shot + i); }

  // The two pictures to mix at f: the exact ones if they are here, else the nearest single one. `gap`: how far off it is.
  pair(f) {
    const i = Math.max(0, Math.min(this.n - 1, Math.floor(f))), j = Math.min(this.n - 1, i + 1), near = Math.round(f);
    this.gap = 0;
    if (this.has(i) && (this.has(j) || f === i)) return [i, this.has(j) ? j : i, this.has(j) ? f - i : 0];
    for (let d = 0; d < this.n; d++) {
      this.gap = d;
      if (this.has(near - d)) return [near - d, near - d, 0];
      if (this.has(near + d)) return [near + d, near + d, 0];
    }
    return null;
  }

  // Where the film really is when f is not here yet: on a slow line it stays behind.
  shown(f) {
    const pair = this.pair(f);
    return pair && pair[0] === pair[1] ? pair[0] : f;
  }

  texture(i) {
    const key = this.shot + i, kept = this.pool.take(key);
    if (kept) return kept;
    const t = this.pool.put(key, this.ready.get(i));
    this.ready.delete(i);
    return t;
  }

  // The next picture goes to the graphics card one frame before it is needed, so that no frame has to carry two.
  prepare() {
    const next = this.dir > 0 ? this.at + 2 : this.at - 1;
    if (this.ready.has(next) && !this.pool.has(this.shot + next)) this.texture(next);
  }

  scale(i) { return this.frames[i].slice(4); }

  // How far the lens slides from picture i to j, as shares of the picture.
  slide(i, j) {
    const [w, h] = this.size, [x, y] = this.track[j].s.map((v, k) => v - this.track[i].s[k]);
    return [-x * Math.max(w, h) / w, y * Math.max(w, h) / h];
  }

  free() {
    this.gone = true;
    this.stop.abort();
    for (const v of this.ready.values()) { v.pic.close(); v.map.close(); }
    this.ready.clear();
    this.packs.clear();
  }

  // The camera between two pictures.
  camera(f) {
    const i = Math.max(0, Math.min(this.n - 1, Math.floor(f))), t = f - i;
    const a = this.track[i], b = this.track[Math.min(this.n - 1, i + 1)];
    const mix = (x, y) => x.map((v, k) => v + (y[k] - v) * t);
    const side = a.q.reduce((x, v, k) => x + v * b.q[k], 0) < 0 ? -1 : 1;
    const q = a.q.map((v, k) => v + (b.q[k] * side - v) * t), l = Math.hypot(...q);
    return {
      pos: mix(a.p, b.p), quat: [q[1] / l, q[2] / l, q[3] / l, q[0] / l], shift: mix(a.s, b.s),
      lens: a.l + (b.l - a.l) * t, focus: a.f + (b.f - a.f) * t,
      corners: a.scr.length ? a.scr.map((c, k) => mix(c, b.scr[k])) : null,      // of the phone's glass
    };
  }
}

// The film's pictures on the graphics card. Made once, before the walk begins, and used in turns: making them later costs a visible hitch.
export class Pool {
  constructor(gl, doc, count) {
    this.gl = gl;
    this.used = new Map();                          // key: textures, oldest use first
    this.spare = Array.from({ length: count }, () => ({ pic: texture(gl, doc.size), map: texture(gl, [doc.map[0], doc.map[1] * 3]) }));
  }

  has(key) { return this.used.has(key); }

  take(key) {
    const t = this.used.get(key);
    if (t) { this.used.delete(key); this.used.set(key, t); }
    return t;
  }

  put(key, { pic, map }) {
    const { gl } = this;
    let t = this.spare.pop();
    if (!t) { const oldest = this.used.keys().next().value; t = this.used.get(oldest); this.used.delete(oldest); }
    for (const [to, from] of [[t.pic, pic], [t.map, map]]) {
      gl.bindTexture(gl.TEXTURE_2D, to);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, from);
      from.close();
    }
    this.used.set(key, t);
    return t;
  }

  free() { for (const t of [...this.spare, ...this.used.values()]) { this.gl.deleteTexture(t.pic); this.gl.deleteTexture(t.map); } }
}

export function texture(gl, [w, h], mips = 1) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, mips, gl.RGBA8, w, h);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}
