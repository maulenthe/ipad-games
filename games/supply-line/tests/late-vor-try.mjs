// Balance tool (SL-Lead 09.12., Vorposten late waves): try another late list and lateHp on map 9.
// Usage: node tests/late-vor-try.mjs <variant> [hp]   variants below; prints link/split, fixed and grow.
import { CONFIG } from '../src/config.js';
import { longer } from '../src/latewaves.js';
import { playBot } from './helpers.js';
import { LINK_V, SPLIT_F, LEAN_V } from './bots-vor.js';

const V = {
  now: null,
  sab: [null, [['saboteur', 8, 1.6, 4], ['beetle', 4, 1.4, 8]], null, [['sapper', 5, 2, 6], ['shield', 6, 1.2, 8]],
    [['saboteur', 10, 1.4, 4], ['swarm', 24, 0.12, 10]], null, [['sapper', 5, 1.8, 4], ['beetle', 6, 1.1, 6], ['saboteur', 10, 1.4, 10]]],
  sab2: [null, [['saboteur', 12, 1.2, 4], ['beetle', 4, 1.4, 8]], null, [['sapper', 8, 1.6, 6], ['shield', 6, 1.2, 8]],
    [['saboteur', 14, 1.1, 4], ['swarm', 24, 0.12, 10]], [['sapper', 6, 1.6, 4]], [['sapper', 8, 1.5, 4], ['beetle', 6, 1.1, 6], ['saboteur', 14, 1.1, 10]]],
  big: [[['shield', 10, 1, 6]], [['saboteur', 6, 1.8, 4], ['beetle', 8, 1.1, 8]], [['swarm', 40, 0.1, 6]],
    [['sapper', 4, 2, 6], ['shield', 12, 0.9, 8]], [['saboteur', 8, 1.6, 4], ['swarm', 40, 0.1, 10]], [['beetle', 10, 1, 6], ['healer', 4, 2, 8]],
    [['sapper', 4, 2, 4], ['beetle', 10, 1, 6], ['saboteur', 8, 1.6, 10], ['shield', 10, 1, 12]]],
  huge: [[['shield', 16, 0.8, 6]], [['saboteur', 8, 1.6, 4], ['beetle', 12, 0.9, 8]], [['swarm', 60, 0.08, 6]],
    [['sapper', 5, 2, 6], ['shield', 18, 0.7, 8]], [['saboteur', 10, 1.4, 4], ['swarm', 60, 0.08, 10]], [['beetle', 16, 0.8, 6], ['healer', 6, 1.6, 8]],
    [['sapper', 5, 2, 4], ['beetle', 14, 0.8, 6], ['saboteur', 10, 1.4, 10], ['shield', 16, 0.8, 12]]],
  air: [null, [['flyer', 16, 0.35, 6]], null, [['flyer', 20, 0.3, 6], ['saboteur', 6, 1.8, 4]], [['flyer', 24, 0.3, 6]], null,
    [['flyer', 28, 0.3, 6], ['saboteur', 8, 1.6, 10]]],
  air2: [[['flyer', 16, 0.35, 6]], [['flyer', 24, 0.3, 6]], [['flyer', 28, 0.3, 6]], [['flyer', 32, 0.3, 6], ['saboteur', 6, 1.8, 4]], [['flyer', 36, 0.3, 6]], [['flyer', 40, 0.3, 6]],
    [['flyer', 44, 0.3, 6], ['saboteur', 8, 1.6, 10]]],
};
const c = CONFIG.maps.vorposten.campaign;
const [k] = c.hpRamp; // k = index of the old finale = number of waves before it
const v = process.argv[2] ?? 'now';
if (V[v]) c.waves = longer([...c.waves.slice(0, k), c.waves.at(-1)], V[v]);
if (process.argv[3]) c.hpRamp = [k, c.waves.length, +process.argv[3]];
const rows = [['link', LINK_V], ['split', SPLIT_F], ['lean', LEAN_V]];
for (const grow of [false, true]) for (const [label, orders] of rows) {
  const trace = [];
  const s = playBot(orders, { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', grow, cap: label === 'lean' ? { depot: 4 } : null, onWave: (st) => trace.push(st.lives) });
  const res = s.phase === 'won' ? `${s.lives}♥` : `L${s.wave}`;
  console.log(`${v} ${label.padEnd(5)} ${grow ? 'grow ' : 'fixed'} ${res.padStart(4)} ${(s.time / 60).toFixed(0)}min gold ${Math.round(s.gold)} cuts ${s.stats.cuts ?? 0} jams ${s.stats.jams ?? 0} | ${trace.slice(12).join(' ')}`);
}
