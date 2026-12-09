// Balance tool (SL-Lead 09.12., „Karten länger und tiefer“): chapter II late waves – lives per wave, gold, weapons.
// Usage: node tests/late-c2.mjs [map,map…] [grow=1]   Env LATE_HP=1.2 overrides lateHp of every chapter II map.
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

if (process.env.LATE_HP) for (const m of ['bergpass', 'salzkueste', 'ausgeschoepft', 'vorposten', 'hafenfestung']) CONFIG.maps[m].campaign.hpRamp[2] = +process.env.LATE_HP;
const only = (process.argv[2] ?? 'bergpass,salzkueste,ausgeschoepft,vorposten,hafenfestung').split(',');
const grow = process.argv[3] === '1';
for (const [map, label, orders, opts] of ROWS) {
  if (!only.includes(map)) continue;
  for (const difficulty of (process.env.DIFF ?? 'normal').split(',')) {
    const trace = [];
    let s;
    try {
      s = playBot(orders, { ...opts, difficulty, grow, onWave: (st) => trace.push(st.lives) });
    } catch (e) { console.log(map, label, 'E', e.message.slice(0, 60)); continue; }
    const kills = {};
    for (const b of s.buildings) if (b.kills) kills[b.type] = (kills[b.type] ?? 0) + b.kills;
    const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
    console.log(`${map.padEnd(13)} ${label.padEnd(6)} ${difficulty.padEnd(6)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} waves ${CONFIG.maps[map].campaign.waves.length} | ${trace.join(' ')} | ${JSON.stringify(kills)}`);
    if (process.env.WHY) console.log('   leaks', JSON.stringify(s.stats.livesBy), 'ready', s.stats.history.slice(-6).map((h) => `W${h.wave}:${Math.round((100 * h.readyTime) / Math.max(1, h.towerTime))}%`).join(' '));
  }
}
