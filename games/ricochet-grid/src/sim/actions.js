// Every player action goes through applyAction(state, action) and returns true when it took effect.
import { buy, sell, sellModule, reroll, toggleLock } from './shop.js';
import { beginWave, pick, toShop, goEndless } from './step.js';
import { upgrade } from './tree.js';
import { placeUnit, placeBand } from './place.js';
import { grab, drop, flick, corePulse } from './play.js';
import { unlocked } from './state.js';

export function applyAction(state, action) {
  if (state.phase === 'level') return action.type === 'pick' ? pick(state, action.i) : false;
  if (state.phase === 'won') return action.type === 'endless' ? goEndless(state) : false;
  if (state.phase === 'wave') {
    switch (action.type) {
      case 'grab': return grab(state, action.id);
      case 'flick': return flick(state, action.a);
      case 'drop': return drop(state);
      case 'pulse': return corePulse(state);
      default: return false;
    }
  }
  if (state.phase !== 'shop') return false;
  switch (action.type) {
    case 'buy': return buy(state, action.i);
    case 'sell': return sell(state, action.id);
    case 'sellModule': return sellModule(state, action.i);
    case 'reroll': return reroll(state);
    case 'lock': return toggleLock(state, action.i);
    // Wager: more enemies in the next wave for more light from it.
    case 'wager': if (!unlocked(state, 'wager')) return false; state.wager = !!action.on; return true;
    case 'tree': return unlocked(state, 'tree') && (action.id !== 'bande' || unlocked(state, 'bands')) && upgrade(state, action.id);
    // Aim of a unit (every unit, from the first wave) · Leitstand: its start point · mirror walls: place and angle.
    case 'place': return placeUnit(state, action.id, action.x, action.y, action.a);
    case 'band': return placeBand(state, action.i, action.x, action.y, action.a);
    case 'startWave': beginWave(state); return true;
    default: return false;
  }
}

/** Fresh offers at the starting reroll price (the sim does this itself after every wave). */
export function openShop(state) {
  if (state.phase === 'shop') toShop(state);
}
