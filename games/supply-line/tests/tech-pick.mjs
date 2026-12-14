// Measurement (SL-Lead 14.12., SL 1.1 Punkt 5 „kein Knoten wird nie oder immer gewählt“): a bot that picks its own
// research. The main bot of each map keeps its build list and the research that unlocks its buildings; every other node
// comes from a plan that this tool searches greedily: try each open node at the end of the plan, keep the one with the best
// result (won ♥, else wave reached; tie: share of tower time with ammo +1 point), stop when nothing improves. Then try the
// other side of each switch in the plan and drop every node the result does not need („Plan:“).
// Usage: node tests/tech-pick.mjs [map,map…]   Env SEED=1, DIFF=normal.
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { techAllowed } from '../src/sim/tech.js';
import { playBot, UNLOCKS } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const TECH = CONFIG.tech.nodes;
const only = process.argv[2]?.split(',');
const seed = Number(process.env.SEED ?? 1);
const difficulty = process.env.DIFF ?? 'normal';

const run = (orders, opts, plan) => {
  const s = playBot(orders, { ...opts, seed, difficulty, plan });
  const ready = s.stats.towerTime ? s.stats.readyTime / s.stats.towerTime : 0;
  return { won: s.phase === 'won', v: s.phase === 'won' ? 100 + s.lives : s.wave, ready, s };
};
const better = (a, b) => a.v > b.v || (a.v === b.v && a.ready > b.ready + 0.01);
const cell = (r) => `${r.won ? `${r.v - 100}♥` : `L${r.v}`} ${Math.round(r.ready * 100)}%`;
const reqsMet = (id, have) => {
  const req = TECH[id].requires ?? [];
  return TECH[id].anyOf ? req.some((r) => have.has(r)) : req.every((r) => have.has(r));
};

const seen = new Set();
for (const [map, label, orders, opts] of ROWS) {
  if (seen.has(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  const s0 = createState(seed, map, difficulty, opts.rules ?? 'classic');
  const listNodes = orders.filter((o) => o[0] === 'research').map((o) => o[1]);
  const fixed = listNodes.filter((id) => UNLOCKS.has(id));
  const pool = Object.keys(TECH).filter((id) => !TECH[id].repeat && !UNLOCKS.has(id) && techAllowed(s0, id));
  const list = run(orders, opts, null);
  const plan = [];
  let best = run(orders, opts, plan);
  const steps = [`Liste ${cell(list)} [${listNodes.filter((id) => !UNLOCKS.has(id)).join(' ')}]`, `ohne ${cell(best)}`];
  for (;;) {
    const have = new Set([...fixed, ...plan]);
    const open = pool.filter((id) => !have.has(id) && !(TECH[id].pair && have.has(TECH[id].pair)) && reqsMet(id, have));
    let pick = null;
    for (const id of open) {
      const r = run(orders, opts, [...plan, id]);
      if (better(r, pick?.r ?? best)) pick = { id, r };
    }
    if (!pick) break;
    plan.push(pick.id);
    best = pick.r;
    steps.push(`+${pick.id} ${cell(best)}`);
  }
  // Polish pass: the other side of each switch in the plan (the greedy step sees one node at a time, a switch can pay off
  // only with the next node), then drop every node the result does not need.
  for (let i = 0; i < plan.length; i++) {
    const other = TECH[plan[i]].pair;
    if (!other || !pool.includes(other)) continue;
    const alt = plan.map((id, k) => (k === i ? other : id));
    const r = run(orders, opts, alt);
    if (better(r, best)) { steps.push(`${plan[i]}→${other} ${cell(r)}`); plan.splice(0, plan.length, ...alt); best = r; }
  }
  for (let i = plan.length - 1; i >= 0; i--) {
    const without = plan.filter((_, k) => k !== i);
    if (without.some((id) => !reqsMet(id, new Set([...fixed, ...without])))) continue;
    const r = run(orders, opts, without);
    if (!better(best, r)) { steps.push(`−${plan[i]} ${cell(r)}`); plan.splice(i, 1); best = r; }
  }
  steps.push(`Plan: ${plan.join(' ') || '–'}`);
  const fp = Math.round(best.s.fp);
  console.log(`${map.padEnd(15)} ${label.padEnd(7)} | ${steps.join(' · ')} | FP frei ${fp} | Angebot ${pool.length}: ${pool.join(' ')}`);
}
