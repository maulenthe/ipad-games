// Idea list (12.12.): a tap on an enemy at night says what it is, what it does right now and which building answers it.
import { CONFIG } from '../config.js';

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

/** What the enemy does right now, in the player's words. */
function doing(state, e) {
  if (e.way) return 'geht um deine Mauer herum';
  const t = e.target;
  if (t?.kind === 'castle') return 'greift den Bergfried an';
  if (t?.kind === 'troop') return 'kämpft mit deinen Truppen';
  if (t?.kind === 'slot') {
    const b = state.slots[t.id]?.building;
    const name = b ? CONFIG.buildings[b.type].name : 'Gebäude';
    return 'greift an: ' + name;
  }
  return 'zieht zum Bergfried';
}

/** Two lines: kind, HP and what it does; then the building that answers it and why. */
export function enemyInfo(state, e) {
  const def = CONFIG.enemies[e.type];
  const lines = [def.name + ' · ' + Math.ceil(e.hp) + ' / ' + Math.ceil(e.maxHp) + ' LP · ' + doing(state, e)];
  if (def.armor) lines.push('Rüstung: Jeder Treffer verliert ' + def.armor + ' Schaden. Baue Türme auf Stufe 3.');
  else if (def.answer) lines.push('Antwort: ' + CONFIG.buildings[def.answer.building].name + ' – ' + def.answer.why);
  return lines;
}
