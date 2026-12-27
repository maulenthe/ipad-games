// Idea list (12.12.): a tap on an enemy at night says what it is, what it does right now and which building answers it.
import { CONFIG } from '../config.js';
import { TEXT } from '../texts.js';
import { isRoadBarrier } from './rules.js';
import { goesAround } from './detour.js';

/** The living enemy nearest to (x, y) within r, or null. */
export function enemyAt(state, x, y, r) {
  let best = null;
  let bestD = r * r;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d <= bestD) { best = e; bestD = d; }
  }
  return best;
}

const I = TEXT.enemyCard;

/** What the enemy does right now, in the player's words. */
function doing(state, e) {
  if (e.way) return I.around;
  const t = e.target;
  if (t?.kind === 'castle') return I.keep;
  if (t?.kind === 'troop') return I.troops;
  if (t?.kind === 'slot') {
    const b = state.slots[t.id]?.building;
    return I.hits(b ? TEXT.buildings[b.type].name : I.building);
  }
  return I.marches;
}

/** Two lines: kind, HP and what it does; then the building that answers it and why. */
export function enemyInfo(state, e) {
  const def = CONFIG.enemies[e.type];
  const lines = [I.line(TEXT.enemies[e.type].name, Math.ceil(e.hp), Math.ceil(e.maxHp), doing(state, e))];
  if (def.armor) lines.push(TEXT.armor(def.armor));
  // A kind that walks around short walls: when the wall ahead of it is long enough, the advice to lengthen it would be wrong.
  const ahead = def.detour ? state.paths[e.pathId]?.walls.find(w => w.d >= e.d && isRoadBarrier(state.slots[w.slot].building)) : null;
  if (ahead && !goesAround(ahead, def)) lines.push(I.held);
  else if (TEXT.enemies[e.type].answer) lines.push(TEXT.enemies[e.type].answer);
  return lines;
}
