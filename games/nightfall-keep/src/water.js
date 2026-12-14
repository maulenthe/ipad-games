// NK-110 render-only: the water moves. Light streaks drift downstream on rivers and brooks;
// on the coast foam breaks at the cliff foot and runs up the coves (coast.js), glints drift on the sea. Draws only, never changes state.
import { THEME } from './theme.js';
import { col } from './landscape.js';
import { distToPolyline } from './sim/terrain.js';
import { coastProfile, at } from './coast.js';

const W = THEME.water;
let key = null;
let curve = null;
let marks = [];

/**
 * Points along the river's smooth curve (the same quadratic curve the landscape paints), about `step` px apart.
 * Each point: [x, y, nx, ny] with the unit normal (left of the flow).
 */
export function riverCurve(pts, step) {
  const out = [];
  const push = (x, y) => out.push([x, y, 0, 0]);
  const quad = (ax, ay, cx, cy, bx, by) => {
    const n = Math.max(1, Math.ceil((Math.hypot(cx - ax, cy - ay) + Math.hypot(bx - cx, by - cy)) / step));
    for (let i = 1; i <= n; i++) {
      const k = i / n; const m = 1 - k;
      push(m * m * ax + 2 * m * k * cx + k * k * bx, m * m * ay + 2 * m * k * cy + k * k * by);
    }
  };
  push(pts[0][0], pts[0][1]);
  let [ax, ay] = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]; const [nx, ny] = pts[i + 1];
    const bx = (x + nx) / 2; const by = (y + ny) / 2;
    quad(ax, ay, x, y, bx, by);
    ax = bx; ay = by;
  }
  const [lx, ly] = pts[pts.length - 1];
  quad(ax, ay, (ax + lx) / 2, (ay + ly) / 2, lx, ly);
  for (let i = 0; i < out.length; i++) {
    const a = out[Math.max(0, i - 1)]; const b = out[Math.min(out.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out[i][2] = -(b[1] - a[1]) / len; out[i][3] = (b[0] - a[0]) / len;
  }
  return out;
}

/**
 * Fixed places for the drifting light streaks: every W.spacing px along the water, with a sideways offset,
 * never under a bridge (where a road crosses). On the coast they sit on the open sea away from the beach.
 */
export function flowMarks(river, roads) {
  const c = riverCurve(river.pts, W.step);
  const lanes = roads.map((r) => r.map((p) => [p.x, p.y]));
  const out = [];
  const every = Math.max(1, Math.round((river.sea ? W.seaSpacing : W.spacing) / W.step));
  const reach = river.sea ? river.width / 2 - W.seaBeach : river.width / 2 * W.lateral;
  for (let i = 0, n = 0; i + W.travel / W.step < c.length; i += every, n++) {
    // Spread across the stream, but off the light middle band the landscape already paints.
    const u = ((n * 0.618) % 1) * 2 - 1;
    const side = river.sea ? u * reach : Math.sign(u || 1) * (W.middle + (1 - W.middle) * Math.abs(u)) * reach;
    const [x, y] = c[i];
    const clear = (river.bridgeWidth || 0) / 2 + W.bridgeClear;
    if (lanes.some((r) => distToPolyline(r, x, y) < clear + W.travel)) continue;
    out.push({ i, side, rate: W.rate * (0.75 + ((n * 0.37) % 1) * 0.5), seed: (n * 0.413) % 1,
      size: 0.55 + ((n * 0.721) % 1) * 0.7, bend: (n % 2 ? 1 : -1) * W.bend });
  }
  return out;
}

/** Where a streak is at time `now`: arc index, sideways offset and its length (0 at birth and death, so nothing pops). */
export function markAt(m, now) {
  const phase = (now * m.rate + m.seed) % 1;
  return { i: m.i + Math.floor(phase * W.travel / W.step), side: m.side, len: W.dash * (m.size ?? 1) * Math.sin(Math.PI * phase) };
}

/** Per frame: streaks on the river (or the open sea) and the surf on the beach. */
export function drawWater(ctx, T, paths, now, t) {
  const { river } = T;
  if (key !== river || marks.paths !== paths.length) {
    key = river; curve = riverCurve(river.pts, W.step); marks = flowMarks(river, paths.map((p) => p.pts));
    marks.paths = paths.length;
  }
  // NK-145: on the frozen brook only the open channel in the middle moves.
  const narrow = T.look === 'winter' ? THEME.frost.channel : 1;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = col('waterLight', t, W.alpha + W.nightAlpha * t);
  ctx.lineWidth = river.sea ? W.seaWidth : W.width;
  ctx.beginPath();
  for (const m of marks) {
    const { i, side, len } = markAt(m, now);
    const [x, y, nx, ny] = curve[Math.min(curve.length - 1, i)];
    const px = x + nx * side * narrow; const py = y + ny * side * narrow;
    const dx = -ny * len / 2; const dy = nx * len / 2; // along the flow
    // A soft ripple: a short curve bowed a little to one side.
    ctx.moveTo(px - dx, py - dy); ctx.quadraticCurveTo(px + nx * m.bend, py + ny * m.bend, px + dx, py + dy);
  }
  ctx.stroke();
  if (river.sea) drawSurf(ctx, river, now, t);
  ctx.restore();
}

/** Foam at the foot of the cliff (it runs up the sand in the coves), rings around the sea stacks, slow swell lines. */
function drawSurf(ctx, river, now, t) {
  const { points, stacks } = coastProfile(river);
  for (let k = 0; k < 2; k++) {
    const wave = 0.5 + 0.5 * Math.sin(now * W.surf + k * Math.PI);
    ctx.strokeStyle = col('waterLight', t, (0.35 + 0.5 * wave) * (1 - 0.4 * t));
    ctx.lineWidth = W.foam * (0.6 + 0.6 * wave);
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) {
      const p = points[i];
      const d = p.shore - W.surfIn + (wave - 1 + p.cove * wave) * W.surfReach + Math.sin(i * 0.5 + now) * 2;
      const [x, y] = at(p, d);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const ring = 0.5 + 0.5 * Math.sin(now * W.surf * 1.3);
  ctx.strokeStyle = col('waterLight', t, (0.75 - 0.45 * ring) * (1 - 0.4 * t));
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const [x, y, r] of stacks) {
    const g = r + 3 + ring * W.stackFoam;
    ctx.moveTo(x + g, y); ctx.ellipse(x, y, g, g * 0.85, 0, 0, Math.PI * 2);
  }
  ctx.stroke();
  // Swell: dashed light lines far out, drifting slowly towards the shore.
  ctx.setLineDash([10, 16]);
  ctx.lineDashOffset = -now * 14;
  ctx.lineWidth = 2.5;
  for (const off of W.swell) {
    const d = off + Math.sin(now * 0.8 + off) * 4;
    ctx.strokeStyle = col('waterLight', t, 0.5 - off / 500);
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 3) {
      const [x, y] = at(points[i], points[i].shore - d);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
}
