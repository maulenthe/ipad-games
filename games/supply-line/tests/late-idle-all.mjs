// Balance tool (SL-Lead 14.12., Kurs 2 „Karten länger und tiefer“; QA Eisgang „späte Wellen fragen nichts“):
// the main bot of every map (first row of lesson-margins.mjs) plays to wave N, then calls the rest without one build.
// Late waves ask something when that idle line falls (or loses many ♥) while the full bot holds.
// Usage: node tests/late-idle-all.mjs [map,map…] [last=6]   (idle from wave count − last)
import { CONFIG } from '../src/config.js';
import { playBot, run } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null;
const last = Number(process.argv[3] ?? 6);
const end = (s) => (s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`);
const seen = new Set();
for (const [map, label, orders, opts] of ROWS) {
  if (seen.has(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  const n = CONFIG.maps[map].campaign.waves.length;
  const full = playBot(orders, opts);
  const idle = playBot(orders, { ...opts, untilWave: n - last });
  const at = `${idle.lives}♥ ${Math.round(idle.gold)}g`;
  const trace = []; // ♥ after each idle wave: a cliff is one wave that takes everything
  for (let t = 0, w = idle.wave, l = idle.lives; t < 7200 && idle.phase !== 'won' && idle.phase !== 'lost'; t += 5) {
    run(idle, 5);
    if (idle.wave !== w || idle.phase === 'lost' || idle.phase === 'won') { if (idle.lives !== l) trace.push(`W${w}−${l - idle.lives}`); w = idle.wave; l = idle.lives; }
  }
  console.log(`${map.padEnd(14)} ${label.padEnd(6)} W${n}: full ${end(full).padEnd(4)} gold ${String(Math.round(full.gold)).padStart(5)} · idle from W${n - last} (${at}) ${end(idle).padEnd(4)} gold ${Math.round(idle.gold)} [${trace.join(' ')}]`);
}
