// Pure (de)serialisation – testable in Node.
import { migrate } from './migrate.js';
import { applyModifiers } from './modifiers.js';

export function serialize(state) {
  return JSON.stringify(state);
}

export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') {
    throw new Error('Ungültiger Spielstand');
  }
  const state = migrate(data);
  // A migrated match needs its grid, finances and buildings; a partial save must not mask a good backup.
  if (!Array.isArray(state.buildings) || !state.world
      || !Number.isFinite(state.world.cols) || state.world.cols <= 0
      || !Number.isFinite(state.world.rows) || state.world.rows <= 0
      || !Number.isFinite(state.gold) || !Number.isFinite(state.lives)) {
    throw new Error('Unvollständiger Spielstand');
  }
  return applyModifiers(state);
}
