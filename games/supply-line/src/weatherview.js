// Wetter (ART.md A layer 11, B „Wetter (Kurzform)“, B3.4): one weather effect per biome in screen space, over the fight
// and under the warnings. Only looks – no rule reads it. Setting „Wetter An | Aus“ (meta.weatherOn).
//   coal (chapter I): 2 thin coal-dust bands drift across the picture in 60 s.
//   coast, mountain (chapter II): at most 2 fog banks, 45 s, a little denser; they never stop (so never over a gate).
//   winter (chapter III): snowfall; in a boss wave a storm (thin veil, 80 faster flakes and gust strokes, POLISH 5)
//   that ends with the wave.
// The weather pauses with the game and does not hurry at 2×/3×. A2 rule 4: when the effect budget is full
// (fxAlive ≥ maxParts) the weather fades out first. Pure parts (weatherOf, bandsAt, stormWave, flakeCounts) are tested.
import { THEME, hexAlpha } from './theme.js';
import { CONFIG } from './config.js';
import { waveGroups } from './sim/waves.js';
import { tileNoise } from './biomeview.js';
import { drawSnowfall } from './winterview.js';
import { fxAlive } from './fxview.js';

const WX = () => THEME.weather;
const EXTRA = [THEME.endlessShift.snowExtra];

/** The weather spec of a biome ({ kind: 'bands' | 'snow', … }) or null. */
export function weatherOf(biome) {
  return WX()[biome] ?? WX().coal;
}

/**
 * The bands (dust or fog) at `clock` seconds on a w × h screen with `tile` screen px per tile.
 * Each band crosses the screen from left to right in `period` s, bands are spread evenly over the period, every pass
 * takes another height (noise of the pass number). Returns [{ x, y, w, h, alpha }] (x, y = top left).
 */
export function bandsAt(spec, clock, w, h, tile, out = []) {
  out.length = 0;
  const bh = Math.max(24, spec.tiles * tile);
  const bw = w * spec.width;
  for (let i = 0; i < spec.n; i++) {
    const run = clock / spec.period + i / spec.n;
    const pass = Math.floor(run);
    const p = run - pass;
    const y = (0.12 + 0.76 * tileNoise(pass, i, 91)) * h - bh / 2;
    out.push({ x: -bw + p * (w + bw), y, w: bw, h: bh, alpha: spec.alpha });
  }
  return out;
}

const bossWaves = new Map(); // key `${map}:${wave}:${endless}` -> boolean (waveGroups builds arrays, keep it per frame cheap)

/** Is the wave in progress a boss wave? (Storm only then, ART B: „endet mit der Welle“.) */
export function stormWave(state) {
  if (state.phase !== 'wave') return false;
  const key = `${state.mapId}:${state.wave}:${state.endless ? 1 : 0}:${state.difficulty ?? ''}`;
  let on = bossWaves.get(key);
  if (on === undefined) {
    on = waveGroups(state.wave, state).some((g) => CONFIG.enemies[g.type]?.boss);
    if (bossWaves.size > 256) bossWaves.clear();
    bossWaves.set(key, on);
  }
  return on;
}

/**
 * Flakes per layer while the storm blends in (mix 0 → 1): calm snow thins out as the storm thickens, so the
 * picture never holds more than the 80 flakes of ART B3.4. Returns { calm: [n…], storm: [n…] }.
 */
export function flakeCounts(mix, calmLayers, stormLayers, max) {
  const calm = calmLayers.map((l) => Math.round(l.n * (1 - mix)));
  const storm = stormLayers.map((l) => Math.round(l.n * mix));
  let total = calm.reduce((a, b) => a + b, 0) + storm.reduce((a, b) => a + b, 0);
  for (let i = calm.length - 1; i >= 0 && total > max; i--) {
    const cut = Math.min(calm[i], total - max);
    calm[i] -= cut;
    total -= cut;
  }
  return { calm, storm };
}

/**
 * POLISH 5 storm gusts at `clock` s on a w × h screen: [{ x, y, len, alpha }] (x, y = start of the stroke, alpha 0..1
 * before the storm mix). Every gust crosses the screen from left to right in spec.period s, gusts are spread evenly
 * over the period, each pass takes another height. The alpha rises and falls along the pass (sin), so a gust never pops.
 */
export function gustsAt(spec, clock, w, h, out = []) {
  out.length = 0;
  const len = spec.len * w;
  for (let i = 0; i < spec.n; i++) {
    const run = clock / spec.period + i / spec.n;
    const pass = Math.floor(run);
    const p = run - pass;
    out.push({ x: -len + p * (w + len), y: (0.1 + 0.8 * tileNoise(pass, i, 93)) * h, len, alpha: Math.sin(Math.PI * p) });
  }
  return out;
}

