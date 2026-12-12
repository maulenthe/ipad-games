// Measurement (SL-Lead 08.12., Paket B „Säure und Flak lohnender“): a bot match with config changes, damage per gold.
// Usage: node tests/acid-flak-try.mjs <map> <botfile> <BOT> [key=value …]  (key: path in CONFIG, e.g. maps.hafenfestung.acidEtch=true)
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
const [mapId, file, name, ...sets] = process.argv.slice(2);
for (const kv of sets) {
  const [k, v] = kv.split('=');
  const keys = k.split('.');
  const last = keys.pop();
  keys.reduce((o, x) => o[x], CONFIG)[last] = JSON.parse(v);
}
const bots = await import(`./${file}`);
const s = playBot(bots[name], { mapId, rules: 'campaign', difficulty: 'normal', spend: true, grow: !!process.env.GROW });
const gold = {}, dealt = {};
for (const b of s.buildings) {
  const def = CONFIG.buildings[b.type];
  if (!def?.tower) continue;
  let g = def.cost;
  (b.ups ?? []).forEach((n, p) => { for (let i = 0; i < n; i++) g += def.paths?.[p]?.tiers?.[i]?.cost ?? 0; });
  gold[b.type] = (gold[b.type] ?? 0) + g;
  dealt[b.type] = (dealt[b.type] ?? 0) + (b.dealt ?? 0);
}
const per = Object.keys(gold).map((k) => `${k} ${(dealt[k] / gold[k]).toFixed(0)}/G (${s.stats.killsBy[k] ?? 0})`).join(' · ');
console.log(`${mapId} ${name} ${sets.join(' ')}: ${s.phase} W${s.wave} ${s.lives} ♥ ${Math.round(s.time / 60)} min, Gold ${Math.round(s.gold)} | ${per}`);
const et = s.stats.etch;
if (et) console.log(`  Säure öffnet: ${et.foes} Gegner, +${Math.round(et.dmg)} Schaden für andere Türme, ${et.kills} Kills`);
