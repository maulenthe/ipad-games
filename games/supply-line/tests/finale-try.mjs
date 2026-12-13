// SL-Lead 13.12.: measures the finale outlook (sim/finale.js) on Salzküste and Ausgeschöpft. node tests/finale-try.mjs
import { CONFIG } from '../src/config.js';
import { finaleRun } from '../src/sim/finale.js';
import { waveCount } from '../src/sim/waves.js';
import { playBot } from './helpers.js';
import { ACID_S, BOWS_S } from './bots-salz.js';
import { MAIN_A } from './bots-ausg.js';

CONFIG.finale.maps.push('salzkueste', 'ausgeschoepft');
const runs = [
  ['salzkueste', 'ACID_S', ACID_S, { grow: true }], ['salzkueste', 'BOWS_S', BOWS_S, { grow: true }],
  ['ausgeschoepft', 'MAIN_A', MAIN_A, { spend: 'surplus', retire: true }],
];
const only = process.argv[2];
for (const [mapId, name, bot, extra] of runs) {
  if (only && only !== name) continue;
  const full = playBot(bot, { mapId, rules: 'campaign', spend: true, ...extra });
  console.log(mapId, name, 'full match:', full.phase, full.lives, '♥ gold', Math.round(full.gold));
  const snaps = {};
  playBot(bot, { mapId, rules: 'campaign', spend: true, ...extra, onWave: (s) => { if (s.phase === 'build') snaps[s.wave] = JSON.parse(JSON.stringify(s)); } });
  const last = Math.max(...Object.keys(snaps).map(Number)) + 1;
  for (let w = last - CONFIG.finale.ahead; w < last - 1; w++) {
    const s = snaps[w]; if (!s) continue;
    const t = Date.now(); const r = finaleRun(s); if (!r) { console.log(` nach W${w}: kein Ausblick`); continue; }
    const f = (m) => m ? (m.won ? `hält −${m.lives}` : `L${m.wave}`) : '–';
    console.log(` nach W${w} (${s.lives} ♥, ${Math.round(s.gold)} G, last ${waveCount(s)}): base ${f(r.base)} early ${f(r.early)} full ${f(r.full)} plan ${r.plan ? `P${r.plan.path} ${f(r.plan.res)}` : '–'} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  }
}
