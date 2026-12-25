// The phone rises fast: between two pictures of the film it moves by a fifth of the screen. Mixing the two pictures there shows
// two half phones. Its glass is known exactly in every picture, so the phone and what is behind it are put together apart.
// Matrices are written by rows: [a, b, c, d, e, f, g, h, i].
const FAST = .018;                                    // of the picture's height; slower movements are bent well enough by the map

// From the phone (0..1, 0..1) to the picture; corners go round from the upper left.
function onto([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}

function back([a, b, c, d, e, f, g, h, i]) {          // the way back; its length does not matter, the shader divides
  return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
}

/** The matrices for the mix of pictures i and j at t, or null where nothing moves that fast. */
export function rise(track, i, j, t) {
  const a = track[i].scr, b = track[j].scr;
  if (i === j || !a?.length || !b?.length || Math.abs(a[0][1] - b[0][1]) < FAST || Math.min(a[0][1], b[0][1]) > 1.05) return null;
  const A = onto(a), B = onto(b), now = onto(a.map(([x, y], k) => [x + (b[k][0] - x) * t, y + (b[k][1] - y) * t]));
  return { near: Math.max(...a.map((c) => 1 / c[2]), ...b.map((c) => 1 / c[2])), ways: { uNow: back(now), uToA: A, uToB: B, uInA: back(A), uInB: back(B) } };
}
