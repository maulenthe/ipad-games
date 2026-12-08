// Measurement (SL-Lead 08.12., Probe „Depot mit Weiche“, Rostfluss): the bridge bot with depot stores on (like a
// player) and its front depots on one way – lives, gold, empty-tower seconds of the mortars.
// Usage: node tests/branch-try.mjs [difficulty]
import { playBot } from './helpers.js';
import { BRIDGE_R } from './bots-rost.js';
const diff = process.argv[2] ?? 'normal';
const front = [[23, 13], [23, 16]]; // depots on the east bank (mortars, chain B)
const ups = (way) => way == null ? [] : front.map(([c, r]) => ['upgradeDepot', c, r, way]);
const storesOn = (s) => { for (const b of s.buildings) if (b.type === 'depot') b.storeOn = true; };
for (const [label, way, store] of [['ohne Lager', null, false], ['Lager, Stufe I', null, true], ['Umschlag', 0, true], ['Arsenal', 1, true]]) {
  const s = playBot([...BRIDGE_R, ...ups(way)], { mapId: 'rostfluss', rules: 'campaign', spend: true, difficulty: diff, each: store ? storesOn : null });
  const mortars = s.buildings.filter((b) => b.type === 'mortar');
  const dry = mortars.reduce((n, b) => n + (b.drySeconds ?? 0), 0);
  console.log(`${label.padEnd(15)} ${s.phase === 'won' ? 'won ' : `lost W${s.wave}`} ${String(s.lives).padStart(2)} ♥ · Gold ${Math.round(s.gold)} · Mörser-Kills ${s.stats.killsBy.mortar ?? 0} · Stufen ${s.buildings.filter((b) => b.type === 'depot').map((b) => `${b.level ?? 1}${b.branch == null ? '' : 'UA'[b.branch]}`).join(' ')}`);
}
