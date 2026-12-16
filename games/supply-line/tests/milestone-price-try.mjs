// Balance tool (Balance 16.12., „Endlos: Gold ist nicht die Grenze“): endless wave the growing Eisenkessel bot reaches
// when it always takes one milestone first. Env WB='{"extraction":0.8}' sets the effects of Kriegsanleihe,
// LS='{"buildTime":1.5,"extraction":0.8}' those of Lange Schicht.
// Env SEED (default 1). Usage: node tests/milestone-price-try.mjs [id,id…] [map=eisenkessel] [maxWave=80]
import { CONFIG } from '../src/config.js';
import { playBot, pickMilestone } from './helpers.js';
import { SUPPLY_ROWS } from './supply-margins.mjs';

const P = CONFIG.milestones.pool;
if (process.env.WB) P.warBonds.effects = JSON.parse(process.env.WB);
if (process.env.LS) P.longShift.effects = JSON.parse(process.env.LS);
const ids = process.argv[2]?.split(',') ?? Object.keys(P);
const map = process.argv[3] ?? 'eisenkessel';
const max = Number(process.argv[4] ?? 80);
const [, orders, opts] = SUPPLY_ROWS.find((r) => r[0] === map);
const DEEP = ['output', 'haulage', 'gunnery'];
for (const id of ids) {
  const t0 = Date.now();
  const s = playBot(orders, { ...opts, seed: Number(process.env.SEED ?? 1), endless: true, grow: true, deep: DEEP, untilWave: max, maxSeconds: 6 * 3600,
    milestone: pickMilestone([id, ...Object.keys(P).filter((k) => k !== id)]) });
  console.log(`${map} ${id.padEnd(14)} ${s.phase === 'lost' ? 'L' : ''}${s.wave} (${s.milestones.join(', ')}) ${Math.round((Date.now() - t0) / 1000)} s`);
}
