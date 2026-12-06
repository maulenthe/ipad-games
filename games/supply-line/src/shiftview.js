// ART J1 „Die lange Schicht“: the endless mode is a night shift. Every CONFIG.anim.shift.every endless waves (= every
// milestone, SLC-019) the light changes: Abend → Nacht → Tiefe Nacht → Morgengrauen, then again from Abend („Tag 2“).
// The change starts once the milestone window closes and glides in CONFIG.anim.shift.glide s. Only looks: no rule reads
// it. Enemies, goods, gate signs and warnings never get a factor (A1) – only the dusk outside, the network light inside,
// the depot glows, weather and a screen vignette / dawn band (layer 11). Values in THEME.endlessShift.
// Pure parts (shiftOf, shiftName, shiftLabel, blendLook, signShapes) are tested; createShiftLight keeps the glide.
import { CONFIG } from './config.js';
import { THEME, tint } from './theme.js';
import { waveCount } from './sim/waves.js';
import { t } from './i18n.js';

const ES = () => THEME.endlessShift;
const A = () => CONFIG.anim.shift;

/**
 * The shift of an endless match or null outside endless: { step, idx, day, until }. step counts the shifts since the
 * victory (0 = first Abend), idx = phase 0–3, day = 1 + full circles, until = HUD wave after which the next shift starts.
 * The running (or lost) wave counts to the shift it belongs to; an open milestone offer keeps the old shift.
 */
export function shiftOf(state) {
  if (!state?.endless) return null;
  const total = waveCount(state);
  const held = Math.max(0, state.wave - total);
  const done = Math.max(0, held - (state.phase === 'wave' || state.phase === 'lost' ? 1 : 0));
  const every = A().every;
  let step = Math.floor(done / every);
  if (state.milestoneOffer && step > 0 && done % every === 0) step -= 1;
  const n = ES().phases.length;
  return { step, idx: step % n, day: Math.floor(step / n) + 1, until: total + (step + 1) * every };
}

/** Name of phase idx (0 Abend, 1 Nacht, 2 Tiefe Nacht, 3 Morgengrauen). */
export function shiftName(idx) {
  return [t('Abend'), t('Nacht'), t('Tiefe Nacht'), t('Morgengrauen')][idx] ?? '';
}

/** „Schicht 3 · Tiefe Nacht“ (from day 2 with „Tag 2 · “ in front). */
export function shiftLabel(s) {
  const base = t('Schicht {n} · {name}', { n: s.idx + 1, name: shiftName(s.idx) });
  return s.day > 1 ? t('Tag {d} · {shift}', { d: s.day, shift: base }) : base;
}

const KEYS = ['dusk', 'light', 'vignette', 'dawn', 'haze', 'snow', 'nodeMax'];

/** Ease-in-out (quadratic) for k in 0..1. */
export function easeInOut(k) {
  const x = Math.max(0, Math.min(1, k));
  return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2;
}

/**
 * Look between two phases (k 0 → from, 1 → to), written into `out` (no allocation per frame). The vignette keeps the
 * width of the phase that has one, so it fades instead of shrinking.
 */
export function blendLook(from, to, k, out = {}) {
  for (const key of KEYS) out[key] = from[key] + (to[key] - from[key]) * k;
  out.vigPx = to.vigPx || from.vigPx;
  out.calm = Math.abs(out.dusk - 1) < 1e-3 && Math.abs(out.light - 1) < 1e-3 && out.vignette < 1e-3 && out.dawn < 1e-3
    && Math.abs(out.haze - 1) < 1e-3 && out.snow < 1e-3;
  return out;
}

/**
 * Phase sign (J1.2) in a 16 × 16 box as SVG shapes [{ tag, attrs }] – brass, drawn by ui.js:
 * Abend = half sun on a line · Nacht = crescent · Tiefe Nacht = ring with a dot · Morgengrauen = half sun with 3 rays.
 */
