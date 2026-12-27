// What tonight will probably cost: the game's own night, run ahead on a copy with the village as it stands and nobody sending squads.
// No second formula beside „Schutz“ – the same rules that decide the night. The run is cut into slices so no frame waits for it.
import { CONFIG } from '../config.js';
import { applyAction } from './actions.js';
import { newLosses } from './night-events.js';
import { step } from './state.js';

const DT = 1 / CONFIG.sim.tickRate;

/** A run of tonight on a copy (the game's own state and random numbers stay untouched), or null when no night can start. */
export function startForecast(state) {
  const copy = structuredClone(state);
  if (!applyAction(copy, { type: 'startNight' }).ok) return null;
  const known = new Set();
  newLosses(copy, known, true);
  return { copy, known, lost: [], before: copy.stats.lost, seen: copy.stats.lost, ticks: CONFIG.nights.skipSafetySeconds * CONFIG.sim.tickRate };
}

/** The road that did a fallen building the most damage. */
function roadOf(copy, slot) {
  const hits = Object.entries(copy.nightReport.buildingHits[slot] ?? {}).sort((a, b) => b[1] - a[1])[0];
  return copy.slots[slot].pathId ?? (hits ? Number(hits[0]) : null);
}

/**
 * Runs `ticks` more ticks. Null while the night is not over, then { falls: the keep falls, keep: its share of life at the end,
 * lost: [{ slot, type, level, path, wall, side, pathId }] walls first, count: buildings lost }.
 */
export function runForecast(job, ticks = Infinity) {
  const { copy } = job;
  for (; ticks > 0 && job.ticks > 0 && copy.phase === 'night'; ticks--, job.ticks--) {
    step(copy, DT);
    if (copy.stats.lost === job.seen) continue;
    job.seen = copy.stats.lost;
    for (const loss of newLosses(copy, job.known)) job.lost.push({ ...loss, pathId: roadOf(copy, loss.slot) });
  }
  if (copy.phase === 'night' && job.ticks > 0) return null;
  const { report } = copy;
  const falls = copy.phase === 'lost' && copy.castle.hp <= 0;
  return { falls, keep: falls || !report ? 0 : report.castleHp / report.castleMaxHp, lost: job.lost.sort((a, b) => b.wall - a.wall), count: job.seen - job.before };
}
