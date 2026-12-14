// Measurement (SL-Lead 14.12., QA-SOFORT Eisgang W23–W26): the finale outlook on Eisgang for BRIDGE_E played to
// wave `from` (spend), then no more builds – the QA state. Usage: node tests/eis-finale-try.mjs [from=21] [seed=1]
import { CONFIG } from '../src/config.js';
import { playBot, DT } from './helpers.js';
import { BRIDGE_E } from './bots-eis.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';
import { finaleRun } from '../src/sim/finale.js';

const from = +(process.argv[2] ?? 21);
const seed = +(process.argv[3] ?? 1);
const s = playBot(BRIDGE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, seed, untilWave: from });
const end = (x) => (!x ? '-' : x.won ? `${x.lives}♥lost` : `L${x.wave}`);
while (s.phase === 'build' || s.phase === 'wave') {
  if (s.phase === 'build') {
    const t0 = performance.now();
    const r = finaleRun(s);
    if (r) {
      const p = r.plan ? `path ${r.plan.path} ×${r.plan.plan.ups.length} (${r.plan.plan.cost}) ${end(r.plan.res)}` : 'no plan';
      const sp = r.supply ? `supply ${r.supply.fix.types.map((t, i) => `${r.supply.fix.counts[i]}${t}`).join('+')} (${r.supply.fix.cost}) ${end(r.supply.res)}${r.supply.field ? ' field ' + r.supply.field : ''}` : 'no supply';
      console.log(`after W${s.wave} ${s.lives}♥ ${Math.round(s.gold)}g: base ${end(r.base)} (${r.base.empty?.type ?? '-'}/${r.base.empty?.good ?? '-'}) · full ${end(r.full)} · early ${end(r.early)} · ${sp} · ${p} · ${Math.round(performance.now() - t0)} ms`);
    } else console.log(`after W${s.wave} ${s.lives}♥ ${Math.round(s.gold)}g: no outlook`);
    startWave(s);
  }
  step(s, DT);
}
console.log(`end ${s.phase} W${s.wave} ${s.lives}♥`);
