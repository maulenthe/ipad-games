// Rates per minute for the info panel, derived from the cumulative counters b.used / b.made.
// Pure (no DOM); samples once per simulated second and keeps a sliding window.

export function createFlowSampler({ windowSeconds = 60, minSeconds = 5 } = {}) {
  let samples = []; // [{ t, byId: Map(id -> { used, made }) }]

  function sample(state) {
    const last = samples[samples.length - 1];
    if (last && state.time < last.t) samples = []; // new game or loaded save
    if (last && state.time - last.t < 1 && samples.length) return;
    const byId = new Map();
    for (const b of state.buildings) byId.set(b.id, { used: { ...b.used }, made: { ...b.made } });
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

  return { sample, perMinute, reset: () => { samples = []; } };
}
