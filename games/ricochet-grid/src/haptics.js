// Haptics: one function for every short buzz. Today it uses navigator.vibrate where a browser has it (not Safari);
// a later app shell can answer through `webkit.messageHandlers.haptic` and play real iOS haptics by kind.
import { CONFIG } from './config.js';

const H = CONFIG.haptics;

/** Returns buzz(kind, t) – t in seconds (default: now). Unknown kinds and buzzes closer than `gap` do nothing. */
export function createBuzz({ nav = globalThis.navigator, shell = () => globalThis.webkit?.messageHandlers?.haptic } = {}) {
  let last = -Infinity;
  return function buzz(kind, t = performance.now() / 1000) {
    const pattern = H.kinds[kind];
    if (pattern === undefined || t - last < H.gap) return false;
    last = t;
    try {
      const bridge = shell();
      if (bridge) { bridge.postMessage(kind); return true; }
      if (nav && typeof nav.vibrate === 'function') { nav.vibrate(pattern); return true; }
    } catch { /* no haptics here */ }
    return false;
  };
}
