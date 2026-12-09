// Balance tool (SL-Lead 09.12., Probe „Werk mit Weiche“, Nordlager): main bots with and without factory ways.
// Usage: node tests/factory-way-try.mjs [lateHp] [grow=0|1]   prints ♥ (L = lost), minutes, gold left, bolts made.
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { checkFactoryUpgrade, factoryBranching } from '../src/sim/tech.js';
import { EAST_N, CORNER_N } from './bots-nord.js';
import { MAIN_A, STAY_A } from './bots-ausg.js';

const MAP = process.env.MAP ?? 'ausgeschoepft';
const c = CONFIG.maps[MAP].campaign;
CONFIG.factoryBranches = [MAP];
if (process.argv[2]) c.hpRamp[2] = +process.argv[2];
const grow = process.argv[3] === '1';
// The processing factories of EAST_N (boltshops, smelter, foundry, flak works).
const works = (orders) => orders.filter((o) => ['boltshop', 'smelter', 'foundry', 'flakworks'].includes(o[0]));
const ways = (orders, way) => works(orders).flatMap(([, col, row]) => {
  const w = typeof way === 'function' ? way(col, row) : way;
  return [['upgradeFactory', col, row, w], ['upgradeFactory', col, row, w]];
});
// spare: a player who puts gold above `keep` into the next factory stage (way(b) picks Takt 0 or Sparwerk 1).
const KEEP = +(process.env.KEEP ?? 250);
const spare = (way) => (s) => {
  if ((s.phase !== 'build' && !process.env.ANY) || s.wave < +(process.env.FROM ?? 0)) return;
  for (const b of s.buildings) {
    if (!factoryBranching(s, b)) continue;
    const w = way(b);
    if (w == null || !checkFactoryUpgrade(s, b, w).ok) continue;
    if (s.gold - (b.level === 2 ? 160 : 70) < KEEP) return;
    applyAction(s, { type: 'upgradeFactory', id: b.id, branch: w });
  }
};
const BOT = MAP === 'nordlager' ? { spend: true, retire: true, cap: { depot: 6 } } : { retire: true, cap: { sawmill: 4 }, spend: 'surplus' };
// reader: a player who reads the factory panel – Sparwerk where a factory waited for input over half of the last 30 s.
const waits = new WeakMap();
const reader = (b) => {
  const w = waits.get(b) ?? [];
  w.push(b.status === 'noInput' ? 1 : 0);
  if (w.length > 30) w.shift();
  waits.set(b, w);
  return w.length >= 30 && w.reduce((a, x) => a + x, 0) > 15 ? 1 : null;
};
const rows = MAP === 'ausgeschoepft' ? [
  ['main+read', MAIN_A, reader],
  ['main', MAIN_A, null], ['main+takt', MAIN_A, () => 0], ['main+spar', MAIN_A, () => 1],
  ['main+spar1', MAIN_A, (b) => ((b.level ?? 1) < 2 ? 1 : null)], ['stay', STAY_A, null], ['stay+spar', STAY_A, () => 1],
] : [
  ['east', EAST_N, null], ['east+takt', EAST_N, () => 0], ['east+spar', EAST_N, () => 1],
  ['east+mix', EAST_N, (b) => (b.type === 'boltshop' ? 1 : 0)], ['east+mix2', EAST_N, (b) => (b.type === 'boltshop' ? 1 : b.type === 'flakworks' ? 0 : null)],
  ['corner', CORNER_N, null], ['corner+spar', CORNER_N, () => 1],
];
for (const [label, orders, way] of rows) {
  const trace = [];
  const s = playBot(orders, { mapId: MAP, rules: 'campaign', ...BOT, grow, each: way && spare(way), onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const made = s.buildings.reduce((n, b) => n + (b.made?.bolts ?? 0), 0);
  const up = s.buildings.filter((b) => b.branch != null && CONFIG.buildings[b.type].recipe).map((b) => `${b.type[0]}${b.level}${'TS'[b.branch]}`).join(' ');
  console.log(`${label.padEnd(12)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} bolts ${Math.round(made)} | ${up} | ${trace.slice(12).join(' ')}`);
  if (process.env.WHY) console.log('   leaks', JSON.stringify(s.stats.livesBy), 'ready', s.stats.history.slice(-5).map((h) => `W${h.wave}:${Math.round((100 * h.readyTime) / Math.max(1, h.towerTime))}%`).join(' '));
}
