// The score: what the garden does at each point of the page.
// Every mark is [scroll position, value]; positions are read from where the sections really are.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// The marks count 120 moments for shot A and 44 for shot B; the film holds fewer pictures.
const MOMENTS = { a: 119, b: 43 };

export class Score {
  constructor(steps) {
    this.steps = steps;
    this.probe = document.createElement('i');       // the height of the screen with the browser's bars out: it does not change while they slide
    this.probe.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden';
    document.body.append(this.probe);
    this.measure();
  }

  measure() {
    const place = (id) => {
      const r = document.getElementById(id).getBoundingClientRect();
      return [r.top + scrollY, r.height];
    };
    const h = (this.h = this.probe.offsetHeight || document.documentElement.clientHeight);
    const [t] = place('talks'), [o] = place('one'), [f, fH] = place('what');
    const [p, pH] = place('privacy'), [m, mH] = place('money'), [e, eH] = place('whole');
    const F = f + fH - h;                       // the last moment of the phone
    this.features = [f, F];
    this.named = [o - h * .1, o + h * .33];                  // while the words under "bir" and "gap" stand
    this.under = document.querySelector('.gloss').offsetTop / h;
    this.said = [t - h * .15, t + h * .47];                  // while the sentence of `talks` stands

    const dusk = Math.max(p + h * .12, m - h * 1.25), night = Math.max(dusk + h * .2, m - h * .78);      // dark before the questions come in from below

    this.wide = {
      // Film. The camera waits near the first bubble until the sentence has passed above it.
      a: [[0, 0], [t + h * .16, 21], [t + h * .52, 42], [o, 77.6], [f - h * .8, 80], [f - h * .36, 95.5], [f, 99.5], [F, 119]],
      b: [[F + h * .1, 0], [p + pH - h, 8], [m + mH - h * .9, 15], [e + (eH - h) * .7, 43]],
      wipe: [[F + h * .06, 0], [F + h * .62, 1]],
      lit: [[f - h * .42, 0], [f - h * .18, 1], [F + h * .5, 1]],
      // Night drawn over a part of the picture, where words stand.
      left: [[0, .86], [t + h * .2, .74], [o - h * .2, 0], [f - h * .72, 0], [f - h * .4, .88], [f, .9], [F, .9], [p, .93],
        [m - h * .4, .9], [e - h * .5, .4], [e - h * .1, 0]],
      dim: [[F + h * .4, 0], [p + h * .1, .06], [dusk, .1], [night, .865], [e - h * .38, .865], [e - h * .02, 0]],
      foot: [[0, .55], [t, .35], [o - h * .3, .1], [f - h * .7, .1], [f, .15], [F, .15], [p, 0]],
      top: [[e - h * .5, 0], [e - h * .34, .8], [e - h * .1, .6], [e, 0]],        // the last question stays readable while the cloth lights up
      base: [[o - h * .3, 0], [o - h * .04, 1], [o + h * .26, 1], [o + h * .42, 0]],     // under the words "bir" and "gap"
      // Which part of the picture a very wide screen keeps: .5 the middle, 1 the ground with the words "bir" and "gap".
      keep: [[o - h * .5, .5], [o - h * .05, 1], [f - h * .7, 1], [f - h * .2, .5]],
      fit: [[o - h * .5, 0], [o - h * .05, 1], [f - h * .7, 1], [f - h * .2, 0]],         // both words whole on squarish screens
    };
    this.tall = {
      ...this.wide,
      wipe: [[F + h * .01, 0], [F + h * .42, 1]],
      keep: [[f - h * .7, .5], [f, .22], [F + h * .1, .22], [F + h * .5, .5]],        // tablets: the head of the phone
      left: [[0, 0], [t - h * .4, .55], [t + h * .3, .4], [o - h * .4, 0]],
      top: [[0, .9], [t - h * .5, .3], [t, .72], [o - h * .35, .5], [o - h * .05, .1], [f - h * .7, 0], ...this.wide.top],
      foot: [[0, .82], [h * .4, .5], [t, .3], [o - h * .1, .1], [f - h * .8, .1], [f, .97], [F, .97], [F + h * .5, .3], [e, 0]],
      dim: [[F + h * .05, 0], [F + h * .3, .4], [p - h * .3, .73], [m - h * .5, .86], [e - h * .34, .86], [e + h * .02, 0]],
    };
  }

  at(y, portrait) {
    const marks = portrait ? this.tall : this.wide, out = {};
    for (const k in marks) out[k] = read(marks[k], y);
    out.walk = out.a;
    out.a /= MOMENTS.a;                          // from here on a share of the shot
    out.b /= MOMENTS.b;
    out.inB = out.wipe > .5;
    out.named = y > this.named[0] && y < this.named[1];
    out.under = this.under;
    out.said = y > this.said[0] && y < this.said[1];
    // The five screens of the phone: each holds for four fifths of its time, then slides on.
    const [from, to] = this.features, last = this.steps - 1;
    const u = clamp((y - from) / (to - from)) * this.steps, i = Math.min(last, Math.floor(u));
    out.step = i + (i < last ? ease((u - i - .8) / .2) : 0);
    out.panel = Math.min(last, Math.round(out.step));
    return out;
  }
}

function read(marks, y) {
  if (y <= marks[0][0]) return marks[0][1];
  for (let i = 1; i < marks.length; i++) {
    if (y > marks[i][0]) continue;
    const [a, u] = marks[i - 1], [b, v] = marks[i];
    return u + (v - u) * (y - a) / Math.max(1, b - a);
  }
  return marks[marks.length - 1][1];
}
