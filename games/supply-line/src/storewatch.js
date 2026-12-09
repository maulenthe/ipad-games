// QA SOFORT 09.12. (Kupferschlucht W12, Arsenal): „Wer auf ein volles Arsenal wartet, wartet umsonst.“ Does a depot
// store fill in this build phase? Watches the stores of the live state since the build phase began and projects
// the fill to the wave (or, while the countdown waits, to the end of a normal build phase). View data, not saved:
// after loading, the count starts anew. No DOM.
import { CONFIG } from './config.js';
import { depotCap, depotGoods } from './sim/logistics.js';

const marks = new WeakMap(); // state -> { wave, time, have: Map('id:good' -> { units, time }) }

function mark(state) {
  if (state.phase !== 'build') return null;
  let m = marks.get(state);
  if (!m || m.wave !== state.wave) {
    m = { wave: state.wave, time: state.time, have: new Map() };
    for (const b of state.buildings) {
      if (!depotCap(b)) continue;
      // also the goods the store has not seen yet (an emptied store may lack the key)
      for (const g of new Set([...Object.keys(b.store), ...depotGoods(state, b)])) m.have.set(`${b.id}:${g}`, { units: b.store[g] ?? 0, time: state.time });
    }
    marks.set(state, m);
  }
  return m;
}

/** Call every UI frame in the build phase: takes the stores at its start. */
export function watchStores(state) {
  mark(state);
}

/**
 * Fill of good g in depot b: { have, cap, gain (units since the build phase began), full, slow }. slow: after
 * logistics.storeWatchSeconds the store gains too little to be full when the wave comes.
 */
export function storeTrend(state, b, g) {
  const cap = depotCap(b);
  const have = Math.min(cap, b.store?.[g] ?? 0);
  const full = have >= cap;
  const m = mark(state);
  if (!m || full) return { have, cap, gain: 0, full, slow: false };
  const key = `${b.id}:${g}`;
  if (!m.have.has(key)) m.have.set(key, { units: have, time: state.time });
  const start = m.have.get(key);
  const gain = Math.max(0, have - start.units);
  const span = state.time - start.time;
  if (span < CONFIG.logistics.storeWatchSeconds) return { have, cap, gain, full, slow: false };
  const left = state.hold ? Math.max(0, CONFIG.waves.buildSeconds - (state.time - m.time)) : state.countdown;
  return { have, cap, gain, full, slow: have + (gain / span) * left < cap };
}
