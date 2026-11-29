// Night planning: which roads are attacked by what, and when each enemy appears.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { conqueredCount } from './rules.js';

/** Waves definition of night n (1-based). Nights past the table reuse the last entry. */
export function waveDef(n) {
  const list = CONFIG.nights.waves;
  return list[Math.min(n, list.length) - 1];
}

/**
 * Plans night n. Called at the start of each day so the wave preview can show it.
 * Returns { night, attacks: [{ pathId, counts: {type: n} }], queue: [{ t, pathId, type }], next }.
 */
export function planNight(state, n) {
  const def = waveDef(n);
  const N = CONFIG.nights;
  // Pick `dirs` distinct roads (seeded shuffle).
  const ids = state.paths.map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random(state) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  // A larger realm means a longer front: more enemies and more attacked roads.
  const conquered = conqueredCount(state);
  const dirs = def.dirs + Math.floor(conquered / N.dirsPerRegions);
  const early = n < N.nextActNight;
  const scale = 1 + (early ? N.perRegion : N.laterPerRegion) * conquered;
  const difficulty = (CONFIG.difficulty[state.difficulty] ?? CONFIG.difficulty.normal).enemies;
  const groupGap = early ? N.groupGap : N.laterGroupGap;
  const bossRoad = ids[0];
  const roads = ids.slice(0, Math.min(dirs, ids.length)).sort((a, b) => a - b);

  const attacks = [];
  const queue = [];
  for (const pathId of roads) {
    const counts = {};
    let t = 0;
    for (const g of def.groups) {
      const count = Math.max(1, Math.round(g.count * scale * difficulty));
      counts[g.type] = (counts[g.type] || 0) + count;
      for (let i = 0; i < count; i++) {
        queue.push({ t, pathId, type: g.type });
        t += N.spawnInterval;
      }
      t += groupGap - N.spawnInterval;
    }
    if (def.boss && pathId === bossRoad) {
      counts[def.boss] = 1;
      queue.push({ t: N.bossDelay, pathId, type: def.boss });
    }
    attacks.push({ pathId, counts });
  }
  queue.sort((a, b) => a.t - b.t || a.pathId - b.pathId);
  return { night: n, attacks, queue, next: 0 };
}

export function waveTotal(wave) {
  return wave.queue.length;
}
