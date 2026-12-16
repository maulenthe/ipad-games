// ART M2 „Licht an der Front“ (Art 07.12.; decision 16.12.: „ein Blitz, kein Hof“): where the map lies in real
// darkness (Polarnacht, the endless night shifts on a dark map) every shot flashes the ground under its muzzle. No glow
// at the hit – it made one warm halo round the targets. From the overview you see single shots where the front fights. View only: reads new entries of state.fx and new shells,
// never writes the state. Values in CONFIG.anim.fx.front (times, sizes, limits) and THEME.fx.front (colours, alphas).
// Budget: at most `max` spots at once (the oldest gives way), none that would lift a spot centre over THEME cap (the
// new one gives way), none under `minZoom`, none while the effect budget of fxview.js is full (light before smoke). One pre-rendered sprite per colour, no gradient per frame.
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

/** Pure: share 0..1 of the sprite at distance d / r from its centre (linear between CONFIG stops, 0 outside). */
export function spotShare(x) {
  const st = F().stops;
  if (x >= 1) return 0;
  for (let i = 1; i < st.length; i++) {
    const [b, vb] = st[i];
    if (x <= b) { const [a, va] = st[i - 1]; return va + ((vb - va) * (x - a)) / (b - a); }
  }
  return 0;
}

/**
 * Pure: may a new spot of `kind` at (x, y) start at `now`? The summed light (alpha × share × fade) at its centre and at
 * the centre of every live spot it touches stays ≤ THEME.fx.front.cap (ART M2: ≤ +14 L* at every pixel).
 */
export function fitsCap(spots, kind, x, y, now) {
  const r = F()[kind].r;
  const a = L()[kind].alpha;
  const at = (px, py, self) => {
    let sum = self;
    for (const s of spots) {
      const age = now - s.t0;
      if (age < 0 || age >= s.dur) continue;
      sum += L()[s.kind].alpha * (1 - age / s.dur) * spotShare(Math.hypot(px - s.x, py - s.y) / F()[s.kind].r);
    }
    return sum;
  };
  const cap = L().cap;
  if (at(x, y, a) > cap) return false;
  for (const s of spots) {
    const age = now - s.t0;
    if (age < 0 || age >= s.dur || Math.hypot(s.x - x, s.y - y) >= r + F()[s.kind].r) continue;
    if (at(s.x, s.y, a * spotShare(Math.hypot(s.x - x, s.y - y) / r)) > cap) return false;
  }
  return true;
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
    if (!fitsCap(spots, kind, x, y, now)) return;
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

  /** Notes new shots as muzzle spots (before the first frame of a state: only marks them seen). */
  function note(state, now) {
    const fresh = state !== known;
    if (fresh) { known = state; for (const s of spots) s.t0 = -1e9; }
    const full = fxAlive() >= CONFIG.anim.fx.maxParts;
    for (const f of state.fx) {
      if (seen.has(f)) continue;
      seen.add(f);
      if (fresh || full) continue;
      if (f.kind === 'shot' || f.kind === 'flak') muzzle(f.x, f.y, f.x2, f.y2, now);
      else if (f.kind === 'flame') muzzle(f.x, f.y, f.x + Math.cos(f.a), f.y + Math.sin(f.a), now);
      else if (f.kind === 'bolt') add('muzzle', f.pts[0], f.pts[1], now);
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
  function draw(ctx, state, T, now, zoom, dark) {
    lit = 0;
    if (dark < F().minDark) return;
    note(state, now);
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
