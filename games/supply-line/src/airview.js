// Probe Luftweg (QA-Spaß 04.12., Frostsee): flyers and air ships cut the corner over the frozen lake (map.air, the air
// route from CONFIG.maps.<id>.airway). Where the air route leaves the ground lanes it gets a pale dashed line that
// flows in the flight direction and small flyer rhombs (the flyer silhouette, ART table) pointing the way – the
// player sees before the first air wave where a flak by the shore hits. Drawn by render.js after the ways.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { TERRAIN } from './sim/map.js';

/** Stretches of the air route off the ground lanes: [{ x0, y0, x1, y1, len }] in tiles (cached per map). */
export function airLegs(map) {
  if (!map.air) return [];
  if (map.airLegs) return map.airLegs;
  const pts = map.air.pts;
  const legs = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = Math.floor((x0 + x1) / 2);
    const my = Math.floor((y0 + y1) / 2);
    if (map.terrainAt(mx, my) === TERRAIN.path) continue; // shared with a lane: the lane chevrons show it
    legs.push({ x0, y0, x1, y1, len: Math.hypot(x1 - x0, y1 - y0) });
  }
  map.airLegs = legs;
  return legs;
}

/** True while an air enemy is on the map (the line is stronger then). */
function airborne(state) {
  for (const e of state.enemies) if (e.hp > 0 && CONFIG.enemies[e.type]?.air) return true;
  return false;
}

export function drawAirway(ctx, state, map, T, zoom, now) {
  const legs = airLegs(map);
  if (!legs.length) return;
  const A = THEME.airway;
  const px = 1 / zoom;
  ctx.save();
  ctx.globalAlpha = airborne(state) ? A.alphaWave : A.alpha;
  ctx.strokeStyle = A.line;
  ctx.lineWidth = A.width * px;
  ctx.lineCap = 'round';
  ctx.setLineDash([A.dash * px, A.gap * px]);
  ctx.lineDashOffset = -((now * A.flow) % (A.dash + A.gap)) * px; // the dashes flow towards the exit
  ctx.beginPath();
  for (const l of legs) {
    ctx.moveTo(l.x0 * T, l.y0 * T);
    ctx.lineTo(l.x1 * T, l.y1 * T);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Flyer rhombs along each leg, tip ahead (ART: flyer = rhomb 0.54 × 0.40).
  ctx.fillStyle = A.glyph;
  const h = A.size * T * 0.5;
  const w = h * 0.74;
  for (const l of legs) {
    const ux = (l.x1 - l.x0) / l.len;
    const uy = (l.y1 - l.y0) / l.len;
    for (let s = A.every / 2; s < l.len - 0.4; s += A.every) {
      const x = (l.x0 + ux * s) * T;
      const y = (l.y0 + uy * s) * T;
      ctx.beginPath();
      ctx.moveTo(x + ux * h, y + uy * h);
      ctx.lineTo(x - uy * w, y + ux * w);
      ctx.lineTo(x - ux * h * 0.6, y - uy * h * 0.6);
      ctx.lineTo(x + uy * w, y - ux * w);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
