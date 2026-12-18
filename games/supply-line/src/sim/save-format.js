// Pure (de)serialisation – testable in Node.
import { migrate } from './migrate.js';
import { applyModifiers } from './modifiers.js';
import { CONFIG } from '../config.js';

export function serialize(state) {
  return JSON.stringify(state);
}

export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') {
    throw new Error('Ungültiger Spielstand');
  }
  const state = migrate(data);
  const objectEntry = entry => entry && typeof entry === 'object' && !Array.isArray(entry);
  // Core collections and fields are needed to continue; a partial save must not mask a good backup.
  if (!Array.isArray(state.buildings)
      || !state.buildings.every(objectEntry)
      || !state.buildings.every(building => typeof building.type === 'string' && Object.hasOwn(CONFIG.buildings, building.type))
      || !state.buildings.every(building => Number.isInteger(building.col) && Number.isInteger(building.row))
      || !state.world
      || !Number.isFinite(state.world.cols) || state.world.cols <= 0
      || !Number.isFinite(state.world.rows) || state.world.rows <= 0
      || !state.buildings.every(building => building.col >= 0 && building.row >= 0
        && building.col + CONFIG.buildings[building.type].size <= state.world.cols
        && building.row + CONFIG.buildings[building.type].size <= state.world.rows)
      || !Number.isFinite(state.gold) || !Number.isFinite(state.lives)
      || !['enemies', 'carriers', 'shells', 'spawnQueue', 'mines', 'puddles', 'fx'].every(key => Array.isArray(state[key]))
      || !['enemies', 'carriers', 'shells', 'spawnQueue', 'mines', 'puddles', 'fx'].every(key => state[key].every(objectEntry))
      || !['tech', 'stats'].every(key => state[key] && typeof state[key] === 'object' && !Array.isArray(state[key]))) {
    throw new Error('Unvollständiger Spielstand');
  }
  return applyModifiers(state);
}
