// Balance tool (Säule 1, 05.12.): campaign hp tries without a code change – main bot (first row of lesson-margins.mjs)
// per difficulty with campaign.hp / campaign.hpRamp of one map set from the command line.
// Usage: node tests/hp-try.mjs <map> <hp> [from,to,max] (hpRamp; "-" for none)
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const [map, hp, ramp] = process.argv.slice(2);
const c = CONFIG.maps[map].campaign;
if (hp) c.hp = Number(hp);
if (ramp) c.hpRamp = ramp === '-' ? undefined : ramp.split(',').map(Number);
const cell = (s) => (s.phase === 'won' ? String(s.lives) : `L${s.wave}`);
for (const [m, label, orders, opts] of ROWS) {
  if (m !== map) continue;
  const out = ['normal', 'iron'].map((difficulty) => cell(playBot(orders, { ...opts, difficulty })).padStart(4));
  console.log(`${map} hp ${c.hp} ramp ${c.hpRamp ?? '-'} ${label.padEnd(7)} ${out.join(' ')}`);
}
