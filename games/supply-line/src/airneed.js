// QA-SOFORT 17.12. (Kohlental W10 → W11: „3 von ≈4“ after the third crossbow – „Ich habe das Ziel erreicht, und dann
// war es eins weiter“): the need behind „Luftschutz n von ≈m“ is no longer the damage per guard divided into the HP.
// Copies of the state get one guard more at a time, each on the tile „Armbrust ›“ picks (placement.js airSpot), and play
// the next wave like the forecast. m = the guards now + the fewest extra guards whose wave loses no ♥ to air enemies.
// Who builds on the suggested tiles sees the same m from 0 guards on. Stepped in slices by forecastrun.js.
// QA-SOFORT 17.12. (no depot at the line: „Luftschutz 0“ without a goal): when no network tile reaches the line, the
// copies first get the depot „Armbrust ›“ pins (placement.js airDepotSpot); the job then says depot: true.
import { CONFIG } from './config.js';
import { applyAction } from './sim/actions.js';
import { forecastStart, forecastStep } from './sim/forecast.js';
import { airSpot, airDepotSpot } from './placement.js';
import { airGuards } from './airview.js';

/** Lives the air enemies took between copy `a` and copy `b` (stats.livesBy). */
function airLives(a, b) {
  let n = 0;
  for (const type of Object.keys(CONFIG.enemies)) {
    if (CONFIG.enemies[type].air) n += (b.stats?.livesBy?.[type] ?? 0) - (a.stats?.livesBy?.[type] ?? 0);
  }
  return n;
}

/** Builds `type` on `base` at the tile `spot(base)` gives; false when there is none. Gold plays no part. */
function addAt(base, type, spot) {
  const gold = base.gold;
  base.gold = Number.MAX_SAFE_INTEGER / 2;
  const p = spot(base);
  const ok = !!p && applyAction(base, { type: 'build', building: type, col: p.col, row: p.row }).ok;
  base.gold = gold;
  return ok;
}
const addGuard = (base, type) => addAt(base, type, (b) => airSpot(b, type));

/** Starts the job for guards of `type`: { base, have, extra, depot, job, s, need, done }. need: null until found. */
export function airNeedStart(state, type) {
  const base = JSON.parse(JSON.stringify(state));
  const depot = !airSpot(base, type) && addAt(base, 'depot', airDepotSpot) && !!airSpot(base, type);
  return { base, type, have: airGuards(state), extra: 0, depot, job: null, s: null, need: null, done: false };
}

/** Advances the job by at most n ticks; true when done (need found, or no tile / CONFIG.airNeed.maxExtra reached). */
export function airNeedStep(an, n) {
  if (an.done) return true;
  if (!an.job) {
    if (an.extra >= CONFIG.airNeed.maxExtra || !addGuard(an.base, an.type)) { an.done = true; return true; }
    an.extra++;
    an.s = JSON.parse(JSON.stringify(an.base));
    an.job = forecastStart(an.s, { realOnly: true });
    if (!an.job) { an.done = true; return true; }
  }
  if (!forecastStep(an.job, n)) return false;
  const job = an.job;
  an.job = null;
  if (job.failed) { an.done = true; return true; }
  if (airLives(an.s, job.s) <= 0) { an.need = an.have + an.extra; an.done = true; }
  return an.done;
}

/** In one go (tests, tools): the guards that hold the next wave against air enemies, or null. */
export function airNeedRun(state, type) {
  return airNeedFull(state, type).need;
}

/** In one go: { need, depot } – depot: the guards need the depot of airDepotSpot first. */
export function airNeedFull(state, type) {
  const an = airNeedStart(state, type);
  while (!airNeedStep(an, 1000));
  return { need: an.need, depot: an.depot };
}
