// ART K (Art 06.12., CEO-Ja zur Probe 07.12.): factory states at the building, readable without the panel.
// K1 ★ Vorrang: a dark badge with a gold star at the top left corner, a gold frame around the hall; switching pops the
// badge (0.7 → 1.1 → 1.0) and one light dot runs from the supplier to the works; losing Vorrang shrinks the badge away.
// K2 Frost: on a map with `slowRecipe` the slowed hall gets rime on its roof teeth, a snow band at its foot and three
// icicles under the eaves; its smoke rises slowly (factoryglow.js). Draws only – the caches here never touch the state.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { def, centerOf } from './sim/network.js';
import { kindOf } from './sim/buildings.js';
import { hallKind } from './hallview.js';
import { sharedGoods } from './sim/steer.js';

const TAU = Math.PI * 2;
const P = THEME.factory.prio;
const F = THEME.factory.frost;
const H = THEME.role.hall;

/**
 * Pure: badge scale `age` seconds after a switch. on: pops 0.7 → 1.1 (first half) → 1.0 (second half) over P.pop;
 * off: shrinks 1 → 0 over P.shrink. Returns null when the animation is over (the badge stands at 1, or is gone).
 */
export function prioScale(age, on) {
  if (age < 0) return on ? P.popFrom : 1;
  if (on) {
    if (age >= P.pop) return null;
    const h = P.pop / 2;
    return age < h ? P.popFrom + (P.popPeak - P.popFrom) * (age / h) : P.popPeak + (1 - P.popPeak) * ((age - h) / h);
  }
  return age >= P.shrink ? null : 1 - age / P.shrink;
}

/** Pure: the frost factor of building b on this map (1 = no frost; the smelter on Frostsee 2.5). */
export function frostOf(state, b) {
  return CONFIG.maps[state.mapId]?.slowRecipe?.[b.type] ?? 1;
}

/**
 * Pure: the supplier of factory b – the nearest building whose recipe makes a good that b shares with another factory
 * (the good Vorrang steers; else any good b takes). Centre in tiles, or null. The light dot of a switch starts there.
 */
export function supplierOf(state, b) {
  const shared = sharedGoods(state, b);
  const want = shared.length ? shared : Object.keys(def(b.type).recipe?.in ?? {});
  if (!want.length) return null;
  const c = centerOf(b);
  let best = null;
  let bestD = Infinity;
  for (const o of state.buildings) {
    if (o === b) continue;
    const out = def(o.type).recipe?.out;
    if (!out || !want.some((g) => out[g])) continue;
    const oc = centerOf(o);
    const dd = (oc.x - c.x) ** 2 + (oc.y - c.y) ** 2;
    if (dd < bestD) { bestD = dd; best = oc; }
  }
  return best;
}

// ---------- switch animation (local caches, no allocation per frame) ----------
const was = new Map(); // building id -> Vorrang in the last frame
const flips = new Map(); // building id -> { t, on }
const ride = { live: false, x0: 0, y0: 0, x1: 0, y1: 0, t0: 0 }; // at most one light dot at a time
let seenState = null;

/** Notes Vorrang switches since the last frame (all factories, also outside the view). Call once per frame. */
export function noteFactoryStates(state, now) {
  if (seenState !== state) {
    seenState = state;
    was.clear(); flips.clear(); ride.live = false;
  }
  for (const b of state.buildings) {
    if (kindOf(b.type) !== 'processor') continue;
    const on = !!b.prio;
    const before = was.get(b.id);
    was.set(b.id, on);
    if (before === undefined || before === on) continue;
    flips.set(b.id, { t: now, on });
    if (!on) continue;
    const from = supplierOf(state, b);
    if (!from) continue;
    const to = centerOf(b);
    ride.live = true; ride.x0 = from.x; ride.y0 = from.y; ride.x1 = to.x; ride.y1 = to.y; ride.t0 = now;
  }
}

