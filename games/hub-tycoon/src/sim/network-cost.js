import { CONFIG } from '../config.js';

// Growing a new airline brings extra coordination costs; campaigns keep their own balance.
export function weeklySlotFee(state) {
  const e = CONFIG.economy;
  const extra = state.progress?.gated ? Math.max(0, state.routes.length - e.networkFreeRoutes) * e.networkSlotStep : 0;
  return e.slotFeePerWeek + extra;
}
