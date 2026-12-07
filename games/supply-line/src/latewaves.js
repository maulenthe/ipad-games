// Gesellschafter 07.12. („länger und tiefer“): late waves between the old plan of a map and its finale.
// longer(waves, late): keeps every wave before the finale, adds one wave per entry of `late` on the next skeleton
// waves (HP and groups grow with the skeleton; an entry is null or a list of extra groups) and moves the finale
// behind them. Pure data helper for config.js.
const at = (e) => (typeof e === 'number' ? e : e.wave);

export function longer(waves, late) {
  const body = waves.slice(0, -1);
  const k = Math.max(...body.map(at));
  return [...body, ...late.map((add, i) => (add ? { wave: k + 1 + i, add } : k + 1 + i)), { ...waves.at(-1), wave: k + late.length + 1 }];
}
