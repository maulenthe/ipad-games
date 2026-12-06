// Balance tool (Säule 1, 06.12.): ladder tries without a code change – the main bot of one map (first row of
// lesson-margins.mjs) on Leicht · Normal · Eisern with campaign values of that map set from the command line,
// plus the ♥ trace per wave on Normal.
// Usage: node tests/ladder-try.mjs <map> '<json merged into CONFIG.maps[map].campaign>' [rowLabel]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const [map, json, only] = process.argv.slice(2);
const c = CONFIG.maps[map].campaign;
if (json) Object.assign(c, JSON.parse(json));
const cell = (s) => (s.phase === 'won' ? String(s.lives) : `L${s.wave}`);
for (const [m, label, orders, opts] of ROWS) {
  if (m !== map || (only && label !== only)) continue;
  const trace = [];
  const out = ['easy', 'normal', 'iron'].map((difficulty) => {
    const onWave = difficulty === 'normal' ? (st) => trace.push(st.lives) : null;
    return cell(playBot(orders, { ...opts, difficulty, onWave })).padStart(4);
  });
  console.log(`${map} ${label.padEnd(7)} ${out.join(' ')}   ♥/W ${trace.join(' ')}`);
}
