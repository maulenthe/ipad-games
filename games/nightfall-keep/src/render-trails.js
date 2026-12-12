// QA 12.12.: trampled grass where the enemies walked last night (sim/trails.js). Draws only.
// The marks change once a morning, so they are painted into one offscreen canvas and reused every frame.
import { CONFIG } from './config.js';
import { oval } from './drawing.js';
import { col, rnd } from './landscape.js';
import { trailStrength } from './sim/trails.js';
import { distToPolyline, groundAt, terrainOf } from './sim/terrain.js';

const C = CONFIG.trails.cell;
const PAD = C * 1.5; // patches reach up to 1.35 cells past their centre
const ROAD_HALF = 17; // the earth road painted by landscape.js is 34 wide

export function createTrailPainter() {
  const cv = document.createElement('canvas');
  const c = cv.getContext('2d');
  let key = null;
  let box = null; // world rectangle of the canvas, null = nothing to show

  function paint(state, t) {
    const T = terrainOf(state);
    const roads = state.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
    const marks = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const k in state.trails) {
      const s = trailStrength(state.trails[k], state.night);
      if (!s) continue;
      const [cx, cy] = k.split(',').map(Number);
      marks.push(cx, cy, s, state.trails[k][2]);
      minX = Math.min(minX, cx); minY = Math.min(minY, cy); maxX = Math.max(maxX, cx); maxY = Math.max(maxY, cy);
    }
    box = null;
    if (!marks.length) return;
    box = { x: minX * C - PAD, y: minY * C - PAD, w: (maxX - minX + 1) * C + 2 * PAD, h: (maxY - minY + 1) * C + 2 * PAD };
    cv.width = Math.ceil(box.w); cv.height = Math.ceil(box.h);
    c.setTransform(1, 0, 0, 1, -box.x, -box.y);
    c.lineCap = 'round';
    for (let i = 0; i < marks.length; i += 4) {
      const cx = marks[i], cy = marks[i + 1], s = marks[i + 2];
      const a = marks[i + 3] / CONFIG.trails.dirs * Math.PI;
      const ux = Math.cos(a), uy = Math.sin(a);
      const x = (cx + 0.5) * C + (rnd(cx, cy) - 0.5) * C * 0.35;
      const y = (cy + 0.5) * C + (rnd(cy, cx) - 0.5) * C * 0.35;
      if (groundAt(T, x, y) === 'water') continue;
      if (roads.some((r) => distToPolyline(r, x, y) < ROAD_HALF)) {
        // On the earth road: only footprints in the dust.
        footprints(x, y, ux, uy, a, s, t);
        continue;
      }
      // Pressed, yellowed grass: a soft patch along the walk.
      // QA 12.12.: long along the walk, so neighbouring cells join into one band you can follow by eye.
      const r = C * (1.05 + rnd(cx, cy + 7) * 0.3);
      oval(c, x, y, r, C * 0.6, col('trodden', t, 0.4 + 0.4 * s), a);
      // Flattened blades lying in the walking direction.
      c.strokeStyle = col('straw', t, 0.3 + 0.5 * s); c.lineWidth = 1.4; c.beginPath();
      for (let k = -1; k <= 1; k++) {
        const ox = x - uy * k * C * 0.22 + ux * (rnd(cx + k, cy) - 0.5) * C * 0.3;
        const oy = y + ux * k * C * 0.22 + uy * (rnd(cx + k, cy) - 0.5) * C * 0.3;
        c.moveTo(ox - ux * C * 0.28, oy - uy * C * 0.28);
        c.lineTo(ox + ux * C * 0.28, oy + uy * C * 0.28);
      }
      c.stroke();
      if (s >= 0.5) footprints(x, y, ux, uy, a, s, t);
    }
  }

  /** Two small prints side by side, a step apart. */
  function footprints(x, y, ux, uy, a, s, t) {
    for (const side of [-1, 1]) {
      oval(c, x - uy * side * 3 + ux * side * 4, y + ux * side * 3 + uy * side * 4, 2.2, 1.4, col('rut', t, 0.35 + 0.4 * s), a);
    }
  }

  /** `stamp` changes when the picture must be painted again (new game, new morning, day ↔ night). */
  return function drawTrails(ctx, state, stamp, t, flash = 0) {
    if (!state.trails) return;
    if (stamp !== key) { key = stamp; paint(state, t); }
    if (!box) return;
    ctx.drawImage(cv, box.x, box.y, box.w, box.h);
    if (!flash) return;
    // Drawn a second time it shows stronger (shown from the morning report).
    ctx.globalAlpha = flash;
    ctx.drawImage(cv, box.x, box.y, box.w, box.h);
    ctx.globalAlpha = 1;
  };
}
