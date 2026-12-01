// QA 2026-12-01 (Eisenkessel): gate signs at the screen edge. While an exit gate is off screen (or under the HUD),
// a small sign "♥ Nordtor" with an arrow stands at the edge of the free screen area and points to it.
// Pure: screen maths only, no DOM. main.js feeds screen points and the boxes of open cards.
import { CONFIG } from './config.js';

/** Player name of the gate of exit route `route`: map `gateNames` (Eisenkessel: Nordtor, Südtor), else "Tor". */
export function gateName(mapDef, index) {
  return mapDef?.gateNames?.[index] ?? CONFIG.gateSign.name;
}

/** Point on the edge of `box` ({ l, r, t, b }) in the direction of screen point s, seen from the box centre. */
export function edgePoint(s, box) {
  const cx = (box.l + box.r) / 2;
  const cy = (box.t + box.b) / 2;
  const dx = s.x - cx;
  const dy = s.y - cy;
  const f = Math.min(dx ? (dx > 0 ? box.r - cx : box.l - cx) / dx : Infinity, dy ? (dy > 0 ? box.b - cy : box.t - cy) / dy : Infinity);
  return { x: cx + dx * f, y: cy + dy * f };
}

const inside = (s, box) => s.x >= box.l && s.x <= box.r && s.y >= box.t && s.y <= box.b;

/**
 * Signs for all gates outside `box`. gates: [{ route, name, s: { x, y } (screen px) }].
 * avoid: screen rects { left, top, right, bottom } of open cards – a sign that would lie on one moves above it
 * (or below it when there is no room above); a sign under a rect with `drop` (building panel) is left out. Returns [{ route, name, x, y, angle }] (angle: radians, sign → gate).
 */
export function gateSigns(gates, box, avoid = []) {
  const G = CONFIG.gateSign;
  const out = [];
  for (const g of gates) {
    if (inside(g.s, box)) continue;
    let { x, y } = edgePoint(g.s, box);
    x = Math.max(box.l + G.inset, Math.min(box.r - G.inset, x));
    const hits = (a) => a && !(x + G.halfW < a.left || x - G.halfW > a.right || y + G.halfH < a.top || y - G.halfH > a.bottom);
    if (avoid.some((a) => a?.drop && hits(a))) continue; // under the building panel: no sign
    for (const a of avoid) {
      if (a.drop || !hits(a)) continue;
      const up = a.top - G.halfH - G.gap;
      y = up >= box.t ? up : a.bottom + G.halfH + G.gap;
    }
    // Two signs on the same edge never overlap: the later one moves away from the first.
    for (const o of out) {
      if (Math.abs(o.x - x) < 2 * G.halfW && Math.abs(o.y - y) < 2 * G.halfH + G.gap) y = o.y + (y >= o.y ? 1 : -1) * (2 * G.halfH + G.gap);
    }
    out.push({ route: g.route, name: g.name, x, y, angle: Math.atan2(g.s.y - y, g.s.x - x) });
  }
  return out;
}
