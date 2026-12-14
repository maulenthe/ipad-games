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
  // Every migrated match needs a building list; incomplete JSON must not mask a good backup.
  if (!Array.isArray(state.buildings)) throw new Error('Unvollständiger Spielstand');
  return applyModifiers(state);
}
