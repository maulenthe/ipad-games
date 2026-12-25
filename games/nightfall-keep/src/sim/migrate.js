// Saves. NK 3.0 (save version 21) is a clean start decided by the owner: the hex regions and build slots
// are gone, so an older save cannot continue. It is reported as outdated and the game starts fresh.
// When the state shape changes again:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { SAVE_VERSION } from './state.js';
import { buildPaths } from './map.js';
import { CONFIG } from '../config.js';
import { settle } from './actions.js';
import { castleMaxHp } from './rules.js';
import { barracksSlots } from './troops.js';
import { lastNight, planNight } from './waves.js';
import { openNightReport } from './night-report.js';

export const FIRST_VERSION = 21;
const STEPS = {
  // v22: every road defence knows the way around it.
  21: (s) => ({ ...s, paths: buildPaths(CONFIG.campaigns[s.campaign].terrain, s.slots) }),
  // v23: the Schatzkammer became the Bauhütte; a bought Schatzkammer turns into the Bauhütte.
  22: (s) => {
    const { treasury, ...decrees } = s.council.decrees;
    return { ...s, council: { ...s.council, decrees: treasury ? { ...decrees, builders: true } : decrees } };
  },
  // v24: buildings block the way around a wall; the roads look again.
  23: (s) => ({ ...s, paths: buildPaths(CONFIG.campaigns[s.campaign].terrain, s.slots) }),
  // v25: five maps get a new road that opens in the second act; every road knows its first night.
  24: (s) => ({ ...s, paths: buildPaths(CONFIG.campaigns[s.campaign].terrain, s.slots) }),
  // v26: every road remembers the night of its first attack (vanguard). Open roads count as known,
  // except a road that opens tonight: its vanguard is already planned.
  25: (s) => ({ ...s, firstAttack: s.paths.map(p => (p.opens < s.night ? 1 : p.opens === s.night ? s.night : null)) }),
  // v27: every building remembers its night of building (lanes wear in); null = old, its lane is worn in.
  26: (s) => ({ ...s, slots: s.slots.map(slot => (slot?.building ? { ...slot, building: { since: null, ...slot.building } } : slot)) }),
  // v28: enemies leave trampled grass (trails.js); old saves start with a fresh meadow.
  27: (s) => ({ ...s, trails: {} }),
  // v29: the keep has its own five stages, settlers build farms and workshops, squads go to wall sections, every map has 12 nights.
  28: toFiveStages,
};

// What the buildings that are gone since v29 cost the player: [level 1, 2, 3] together.
const GONE = { farm: [20, 42, 70], lumber: [20, 36, 60], mason: [30, 75, 145], mine: [30, 54, 90], gate: [18, 32, 56], fireTrap: [10, 26, 50] };

/** The old keep stage came from the mason. Buildings that no longer exist are paid back in full; a running night starts again in the morning. */
function toFiveStages(old) {
  const { firstAttack, strikes, ...s } = old;
  let stage = 0;
  for (const slot of s.slots) {
    delete slot.rally;
    const b = slot.building;
    if (!b || !GONE[b.type]) continue;
    if (b.type === 'mason' && !b.ruined) stage = Math.max(stage, b.path === 'keep' ? b.level + 1 : 2); // Steinturm, Burg, Festung
    s.gold += GONE[b.type][b.level - 1];
    slot.building = null;
    delete slot.wallLine;
  }
  s.castle.stage = stage;
  // More than five squads: the last barracks are paid back as well.
  const over = barracksSlots(s).slice(CONFIG.troops.maxSquads);
  for (const slot of over) { s.gold += CONFIG.buildings.barracks.cost; slot.building = null; }
  s.troops = s.troops.filter(t => s.slots[t.home].building?.type === 'barracks');
  if (s.phase === 'won' || s.phase === 'lost') return s;
  s.phase = 'day';
  s.night = Math.min(s.night, lastNight(s) ?? Infinity);
  s.enemies = []; s.projectiles = []; s.fx = []; s.report = null;
  s.paths = buildPaths(CONFIG.campaigns[s.campaign].terrain, s.slots);
  for (let i = 1; i <= stage; i++) settle(s, i);
  s.paths = buildPaths(CONFIG.campaigns[s.campaign].terrain, s.slots);
  s.castle.hp = s.castle.maxHp = castleMaxHp(s);
  s.nightReport = openNightReport(s);
  s.wave = planNight(s, s.night);
  return s;
}

export function migrate(data) {
  let s = data;
  if (s.saveVersion > SAVE_VERSION) {
    throw new Error('Spielstand stammt aus einer neueren Version');
  }
  if (s.saveVersion < FIRST_VERSION) {
    throw Object.assign(new Error('Dieser Spielstand ist von vor dem Umbau. Beginne ein neues Dorf.'), { outdated: true });
  }
  while (s.saveVersion < SAVE_VERSION) {
    const stepFn = STEPS[s.saveVersion];
    if (!stepFn) throw new Error(`Keine Migration von Version ${s.saveVersion}`);
    s = stepFn(s);
    s.saveVersion += 1;
  }
  return s;
}
