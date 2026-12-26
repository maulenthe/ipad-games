// Saves up to version 33 belong to the old economy game (prices, leasing, reputation). Its running games cannot
// continue under the new rules (CEO, 25.12.). Stars and access live in the career store and stay.
import { SAVE_VERSION } from '../config.js';
import { levelById } from './levels.js';

const FIRST_NETWORK_VERSION = 34;

export function migrate(data) {
  if (data.saveVersion < FIRST_NETWORK_VERSION || !levelById(data.level)) return null;
  if (data.saveVersion > SAVE_VERSION) throw new Error('Der Spielstand kommt aus einer neueren Version.');
  if (data.saveVersion < 35) { // airports can be extended
    data.built = 0;
    for (const id in data.cities) { data.cities[id].terminal = 0; data.cities[id].runway = 0; }
    data.saveVersion = 35;
  }
  return data;
}
