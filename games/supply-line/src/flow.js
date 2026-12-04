// Rates per minute for the info panel, derived from the cumulative counters b.used / b.made.
// Pure (no DOM); samples once per simulated second and keeps a sliding window.

export function createFlowSampler({ windowSeconds = 60, minSeconds = 5 } = {}) {
  let samples = []; // [{ t, byId: Map(id -> { used, made }) }]

  function sample(state) {
    const last = samples[samples.length - 1];
    if (last && state.time < last.t) samples = []; // new game or loaded save
    if (last && state.time - last.t < 1 && samples.length) return;
    const byId = new Map();
    for (const b of state.buildings) byId.set(b.id, { used: { ...b.used }, made: { ...b.made }, input: { ...b.input } });
    samples.push({ t: state.time, byId });
    while (samples.length > 2 && state.time - samples[1].t >= windowSeconds) samples.shift();
  }

  /** Units per minute of good g ('used' or 'made') for building b, or null while measuring. */
  function perMinute(state, b, which, g) {
    for (const s of samples) {
      const old = s.byId.get(b.id);
      if (!old) continue;
      const dt = state.time - s.t;
      if (dt < minSeconds) return null;
      return (((b[which][g] ?? 0) - (old[which][g] ?? 0)) / dt) * 60;
    }
    return null;
  }

  /**
   * Netz verständlich Teil 3: how fast the stock of good g in building b falls, in units per second, measured over
   * at most `window` s (oldest sample inside it). Null while there are less than `min` s of data. Positive = falls.
   */
  function drain(state, b, g, window, min) {
    for (const s of samples) {
      const dt = state.time - s.t;
      if (dt > window) continue;
      const old = s.byId.get(b.id);
      if (!old) continue;
      if (dt < min) return null;
      return ((old.input?.[g] ?? 0) - (b.input?.[g] ?? 0)) / dt;
    }
    return null;
  }

  return { sample, perMinute, drain, reset: () => { samples = []; } };
}

/**
 * Netz verständlich Teil 3: seconds the stock `have` lasts at `drain` units/s, rounded to A.round – or null when it
 * does not fall, lasts longer than A.seconds, or is about to run dry (under A.minLeft s; the empty warning follows).
 */
export function ammoLeftSeconds(have, drain, A) {
  if (!(have > 0) || !(drain > 0)) return null;
  const secs = have / drain;
  if (secs > A.seconds || secs < A.minLeft) return null;
  return Math.max(A.round, Math.round(secs / A.round) * A.round);
}