const gusts = [];
/** Draws the gusts: a pair of bent strokes per gust, the second shorter and a little lower. */
function drawGusts(ctx, spec, clock, w, h, alpha) {
  const slope = Math.tan((spec.tilt * Math.PI) / 180);
  ctx.strokeStyle = THEME.winterArt.snow;
  ctx.lineWidth = spec.width;
  ctx.lineCap = 'round';
  for (const g of gustsAt(spec, clock, w, h, gusts)) {
    if (g.alpha <= 0.01) continue;
    ctx.globalAlpha = spec.alpha * g.alpha * alpha;
    ctx.beginPath();
    for (const [k, dy] of [[1, 0], [0.6, spec.pair]]) {
      const x0 = g.x + g.len * (1 - k) * 0.5;
      const y0 = g.y + dy;
      const l = g.len * k;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + l * 0.5, y0 + l * 0.5 * slope - spec.bend, x0 + l, y0 + l * slope);
    }
    ctx.stroke();
  }
}

/** A soft horizontal band sprite in `color` (full colour in the middle, soft to every edge), or null without a DOM. */
const sprites = new Map();
function bandSprite(color) {
  let c = sprites.get(color);
  if (c !== undefined) return c;
  c = null;
  if (typeof document !== 'undefined' && hexAlpha(color, 1)) {
    c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.setTransform(4, 0, 0, 1, 128, 32); // stretch a round falloff into a long band
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 32);
    for (const [at, a] of WX().bandStops) gr.addColorStop(at, hexAlpha(color, a));
    g.fillStyle = gr;
    g.fillRect(-32, -32, 64, 64);
  }
  sprites.set(color, c);
  return c;
}

/** The live weather layer: keeps its own clock, the storm blend and the budget fade. */
export function createWeather() {
  let clock = 0;
  let mix = 0; // storm 0 → 1
  let fade = 1; // budget fade (A rule 4)
  const bands = [];
  const snow = THEME.winterArt.snowfall;

  return {
    /**
     * Draw in screen px: ctx carries the dpr transform only (caller), w × h CSS px, `tile` = screen px per tile.
     * `run` = the game is not paused; dt in real seconds. shift (ART J1, shiftview.js): `haze` × band alpha (B limits
     * in THEME.endlessShift.bandMax stay), `snow` 0..1 = the extra flakes of the deep night (winter).
     */
    draw(ctx, state, map, w, h, tile, dt, run, shift = null) {
      const spec = weatherOf(map.biome);
      if (!spec) return;
      if (run) clock += dt;
      const S = WX().storm;
      const wantStorm = spec.kind === 'snow' && stormWave(state);
      mix = Math.max(0, Math.min(1, mix + ((wantStorm ? 1 : -1) * dt) / S.fade));
      const full = fxAlive() >= CONFIG.anim.fx.maxParts;
      fade = Math.max(0, Math.min(1, fade + ((full ? -1 : 1) * dt) / WX().budgetFade));
      if (fade <= 0) return;
      ctx.globalAlpha = 1;
      if (spec.kind === 'bands') {
        const img = bandSprite(spec.color);
        if (!img) return;
        const haze = shift?.haze ?? 1;
        const cap = THEME.endlessShift.bandMax[map.biome ?? 'coal'] ?? 1;
        for (const b of bandsAt(spec, clock, w, h, tile, bands)) {
          ctx.globalAlpha = (haze === 1 ? b.alpha : Math.min(cap, b.alpha * haze)) * fade;
          ctx.drawImage(img, b.x, b.y, b.w, b.h);
        }
        ctx.globalAlpha = 1;
        return;
      }
      // snow: the veil first (whole screen), then calm and storm flakes
      if (mix > 0) {
        ctx.globalAlpha = S.veilA * mix * fade;
        ctx.fillStyle = S.veil;
        ctx.fillRect(0, 0, w, h);
      }
      const n = flakeCounts(mix, snow.layers, S.layers, snow.max);
      drawSnowfall(ctx, w, h, clock, snow.layers, n.calm, snow.angle, fade);
      // ART J1 deep night: 20 more calm flakes (50 → 70, under the 80 of B3.4); they give way to the storm too.
      const extra = (shift?.snow ?? 0) * (1 - mix);
      if (extra > 0.01) drawSnowfall(ctx, w, h, clock, EXTRA, null, snow.angle, fade * extra);
      if (mix > 0) drawSnowfall(ctx, w, h, clock, S.layers, n.storm, S.angle, fade);
      if (mix > 0) drawGusts(ctx, S.gust, clock, w, h, mix * fade);
      ctx.globalAlpha = 1;
    },
    /** For tests and the developer overlay. */
    get mix() { return mix; },
  };
}
