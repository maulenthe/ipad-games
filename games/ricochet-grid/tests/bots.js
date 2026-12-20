// Bots for balance tests. A bot is a function (state) => void that acts in the workshop through applyAction.
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { createState, slotCount } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { random } from '../src/engine/rng.js';
import { canBuy, owned, rerollCost } from '../src/sim/shop.js';
import { canUpgrade, nodeCost } from '../src/sim/tree.js';

export const passive = () => {};

/** Buys whatever a coin says, never plans. Uses its own RNG stream so the game seed stays untouched. */
export function randomBot(seed = 7) {
  const own = { rng: seed };
  return (state) => {
    while (state.phase === 'level') applyAction(state, { type: 'pick', i: Math.floor(random(own) * 3) });
    for (let n = 0; n < 6; n++) {
      const i = Math.floor(random(own) * (CONFIG.shop.offers + 1));
      if (i === CONFIG.shop.offers) { if (random(own) < 0.3) applyAction(state, { type: 'reroll' }); } else applyAction(state, { type: 'buy', i });
    }
  };
}

/**
 * A sensible player: fighters first (a second path beats a stronger unit while enemies fall to one hit),
 * then parts for the units it owns; helpers (anchor, collector) only on a board that can fight;
 * modules that fit its board; spare light goes into rerolls to find parts.
 */
export function goodBot(prefer = ['orbiter', 'weaver', 'hunter', 'gunner', 'shuttle', 'pulsar', 'runner', 'splitter', 'tracer', 'lancer', 'anchor', 'collector']) {
  const helper = (t) => t === 'anchor' || t === 'collector';
  const perks = ['dmg', 'speed', 'hull', 'rate', 'heal', 'burn', 'reach', 'cap', 'cash'];
  const tree = ['schaden', 'tempo', 'deckel', 'huelle', 'takt', 'prall', 'umlauf', 'schild', 'kaliber', 'satz', 'sold', 'sog', 'dornen', 'glut',
    'rabatt', 'guss', 'suche', 'lese', 'wurf', 'einsatz', 'fuenf'];
  return (state) => {
    while (state.phase === 'level') {
      const want = state.core.hp < 0.5 * state.core.maxHp && state.cards.includes('heal') ? 'heal' : perks.find(id => state.cards.includes(id));
      applyAction(state, { type: 'pick', i: state.cards.indexOf(want) });
    }
    const tags = () => new Set(state.units.flatMap(u => CONFIG.units[u.type].tags));
    const slots = slotCount(state); // the board is "standing" two slots before it is full, "full" one slot before
    for (let n = 0; n < 30; n++) {
      const open = state.shop.offers.map((o, i) => ({ o, i })).filter(({ i }) => canBuy(state, i));
      const units = open.filter(({ o }) => o.kind === 'unit');
      const fresh = units.filter(({ o }) => !owned(state, o.type) && !(helper(o.type) && state.units.length < slots - 1))
        .sort((a, b) => prefer.indexOf(a.o.type) - prefer.indexOf(b.o.type));
      const parts = units.filter(({ o }) => owned(state, o.type)).sort((a, b) => prefer.indexOf(a.o.type) - prefer.indexOf(b.o.type));
      // A module is worth it when the board is standing and the module has a keyword of the board (or none: pure power).
      const have = tags();
      // It never takes a module that costs a large part of the core or an offer of the shop.
      const mods = open.filter(({ o }) => o.kind === 'mod' && state.units.length >= slots - 2 && o.type !== 'loan' && o.type !== 'stock'
        && !((CONFIG.modules[o.type].fx.coreHp || 0) < -12) && !((CONFIG.modules[o.type].fx.offers || 0) < 0)
        && (CONFIG.modules[o.type].tags.length === 0 || CONFIG.modules[o.type].tags.some(t => have.has(t) || t === 'kern' || t === 'licht')));
      const pick = fresh[0] ?? parts[0] ?? mods[0];
      // The tree takes what is left on a full board: power first, then interest (cheap nodes first).
      const node = state.units.length >= slots - 1 && !pick && tree.find(id => canUpgrade(state, id) && state.light - nodeCost(state, id) >= 10);
      if (pick) applyAction(state, { type: 'buy', i: pick.i });
      else if (node) applyAction(state, { type: 'tree', id: node });
      else if (state.light >= rerollCost(state) + 16) applyAction(state, { type: 'reroll' });
      else break;
    }
  };
}

/** Plays a whole run (options: core, danger, archive). Returns { won, wave, hp, light, hpByWave }. */
export function playRun(seed, bot, { maxTicks = 60 * 240, core = 'prisma', danger = 0, archive = {} } = {}) {
  const state = createState(seed, { core, danger, archive });
  const hpByWave = [];
  while (state.phase === 'shop' || state.phase === 'level') {
    bot(state);
    while (state.phase === 'level') applyAction(state, { type: 'pick', i: 0 });
    applyAction(state, { type: 'startWave' });
    let guard = 0;
    while (state.phase === 'wave' && guard++ < maxTicks) step(state);
    if (state.phase === 'wave') throw new Error(`Welle ${state.wave} endet nicht`);
    hpByWave.push(state.core.hp);
  }
  return { won: state.phase === 'won', wave: state.wave, hp: state.core.hp, light: state.light, hpByWave, state };
}
