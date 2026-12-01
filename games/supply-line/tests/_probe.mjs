import { playBot, LAB_K, DT } from './helpers.js';
import { step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
const s = playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: 'mixed', untilWave: 13 });
const go = (c) => { applyAction(c, { type: 'startWave' }); let n = 0; const log = [];
  while (c.phase === 'wave' && n < 20000) { const l = c.lives; step(c, DT); n++; if (c.lives !== l) log.push(`${(n*DT).toFixed(0)}s -${l - c.lives}`); }
  return `lives ${c.lives} phase ${c.phase} gold ${Math.round(c.gold)} ${log.join(' ')}`; };
const c = structuredClone(s);
console.log('clone', go(c));
console.log('real ', go(s));
console.log('towers', s.buildings.filter(b=>b.ups).length);
const d = playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: 'mixed', untilWave: 13 });
const before = JSON.stringify(d.stats.livesBy);
import { waveGroups } from '../src/sim/waves.js';
console.log('groups', JSON.stringify(waveGroups(14, d)));
go(d); console.log('livesBy', before, JSON.stringify(d.stats.livesBy));
const full = playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: 'mixed' });
console.log('full run', full.phase, full.lives, JSON.stringify(full.stats.livesBy), full.buildings.filter(b=>b.ups).length);
