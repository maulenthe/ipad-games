// Balance tool (SL-Lead 14.12., Kurs 2 „Kapitel III länger“): try other late waves on any map with its bots.
// Usage: node tests/late-map-try.mjs <map> <botfile> <BOT[:grow|:fixed|:iron|:easy|:m0|:m1|:idle|:m0iron|:m0easy]>...
// Env LATE='[null,[["flyer",24,0.3,6]]]' (late entries), LATEHP=2.5, HP=0.75 (map hp), SEEDS=1,2, FIELDS=0.9
// Example: LATE='[null,null]' node tests/late-map-try.mjs eisgang bots-eis BRIDGE_E:grow BRIDGE_E PASSIVE_E
import { CONFIG } from '../src/config.js';
import { longer } from '../src/latewaves.js';
import { playBot, masterTier } from './helpers.js';

const [ID, file, ...rows] = process.argv.slice(2);
const bots = await import(`./${file}.js`);
const c = CONFIG.maps[ID].campaign;
if (process.env.HP) c.hp = Number(process.env.HP);
if (process.env.LATE || process.env.LATEHP) {
  const k = c.waves.length - 1 - c.hpRamp[0]; // late waves the map has now (hpRamp[0] = skeleton waves before the finale)
  const orig = [...c.waves.slice(0, -1 - k), { ...c.waves.at(-1), wave: c.waves.at(-1).wave - k }];
  const late = process.env.LATE ? JSON.parse(process.env.LATE) : Array(k).fill(null).map((_, i) => c.waves[orig.length - 1 + i].add ?? null);
  const per = CONFIG.maps[ID].deplete ?? {};
  for (const kind in per) per[kind] = Math.round((per[kind] * orig.length) / c.waves.length);
  c.waves = longer(orig, late);
  c.hpRamp = [orig.length - 1, Number(process.env.RAMPTO ?? c.waves.length), Number(process.env.LATEHP ?? c.hpRamp[2])]; // RAMPTO=25: full HP from W25
  // FIELDS=0.9 (all finite fields) or FIELDS='{"forest":0.9}': the fields hold less than the longer match would give
  const f = JSON.parse(process.env.FIELDS ?? '1');
  for (const kind in per) per[kind] = Math.round((per[kind] * c.waves.length * (typeof f === 'number' ? f : f[kind] ?? 1)) / orig.length);
}
// m0/m1/idle: Meisterstufe maps (Nordlager, Polarnacht) – tier 3 on the hard (m0) or wide (m1) line, or research only.
const master = { retire: true, tierCap: 2 };
const extra = {
  grow: { grow: true }, fixed: {}, iron: { difficulty: 'iron', grow: true }, easy: { difficulty: 'easy', grow: true },
  m0: { ...master, each: masterTier(0) }, m1: { ...master, each: masterTier(1) }, idle: master,
  m0iron: { ...master, each: masterTier(0), difficulty: 'iron' }, m0grow: { ...master, each: masterTier(0), grow: true }, m0easy: { ...master, each: masterTier(0), difficulty: 'easy' },
};
for (const seed of (process.env.SEEDS ?? '1').split(',').map(Number)) for (const row of rows) {
  const [name, mode = 'fixed'] = row.split(':');
  const trace = [];
  const s = playBot(bots[name], { mapId: ID, rules: 'campaign', spend: true, seed, ...extra[mode], onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const towers = s.buildings.filter((b) => CONFIG.buildings[b.type].tower).length;
  console.log(`${row.padEnd(16)} s${seed} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} T${towers} waves ${c.waves.length} | ${trace.join(' ')}`);
}
