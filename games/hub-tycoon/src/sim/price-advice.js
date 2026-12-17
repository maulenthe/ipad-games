// Player-facing advice based only on the route's price forecasts.
import { int, money } from './format.js';
import { CONFIG } from '../config.js';
import { canServe, planeCosts, planeUnlocked } from './fleet.js';
import { fleetForecast } from './route-forecast.js';

const ticket = value => `${int(value)} €`;

export function queueHint(estimate, bestToday, best) {
  const dearer = bestToday.price > estimate.price;
  const later = bestToday === best ? '' : ` Ab morgen zeigt der Plan bei ${ticket(best.ticket)} den höchsten Gewinn.`;
  if (estimate.unseated) {
    const now = `${int(estimate.unseated)} Wartende finden heute laut Plan keinen Sitz. Ein weiteres Flugzeug kann helfen.`;
    if (!dearer) return now;
    const remaining = bestToday.unseated ? ` ${int(bestToday.unseated)} warten weiter.` : '';
    return `${now} Bei ${ticket(bestToday.ticket)} finden bis zu ${int(bestToday.queued)} von ${int(bestToday.waiting)} Wartenden Platz.${remaining} Gewinn heute bis ${money(bestToday.todayProfit)}.${later}`;
  }
  const all = `Laut Plan finden heute alle ${int(estimate.waiting)} Wartenden einen Sitz.`;
  return dearer && !bestToday.unseated
    ? `${all} Auch bei ${ticket(bestToday.ticket)} passen alle: Gewinn heute bis ${money(bestToday.todayProfit)}.${later}`
    : `${all} Ab morgen gilt der normale Tag.`;
}

/** A reachable extra aircraft: use an idle plane first, otherwise show the lease quote. */
export function queuePlaneOffer(state, route) {
  const idle = state.planes.find(plane => plane.route === null && canServe(route, CONFIG.planes[plane.type]));
  if (idle) {
    const { before, after } = fleetForecast(state, route, idle.type, { idle });
    return { type: idle.type, name: CONFIG.planes[idle.type].name, seats: after.seats - before.seats, kind: 'hangar' };
  }
  const candidates = Object.entries(CONFIG.planes)
    .filter(([, model]) => planeUnlocked(state, model) && canServe(route, model))
    .sort(([, a], [, b]) => a.price - b.price);
  if (!candidates.length) return null;
  const [type, model] = candidates[0];
  const { before, after } = fleetForecast(state, route, type, { leased: true });
  const { signing, leaseWeek, maintenance } = planeCosts(state, type);
  return { type, name: model.name, seats: after.seats - before.seats, kind: 'lease', signing,
    perDay: leaseWeek + maintenance, affordable: state.cash >= signing };
}

/** Route verdict for passengers without a seat: name only the steps the player can take now. */
export function unseatedAdvice(unseated, offer) {
  const head = `${int(unseated)} Wartende finden heute keinen Sitz.`;
  const seats = offer ? `+${int(offer.seats)} Sitze pro Tag` : '';
  if (offer?.kind === 'hangar') return `${head} Ein ${offer.name} aus dem Hangar bringt ${seats}. Oder erhöhe den Preis.`;
  if (offer?.affordable) return `${head} Ein geleaster ${offer.name} bringt ${seats}. Oder erhöhe den Preis.`;
  if (offer) return `${head} Erhöhe den Preis. Später hilft ein weiteres Flugzeug (${offer.name}, heute ${money(offer.signing)}).`;
  return `${head} Erhöhe den Preis.`;
}

/** The advice as one tap: the action and its button label, or null when no plane is in reach today. */
export function unseatedFix(routeId, offer) {
  if (offer?.kind === 'hangar') {
    return { label: `${offer.name} einsetzen · aus dem Hangar`, action: { type: 'addPlane', routeId, planeType: offer.type } };
  }
  if (offer?.affordable) {
    return { label: `${offer.name} leasen · ${money(offer.signing)}`, action: { type: 'addPlane', routeId, planeType: offer.type, leased: true } };
  }
  return null;
}

/** Only claim a full route when the forecast actually fills its total seats. */
export function queueSummary(estimate) {
  if (estimate.queued === 0 && estimate.unseated > 0) {
    if (estimate.seats === 0) return `Keine Sitze im Plan · mindestens ${int(estimate.unseated)} warten weiter`;
    if (estimate.passengers >= estimate.seats) return `Alle ${int(estimate.seats)} Sitze laut Plan voll · mindestens ${int(estimate.unseated)} warten weiter`;
    return `Keine passenden Sitze für Wartende im Plan · mindestens ${int(estimate.unseated)} warten weiter`;
  }
  return `Wartende: bis ${int(estimate.queued)} fliegen · mindestens ${int(estimate.unseated)} bleiben`;
}
