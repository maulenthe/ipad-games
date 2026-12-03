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
  return applyModifiers(migrate(data));
}
