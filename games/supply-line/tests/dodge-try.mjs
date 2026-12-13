// Measurement (SL-Lead 12.12., Sperrfeuer rollout): every row of tests/lesson-margins.mjs on the given maps without and
// with the map flag `dodge` (flyers dodge bolts until a flak hit). ♥ or L<wave>, flak share of the damage.
// Usage: node tests/dodge-try.mjs gletscher,nordlager,polarnacht
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = (process.argv[2] ?? 'gletscher,nordlager,polarnacht').split(',');
const cell = (s) => `${s.phase === 'won' ? String(s.lives).padStart(3) : `L${s.wave}`.padStart(3)} ${(s.time / 60).toFixed(0).padStart(2)}m miss ${String(s.stats.dodge?.miss ?? 0).padStart(4)}`;
console.log('Karte          Bot      ohne               mit Sperrfeuer');
for (const [mapId, label, orders, opts] of ROWS) {
  if (!only.includes(mapId)) continue;
  const m = CONFIG.maps[mapId];
  const was = m.dodge;
  const runs = [false, true].map((on) => { m.dodge = on; return cell(playBot(orders, opts)); });
  m.dodge = was;
  console.log(`${mapId.padEnd(14)} ${label.padEnd(8)} ${runs.join('   ')}`);
}
