// ART M2 „Licht an der Front“ (Art 07.12.): where the map lies in real darkness (Polarnacht, the endless night shifts
// on a dark map) every shot lights the ground under its muzzle and every hit glows at the enemy. From the overview the
// front flickers where it fights – you see which part holds. View only: reads new entries of state.fx and new shells,
// never writes the state. Values in CONFIG.anim.fx.front (times, sizes, limits) and THEME.fx.front (colours, alphas).
// Budget: at most `max` spots at once (the oldest gives way), none under `minZoom`, none while the effect budget of
// fxview.js is full (the light goes before the smoke). One pre-rendered sprite per colour, no gradient per frame.
import { CONFIG } from './config.js';
import { THEME, hexAlpha } from './theme.js';
import { fxAlive } from './fxview.js';

const F = () => CONFIG.anim.fx.front;
const L = () => THEME.fx.front;

/** Relative luminance (0–1) of '#rrggbb'. */
export function luma(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

/**
 * Pure: how dark the map is outside the net (0 = no darkness). A light dusk colour (the day plates: a pale haze) is
 * never darkness; otherwise the biome dusk alpha times the endless shift factor (capped like netlight.js).
 */
export function darknessOf(light, shiftDusk = 1) {
  if (!light?.dusk || luma(light.dusk) > F().duskLuma) return 0;
  const a = light.duskA ?? 0;
  return Math.min(THEME.endlessShift.duskMax, a * shiftDusk);
}

/** Pure: does the front light show at this darkness and zoom? */
export function frontLightOn(dark, zoom) {
  return dark >= F().minDark && zoom >= F().minZoom;
}

/**
 * Pure: the slot of `spots` a new spot takes – a free one (ended before `now`) or else the oldest start.
 * spots: array of { t0, dur }.
 */
export function slotFor(spots, now) {
  let best = 0;
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    if (s.t0 + s.dur <= now) return i;
    if (s.t0 < spots[best].t0) best = i;
  }
  return best;
}

export function createFrontLight() {
  const spots = [];
  const seen = new WeakSet();
  const sprites = new Map(); // colour -> canvas
  let known = null;
  let lit = 0; // spots drawn in the last frame (tests/shot-front.mjs, Prüfung M)

  function sprite(color) {
    let c = sprites.get(color);
    if (c !== undefined) return c;
    c = null;
    if (typeof document !== 'undefined') {
      const px = F().px;
      c = document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d');
      if (g) {
        const r = px / 2;
        const gr = g.createRadialGradient(r, r, 0, r, r, r);
        for (const [at, a] of F().stops) gr.addColorStop(at, hexAlpha(color, a));
        g.fillStyle = gr;
        g.fillRect(0, 0, px, px);
      } else c = null;
    }
    sprites.set(color, c);
    return c;
  }

  function add(kind, x, y, now) {
    if (spots.length < F().max) spots.push({ kind: '', x: 0, y: 0, t0: -1e9, dur: 0 });
    const s = spots[slotFor(spots, now)];
    const k = F()[kind];
    s.kind = kind; s.x = x; s.y = y; s.t0 = now; s.dur = k.life;
  }

  /** A light under the muzzle: `reach` tiles from the tower centre towards the target. */
  function muzzle(x, y, tx, ty, now) {
    const d = Math.hypot(tx - x, ty - y) || 1;
    const r = F().reach;
    add('muzzle', x + ((tx - x) / d) * r, y + ((ty - y) / d) * r, now);
  }

  /** Notes new shots and hits as spots (before the first frame of a state: only marks them seen). */
  function note(state, now, speed) {
    const fresh = state !== known;
    if (fresh) { known = state; for (const s of spots) s.t0 = -1e9; }
    const full = fxAlive() >= CONFIG.anim.fx.maxParts;
    const sp = Math.max(1, speed);
    for (const f of state.fx) {
      if (seen.has(f)) continue;
      seen.add(f);
      if (fresh || full) continue;
      if (f.kind === 'shot') {
        muzzle(f.x, f.y, f.x2, f.y2, now);
        add('hit', f.x2, f.y2, now + (CONFIG.anim.fx.bolt.flight * f.max) / sp);
      } else if (f.kind === 'flak') {
        muzzle(f.x, f.y, f.x2, f.y2, now);
        add('hit', f.x2, f.y2, now + (CONFIG.anim.fx.air.flight * f.max) / sp);
      } else if (f.kind === 'flame') {
        muzzle(f.x, f.y, f.x + Math.cos(f.a), f.y + Math.sin(f.a), now);
      } else if (f.kind === 'bolt') {
        add('muzzle', f.pts[0], f.pts[1], now);
        const n = f.pts.length;
        add('hit', f.pts[n - 2], f.pts[n - 1], now);
      } else if (f.kind === 'blast') {
        add('hit', f.x, f.y, now);
      }
    }
    for (const k of state.shells) {
      if (seen.has(k)) continue;
      seen.add(k);
      if (!fresh && !full) muzzle(k.x0, k.y0, k.x, k.y, now);
    }
  }

  /**
   * Notes new shots and draws the spots (camera set, world px = tiles × T). dark: darknessOf(…). A light map costs
   * nothing; zoomed out on a dark map the shots are still noted, so zooming in never shows a burst of old ones.
   */
  function draw(ctx, state, T, now, zoom, speed, dark) {
    lit = 0;
    if (dark < F().minDark) return;
    note(state, now, speed);
    if (!frontLightOn(dark, zoom)) return;
    let open = false;
    for (const s of spots) {
      const age = now - s.t0;
      if (age < 0 || age >= s.dur) continue;
      const look = L()[s.kind];
      const img = sprite(look.color);
      if (!img) continue;
      if (!open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; open = true; }
      const r = F()[s.kind].r * T;
      ctx.globalAlpha = look.alpha * (1 - age / s.dur);
      ctx.drawImage(img, s.x * T - r, s.y * T - r, r * 2, r * 2);
      lit++;
    }
    if (open) ctx.restore();
  }

  return { draw, note, spots, lit: () => lit };
}
