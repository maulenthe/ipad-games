// Measurement (SL-Lead 12.12., Ausblick aufs Finale): the outlook of sim/finale.js on Nordlager bot states (EAST_N,
// Meisterstufe researched, nothing on tier 3). Usage: node tests/finale-try.mjs [waves, e.g. 20,22,24] [difficulty] [seed]
import { playBot } from './helpers.js';
import { EAST_N } from './bots-nord.js';
import { finaleRun } from '../src/sim/finale.js';

const waves = (process.argv[2] ?? '20,22,24').split(',').map(Number);
const difficulty = process.argv[3] ?? 'normal';
const seed = +(process.argv[4] ?? 1);
const snaps = {};
playBot(EAST_N, { mapId: 'nordlager', rules: 'campaign', spend: true, retire: true, tierCap: 2, difficulty, seed,
  onWave: (s) => { if (waves.includes(s.wave)) snaps[s.wave] = JSON.parse(JSON.stringify(s)); } });
const end = (x) => (!x ? '-' : x.won ? `${x.lives}♥lost` : `L${x.wave}`);
for (const w of waves) {
  const t0 = performance.now();
  const r = snaps[w] && finaleRun(snaps[w]);
  if (!r) { console.log(`W${w}: no outlook`); continue; }
  const p = r.plan ? `path ${r.plan.path} ×${r.plan.plan.ups.length} (${r.plan.plan.cost} gold) ${end(r.plan.res)}` : 'no plan';
  console.log(`W${w} gold ${Math.round(snaps[w].gold)}: base ${end(r.base)} (${r.base.empty?.type ?? "-"}/${r.base.empty?.good ?? "-"} dry ${r.base.empty?.dry ?? "-"}) · early ${end(r.early)} · full ${end(r.full)} · ${p} · ${Math.round(performance.now() - t0)} ms`);
}
