// Saves. When the state shape changes: 1. raise SAVE_VERSION in state.js, 2. add a step here (N-1 -> N),
// 3. add a test with an old save in tests/.
import { SAVE_VERSION } from './state.js';
import { CONFIG } from '../config.js';

const STEPS = {
  // v2: a unit counts its parts (2 = tier II, 4 = III, 8 = IV).
  1: (s) => ({ ...s, units: s.units.map(u => ({ ...u, copies: 1 << (u.tier - 1) })) }),
  // v3: modules, level-up perks, loans, wager; offers know their kind.
  2: (s) => ({ ...s, modules: [], perks: {}, xp: 0, level: 0, picks: 0, cards: [], loans: [], wager: false,
    shop: { ...s.shop, offers: s.shop.offers.map(o => ({ kind: 'unit', ...o })) } }),
  // v4: skill tree and mirror walls.
  3: (s) => ({ ...s, tree: {}, bands: [] }),
  // v5: the module "Letztes Licht" remembers that it has saved the core.
  4: (s) => ({ ...s, revived: false }),
  // v6: cores, danger levels, archive boni, endless mode.
  5: (s) => ({ ...s, kind: 'prisma', danger: 0, archive: {}, endless: false, banked: 0 }),
  // v7: the figure of eight lies along the home angle of its unit; old weavers keep their west–east eight.
  6: (s) => ({ ...s, units: s.units.map(u => (CONFIG.units[u.type]?.path === 'eight' ? { ...u, ha: 0 } : u)) }),
  // v8: the first run opens step by step (old saves are past that); the end screen counts leaks and damage by type.
  7: (s) => ({ ...s, intro: false, stats: { ...s.stats, leak: new Array(4 * CONFIG.leakParts).fill(0), by: {}, flicks: 0 } }),
};

export function migrate(data) {
  let s = data;
  while (s.saveVersion < SAVE_VERSION) {
    const stepFn = STEPS[s.saveVersion];
    if (!stepFn) throw new Error(`Spielstand-Version ${s.saveVersion} ist unbekannt`);
    s = { ...stepFn(s), saveVersion: s.saveVersion + 1 };
  }
  if (s.saveVersion > SAVE_VERSION) throw new Error('Spielstand stammt aus einer neueren Version');
  return s;
}
