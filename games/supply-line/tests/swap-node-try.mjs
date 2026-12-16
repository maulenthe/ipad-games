// Measurement (SL-Lead 14.12., SL 1.1 Punkt 5 „keine reinen Pflichtknoten“): each main bot with one of its own research
// nodes swapped for another node (same place in its order). Prints ♥ (L = lost at wave).
// Usage: node tests/swap-node-try.mjs from=to[,from=to…] [map,map…]
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const swaps = (process.argv[2] ?? 'doubleShift=assembly').split(',').map((x) => x.split('='));
const only = process.argv[3]?.split(',');
const cell = (s) => (s.phase === 'won' ? `${s.lives}` : `L${s.wave}`);
const seen = new Set();
for (const [map, label, orders, opts] of ROWS) {
  if (seen.has(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  const out = [`${map.padEnd(14)} ${label.padEnd(6)} ${cell(playBot(orders, opts)).padStart(3)}`];
  for (const [from, to] of swaps) {
    if (!orders.some((o) => o[0] === 'research' && o[1] === from)) { out.push(`${to} –`); continue; }
    const alt = orders.map((o) => (o[0] === 'research' && o[1] === from ? ['research', to] : o));
    let r;
    try { r = cell(playBot(alt, opts)); } catch (e) { r = 'E'; }
    out.push(`${to} ${r.padStart(3)}`);
  }
  console.log(out.join(' | '));
}
