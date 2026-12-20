// Bots for balance tests. A bot is a function (state) => void that acts in the workshop through applyAction.
import { applyAction, openShop } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { random } from '../src/engine/rng.js';
import { canBuy, mergeTarget, rerollCost } from '../src/sim/shop.js';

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
 * A sensible player: merges first, then fills the slots with a mix, rerolls with spare light to find twins.
 * `prefer` orders the unit types for free slots.
 */
export function goodBot(prefer = ['orbiter', 'shuttle', 'gunner', 'pulsar', 'tracer', 'splitter', 'runner']) {
  return (state) => {
    for (let n = 0; n < 24; n++) {
      const count = (t) => state.units.filter(u => u.type === t).length;
      const open = state.shop.offers.map((o, i) => ({ o, i })).filter(({ i }) => canBuy(state, i));
      if (open.length) {
        // Bodies first: early enemies fall to one hit, so a second path beats a stronger unit.
        const merge = state.units.length >= 4 && open.find(({ o }) => mergeTarget(state, o.type));
        open.sort((a, b) => (count(a.o.type) - count(b.o.type)) || (prefer.indexOf(a.o.type) - prefer.indexOf(b.o.type)));
        applyAction(state, { type: 'buy', i: (merge || open[0]).i });
      } else if (state.light >= rerollCost(state) + 14) applyAction(state, { type: 'reroll' });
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
