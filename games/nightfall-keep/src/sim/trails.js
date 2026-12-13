// Trampled grass (QA 12.12.): where enemies walked last night, the meadow stays pressed down for a few days.
// Marks live in state.trails as { "cx,cy": [walkers, night, dir] } on a coarse grid (CONFIG.trails.cell).
import { CONFIG } from '../config.js';

/** Marks the cell under every walking enemy. Writes only when an enemy enters a new cell. */
export function treadGrass(state) {
  const { cell, dirs, full } = CONFIG.trails;
  for (const e of state.enemies) {
    if (CONFIG.enemies[e.type].flying) continue;
    const cx = Math.floor(e.x / cell); const cy = Math.floor(e.y / cell);
    if (e.cx === cx && e.cy === cy) continue;
    e.cx = cx; e.cy = cy;
    const key = cx + ',' + cy;
    const mark = state.trails[key];
    // Grass blades lie along the walk: a line direction (mod π) in `dirs` steps.
    const dir = ((Math.round(Math.atan2(e.uy, e.ux) / Math.PI * dirs) % dirs) + dirs) % dirs;
    if (mark && mark[1] === state.night) mark[0] = Math.min(full, mark[0] + 1);
    else state.trails[key] = [1, state.night, dir];
  }
}

/** Morning: marks older than CONFIG.trails.days nights grow back. */
export function fadeTrails(state) {
  const oldest = state.night - CONFIG.trails.days;
  for (const key in state.trails) if (state.trails[key][1] <= oldest) delete state.trails[key];
}

/** Strength 0..1 of a mark seen by day before `night` (the upcoming night); 0 while tonight's walk is still running. */
export function trailStrength(mark, night) {
  const age = night - 1 - mark[1];
  if (age < 0 || age >= CONFIG.trails.days) return 0;
  return Math.min(1, mark[0] / CONFIG.trails.full) * (1 - age / CONFIG.trails.days);
}
