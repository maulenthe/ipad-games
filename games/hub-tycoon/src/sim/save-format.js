// Pure (de)serialisation – testable in Node.
import { migrate } from './migrate.js';

export const serialize = (state) => JSON.stringify(state);

/** The running level, or null if the save is from the old economy game. */
export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') throw new Error('Ungültiger Spielstand');
  return migrate(data);
}
