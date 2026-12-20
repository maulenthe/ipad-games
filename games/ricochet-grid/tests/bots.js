// Bots for balance tests. A bot is a function (state) => void that acts in the workshop through applyAction.
import { applyAction, openShop } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { random } from '../src/engine/rng.js';
import { canBuy, owned, rerollCost } from '../src/sim/shop.js';

export const passive = () => {};

/** Buys whatever a coin says, never plans. Uses its own RNG stream so the game seed stays untouched. */
export function randomBot(seed = 7) {
  const own = { rng: seed };
  return (state) => {
    for (let n = 0; n < 6; n++) {
      const i = Math.floor(random(own) * (CONFIG.shop.offers + 1));
      if (i === CONFIG.shop.offers) { if (random(own) < 0.3) applyAction(state, { type: 'reroll' }); } else applyAction(state, { type: 'buy', i });
    }
  };
}

/**
 * A sensible player: fighters first (a second path beats a stronger unit while enemies fall to one hit),
 * then parts for the units it owns; helpers (anchor, collector) only on a board that can fight;
 * spare light goes into rerolls to find parts.
 */
export function goodBot(prefer = ['orbiter', 'weaver', 'hunter', 'gunner', 'shuttle', 'pulsar', 'runner', 'splitter', 'tracer', 'lancer', 'anchor', 'collector']) {
  const helper = (t) => t === 'anchor' || t === 'collector';
  return (state) => {
    for (let n = 0; n < 30; n++) {
      const open = state.shop.offers.map((o, i) => ({ o, i })).filter(({ i }) => canBuy(state, i));
      const fresh = open.filter(({ o }) => !owned(state, o.type) && !(helper(o.type) && state.units.length < 5))
        .sort((a, b) => prefer.indexOf(a.o.type) - prefer.indexOf(b.o.type));
      // Parts for the strongest fighters first.
      const parts = open.filter(({ o }) => owned(state, o.type)).sort((a, b) => prefer.indexOf(a.o.type) - prefer.indexOf(b.o.type));
      const pick = fresh[0] ?? parts[0];
      if (pick) applyAction(state, { type: 'buy', i: pick.i });
      else if (state.light >= rerollCost(state) + 16) applyAction(state, { type: 'reroll' });
      else break;
    }
  };
}

/** Plays a whole run. Returns { won, wave, hp, light, hpByWave }. */
export function playRun(seed, bot, { maxTicks = 60 * 240 } = {}) {
  const state = createState(seed);
  const hpByWave = [];
  while (state.phase === 'shop') {
    bot(state);
    applyAction(state, { type: 'startWave' });
    let guard = 0;
    while (state.phase === 'wave' && guard++ < maxTicks) step(state);
    if (state.phase === 'wave') throw new Error(`Welle ${state.wave} endet nicht`);
    hpByWave.push(state.core.hp);
    if (state.phase === 'shop') openShop(state);
  }
  return { won: state.phase === 'won', wave: state.wave, hp: state.core.hp, light: state.light, hpByWave, state };
}
