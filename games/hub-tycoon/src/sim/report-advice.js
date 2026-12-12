import { CONFIG } from '../config.js';

/** A report describes the past; give a check to make, not a guaranteed outcome. */
export function routeProfitAdvice(route, planeCount) {
  if (!route || route.profit >= 0) return null;
  if (planeCount === 0) return 'Tipp: Die Route hat kein Flugzeug. Prüfe, ob du eines einsetzen oder die Route schließen willst.';
  if (planeCount > 1 && route.load < CONFIG.report.lowLoadAdvice) {
    return 'Tipp: Prüfe, ob weniger Flugzeuge oder ein anderer Ticketpreis die Route verbessern.';
  }
  return 'Tipp: Prüfe Ticketpreis und Flugkosten der verlustreichen Route.';
}
