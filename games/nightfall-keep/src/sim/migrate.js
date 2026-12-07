// Save migrations. When the state shape changes:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { castleReportEntry, openNightReport } from './night-report.js';
import { CONFIG } from '../config.js';
import { createCouncil } from './council.js';
import { SAVE_VERSION, createState } from './state.js';
import { planNight } from './waves.js';
import { buildMap, buildPaths } from './map.js';

// An attack already cast in v13 keeps the values from that release.
const V13_FIRE_RAIN = Object.freeze({ radius: 75, damage: 40 });

const STEPS = {
  // NK 3.0: Graupass has no fixed slots. Buildings keep their world position as free sites.
  19: (s) => {
    if (s.campaign !== 'graupass') return s;
    const { roads } = CONFIG.campaigns.graupass.terrain;
    s.slots = s.slots.map((slot) => slot.building ? { ...slot, free: true }
      : { id: slot.id, kind: 'build', regionId: 0, x: slot.x, y: slot.y, free: true, building: null });
    for (const g of s.regions) if (g.ring > 0 && !roads.includes(g.key)) g.closed = true;
    if (s.phase === 'day') {
      s.paths = buildPaths(s.regions, s.slots);
      s.wave = planNight(s, s.night);
    }
    return s;
  },
  18: (s) => s, // Existing walls need no line metadata.
  17: (s) => ({ ...s, castleHistory: s.campaign === 'endless' && s.report?.castleMaxHp > 0
    ? [castleReportEntry(s.report)] : [] }),
  16: (s) => {
    const log = s.nightReport;
    log.buildingHits = {};
    log.buildingHitsPartial = s.phase === 'night' && Object.values(log.roads).some(damage => damage > 0);
    if (s.report) s.report.damagedBuildings = null;
    return s;
  },
  15: (s) => {
    // The earlier report did not store where the income came from.
    if (s.report) s.report.incomeSources = null;
    return s;
  },
  14: (s) => ({ ...s, campaign: s.campaign === 'short' ? 'short' : 'classic' }),
  13: (s) => {
    delete s.abilities;
    for (const strike of s.strikes) Object.assign(strike, V13_FIRE_RAIN);
    Object.assign(s.nightReport, { trapsPrepared: 0, trapTriggers: 0, trapHits: 0, trapKills: 0 });
    return s;
  },
  12: (s) => {
    if (s.phase === 'lost' && s.result) s.result.breachBuilding = s.result.breach ? 'palisade' : null;
    return s;
  },
  11: (s) => {
    if (s.report?.castleDamage !== undefined) {
      s.report.castleMaxHp = s.castle.maxHp;
      s.report.castleHp = Math.max(0, s.castle.maxHp - s.report.castleDamage);
    }
    return s;
  },
  10: (s) => ({ ...s, nightReport: { ...s.nightReport, breaches: s.nightReport.breaches ?? [] } }),
  9: (s) => ({ ...s, campaign: 'classic', result: null }),
  8: (s) => ({ ...s, nightReport: openNightReport(s, s.phase === 'night' ? s.nightTime : 0) }),
  // Preserve every legacy ID, including walls referenced by battles in progress.
  7: (s) => {
    for (const slot of s.slots) slot.free = false;
    return s;
  },
  6: (s) => ({ ...s, difficulty: 'normal' }),
  // v1 was the foundation build without gameplay (only tile markers):
  // start a fresh realm, keeping the seed.
  1: (s) => {
    const fresh = createState(s.seed ?? 1);
    fresh.saveVersion = 1; // migrate() increments
    return fresh;
  },
  // v2 -> v3 (NK-002): two rings of regions, road tree, troops. The heart keeps its slot ids 0..13,
  // its roads keep their ids 0..5 and geometry, so even a save in the middle of a night stays valid.
  2: (s) => {
    const map = buildMap();
    for (const old of s.slots) {
      const slot = map.slots[old.id];
      if (slot && old.building) slot.building = old.building;
    }
    s.regions = map.regions;
    s.slots = map.slots;
    s.paths = buildPaths(map.regions, map.slots);
    s.troops = [];
    s.stats.conquered = 0;
    s.stats.troopsLost = 0;
    for (const e of s.enemies) { e.ux = 0; e.uy = 0; }
    return s;
  },
  // v3 -> v4: existing buildings and ruins become unspecialized level-1 buildings.
  3: (s) => {
    for (const { building } of s.slots) {
      if (!building) continue;
      building.level = 1;
      building.path = null;
    }
    return s;
  },
  // v4 -> v5: grant credit for nights survived before the crown council existed.
  4: (s) => {
    const survived = Math.max(0, s.report?.night ?? (s.phase === 'won' ? s.night : s.night - 1));
    s.council = createCouncil(survived * CONFIG.council.pointsPerNight);
    return s;
  },
  // Continue victorious eight-night realms with the new ninth night.
  5: (s) => {
    if (s.phase === 'won' && s.night < CONFIG.nights.victoryNight) {
      s.phase = 'day';
      s.night += 1;
      s.wave = planNight(s, s.night);
    }
    return s;
  },
};

export function migrate(data) {
  let s = data;
  if (s.saveVersion > SAVE_VERSION) {
    throw new Error('Spielstand stammt aus einer neueren Version');
  }
  while (s.saveVersion < SAVE_VERSION) {
    const stepFn = STEPS[s.saveVersion];
    if (!stepFn) throw new Error(`Keine Migration von Version ${s.saveVersion}`);
    s = stepFn(s);
    s.saveVersion += 1;
  }
  return s;
}