export function signShapes(idx) {
  const c = ES().sign;
  const line = (x1, y1, x2, y2) => ({ tag: 'line', attrs: { x1, y1, x2, y2, stroke: c, 'stroke-width': 1.6, 'stroke-linecap': 'round' } });
  if (idx === 1) return [{ tag: 'path', attrs: { d: 'M10.5 2.3A6 6 0 1 0 10.5 13.7A4.7 4.7 0 1 1 10.5 2.3Z', fill: c } }];
  if (idx === 2) {
    return [{ tag: 'circle', attrs: { cx: 8, cy: 8, r: 5.5, fill: 'none', stroke: c, 'stroke-width': 2 } },
      { tag: 'circle', attrs: { cx: 8, cy: 8, r: 1.5, fill: c } }];
  }
  if (idx === 3) {
    return [line(1.5, 12.5, 14.5, 12.5), { tag: 'path', attrs: { d: 'M4 12.5A4 4 0 0 1 12 12.5Z', fill: c } },
      line(8, 6.6, 8, 2.6), line(4.3, 8, 2.4, 6.1), line(11.7, 8, 13.6, 6.1)];
  }
  return [line(1.5, 11.5, 14.5, 11.5), { tag: 'path', attrs: { d: 'M3 11.5A5 5 0 0 1 13 11.5Z', fill: c } }];
}

/**
 * Renderer side: the glide between shifts. look(state, now) → the blended look (one object, reused). A new match or a
 * loaded save takes its shift at once; a change glides in A().glide s.
 */
export function createShiftLight() {
  const P = () => ES().phases;
  let known = null;
  let to = null;
  let t0 = -1e9;
  const from = {};
  const cur = blendLook(P()[0], P()[0], 0, {});
  let vig = null; // { key, grads }
  let dawnG = null; // { key, grad }

  function look(state, now) {
    const s = shiftOf(state);
    const target = P()[s ? s.idx : 0];
    if (known !== state || !to) {
      known = state;
      to = target;
      t0 = -1e9;
    } else if (target !== to) {
      Object.assign(from, cur);
      to = target;
      t0 = now;
    }
    const k = easeInOut((now - t0) / A().glide);
    if (k >= 1) blendLook(to, to, 1, cur);
    else blendLook(from, to, k, cur);
    return cur;
  }

  /** Layer 11 in screen px (dpr transform set): vignette at the edges, dawn band at the top. */
  function drawScreen(ctx, L, w, h, biome) {
    if (L.vignette > 0.002 && L.vigPx > 0) {
      const key = `${w}|${h}|${L.vigPx}`;
      if (vig?.key !== key) {
        const px = L.vigPx;
        const g = (x0, y0, x1, y1) => {
          const gr = ctx.createLinearGradient(x0, y0, x1, y1);
          gr.addColorStop(0, tint(ES().vigColor, 1));
          gr.addColorStop(1, tint(ES().vigColor, 0));
          return gr;
        };
        vig = { key, px, grads: [g(0, 0, px, 0), g(w, 0, w - px, 0), g(0, 0, 0, px), g(0, h, 0, h - px)] };
      }
      const [l, r, tp, b] = vig.grads;
      ctx.globalAlpha = L.vignette;
      ctx.fillStyle = l; ctx.fillRect(0, 0, vig.px, h);
      ctx.fillStyle = r; ctx.fillRect(w - vig.px, 0, vig.px, h);
      ctx.fillStyle = tp; ctx.fillRect(0, 0, w, vig.px);
      ctx.fillStyle = b; ctx.fillRect(0, h - vig.px, w, vig.px);
    }
    if (L.dawn > 0.002) {
      const [color, a] = ES().dawnColor[biome] ?? ES().dawnColor.coal;
      const bh = h * ES().dawnShare;
      const key = `${h}|${color}|${a}`;
      if (dawnG?.key !== key) {
        const gr = ctx.createLinearGradient(0, 0, 0, bh);
        gr.addColorStop(0, tint(color, a));
        gr.addColorStop(1, tint(color, 0));
        dawnG = { key, grad: gr };
      }
      ctx.globalAlpha = L.dawn;
      ctx.fillStyle = dawnG.grad;
      ctx.fillRect(0, 0, w, bh);
    }
    ctx.globalAlpha = 1;
  }

  return { look, drawScreen };
}
