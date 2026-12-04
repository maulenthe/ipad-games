// Compact map display: keep the detailed breakdown in the airport panel.
import { CONFIG } from './config.js';

export function queueView(status, capacity) {
  const waiting = Math.max(0, status.waiting || 0);
  return {
    symbols: (status.destinations ?? []).filter(([, count]) => count > 0)
      .slice(0, CONFIG.ui.queueDestinations).map(([id]) => id),
    counts: (status.destinations ?? []).filter(([, count]) => count > 0)
      .slice(0, CONFIG.ui.queueDestinations).map(([, count]) => Math.round(count)),
    fill: capacity > 0 ? Math.min(1, waiting / capacity) : 0,
    full: !!status.full,
  };
}
