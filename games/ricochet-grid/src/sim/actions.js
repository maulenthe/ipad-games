// Every player action goes through applyAction(state, action) and returns true when it took effect.
import { buy, sell, reroll } from './shop.js';
import { beginWave, goEndless } from './step.js';
import { pull } from './core.js';

export function applyAction(state, action) {
  switch (state.phase) {
    case 'won': return action.type === 'endless' && goEndless(state);
    case 'wave': return action.type === 'move' && pull(state, action.x, action.y); // the finger pulls the core
    case 'shop':
      switch (action.type) {
        case 'buy': return buy(state, action.i);
        case 'sell': return sell(state, action.id);
        case 'reroll': return reroll(state);
        case 'startWave': beginWave(state); return true;
      }
  }
  return false;
}
