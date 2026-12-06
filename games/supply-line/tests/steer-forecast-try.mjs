// Tool (SL-Lead 06.12.): the ★ question of the preview (sim/steertrial.js) after wave N on Frostsee, bot FLAK_F_NOSTEER.
// Usage: node tests/steer-forecast-try.mjs [N,…] [BOT]
import { playBot } from './helpers.js';
import * as bots from './bots-frost.js';
import { steerAhead, steerTrialRun } from '../src/sim/steertrial.js';
const [waves = '5,6,7,8,9,10,11,12,13', bot = 'FLAK_F_NOSTEER'] = process.argv.slice(2);
for (const w of waves.split(',').map(Number)) {
  const s = playBot(bots[bot], { mapId: 'frostsee', rules: 'campaign', spend: true, untilWave: w });
  const h = steerAhead(s);
  const r = h && steerTrialRun(s, h);
  const name = h && s.buildings.find((b) => b.id === h.id).type;
  console.log(`after W${s.wave} ${s.lives}♥`, h ? `ask W${h.wave} ★${name}` : 'no question', r ? `without ${r.without} with ${r.with} relief ${JSON.stringify(r.relief)} price ${JSON.stringify(r.price)}` : '');
}
