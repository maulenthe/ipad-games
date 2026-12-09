import { CONFIG } from '../config.js';
import { CITIES, CITY, distanceKm } from './geo.js';
import { scenarioFor } from './scenarios.js';
import { pushEvent } from './state.js';
import { money } from './format.js';

const rhythm = CONFIG.cities.rhythm;

export function nextCity(state) {
  if (state.rhythm) {
    const scenario = scenarioFor(state.mode);
    if (scenario && state.unlocked.length >= scenario.cities.length + scenario.extraCities) return null;
    const nearby = rhythm.nearby.find(id => !state.airports[id]);
    if (nearby) return CITY[nearby];
  }
  return CITIES.find(city => !city.chapterOnly && !state.airports[city.id]) ?? null;
}

/** A city that still waits for its first flight holds back the next city. */
export function openConnection(state) {
  return state.unlocked.find(id => state.airports[id].connection) ?? null;
}

/** The welcome bonus shrinks every day after the city opens and ends at `due`. There is no penalty. */
export function connectionBonus(state, connection) {
  const share = Math.max(0, connection.due - state.lastDay) / rhythm.connectionDays;
  return Math.round(rhythm.connectionBonus * share / rhythm.bonusStep) * rhythm.bonusStep;
}

export function nextCityAnnouncement(state) {
  if (!state.rhythm || state.over || openConnection(state)) return null;
  const days = state.nextUnlockDay - state.lastDay;
  if (days > rhythm.announceDays || (state.scenarioEndDay !== null && state.nextUnlockDay >= state.scenarioEndDay)) return null;
  const city = nextCity(state);
  return city ? { id: city.id, days } : null;
}

export function nextConnectionNotice(state) {
  if (!state.rhythm || state.over) return null;
  const id = openConnection(state);
  if (!id) return null;
  const connection = state.airports[id].connection;
  // `left`: simulation days until the bonus is gone.
  return { id, bonus: connectionBonus(state, connection), left: Math.max(0, connection.due - state.lastDay), open: true };
}

export function cityNotice(state) {
  return nextConnectionNotice(state) ?? nextCityAnnouncement(state);
}

/** The shown deadline already announces this arrival. */
export function arrivalCoveredByNotice(notice, cityId) {
  return Boolean(notice?.open && notice.id === cityId);
}

export function cityArrivalText(city) {
  return `Neue Stadt: ${city.name}`;
}

export function newConnection(state, id) {
  const established = state.unlocked.filter(city => city !== id && !state.airports[city].connection);
  let dest = established[0];
  for (const city of established) {
    if (distanceKm(id, city) < distanceKm(id, dest)) dest = city;
  }
  return { dest, due: state.lastDay + rhythm.connectionDays };
}

export function servicedConnection(state, id) {
  return state.routes.find(route => (route.a === id || route.b === id)
    && !state.airports[route.a === id ? route.b : route.a].connection
    && state.planes.some(plane => plane.route === route.id));
}

export function updateConnection(state, id) {
  const airport = state.airports[id];
  const connection = airport.connection;
  if (!connection) return;
  const service = servicedConnection(state, id);
  if (service) {
    const servedCity = service.a === id ? service.b : service.a;
    // Reservations made before service follow the new direct connection.
    for (const batch of airport.waiting) {
      batch.dest = servedCity;
      batch.next = servedCity;
    }
    airport.connection = null;
    const bonus = connectionBonus(state, connection);
    if (bonus > 0) {
      state.cash += bonus;
      state.week.bonus = (state.week.bonus ?? 0) + bonus;
      pushEvent(state, CITY[id].name + ' feiert den ersten Flug: +' + money(bonus) + '.', id, 'bonus');
    }
  }
}
