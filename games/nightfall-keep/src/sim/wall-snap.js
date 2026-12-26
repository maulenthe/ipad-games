// Where the end of a drawn wall snaps: wall ends, gate posts, building edges, and straight angles.
import { CONFIG } from '../config.js';
import { TEXT } from '../texts.js';

const STEP = Math.PI / 4;

/** The spot at a building's edge where a wall from `toward` ends: close enough to shut the gap, far enough to stand. */
export function edgePoint(centre, toward) {
  const d = Math.hypot(toward.x - centre.x, toward.y - centre.y) || 1;
  const r = CONFIG.walls.buildingBlock + CONFIG.placement.wallLine.edgeGap;
  return { x: centre.x + (toward.x - centre.x) / d * r, y: centre.y + (toward.y - centre.y) / d * r };
}

/** The point a drawn wall takes for the finger at `raw` (world), within `reach`.
 * Points win over angles: wall ends first, then gate posts and building edges (nearest).
 * `from` is the fixed start of the piece, `ref` the direction (radians) the angles count from.
 * Returns { x, y, snap, label } and for points `ref` (the wall's direction) or `centre` (the building). snap is null without a snap. */
export function snapWallPoint(state, raw, from = null, ref = null, reach = CONFIG.placement.wallLine.snap) {
  const post = CONFIG.walls.postHalf;
  let best = null, bestD = reach, endD = reach;
  for (const slot of state.slots) {
    if (!slot.building) continue;
    const line = slot.wallLine;
    if (line) {
      for (const q of [line.start, line.end]) {
        const d = Math.hypot(q.x - raw.x, q.y - raw.y);
        if (d < endD) { endD = d; bestD = -1; best = { x: q.x, y: q.y, snap: 'end', label: TEXT.draw.end, ref: Math.atan2(line.end.y - line.start.y, line.end.x - line.start.x) }; }
      }
    } else if (slot.kind === 'wall') {
      // A gate or a single palisade on a road: its two posts.
      for (const side of [-1, 1]) {
        const x = slot.x - slot.uy * post * side, y = slot.y + slot.ux * post * side;
        const d = Math.hypot(x - raw.x, y - raw.y);
        if (d < bestD) { bestD = d; best = { x, y, snap: 'gate', label: TEXT.draw.gate, ref: Math.atan2(slot.ux, -slot.uy) }; }
      }
    } else {
      const d = Math.max(0, Math.hypot(slot.x - raw.x, slot.y - raw.y) - CONFIG.walls.buildingBlock);
      if (d < bestD) {
        bestD = d;
        best = { ...edgePoint(slot, from ?? raw), snap: 'building', label: TEXT.buildings[slot.building.type].name, centre: { x: slot.x, y: slot.y } };
      }
    }
  }
  if (best) return best;
  if (from) {
    const dx = raw.x - from.x, dy = raw.y - from.y, length = Math.hypot(dx, dy);
    const { angle, angleFrom } = CONFIG.placement.wallLine;
    const a = Math.atan2(dy, dx);
    const steps = Math.round((a - (ref ?? 0)) / STEP);
    const to = (ref ?? 0) + steps * STEP;
    const off = Math.abs(a - to);
    if (length >= angleFrom && off < angle * Math.PI / 180) {
      const along = length * Math.cos(off);
      const turn = Math.abs(steps) % 4;
      return { x: from.x + Math.cos(to) * along, y: from.y + Math.sin(to) * along, snap: 'angle',
        label: turn === 0 ? TEXT.draw.straight : turn === 2 ? '90°' : '45°' };
    }
  }
  return { x: raw.x, y: raw.y, snap: null, label: '' };
}
