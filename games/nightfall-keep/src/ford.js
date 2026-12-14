// NK-149 render-only: Weidenfurt's face. Willows with hanging branches on both banks, and a shallow gravel ford with
// stepping stones where a road crosses the river (no bridge). Painted once into the static terrain picture.
// Never changes state.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { groundAt, distToPolyline } from './sim/terrain.js';
import { riverCurve } from './water.js';
import { col, rnd } from './landscape.js';

/** Where the roads cross the river: [x, y, ux, uy] with the road direction (one per road segment). */
export function roadCrossings(riverPts, roads) {
  const out = [];
  for (const road of roads) {
    for (let i = 1; i < road.length; i++) {
      const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d = 0; d < len; d += 4) {
        const x = ax + (bx - ax) * d / len; const y = ay + (by - ay) * d / len;
        if (distToPolyline(riverPts, x, y) < 3) { out.push([x, y, (bx - ax) / len, (by - ay) / len]); break; }
      }
    }
  }
  return out;
}

/** Willows [x, y, size] on both banks, on open ground, off the roads and the ford, back to front. */
export function willowSpots(T, roads, reach) {
  const F = THEME.ford;
  const { river } = T;
  const out = [];
  riverCurve(river.pts, F.step).forEach(([px, py, nx, ny], i) => {
    for (const side of [-1, 1]) {
      // Willows stand in groups of a few trees with open bank between them, not in a row.
      if (rnd(Math.floor(i / F.group), side + 115) > F.groups || rnd(i, side + 110) < F.skip) continue;
      const off = river.width / 2 + F.bank + rnd(i, side + 112) * F.bankSpread;
      const along = (rnd(i, side + 116) - 0.5) * F.step * 0.7;
      const x = px + nx * off * side - ny * along; const y = py + ny * off * side + nx * along;
      if (Math.abs(x) > reach || Math.abs(y) > reach) continue;
      const ground = groundAt(T, x, y);
      if (ground !== 'meadow' && ground !== 'hill') continue;
      if (roads.some((road) => distToPolyline(road, x, y) < F.clearRoad)) continue;
      out.push([x, y, F.size[0] + rnd(i, side + 114) * (F.size[1] - F.size[0])]);
    }
  });
  return out.sort((a, b) => a[1] - b[1]);
}

/** A weeping willow: short trunk, round crown and a curtain of hanging branches over the bank. */
function willow(c, x, y, s, t, i) {
  const F = THEME.ford;
  const lean = (rnd(i, 120) - 0.5) * s * 0.3;
  oval(c, x + s * 0.45, y + s * 0.12, s * 1.15, s * 0.32, col('hillShade', t, 0.45));
  c.strokeStyle = col('trunk', t); c.lineCap = 'round'; c.lineWidth = s * 0.22;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean, y - s * 0.6, x + lean * 0.6, y - s * 1.15); c.stroke();
  const cx = x + lean * 0.6; const cy = y - s * 1.35;
  oval(c, cx, cy, s * 0.95, s * 0.62, col('willowDark', t));
  // Hanging branches: thin curved strands from the crown down to the ground, a few light ones on the sunny side.
  for (const [key, width, share] of [['willowDark', 2.4, 1], ['willow', 1.8, 1], ['willowLight', 1.4, 0.45]]) {
    c.strokeStyle = col(key, t); c.lineWidth = width;
    c.beginPath();
    for (let k = 0; k < F.strands; k++) {
      if (rnd(i * 31 + k, 121 + width) > share) continue;
      const u = k / (F.strands - 1) - 0.5;
      const sx = cx + u * s * 1.75; const sy = cy - s * 0.15 + Math.abs(u) * s * 0.5;
      const ey = y - s * 0.12 - rnd(i * 31 + k, 123) * s * 0.35 - (key === 'willowLight' ? s * 0.15 : 0);
      c.moveTo(sx, sy);
      c.quadraticCurveTo(sx + u * s * 0.35, (sy + ey) / 2, sx + u * s * 0.2 + (rnd(i * 31 + k, 124) - 0.5) * 3, ey);
    }
    c.stroke();
  }
  oval(c, cx - s * 0.3, cy - s * 0.22, s * 0.45, s * 0.24, col('willowLight', t, 0.8));
}

/** NK-149: willows along the banks (see willowSpots). */
export function paintWillows(c, T, t, roads, reach) {
  willowSpots(T, roads, reach).forEach(([x, y, s], i) => willow(c, x, y, s, t, i));
}

/** A shallow ford: gravel bed under clear water, flat stepping stones along the road, ripples on both edges. */
export function paintFord(c, x, y, ux, uy, length, t) {
  const F = THEME.ford;
  const half = length * F.bed / 2; const wide = F.bedWide;
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(uy, ux));
  oval(c, 0, 0, half + 4, wide + 3, col('gravelDark', t, 0.45));
  oval(c, 0, 0, half, wide, col('gravel', t));
  for (let k = 0; k < F.pebbles; k++) {
    const px = (rnd(k, 130) - 0.5) * half * 1.8; const py = (rnd(k, 131) - 0.5) * wide * 1.6;
    if ((px / half) ** 2 + (py / wide) ** 2 > 0.85) continue;
    oval(c, px, py, 1.6 + rnd(k, 132) * 1.6, 1.2 + rnd(k, 133), col(k % 3 ? 'gravelDark' : 'rockLight', t, 0.8));
  }
  // Clear shallow water over the gravel: deeper (more water colour) in the middle of the stream.
  oval(c, 0, 0, half, wide, col('shallow', t, 0.28));
  oval(c, 0, 0, half * 0.6, wide * 0.85, col('water', t, 0.3));
  // Stepping stones in two staggered rows across the stream.
  for (let k = 0; k < F.stones; k++) {
    const sx = (k / (F.stones - 1) - 0.5) * half * 1.5; const sy = (k % 2 ? 6 : -6) + (rnd(k, 134) - 0.5) * 3;
    const r = F.stone * (0.85 + rnd(k, 135) * 0.3);
    oval(c, sx + 1.2, sy + 1.6, r * 1.05, r * 0.62, col('rockShade', t, 0.6), 0.3);
    oval(c, sx, sy, r, r * 0.58, col('rockShade', t), 0.3);
    oval(c, sx - r * 0.2, sy - r * 0.15, r * 0.6, r * 0.3, col('rock', t), 0.3);
  }
  // Ripples where the water runs over the gravel edge.
  c.strokeStyle = col('waterLight', t, 0.8); c.lineWidth = 1.6; c.lineCap = 'round';
  c.beginPath();
  for (const side of [-1, 1]) {
    for (let k = -2; k <= 2; k++) {
      const rx = k * half * 0.32; const ry = side * wide * Math.sqrt(Math.max(0, 1 - (rx / half) ** 2)) * 0.92;
      c.moveTo(rx - 6, ry); c.quadraticCurveTo(rx, ry + side * 3, rx + 6, ry);
    }
  }
  c.stroke();
  c.restore();
}
