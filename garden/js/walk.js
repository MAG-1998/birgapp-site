// The walk: every frame reads where the page is, lets the film glide there, and draws it.
const FOLLOW = ['wipe', 'step', 'lit', 'left', 'dim', 'foot', 'top', 'base', 'under', 'keep', 'fit'];   // values that glide after the score
const $$ = (s) => [...document.querySelectorAll(s)];

export class Walk {
  constructor({ stage, score, pace, screens, onFirst, onError }) {
    Object.assign(this, { stage, score, pace, screens, onFirst, onError });
    this.panels = $$('.panel');
    this.stitches = $$('.count i');
    this.gloss = document.querySelector('.gloss');
    this.sentence = document.querySelector('.talks .say');
    // s is what is drawn now; aim is where the visitor's hand wants it.
    this.s = { a: 0, b: 0, time: 0, pointer: [.7, .4], sway: [0, 0], glow: 0, wave: [.5, .5, 9] };
    this.aim = { x: 0, y: 0, glow: 0, px: .7, py: .4 };
    Object.assign(this, { last: 0, begun: 0, panel: -1, seen: -1, rest: 0, odd: false, on: false, fresh: true });
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => this.follow(e), { passive: true });
    addEventListener('pointerup', (e) => this.touch(e), { passive: true });
    document.addEventListener('visibilitychange', () => { this.last = 0; if (!document.hidden) this.next(); });
  }

  start() { this.on = true; this.last = 0; this.fresh = true; this.next(); }

  stop() { this.on = false; cancelAnimationFrame(this.asked); }

  next() { cancelAnimationFrame(this.asked); this.asked = requestAnimationFrame((t) => this.frame(t)); }

  /** Where the film should be now: shares of the two shots, and which of them is in front. */
  place() { return this.score.at(scrollY, this.stage.portrait); }

  follow(e) {
    const { aim } = this;
    aim.px = e.clientX / innerWidth;
    aim.py = e.clientY / innerHeight;
    aim.x = aim.px * 2 - 1;
    aim.y = aim.py * 2 - 1;
    aim.glow = .55;
    this.rest = Math.min(this.rest, 200);
  }

  // A touch on the garden runs through the threads as a wave. (A finger that scrolls ends in pointercancel, not here.)
  touch(e) {
    if (e.target.closest?.('a, button, summary, details')) return;
    this.s.wave = [e.clientX / innerWidth, e.clientY / this.stage.canvas.clientHeight, 0];
    this.rest = Math.min(this.rest, 200);
  }

  frame(now) {
    if (!this.on || document.hidden) return;
    this.next();
    this.odd = !this.odd;
    if (this.rest > 4000 && this.odd) return;                              // nothing but pollen moves: half the pictures are enough
    try { this.draw(now); } catch (e) { this.stop(); this.onError(e); }
  }

  draw(now) {
    const { s, aim, stage } = this, real = this.last ? now - this.last : 16, dt = Math.min(100, real);
    this.last = now;
    this.begun ||= now;

    const to = this.place(), quick = 1 - Math.exp(-dt / 95), slow = 1 - Math.exp(-dt / 420);
    to.a *= stage.a.n - 1;
    to.b *= stage.b.n - 1;
    if (scrollY !== this.seen) { this.seen = scrollY; this.rest = 0; } else this.rest += dt;
    if (this.rest > 160) { to.a = Math.round(to.a); to.b = Math.round(to.b); }  // at rest the film settles on a whole, sharp picture
    s.a = this.fresh || Math.abs(to.a - s.a) > 16 ? to.a : s.a + (to.a - s.a) * quick;
    s.b = this.fresh || Math.abs(to.b - s.b) > 9 ? to.b : s.b + (to.b - s.b) * quick;
    for (const n of FOLLOW) s[n] = this.fresh ? to[n] : s[n] + (to[n] - s[n]) * quick;
    this.fresh = false;
    if (s.wipe > .998) s.wipe = 1;
    if (s.wipe < .002) s.wipe = 0;

    s.time = (now - this.begun) / 1000;
    s.wave[2] += dt / 1000;
    s.sway[0] += (aim.x * .8 + Math.sin(s.time * .31) * .38 - s.sway[0]) * slow;
    s.sway[1] += (aim.y * .55 + Math.sin(s.time * .23 + 1) * .30 - s.sway[1]) * slow;
    s.pointer[0] += (aim.px - s.pointer[0]) * slow * 1.6;
    s.pointer[1] += (aim.py - s.pointer[1]) * slow * 1.6;
    s.glow += (aim.glow - s.glow) * slow;

    const inA = s.wipe < .999, film = inA ? stage.a : stage.b;
    if (inA) stage.a.seek(s.a, Math.min(4, Math.abs(to.a - s.a) | 0));
    if (to.walk > 104) stage.b.seek(s.b, Math.min(4, Math.abs(to.b - s.b) | 0));
    if (to.walk > 50) stage.loadScreens(this.screens());
    if (stage.draw(s)) this.onFirst();
    if (this.rest <= 4000) this.pace.frame(real, film.gap ?? 99);
    if (to.panel !== this.panel) this.turn(to.panel);
    this.sentence.classList.toggle('on', to.said);
    this.gloss.classList.toggle('on', to.named);
  }

  turn(i) {
    this.panel = i;
    this.panels.forEach((p, k) => p.classList.toggle('on', k === i));
    this.stitches.forEach((p, k) => p.classList.toggle('on', k <= i));
  }
}
