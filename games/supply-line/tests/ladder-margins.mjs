// Balance tool (Säule 1, 05.12.): the difficulty ladder of the campaign – main bot per map (first row of
// lesson-margins.mjs) on Leicht, Normal and Eisern. Prints ♥ (L = lost at wave) and the minutes of the match.
// Usage: node tests/ladder-margins.mjs [map,map…]
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = process.argv[2]?.split(',');
const cell = (s) => (s.phase === 'won' ? String(s.lives) : `L${s.wave}`);
const seen = new Set();
for (const [map, label, orders, opts] of ROWS) {
  if (seen.has(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  let mins = 0;
  const out = ['easy', 'normal', 'iron'].map((difficulty) => {
    const s = playBot(orders, { ...opts, difficulty });
    if (difficulty === 'normal') mins = s.time / 60;
    return cell(s).padStart(4);
  });
  console.log(`${map.padEnd(15)} ${label.padEnd(7)} ${out.join(' ')}   ${mins.toFixed(1)} min`);
}
