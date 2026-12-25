// Starts the live garden over a page that is complete without it, and takes it away again when it would not be smooth.
import { Stage } from './stage.js';
import { Score } from './score.js';
import { Walk } from './walk.js';
import { avif } from './open.js';
import { firstTier, remember, Line, Pace } from './care.js';

const root = document.documentElement, $ = (s) => document.querySelector(s);
const tall = matchMedia('(max-aspect-ratio: 9/10)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let release = () => {};                                              // lets go of the pictures and of what is still on its way
const PATIENCE = 4000;                                              // so long may the first picture of a garden take

calm.addEventListener('change', () => location.reload());
if (root.classList.contains('live')) start().catch((e) => still(e.message));

async function start() {
  let tier = firstTier(), avifs = true, walk = null, ending = 0;
  root.dataset.tier = tier;
  if (tier === 'still') return still('chosen at the start');
  avifs = await avif();
  if (!avifs) tier = 'lite';
  const canvas = $('#garden'), line = new Line(), score = new Score(document.querySelectorAll('.panel').length);
  let stage = new Stage(canvas, line);

  const film = async (kind) => (await fetch(new URL(`../seq/${tall.matches ? 'phone' : 'desk'}-${avifs ? kind : 'webp'}.json`, import.meta.url))).json();
  const place = () => score.at(scrollY, tall.matches);
  let asked = 0;
  release = () => { asked++; walk?.stop(); stage.close(); };
  const wear = async (kind) => {
    const mine = ++asked, doc = await film(kind);
    if (mine !== asked || !await stage.use(doc, kind === 'lite', place)) return false;       // another one was asked for meanwhile
    tier = root.dataset.tier = kind;
    return true;
  };
  const screens = () => [...document.querySelectorAll('.panel')].map((p) => `${p.dataset.screen}-${stage.portrait || stage.lite ? 540 : 900}.${avifs ? 'avif' : 'webp'}`);

  // The first picture: sharp if it comes in time, else the light garden, else the still page.
  if (tier === 'full') await inTime(wear('full')).catch(() => inTime(wear('lite')));
  else await inTime(wear('lite'));

  let stepping = false;
  const stepDown = async (why) => {
    if (stepping || !walk) return;
    stepping = true;
    root.dataset.step = why;
    if (tier === 'lite') { remember('still'); return still(why); }
    try { remember('lite'); await wear('lite'); stage.setQuality(1); pace.restart(); walk.fresh = true; } catch { still(why); }
    stepping = false;
  };
  const pace = new Pace(stage, stepDown);
  walk = new Walk({ stage, score, pace, screens, onFirst: () => root.classList.add('ready'), onError: (e) => still(e.message) });
  const watch = setInterval(() => { if (!root.classList.contains('live')) clearInterval(watch); else if (tier === 'full' && line.slow) stepDown('the line is slow'); }, 500);

  addEventListener('resize', () => { stage.resize(); score.measure(); });
  addEventListener('load', () => score.measure());
  document.fonts?.ready.then(() => score.measure());
  new ResizeObserver(() => score.measure()).observe(document.body);
  // A phone turned on its side needs the other film. The one it has plays on until the new one is here.
  tall.addEventListener('change', async () => {
    score.measure();
    try { if (await wear(tier)) { walk.fresh = true; pace.restart(); } } catch { still('the other film did not come'); }
  });
  // iPhones take the graphics away from a page that was long in the background. The first picture stands in until they give it back.
  canvas.addEventListener('webglcontextlost', (e) => {
    if (!root.classList.contains('live')) return;
    e.preventDefault();
    walk.stop();
    root.classList.remove('ready');
    ending = setTimeout(() => still('the graphics were taken away'), 4000);
  });
  canvas.addEventListener('webglcontextrestored', async () => {
    clearTimeout(ending);
    try {
      stage.a.free();
      stage.b.free();
      stage = walk.stage = pace.stage = new Stage(canvas, line);
      if (await inTime(wear(tier))) { pace.restart(); walk.start(); }
    } catch (e) { still(e.message); }
  });
  walk.start();
}

function inTime(promise) {
  return Promise.race([promise, new Promise((_, no) => setTimeout(() => no(Error('the first picture came too late')), PATIENCE))]);
}

/** Ends the film and shows the still page, at the place where the visitor is reading. */
function still(why) {
  if (!root.classList.contains('live')) return;
  const middle = innerHeight * .45, open = document.querySelector('.panel.on');
  let mark = [...document.querySelectorAll('main > section, footer')].find((x) => { const r = x.getBoundingClientRect(); return r.top <= middle && r.bottom > middle; }), share = 0;
  if (mark?.id === 'what' && open) mark = open;
  else if (mark) { const r = mark.getBoundingClientRect(); share = (middle - r.top) / r.height; }
  const atTop = scrollY < 40;
  root.classList.remove('live', 'ready');
  release();
  root.dataset.still = why;
  root.dataset.tier = 'still';
  if (atTop || !mark) return;
  const r = mark.getBoundingClientRect();
  scrollTo({ top: scrollY + r.top + r.height * share - (share ? middle : 90), behavior: 'instant' });
}

// The header steps aside while the visitor walks on, and comes back on the first step back.
{
  const mast = $('.mast');
  let y = scrollY;
  addEventListener('scroll', () => {
    const d = scrollY - y;
    mast.classList.toggle('down', scrollY > innerHeight * .5);
    if (Math.abs(d) < 6 && scrollY > 80) return;
    mast.classList.toggle('away', d > 0 && scrollY > 80);
    y = scrollY;
  }, { passive: true });
}
