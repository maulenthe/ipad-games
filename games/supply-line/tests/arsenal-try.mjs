// Measurement (SL-Lead 10.12., Balance „Arsenal hat fast keinen Moment“): main bot per Weiche map, four ways to play
// the depot switch – all Umschlag, all Arsenal, Arsenal only at a tower cluster (≥ 3 towers in its radius, else
// Umschlag), each with and without the early call (start the wave with 15 s left, from wave 3 on).
// node tests/arsenal-try.mjs [map,map…] [tp2,tp3]   e.g. node tests/arsenal-try.mjs bergpass,gletscher 8,10
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';
import { applyAction } from '../src/sim/actions.js';
import { arsenalAtCluster, callEarly } from './arsenal-plan.js';

const only = process.argv[2] ? process.argv[2].split(',') : null; // '' = all maps
if (process.argv[3]) {
  const [a, b] = process.argv[3].split(',').map(Number);
  const tiers = CONFIG.buildings.depot.branches[1].tiers;
  tiers[0].throughput = a;
  tiers[1].throughput = b;
}
const seen = new Set();
const cell = (s) => (s.phase === 'won' ? `${s.lives}` : `L${s.wave}`);
for (const [map, , orders, opts] of ROWS) {
  if (seen.has(map) || !CONFIG.depotBranches.includes(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  const grow = map === 'frostsee' ? { grow: true } : {};
  const out = [];
  for (const [label, way] of [['⇄', 0], ['▦', 1], ['▦Hauf', arsenalAtCluster]]) {
    for (const call of [false, true]) {
      const each = call ? (s) => { opts.each?.(s); callEarly(s, applyAction); } : opts.each;
      let r;
      try { r = cell(playBot(orders, { ...opts, ...grow, way, each })); } catch { r = 'E'; } // e.g. the small Arsenal net misses a field
      out.push(`${label}${call ? '+R' : ''} ${r}`);
    }
  }
  console.log(`${map.padEnd(15)} ${out.map((x) => x.padEnd(11)).join('')}`);
}
