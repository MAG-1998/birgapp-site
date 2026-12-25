// Takes care of slow devices and slow lines: which garden a visitor gets, and when to step down.
//   full   sharp pictures, all of the light and pollen
//   lite   smaller pictures (a third of the weight), simpler light, less pollen
//   still  the page without the film: complete, only not moving
const kept = { get: () => { try { return sessionStorage.getItem('garden'); } catch { return null; } }, set: (v) => { try { sessionStorage.setItem('garden', v); } catch {} } };
export const remember = kept.set;

/** The garden to begin with, from what the browser says about itself. `?garden=lite` in the address asks for one, for testing. */
export function firstTier() {
  const asked = new URLSearchParams(location.search).get('garden'), line = navigator.connection ?? {};
  if (['full', 'lite', 'still'].includes(asked)) return asked;
  if (kept.get()) return kept.get();
  if (line.saveData || /2g/.test(line.effectiveType)) return 'still';
  return line.effectiveType === '3g' || line.downlink < .7 || navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 ? 'lite' : 'full';
}

/** How fast the pictures come in. Counts only the time in which something was on its way, by the browser's own clock of the line. */
export class Line {
  constructor() { this.bytes = this.time = this.until = 0; }

  came(address, bytes) {
    const e = performance.getEntriesByName(address).at(-1);
    if (!e?.responseEnd) return;
    this.bytes += bytes;
    this.time += Math.max(0, e.responseEnd - Math.max(e.requestStart || e.startTime, this.until));
    this.until = Math.max(this.until, e.responseEnd);
    if (this.bytes > 9e5) { this.bytes /= 2; this.time /= 2; }                 // what happened lately counts more
  }

  get slow() { return (this.bytes > 1.5e5 || this.time > 1500) && this.bytes * 8 / this.time < 1500; }      // kilobits a second
}

/** Watches how long the frames take. First it draws fewer pixels; when that is not enough it asks for a lighter garden. */
export class Pace {
  constructor(stage, stepDown) {
    Object.assign(this, { stage, stepDown });
    this.restart();
  }

  restart() { this.took = []; this.skip = 12; this.calm = 0; this.before = 0; this.capped = false; this.bad = 0; this.late = 0; }

  /** `behind`: how many pictures the film is away from where it should be. */
  frame(dt, behind) {
    if (this.skip-- > 0 || dt > 700) return;                                    // the first frames, or a page that was put aside
    this.late = navigator.onLine === false || behind < 3 ? Math.max(0, this.late - dt / 3) : this.late + dt;
    if (this.late > (this.stage.lite ? 4500 : 1300)) { this.late = 0; return this.stepDown('the line is slow'); }
    this.took.push(dt);
    const sum = this.took.reduce((a, b) => a + b, 0);
    if (this.took.length < 8 || (this.took.length < 45 && sum < 700)) return;
    const s = this.took.sort((a, b) => a - b), middle = s[s.length >> 1], most = s[Math.floor(s.length * .85)], steady = most - s[Math.floor(s.length * .15)] < 5;
    this.took = [];
    this.judge(middle, steady);
  }

  judge(middle, steady) {
    const { stage } = this, limit = this.capped ? 38 : 21;
    if (middle <= limit) {
      this.bad = 0;
      if (middle < 17.6 && ++this.calm > 20 && stage.quality < 1) { stage.setQuality(stage.quality * 1.12); this.calm = 0; }
      return;
    }
    this.calm = 0;
    // A phone that saves its battery shows 30 pictures a second whatever is drawn. Fewer pixels do not help it, so it keeps them.
    if (!this.capped && steady && middle > 30 && middle < 36 && this.before > 30 && this.before < 36) { this.capped = true; stage.setQuality(1); return; }
    this.before = middle;
    if (middle > 45 && ++this.bad > 1) { this.bad = 0; return this.stepDown('the pictures are slow'); }
    if (stage.quality > (stage.lite ? .63 : .55)) return stage.setQuality(stage.quality * (middle > 30 ? .7 : .82));
    if (!stage.lite) this.stepDown('the pictures are slow');
  }
}
