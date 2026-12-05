// Balance tool (Endlos II, SLC-017/019): endless wave reached by the main bot on a map – without Endlos II (Meisterstück
// shut, no floor), with the floor only, with floor + Meisterstück, and with the milestones too (bot policy CHAIN_FIRST).
// Usage: node tests/endless-margins.mjs [map,map…] [maxWave=60] [grow]
// grow (05.12.): only two columns, both with the growing endless bot (tests/grow.js: surplus gold goes into more towers
// and chain) – old endless vs. full Endlos II. This is the proof for „a good player gets 10–15 waves further“.
import { CONFIG } from '../src/config.js';
import { playBot, CHAIN_FIRST } from './helpers.js';
import { SUPPLY_ROWS } from './supply-margins.mjs';

const only = process.argv[2]?.split(',');
const max = Number(process.argv[3] ?? 60);
const growMode = process.argv[4] === 'grow';
const M = CONFIG.upgrades.master;
const DEEP = (process.env.DEEP ?? 'output,haulage,gunnery').split(','); // SLC-018: repeatable nodes the bot buys
// Experiments: DMG=2.5 sets the damage factor of every Meisterstück (tier 4 of every path).
if (process.env.DMG) {
  for (const d of Object.values(CONFIG.buildings)) {
    for (const p of d.paths ?? []) for (const t of p.tiers) if (t.master) for (const k of ['damage', 'burnDps', 'acidDps']) t.mul[k] = Number(process.env.DMG);
  }
}
const run = (orders, opts) => {
  const s = playBot(orders, { ...opts, endless: true, untilWave: max, maxSeconds: 4 * 3600 });
  return s.phase === 'lost' ? s.wave : `${s.wave}+`;
};
for (const [map, orders, opts] of SUPPLY_ROWS) {
  if (only && !only.includes(map)) continue;
  if (growMode) { growRow(map, orders, opts); continue; }
  const after = M.afterWave;
  M.afterWave = 9999;
  const floor = CONFIG.waves.endlessFloor.growth;
  CONFIG.waves.endlessFloor.growth = -1; // (1 + −1)^(k − 1) = 0 from k = 2: practically no floor
  const old = run(orders, opts);
  CONFIG.waves.endlessFloor.growth = floor;
  const floored = run(orders, opts);
  M.afterWave = after;
  const master = run(orders, opts);
  const miles = run(orders, { ...opts, milestone: CHAIN_FIRST });
  const deep = run(orders, { ...opts, milestone: CHAIN_FIRST, deep: DEEP });
  console.log(`${map.padEnd(14)} alt ${String(old).padStart(4)}  Boden ${String(floored).padStart(4)}  + Meisterstück ${String(master).padStart(4)}  + Meilensteine ${String(miles).padStart(4)}  + Dauerforschung ${String(deep).padStart(4)}`);
}

function growRow(map, orders, opts) {
  const M = CONFIG.upgrades.master;
  const after = M.afterWave;
  const floor = CONFIG.waves.endlessFloor.growth;
  M.afterWave = 9999;
  CONFIG.waves.endlessFloor.growth = -1;
  const old = run(orders, { ...opts, grow: true });
  M.afterWave = after;
  CONFIG.waves.endlessFloor.growth = floor;
  const full = run(orders, { ...opts, grow: true, milestone: CHAIN_FIRST, deep: DEEP });
  const n = (v) => parseInt(v, 10);
  console.log(`${map.padEnd(14)} Wachstum alt ${String(old).padStart(4)}  Wachstum + Endlos II ${String(full).padStart(4)}  (${n(full) - n(old) >= 0 ? '+' : ''}${n(full) - n(old)})`);
}
