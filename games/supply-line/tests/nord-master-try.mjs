// Measurement (SL-Lead 12.12., QA SOFORT „ohne Stufe 3 fällt die Linie“ stimmt nicht): Nordlager, late HP as argument.
// Rows: tier 3 (hard or wide line), research but no tier 3 (the honest „ohne Stufe 3“), the entry flak plan.
// Usage: node tests/nord-master-try.mjs [lateHp] [difficulty] [seed]
import { CONFIG } from '../src/config.js';
import { playBot, masterTier } from './helpers.js';
import { EAST_N, CORNER_N } from './bots-nord.js';

const c = CONFIG.maps.nordlager.campaign;
const hp = +(process.argv[2] ?? c.hpRamp[2]);
const difficulty = process.argv[3] ?? 'normal';
const seed = +(process.argv[4] ?? 1);
c.hpRamp = [c.hpRamp[0], c.hpRamp[1], hp];
const base = { mapId: 'nordlager', rules: 'campaign', spend: true, retire: true, tierCap: 2, difficulty, seed };
const rows = [
  ['tier3 hard', EAST_N, { each: masterTier(0) }],
  ['tier3 wide', EAST_N, { each: masterTier(1) }],
  ['research idle', EAST_N, {}],
  ['corner t3', CORNER_N, { each: masterTier(0) }],
];
for (const [label, orders, opts] of rows) {
  const trace = [];
  const s = playBot(orders, { ...base, ...opts, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const t3 = s.buildings.filter((b) => b.ups && Math.max(...b.ups) >= 3).length;
  console.log(`${hp} ${difficulty} s${seed} ${label.padEnd(14)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} t3 ${t3} | ${trace.slice(14).join(' ')}`);
}
