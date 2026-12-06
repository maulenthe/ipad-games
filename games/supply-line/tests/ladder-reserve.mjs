// Balance tool (Säule 1, 06.12.): the reserve of a map – the main bot (first row of lesson-margins.mjs) on Normal with
// the enemy HP of the map × f for f = 1.00, 1.05, … Prints ♥ per step and the first f that loses. Bots scatter by
// ±3 ♥ at one value; the reserve shows how far a map is from the edge (a small reserve = a hard map).
// Usage: node tests/ladder-reserve.mjs [map,map…] [step=0.05] [max=1.5]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = process.argv[2]?.split(',');
const step = Number(process.argv[3] ?? 0.05);
const max = Number(process.argv[4] ?? 1.5);
const seen = new Set();
for (const [map, label, orders, opts] of ROWS) {
  if (seen.has(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  const c = CONFIG.maps[map].campaign;
  const hp0 = c.hp ?? 1;
  const cells = [];
  let edge = null;
  for (let f = 1; f <= max + 1e-9 && edge == null; f += step) {
    c.hp = hp0 * f;
    const s = playBot(orders, { ...opts, difficulty: 'normal' });
    cells.push(s.phase === 'won' ? String(s.lives) : `L${s.wave}`);
    if (s.phase !== 'won') edge = f;
  }
  c.hp = hp0;
  console.log(`${map.padEnd(15)} ${label.padEnd(6)} hp ${hp0.toFixed(2)}  reserve ${edge ? `×${edge.toFixed(2)}` : `>×${max}`}   ${cells.join(' ')}`);
}
