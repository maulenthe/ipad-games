// Independent corrosion effect for acid weapons. These functions do not mutate their inputs.
// Armour applies to every pulse, making corrosion good against unarmoured groups.
export function applyCorrosion(effect, damagePerSecond, duration) {
  const active = effect?.remaining > 0;
  return {
    remaining: Math.max(active ? effect.remaining : 0, duration),
    damagePerSecond: Math.max(active ? effect.damagePerSecond : 0, damagePerSecond),
    elapsed: active ? effect.elapsed : 0,
  };
}

// Returns damage and the updated effect. Only the time before expiry can create pulses.
export function stepCorrosion(effect, dt, armour, pulseSeconds) {
  if (!effect || effect.remaining <= 0 || dt <= 0 || !(pulseSeconds > 0)) return { effect, damage: 0 };
  const elapsed = effect.elapsed + Math.min(dt, effect.remaining);
  const count = Math.floor((elapsed + 1e-9) / pulseSeconds);
  const remaining = Math.max(0, effect.remaining - dt);
  const damage = count * Math.max(0, effect.damagePerSecond * pulseSeconds - armour);
  return { effect: remaining > 0 ? { ...effect, remaining, elapsed: elapsed - count * pulseSeconds } : null, damage };
}
