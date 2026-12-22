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
  8: to9,
};

/**
 * v9 (v0.12 clean-up): stars instead of parts, eight unit types, twelve boosts, a tree paid with points.
 * Gone: level-up cards, sets, wager, loan, stock, mirror walls, archive. Nothing the player paid is lost:
 * a removed unit type becomes its closest kept type, a removed boost pays back its price, every card and every
 * old tree level becomes one point for the new tree. The offers are dealt anew on load.
 */
const TYPE9 = { splitter: 'gunner', lancer: 'shuttle', hunter: 'runner', collector: 'runner' };
function to9(s) {
  let refund = 0;
  const modules = [];
  for (const mod of s.modules || []) {
    if (CONFIG.modules[mod.id]) modules.push({ id: mod.id });
    else if (mod.id !== 'loan') refund += mod.id === 'stock' ? mod.value || 0 : mod.paid || 0;
  }
  const count = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const points = Math.min(12, count(s.perks) + (s.picks || 0) + count(s.tree));
  const units = (s.units || []).map(({ copies: _c, bank: _b, boost: _o, ...u }) => ({ ...u, type: TYPE9[u.type] || u.type, hr: 0 }));
  const { perks: _p, cards: _k, picks: _i, loans: _l, wager: _w, bands: _d, archive: _a, banked, ...keep } = s;
  return { ...keep, units, modules, light: (s.light || 0) + refund, points, tree: {}, booked: banked > 0,
    phase: s.phase === 'level' ? 'shop' : s.phase, shop: { offers: [], rerolls: s.shop ? s.shop.rerolls || 0 : 0 } };
}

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
