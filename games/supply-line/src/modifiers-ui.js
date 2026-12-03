import { fill } from './i18n.js';

// Existing icon vocabulary shared by the selection and the in-game list.
const ICONS = {
  fastEnemies: 'pierce',
  costlyDepots: 'copper',
  scarceResources: 'wood',
  toughBosses: 'damage',
  noResearch: 'coils',
  shortBuild: 'rate',
};

/** The six choices, with their effects derived from the same values as the simulation. */
export function modifierRows(modifiers) {
  return Object.entries(modifiers).map(([id, modifier]) => {
    const effect = Object.entries(modifier.effects)[0];
    const percent = Math.round(Math.abs(effect[1] - 1) * 100);
    return { id, name: modifier.name, detail: fill(modifier.detail, { n: percent }).replace(/ (?=%)/g, '\u00a0'), icon: ICONS[id], score: modifier.score };
  });
}

/** A challenge is offered only after earning a star on this map and difficulty. */
export function challengesAvailable(map, difficulty) {
  return !!map?.unlocked && (map.stars[difficulty] ?? 0) > 0;
}

/** Rows for the current match, using the same icons and texts as the selection. */
export function activeModifiers(modifiers, ids) {
  const selected = new Set(ids ?? []);
  return modifierRows(modifiers).filter((row) => selected.has(row.id));
}
