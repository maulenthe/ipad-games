// Balance tool (SL-Lead 16.12., ENTSCHEIDUNGEN 07.12. „Feindlicher Tross: sichtbarer machen“): supply wagons on
// Eisenkessel (chapter I finale). Lives, wagons caught/through and minutes per bot.
// Usage: node tests/convoy-c1-try.mjs   Env CONVOY='{"6":[["convoy",1,1,0,1]],"11":[["convoy",1,1,0,0]]}' (wave → groups;
// default: the map as it is), SEEDS=1,2 DIFF=normal,easy
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { PASSIVE_E, NORTH_E, BOTH_E, LEAN_E } from './bots-eisen.js';

const c = CONFIG.maps.eisenkessel.campaign;
if (process.env.CONVOY) {
  const add = JSON.parse(process.env.CONVOY);
  c.waves = c.waves.map((w) => {
    const num = typeof w === 'number' ? w : w.wave;
    if (!add[num]) return w;
    const old = typeof w === 'number' ? [] : w.add.filter((g) => g[0] !== 'convoy');
    return { wave: num, add: [...old, ...add[num]] };
  });
}
if (process.env.HP) c.hp = Number(process.env.HP); // map HP factor
if (process.env.LATEHP) c.hpRamp[2] = Number(process.env.LATEHP); // HP factor of the late waves
if (process.env.WAGON_HP) CONFIG.enemies.convoy.hp = Number(process.env.WAGON_HP); // e.g. 99999: every wagon gets through
const last = { c: 0, p: 0 };
function seen(st, k) { const key = k === 'c' ? 'convoyCaught' : 'convoyPassed'; const v = last[k]; last[k] = st.stats[key] ?? 0; return v; }
const bots = [['BOTH_E', BOTH_E], ['LEAN_E', LEAN_E], ['NORTH_E', NORTH_E], ['PASSIVE_E', PASSIVE_E]];
for (const difficulty of (process.env.DIFF ?? 'normal').split(',')) for (const seed of (process.env.SEEDS ?? '1').split(',').map(Number)) {
  for (const [label, orders] of bots) {
    const trace = [];
    last.c = 0; last.p = 0;
    const s = playBot(orders, { mapId: 'eisenkessel', rules: 'campaign', spend: true, difficulty, seed, onWave: (st) => trace.push(`${st.lives}${'✓'.repeat((st.stats.convoyCaught ?? 0) - seen(st, 'c'))}${'✗'.repeat((st.stats.convoyPassed ?? 0) - seen(st, 'p'))}`) });
    const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
    console.log(`${label.padEnd(9)} ${difficulty.padEnd(6)} s${seed} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} tross ${s.stats.convoyCaught ?? 0}✓ ${s.stats.convoyPassed ?? 0}✗ | ${trace.join(' ')}`);
  }
}
