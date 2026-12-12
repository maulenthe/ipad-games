// Measurement (SL-Lead 12.12., Sperrfeuer on Gletscher): the third flak of ICE_G and VALLEY_G at different spots
// after chain F (k orders after steerIron), without and with the Eisgang delivery (Erzschlitten). The bot result
// swings 10–14 ♥ with the spot, because saved gold moves the build order;
// bots-glacier.js uses k = 7 (12 ♥ with and without the delivery).
// Usage: node tests/glacier-dodge-try.mjs [k,k,…]
import { playBot } from './helpers.js';
import { ICE_G, VALLEY_G } from './bots-glacier.js';

const f3 = (o) => o.join() === 'flak,22,20';
const at = (list, k) => {
  const r = list.filter((o) => !f3(o));
  const i = r.findIndex((o) => o.join() === 'steerIron') + k;
  return [...r.slice(0, i), ['flak', 22, 20], ...r.slice(i)];
};
const cell = (s) => (s.phase === 'won' ? `${s.lives} ♥` : `L${s.wave}`).padStart(4);
const opts = { mapId: 'gletscher', rules: 'campaign', spend: true };
console.log('k  nach                 Eis  +Lief.  Rand +Lief.');
for (const k of (process.argv[2] ?? '1,3,5,7,8,9,10,11,13,15').split(',').map(Number)) {
  const r = at(ICE_G, k);
  const runs = [ICE_G, VALLEY_G].flatMap((l) => [playBot(at(l, k), opts), playBot(at(l, k), { ...opts, supply: ['eisgang', 3] })]);
  console.log(`${String(k).padEnd(2)} ${r[r.findIndex(f3) - 1].join().padEnd(20)} ${runs.map(cell).join('  ')}`);
}
