// Measurement (SL-Lead 12.12., HQ mit Weiche, rollout): every row of tests/lesson-margins.mjs (main bot first, then
// the lesson alternatives) with the old HQ stages, with the Leitstelle and with the Zeughaus. ♥ or L<wave>, HQ stage.
// Usage: node tests/hq-rollout-try.mjs [map,map…]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = process.argv[2]?.split(',');
const base = CONFIG.hqBranches;
const cell = (s) => {
  const h = s.buildings.find((b) => b.type === 'hq' && !b.outpost);
  return `${s.phase === 'won' ? String(s.lives).padStart(3) : `L${s.wave}`.padStart(3)} ${h.level ?? 1}${h.branch == null ? ' ' : 'LZ'[h.branch]}`;
};
console.log('Karte          Bot      alt     Leitst. Zeugh.');
for (const [mapId, label, orders, opts] of ROWS) {
  if (only && !only.includes(mapId)) continue;
  const runs = [];
  for (const hqWay of [null, 0, 1]) {
    CONFIG.hqBranches = hqWay == null ? [] : [mapId];
    const s = playBot(orders, { ...opts, way: (st, b) => (b?.type === 'hq' && hqWay != null ? hqWay : 0) });
    runs.push(cell(s));
  }
  console.log(`${mapId.padEnd(14)} ${label.padEnd(8)} ${runs.join('  ')}`);
}
CONFIG.hqBranches = base;
