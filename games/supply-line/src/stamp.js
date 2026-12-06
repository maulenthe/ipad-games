// Leistung (CEO 06.12., Endlos W18): static building parts as cached bitmaps ("stamps") instead of 10–30 vector
// calls per building and frame. A stamp is drawn once at the exact camera scale and placed on whole device pixels,
// so it looks like the vector drawing. While the scale changes (pinch zoom) the renderer draws vectors as before.
import { CONFIG } from './config.js';

const cache = new Map();
let cacheScale = 0;
let lastScale = 0;
let made = 0;
// per frame: device scale (0 = stamps off), camera offset in device px
const frame = { scale: 0, ready: 0, e: 0, f: 0 };

/**
 * Stamp scale for this frame: the camera scale when it is the same as in the last frame, else 0 (zooming: vectors).
 * Pure – tested in stamp.test.js.
 */
export function stampScale(prev, now) {
  if (!(now > 0) || Math.abs(now - prev) > 1e-6) return 0;
  return now;
}

/** Device pixel of the stamp's top-left corner (pad = device px of free border in the bitmap). Pure. */
export function stampPlace(scale, e, x, pad) {
  return Math.round(e + scale * x) - pad;
}

/** Called once per frame after the camera is set (a = d = scale, no rotation). Stamps stay off until stampsOn(true). */
export function beginStamps(scale, e, f) {
  const S = CONFIG.perf.stamps ? stampScale(lastScale, scale) : 0;
  lastScale = scale;
  if (S && S !== cacheScale) { cache.clear(); cacheScale = S; }
  frame.ready = S;
  frame.scale = 0;
  frame.e = e;
  frame.f = f;
  made = 0;
}

/** Stamps on only around the plain map buildings (camera transform, alpha 1); off for icons, ghosts, growing ones. */
export function stampsOn(on) {
  frame.scale = on ? frame.ready : 0;
}

/** Number of cached stamps (for tests and the perf script). */
export function stampCount() {
  return cache.size;
}

/**
 * Draws the part `key` with its top-left world corner at (x, y), size w × h world units. paint(g, ox, oy) draws the
 * part in world units with its corner at (ox, oy); it is called on the bitmap once, or on ctx when stamps are off.
 * Returns true when a stamp was drawn.
 */
export function stamp(ctx, key, x, y, w, h, paint) {
  const S = frame.scale;
  if (!S || ctx.globalAlpha !== 1) { paint(ctx, x, y); return false; }
  let c = cache.get(key);
  if (!c) {
    const P = CONFIG.perf;
    if (made >= P.stampsPerFrame || cache.size >= P.stampMax) { paint(ctx, x, y); return false; }
    made++;
    const pad = P.stampPad;
    c = document.createElement('canvas');
    c.width = Math.ceil(w * S) + 2 * pad;
    c.height = Math.ceil(h * S) + 2 * pad;
    const g = c.getContext('2d');
    g.setTransform(S, 0, 0, S, pad - S * x, pad - S * y);
    paint(g, x, y);
    cache.set(key, c);
  }
  const pad = CONFIG.perf.stampPad;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(c, stampPlace(S, frame.e, x, pad), stampPlace(S, frame.f, y, pad));
  ctx.setTransform(S, 0, 0, S, frame.e, frame.f);
  return true;
}
