// Player-facing advice based only on the route's price forecasts.
import { days, int, money } from './format.js';
import { CONFIG } from '../config.js';
import { canServe, planeCosts, planeUnlocked } from './fleet.js';
import { fleetForecast, priceForecast } from './route-forecast.js';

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
    return { type: idle.type, name: CONFIG.planes[idle.type].name, seats: after.seats - before.seats, kind: 'hangar',
      ...gain(before, after) };
  }
  const candidates = Object.entries(CONFIG.planes)
    .filter(([, model]) => planeUnlocked(state, model) && canServe(route, model))
    .sort(([, a], [, b]) => a.price - b.price);
  if (!candidates.length) return null;
  const [type, model] = candidates[0];
  const { before, after } = fleetForecast(state, route, type, { leased: true });
  const { signing, leaseWeek, maintenance } = planeCosts(state, type);
  return { type, name: model.name, seats: after.seats - before.seats, kind: 'lease', signing,
    perDay: leaseWeek + maintenance, affordable: state.cash >= signing, ...gain(before, after) };
}

/** What the extra plane changes per day: profit, extra passengers, and the ticket and demand that limit them. */
const gain = (before, after) => ({ profitBefore: before.profit, profitAfter: after.profit,
  passengers: after.passengers - before.passengers, ticket: before.ticket, demand: before.demand, seatsNow: before.seats });

/** The extra plane flies more than half empty: the demand at today's price, not the seats, limits the route (QA 17.12.). */
const halfEmpty = offer => offer.passengers * 2 < offer.seats;

/** "nur +18 Fluggäste pro Tag bei 235 €": why a plane with many seats does not pay. */
const extraPassengers = offer => `${passengerGain(offer)} pro Tag bei ${ticket(offer.ticket)}`;
const passengerGain = offer => offer.passengers <= 0 ? 'kein Fluggast mehr'
  : `${halfEmpty(offer) ? 'nur ' : ''}+${int(offer.passengers)} Fluggäste`;

/** The planes of today fly the queue away soon (and no terminal overflows meanwhile): no extra plane needed. */
export const queueClears = plan => plan.unseated > 0 && !plan.fullTerminals.length
  && plan.clearDays !== null && plan.clearDays <= CONFIG.queueAdvice.clearDays;

/**
 * Route verdict for passengers without a seat: name only the steps the player can take now.
 * With `clearDays` the queue clears by itself, so the verdict says when instead of offering a plane.
 */
export function unseatedAdvice(unseated, offer, clearDays = null, priceFirst = false) {
  const head = `${int(unseated)} Wartende finden heute keinen Sitz.`;
  if (clearDays) return `${head} Mit den Flugzeugen von heute fliegen alle innerhalb von ${days(clearDays, true)} ab. Ein weiteres Flugzeug ist nicht nötig.`;
  if (priceFirst && planeLoses(offer)) return `${head} Ein höherer Preis bringt mehr Gewinn als ein weiteres Flugzeug.`;
  const seats = offer ? `+${int(offer.seats)} Sitze pro Tag` : '';
  if (!planeHelps(offer) && offer && (offer.kind === 'hangar' || offer.affordable)) {
    const plane = offer.kind === 'hangar' ? `${offer.name} aus dem Hangar` : `geleaster ${offer.name}`;
    const marginal = planeMarginal(offer);
    if (halfEmpty(offer)) {
      return `${head} Bei ${ticket(offer.ticket)} wollen nur ${int(offer.demand)} pro Tag fliegen, ${int(offer.seatsNow)} Sitze gibt es schon. `
        + `Ein ${plane} bringt +${int(offer.seats)} Sitze, aber ${passengerGain(offer).replace('kein ', 'keinen ')} pro Tag: `
        + `${marginal ? 'Der Gewinn ändert sich kaum' : 'Er senkt den Gewinn'}.`;
    }
    return `${head} Ein ${plane} bringt ${seats}, ${marginal ? 'ändert den Gewinn aber kaum' : 'senkt aber den Gewinn'}.`;
  }
  if (offer?.kind === 'hangar') return `${head} Ein ${offer.name} aus dem Hangar bringt ${seats}. Oder erhöhe den Preis.`;
  if (offer?.affordable) return `${head} Ein geleaster ${offer.name} bringt ${seats}. Oder erhöhe den Preis.`;
  if (offer) return `${head} Erhöhe den Preis. Später hilft ein weiteres Flugzeug (${offer.name}, heute ${money(offer.signing)}).`;
  return `${head} Erhöhe den Preis.`;
}

const signedEuro = n => (n < 0 ? '−' : '+') + int(Math.abs(n)) + ' €';

/** The advice as one tap: the action, its button label and its effect on the route's profit, or null when no plane is in reach today. */
export function unseatedFix(routeId, offer) {
  const effect = !offer ? null : planeMarginal(offer)
    ? `${extraPassengers(offer)} · lohnt sich kaum: Gewinn ${signedEuro(offer.profitAfter - offer.profitBefore)}`
    : planeLoses(offer)
    ? `${extraPassengers(offer)} · senkt den Gewinn um ${int(offer.profitBefore - offer.profitAfter)} €`
    : `Gewinn pro Tag ${signedEuro(offer.profitBefore)} → ${signedEuro(offer.profitAfter)}`;
  if (offer?.kind === 'hangar') {
    return { label: `${offer.name} einsetzen · aus dem Hangar`, effect, action: { type: 'addPlane', routeId, planeType: offer.type } };
  }
  if (offer?.affordable) {
    return { label: `${offer.name} leasen · ${money(offer.signing)}`, effect, action: { type: 'addPlane', routeId, planeType: offer.type, leased: true } };
  }
  return null;
}

/** The aircraft on offer earns less per day than the route earns without it. */
export const planeLoses = offer => !!offer && offer.profitAfter < offer.profitBefore;

/** The plane changes the profit per day by less than a few percent: too small to advise for or against it. */
export function planeMarginal(offer) {
  if (!offer) return false;
  const { marginalShare, marginalMin } = CONFIG.queueAdvice;
  return Math.abs(offer.profitAfter - offer.profitBefore) < Math.max(marginalMin, marginalShare * Math.abs(offer.profitBefore));
}

/** Only a clear gain makes the plane the advised (blue) step. */
export const planeHelps = offer => !!offer && !planeLoses(offer) && !planeMarginal(offer);

/** The dearer ticket with the highest profit on a normal day, as one tap; null when today's price is already best. */
export function priceFix(state, route) {
  const rows = priceForecast(state, route);
  const now = rows.find(row => row.price === route.price);
  const best = rows.reduce((top, row) => row.profit > top.profit ? row : top);
  if (!now || best.price <= route.price || best.profit <= now.profit) return null;
  return { label: `Preis auf ${ticket(best.ticket)} erhöhen`, effect: `Gewinn pro Tag ${signedEuro(now.profit)} → ${signedEuro(best.profit)}`,
    action: { type: 'setPrice', routeId: route.id, price: best.price } };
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
