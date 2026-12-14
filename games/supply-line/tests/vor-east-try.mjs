// Balance tool (SL-Lead 15.12., Kurs 2 „Karten länger und tiefer“, BACKLOG idea „Vorposten: Flammen-Weg mit Reserve“):
// the networks kept apart (SPLIT_F) had no answer at the Vorposten – crossbows only against armour – and broke first at
// every harder late wave. Rows: linked, split with flamers (west only / west + east), idle from W16, lean, passive.
// Usage: node tests/vor-east-try.mjs   Env OIL='[22,13,2,2]' (east oil, '' = none)  LATEHP=…  LATE='[…]'  SEEDS=1,2
import { CONFIG } from '../src/config.js';
import { playBot, run } from './helpers.js';
import { LINK_V, SPLIT_F, SPLIT_FE, LEAN_V, PASSIVE_V } from './bots-vor.js';

const map = CONFIG.maps.vorposten;
const c = map.campaign;
if (process.env.OIL !== undefined) map.resources.oil = [map.resources.oil[0], ...(process.env.OIL ? [JSON.parse(process.env.OIL)] : [])];
if (process.env.LATE) {
  const { longer } = await import('../src/latewaves.js');
  const base = c.waves.slice(0, c.waves.length - c.late.length - 1);
  c.waves = longer([...base, c.waves.at(-1)], JSON.parse(process.env.LATE));
  c.late = JSON.parse(process.env.LATE);
  c.hpRamp = [c.hpRamp[0], c.waves.length, c.hpRamp[2]];
}
if (process.env.LATEHP) c.hpRamp = [c.hpRamp[0], c.hpRamp[1], (c.lateHp = Number(process.env.LATEHP))];
const end = (s) => (s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`);
const g = (s) => `${Math.round(s.gold)}g`;
for (const seed of (process.env.SEEDS ?? '1').split(',').map(Number)) {
  const o = { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', seed };
  const link = playBot(LINK_V, o);
  const fire = playBot(SPLIT_F, o);
  const fireE = playBot(SPLIT_FE, o);
  const fireG = playBot(SPLIT_FE, { ...o, grow: true });
  const lean = playBot(LEAN_V, o);
  const passive = playBot(PASSIVE_V, { mapId: 'vorposten', rules: 'campaign', seed });
  const easy = playBot(SPLIT_FE, { ...o, difficulty: 'easy' });
  const from = c.waves.length - 6;
  const idle = playBot(LINK_V, { ...o, untilWave: from });
  const at = `${idle.lives}♥`;
  for (let t = 0; t < 7200 && idle.phase !== 'won' && idle.phase !== 'lost'; t += 5) run(idle, 5);
  const pumps = fireE.buildings.filter((b) => b.type === 'pump').length;
  const fl = fireE.buildings.filter((b) => b.type === 'flamer').length;
  console.log(`seed ${seed} W${c.waves.length} · link ${end(link)} ${g(link)} ${(link.time / 60).toFixed(0)} min · flamers W ${end(fire)} ${g(fire)} · W+E ${end(fireE)} ${g(fireE)} (grow ${end(fireG)}) ${(fireE.time / 60).toFixed(0)} min (${pumps} pumps, ${fl} flamers) · easy W+E ${end(easy)} · lean ${end(lean)} · passive ${end(passive)} · idle link from W${from} (${at}) ${end(idle)}`);
}
