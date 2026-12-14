// Measurement (SL-Lead 14.12., SL 1.1 Punkt 5 „kein Knoten wird nie oder immer gewählt“): the player's question at each
// switch – which side? Each map starts from its best plan (tech-pick.mjs, BALANCE.md v0.341.4). Per switch: both sides
// in the same research slot (the plan's own side is swapped; a switch the plan lacks is added at its earliest slot and
// at the end, a Weiche II with the plan's Weiche-I side or with each side). A side wins a map when it is better there.
// Usage: node tests/switch-niche-try.mjs [map,map…|all] [pair,pair…]
// Env SEED=1, DIFF=normal, FX='{"drillYard":{"damage":1.3}}' (try other effects without editing config.js).
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { techAllowed } from '../src/sim/tech.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const TECH = CONFIG.tech.nodes;
for (const [id, fx] of Object.entries(JSON.parse(process.env.FX ?? '{}'))) TECH[id].fx = fx;
const BEST = {
  kohlental: ['ammoEff', 'reserve'], messingkueste: ['depot2', 'doubleShift'], kupferschlucht: ['ammoEff', 'bigCarts'],
  rostfluss: ['bigCarts'], eisenkessel: ['doubleShift', 'ammoEff', 'bigCarts'],
  bergpass: ['ammoEff', 'bigCarts', 'doubleShift', 'depot2', 'reserve'], salzkueste: ['ammoEff', 'bigCarts', 'doubleShift', 'bigHall'],
  vorposten: ['fastCarts', 'ammoEff'], hafenfestung: ['bigCarts', 'doubleShift', 'bigHall', 'assembly'],
  frostsee: ['bigCarts', 'doubleShift', 'ammoEff', 'assembly'], eisgang: ['depot2', 'ammoEff', 'doubleShift'],
  gletscher: ['ammoEff', 'doubleShift', 'farSight', 'reserve', 'bigCarts'], ausgeschoepft: ['ammoEff', 'bigCarts', 'doubleShift', 'assembly'],
  nordlager: ['ammoEff', 'reserve', 'masterwork', 'assembly'], polarnacht: ['ammoEff', 'farSight', 'reserve', 'spareAmmo'],
};
const PAIRS = ['assembly', 'fastCarts', 'hardCore', 'workshop', 'bigHall', 'spareAmmo'];
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null;
const pairs = process.argv[3]?.split(',') ?? PAIRS;
const seed = Number(process.env.SEED ?? 1);
const difficulty = process.env.DIFF ?? 'normal';

const run = (orders, opts, plan) => {
  const s = playBot(orders, { ...opts, seed, difficulty, plan });
  const ready = s.stats.towerTime ? s.stats.readyTime / s.stats.towerTime : 0;
  return { won: s.phase === 'won', v: s.phase === 'won' ? 100 + s.lives : s.wave, ready };
};
const better = (a, b) => a.v > b.v || (a.v === b.v && a.ready > b.ready + 0.01);
const cell = (r) => (r ? `${r.won ? `${r.v - 100}♥` : `L${r.v}`}` : '✗');

/** [plan with side a, the same plan with side b] for each slot to try. */
function slots(plan, a) {
  const b = TECH[a].pair;
  const i = plan.findIndex((n) => n === a || n === b);
  if (i >= 0) return [[plan.map((n, k) => (k === i ? a : n)), plan.map((n, k) => (k === i ? b : n))]];
  const req = TECH[a].requires;
  const bases = !TECH[a].anyOf || req.some((r) => plan.includes(r)) ? [plan] : req.flatMap((r) => [[r, ...plan], [...plan, r]]);
  const out = [];
  for (const p of bases) {
    const at = Math.max(0, ...req.map((r) => p.indexOf(r) + 1));
    for (const k of new Set([at, p.length])) out.push([[...p.slice(0, k), a, ...p.slice(k)], [...p.slice(0, k), b, ...p.slice(k)]]);
  }
  return out;
}

const seen = new Set();
const tally = Object.fromEntries(pairs.flatMap((a) => [a, TECH[a].pair]).map((n) => [n, []]));
for (const [map, , orders, opts] of ROWS) {
  if (seen.has(map) || (only && !only.includes(map))) continue;
  seen.add(map);
  const s0 = createState(seed, map, difficulty, opts.rules ?? 'classic');
  const cells = [];
  for (const a of pairs) {
    const b = TECH[a].pair;
    if (!techAllowed(s0, a)) continue;
    let ra = null;
    let rb = null;
    for (const [pa, pb] of slots(BEST[map], a)) {
      let x = null;
      let y = null;
      try { x = run(orders, opts, pa); } catch { /* the order breaks a requirement */ }
      try { y = run(orders, opts, pb); } catch { /* idem */ }
      if (x && (!ra || better(x, ra))) ra = x;
      if (y && (!rb || better(y, rb))) rb = y;
    }
    if (ra && (!rb || better(ra, rb))) tally[a].push(map);
    else if (rb && (!ra || better(rb, ra))) tally[b].push(map);
    cells.push(`${a} ${cell(ra)} / ${b} ${cell(rb)}`);
  }
  console.log(`${map.padEnd(15)} ${cells.join(' · ') || 'keine Weiche'}`);
}
for (const [id, maps] of Object.entries(tally)) console.log(`${id.padEnd(10)} besser auf ${maps.length}: ${maps.join(' ')}`);
