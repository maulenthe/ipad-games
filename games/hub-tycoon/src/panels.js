// Side-panel and fleet-bar content (DOM only, reads state, dispatches actions).
import { CONFIG } from './config.js';
import { el, icon } from './ui.js';
import { symbolIcon } from './shapes.js';
import { routeColor } from './render.js';
import { CITY, distanceKm } from './sim/geo.js';
import { capacity, weeklyDemand } from './sim/demand.js';
import { fare } from './sim/flights.js';
import { planesOnRoute, routeById, waitingTotal } from './sim/state.js';
import { money, int } from './sim/format.js';

function symbol(cityId) {
  return symbolIcon(cityId);
}

function waitingFor(state, at, dest) {
  let n = 0;
  for (const b of state.airports[at]?.waiting ?? []) if (b.dest === dest) n += b.n;
  return n;
}

function row(label, value, cls) {
  return el('div', { class: `row ${cls ?? ''}` }, el('span', {}, label), el('b', {}, value));
}

/** Returns [key, buildFn] for the route panel. */
export function routePanel(state, routeId, ctx) {
  const r = routeById(state, routeId);
  if (!r) return null;
  const planes = planesOnRoute(state, r.id);
  const dist = Math.round(distanceKm(r.a, r.b));
  const T = CONFIG.planes.narrow;
  const idle = state.planes.filter((p) => p.route === null).length;
  const wAB = waitingFor(state, r.a, r.b);
  const wBA = waitingFor(state, r.b, r.a);
  const lw = r.lastWeek;
  const load = lw && lw.seats > 0 ? Math.round((100 * lw.boarded) / lw.seats) : null;
  const demand = Math.round(weeklyDemand(state, r.a, r.b) + weeklyDemand(state, r.b, r.a));
  const legDays = dist / T.speed + T.turnaroundDays;
  const seatsPerWeek = Math.round((planes.length * T.seats * CONFIG.time.daysPerWeek) / legDays);
  const key = JSON.stringify([r.id, planes.length, idle, wAB, wBA, lw, ctx.confirmClose, Math.floor(state.cash / 1e4), demand, seatsPerWeek]);
  const build = () => {
    const addLabel = idle > 0 ? '＋ Flugzeug aus dem Hangar einsetzen' : `＋ Flugzeug kaufen · ${money(T.price)}`;
    return [
      el('div', { class: 'side-head' },
        el('span', { class: 'swatch', style: `background:${routeColor(r)}` }),
        el('h3', {}, `${CITY[r.a].name} – ${CITY[r.b].name}`),
        el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
      el('p', { class: 'muted' }, `${int(dist)} km · Ticket ${fare(dist)} € · Flug ${(dist / T.speed).toFixed(1).replace('.', ',')} Tage`),
      el('div', { class: 'planes' },
        el('div', { class: 'plane-count' }, el('span', { class: 'big' }, String(planes.length)), ` ${planes.length === 1 ? 'Flugzeug' : 'Flugzeuge'}`),
        el('button', { class: 'btn', onclick: () => ctx.dispatch({ type: 'unassignPlane', routeId: r.id }), disabled: planes.length === 0 ? '' : null }, '－')),
      el('button', { class: 'btn wide accent', onclick: () => ctx.dispatch({ type: 'addPlane', routeId: r.id }) }, addLabel),
      el('h4', {}, 'Wartende Passagiere'),
      el('div', { class: 'row' }, el('span', {}, symbol(r.b), ` nach ${CITY[r.b].name}`), el('b', {}, int(wAB))),
      el('div', { class: 'row' }, el('span', {}, symbol(r.a), ` nach ${CITY[r.a].name}`), el('b', {}, int(wBA))),
      row('Nachfrage / Woche', `${int(demand)}`),
      row('Sitzplätze / Woche', `${int(seatsPerWeek)}`, seatsPerWeek < demand ? 'bad' : 'good'),
      el('h4', {}, 'Letzte Woche'),
      lw
        ? el('div', {},
          row('Passagiere', int(lw.pax)),
          row('Auslastung', load === null ? '–' : `${load} %`),
          row('Ticketumsatz', money(lw.revenue)),
          row('Treibstoff', `−${money(lw.fuel)}`),
          row('Fixkosten', `−${money(planes.length * T.maintenancePerWeek + CONFIG.economy.slotFeePerWeek)}`))
        : el('p', { class: 'muted' }, 'Die erste volle Woche läuft noch.'),
      ctx.confirmClose
        ? el('button', { class: 'btn wide danger', onclick: () => ctx.dispatch({ type: 'closeRoute', routeId: r.id }) }, 'Ja, Route schließen')
        : el('button', { class: 'btn wide ghost', onclick: ctx.askClose }, 'Route schließen'),
    ];
  };
  return [key, build];
}

export function airportPanel(state, id, ctx) {
  const ap = state.airports[id];
  if (!ap) return null;
  const c = CITY[id];
  const total = waitingTotal(ap);
  const cap = capacity(id);
  const byDest = new Map();
  for (const b of ap.waiting) byDest.set(b.dest, (byDest.get(b.dest) ?? 0) + b.n);
  const routes = state.routes.filter((r) => r.a === id || r.b === id);
  const key = JSON.stringify([id, total, [...byDest], routes.length, ap.full, ap.overload]);
  const sizeName = { 1: 'kleine Stadt', 2: 'mittlere Stadt', 3: 'Großstadt' }[c.size];
  const build = () => [
    el('div', { class: 'side-head' },
      symbol(id),
      el('h3', {}, c.name),
      el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
    el('p', { class: 'muted' }, `${sizeName} · ${routes.length} ${routes.length === 1 ? 'Route' : 'Routen'}`),
    el('div', { class: 'meter' }, el('div', { class: `meter-fill ${ap.full ? 'bad' : total / cap > 0.7 ? 'warn' : ''}`, style: `width:${Math.min(100, (100 * total) / cap)}%` })),
    row('Terminal', `${int(total)} / ${int(cap)}`, ap.full ? 'bad' : ''),
    ap.overload > 0 ? row('Überlastung', `${ap.overload.toLocaleString('de-DE', { maximumFractionDigits: 1 })} / ${CONFIG.airports.overloadGraceDays} Tage`, 'bad') : null,
    ap.full ? el('p', { class: 'warn-text' }, `Das Terminal ist voll. Setze mehr Flugzeuge ein. Nach ${CONFIG.airports.overloadGraceDays} vollen Tagen sinkt die Reputation.`) : null,
    el('h4', {}, 'Wartend nach Ziel'),
    byDest.size === 0
      ? el('p', { class: 'muted' }, routes.length ? 'Niemand wartet.' : 'Ziehe eine Route von hier zu einer anderen Stadt.')
      : el('div', {}, ...[...byDest].sort((a, b) => b[1] - a[1]).map(([dest, n]) =>
        el('div', { class: 'row' }, el('span', {}, symbol(dest), ` ${CITY[dest].name}`), el('b', {}, int(n))))),
  ];
  return [key, build];
}

export function fleetBar(state, ctx) {
  const T = CONFIG.planes.narrow;
  const idle = state.planes.filter((p) => p.route === null).length;
  const flying = state.planes.length - idle;
  const key = JSON.stringify([idle, flying, state.cash >= T.price]);
  const build = () => [
    el('div', { class: 'fleet-info' },
      el('span', { class: 'fleet-icon' }, icon('plane', 22)),
      el('span', {}, el('b', {}, String(flying)), ' im Einsatz · ', el('b', {}, String(idle)), ' im Hangar')),
    el('button', { class: 'btn', onclick: () => ctx.dispatch({ type: 'buyPlane', planeType: 'narrow' }), disabled: state.cash < T.price ? '' : null },
      `${T.name} kaufen · ${money(T.price)}`),
    idle > 0
      ? el('button', { class: 'btn ghost', onclick: () => ctx.dispatch({ type: 'sellPlane' }) }, `Verkaufen (+${money(T.price * T.resale)})`)
      : null,
  ];
  return [key, build];
}
