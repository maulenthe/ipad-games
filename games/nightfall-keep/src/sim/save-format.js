// Pure (de)serialisation – testable in Node.
import { migrate } from './migrate.js';
import { CONFIG } from '../config.js';

export function serialize(state) {
  return JSON.stringify(state);
}

export function deserialize(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || typeof data.saveVersion !== 'number') {
    throw new Error('Not a save');
  }
  return check(migrate(data));
}

const num = (v, min = -Infinity) => Number.isFinite(v) && v >= min;

/** A save that can be read but would break the game (a missing part, a number that is none) counts as broken: the backup is next. */
export function check(s) {
  const fine = Object.hasOwn(CONFIG.campaigns, s.campaign) && Object.hasOwn(CONFIG.difficulty, s.difficulty)
    && ['day', 'night', 'won', 'lost'].includes(s.phase) && num(s.night, 1) && num(s.gold, 0) && num(s.tick, 0) && num(s.rng, 0)
    && s.castle && num(s.castle.hp, 0) && num(s.castle.maxHp, 1) && Number.isInteger(s.castle.stage) && Boolean(CONFIG.castle.stages[s.castle.stage])
    && Array.isArray(s.slots) && Array.isArray(s.paths) && s.paths.length === CONFIG.campaigns[s.campaign].terrain.roads.length
    && Array.isArray(s.troops) && Array.isArray(s.enemies) && Array.isArray(s.projectiles) && s.council && num(s.council.points, 0)
    && s.stats && s.wave && Array.isArray(s.wave.attacks) && s.wave.attacks.every(a => s.paths[a.pathId])
    && s.slots.every(slot => slot && num(slot.x) && num(slot.y) && (!slot.building || (Object.hasOwn(CONFIG.buildings, slot.building.type) && num(slot.building.hp, 0))))
    && s.enemies.every(e => Object.hasOwn(CONFIG.enemies, e.type) && num(e.x) && num(e.y) && num(e.hp));
  if (!fine) throw new Error('The save is broken');
  return s;
}
