// SL-054 Lebendiges Netz, slice 2 (probe, map 1): factories in rhythm (ART.md C3). Every factory has one light at its
// feature (window, forge, glowing chimney foot, mould, valve, flask). Working: the light pulses once per piece and peaks
// when the piece is done; waiting or paused: the light is out – a dark factory stands still, readable without a chip.
// Each finished piece sends one smoke puff from the chimney or forge (raw-material sites never smoke).
// Drawn on top of the map after render.js (render.js is in Codex' work list, CODEX.md); it moves into render.js with
// wayview.js. Maps without `ways: true` draw nothing here.
import { CONFIG } from './config.js';
import { def } from './sim/network.js';
import { recipeTime } from './sim/tech.js';
import { waysOn } from './sim/ways.js';
import { FACTORY_COLORS } from './way-theme.js';
import { softPuff } from './fxview.js';
import { biomeOf, THEME } from './theme.js';
import { HALL_SPOTS } from './hallview.js';

const F = CONFIG.ways.factory;
const TAU = Math.PI * 2;

// Light and smoke point per building type, as fractions of the building box (same layout as render.js shapes).
// smoke: null = no smoke (raw-material site or no chimney). lab: light in the flask colour.
// ART I1 (05.12.): every processing hall has its light on the front feature and its smoke at the right chimney.
const HALL = { light: HALL_SPOTS.light, smoke: HALL_SPOTS.smoke };
export const FACTORY_SPOTS = {
  sawmill: { light: [0.8, 0.3], smoke: null },
  boltshop: HALL,
  smelter: HALL,
  foundry: HALL,
  refinery: HALL,
  winder: HALL,
  acidworks: HALL,
  flakworks: HALL,
  powdermill: HALL,
  lab: { light: [0.5, 0.62], smoke: null, lab: true },
};
/**
 * Light of one building at this moment (pure). Returns null for buildings without a light.
 * { on: false } while it waits, is paused, offline or worked out; otherwise { on: true, alpha } with alpha rising from
 * F.lightLow to F.lightHigh over one piece (peak when the piece is done).
 */
export function factoryLight(state, b) {
  const spot = FACTORY_SPOTS[b.type];
  if (!spot) return null;
  if (!b.working || b.status !== 'working') return { on: false, lab: !!spot.lab };
  const time = recipeTime(state, b);
  const p = time > 0 ? Math.min(1, Math.max(0, b.progress / time)) : 1;
  const e = p * p; // slow start, bright at the end of the piece
  return { on: true, lab: !!spot.lab, alpha: F.lightLow + (F.lightHigh - F.lightLow) * e };
}

/** Pieces made so far by a building (sum over its outputs; labs count research cycles). */
export function piecesMade(b) {
  let n = 0;
  if (b.made) for (const g in b.made) n += b.made[g];
  return n;
}

/**
 * Puff budget (pure): with `alive` puffs in the picture, does piece number `seq` of this building get a puff?
 * Up to F.maxPuffs every piece puffs; above it only every second piece (ART.md C3 „Grenze“).
 */
export function puffAllowed(alive, seq) {
  if (alive >= F.maxPuffs * 2) return false;
  if (alive >= F.maxPuffs) return seq % 2 === 0;
  return true;
}

// ---------- puffs (fixed pool, no allocation per frame) ----------
const POOL = F.maxPuffs * 2;
const puffs = Array.from({ length: POOL }, () => ({ live: false, x: 0, y: 0, t0: 0, id: 0, rise: 1 }));
let alive = 0;
let seenState = null;
const lastMade = new Map(); // building id -> pieces made at the last frame
const seq = new Map(); // building id -> pieces seen (for the every-second rule)

function spawn(x, y, now, id, rise = 1) {
  for (const p of puffs) {
    if (p.live) continue;
    p.live = true; p.x = x; p.y = y; p.t0 = now; p.id = id; p.rise = rise;
    alive++;
    return;
  }
}

/** Notes finished pieces since the last frame and spawns their puffs (exported for tests). Returns puffs spawned. */
export function notePieces(state, T, now) {
  if (seenState !== state) {
    seenState = state;
    lastMade.clear();
    seq.clear();
    for (const p of puffs) p.live = false;
    alive = 0;
  }
  let made = 0;
  for (const b of state.buildings) {
    const spot = FACTORY_SPOTS[b.type];
    if (!spot) continue;
    const n = piecesMade(b);
    const before = lastMade.get(b.id);
    lastMade.set(b.id, n);
    if (before === undefined || n <= before || !spot.smoke) continue;
    const k = (seq.get(b.id) ?? 0) + 1;
    seq.set(b.id, k);
    if (!puffAllowed(alive, k)) continue;
    const s = def(b.type).size * T;
    // ART K2: a frozen hall's smoke stands lazily over its chimney (its pieces come 2.5× as seldom anyway)
    const frost = (CONFIG.maps[state.mapId]?.slowRecipe?.[b.type] ?? 1) > 1;
    spawn(b.col * T + s * spot.smoke[0], b.row * T + s * spot.smoke[1], now, b.id, frost ? THEME.factory.frost.smokeRise : 1);
    made++;
  }
  return made;
}

/** Puffs alive right now (tests). */
export function puffsAlive() {
  return alive;
}

/**
 * Draws the factory lights and the smoke puffs. ctx carries the camera transform of the frame (like wayview.js),
 * T = tile px, zoom = camera zoom, now = seconds (performance clock).
 */
export function drawFactories(ctx, state, T, zoom, now) {
  if (!waysOn(state)) return;
  notePieces(state, T, now);
  // ART B3.3: winter windows glow warmer and wider; the smoke is snow-white and lives longer in the cold air.
  const W = biomeOf(CONFIG.maps[state.mapId]?.biome).factory;
  const glowR = F.glow * (W?.glowMul ?? 1);
  const life = F.puffLife * (W?.lifeMul ?? 1);
  const smoke = W?.smoke ?? FACTORY_COLORS.smoke;
  ctx.save();
  for (const b of state.buildings) {
    const l = factoryLight(state, b);
    if (!l) continue;
    const spot = FACTORY_SPOTS[b.type];
    const s = def(b.type).size * T;
    const x = b.col * T + s * spot.light[0];
    const y = b.row * T + s * spot.light[1];
    const r = Math.max(s * F.lightSize, 2 / zoom);
    if (!l.on) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = FACTORY_COLORS.off;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      continue;
    }
    const color = l.lab ? FACTORY_COLORS.lab : W?.light ?? FACTORY_COLORS.light;
    ctx.fillStyle = color;
    ctx.globalAlpha = F.glowAlpha * (l.alpha / F.lightHigh); // the glow breathes with the light
    ctx.beginPath(); ctx.arc(x, y, T * glowR, 0, TAU); ctx.fill();
    ctx.globalAlpha = l.alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  // smoke: grows, rises and drifts right, fades out (ART C3: never denser than F.puffAlpha)
  ctx.globalAlpha = 1;
  for (const p of puffs) {
    if (!p.live) continue;
    const f = (now - p.t0) / life;
    if (f >= 1 || f < 0) { p.live = false; alive--; continue; }
    const r = T * (F.puffFrom + (F.puffTo - F.puffFrom) * f);
    // ART F1: soft edge (the sprite's visible core is smaller than its box, so the box is 1.4 × r)
    softPuff(ctx, p.x + T * F.puffDrift * f, p.y - T * F.puffRise * p.rise * f, r * 1.4, F.puffAlpha * (1 - f), smoke);
  }
  ctx.restore();
}
