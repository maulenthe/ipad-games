// Compact map display: keep the detailed breakdown in the airport panel.
import { CONFIG } from './config.js';
import { queueSymbols } from './sim/queue-symbols.js';

export function queueView(status, capacity) {
  const waiting = Math.max(0, status.waiting || 0);
  const blocks = queueSymbols(status.destinations ?? [], CONFIG.ui.queuePassengersPerSymbol, CONFIG.ui.queueDestinations);
  return { ...blocks, fill: capacity > 0 ? Math.min(1, waiting / capacity) : 0, full: !!status.full };
}
