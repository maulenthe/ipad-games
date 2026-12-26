// Saves. NK 3.0 (save version 21) is a clean start decided by the owner: the hex regions and build slots
// are gone, so an older save cannot continue. It is reported as outdated and the game starts fresh.
// When the state shape changes again:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { SAVE_VERSION } from './state.js';
import { buildPaths } from './map.js';
import { CONFIG } from '../config.js';
import { applyAction, moveHome, settle } from './actions.js';
import { inCourt, inspectSite } from './placement.js';
import { castleMaxHp, maxHpOf, wallLevel } from './rules.js';
import { barracksSlots, sectionOf } from './troops.js';
import { lastNight, planNight } from './waves.js';
import { openNightReport } from './night-report.js';
import { TEXT } from '../texts.js';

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
  // v30: walls are of one kind and grow with the keep, they join into corners; the keep's ground stays free.
  29: toOnePiece,
  // v31: the state holds no words any more (roads have no names, a defeat names side and enemy by id), and knows the introduction's game.
  30: toIds,
};

function toIds(s) {
  s.intro = false;
  s.paths = buildPaths(CONFIG.campaigns[s.campaign].terrain, s.slots);
  const r = s.result;
  if (r && 'direction' in r) {
    const side = TEXT.compass.indexOf(r.side);
    s.result = { side: side < 0 ? null : side, enemy: Object.keys(CONFIG.enemies).find(id => TEXT.enemies[id].name === r.enemy) ?? null,
      breach: Boolean(r.breach), defence: r.defence ?? null };
  }
  if (s.report) {
    s.report.strongest = null;
    if (s.report.detourAt) delete s.report.detourAt.name;
    s.report.damagedBuildings = (s.report.damagedBuildings ?? []).map(({ name, direction, ...row }) => {
      const b = s.slots[row.slot]?.building;
      return { ...row, level: b?.type === row.type ? b.level : 1, path: b?.type === row.type ? b.path : null, direction: null };
    });
  }
  return s;
}

// What the wall upgrades of v29 cost: [level 2, level 3].
const WALL_UPGRADES = { stone: [8, 23], spikes: [12, 32] };

/** Paid wall upgrades come back as gold. Every drawn wall is drawn again, so it falls into place; one that cannot stand is paid back.
 * Buildings on the keep's ground move to the nearest free place. A running night starts again in the morning. */
function toOnePiece(s) {
  const terrain = CONFIG.campaigns[s.campaign].terrain;
  const over = s.phase === 'won' || s.phase === 'lost';
  const palisade = CONFIG.buildings.palisade.cost;
  const lines = [];
  for (const slot of s.slots) {
    const b = slot.building;
    if (b?.type !== 'palisade') { if (slot.kind === 'wall' && !b) delete slot.wallLine; continue; }
    if (b.level > 1) s.gold += WALL_UPGRADES[b.path]?.[Math.min(b.level, 3) - 2] ?? 0;
    b.path = null; b.level = wallLevel(s);
    b.maxHp = maxHpOf(s, 'palisade', b.level); b.hp = b.ruined ? 0 : b.maxHp;
    if (slot.wallLine && slot.wallLine.parts[0] === slot.id) lines.push(slot.wallLine);
  }
  if (over) return s;
  if (s.phase === 'night') { s.enemies = []; s.projectiles = []; s.fx = []; s.report = null; }
  s.phase = 'day';
  for (const { parts } of lines) for (const id of parts) { s.slots[id].building = null; delete s.slots[id].wallLine; }
  s.paths = buildPaths(terrain, s.slots);
  for (const slot of s.slots) {
    const b = slot.building;
    if (!b || slot.kind === 'wall' || !inCourt(slot.x, slot.y)) continue;
    const site = nearestSite(s, b.type, slot);
    if (!site) { s.gold += CONFIG.buildings[b.type].cost; slot.building = null; s.troops = s.troops.filter(t => t.home !== slot.id); continue; }
    moveHome(s, slot, site.x, site.y);
  }
  const purse = s.gold;
  for (const { start, end } of lines) {
    s.gold = 1e6;
    if (!applyAction(s, { type: 'buildWallPath', points: [start, end] }).ok) s.lostWalls = (s.lostWalls ?? 0) + 1;
  }
  s.gold = purse + (s.lostWalls ?? 0) * palisade;
  delete s.lostWalls;
  s.paths = buildPaths(terrain, s.slots);
  for (const slot of s.slots) if (slot.post != null && sectionOf(s, slot.post) === null) delete slot.post;
  s.nightReport = openNightReport(s);
  return s;
}

function nearestSite(s, type, { id, x, y }) {
  for (let r = 0; r <= 400; r += 12) {
    for (let a = 0; a < 24; a++) {
      const { site } = inspectSite(s, type, x + Math.cos(a / 12 * Math.PI) * r, y + Math.sin(a / 12 * Math.PI) * r, id);
      if (site) return site;
    }
  }
  return null;
}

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
    throw new Error('The save is from a newer version');
  }
  if (s.saveVersion < FIRST_VERSION) {
    throw Object.assign(new Error('The save is from before the rebuild'), { outdated: true });
  }
  while (s.saveVersion < SAVE_VERSION) {
    const stepFn = STEPS[s.saveVersion];
    if (!stepFn) throw new Error(`No migration from version ${s.saveVersion}`);
    s = stepFn(s);
    s.saveVersion += 1;
  }
  return s;
}
