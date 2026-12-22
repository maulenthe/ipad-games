// Every player action goes through applyAction(state, action) and returns true when it took effect.
import { buy, sell, reroll } from './shop.js';
import { beginWave, toShop, goEndless } from './step.js';
import { take } from './tree.js';
import { placeUnit } from './place.js';
import { grab, drop, flick, corePulse } from './play.js';
import { unlocked } from './state.js';

export function applyAction(state, action) {
  if (state.phase === 'won') return action.type === 'endless' ? goEndless(state) : false;
  if (state.phase === 'wave') {
    switch (action.type) {
      case 'grab': return grab(state, action.id);
      case 'flick': return flick(state, action.x, action.y);
      case 'drop': return drop(state);
      case 'pulse': return corePulse(state);
      default: return false;
    }
  }
  if (state.phase !== 'shop') return false;
  switch (action.type) {
    case 'buy': return buy(state, action.i);
    case 'sell': return sell(state, action.id);
    case 'reroll': return reroll(state);
    case 'tree': return unlocked(state, 'tree') && take(state, action.id);
    // The start of a unit: it is steered towards the point (x, y) (sim/place.js).
    case 'place': return placeUnit(state, action.id, action.x, action.y);
    case 'startWave': beginWave(state); return true;
    default: return false;
  }
}

/** Fresh offers at the starting reroll price (the sim does this itself after every wave). */
export function openShop(state) {
  if (state.phase === 'shop') toShop(state);
}
