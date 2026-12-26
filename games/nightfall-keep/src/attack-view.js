import { worldToScreen } from './engine/camera.js';
import { attackEntrance, pointOnPath } from './sim/map.js';
import { CONFIG } from './config.js';
import { sideName } from './sim/morning-choice.js';
import { THEME } from './theme.js';

const at = { x: 0, y: 0, ux: 0, uy: 0 };

/** v0.155: the distance along a road where the village begins (its outermost building or gate there, at least the place of the front
 * wall). Everything red – cone, chevrons, sign – stays outside of it. */
export function villageEdge(state, path) {
  const { reach, gap, look } = THEME.attackSide.edge;
  const front = path.length - CONFIG.placement.frontDistance;
  for (let d = front - look; d < front; d += 16) {
    pointOnPath(path, d, at);
    for (const s of state.slots) {
      if (s.building && Math.abs(s.x - at.x) < reach && Math.abs(s.y - at.y) < reach) return d - gap;
    }
  }
  return front - gap;
}

/** Where the sign of an attack stands: beside its road, outside the village, as near as it fits without covering a building. `w`, `h` and
 * the result in world px; `clamp(p)` keeps it on the screen; `out` moves it further out (while a wall is drawn, its place stays free). */
export function signSpot(state, path, w, h, clamp, out = 0) {
  const { step, tries, off } = THEME.attackSide.edge;
  const from = villageEdge(state, path) - out;
  let first = null;
  for (let i = 0; i < tries; i++) {
    // The near end of the sign, not its middle, begins at the village edge.
    const flat = Math.abs(pointOnPath(path, from, at).ux) > Math.abs(at.uy);
    const p = pointOnPath(path, Math.max(0, from - (flat ? w : h) / 2 - i * step), at);
    for (const side of flat ? [-1, 1] : [0]) {
      const q = clamp({ x: p.x, y: p.y + side * off });
      first ??= q;
      if (!state.slots.some(s => s.building && Math.abs(s.x - q.x) < w / 2 + 36 && q.y + h / 2 > s.y - 66 && q.y - h / 2 < s.y + 30)) return q;
    }
  }
  return first;
}

const arrows = [['↖', '↑', '↗'], ['←', '', '→'], ['↙', '↓', '↘']];

/** An attack outside the clear playfield still needs a readable label, on the edge where its road comes in.
 * left/top: screen point of the label; alignX/alignY: which corner of the label sits there (0 start, 0.5 middle, 1 end). */
export function offscreenAttacks(state, camera, top) {
  const { sidePadding, bottomPadding, margin, stack } = THEME.attackEdge;
  const right = camera.viewW - sidePadding;
  const bottom = camera.viewH - bottomPadding;
  const edges = [];
  for (const { pathId, counts } of state.wave.attacks) {
    const path = state.paths[pathId];
    const entrance = attackEntrance(path);
    const { x, y } = worldToScreen(camera, entrance.x, entrance.y);
    const column = x < sidePadding ? 0 : x > right ? 2 : 1;
    const row = y < top ? 0 : y > bottom ? 2 : 1;
    if (row !== 1 || column !== 1) {
      const left = Math.max(margin, Math.min(camera.viewW - margin, x));
      let labelTop = Math.max(top + margin, Math.min(bottom, y));
      // Two roads on the same edge: the second label steps away from the edge.
      while (edges.some(edge => Math.abs(edge.left - left) < stack * 4 && Math.abs(edge.top - labelTop) < stack)) {
        labelTop += row === 2 ? -stack : stack;
      }
      edges.push({
        pathId,
        arrow: arrows[row][column],
        name: sideName(state, pathId),
        count: Object.values(counts).reduce((sum, count) => sum + count, 0),
        left, top: labelTop, alignX: column / 2, alignY: row === 1 ? 0.5 : row / 2,
      });
    }
  }
  return edges;
}

/** QA 15.12.: a sign under a box of the HUD (goal box, scout card) moves just below it. `covers` = flat list
 * [x0, y0, x1, y1, …] in the sign's units. Returns the sign's centre y (unchanged when nothing covers it). */
export function belowCovers(covers, x, y, w, h, gap) {
  for (let k = 0; k < covers.length; k += 4) {
    const hit = x + w / 2 + gap > covers[k] && x - w / 2 - gap < covers[k + 2] && y + h / 2 + gap > covers[k + 1] && y - h / 2 - gap < covers[k + 3];
    if (hit) y = covers[k + 3] + gap + h / 2;
  }
  return y;
}

/** Signs on the map never cover each other: the first sign keeps its place, a later one steps up or down by its
 * own height to the nearest free row (not above `minY`). `taken` is a flat list [x0, y0, x1, y1, …] that grows
 * with each placed sign; clear it once per frame. Returns the sign's centre y. */
export function freeRow(taken, x, y, w, h, gap, minY = -Infinity) {
  const step = h + gap;
  let best = y;
  for (let i = 0; i <= 2 * THEME.signs.tries; i++) {
    const cy = y + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step;
    if (cy - h / 2 < minY) continue;
    let free = true;
    for (let k = 0; k < taken.length && free; k += 4) {
      free = x + w / 2 + gap <= taken[k] || x - w / 2 - gap >= taken[k + 2] || cy + h / 2 <= taken[k + 1] || cy - h / 2 >= taken[k + 3];
    }
    if (free) { best = cy; break; }
  }
  taken.push(x - w / 2, best - h / 2, x + w / 2, best + h / 2);
  return best;
}
