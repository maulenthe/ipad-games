// Measurement (SL-Lead 14.12., SL 1.1 Punkt 5 „kein Knoten wird nie oder immer gewählt“): each main bot plays once
// without a Weiche and once per side of every Weiche. The bot researches its own nodes first; the Weiche comes as soon
// as the FP are there beyond what its own nodes still need. Prints ♥ (L = lost at wave) and the wave of the Weiche.
// Usage: node tests/switch-use.mjs [map,map…] [node,node…]
import { applyAction } from '../src/sim/actions.js';
import { techAllowed, techCost, hasTech } from '../src/sim/tech.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null;
// Weiche II needs one side of Weiche I: the run takes the first side of that branch first.
const PLANS = (process.argv[3]?.split(',') ?? ['assembly', 'labWing', 'fastCarts', 'bigCarts', 'hardCore', 'farSight',
  'workshop', 'piecework', 'bigHall', 'farReach', 'spareAmmo', 'drillYard']).map((id) => ({
  id, nodes: { workshop: ['labWing'], piecework: ['labWing'], bigHall: ['fastCarts'], farReach: ['fastCarts'], spareAmmo: ['farSight'], drillYard: ['farSight'] }[id]?.concat(id) ?? [id],
}));
const cell = (s) => (s.phase === 'won' ? `${s.lives}` : `L${s.wave}`);

export function withSwitches(orders, nodes, prev) {
  const own = orders.filter((o) => o[0] === 'research').map((o) => o[1]);
  const at = {};
  return { at, each: (s) => {
    prev?.(s);
    const left = process.env.FIRST ? 0 : own.filter((id) => techAllowed(s, id) && !hasTech(s, id)).reduce((a, id) => a + techCost(s, id), 0);
    for (const id of nodes) {
      if (hasTech(s, id) || !techAllowed(s, id)) continue;
      if (s.fp - left < techCost(s, id)) return;
      if (applyAction(s, { type: 'research', node: id }).ok) at[id] = s.wave;
      return;
    }
  } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const seen = new Set();
  for (const [map, label, orders, opts] of ROWS) {
    if (seen.has(map) || (only && !only.includes(map))) continue;
    seen.add(map);
    const out = [`${map.padEnd(14)} ohne ${cell(playBot(orders, opts)).padStart(3)}`];
    for (const p of PLANS) {
      const w = withSwitches(orders, p.nodes, opts.each);
      let r;
      try { r = cell(playBot(orders, { ...opts, each: w.each })); } catch (e) { r = 'E'; }
      out.push(`${p.id.slice(0, 7)} ${r.padStart(3)}@${w.at[p.id] ?? '-'}`);
    }
    console.log(out.join(' | '));
  }
}
