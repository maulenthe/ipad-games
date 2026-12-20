// Who waits at an airport, and for which route (Gesellschafter 20.12.: „Passagiere am Flughafen lesbar“). Read-only.
import { routeBetween } from './network.js';

/**
 * Waiting travellers of an airport by the route they board next, the largest group first.
 * A line: { next, colorIndex, n, destinations: [{ dest, n }] }. Travellers without a route form one line
 * with next = null and colorIndex = null (a closed route, or a new city that has no route yet).
 */
export function waitingLines(state, cityId) {
  const lines = new Map();
  for (const group of state.airports[cityId]?.waiting ?? []) {
    const route = routeBetween(state, cityId, group.next);
    const key = route ? group.next : '';
    let line = lines.get(key);
    if (!line) lines.set(key, line = { next: route ? group.next : null, colorIndex: route?.colorIndex ?? null, n: 0, destinations: [] });
    line.n += group.n;
    const entry = line.destinations.find(({ dest }) => dest === group.dest);
    if (entry) entry.n += group.n;
    else line.destinations.push({ dest: group.dest, n: group.n });
  }
  for (const line of lines.values()) line.destinations.sort((a, b) => b.n - a.n || a.dest.localeCompare(b.dest));
  return [...lines.values()].sort((a, b) => b.n - a.n || String(a.next).localeCompare(String(b.next)));
}

/** Dots for `n` travellers: one full dot for every `perDot`, and one open dot for a rest below `perDot`. */
export function queueDots(n, perDot) {
  return { full: Math.floor(n / perDot), part: n % perDot > 0 };
}
