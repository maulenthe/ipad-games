// Main menu showcase (Art 2026-12-01): a small fixed network in which goods flow to the towers and
// enemies walk the path. It is its own state (fixed seed, CONFIG.menu.showcase) and never touches the
// save or the match. Pure simulation, no DOM.
import { CONFIG } from '../config.js';
import { createState, step } from './state.js';
import { applyAction } from './actions.js';
import { startWave } from './waves.js';
import { capOf } from './tech.js';
import { def } from './network.js';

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
  const floor = CONFIG.logistics.lowAmmoAt + cfg.ammoMargin;
  for (const b of s.buildings) {
    const t = def(b.type).tower;
    if (!t) continue;
    const min = Math.ceil(capOf(s, b, t.ammo) * floor);
    if (b.input[t.ammo] < min) b.input[t.ammo] = min;
  }
}
