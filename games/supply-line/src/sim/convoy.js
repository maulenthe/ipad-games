// Probe „Feindlicher Tross“ (CEO idea of the day 04.12., map 10): the enemy has supply too. A slow, armoured supply
// wagon (CONFIG.enemies.convoy) rides with some waves. It does not attack the gate. If it gets through, the next wave
// has more HP; if it falls, it drops loot (gold and a load of its good into the HQ) and the next wave has less HP.
// state.convoy = { next, now }: HP change of the next wave (summed over its wagons) and of the running wave.
import { CONFIG } from '../config.js';
import { hqCap } from './tech.js';

const C = () => CONFIG.enemies.convoy.convoy;

/** The convoy record of a state (old test states have none). */
export function convoyOf(state) {
  state.convoy ??= { next: 0, now: 0 };
  return state.convoy;
}

/** Whether an enemy type is a supply wagon. */
export function isConvoy(type) {
  return !!CONFIG.enemies[type]?.convoy;
}

/** A wagon reached the end of its path: no lives lost, the next wave gets stronger. */
export function convoyEscaped(state, e, pushFx) {
  const c = convoyOf(state);
  c.next = round2(c.next + C().shift);
  state.stats.convoyPassed = (state.stats.convoyPassed ?? 0) + 1;
  pushFx(state, { kind: 'convoy', ok: false, x: e.x, y: e.y, ttl: C().fxTime, max: C().fxTime });
}

/**
 * A wagon fell: its load goes to the HQ (as far as the store holds it) and the next wave gets weaker.
 * Returns the units that reached the HQ.
 */
export function convoyCaught(state, e, pushFx) {
  const c = convoyOf(state);
  c.next = round2(c.next - C().shift);
  state.stats.convoyCaught = (state.stats.convoyCaught ?? 0) + 1;
  const { good, n } = C().loot;
  const hq = state.buildings.find((b) => b.type === 'hq' && !b.outpost);
  let got = 0;
  if (hq) {
    got = Math.max(0, Math.min(n, hqCap(state, hq) - (hq.store[good] ?? 0)));
    hq.store[good] = (hq.store[good] ?? 0) + got;
  }
  pushFx(state, { kind: 'convoy', ok: true, good, n: got, x: e.x, y: e.y, ttl: C().fxTime, max: C().fxTime });
  return got;
}

/** HP factor of the wave that starts now; moves `next` to `now`. Never below CONFIG …convoy.minMul. */
export function takeConvoy(state) {
  const c = convoyOf(state);
  c.now = c.next;
  c.next = 0;
  return Math.max(C().minMul, 1 + c.now);
}

/** Wagons in a wave preview ([{ type, count }]): their number, 0 without. */
export function convoyCount(preview) {
  let n = 0;
  for (const p of preview) if (isConvoy(p.type)) n += p.count;
  return n;
}

/** Percent text of a HP change: 0.1 → „+10 %“, −0.2 → „−20 %“. */
export function convoyPct(share) {
  const p = Math.round(share * 100);
  return `${p > 0 ? '+' : p < 0 ? '−' : '±'}${Math.abs(p)} %`;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}
