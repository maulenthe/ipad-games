// Measurement (SL-Lead 14.12., SL 1.1 Punkt 5 „Forschung strukturieren“): what research does each main bot take, how
// many FP does it make, and how much gold and FP lie idle at the end? Usage: node tests/tech-use.mjs [map,map…]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = process.argv[2]?.split(',');
const seen = new Set();
for (const [map, label, orders, opts] of ROWS) {
  if (seen.has(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  const s = playBot(orders, opts);
  const nodes = Object.keys(s.tech ?? {}).filter((k) => s.tech[k]);
  const offered = CONFIG.maps[map].campaign.tech?.length ?? 0;
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  console.log(`${map.padEnd(15)} ${label.padEnd(7)} ${res.padStart(4)} FP ${String(s.stats.fpMade ?? 0).padStart(4)} frei ${String(Math.round(s.fp)).padStart(4)} Gold ${String(Math.round(s.gold)).padStart(5)} | ${nodes.length}/${offered}: ${nodes.join(' ')}`);
}
