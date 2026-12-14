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

/** Cheapest unlocked aircraft that can fly this route, quoted as a purchase. */
export function queuePlaneOffer(state, route) {
  const candidates = Object.entries(CONFIG.planes)
    .filter(([, model]) => planeUnlocked(state, model) && canServe(route, model))
    .sort(([, a], [, b]) => a.price - b.price);
  if (!candidates.length) return null;
  const [type, model] = candidates[0];
  const { before, after } = fleetForecast(state, route, type);
  return { name: model.name, seats: after.seats - before.seats, price: planeCosts(state, type).purchase };
}
