import { fill } from './i18n.js';

/** The six choices, with their effects derived from the same values as the simulation. */
export function modifierRows(modifiers) {
  return Object.entries(modifiers).map(([id, modifier]) => {
    const effect = Object.entries(modifier.effects)[0];
    const percent = Math.round(Math.abs(effect[1] - 1) * 100);
    return { id, name: modifier.name, detail: fill(modifier.detail, { n: percent }), icon: modifier.icon, score: modifier.score };
  });
}

/** A challenge is offered only after earning a star on this map and difficulty. */
export function challengesAvailable(map, difficulty) {
  return !!map?.unlocked && (map.stars[difficulty] ?? 0) > 0;
}
