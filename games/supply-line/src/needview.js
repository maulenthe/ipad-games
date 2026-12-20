// Bedarf sichtbar (Gesellschafter 20.12.): the one sign for „this building lacks a good“ – a dark disc with a red rim
// on the top edge of the building, the good as its icon, a red ring that beats. It replaces the ⚠ badge of a hungry tower and the
// amber chip of a waiting factory. Draws only; the list comes from needflow.js (rule: sim/need.js).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { def } from './sim/network.js';
import { drawGoodIcon } from './icons.js';
import { warnSigns, SIGN } from './lod.js';

const TAU = Math.PI * 2;
const xs = [], ys = [], one = [], since = [], sign = []; // reused per frame (ART N2 grouping)

/**
 * Pure: centre and radius of the sign of building b in world px (T = tile in px). Never smaller on screen than
 * CONFIG.need.px; it sits on the top edge of its own building (the neighbour above stays free).
 */
export function needSpot(b, T, zoom) {
  const N = CONFIG.need;
  const r = (N.px / 2) * Math.min(N.maxK, Math.max(1, 1 / zoom));
  return { x: (b.col + def(b.type).size / 2) * T, y: b.row * T - r * N.lift, r };
}

/**
 * Draws the signs of `list` ([{ b, good, since }]) on top of the buildings. ART N2: at a distance one sign per group
 * of needy buildings (the longest one), the others a red dot. open: id of the building whose tip is open (white rim).
 */
export function drawNeeds(ctx, list, T, zoom, lod, now, open = null) {
  const n = list.length;
  if (!n) return;
  for (let i = 0; i < n; i++) {
    const b = list[i].b;
    xs[i] = b.col + 0.5; ys[i] = b.row + 0.5; one[i] = 1; since[i] = list[i].since;
  }
  warnSigns(lod, xs, ys, one, since, n, sign);
  const N = CONFIG.need;
  const beat = (now % N.pulse) / N.pulse; // 0 → 1, one ring per beat
  ctx.save();
  for (let i = 0; i < n; i++) {
    const { b, good } = list[i];
    const p = needSpot(b, T, zoom);
    if (sign[i] !== SIGN.tri && b.id !== open) {
      ctx.fillStyle = THEME.danger;
      ctx.beginPath(); ctx.arc(p.x, b.row * T, Math.max(3 / zoom, T * CONFIG.lod.dot / 2), 0, TAU); ctx.fill();
      continue;
    }
    // the beat: a ring that grows out of the rim and fades (it tells „act here“, never the icon itself moves)
    ctx.globalAlpha = 0.55 * (1 - beat);
    ctx.strokeStyle = THEME.danger;
    ctx.lineWidth = p.r * 0.22;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + 0.55 * beat), 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
    // disc
    ctx.fillStyle = THEME.panelSolid;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = b.id === open ? THEME.text : THEME.danger;
    ctx.lineWidth = p.r * 0.2;
    ctx.stroke();
    drawGoodIcon(ctx, good, p.x, p.y, p.r * 1.25);
  }
  ctx.restore();
}
