// Measurement (SL-Lead 12.12., Mauritz 07.12.: „nie Flammenwerfer, Brandöl nie gebaut“): flamer damage per gold
// against the crossbow on Vorposten (networks kept apart with flamers, linked without). Usage: node tests/flamer-try.mjs [key=value …]
// (key: path in CONFIG, e.g. buildings.flamer.tower.burnDps=10). Prints lives, minutes and damage per gold per tower.
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { SPLIT_F, LINK_V } from './bots-vor.js';

for (const kv of process.argv.slice(2)) {
  const [k, v] = kv.split('=');
  const keys = k.split('.');
  const last = keys.pop();
  keys.reduce((o, x) => o[x], CONFIG)[last] = JSON.parse(v);
}
const runs = [
  ['vorposten', 'SPLIT_F', SPLIT_F, { spend: 'mixed' }],
  ['vorposten', 'LINK_V', LINK_V, { spend: 'mixed' }],
];
for (const [mapId, name, orders, opts] of runs) {
  const s = playBot(orders, { mapId, rules: 'campaign', ...opts });
  const gold = {}, dealt = {};
  for (const b of s.buildings) {
    const def = CONFIG.buildings[b.type];
    if (!def?.tower) continue;
    let g = def.cost;
    (b.ups ?? []).forEach((n, p) => { for (let i = 0; i < n; i++) g += def.paths?.[p]?.tiers?.[i]?.cost ?? 0; });
    gold[b.type] = (gold[b.type] ?? 0) + g;
    dealt[b.type] = (dealt[b.type] ?? 0) + (b.dealt ?? 0);
  }
  const per = Object.keys(gold).map((k) => `${k} ${(dealt[k] / gold[k]).toFixed(0)}/G ${s.stats.killsBy[k] ?? 0}K`).join(' · ');
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  console.log(`${mapId} ${name} s${opts.seed ?? 1}: ${res} ${Math.round(s.time / 60)} min, Gold ${Math.round(s.gold)} | ${per}`);
}
