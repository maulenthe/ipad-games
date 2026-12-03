// Main menu showcase (Art 2026-12-01): a small fixed network in which goods flow to the towers and
// enemies walk the path. It is its own state (fixed seed, CONFIG.menu.showcase) and never touches the
// save or the match. Pure simulation, no DOM.
import { CONFIG } from '../config.js';
import { createState, step } from './state.js';
import { applyAction } from './actions.js';
import { startWave } from './waves.js';
import { capOf } from './tech.js';
import { def } from './network.js';
import { getMap, pointOnPath } from './map.js';

/** Builds the showcase state and lets it run `warmSeconds`, so goods and enemies are already on the way. */
export function createShowcase(cfg = CONFIG.menu.showcase) {
  const s = createState(cfg.seed, cfg.mapId, 'normal', 'classic');
  s.showcase = true;
  s.gold = cfg.gold;
  s.lives = cfg.lives;
  for (const [building, col, row] of cfg.builds) {
    const r = applyAction(s, { type: 'build', building, col, row });
    if (!r.ok) throw new Error(`Schaubild: ${building} @${col},${row}: ${r.reason}`);
  }
  // Towers start with a full store, so no warning shows in the menu.
  for (const b of s.buildings) {
    const t = def(b.type).tower;
    if (t) b.input[t.ammo] = capOf(s, b, t.ammo);
  }
  s.wave = cfg.waves[0] - 1;
  startWave(s);
  const dt = 1 / CONFIG.sim.tickRate;
  const n = Math.round(cfg.warmSeconds / dt);
  for (let i = 0; i < n; i++) stepShowcase(s, dt, cfg);
  return s;
}

/**
 * One simulation step of the showcase. The waves repeat in the range cfg.waves (no growth), the next
 * wave starts at once, and a tower store never falls below the warning mark (carriers still fill it).
 */
export function stepShowcase(s, dt, cfg = CONFIG.menu.showcase) {
  step(s, dt);
  if (s.phase === 'build') {
    const [from, to] = cfg.waves;
    if (s.wave >= to || s.wave < from - 1) s.wave = from - 1;
    startWave(s);
  }
  s.gold = cfg.gold;
  s.lives = cfg.lives;
  enterLate(s, cfg);
  const floor = CONFIG.logistics.lowAmmoAt + cfg.ammoMargin;
  for (const b of s.buildings) {
    const t = def(b.type).tower;
    if (!t) continue;
    const min = Math.ceil(capOf(s, b, t.ammo) * floor);
    if (b.input[t.ammo] < min) b.input[t.ammo] = min;
  }
}

/**
 * Art 2026-12-03 (SL-043): the title stands on a calm surface. Enemies appear on the path only from tile column
 * cfg.enterCol on (left of it the menu buttons stand); an enemy before that point moves there at once.
 * Returns the path distance of that point (route 0), or 0 when cfg.enterCol is not set.
 */
export function enterPos(mapId, cfg = CONFIG.menu.showcase) {
  if (cfg.enterCol == null) return 0;
  const map = getMap(mapId);
  const p = { x: 0, y: 0 };
  const total = map.routes[0].len;
  for (let d = 0; d <= total; d += 0.25) {
    pointOnPath(map, d, p, 0);
    if (p.x >= cfg.enterCol + 0.5) return d;
  }
  return 0;
}

const enterCache = { mapId: null, col: null, pos: 0 };
function enterLate(s, cfg) {
  if (enterCache.mapId !== s.mapId || enterCache.col !== cfg.enterCol) {
    enterCache.mapId = s.mapId;
    enterCache.col = cfg.enterCol;
    enterCache.pos = enterPos(s.mapId, cfg);
  }
  const pos = enterCache.pos;
  if (!pos) return;
  const map = getMap(s.mapId);
  for (const e of s.enemies) {
    if (e.pos >= pos) continue;
    e.pos = pos;
    pointOnPath(map, pos, e, e.route);
  }
}

/** Camera of the menu showcase (world px): the focus tile at cfg.focusAt of the screen width, a slow drift. t in s. */
export function showcaseView(viewW, t, cfg = CONFIG.menu.showcase) {
  const T = CONFIG.world.tile;
  return {
    zoom: cfg.zoom,
    x: (cfg.focus.col + 1) * T - (viewW * (cfg.focusAt - 0.5)) / cfg.zoom + Math.sin(t * cfg.drift.speed) * cfg.drift.tilesX * T,
    y: (cfg.focus.row + 1) * T + Math.sin(t * cfg.drift.speed * 1.7) * cfg.drift.tilesY * T,
  };
}
