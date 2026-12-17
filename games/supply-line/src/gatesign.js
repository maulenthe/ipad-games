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

/**
 * QA 2026-12-01 (Kupferschlucht): player name of the entrance of route `route`: the pier name on maps with several
 * piers (Messingküste: Nordsteg), else "Anmarsch" (GLOSSAR; „Eingang“ is the input stock of a building).
 */
export function entryName(map, route) {
  return map?.piers?.[route]?.name ?? CONFIG.gateSign.entryName;
}

const inside = (s, box) => s.x >= box.l && s.x <= box.r && s.y >= box.t && s.y <= box.b;

/**
 * QA 2026-12-01 (Rostfluss): can the player see the gate? Inside the free box, or on the screen and under no HUD
 * element (`hud`: screen rects { left, top, right, bottom }). A gate between the build bar and the wave button is seen.
 */
export function gateSeen(s, box, view = null, hud = []) {
  if (inside(s, box)) return true;
  if (!view) return false;
  const m = CONFIG.gateSign.seenMargin;
  if (s.x < view.l + m || s.x > view.r - m || s.y < view.t + m || s.y > view.b - m) return false;
  return !hud.some((a) => a && s.x >= a.left - m && s.x <= a.right + m && s.y >= a.top - m && s.y <= a.bottom + m);
}

/**
 * Signs for all gates outside `box`. gates: [{ route, name, s: { x, y } (screen px), kind? }] (kind 'entry': an entrance,
 * QA 2026-12-01 – same rules, its own look).
 * avoid: screen rects { left, top, right, bottom } of open cards – a sign that would lie on one moves above it
 * (or below it when there is no room above); a sign under a rect with `drop` (building panel) is left out. Returns [{ route, name, x, y, angle }] (angle: radians, sign → gate).
 */
export function gateSigns(gates, box, avoid = [], view = null, hud = []) {
  const G = CONFIG.gateSign;
  const out = [];
  for (const g of gates) {
    if (gateSeen(g.s, box, view, hud)) continue;
    let { x, y } = edgePoint(g.s, box);
    // Art 2026-12-03 (Rostfluss W12): the sign is as wide as its text (g.halfW from main.js), else the old fixed size.
    const hw = g.halfW ?? G.halfW;
    x = Math.max(box.l + G.inset, Math.min(box.r - G.inset, x));
    const hits = (a) => a && !(x + hw < a.left || x - hw > a.right || y + G.halfH < a.top || y - G.halfH > a.bottom);
    if (avoid.some((a) => a?.drop && hits(a))) continue; // under the building panel: no sign
    // QA 2026-12-01: a sign on the top or bottom edge slides along the edge past a card, never into the map.
    const flat = Math.abs(y - box.b) < 1 || Math.abs(y - box.t) < 1;
    // QA 2026-12-03 (Eisenkessel W5): a move off one card can land on another (report chip above an alert) –
    // so look again after each move (G.passes times at most).
    let down = false; // once a sign had to go below a card, it keeps going down (no back and forth)
    for (let pass = 0; pass < G.passes; pass++) {
      const a = avoid.find((c) => c && !c.drop && hits(c));
      if (!a) break;
      if (flat) {
        const xs = [a.left - hw - G.gap, a.right + hw + G.gap]
          .filter((v) => v >= box.l + G.inset && v <= box.r - G.inset)
          .sort((p, q) => Math.abs(p - x) - Math.abs(q - x));
        if (xs.length) { x = xs[0]; continue; }
      }
      const up = a.top - G.halfH - G.gap;
      if (!down && up >= box.t) y = up;
      else { down = true; y = a.bottom + G.halfH + G.gap; }
    }
    // Two signs on the same edge never overlap: the later one moves away from the first.
    for (const o of out) {
      if (Math.abs(o.x - x) < o.halfW + hw && Math.abs(o.y - y) < 2 * G.halfH + G.gap) y = o.y + (y >= o.y ? 1 : -1) * (2 * G.halfH + G.gap);
    }
    out.push({ route: g.route, name: g.name, kind: g.kind ?? 'gate', x, y, halfW: hw, angle: Math.atan2(g.s.y - y, g.s.x - x), boss: g.boss ?? null, pulse: !!g.pulse });
  }
  return out;
}

/**
 * QA 2026-12-02 (Eisenkessel): routes whose entrance has a sign at the screen edge – their pier name on the map is
 * hidden, so every front has one name. signs: gateSigns result.
 */
export function signRoutes(signs) {
  return signs.filter((g) => g.kind === 'entry').map((g) => g.route);
}

/**
 * QA 2026-12-02 (Eisenkessel): x of a pier name (centre, world px) so that the whole name (half width halfW) lies
 * between l and r (the view minus a margin). A view narrower than the name centres it.
 */
export function pierLabelX(x, halfW, l, r) {
  if (r - l <= 2 * halfW) return (l + r) / 2;
  return Math.min(Math.max(x, l + halfW), r - halfW);
}

/**
 * Art 2026-12-03 (Rostfluss W12): half width (px) of a sign from its text – padding and border on both sides,
 * the arrow, and the ♥ of a gate (an entrance shows only the arrow). textW: measured width of the name.
 */
export function signHalfW(textW, kind = 'gate') {
  const S = CONFIG.gateSign.size;
  const parts = 2 * (S.pad + S.border) + S.arrow + S.gap + (kind === 'entry' ? 0 : S.heart + S.gap);
  return Math.ceil((parts + textW) / 2);
}

/** World y of a map label of half height h (world units), moved into the screen band box { top, bottom } (px). */
export function pillY(y, h, cam, box) {
  if (!box || !cam) return y;
  const top = cam.y + (box.top - cam.viewH / 2) / cam.zoom + h;
  const bottom = cam.y + (box.bottom - cam.viewH / 2) / cam.zoom - h;
  return bottom < top ? y : Math.min(bottom, Math.max(top, y));
}
