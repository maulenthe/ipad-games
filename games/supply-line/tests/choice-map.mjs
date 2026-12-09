// Balance tool (CEO 07.12., Ernte Tag 2 „Keine Welle ohne Wahl“): per map and wave (Normal, main bot of
// lesson-margins.mjs) – does the wave ask for an answer, and how much gold lies idle when it is called?
// For every wave from `from` on the tool takes the state right after the previous wave (before the bot builds for it)
// and plays the wave on copies: once with nothing new, once per answer – one new tower of each kind whose ammo the
// network already makes (on the spot the preview would pick, sim/trial.js), and the gold plan (upgrades the bot's
// gold at the call pays). Wahl = the best answer saves ≥ CHOICE_LIVES ♥ compared with nothing new.
// Gold = gold the real bot had when the wave started (its spend rule only upgrades once the list is done).
// Usage: node tests/choice-map.mjs [map,map…] [from=6]
import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { def } from '../src/sim/network.js';
import { getMap } from '../src/sim/map.js';
import { waveGroups } from '../src/sim/waves.js';
import { trialSpot, goldPlanState } from '../src/sim/trial.js';
import { playBot, DT } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

export const CHOICE_LIVES = 3;
const clone = (s) => JSON.parse(JSON.stringify(s));

/**
 * Plays the next wave from state s when nobody acts (s is changed): the build countdown runs out, the wave plays.
 * { lost: lives the wave costs, gold: gold at the call }.
 */
export function playNext(s) {
  const lives = s.lives;
  for (let i = 0; i < 20000 && s.phase === 'build'; i++) step(s, DT);
  const gold = Math.floor(s.gold);
  for (let i = 0; i < 40000 && s.phase === 'wave'; i++) step(s, DT);
  return { lost: s.phase === 'lost' ? lives : lives - Math.max(0, s.lives), gold };
}

/** Goods some building of the network makes now. */
function made(s) {
  const out = new Set();
  for (const b of s.buildings) for (const g of Object.keys(CONFIG.buildings[b.type].recipe?.out ?? {})) out.add(g);
  return out;
}

/**
 * Answers to try on state s0: [{ label, s }] – copies with one build done (gold restored afterwards). purse: the gold
 * a player has at the call when he builds nothing in this build phase – the gold plan spends it. A new tower may cost
 * more (a player can save for it over a wave or two).
 */
export function answers(s0, purse) {
  const out = [];
  const goods = made(s0);
  // A map with several fronts (Hafenfestung): the new tower may stand at any one of them.
  const routes = getMap(s0.mapId).routes.length > 1 ? getMap(s0.mapId).routes.map((r, i) => i) : [null];
  for (const type of Object.keys(CONFIG.buildings)) {
    const tw = CONFIG.buildings[type].tower;
    if (!tw || (tw.ammo && !goods.has(tw.ammo))) continue;
    for (const route of routes) {
      const s = clone(s0);
      s.gold = 1e9;
      const spot = trialSpot(s, type, route);
      if (!spot || !applyAction(s, { type: 'build', building: type, col: spot.col, row: spot.row }).ok) continue;
      s.gold = s0.gold;
      out.push({ label: type, s });
    }
  }
  const g = clone(s0);
  g.gold = purse;
  const plan = goldPlanState(g);
  if (plan) { plan.s.gold = s0.gold; out.push({ label: `Ausbau×${plan.ups.length}`, s: plan.s }); }
  return out;
}

/** Enemy kinds of a wave with their count: { runner: 22, beetle: 3 }. */
function kinds(s, w) {
  const m = {};
  for (const g of waveGroups(w, s)) m[g.type] = (m[g.type] ?? 0) + g.count;
  return m;
}

/** Measures one map: rows { wave, base, best, saved, choice, gold, lost, enemies }. */
export function measure(map, { from = 6, difficulty = 'normal' } = {}) {
  const [, label, orders, opts] = ROWS.find((r) => r[0] === map);
  const snaps = new Map();
  const goldAt = new Map();
  const livesAt = new Map();
  const end = playBot(orders, {
    ...opts, difficulty,
    onWave: (s) => { snaps.set(s.wave + 1, clone(s)); livesAt.set(s.wave, s.lives); },
    // 09.12.: keep the row's own `each` (Hafenfestung: the bot reads the storm preview) – it was replaced before.
    each: (s) => { opts.each?.(s); if (s.phase === 'build') goldAt.set(s.wave + 1, Math.floor(s.gold)); },
  });
  const rows = [];
  let prevLives = null;
  for (const [w, s0] of snaps) {
    if (w < from || s0.phase !== 'build') continue;
    const { lost: base, gold: purse } = playNext(clone(s0));
    let best = null;
    for (const a of answers(s0, purse)) {
      const { lost } = playNext(a.s);
      if (!best || lost < best.lost) best = { label: a.label, lost };
    }
    const saved = best ? base - best.lost : 0;
    prevLives = livesAt.get(w - 1);
    rows.push({ wave: w, base, best: best?.label ?? '–', saved, choice: saved >= CHOICE_LIVES, gold: goldAt.get(w) ?? null, purse,
      lost: livesAt.has(w) ? prevLives - livesAt.get(w) : null, enemies: kinds(s0, w) });
  }
  return { map, label, rows, end };
}

function main() {
  const only = process.argv[2]?.split(',');
  const from = Number(process.argv[3] ?? 6);
  const seen = new Set();
  for (const [map] of ROWS) {
    if (seen.has(map) || (only && !only.includes(map))) continue;
    seen.add(map);
    const { label, rows, end } = measure(map, { from });
    const result = end.phase === 'won' ? `gewonnen ${end.lives} ♥` : `verloren W${end.wave}`;
    console.log(`\n${map} (${label}, Normal): ${result}, ${(end.time / 60).toFixed(1)} min`);
    console.log(' W | ohne Bau | Kasse | beste Antwort      | Wahl | Gold beim Rufen | Bot ♥ | Gegner');
    for (const r of rows) {
      const foes = Object.entries(r.enemies).map(([t, n]) => `${n} ${t}`).join(', ');
      console.log(`${String(r.wave).padStart(2)} | ${String(-r.base).padStart(6)} ♥ | ${String(r.purse).padStart(5)} | ${`${r.best} +${r.saved}`.padEnd(18)} | ${r.choice ? 'ja ' : 'nein'} | ${String(r.gold ?? '–').padStart(15)} | ${String(r.lost == null ? '–' : -r.lost).padStart(5)} | ${foes}`);
    }
    const late = rows.filter((r) => r.wave >= 9 && r.gold != null);
    const idle = late.length ? Math.max(...late.map((r) => r.gold)) : 0;
    let gap = 0;
    let run = 0;
    for (const r of rows) { run = r.choice ? 0 : run + 1; gap = Math.max(gap, run); }
    console.log(`Wahl-Wellen: ${rows.filter((r) => r.choice).map((r) => r.wave).join(', ') || 'keine'} · längste Lücke ${gap} · Gold ab W9 max ${idle}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
