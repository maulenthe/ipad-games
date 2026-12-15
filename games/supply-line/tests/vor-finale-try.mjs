// Measuring tool (SL-Lead 15.12., QA-SOFORT Vorposten W20–W22): the finale outlook on the Vorposten for LINK_V saved
// from wave N (no builds after N; the bot plays with `spend: 'mixed'` like late-vor-try.mjs until then).
// Usage: node games/supply-line/tests/vor-finale-try.mjs [fromWave=17]   (then wave by wave to W21 without builds)
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { LINK_V } from './bots-vor.js';
import { finaleRun } from '../src/sim/finale.js';
import { finaleView } from '../src/wavebar.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';

const from = +(process.argv[2] ?? 17);
if (!CONFIG.finale.maps.includes('vorposten')) CONFIG.finale.maps.push('vorposten');
const s = playBot(LINK_V, { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', untilWave: from });
for (let w = from; w <= 21; w++) {
  while (!(s.wave === w && s.phase === 'build') && s.phase !== 'lost') { if (s.phase === 'build') startWave(s, true); step(s, 1 / CONFIG.sim.tickRate); }
  if (s.phase === 'lost') { console.log(`lost W${s.wave}`); break; }
  const t0 = Date.now();
  const r = finaleRun(s);
  const v = r && finaleView(r);
  const brief = (x) => x && (x.won ? `hält ${x.lives}♥` : `L${x.wave}`);
  console.log(`W${w} ${s.lives}♥ gold ${Math.round(s.gold)} | ohne Bau ${brief(r?.base)} · früh ${brief(r?.early)} · volle Munition ${brief(r?.full)} | ${v?.level} · ${v?.ways?.map((x) => x.text).join(' / ')} (${Date.now() - t0} ms)`);
}
