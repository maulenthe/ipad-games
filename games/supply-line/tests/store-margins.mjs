// Measurement (SL-Lead 13.12., Paket C Rest „Karten mit Lager neu vermessen“): every lesson row of lesson-margins.mjs
// with depot stores off (as the bot tests measure) and on (as a player has them: a depot built in the game starts with
// its store on). Prints ♥ (L = lost at wave) per row. Usage: node tests/store-margins.mjs [map,map…]
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = process.argv[2]?.split(',');
const cell = (s) => (s.phase === 'won' ? String(s.lives) : `L${s.wave}`);
const storesOn = (s) => { for (const b of s.buildings) if (b.type === 'depot') b.storeOn = true; };
for (const [map, label, orders, opts] of ROWS) {
  if (only && !only.includes(map)) continue;
  const both = (s) => { storesOn(s); opts.each?.(s); };
  const off = playBot(orders, opts);
  const on = playBot(orders, { ...opts, each: both });
  console.log(`${map.padEnd(15)} ${label.padEnd(7)} aus ${cell(off).padStart(4)}  an ${cell(on).padStart(4)}`);
}
