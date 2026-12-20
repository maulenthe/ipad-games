// Number and time formatting for player-facing German texts. Pure.
import { CONFIG } from '../config.js';

/** 1250000 -> "1,25 Mio €", 450000 -> "450 Tsd. €", 900 -> "900 €". */
export function money(n) {
  const sign = n < 0 ? '−' : '';
  const a = Math.abs(n);
  if (a >= 1e6) return `${sign}${(a / 1e6).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Mio €`;
  if (a >= 1e4) return `${sign}${Math.round(a / 1000).toLocaleString('de-DE')} Tsd. €`;
  return `${sign}${Math.round(a).toLocaleString('de-DE')} €`;
}

export function int(n) {
  return Math.round(n).toLocaleString('de-DE');
}

/** At most one decimal: 13.6 -> "13,6", 14 -> "14". */
export function decimal(n) {
  return n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
}

/** The player's clock for a simulation day count: { day: 1…, hour: 0–23 } (see CONFIG.time). */
export function clock(simDays) {
  const { daysPerWeek, hoursPerDay } = CONFIG.time;
  const days = simDays / daysPerWeek;
  return { day: Math.floor(days) + 1, hour: Math.floor((days % 1) * hoursPerDay + 1e-6) };
}

/** A time span of simulation days in the player's units: "3 Tage", "1 Tag", "14 Std.". */
export function span(simDays, dative = false) {
  const { daysPerWeek, hoursPerDay } = CONFIG.time;
  if (simDays < daysPerWeek) return Math.max(1, Math.ceil(simDays * hoursPerDay / daysPerWeek)) + ' Std.';
  const days = Math.ceil(simDays / daysPerWeek - 1e-6);
  return days === 1 ? '1 Tag' : days + (dative ? ' Tagen' : ' Tage');
}

/** A number of the player's days: "1 Tag", "3 Tage" or "3 Tagen". */
export function days(n, dative = false) {
  return n === 1 ? '1 Tag' : int(n) + (dative ? ' Tagen' : ' Tage');
}
