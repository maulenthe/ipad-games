// Measuring tool (SL-Lead 16.12., BACKLOG-Idee „Ein Plan mit Preis“: „Zwei Wege zuerst auf einer Karte mit Boss am
// Boden messen“): does a cheaper gold plan leave gold for later that counts? From the bot state before wave W:
//   full    – today's gold as upgrades (best finale path, sim/trial.js goldPlanState), then no builds to the end;
//   cheap k – only the first k upgrades of that plan (the cheapest k that wins the march);
//   later   – cheap k now, the rest of the gold (plus the gold of the next waves) as a new plan `delay` waves later.
// A two-way line only makes sense when cheap or later ends better than full, or full holds with gold that a later
// plan would use better. Usage: node games/supply-line/tests/twoways-try.mjs [map=vorposten] [waves=17,19,21] [delay=2]
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { LINK_V } from './bots-vor.js';
import { EAST_N } from './bots-nord.js';
import { BRIDGE_E } from './bots-eis.js';
import { goldPlanState } from '../src/sim/trial.js';
import { marchStart, marchStep, marchResult, marchBetter } from '../src/sim/finale.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';

const mapId = process.argv[2] ?? 'vorposten';
const waves = (process.argv[3] ?? '17,18,19,20').split(',').map(Number);
const delay = +(process.argv[4] ?? 2);
const [bot, extra] = { vorposten: [LINK_V, { spend: 'mixed' }], nordlager: [EAST_N, { spend: true, retire: true, tierCap: 2 }],
  eisgang: [BRIDGE_E, { spend: true }] }[mapId];
const copy = (x) => JSON.parse(JSON.stringify(x));

const march = (s, from) => { const j = marchStart(s, from); while (!marchStep(j, 5000)); return marchResult(from, j); };
const end = (x) => (!x ? 'tick cap' : x.won ? (x.lives ? `−${x.lives}♥` : 'hält') : `L${x.wave}`);
/** The best finale plan of `s` ({ ups, cost, res }) over CONFIG.finale.paths, or null. */
function bestPlan(s, from) {
  let best = null;
  for (const path of CONFIG.finale.paths) {
    const p = goldPlanState(s, 'focus', path);
    if (!p) continue;
    const res = march(p.s, from);
    if (!best || marchBetter(best.res, res)) best = { ups: p.ups, cost: p.cost, res };
  }
  return best;
}
/** `s` with the first k upgrades applied (copy), and their cost. */
function prefix(s, ups, k) {
  const c = copy(s);
  const g0 = c.gold;
  for (const u of ups.slice(0, k)) applyAction(c, { type: 'upgradeTower', id: u.id, path: u.path });
  return { s: c, cost: Math.round(g0 - c.gold) };
}
/** Plays `s` (copy) without builds to the build phase of wave w (or the end). */
function waitTo(s, w) {
  while (!(s.wave === w && s.phase === 'build') && s.phase !== 'lost' && s.phase !== 'won') {
    if (s.phase === 'build') startWave(s, true);
    step(s, 1 / CONFIG.sim.tickRate);
  }
  return s;
}

// the bot builds up to the first wave (like vor-finale-try.mjs: a player who saves from there), then no more builds
const live = playBot(bot, { mapId, rules: 'campaign', ...extra, untilWave: waves[0] });
for (const w of waves) {
  const s = copy(waitTo(live, w));
  if (s.phase !== 'build') { console.log(`W${w}: ${s.phase}`); break; }
  const base = march(s, s);
  const full = bestPlan(s, s);
  if (!full) { console.log(`W${w} gold ${Math.round(s.gold)}: no plan · base ${end(base)}`); continue; }
  const rows = [];
  let cheap = null;
  for (let k = 1; k < full.ups.length; k++) {
    const p = prefix(s, full.ups, k);
    const res = march(p.s, s);
    rows.push(`${k}:${p.cost}→${end(res)}`);
    if (!cheap && res?.won) cheap = { k, ...p, res };
  }
  let later = '-';
  if (cheap) {
    const t = waitTo(copy(cheap.s), w + delay);
    if (t.phase === 'build') {
      const lp = bestPlan(t, s);
      later = lp ? `W${w + delay} +${lp.ups.length} (${lp.cost} of ${Math.round(t.gold)}) → ${end(lp.res)}` : `W${w + delay} no plan → ${end(march(t, s))}`;
    } else later = `ends ${t.phase} W${t.wave}`;
  }
  console.log(`W${w} ${s.lives}♥ gold ${Math.round(s.gold)} | base ${end(base)} | full ${full.ups.length} ups ${full.cost} → ${end(full.res)}`
    + ` | cheap ${cheap ? `${cheap.k} ups ${cheap.cost} → ${end(cheap.res)}, left ${Math.round(cheap.s.gold)}` : 'none'} | later ${later}`);
  console.log(`   prefixes ${rows.join(' ')}`);
}
