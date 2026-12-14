// Balance tool (SL-Lead 14.12., Kurs 2 „Karten länger“): chapter I late waves – lives per wave, minutes, weapons.
// Usage: node tests/late-c1-try.mjs [map,map…]   Env SEEDS=1,2 DIFF=normal,easy
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';
import { PASSIVE_E } from './bots-eisen.js';

import { longer } from '../src/latewaves.js';

// Env LATE='[[["shield",10,1.4,8,1]],null]' LATEHP=1.2 (with one map in argv): try other late waves on that map.
if (process.env.LATE) {
  const c = CONFIG.maps[process.argv[2]].campaign;
  const k = c.late?.length ?? Number(process.env.K ?? 10); // K: late waves of the chapter (c3: 10)
  const orig = [...c.waves.slice(0, -1 - k), { ...c.waves.at(-1), wave: c.waves.at(-1).wave - k }];
  const per = CONFIG.maps[process.argv[2]].deplete ?? {}; // finite fields grow with the match length (config.js)
  for (const kind in per) per[kind] = Math.round((per[kind] * orig.length) / c.waves.length);
  c.late = JSON.parse(process.env.LATE);
  c.waves = longer(orig, c.late);
  for (const kind in per) per[kind] = Math.round((per[kind] * c.waves.length) / orig.length);
  c.hpRamp = [orig.length - 1, c.waves.length, Number(process.env.LATEHP ?? 1)];
}
const only = (process.argv[2] ?? 'messingkueste,kupferschlucht,rostfluss,eisenkessel').split(',');
const rows = [...ROWS, ['eisenkessel', 'passiv', PASSIVE_E, { mapId: 'eisenkessel', rules: 'campaign' }]];
for (const [map, label, orders, opts] of rows) {
  if (!only.includes(map)) continue;
  for (const difficulty of (process.env.DIFF ?? 'normal').split(',')) for (const seed of (process.env.SEEDS ?? '1').split(',').map(Number)) {
    const trace = [];
    const s = playBot(orders, { ...opts, difficulty, seed, onWave: (st) => trace.push(st.lives) });
    const kills = {};
    for (const b of s.buildings) if (b.kills) kills[b.type] = (kills[b.type] ?? 0) + b.kills;
    const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
    const towers = s.buildings.filter((b) => CONFIG.buildings[b.type].tower).length;
    console.log(`${map.padEnd(14)} ${label.padEnd(6)} ${difficulty.padEnd(6)} s${seed} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} T${towers}${s.challenge?.broken ? '✗' : ''} waves ${CONFIG.maps[map].campaign.waves.length} | ${trace.join(' ')} | ${JSON.stringify(kills)}`);
  }
}
