// Measurement (SL-Lead 12.12., Leitstelle mit eigenem Moment, Rostfluss): the bridge bot until wave W, then the HQ
// takes one way (as many tiers as the gold allows, +G gold), no other build. Lives, dry tower seconds, jammed depots.
// Usage: node tests/leit-try.mjs [W=11] [G=0]
import { playBot, run } from './helpers.js';
import { BRIDGE_R } from './bots-rost.js';
import { applyAction } from '../src/sim/actions.js';
import { isOver } from '../src/sim/state.js';
import { depotStats } from '../src/sim/network.js';
const W = +(process.argv[2] ?? 11), G = +(process.argv[3] ?? 0);
for (const seed of [1, 2, 3]) {
  const base = playBot(BRIDGE_R, { mapId: 'rostfluss', rules: 'campaign', spend: true, untilWave: W, seed });
  const out = [];
  for (const [label, way] of [['ohne', null], ['Leit', 0], ['Zeug', 1]]) {
    const s = structuredClone(base);
    s.gold += G;
    const hq = s.buildings.find((b) => b.type === 'hq');
    if (way != null) while (applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: way }).ok);
    let dry = 0, jam = 0, ticks = 0;
    const tow = s.stats.towerTime, rdy = s.stats.readyTime;
    while (!isOver(s)) {
      run(s, 1);
      if (s.phase === 'wave') { ticks++; jam += s.buildings.filter((b) => depotStats(b) && b.blocked > 0.5).length; }
    }
    dry = (s.stats.towerTime - tow) - (s.stats.readyTime - rdy);
    out.push(`${label} ${s.phase === 'won' ? 'won' : 'L' + s.wave} ${String(s.lives).padStart(2)}♥ HQ${hq.level} dry ${Math.round(dry)}s jam ${(jam / Math.max(1, ticks)).toFixed(1)}`);
  }
  console.log(`seed ${seed} W${W} gold ${Math.round(base.gold)} ♥${base.lives} | ${out.join(' | ')}`);
}
