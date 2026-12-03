import { CONFIG } from '../config.js';
import { CITIES, CITY, distanceKm } from './geo.js';
import { scenarioFor } from './scenarios.js';
import { changeReputation, pushEvent } from './state.js';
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

export function nextCityAnnouncement(state) {
  if (!state.rhythm || state.over) return null;
  const days = state.nextUnlockDay - state.lastDay;
  if (days > rhythm.announceDays || (state.scenarioEndDay !== null && state.nextUnlockDay >= state.scenarioEndDay)) return null;
  const city = nextCity(state);
  return city ? { id: city.id, days } : null;
}

export function nextConnectionNotice(state) {
  if (!state.rhythm || state.over) return null;
  for (const id of state.unlocked) {
    const connection = state.airports[id].connection;
    if (connection && !connection.charged) return { id, days: connection.due - state.lastDay, open: true };
  }
  return null;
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
  return { dest, due: state.lastDay + rhythm.connectionDays, charged: false };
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
    if (!connection.charged && rhythm.connectionBonus > 0) {
      state.cash += rhythm.connectionBonus;
      state.week.bonus = (state.week.bonus ?? 0) + rhythm.connectionBonus;
      pushEvent(state, CITY[id].name + ' feiert den ersten Flug: +' + money(rhythm.connectionBonus) + '.', id, 'bonus');
    }
  } else if (state.lastDay >= connection.due && state.lastDay >= (connection.nextCharge ?? connection.due)) {
    // A city without a flight complains every week until an aircraft serves it.
    if (!connection.charged) pushEvent(state, CITY[id].name + ' wartet noch auf den ersten Flug. Reputation −' + rhythm.reputationLoss + ' pro Woche.', id);
    connection.charged = true;
    connection.nextCharge = state.lastDay + CONFIG.time.daysPerWeek;
    changeReputation(state, -rhythm.reputationLoss);
  }
}
