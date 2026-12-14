// NK-140 render-only: the cliff coast. The land ends in a grass lip over a grey rock face; at its foot the sea,
// in two coves a sand beach, sea stacks in the surf, and the water gets deeper away from the shore.
// One profile (coastProfile) serves the static painting here and the moving surf in water.js. Never changes state.
import { THEME } from './theme.js';
import { riverCurve } from './water.js';
import { col, rnd } from './landscape.js';

const C = THEME.coast;
let cached = null;

/** Smooth noise in [-1, 1] along the coast (arc length s), different per seed. */
const wave = (s, k) => Math.sin(s / 97 + k) * 0.6 + Math.sin(s / 41 + k * 2.3) * 0.3 + Math.sin(s / 17 + k * 4.1) * 0.1;

/**
 * The coast as seen from the land. Each point: { x, y, nx, ny } on the sea line (normal points to the land) and
 * distances along that normal: `lip` = grass edge, `foot` = bottom of the rock face, `shore` = where the water starts
 * (below the foot, or further out where a cove has sand), `cove` 0–1. Plus `stacks`: rocks in the sea [x, y, r].
 */
export function coastProfile(river) {
  if (cached?.river === river) return cached;
  const curve = riverCurve(river.pts, C.step);
  const mid = curve[Math.floor(curve.length / 2)];
  const land = (mid[2] * -mid[0] + mid[3] * -mid[1]) > 0 ? 1 : -1; // the side that faces the village (origin)
  const length = (curve.length - 1) * C.step;
  const points = curve.map(([x, y, nx, ny], i) => {
    const s = i * C.step;
    const cove = Math.max(...C.coves.map((f) => Math.exp(-(((s - f * length) / C.coveHalf) ** 2))));
    const lip = C.lip + wave(s, 1) * C.lipWiggle + (rnd(i, 50) - 0.5) * C.jag;
    const foot = lip - (C.face + wave(s, 7) * C.faceWiggle) * (1 - cove * C.coveFace) + (rnd(i, 51) - 0.5) * C.jag;
    return { x, y, nx: nx * land, ny: ny * land, lip, foot, shore: foot - cove * C.sand * (0.85 + 0.15 * wave(s, 3)), cove };
  });
  const stacks = [];
  for (let k = 0; stacks.length < C.stacks && k < C.stacks * 8; k++) {
    const p = points[Math.floor(rnd(k, 31) * points.length)];
    if (p.cove > 0.2) continue;
    const r = C.stackR[0] + rnd(k, 32) * (C.stackR[1] - C.stackR[0]);
    const d = p.shore - r - C.stackNear - rnd(k, 33) * C.stackFar;
    const x = p.x + p.nx * d; const y = p.y + p.ny * d;
    if (stacks.some(([sx, sy, sr]) => Math.hypot(sx - x, sy - y) < sr + r + C.stackGap)) continue;
    stacks.push([x, y, r]);
  }
  cached = { river, points, stacks };
  return cached;
}

/** A point `d` px from the sea line along the land normal. */
export const at = (p, d) => [p.x + p.nx * d, p.y + p.ny * d];

/** Path along the coast at distance f(p) from the sea line. */
function line(c, points, f, move = true) {
  points.forEach((p, i) => { const [x, y] = at(p, f(p)); if (i || !move) c.lineTo(x, y); else c.moveTo(x, y); });
}

/** A band between two distances along the whole coast, filled. */
function band(c, points, near, far, color) {
  c.beginPath();
  line(c, points, near);
  line(c, [...points].reverse(), far, false);
  c.closePath(); c.fillStyle = color; c.fill();
}

