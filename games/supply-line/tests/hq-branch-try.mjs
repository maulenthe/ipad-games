// Measurement (SL-Lead 09.12., Probe „HQ mit Weiche“, Rostfluss): the bridge bot with its HQ on one way (all three
// tiers after its list) – lives, gold left, kills of the towers in the HQ circle.
// Usage: node tests/hq-branch-try.mjs [difficulty]
import { playBot } from './helpers.js';
import { BRIDGE_R, WEST_R } from './bots-rost.js';
import { armsMul } from '../src/sim/towers.js';
import { CONFIG } from '../src/config.js';
const diff = process.argv[2] ?? 'normal';
// ARMS=0.1,0.2,0.3 tries other Zeughaus values
if (process.env.ARMS) process.env.ARMS.split(',').forEach((v, i) => { CONFIG.buildings.hq.branches[1].tiers[i].arms = +v; });
const hq = (way, n = 3) => way == null ? [] : Array.from({ length: n }, () => ['upgradeDepot', 13, 12, way]);
for (const [bot, list] of [['BRIDGE_R', BRIDGE_R], ['WEST_R', WEST_R]]) {
  for (const [label, way] of [['ohne HQ-Weg', null], ['Leitstelle', 0], ['Zeughaus', 1]]) {
    const s = playBot([...list, ...hq(way)], { mapId: 'rostfluss', rules: 'campaign', spend: true, difficulty: diff });
    const h = s.buildings.find((b) => b.type === 'hq');
    const inCircle = s.buildings.filter((b) => CONFIG.buildings[b.type].tower && armsMul(s, b) > 1).length;
    console.log(`${bot.padEnd(9)} ${label.padEnd(12)} ${s.phase === 'won' ? 'won ' : `lost W${s.wave}`} ${String(s.lives).padStart(2)} ♥ · Gold ${Math.round(s.gold)} · HQ ${h.level ?? 1}${h.branch == null ? '' : 'LZ'[h.branch]} · schwere Türme mit Zeughaus ${inCircle}`);
  }
}
