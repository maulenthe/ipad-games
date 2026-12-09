import { CONFIG } from '../config.js';

// Growing a new airline brings extra coordination costs; campaigns keep their own balance.
export function weeklySlotFee(state) {
  const e = CONFIG.economy;
  const extra = state.progress?.gated ? Math.max(0, state.routes.length - e.networkFreeRoutes) * e.networkSlotStep : 0;
  return e.slotFeePerWeek + extra;
}

/** Extra network costs per week (all routes together) when one more route opens; 0 within the free routes. */
export function networkFeeRise(state) {
  const n = state.routes.length;
  const after = (n + 1) * weeklySlotFee({ ...state, routes: { length: n + 1 } });
  return after - n * weeklySlotFee(state) - CONFIG.economy.slotFeePerWeek;
}
