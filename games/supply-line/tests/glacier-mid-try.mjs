// Balance tool (SL-Lead 14.12., Kurs „Karten länger und tiefer“, „Die Tasche wird leer“): Gletscher – lives per wave.
// Usage: node tests/glacier-mid-try.mjs [row,…]   Env ORE=80 sets the ore per tile in the match (after the growth).
// Measured 14.12. (before: ore endless, no ♥ lost W10–W21): ore 80 – the pocket is empty in W16; ice + north vein
// 12 ♥ (W9 −4, W22 −4), without the vein L18 (16 → 0); edge + north 7 ♥, without L18; Eisern 2 ♥ / L18; Leicht 30 ♥ /
// L20. Ore 45: L16 without the vein; 120: without the vein L21; 200: L25.
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ICE_G, STAY_G, VALLEY_G } from './bots-glacier.js';

const ID = 'gletscher';
if (process.env.ORE) CONFIG.maps[ID].deplete.ore = +process.env.ORE;
const base = { mapId: ID, rules: 'campaign', spend: true };
const EDGE_STAY = VALLEY_G.slice(0, -5);
const ROWS = [
  ['ice', ICE_G, base], ['stay', STAY_G, base], ['edge', VALLEY_G, base], ['edgestay', EDGE_STAY, base],
  ['iron', ICE_G, { ...base, difficulty: 'iron' }], ['ironstay', STAY_G, { ...base, difficulty: 'iron' }],
  ['easy', ICE_G, { ...base, difficulty: 'easy' }], ['easystay', STAY_G, { ...base, difficulty: 'easy' }],
];
const pick = (process.argv[2] ?? ROWS.map((r) => r[0]).join(',')).split(',');
for (const [label, orders, opts] of ROWS) {
  if (!pick.includes(label)) continue;
  const trace = [];
  let dry = 0;
  const s = playBot(orders, { ...opts, onWave: (st) => { trace.push(st.lives); if (!dry && st.reserves?.some((r) => r === 0)) dry = st.wave; } });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const depots = s.buildings.filter((b) => b.type === 'depot').length;
  console.log(`${label.padEnd(9)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${String(Math.round(s.gold)).padStart(5)} depots ${depots} cuts ${s.stats.cuts ?? 0} dry W${dry} | ${trace.join(' ')}`);
}
