// ART Z „Schilder auf der Platte“ (Art 13.12.): text signs on the map in one pill form, placed outside their thing
// (never on HQ, towers, works or gates), with a thin line to it; 13 screen px at every zoom, a round chip with only the
// sign's mark when zoomed far out or when more than CONFIG.mapSigns.budget text signs want the screen. Placement is
// pure screen maths (testable); drawSigns draws the placed signs in world px under the camera transform.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';

/** Rank of a sign kind (ART Z4): ♥ and gate first, then lack (empty, ⚠), then tips (fire), then good news. */
const RANK = { loss: 0, lack: 1, tip: 2, good: 3, info: 3 };
const hit = (r, a) => !(r.right <= a.left || r.left >= a.right || r.bottom <= a.top || r.top >= a.bottom);
const inView = (r, v) => r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom;

/**
 * Places the signs. `signs`: [{ text, mark, kind, x, y (screen centre of the thing), r (screen half size), key, hold?, up? }].
 * hold: placed first and never a chip (the ghost at the finger); up: tries above the thing first instead of away from the HQ.
 * `o`: { boxes (screen rects of buildings and gates), avoid (cards, HUD, labels already placed), view, home (screen
 * point of the HQ), tile (screen px of one tile), zoom, measure(text) → px, open (key of a tapped chip or null) }.
 * Returns [{ sign, chip, rect, line: { x1, y1, x2, y2 } | null }] for the things on screen – every rect is also pushed to
 * `o.avoid`.
 */
export function placeSigns(signs, o) {
  const C = CONFIG.mapSigns;
  const rank = (s) => (s.hold ? -1 : RANK[s.kind] ?? 3); // hold: the sign of what the finger places – first, never a chip
  const list = signs.map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i);
  const out = [];
  let texts = 0;
  for (const { s } of list) {
    if (s.x < o.view.left || s.x > o.view.right || s.y < o.view.top || s.y > o.view.bottom) continue; // thing off screen
    const chip = !s.hold && s.key !== o.open && (o.zoom < C.chipZoom || texts >= C.budget);
    if (!chip) texts++;
    const h = chip ? C.chip : C.font + 2 * C.padY + 2;
    const w = chip ? C.chip : o.measure(s.text) + 2 * C.padX;
    const rect = spot(s, w, h, o, chip ? C.chipSteps : C.steps);
    o.avoid.push(rect);
    out.push({ sign: s, chip, rect, line: lineTo(s, rect) });
  }
  return out;
}

/**
 * ART Z2: the first free rect outside the thing – away from the HQ, then turned ±45°, ±90° and back, each 3 steps out
 * (a chip, with its line, up to CONFIG.mapSigns.chipSteps).
 * In a dense base with no free place: the place that covers the least building area (never a card or another sign).
 */
function spot(s, w, h, o, steps) {
  const C = CONFIG.mapSigns;
  let ux = s.x - o.home.x;
  let uy = s.y - o.home.y;
  const len = Math.hypot(ux, uy);
  if (len < 1 || s.up) { ux = 0; uy = -1; } else { ux /= len; uy /= len; } // up: above the thing (a finger is below)
  const own = (b) => s.x >= b.left && s.x <= b.right && s.y >= b.top && s.y <= b.bottom;
  const clear = (r) => inView(r, o.view) && !o.avoid.some((a) => a && hit(r, a));
  const cover = (r) => {
    let n = 0;
    for (const b of o.boxes) if (!own(b) && hit(r, b)) n += (Math.min(r.right, b.right) - Math.max(r.left, b.left)) * (Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top));
    return n;
  };
  let first = null;
  let least = null;
  for (const turn of C.turns) {
    const c = Math.cos(turn);
    const sn = Math.sin(turn);
    const vx = ux * c - uy * sn;
    const vy = ux * sn + uy * c;
    const ext = (Math.abs(vx) * w + Math.abs(vy) * h) / 2; // half the rect along v
    for (let k = 0; k <= steps; k++) {
      const d = s.r + C.gap * o.tile + ext + k * C.step * o.tile;
      const cx = s.x + vx * d;
      const cy = s.y + vy * d;
      const r = { left: cx - w / 2, top: cy - h / 2, right: cx + w / 2, bottom: cy + h / 2 };
      if (!first) first = r;
      if (!clear(r)) continue;
      const n = cover(r);
      if (n === 0) return r;
      if (!least || n < least.n) least = { r, n };
    }
  }
  if (least) return least.r;
  // No place off the cards: into the view at the first place (ART Z2 „an den Rand der Ansicht“).
  const dx = Math.max(o.view.left - first.left, Math.min(0, o.view.right - first.right));
  const dy = Math.max(o.view.top - first.top, Math.min(0, o.view.bottom - first.bottom));
  return { left: first.left + dx, top: first.top + dy, right: first.right + dx, bottom: first.bottom + dy };
}