function star(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    if (i) ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    else ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/**
 * K1: frame and badge of a factory with Vorrang (or one that just lost it). x, y, s = building box in world px,
 * zoom = camera zoom (under P.minZoom only the frame), now = seconds.
 */
export function drawPrioState(ctx, b, x, y, s, T, zoom, now) {
  const flip = flips.get(b.id);
  let k = b.prio ? 1 : 0;
  if (flip) {
    const sc = prioScale(now - flip.t, flip.on);
    if (sc === null) flips.delete(b.id);
    else k = sc;
  }
  if (k <= 0) return;
  const cx = x + s / 2;
  const cy = y + s / 2;
  ctx.save();
  if (b.prio) { // frame around the hall body, static
    const g = T * P.gap;
    const bx = x + s * (1 - H.w) / 2 - g;
    const top = y + s * (1 - H.h - H.tooth) - g;
    ctx.globalAlpha = P.frameA;
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = P.frameW;
    ctx.beginPath(); ctx.roundRect(bx, top, s * H.w + 2 * g, y + s + g - top, T * P.radius); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (zoom >= P.minZoom) {
    const bx = cx + T * P.at;
    const by = cy + T * P.at;
    ctx.translate(bx, by);
    ctx.scale(k, k);
    ctx.fillStyle = P.fill;
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = P.rimW;
    ctx.beginPath(); ctx.arc(0, 0, (T * P.badge) / 2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.gold;
    star(ctx, 0, 0, (T * P.star) / 2);
    ctx.fill();
  }
  ctx.restore();
}

/** K1: the one light dot of the last switch, from the supplier to the works (P.ride seconds). */
export function drawPrioRide(ctx, T, now) {
  if (!ride.live) return;
  const f = (now - ride.t0) / P.ride;
  if (f >= 1 || f < 0) { ride.live = false; return; }
  const e = f * f * (3 - 2 * f); // smooth start and stop
  ctx.save();
  ctx.globalAlpha = P.dotA * (f > 0.85 ? (1 - f) / 0.15 : 1);
  ctx.fillStyle = P.gold;
  ctx.beginPath();
  ctx.arc((ride.x0 + (ride.x1 - ride.x0) * e) * T, (ride.y0 + (ride.y1 - ride.y0) * e) * T, (T * P.dot) / 2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** K2: rime caps on the 3 roof teeth, a snow band at the foot, 3 icicles under the eaves (static, no particles). */
export function drawFrost(ctx, state, b, x, y, s) {
  if (frostOf(state, b) <= 1 || !hallKind(b.type)) return;
  const bx = x + s * (1 - H.w) / 2;
  const bw = s * H.w;
  const top = y + s * (1 - H.h);
  const tw = bw / 3;
  const th = s * H.tooth;
  ctx.save();
  // rime: the upper part of each slope (≤ 30 % of a tooth: half the stroke lies outside the tooth)
  ctx.globalAlpha = F.rimeA;
  ctx.strokeStyle = F.rime;
  ctx.lineWidth = s * F.cap;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const x0 = bx + tw * i;
    ctx.moveTo(x0 + tw * F.capFrom, top - th * F.capFrom);
    ctx.lineTo(x0 + tw, top - th);
  }
  ctx.stroke();
  // snow band at the foot of the hall
  ctx.globalAlpha = F.bandA;
  ctx.fillStyle = F.rime;
  ctx.fillRect(bx, y + s * (1 - F.band), bw, s * F.band);
  // icicles under the eaves (the chimney stands at the right corner)
  ctx.globalAlpha = F.iceA;
  ctx.fillStyle = F.ice;
  ctx.beginPath();
  for (const at of F.iceAt) {
    const ix = bx + bw * at;
    ctx.moveTo(ix - (s * F.iceW) / 2, top);
    ctx.lineTo(ix + (s * F.iceW) / 2, top);
    ctx.lineTo(ix, top + s * F.iceL);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}
