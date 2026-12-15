// ART AG2 „Die Stange gehört dem Weg“ (Art 15.12., Gletscher `trail`): the pole sits in the terrain cache, its pennant
// is drawn every frame. Every CONFIG.anim.pennant.every s the pennant of a free pole waves once (the motion says „tap
// here“), one pole after the other up the trail. „Zeigen ›“ at „Erz fehlt“ waves one pole at once – the same wave.
// A pole under a building is hidden (terrain cache `hidden`), its pennant too.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { sceneryOf, sceneryColours } from './sceneryview.js';

const P = CONFIG.anim.pennant;

/** scaleX of a pennant whose wave started at `start` (s): 1 → P.low → 1 over P.wave s, ease-in-out; else 1. */
export function waveScale(now, start) {
  const u = (now - start) / P.wave;
  if (!(u >= 0 && u < 1)) return 1;
  return 1 - (1 - P.low) * (0.5 - 0.5 * Math.cos(2 * Math.PI * u));
}

export function createPennants() {
  let kick = null; // { col, row, at } – a pole that waves now („Zeigen ›“), view clock in s

  return {
    /** „Zeigen ›“: the pennant on this pole waves once, now. */
    wave(col, row, now) { kick = { col, row, at: now }; },

    /** g in world px. hidden = Set of scenery indices under a building (terrain cache). */
    draw(g, map, T, now, hidden) {
      if (!map.trail) return;
      const L = sceneryColours(map.look ?? map.biome);
      g.lineWidth = THEME.scenery.outlineW;
      g.lineJoin = 'round';
      g.strokeStyle = L.line;
      g.fillStyle = L.flag ?? L.roof;
      const cycle = now % P.every;
      let n = 0;
      sceneryOf(map).forEach((p, i) => {
        if (!p.trail) return;
        const k = n++;
        if (hidden?.has(i)) return;
        let s = waveScale(cycle, k * P.stagger);
        if (kick && kick.col === p.col && kick.row === p.row) s = Math.min(s, waveScale(now, kick.at));
        const bx = (p.col + 0.44) * T, top = (p.row + 0.2) * T;
        g.beginPath();
        g.moveTo(bx, top);
        g.lineTo(bx + P.w * T * s, top + (P.h * T) / 2);
        g.lineTo(bx, top + P.h * T);
        g.closePath();
        g.fill();
        g.stroke();
      });
    },
  };
}

/**
 * ART AG2: the free pole under a tap – the pole's own tile, or when a tile is smaller than P.tapPx on screen the
 * nearest free pole within half of P.tapPx (the hit area grows, not the drawing). wx, wy in world px; zoom = camera
 * zoom; isFree(col, row) = no building on the tile. Returns [col, row] or null.
 */
export function poleNear(map, isFree, wx, wy, T, zoom) {
  if (!map.trail) return null;
  const col = Math.floor(wx / T), row = Math.floor(wy / T);
  if (map.trail.some(([c, r]) => c === col && r === row)) return isFree(col, row) ? [col, row] : null;
  const reach = P.tapPx / 2 / zoom;
  if (reach <= T / 2) return null; // zoom ≥ 1: the tile is the tap target
  let best = null, bestD = Infinity;
  for (const [c, r] of map.trail) {
    if (!isFree(c, r)) continue;
    const d = Math.hypot((c + 0.5) * T - wx, (r + 0.5) * T - wy);
    if (d <= reach && d < bestD) { best = [c, r]; bestD = d; }
  }
  return best;
}