/** ART Z2: a line from the thing's edge to the nearest point of the sign, or null when they touch. */
function lineTo(s, r) {
  const x2 = Math.max(r.left, Math.min(s.x, r.right));
  const y2 = Math.max(r.top, Math.min(s.y, r.bottom));
  const d = Math.hypot(x2 - s.x, y2 - s.y);
  if (d <= s.r + 2) return null;
  return { x1: s.x + ((x2 - s.x) / d) * s.r, y1: s.y + ((y2 - s.y) / d) * s.r, x2, y2 };
}

/** Edge colour of a sign kind (ART Z1). */
export const signEdge = (kind) => THEME.sign[kind] ?? THEME.sign.info;

/**
 * Draws placed signs (placeSigns) with the camera transform set: `toWorld(sx, sy)` → { x, y }, `z` = zoom.
 * ART Z1: pill, dark fill, edge in the colour of the meaning, light text 13 px; chips show only the mark.
 */
export function drawSigns(ctx, placed, toWorld, z) {
  const C = CONFIG.mapSigns;
  const S = THEME.sign;
  ctx.save();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { sign, chip, rect, line } of placed) {
    const edge = signEdge(sign.kind);
    const a = sign.alpha ?? 1;
    if (line) {
      const p = toWorld(line.x1, line.y1);
      const q = toWorld(line.x2, line.y2);
      ctx.globalAlpha = a * C.lineAlpha;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1 / z;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    const g = sign.grow ?? 1; // ART Z5: grows in from 0.92 around its centre
    const w = ((rect.right - rect.left) / z) * g;
    const h = ((rect.bottom - rect.top) / z) * g;
    const mid = toWorld((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2);
    const tl = { x: mid.x - w / 2, y: mid.y - h / 2 };
    ctx.globalAlpha = a * S.fillAlpha;
    ctx.fillStyle = S.fill;
    ctx.beginPath(); ctx.roundRect(tl.x, tl.y, w, h, h / 2); ctx.fill();
    ctx.globalAlpha = a;
    ctx.strokeStyle = edge;
    ctx.lineWidth = C.edge / z;
    ctx.stroke();
    ctx.fillStyle = S.text;
    ctx.font = `700 ${(C.font * g) / z}px ${THEME.font}`;
    ctx.fillText(chip ? sign.mark : sign.text, tl.x + w / 2, tl.y + h / 2 + 0.5 / z);
  }
  ctx.restore();
}

/** The key of the chip under screen point (x, y), or null (ART Z3: a tap on a chip shows its text). */
export function chipAt(placed, x, y) {
  for (const p of placed) if (p.chip && inRect(p.rect, x, y)) return p.sign.key;
  return null;
}

/**
 * POLISH (QA 16.12., Gletscher W20: „Tipp auf ⚠ – kein Fenster, kein Text“): the building of the sign under (x, y),
 * chip or text, for signs that name one (`id`), or null.
 */
export function buildingSignAt(placed, x, y) {
  for (const p of placed) if (p.sign.id != null && inRect(p.rect, x, y)) return p.sign.id;
  return null;
}

const inRect = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
