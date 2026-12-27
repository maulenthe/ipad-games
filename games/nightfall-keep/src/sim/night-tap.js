// What a tap on the map means at night. Each thing has its own hit area and the nearest one to the finger wins: the sign over a
// threatened wall and the wall itself send a squad, an enemy says what he is, the keep calls the squads home.
import { CONFIG } from '../config.js';
import { enemyAt } from './enemy-info.js';
import { sectionHit } from './troops.js';
import { keepAt } from './keep.js';

/**
 * { kind: 'wall', id: section } | { kind: 'enemy', enemy } | { kind: 'keep' } | null.
 * `reach` = the finger's tolerance in world units, `sign` = the section whose sign the finger hit (or null).
 * Without a single soldier a wall has nothing to ask for: then only enemies answer.
 */
export function nightTap(state, x, y, reach, sign = null) {
  const squads = state.troops.length > 0;
  if (sign !== null && squads) return { kind: 'wall', id: sign };
  // Walls stand up from their line: the finger on the picture of the wall is above it.
  const wall = squads ? sectionHit(state, x, y + CONFIG.placement.wallLine.pieceReach / 2, reach) : null;
  const under = enemyAt(state, x, y, reach * CONFIG.map.enemyFirst);
  if (under && (!wall || Math.hypot(under.x - x, under.y - y) < wall.d)) return { kind: 'enemy', enemy: under };
  // The finger right on a wall means the wall, also where the keep's tall picture stands behind it.
  if (wall && wall.d <= reach * CONFIG.map.enemyFirst) return { kind: 'wall', id: wall.id };
  if (squads && keepAt(state, x, y)) return { kind: 'keep' };
  if (wall) return { kind: 'wall', id: wall.id };
  const far = enemyAt(state, x, y, reach);
  return far ? { kind: 'enemy', enemy: far } : null;
}
