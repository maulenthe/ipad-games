// ART P1 „Aufsetzen“ (Art 08.12.): a new building is a model piece set down on the board. Brass corners mark the spot,
// the piece comes down over its shadow, a dust ring when it lands, a light dot runs the new link from its depot.
// buildPose is pure timing (tests/build-fx.test.js); the draw helpers take the frame's ctx (camera transform set).
// Times are view seconds (real time, the same at 3×). render.js calls these from drawBuildings.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { softPuff } from './fxview.js';

const B = CONFIG.anim.build;
const TAU = Math.PI * 2;

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOut = (t) => 1 - (1 - t) ** 3;

/** Ease-out-back: overshoots once (c 1.05 ≈ 4 %) and settles at 1. */
export function easeOutBack(t, c) {
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

/**
 * Pose of a piece `age` s after its build was confirmed, or null once it stands (age ≥ total).
 * dy in tiles (negative = above its spot), shadowOff = multiplier of the shadow offset, corners/dust/link null when off.
 */
export function buildPose(age) {
  if (!(age >= 0 && age < B.total)) return null;
  const D = B.drop;
  const C = B.corners;
  const k = clamp01((age - D.from) / (D.to - D.from));
  const e = easeOutBack(k, D.back);
  const dust = (age - B.dust.at) / B.dust.life;
  return {
    alpha: clamp01((age - D.from) / D.fade),
    dy: -D.dy * (1 - e),
    scale: D.scale - (D.scale - 1) * e,
    shadowOff: 2 - k,
    shadowA: 0.5 + 0.5 * k,
    corners: age < C.hold + C.fade
      ? { pull: easeOut(clamp01(age / C.pull)), alpha: age < C.hold ? 1 : 1 - (age - C.hold) / C.fade }
      : null,
    dust: dust >= 0 && dust < 1 ? dust : null,
    link: age >= B.link.at ? age - B.link.at : null,
    detail: age >= B.detail.at ? (age - B.detail.at) / (B.total - B.detail.at) : null,
  };
}

/** Seconds the link dot needs for `len` tiles (8 tiles/s, at most 0.4 s). */
export function linkTime(len) {
  return Math.min(len / B.link.speed, B.link.max);
}

/** Four brass corners around the footprint (x, y, s in world px), pulled in from s + 2 × out tiles. */
export function drawCorners(ctx, x, y, s, T, c, zoom) {
  const C = B.corners;
  const o = C.out * T * (1 - c.pull);
  const leg = C.leg * T;
  ctx.save();
  ctx.globalAlpha = c.alpha;
  ctx.strokeStyle = THEME.fx.gear;
  ctx.lineWidth = C.px / zoom;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const cx = sx ? x + s + o : x - o;
    const cy = sy ? y + s + o : y - o;
    const dx = sx ? -leg : leg;
    const dy = sy ? -leg : leg;
    ctx.moveTo(cx + dx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy);
  }
  ctx.stroke();
  ctx.restore();
}

/** Dust ring at progress f (0..1): `puffs` soft puffs run from the footprint edge `fly` tiles outwards and fade. */
export function drawDust(ctx, x, y, s, T, f, color) {
  const D = B.dust;
  const cx = x + s / 2;
  const cy = y + s / 2;
  const r = s / 2 + D.fly * T * easeOut(f);
  const a = D.alpha * (1 - f);
  for (let i = 0; i < D.puffs; i++) {
    const ang = (i / D.puffs) * TAU + Math.PI / D.puffs;
    softPuff(ctx, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.8, D.r * T * (1 + f), a, color);
  }
}

/**
 * The new link (ART P1.4): a light dot runs from (ax, ay) to (bx, by) (world px) and the line grows behind it;
 * after the dot arrives the line fades. t = seconds since the link started, len = length in tiles.
 */
export function drawLink(ctx, ax, ay, bx, by, T, t, len, zoom) {
  const L = B.link;
  const run = linkTime(len);
  const f = run > 0 ? clamp01(t / run) : 1;
  const fade = t > run ? 1 - (t - run) / L.fade : 1;
  if (fade <= 0) return false;
  const hx = ax + (bx - ax) * f;
  const hy = ay + (by - ay) * f;
  ctx.save();
  ctx.globalAlpha = 0.7 * fade;
  ctx.strokeStyle = THEME.fx.spark;
  ctx.lineWidth = L.px / zoom;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.globalAlpha = fade;
  ctx.fillStyle = THEME.fx.spark;
  ctx.beginPath(); ctx.arc(hx, hy, Math.max((L.dot / 2) * T, 2.5 / zoom), 0, TAU); ctx.fill();
  ctx.restore();
  return true;
}

/** Ease-in-out (cubic), for the weapon spin of an upgrade (ART P2). */
export function easeInOut(k) {
  return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
}

/** ART P2 Abriss: the link from the depot (ax, ay) to a demolished piece (bx, by) goes out from the piece, f = 0..1. */
export function drawUnlink(ctx, ax, ay, bx, by, f, zoom) {
  const k = 1 - f;
  ctx.save();
  ctx.globalAlpha = 0.7 * k;
  ctx.strokeStyle = THEME.fx.spark;
  ctx.lineWidth = B.link.px / zoom;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k); ctx.stroke();
  ctx.restore();
}
