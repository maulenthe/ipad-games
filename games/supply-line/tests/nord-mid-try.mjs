// Balance tool (SL-Lead 14.12., Kurs „Karten länger und tiefer“, „Der letzte Wald“): Nordlager – lives per wave.
// Usage: node tests/nord-mid-try.mjs [row,…]   Env WOOD=0.8 scales the forest per tile, RAMP=14,25,1.7 sets hpRamp.
// Measured 14.12. (forest 40 → 30, i.e. WOOD 0.75 of the old 40): with the last forest 12 ♥, without it L25 (14 → 12 ♥
// in W16, → 6 in W22, 0 in W25); no tier 3 L25 either way; Eisern with the forest 2 ♥, without L22. WOOD 0.7: both
// lose W25; 0.8: forest 10 ♥, without L25; 0.85 (or the old 40): both win, the last forest is never needed.
import { CONFIG } from '../src/config.js';
import { playBot, masterTier } from './helpers.js';
import { EAST_N, STAY_N, CORNER_N, LINK_N } from './bots-nord.js';

const ID = 'nordlager';
if (process.env.WOOD) CONFIG.maps[ID].deplete.forest = Math.round(CONFIG.maps[ID].deplete.forest * +process.env.WOOD);
if (process.env.RAMP) CONFIG.maps[ID].campaign.hpRamp = process.env.RAMP.split(',').map(Number);
const noAir = new Set(['gaswell', 'flakworks', 'flak']);
const gone = new Set(EAST_N.filter((o) => o[0] === 'flak').map((o) => `${o[1]},${o[2]}`));
const BARE = EAST_N.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`)));
const base = { mapId: ID, rules: 'campaign', spend: true, retire: true, tierCap: 2 };
const t3 = { ...base, each: masterTier(0) };
const ROWS = [
  ['wood', EAST_N, t3], ['stay', STAY_N, t3], ['idle', EAST_N, base], ['noflak', BARE, t3], ['corner', CORNER_N, t3],
  ['link', LINK_N, base], ['iron', EAST_N, { ...t3, difficulty: 'iron' }], ['ironstay', STAY_N, { ...t3, difficulty: 'iron' }],
  ['easy', EAST_N, { ...t3, difficulty: 'easy' }],
];
const pick = (process.argv[2] ?? ROWS.map((r) => r[0]).join(',')).split(',');
for (const [label, orders, opts] of ROWS) {
  if (!pick.includes(label)) continue;
  const trace = [];
  const s = playBot(orders, { ...opts, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const depots = s.buildings.filter((b) => b.type === 'depot').length;
  console.log(`${label.padEnd(8)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${String(Math.round(s.gold)).padStart(5)} depots ${depots} cuts ${s.stats.cuts ?? 0} | ${trace.join(' ')}`);
}
