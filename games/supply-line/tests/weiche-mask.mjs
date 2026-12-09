// Measurement (SL-Lead 09.12., Depot-Weiche Scheibe 2): one bot plan with the Weiche, the way of each upgradeDepot
// order from a bit mask (bit k = order k: 0 Umschlag, 1 Arsenal). About 5 s per match.
// node tests/weiche-mask.mjs <mapId> <bots file> <plan> [mask=0] [off] [rules=classic|campaign]
// GROW=1 node tests/weiche-mask.mjs frostsee bots-frost.js FLAK_F 1 x campaign   (late chapter III waves need grow)
// e.g. node tests/weiche-mask.mjs messingkueste bots-messing.js SOLID_M 2      ('off' = without the Weiche)
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';

const [mapId, file, name, mask = '0', off, rules = 'classic'] = process.argv.slice(2);
const bots = await import(`./${file}`);
if (off !== 'off' && !CONFIG.depotBranches.includes(mapId)) CONFIG.depotBranches = [...CONFIG.depotBranches, mapId];
if (off === 'off') CONFIG.depotBranches = [];
let k = 0;
const plan = bots[name].map((o) => (o[0] === 'upgradeDepot' ? [...o.slice(0, 3), (Number(mask) >> k++) & 1] : o));
const s = playBot(plan, { mapId, rules, spend: true, grow: Boolean(process.env.GROW) }); // GROW=1: surplus into more towers
const lv = s.buildings.filter((b) => b.type === 'depot').map((b) => `${b.level ?? 1}${b.branch == null ? '' : 'UA'[b.branch]}`).join(' ');
console.log(`${mapId} ${name} mask ${mask} (${k} upgrades) ${s.phase} W${s.wave} ${s.lives} ♥ ${(s.time / 60).toFixed(0)} min [${lv}]`);
