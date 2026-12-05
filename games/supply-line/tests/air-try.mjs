// Balance tool (SL-Lead 05.12.): try a Luftweg on a map before it is built. Prints ♥ (L = lost at wave) per bot and seed.
// Usage: AIR='[[41,1],…]' WAVES='[…]' node tests/air-try.mjs <map> <botsModule> <BOT,BOT…> [seeds]
// A bot name with the suffix "-noflak" runs that bot without Kette F; "+[...]" in EXTRA (JSON) appends orders to all bots.
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';

const [map, mod, names, seedArg = '1,2,3'] = process.argv.slice(2);
if (process.env.AIR) CONFIG.maps[map].airway = JSON.parse(process.env.AIR);
if (process.env.HP) CONFIG.maps[map].campaign.hp = Number(process.env.HP);
if (process.env.WAVES) CONFIG.maps[map].campaign.waves = JSON.parse(process.env.WAVES);
const bots = await import(`./${mod}`);
const extra = process.env.EXTRA ? JSON.parse(process.env.EXTRA) : {};
const noAir = new Set(['gaswell', 'flakworks', 'flak']);
const opts = { mapId: map, rules: 'campaign', spend: true, ...(process.env.OPTS ? JSON.parse(process.env.OPTS) : {}) };
for (const name of names.split(',')) {
  const [base, mode] = name.split('-');
  let orders = [...(bots[base] ?? []), ...(extra[base] ?? [])];
  if (mode === 'noflak') {
    const gone = new Set(orders.filter((o) => noAir.has(o[0])).map((o) => `${o[1]},${o[2]}`));
    orders = orders.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`)));
  }
  const trace = [];
  const out = seedArg.split(',').map(Number).map((seed, i) => {
    const onWave = i === 0 && process.env.TRACE ? (st, next) => trace.push(`W${st.wave}:${st.lives}♥/${Math.floor(st.gold)}g/${next}`) : null;
    const s = playBot(orders, { ...opts, seed, onWave });
    return s.phase === 'won' ? String(s.lives) : `L${s.wave}`;
  });
  console.log(name.padEnd(14), out.map((x) => x.padStart(4)).join(' '));
  if (trace.length) console.log('  ', trace.join(' '));
}
