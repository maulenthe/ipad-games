// Where a building stands in the enemies' way although a wall holds the road: they attack whatever is close to where they walk
// (combat.js findTarget). The build preview warns there, the card never proposes such a place, bonus dots leave it out.
import { CONFIG } from '../config.js';
import { pointOnPath } from './map.js';
import { isRoadBarrier } from './rules.js';
import { goesAround } from './detour.js';

const STEP = 14;
const kinds = Object.values(CONFIG.enemies).filter(e => !e.flying && e.aggroRadius > 0);
const reachOf = (e) => e.aggroRadius + CONFIG.map.slotRadius + e.laneSpread;
const roadReach = Math.max(...kinds.map(reachOf));
const stopShort = Math.min(...kinds.map(e => e.reach));
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };

function near(path, upTo, site, reach) {
  for (let d = 0; d <= upTo; d += STEP) {
    pointOnPath(path, d, tmp);
    if ((tmp.x - site.x) ** 2 + (tmp.y - site.y) ** 2 <= reach * reach) return true;
  }
  return false;
}

/** True when a place lies this close to any road: whoever walks it attacks what stands there (the card puts no house here). */
export function besideRoad(state, site) {
  return state.paths.some(path => near(path, path.length, site, roadReach));
}

/**
 * 'road' when enemies on a walled road come this close before its first wall stops them, 'around' when a kind that walks around a
 * wall passes this close on its way; null otherwise (also on a road without a wall: there is no better side of it).
 */
export function exposedTo(state, site) {
  for (const path of state.paths) {
    const walls = path.walls.filter(w => isRoadBarrier(state.slots[w.slot].building));
    if (!walls.length) continue;
    const first = walls.reduce((a, b) => (b.d < a.d ? b : a));
    if (near(path, first.d - stopShort, site, roadReach)) return 'road';
    for (const wall of walls) {
      let reach = 0;
      for (const e of kinds) if (goesAround(wall, e)) reach = Math.max(reach, reachOf(e));
      if (reach && near(wall.detour, wall.detour.length, site, reach)) return 'around';
    }
  }
  return null;
}
