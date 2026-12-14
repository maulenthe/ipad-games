// Balance tool (SL-Lead 14.12., Kurs 2 „Kapitel III länger“): Frostsee late waves with the bots of frostsee.test.js.
// Usage: node tests/frost-late-try.mjs   Env LATE='[null,[["flyer",24,0.3,6]]]' LATEHP=2.5 SEEDS=1,2
import { CONFIG } from '../src/config.js';
import { longer } from '../src/latewaves.js';
import { playBot } from './helpers.js';
import { PASSIVE_F, CROSS_F, FLAK_F } from './bots-frost.js';

const ID = 'frostsee';
if (process.env.LATE) {
  const c = CONFIG.maps[ID].campaign;
  const k = c.late.length;
  const orig = [...c.waves.slice(0, -1 - k), { ...c.waves.at(-1), wave: c.waves.at(-1).wave - k }];
  const per = CONFIG.maps[ID].deplete;
  for (const kind in per) per[kind] = Math.round((per[kind] * orig.length) / c.waves.length);
  c.late = JSON.parse(process.env.LATE);
  c.waves = longer(orig, c.late);
  c.hpRamp = [orig.length - 1, c.waves.length, Number(process.env.LATEHP ?? c.lateHp)];
  for (const kind in per) per[kind] = Math.round((per[kind] * c.waves.length) / orig.length);
}
const opts = { mapId: ID, rules: 'campaign', spend: true, grow: true };
const rows = [['flak', FLAK_F, {}], ['bows', CROSS_F, {}], ['fixed', FLAK_F, { grow: false }], ['passiv', PASSIVE_F, {}],
  ['iron', FLAK_F, { difficulty: 'iron' }], ['easy', FLAK_F, { difficulty: 'easy' }]];
for (const seed of (process.env.SEEDS ?? '1').split(',').map(Number)) for (const [label, orders, extra] of rows) {
  const trace = [];
  const s = playBot(orders, { ...opts, ...extra, seed, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const towers = s.buildings.filter((b) => CONFIG.buildings[b.type].tower).length;
  console.log(`${label.padEnd(6)} s${seed} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} T${towers}${s.challenge?.broken ? '✗' : ''} waves ${CONFIG.maps[ID].campaign.waves.length} | ${trace.join(' ')} | flak ${s.stats.killsBy.flak ?? 0}`);
}
