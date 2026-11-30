// Spielgefühl (v0.46.0): the running wave shows its progress, and a tap shows the front.
// Pure view data (no DOM): main.js feeds it to the wave button and the camera.
import { waveGroups } from './sim/waves.js';
import { getMap, routeLen } from './sim/map.js';

/**
 * Progress of the running wave: { total, left, done, share } – left = enemies alive plus enemies still to come,
 * done = enemies that are gone (destroyed or through the gate). share 0..1. null outside a wave.
 */
export function waveProgress(state) {
  if (state.phase !== 'wave') return null;
  let alive = 0;
  for (const e of state.enemies) if (e.hp > 0) alive++;
  const left = alive + state.spawnQueue.length;
  const planned = waveGroups(state.wave, state).reduce((n, g) => n + g.count, 0);
  const total = Math.max(planned, left, 1); // extra spawns (boss escorts, endless) never give a negative bar
  return { total, left, done: total - left, share: (total - left) / total };
}

/** The alive enemy with the shortest way left to its gate: { x, y, route, rest } in tiles, or null. */
export function leadEnemy(state) {
  const map = getMap(state.mapId);
  let lead = null;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const rest = routeLen(map, e.route) - e.pos;
    if (!lead || rest < lead.rest) lead = { x: e.x, y: e.y, route: e.route, rest };
  }
  return lead;
}