/** Static painting: open sea with shallow water at the shore, sand coves, the rock face, the grass lip, sea stacks. */
export function paintCoast(c, river, t) {
  const { points, stacks } = coastProfile(river);
  // The sea reaches the map edge; it lightens towards the shore (shallow bands with a little wobble).
  band(c, points, (p) => p.lip, () => -C.open, col('deep', t));
  C.shallow.forEach(([w, key, a], k) => band(c, points, (p) => p.shore, (p) => p.shore - w * (1 + 0.25 * wave(p.y, 9 + k)), col(key, t, a)));
  // The cliff casts its shadow on the water at its foot (not on the open coves).
  band(c, points, (p) => p.shore, (p) => p.shore - C.shadow * (1 - p.cove), col('deep', t, 0.35));
  // Sand in the coves, wet and darker at the water line.
  band(c, points, (p) => p.foot + 2, (p) => p.shore, col('bank', t));
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); line(c, points, (p) => p.shore + 3); c.strokeStyle = col('cliffDark', t, 0.25); c.lineWidth = 5; c.stroke();
  // The rock face: in shadow (light from the top left), lit on its upper part, cut by uneven cracks and broken ledges.
  band(c, points, (p) => p.lip, (p) => p.foot, col('rockShade', t));
  band(c, points, (p) => p.lip, (p) => p.lip - (p.lip - p.foot) * (0.4 + 0.15 * wave(p.y, 5)), col('rock', t, 0.7));
  band(c, points, (p) => p.foot, (p) => p.foot + (p.lip - p.foot) * 0.3, col('cliffDark', t, 0.35));
  c.lineCap = 'round';
  points.forEach((p, i) => {
    if (i % 3 || rnd(i, 40) < C.crackSkip) return;
    const face = p.lip - p.foot; const lean = (rnd(i, 41) - 0.5) * 8;
    const [ax, ay] = at(p, p.lip - 3 - rnd(i, 46) * face * 0.3); const [bx, by] = at(p, p.foot + 2 + rnd(i, 42) * face * 0.35);
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx + lean * p.ny, by - lean * p.nx);
    c.strokeStyle = col('cliffDark', t, 0.3 + rnd(i, 47) * 0.3); c.lineWidth = 1.5 + rnd(i, 48) * 1.5; c.stroke();
  });
  for (const [k, seed] of C.ledges) {
    for (const [key, lift, width, a] of [['rock', 1.5, 2, 0.55], ['cliffDark', 0, 2.5, 0.55]]) {
      c.beginPath();
      let open = false;
      points.forEach((p) => {
        if (wave(p.y, seed) < 0) { open = false; return; }
        const [x, y] = at(p, p.lip - (p.lip - p.foot) * k + lift);
        if (open) c.lineTo(x, y); else c.moveTo(x, y);
        open = true;
      });
      c.strokeStyle = col(key, t, a); c.lineWidth = width; c.stroke();
    }
  }
  // Dark wet foot, then the sunny rock rim and the grass lip with tufts hanging over the edge.
  c.beginPath(); line(c, points, (p) => p.foot + 1); c.strokeStyle = col('cliffDark', t, 0.7); c.lineWidth = 4; c.stroke();
  c.beginPath(); line(c, points, (p) => p.lip - 2); c.strokeStyle = col('rockLight', t, 0.4); c.lineWidth = 2; c.stroke();
  c.beginPath(); line(c, points, (p) => p.lip + 3); c.strokeStyle = col('meadowDark', t); c.lineWidth = 5; c.stroke();
  c.fillStyle = col('tuft', t);
  points.forEach((p, i) => {
    if (i % 3) return;
    const w = 4 + rnd(i, 43) * 4; const h = 4 + rnd(i, 44) * 6;
    const [ax, ay] = at(p, p.lip + 4); const [tx, ty] = at(p, p.lip - h);
    c.beginPath(); c.moveTo(ax - p.ny * w, ay + p.nx * w); c.lineTo(tx, ty); c.lineTo(ax + p.ny * w, ay - p.nx * w); c.closePath(); c.fill();
  });
  // Boulders that fell to the foot of the cliff.
  points.forEach((p, i) => {
    if (i % 9 || p.cove > 0.5) return;
    const r = 4 + rnd(i, 45) * 5; const [x, y] = at(p, p.foot - r * 0.6);
    c.fillStyle = col('rockShade', t); c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = col('rock', t); c.beginPath(); c.ellipse(x - r * 0.25, y - r * 0.3, r * 0.6, r * 0.45, 0, 0, Math.PI * 2); c.fill();
  });
  // Sea stacks, each with a small rock beside it.
  for (const [x, y, r] of stacks) rock(c, x + r * 0.85, y + r * 0.45, r * 0.45, t);
  for (const [x, y, r] of stacks) rock(c, x, y, r, t);
}

/** One rock in the sea: a shadow on the water, a dark body, a lit top and a light spot. */
function rock(c, x, y, r, t) {
  c.fillStyle = col('deep', t, 0.6); c.beginPath(); c.ellipse(x + r * 0.35, y + r * 0.3, r * 1.1, r * 0.8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = col('rockShade', t); c.beginPath(); c.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = col('rock', t); c.beginPath(); c.ellipse(x - r * 0.18, y - r * 0.28, r * 0.72, r * 0.55, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = col('rockLight', t, 0.8); c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.42, r * 0.3, r * 0.2, 0, 0, Math.PI * 2); c.fill();
}
