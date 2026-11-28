// Screen-space hit tests for airports and routes. Read-only.
import { CONFIG } from './config.js';
import { worldToScreen } from './engine/camera.js';
import { CITY, arcPoint } from './sim/geo.js';

const SAMPLES = 24;
const tmp = { x: 0, y: 0, angle: 0 };

export function pickAirport(state, cam, sx, sy, maxPx = CONFIG.ui.airportHitPx) {
  let best = null;
  let bestD = maxPx;
  for (const id of state.unlocked) {
    const p = worldToScreen(cam, CITY[id].x, CITY[id].y);
    const d = Math.hypot(p.x - sx, p.y - sy);
    if (d < bestD) { bestD = d; best = id; }
  }
  return best;
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const L = dx * dx + dy * dy;
  const t = L > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function pickRoute(state, cam, sx, sy, maxPx = CONFIG.ui.routeHitPx) {
  let best = null;
  let bestD = maxPx;
  for (const r of state.routes) {
    let prev = worldToScreen(cam, CITY[r.a].x, CITY[r.a].y);
    for (let i = 1; i <= SAMPLES; i++) {
      arcPoint(r.a, r.b, i / SAMPLES, tmp);
      const cur = worldToScreen(cam, tmp.x, tmp.y);
      const d = segDist(sx, sy, prev.x, prev.y, cur.x, cur.y);
      if (d < bestD) { bestD = d; best = r.id; }
      prev = cur;
    }
  }
  return best;
}
