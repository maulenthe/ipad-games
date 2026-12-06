// Balance tool (SL-Lead 06.12., probe Werk-Vorrang Frostsee): who gets the short iron? Prints ♥ (L = lost at wave).
// Usage: [SMELT=s] [DIFF=easy|normal|iron] [TRACE=1] node tests/iron-try.mjs [BOT:mode,…] [seeds]
//   mode: none (as the list says) | flak | foundry (Vorrang on that works all match) | swap (flak works before air waves)
import { CONFIG } from '../src/config.js';
import { playBot, steerIron, airWave } from './helpers.js';
import * as bots from './bots-frost.js';

const [names = 'FLAK_F:none,FLAK_F_NOSTEER:none,FLAK_F_NOSTEER:flak,FLAK2_F:none,CROSS_F:none,PASSIVE_F:none', seedArg = '1'] = process.argv.slice(2);
if (process.env.SMELT) CONFIG.maps.frostsee.slowRecipe = { smelter: Number(process.env.SMELT) / CONFIG.buildings.smelter.recipe.time };
if (process.env.HP) CONFIG.maps.frostsee.campaign.hp = Number(process.env.HP);
const diff = process.env.DIFF ?? 'normal';
const hq = (s) => s.buildings.find((b) => b.type === 'hq').store;
for (const name of names.split(',')) {
  const [base, mode = 'none'] = name.split(':');
  const fixed = { flak: 'flakworks', foundry: 'foundry' }[mode];
  const each = mode === 'none' ? null : (s) => steerIron(s, fixed ?? (airWave(s, s.wave + 1) ? 'flakworks' : 'foundry'));
  const out = seedArg.split(',').map(Number).map((seed) => {
    const trace = [];
    const onWave = process.env.TRACE ? (st) => trace.push(`W${st.wave}:${st.lives}♥ g${hq(st).grenades ?? 0}/f${hq(st).flak ?? 0}`) : null;
    const s = playBot(bots[base], { mapId: 'frostsee', rules: 'campaign', spend: true, seed, difficulty: diff, onWave, each });
    if (trace.length) console.log('  ', trace.join(' '));
    return s.phase === 'won' ? `${s.lives}` : `L${s.wave}`;
  });
  console.log(name.padEnd(22), out.map((x) => x.padStart(4)).join(' '), process.env.TIME ? '' : '');
}
