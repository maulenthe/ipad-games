// QA-Spaß 07.12. (Frostsee W8): at the end of a wave the last 2 airships drift ≈ 50 s over the map and no tower reaches
// them – the player waits with nothing to do. idleTail() finds that moment; main.js then offers „Rest 3×“ on the tempo
// button (one tap, only for the rest of this wave). No new rule: the wave, its enemies and their path stay the same.
// Pure: reads the state, changes nothing.
import { CONFIG } from '../config.js';
import { def, centerOf } from './network.js';
import { towerStats, towerRange } from './towers.js';
import { isAir } from './combat.js';

/**
 * True when every enemy of the wave is on the map (none left to spawn), at most CONFIG.restTempo.maxEnemies are
 * left, and no tower (with or without ammo) reaches any of them now – nothing happens the player could watch or act on.
 */
export function idleTail(state) {
  if (state.phase !== 'wave' || state.spawnQueue?.length) return false;
  const alive = state.enemies.filter((e) => e.hp > 0);
  if (!alive.length || alive.length > CONFIG.restTempo.maxEnemies) return false;
  for (const b of state.buildings) {
    if (!def(b.type).tower) continue;
    const t = towerStats(b);
    const c = centerOf(b);
    const r = towerRange(state, b, t);
    const min = t.minRange ?? 0;
    for (const e of alive) {
      const air = isAir(e);
      if (air ? t.ground : t.air) continue; // this tower can never shoot it
      const d = Math.hypot(c.x - e.x, c.y - e.y);
      if (d <= r + CONFIG.restTempo.marginTiles && d >= min) return false;
    }
  }
  return true;
}

/**
 * The offer on the tempo button: { offer: true } when the idle tail lasted holdSeconds (since: ms clock of its start,
 * 0 = none), the game runs (speed > 0) and slower than the fastest tempo, and the player took no rest boost yet.
 */
export function restOffer({ idle, since, now, speed, boosted }) {
  const max = Math.max(...CONFIG.sim.speeds);
  return !!idle && since > 0 && now - since >= CONFIG.restTempo.holdSeconds * 1000 && speed > 0 && speed < max && !boosted;
}
