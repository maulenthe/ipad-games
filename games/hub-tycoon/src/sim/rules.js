// The hard rules of a game (Gesellschafter 20.12.: „alles zu leicht“): ticket level, lease rate, reward share, demand swings.
// Every chapter of the career names its `rules`. The free game keeps the open economy until it has its own
// balance (measured 20.12.: with these rules a lazy airline grows rich there and the leasing bot goes bankrupt).
import { CONFIG } from '../config.js';

export function rulesFor(state) {
  return CONFIG.scenarios[state?.mode]?.rules ?? null;
}
