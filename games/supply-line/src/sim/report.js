// Time windows correspond to actual refusals at a depot; several requests in one window share a mark.
import { CONFIG } from '../config.js';

export function beginReport(state, partial = false) {
  state.reports.push({ wave: state.wave, partial, depots: {}, arrivals: 0, lostLives: 0 });
}

export function currentReport(state) {
  if (state.phase !== 'wave') return null;
  const report = state.reports.at(-1);
  return report?.wave === state.wave ? report : null;
}

export function markBlock(state, depot) {
  const report = currentReport(state);
  if (!report) return;
  const bucket = Math.floor(state.waveTime / CONFIG.logistics.reportWindowSeconds);
  const entry = report.depots[depot.id] ??= { type: depot.type, col: depot.col, row: depot.row, windows: [] };
  const last = entry.windows.at(-1);
  if (!last || bucket > last[1] + 1) entry.windows.push([bucket, bucket]);
  else last[1] = bucket;
}
