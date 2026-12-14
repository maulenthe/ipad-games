// Balance tool (SL-Lead 14.12., QA „Eisgang 27 Wellen: späte Wellen fragen nichts“): the main bot plays to wave N,
// then calls the rest without one build (idle) – next to the same bot with grow (towers for the saved gold).
// Late waves ask something when idle falls and grow holds.
// Usage: node tests/late-idle-try.mjs <map> <botfile> <BOT> [fromWave=21] [seeds=1]
import { CONFIG } from '../src/config.js';
import { playBot, run } from './helpers.js';

const [ID, file, name, from = '21', seeds = '1'] = process.argv.slice(2);
const bot = (await import(`./${file}.js`))[name];
const end = (s) => (s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`);
for (const seed of seeds.split(',').map(Number)) {
  const o = { mapId: ID, rules: 'campaign', spend: true, seed };
  const full = playBot(bot, { ...o, grow: true });
  const idle = playBot(bot, { ...o, untilWave: Number(from) });
  const at = `${idle.lives}♥ ${Math.round(idle.gold)}g`;
  run(idle, 7200);
  console.log(`${ID} s${seed} waves ${CONFIG.maps[ID].campaign.waves.length}: grow ${end(full)} (${(full.time / 60).toFixed(0)} min) · idle from W${from} (${at}) ${end(idle)} gold ${Math.round(idle.gold)}`);
}
