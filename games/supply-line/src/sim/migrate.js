// Save migrations. When the state shape changes:
//   1. bump SAVE_VERSION in state.js
//   2. add a step here that upgrades version N-1 -> N
//   3. add a test with an old save in tests/
import { SAVE_VERSION, createState } from './state.js';
import { CONFIG } from '../config.js';
import { ensureStats } from './stats.js';
import { stepLearn } from './learn.js';
import { stepChallenge } from './challenge.js';
import { dropWays } from './ways.js';

const STEPS = {
  // v48 -> v49: Schwerer (Gesellschafter 20.12.). A running match keeps the enemies it started with (no pressure).
  48: (s) => { s.pressure ??= 1; return s; },
  // v47 -> v48: Wellen-Aufträge (Gesellschafter 20.12.). A running match has no order yet; the next wave end rolls one.
  47: (s) => { s.order ??= null; s.orderPay ??= null; return s; },
  // v36 -> v37: the Tagesbefehl is gone (Gesellschafter 07.12.). A daily match goes on as an ordinary match.
  36: (s) => { delete s.daily; return s; },
  // v35 -> v36: the Seilbahn is gone (Gesellschafter 07.12.). A cableway is torn down like a demolish (70 % back), its
  // locks and ways go with it; an unused Seilbahn kit is dropped.
  35: (s) => {
    for (const b of (s.buildings ?? []).filter((x) => x.type === 'cableway')) {
      s.gold += Math.floor((b.invested ?? 140) * CONFIG.economy.refundRate);
      s.buildings.splice(s.buildings.indexOf(b), 1);
      if (s.locks?.length) s.locks = s.locks.filter((k) => !k.split('-').includes(String(b.id)));
      dropWays(s, b.id);
      s.netRev = (s.netRev ?? 0) + 1;
    }
    for (const k of s.carriers ?? []) delete k.cableSegments;
    if (s.kits) delete s.kits.cableway;
    return s;
  },
  // v34 -> v35: the Kommandant is gone (Gesellschafter 07.12.). A running match drops its talents.
  34: (s) => { delete s.talents; return s; },
  // v32 -> v33: SLC-019 endless milestones. Old matches have none taken and none open.
  32: (s) => { s.milestones ??= []; s.milestoneOffer ??= null; return s; },
  // v33 -> v34: SLC-018 repeatable research. Old matches have no levels.
  33: (s) => { s.techLevel ??= {}; return s; },
  // v31 -> v32: SLC-022 Scheibe 3 – start deliveries as kits (free builds). Old matches have none.
  31: (s) => { s.kits ??= {}; return s; },
  // v30 -> v31: old matches have no HQ stage above III.
  30: (s) => s,
  // v29 -> v30: chain F (Kapitel III) brings gas and flak shells; every HQ stores them.
  29: (s) => {
    for (const b of s.buildings ?? []) if (b.type === 'hq') for (const g of ['gas', 'flak']) { b.store[g] ??= 0; b.incoming[g] ??= 0; }
    return s;
  },
  // v28 -> v29: older games are ordinary campaign matches.
  28: (s) => { s.daily ??= null; return s; },
  // v27 -> v28: an existing Mountain Pass cableway counts towards the depot star.
  27: (s) => {
    if (s.mapId === 'bergpass') stepChallenge(s);
    return s;
  },
  // v26 -> v27: new goods and independent corrosion on active enemies.
  26: (s) => {
    for (const b of s.buildings ?? []) if (b.type === 'hq') for (const g of ['salt', 'acid']) { b.store[g] ??= 0; b.incoming[g] ??= 0; }
    for (const e of s.enemies ?? []) { e.corrosion ??= null; e.corrosionSrc ??= null; }
    return s;
  },
  // v24 -> v25: old in-flight deliveries have no cableway segments.
  24: (s) => {
    for (const carrier of s.carriers ?? []) carrier.cableSegments ??= [];
    return s;
  },
  // v1 (foundation build, only tap markers) -> v2 (real game). Nothing worth keeping:
  // start a fresh match with the same seed.
  1: (s) => {
    const fresh = createState(s.seed ?? 1);
    fresh.saveVersion = 1;
    return fresh;
  },
  // v2 (v0.1/v0.2) -> v3: flow counters, depot load, tower target mode + priority.
  2: (s) => {
    for (const b of s.buildings) {
      b.used ??= {};
      b.made ??= {};
      const d = CONFIG.buildings[b.type];
      if (d?.depot) { b.sent ??= 0; b.load ??= 0; b.blocked ??= 0; }
      if (d?.tower) { b.target ??= CONFIG.targetModes[0]; b.prio ??= false; }
    }
    s.stats.earlyGold ??= 0;
    return s;
  },
  // v3 (v0.3) -> v4: research points, tech tree, depot stages, fractional ammo.
  3: (s) => {
    s.fp ??= 0;
    s.tech ??= {};
    for (const b of s.buildings) {
      const d = CONFIG.buildings[b.type];
      b.invested ??= d?.cost ?? 0;
      if (d?.depot) b.level ??= 1;
      if (d?.tower) b.ammoDebt ??= 0;
    }
    return s;
  },
  // v4 (v0.4) -> v5: chain B goods in the HQ store, labs take iron, mortar shells.
  4: (s) => {
    s.shells ??= [];
    for (const b of s.buildings) {
      const d = CONFIG.buildings[b.type];
      if (b.type === 'hq') {
        for (const g of Object.keys(CONFIG.goods)) { b.store[g] ??= 0; b.incoming[g] ??= 0; }
      }
      for (const g of Object.keys(d?.inCap ?? {})) { b.input[g] ??= 0; b.incoming[g] ??= 0; b.req[g] ??= false; }
      if (d?.lab && b.working) b.fuel ??= 'bolts';
    }
    return s;
  },
  // v7 (v0.7) -> v8: chain D goods (HQ store, lab input).
  7: (s) => {
    for (const b of s.buildings) {
      const d = CONFIG.buildings[b.type];
      if (b.type === 'hq') for (const g of Object.keys(CONFIG.goods)) { b.store[g] ??= 0; b.incoming[g] ??= 0; }
      for (const g of Object.keys(d?.inCap ?? {})) { b.input[g] ??= 0; b.incoming[g] ??= 0; b.req[g] ??= false; }
    }
    return s;
  },
  // v6 (v0.6) -> v7: chain C goods (HQ store, lab input), burning puddles.
  6: (s) => {
    s.puddles ??= [];
    for (const b of s.buildings) {
      const d = CONFIG.buildings[b.type];
      if (b.type === 'hq') for (const g of Object.keys(CONFIG.goods)) { b.store[g] ??= 0; b.incoming[g] ??= 0; }
      for (const g of Object.keys(d?.inCap ?? {})) { b.input[g] ??= 0; b.incoming[g] ??= 0; b.req[g] ??= false; }
    }
    return s;
  },
  // v8 (v0.8) -> v9: tutorial countdown hold.
  8: (s) => {
    s.hold ??= false;
    return s;
  },
  // v9 (v0.8.4) -> v10: end screen statistics (kills per tower, spending, supply rate, wave history).
  // Old matches start the new counters at 0; the history only covers the waves after the update.
  9: (s) => {
    ensureStats(s);
    return s;
  },
  // v10 (v0.9) -> v11: map choice (SL-012). Old matches ran on Kohlental, all enemies on route 0.
  10: (s) => {
    s.mapId ??= 'kohlental';
    for (const e of s.enemies ?? []) e.route ??= 0;
    for (const q of s.spawnQueue ?? []) q.route ??= 0;
    return s;
  },
  // v11 (v0.10) -> v12: difficulty levels and endless mode (SL-013). Old matches ran on "Normal".
  11: (s) => {
    s.difficulty ??= CONFIG.difficulty.default;
    s.endless ??= false;
    return s;
  },
  // v12 (v0.11) -> v13: lab pause switch, lives lost per enemy type (SL-018).
  // Old matches start the new counter at 0; labs keep running.
  12: (s) => {
    for (const b of s.buildings) if (CONFIG.buildings[b.type]?.lab) b.paused ??= false;
    ensureStats(s);
    return s;
  },
  // v13 (v0.14) -> v14: short campaign maps (SL-021). A running match keeps its 40 waves and all
  // research ('classic'). A match that has not started yet becomes a campaign match.
  13: (s) => {
    const fresh = s.wave === 0 && s.buildings.length <= 1 && !Object.keys(s.tech ?? {}).length;
    s.rules = fresh ? 'campaign' : 'classic';
    return s;
  },
  // v14 (v0.15) -> v15: staged learning (SL-022). Stages whose trigger already happened open at once.
  14: (s) => {
    s.learned ??= {};
    stepLearn(s);
    return s;
  },
  // v15 (v0.26) -> v16: map challenge (third star). A running match keeps it unless it is broken already.
  15: (s) => {
    s.challenge ??= { broken: false, wave: 0 };
    stepChallenge(s);
    return s;
  },
  // v16 (v0.46) -> v17: seconds without ammo per tower in the running wave (wave report: "Zeigen ›" at the bottleneck).
  16: (s) => {
    ensureStats(s);
    return s;
  },
  // v17 (v0.49) -> v18: seconds a tower could not fire (green „bereit“ ring when supply returns).
  17: (s) => {
    for (const b of s.buildings) if (CONFIG.buildings[b.type]?.tower) b.dry ??= 0;
    return s;
  },
  // v18 (v0.73) -> v19: talents of the commander (v1.1). An old match had none.
  18: (s) => {
    s.talents ??= {};
    return s;
  },
  // v19 -> v20: existing matches keep their original rules.
  19: (s) => {
    s.modifiers = [];
    return s;
  },
  // v20 (v0.99) -> v21: SL-050 locked depot links. An old match has none.
  20: (s) => {
    s.locks ??= [];
    return s;
  },
  // v25 (v0.126) -> v26: Probe Tross – supply wagons change the HP of the next wave (state.convoy).
  25: (s) => {
    s.convoy ??= { next: 0, now: 0 };
    return s;
  },
  // v23 (v0.115) -> v24: SL-054 ways grow with their traffic (state.ways). Old matches start with stage 0 everywhere.
  23: (s) => {
    s.ways ??= {};
    return s;
  },
  // v22 (v0.110) -> v23: SL-052 saboteurs cut depot links for a while (state.cuts).
  22: (s) => {
    s.cuts ??= {};
    return s;
  },
  // v21 (v0.105) -> v22: SL-055 finite resource fields (map 8). Old matches run on maps without the rule.
  21: (s) => {
    s.reserves ??= null;
    return s;
  },
  // v37 (v0.240) -> v38: depots keep a store of ammo. Old depots start empty.
  37: (s) => {
    for (const b of s.buildings) if (b.type === 'depot') { b.store ??= {}; b.storeOn ??= false; }
    return s;
  },
  // v38 (v0.251) -> v39: Bergpass has its own shape (Kehren, SL 1.1 Punkt 7). Its old buildings stand on the new path,
  // so a running Bergpass match starts again on the new map (same seed, difficulty, rules and modifiers).
  38: (s) => {
    if (s.mapId !== 'bergpass') return s;
    const fresh = createState(s.seed ?? 1, 'bergpass', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 38;
    return fresh;
  },
  // v39 (v0.252) -> v40: Salzküste has its own shape (horseshoe round the lagoon, SL 1.1 Punkt 7). Its old buildings
  // stand in the lagoon or on the new path, so a running Salzküste match starts again (same seed, difficulty, rules).
  39: (s) => {
    if (s.mapId !== 'salzkueste') return s;
    const fresh = createState(s.seed ?? 1, 'salzkueste', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 39;
    return fresh;
  },
  // v40 (v0.254) -> v41: Ausgeschöpft has its own shape (the steps of an open-pit mine, SL 1.1 Punkt 7). Its old
  // buildings stand on the new path, so a running Ausgeschöpft match starts again (same seed, difficulty, rules).
  40: (s) => {
    if (s.mapId !== 'ausgeschoepft') return s;
    const fresh = createState(s.seed ?? 1, 'ausgeschoepft', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 40;
    return fresh;
  },
  // v41 (v0.255) -> v42: Frostsee has its own shape (a ring round the frozen lake, SL 1.1 Punkt 7). Its old buildings
  // stand on the new path, so a running Frostsee match starts again (same seed, difficulty, rules).
  // v46 (v0.264) -> v47: Polarnacht has its own shape (the fjord runs north–south, both fronts along its shores, SL 1.1
  // Punkt 7). Its old buildings stand on the new paths and ice, so a running Polarnacht match starts again (same seed,
  // difficulty, rules).
  46: (s) => {
    if (s.mapId !== 'polarnacht') return s;
    const fresh = createState(s.seed ?? 1, 'polarnacht', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 46;
    return fresh;
  },
  // v45 (v0.263) -> v46: Messingküste has its own shape (a harbour basin, the HQ out on the mole, SL 1.1 Punkt 7). Its
  // old buildings stand on the new paths and water, so a running Messingküste match starts again (same seed, difficulty, rules).
  45: (s) => {
    if (s.mapId !== 'messingkueste') return s;
    const fresh = createState(s.seed ?? 1, 'messingkueste', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 45;
    return fresh;
  },
  // v44 (v0.262) -> v45: Eisenkessel has its own shape (the fronts turn round the HQ like a pinwheel, SL 1.1 Punkt 7). Its
  // old buildings stand on the new paths, so a running Eisenkessel match starts again (same seed, difficulty, rules).
  44: (s) => {
    if (s.mapId !== 'eisenkessel') return s;
    const fresh = createState(s.seed ?? 1, 'eisenkessel', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 44;
    return fresh;
  },
  // v43 (v0.259) -> v44: Gletscher has its own shape (the road runs round the glacier like an Ω, SL 1.1 Punkt 7). Its old
  // buildings stand on the new road and ice, so a running Gletscher match starts again (same seed, difficulty, rules).
  43: (s) => {
    if (s.mapId !== 'gletscher') return s;
    const fresh = createState(s.seed ?? 1, 'gletscher', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 43;
    return fresh;
  },
  // v42 (v0.256) -> v43: Eisgang has its own shape (a river knee with the HQ inside, SL 1.1 Punkt 7). Its old buildings
  // stand on the new river and road, so a running Eisgang match starts again (same seed, difficulty, rules).
  42: (s) => {
    if (s.mapId !== 'eisgang') return s;
    const fresh = createState(s.seed ?? 1, 'eisgang', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 42;
    return fresh;
  },
  41: (s) => {
    if (s.mapId !== 'frostsee') return s;
    const fresh = createState(s.seed ?? 1, 'frostsee', s.difficulty, s.rules, s.modifiers ?? []);
    fresh.saveVersion = 41;
    return fresh;
  },
  // v5 (v0.5) -> v6: tower upgrade paths, sticky mines, shells carry only their tower.
  5: (s) => {
    s.mines ??= [];
    for (const b of s.buildings) {
      if (CONFIG.buildings[b.type]?.tower) { b.ups ??= [0, 0]; b.dealt ??= 0; }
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
