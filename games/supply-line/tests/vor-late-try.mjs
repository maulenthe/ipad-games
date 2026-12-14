// Balance tool (SL-Lead 14.12., Kurs 2 „Karten länger und tiefer“, tests/late-idle-all.mjs: on Vorposten the main bot
// calls W16–W22 without one build and still wins with 16 ♥ – the late waves ask nothing, ~2.900 gold lie idle).
// Rows: linked (main), linked + grow (towers for the saved gold), split networks, lean (challenge), easy, idle from W16.
// Usage: node tests/vor-late-try.mjs   Env LATEHP=0.7  LATE='[…]' (JSON list like campaign.late)  SEED=1
import { CONFIG } from '../src/config.js';
import { playBot, run } from './helpers.js';
import { LINK_V, SPLIT_V, SPLIT_F, LEAN_V } from './bots-vor.js';

const c = CONFIG.maps.vorposten.campaign;
if (process.env.LATE) {
  const { longer } = await import('../src/latewaves.js');
  const base = c.waves.slice(0, c.waves.length - c.late.length - 1);
  c.waves = longer([...base, c.waves.at(-1)], JSON.parse(process.env.LATE));
  c.late = JSON.parse(process.env.LATE);
  c.hpRamp = [c.hpRamp[0], c.waves.length, c.hpRamp[2]];
}
if (process.env.LATEHP) c.hpRamp = [c.hpRamp[0], c.hpRamp[1], (c.lateHp = Number(process.env.LATEHP))];
if (process.env.RAMP) c.hpRamp = process.env.RAMP.split(',').map(Number);
const seed = Number(process.env.SEED ?? 1);
const o = { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', seed };
const end = (s) => (s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`);
const g = (s) => `${Math.round(s.gold)}g`;
const link = playBot(LINK_V, o);
const grow = playBot(LINK_V, { ...o, grow: true });
const split = playBot(SPLIT_V, o);
const lean = playBot(LEAN_V, o);
const fire = playBot(SPLIT_F, o);
const fireG = playBot(SPLIT_F, { ...o, grow: true });
const easy = playBot(LINK_V, { ...o, difficulty: 'easy' });
const from = c.waves.length - 6;
const idle = playBot(LINK_V, { ...o, untilWave: from });
const at = `${idle.lives}♥ ${g(idle)}`;
const trace = [];
for (let t = 0, w = idle.wave; t < 7200 && idle.phase !== 'won' && idle.phase !== 'lost'; t += 5) {
  run(idle, 5);
  if (idle.wave !== w) { trace.push(`W${w}:${idle.lives}`); w = idle.wave; }
}
if (idle.phase === 'lost') trace.push(`W${idle.wave}:0`);
console.log(`W${c.waves.length} ramp ${c.hpRamp} · link ${end(link)} ${g(link)} ${(link.time / 60).toFixed(0)} min · grow ${end(grow)} ${g(grow)} · split ${end(split)} · flamers ${end(fire)} ${g(fire)} (grow ${end(fireG)}) · lean ${end(lean)} · easy ${end(easy)} ${(easy.time / 60).toFixed(0)} min · idle from W${from} (${at}) ${end(idle)} ${g(idle)} [${trace.join(' ')}]`);
