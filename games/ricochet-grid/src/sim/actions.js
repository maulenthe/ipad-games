// Every player action goes through applyAction(state, action) and returns true when it took effect.
import { CONFIG } from '../config.js';
import { buy, sell, reroll, toggleLock, rollShop } from './shop.js';
import { beginWave } from './step.js';

export function applyAction(state, action) {
  if (state.phase !== 'shop') return false;
  switch (action.type) {
    case 'buy': return buy(state, action.i);
    case 'sell': return sell(state, action.id);
    case 'reroll': return reroll(state);
    case 'lock': return toggleLock(state, action.i);
    case 'startWave': beginWave(state); return true;
    default: return false;
  }
}

/** Called when the workshop opens after a wave: fresh offers, reroll price back to the start. */
export function openShop(state) {
  state.shop.rerolls = 0;
  rollShop(state);
}
export { CONFIG };
