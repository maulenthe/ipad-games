// Balance tool (SL-Lead 14.12., Kurs „Karten länger und tiefer“): Salzküste – lives per wave.
// Usage: node tests/salz-mid-try.mjs [row,…]   Env WOOD=n makes forests finite (n per tile, after the growth).
// Measured 14.12. (v0.334.2, grow): acid 20 ♥ and west (never round the lagoon) 20 ♥, no ♥ lost in 24 waves; fixed L24;
// bows L23. WOOD 200: acid L18, west L17 (dry W15); 300: L20 / L23; 450: 20 ♥ / 10 ♥ – the line falls 1–2 waves after the
// field runs dry. The bots place late sawmills on the spit, so WOOD 90 fails a build (empty field).
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ACID_S, BOWS_S, WEST_S } from './bots-salz.js';

const ID = 'salzkueste';
if (process.env.WOOD) CONFIG.maps[ID].deplete = { forest: +process.env.WOOD };
const base = { mapId: ID, rules: 'campaign', spend: true, grow: true };
const ROWS = [
  ['acid', ACID_S, base], ['fixed', ACID_S, { mapId: ID, rules: 'campaign', spend: true }], ['bows', BOWS_S, base],
  ['west', WEST_S, base], ['iron', ACID_S, { ...base, difficulty: 'iron' }], ['easy', ACID_S, { ...base, difficulty: 'easy' }],
];
const pick = (process.argv[2] ?? ROWS.map((r) => r[0]).join(',')).split(',');
for (const [label, orders, opts] of ROWS) {
  if (!pick.includes(label)) continue;
  const trace = [];
  let dry = 0;
  const s = playBot(orders, { ...opts, onWave: (st) => { trace.push(st.lives); if (!dry && st.reserves?.some((r) => r === 0)) dry = st.wave; } });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  const depots = s.buildings.filter((b) => b.type === 'depot').length;
  console.log(`${label.padEnd(6)} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${String(Math.round(s.gold)).padStart(5)} depots ${depots} dry W${dry} | ${trace.join(' ')}`);
}
