// Side-panel and fleet-bar content (DOM only, reads state, dispatches actions).
import { CONFIG } from './config.js';
import { el, icon, valueChart } from './ui.js';
import { destinationColor, symbolIcon } from './shapes.js';
import { routeColor } from './render.js';
import { THEME } from './theme.js';
import { disk, drawAirportUpgradeSymbol, drawPlaneSymbol } from './drawing.js';
import { airportFacilitySpriteNames, planeSpriteNames, rivalPlaneSpriteName, spritePreview, terminalSpriteName } from './sprites.js';
import { CITY, distanceKm, pairKey } from './sim/geo.js';
import { capacity, queueStatus } from './sim/demand.js';
import { fare } from './sim/flights.js';
import { canServe, planeCosts, planeResale, planeUnlocked, resaleAtAge, seatsPerWeek } from './sim/fleet.js';
import { planesOnRoute, routeById, serviceQuote } from './sim/state.js';
import { money, int } from './sim/format.js';

import { developmentReason, hasDevelopment } from './sim/development.js';
import { upgradePrice } from './sim/airport.js';
import { bankruptcyCause, bankruptcyWarning, companyValueBreakdown, loanPayment, routeProfit, usesFreePlayOverhead, weeklyLeasing, weeklyOverhead } from './sim/finance.js';
import { chapterIncludes, chapterRestriction } from './sim/scenarios.js';
import { developmentImpacts, fleetForecast, hubForecast, priceForecast, routeExpansionForecast, weeklyRouteMarket } from './sim/route-forecast.js';
import { rivalNotice, rivalOnRoute, rivalPrice } from './sim/competition.js';
import { airportUpgradeEffect, investmentForecasts } from './sim/investments.js';

function symbol(cityId) {
  return symbolIcon(cityId);
}

/** Passengers at `at` whose next flight goes to `next` (final destination or transfer). */
function waitingFor(state, at, next) {
  let n = 0;
  for (const b of state.airports[at]?.waiting ?? []) if (b.next === next) n += b.n;
  return n;
}

function row(label, value, cls) {
  return el('div', { class: `row ${cls ?? ''}` }, el('span', {}, label), el('b', {}, value));
}

const exactPrice = (amount) => int(amount === 0 ? 0 : amount) + ' €';

const P = CONFIG.pricing;
const pct = (f) => `${f > 1 ? '+' : '−'}${Math.round(Math.abs(f - 1) * 100)} %`;
const TIER_HINT = {
  low: `Nachfrage ${pct(P.low.demand)}, Reputation pro Passagier ${pct(P.low.rep)}.`,
  normal: 'Ausgewogene Nachfrage und Marge.',
  premium: `Nachfrage ${pct(P.premium.demand)}, Erlös pro Ticket ${pct(P.premium.fare)}. Entlastet volle Terminals.`,
};

const models = Object.entries(CONFIG.planes);
const routeName = (r) => `${CITY[r.a].name} – ${CITY[r.b].name}`;

function fleetOptions(state, route = null) {
  const leaseAvailable = !chapterRestriction(state, 'finance');
  return models.filter(([type]) => type === 'turboprop' || chapterIncludes(state, 'jets')).map(([type, model]) => {
    const idle = route && state.planes.some((p) => p.route === null && p.type === type);
    const inRange = !route || canServe(route, model);
    const unlocked = planeUnlocked(state, model);
    const compare = leaseAvailable && !idle;
    const signing = compare ? planeCosts(state, type).signing : model.price;
    const detail = !inRange ? 'Reichweite zu gering'
      : idle ? 'Aus Hangar einsetzen'
      : !unlocked ? `Entwicklung oder Jahr ${model.unlockYear}`
      : state.cash < signing ? `Zu wenig Geld · ${money(signing)}`
      : compare ? 'Kauf oder Leasing' : `Kaufen · ${money(model.price)}`;
    const enabled = inRange && (idle || (unlocked && state.cash >= signing));
    const quoteLease = compare && state.cash < model.price;
    return { type, detail, enabled, compare, idle: Boolean(idle), quoteLease };
  });
}

function planePreview(type, size, sprite = planeSpriteNames[type], color = THEME.color.gate) {
  return spritePreview(sprite, size, (ctx, center) => {
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(-Math.PI / 2);
    drawPlaneSymbol(ctx, center / 2, color, 3);
    ctx.restore();
  });
}

function routeModelContent(option, model, preview, plan, forecastId) {
  const { compare, idle, quoteLease, detail } = option;
  const badge = idle ? 'Aus Hangar' : compare ? quoteLease ? 'Bei Leasing' : 'Bei Kauf' : money(model.price);
  const heading = el('span', { class: 'route-model-heading' }, preview,
    el('span', { class: 'route-model-info' }, el('b', {}, model.name),
      el('small', {}, `${int(model.seats)} Sitze · ${int(model.range)} km`)),
    plan ? el('small', { class: 'route-model-badge' }, badge) : null);
  if (!plan) return [heading, el('small', { class: 'route-model-unavailable' }, detail)];

  const seats = signed(plan.after.seats - plan.before.seats, int);
  const delta = plan.after.profit - plan.before.profit;
  const profit = plan.after.profit;
  return [heading, el('span', { class: 'route-model-forecast', id: forecastId },
    el('span', {}, seats + ' Sitze'),
    el('span', { class: delta < 0 ? 'route-model-loss' : delta > 0 ? 'route-model-gain' : null }, signed(delta, money)),
    el('b', { class: profit < 0 ? 'route-model-loss' : profit > 0 ? 'route-model-gain' : null }, 'Route ' + money(profit)))];
}

function modelButton(option, action, ctx, plan = null) {
  const { type, detail, enabled, compare } = option;
  const model = CONFIG.planes[type];
  const intent = { ...action, planeType: type };
  const choose = () => compare ? ctx.openAcquisition(intent) : ctx.dispatch(intent);
  if (action.type === 'addPlane') {
    const forecastId = `route-model-${action.routeId}-${type}`;
    return el('button', { class: 'btn route-model', disabled: enabled ? null : '',
      'aria-label': `${model.name} · ${detail}`, 'aria-describedby': plan ? `route-forecast-title ${forecastId}` : null,
      onclick: choose }, ...routeModelContent(option, model, planePreview(type, 72), plan, forecastId));
  }
  return el('button', { class: 'btn fleet-model illustrated', disabled: enabled ? null : '',
    onclick: choose }, planePreview(type, 96),
    el('span', { class: 'fleet-model-label' },
      el('b', {}, model.name),
      el('small', {}, `${int(model.seats)} Sitze · ${int(model.range)} km`),
      el('small', {}, detail)));
}

export function acquisitionPanel(state, { planeType, routeId }, { choose, close }) {
  const model = CONFIG.planes[planeType];
  const route = routeById(state, routeId);
  const { purchase, signing, maintenance, leaseWeek } = planeCosts(state, planeType, route);
  const weeks = CONFIG.fleet.lease.comparisonWeeks;
  const choices = [
    { label: 'Kaufen', leased: false, today: purchase, weekly: maintenance,
      addedValue: resaleAtAge(planeType, 0), residual: resaleAtAge(planeType, weeks) },
    { label: 'Leasen', leased: true, today: signing, weekly: maintenance + leaseWeek, addedValue: 0, residual: 0 },
  ];
  const seasonalCost = ({ today, weekly, residual }) => today + weekly * weeks - residual;
  const scale = Math.max(...choices.map(seasonalCost));
  return [
    el('h2', {}, model.name + ' · Kauf oder Leasing'),
    el('div', { class: 'acquisition-model' }, planePreview(planeType, 136),
      el('div', {}, el('b', {}, `${int(model.seats)} Sitze · ${int(model.range)} km`),
        el('p', { class: 'muted' }, (route ? routeName(route) : 'Flugzeug für den Hangar') + ' · Kasse ' + exactPrice(state.cash)))),
    el('div', { class: 'acquisition-choices' }, ...choices.map((choice) => {
      const { label, leased, today, weekly, addedValue, residual } = choice;
      const affordable = state.cash >= today;
      const schedule = route ? fleetForecast(state, route, planeType, { leased }) : null;
      const profit = schedule ? schedule.after.profit - schedule.before.profit : null;
      return el('section', { class: 'acquisition-choice' },
        el('h3', {}, label),
        row('Heute', exactPrice(today)),
        row('Pro Woche', exactPrice(weekly)),
        profit !== null ? row('Routenergebnis / Wo. zusätzlich', signed(profit, money), profit < 0 ? 'bad' : 'good') : null,
        el('div', { class: 'acquisition-value' },
          el('span', {}, 'Änderung des Unternehmenswerts'),
          el('strong', {}, exactPrice(addedValue - today))),
        row(leased ? 'Rückgabe nach ' + weeks + ' Wo.' : 'Verkauf nach ' + weeks + ' Wo.', exactPrice(residual)),
        row(`Nach ${weeks} Wochen`, exactPrice(seasonalCost(choice))),
        el('meter', { class: 'acquisition-meter', min: 0, max: scale, value: seasonalCost(choice),
          'aria-label': 'Kosten nach ' + weeks + ' Wochen' }),
        el('button', { class: 'btn wide accent', disabled: affordable ? null : '', onclick: () => choose(leased) },
          affordable ? label + ' · ' + exactPrice(today) : 'Zu wenig Geld'));
    })),
    el('p', { class: 'muted' }, 'Eigene Flugzeuge verlieren mit jeder Woche etwas an Wert. Der Vergleich enthält Wartung und den Wert bei Verkauf oder Rückgabe. Treibstoff, Flughafengebühren und Verwaltung kommen hinzu.'),
    el('button', { class: 'btn wide', onclick: close }, 'Abbrechen'),
  ];
}

export function hangarPanel(state, retire, close) {
  return [
    el('h2', {}, 'Hangar'),
    ...state.planes.filter((plane) => plane.route === null).map((plane) => {
      const model = CONFIG.planes[plane.type];
      const { leaseWeek } = planeCosts(state, plane.type);
      const resale = planeResale(state, plane);
      return el('div', { class: 'row' },
        el('div', {}, el('b', {}, model.name + ' #' + plane.id),
          el('p', { class: 'muted' }, plane.leased ? money(leaseWeek) + ' Leasingrate pro Woche' : money(resale) + ' bei Verkauf')),
        el('button', { class: 'btn', onclick: () => retire(plane) }, plane.leased ? 'Zurückgeben' : 'Verkaufen'));
    }),
    el('button', { class: 'btn wide', onclick: close }, 'Schließen'),
  ];
}

export function movePanel(state, planeId, ctx) {
  const plane = state.planes.find((p) => p.id === planeId);
  const model = CONFIG.planes[plane.type];
  const targets = state.routes.filter((r) => r.id !== plane.route && canServe(r, model));
  return [
    el('h2', {}, `${model.name} #${plane.id} verschieben`),
    el('p', {}, `Wähle eine Route in Reichweite (bis ${int(model.range)} km).`),
    el('p', { class: 'muted' }, 'Laufende Flüge enden vor der Umrüstung.'),
    el('div', { class: 'fleet-choices' }, ...targets.map((r) =>
      el('button', { class: 'btn wide', onclick: () => {
        if (ctx.dispatch({ type: 'movePlane', planeId, routeId: r.id }).ok) ctx.closeModal();
      } }, routeName(r)))),
    el('button', { class: 'btn wide ghost', onclick: ctx.closeModal }, 'Abbrechen'),
  ];
}

function routeMonth(number, monthly) {
  if (!monthly) {
    return el('p', { class: 'muted route-month-pending' }, 'Bilanz nach dem ersten Monat');
  }
  const loss = monthly.profit < 0;
  const costs = monthly.fuel === null
    ? [row('Kosten gesamt', money(monthly.costs))]
    : [row('Treibstoff', money(monthly.fuel)), row('Fixkosten', money(monthly.fixed))];
  return el('section', { class: 'route-month' },
    el('h4', {}, `Monat ${number} · Bilanz`),
    row(loss ? 'Verlust' : 'Gewinn', money(monthly.profit), loss ? 'bad' : 'good'),
    row('Umsatz', money(monthly.revenue)), ...costs);
}

/** Returns [key, buildFn] for the route panel. */
export function routePanel(state, routeId, ctx) {
  const r = routeById(state, routeId);
  if (!r) return null;
  const planes = planesOnRoute(state, r.id);
  const dist = distanceKm(r.a, r.b);
  const options = fleetOptions(state, r);
  const fleet = planes.map((p) => ({
    id: p.id,
    type: p.type,
    leased: p.leased,
    pending: routeById(state, p.pendingRoute),
    refit: p.mode === 'refit',
    canMove: p.pendingRoute === null && state.routes.some((q) => q !== r && canServe(q, CONFIG.planes[p.type])),
  }));
  const wAB = waitingFor(state, r.a, r.b);
  const wBA = waitingFor(state, r.b, r.a);
  const lw = r.lastWeek;
  const monthNo = state.lastMonth?.no;
  const monthly = state.lastMonth?.routes?.find((route) => route.id === r.id);
  const lastProfit = lw ? routeProfit(lw) : null;
  const load = lw && lw.seats > 0 ? Math.round((100 * lw.boarded) / lw.seats) : null;
  const { demand, diverted } = weeklyRouteMarket(state, r);
  const rival = rivalOnRoute(state, r.a, r.b);
  const upcoming = rivalNotice(state);
  const rivalWeeks = upcoming && pairKey(r.a, r.b) === pairKey(upcoming.a, upcoming.b) ? upcoming.weeks : null;
  const weeklySeats = seatsPerWeek(r, planes, state);
  const priceLock = chapterRestriction(state, 'finance');
  const key = JSON.stringify([r.id, fleet.map((p) => [p.id, p.type, p.leased, p.pending?.id, p.refit, p.canMove]),
    options, wAB, wBA, lw, ctx.confirmClose, demand, weeklySeats, state.development.upgrades, r.tier, monthNo, monthly, priceLock, rival, rivalWeeks, diverted]);
  const build = () => {
    return [
      el('div', { class: 'side-head' },
        el('span', { class: 'swatch', style: `background:${routeColor(r)}` }),
        el('h3', {}, routeName(r)),
        el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
      el('p', { class: 'muted' }, `${int(dist)} km`),
      routeMonth(monthNo, monthly),
      row('Ticketpreis', exactPrice(fare(dist, r.tier, state.profile))),
      rival ? rivalCard(r, diverted) : rivalWeeks !== null ? rivalCard(r, null, rivalWeeks) : null,
      priceLock ? el('p', { class: 'muted' }, priceLock) : el('button', {
        class: 'btn wide', 'data-price-preview': '', onclick: () => ctx.openPrice(r.id),
      }, 'Preise vergleichen'),
      el('div', { class: 'planes' },
        el('div', { class: 'plane-count' }, el('span', { class: 'big' }, String(planes.length)), ` ${planes.length === 1 ? 'Flugzeug' : 'Flugzeuge'}`),
        el('button', { class: 'btn', onclick: () => ctx.dispatch({ type: 'unassignPlane', routeId: r.id }), disabled: planes.length === 0 ? '' : null }, '－')),
      el('div', { class: 'route-capacity' },
        row('Sitzplätze / Woche', int(weeklySeats), weeklySeats < demand ? 'bad' : 'good'),
        row('Nachfrage / Woche', int(demand)),
        el('meter', { min: 0, max: Math.max(1, demand, weeklySeats), value: weeklySeats,
          'aria-label': 'Sitzplätze im Verhältnis zur Nachfrage' })),
      ...fleet.map((p) => el('div', { class: 'row fleet-plane' },
        el('div', {}, el('b', {}, `${CONFIG.planes[p.type].name} #${p.id}`),
          p.leased ? el('span', { class: 'badge lease-badge' }, 'Leasing') : null,
          p.pending ? el('div', { class: 'muted' }, `Nach Landung: ${routeName(p.pending)}`)
            : p.refit ? el('div', { class: 'muted' }, 'In Umrüstung') : null),
        p.canMove ? el('button', { class: 'btn', 'aria-label': `${CONFIG.planes[p.type].name} #${p.id} verschieben`,
          onclick: () => ctx.openMove(p.id) }, 'Verschieben') : null)),
      el('h4', { id: 'route-forecast-title' }, 'Flugzeuge · Vorschau pro Woche'),
      el('div', { class: 'fleet-choices route-models' }, ...options.map(option => {
        const idle = option.idle ? state.planes.find(plane => plane.route === null && plane.type === option.type) : null;
        const plan = option.enabled ? fleetForecast(state, r, option.type, { idle, leased: option.quoteLease }) : null;
        return modelButton(option, { type: 'addPlane', routeId: r.id }, ctx, plan);
      })),
      el('h4', {}, 'Wartende Passagiere'),
      el('div', { class: 'row' }, el('span', {}, `${CITY[r.a].name} → ${CITY[r.b].name}`), el('b', {}, int(wAB))),
      el('div', { class: 'row' }, el('span', {}, `${CITY[r.b].name} → ${CITY[r.a].name}`), el('b', {}, int(wBA))),
      chapterIncludes(state, 'transfers') ? el('p', { class: 'muted' }, 'Zählt auch Umsteiger, die mit dieser Route weiterfliegen.') : null,
      el('h4', {}, 'Letzte Woche'),
      lw
        ? el('div', {},
          row('Passagiere', int(lw.pax)),
          lw.transfers > 0 ? row('davon Umsteiger', `${int(lw.transfers)} (${Math.round((100 * lw.transfers) / Math.max(1, lw.boarded))} %)`) : null,
          row('Auslastung', load === null ? '–' : `${load} %`),
          row('Umsatz', money(lw.revenue)),
          row('Treibstoff', `−${money(lw.fuel)}`),
          row('Fixkosten', `−${money(lw.fixed)}`),
          row(lastProfit < 0 ? 'Verlust' : 'Gewinn', money(lastProfit), lastProfit < 0 ? 'bad' : 'good'))
        : el('p', { class: 'muted' }, 'Die erste volle Woche läuft noch.'),
      ctx.confirmClose
        ? el('button', { class: 'btn wide danger', onclick: () => ctx.dispatch({ type: 'closeRoute', routeId: r.id }) }, 'Ja, Route schließen')
        : el('button', { class: 'btn wide ghost', onclick: ctx.askClose }, 'Route schließen'),
    ];
  };
  return [key, build];
}

function signed(value, format) {
  return (value > 0 ? '+' : '') + format(value);
}

function hubComparison(state, city) {
  const { capacity, nextCapacity, transfers, nextTransfers } = hubForecast(state, city);
  return el('div', { class: 'choice-metrics hub-quote' },
    row('Terminal-Plätze', `${int(capacity)} → ${int(nextCapacity)}`),
    row('Umsteige-Nachfrage / Wo.', `${int(transfers)} → ${int(nextTransfers)}`));
}

export function routeExpansionPanel(state, a, b, { addRoute, moreFlights, close }) {
  const { openingCost, first, alternative } = routeExpansionForecast(state, a, b);
  const delta = alternative ? alternative.plan.after.profit - alternative.plan.before.profit : null;
  return [
    el('h2', {}, 'Streckenausbau vergleichen'),
    el('p', { class: 'muted' }, 'Schätzung für Direktflüge. Wochenwerte enthalten Betriebskosten der Route.'),
    el('div', { class: 'profile-cards route-choices' },
      el('section', {},
        el('h3', {}, 'Neue Route'),
        el('strong', {}, routeName({ a, b })),
        row('Eröffnung heute', money(openingCost)),
        first ? el('div', {},
          row(`${first.leased ? 'Leasingstart' : 'Flugzeug heute'} · ${CONFIG.planes[first.type].name}`, money(first.today)),
          row('Direktnachfrage / Wo.', int(first.after.demand)),
          row('Sitzplätze / Wo.', int(first.after.seats)),
          row('Routenergebnis / Wo.', money(first.after.profit), first.after.profit < 0 ? 'bad' : 'good'),
          first.today + openingCost > state.cash ? el('p', { class: 'muted' }, 'Für das Flugzeug fehlt Geld.') : null)
          : el('p', { class: 'muted' }, 'Kein verfügbares Flugzeug erreicht das Ziel. Die Route bleibt zunächst ohne Flüge.'),
        el('button', { class: 'btn wide accent', onclick: addRoute }, 'Route eröffnen')),
      el('section', {},
        el('h3', {}, 'Mehr Takt'),
        alternative ? el('div', {},
          el('strong', {}, routeName(alternative.route)),
          row(`${alternative.plan.leased ? 'Leasingstart' : 'Flugzeug heute'} · ${CONFIG.planes[alternative.plan.type].name}`, money(alternative.plan.today)),
          row('Direktnachfrage / Wo.', int(alternative.plan.after.demand)),
          row('Sitzplätze / Wo.', `${int(alternative.plan.before.seats)} → ${int(alternative.plan.after.seats)}`),
          row('Zusätzlich / Wo.', signed(delta, money), delta < 0 ? 'bad' : 'good'),
          el('button', { class: 'btn wide', onclick: () => moreFlights(alternative.route.id) }, 'Zur bestehenden Route'))
          : el('p', { class: 'muted' }, 'Ab diesem Flughafen lässt sich derzeit keine bestehende Route verstärken.'))),
    el('button', { class: 'btn wide', onclick: close }, 'Abbrechen'),
  ];
}

function terminalStages(city, upgrades) {
  return el('div', { class: 'terminal-stages', 'aria-label': 'Terminal-Ausbaustufen' },
    ...[1, 2, 3].map(level => {
      const built = level <= upgrades.terminal;
      const possible = level <= city.size;
      return el('div', { class: 'terminal-stage' + (built ? ' built' : '') },
        spritePreview(terminalSpriteName(level), 144, (ctx, center) => {
          disk(ctx, center, center, 18 + level * 6, THEME.color.paper, THEME.color.ink, 2);
        }),
        el('b', {}, 'Stufe ' + int(level)),
        el('small', {}, built ? null : icon('lock', 12),
          built ? 'Gebaut' : possible ? money(CONFIG.airports.upgrades.terminal.price * level) : 'Hier gesperrt'));
    }));
}

function airportUpgradeCard(state, city, upgrade, forecast, dispatch) {
  const { kind, name, price, max, available } = upgrade;
  const { level, next, before, after } = airportUpgradeEffect(state, city, kind);
  const artwork = kind === 'terminal' ? terminalSpriteName(next) : airportFacilitySpriteNames[kind];
  const labels = {
    terminal: 'Warteplätze',
    gates: 'Gleichzeitig abfertigen',
    runway: 'Abfertigungstempo',
    lounge: 'Erlös je Ankunft',
    marketing: 'Nachfrage ab ' + CITY[city].name,
    hangar: 'Wartung je verbundener Route',
  };
  const unit = kind === 'lounge' ? ' €' : ['runway', 'marketing', 'hangar'].includes(kind) ? ' %' : '';
  const compare = (current, upgraded, suffix) =>
    int(current) + (next === level ? '' : ' → ' + int(upgraded)) + suffix;
  const service = stage => Math.round(100 * (1 + stage * CONFIG.airports.loungeService));
  const payback = forecast?.paybackWeeks;
  return el('button', {
    class: 'btn airport-upgrade' + (level ? ' built' : ''), disabled: available ? null : '', 'data-upgrade': kind,
    onclick: () => dispatch({ type: 'upgradeAirport', city, kind }),
  },
  spritePreview(artwork, 112, (ctx, center) => drawAirportUpgradeSymbol(ctx, center, kind)),
  el('span', { class: 'airport-upgrade-copy' },
    el('span', { class: 'airport-upgrade-title' }, el('b', {}, name), el('small', {}, 'Stufe ' + level + '/' + max)),
    el('small', { class: 'airport-effect' }, labels[kind], el('strong', {}, compare(before, after, unit))),
    kind === 'lounge' ? el('small', { class: 'airport-effect' }, 'Servicewirkung',
      el('strong', {}, compare(service(level), service(next), ' %'))) : null,
    forecast && price !== null ? el('small', { class: 'investment-return' }, payback
      ? '+' + money(forecast.weeklyBenefit) + '/Wo. · ab ' + int(payback) + (payback === 1 ? ' Woche' : ' Wochen')
      : 'Kein geschätzter Wochenvorteil.') : null),
  el('span', { class: 'airport-upgrade-price' }, price === null ? 'Fertig' : money(price),
    price !== null && !available ? el('small', {}, 'Zu wenig Geld') : null));
}

export function airportPanel(state, id, ctx) {
  const ap = state.airports[id];
  if (!ap) return null;
  const c = CITY[id];
  const N = CONFIG.network;
  const cap = capacity(id, state);
  const { waiting: total, full, overloadDaysLeft } = queueStatus(ap, cap, state.rhythm);
  const connection = ap.connection;
  const connectionDays = connection ? Math.max(0, connection.due - state.lastDay) : null;
  const groups = new Map(); // "dest|next" -> n
  for (const b of ap.waiting) {
    const k = `${b.dest}|${b.next}`;
    groups.set(k, (groups.get(k) ?? 0) + b.n);
  }
  const routes = state.routes.filter((r) => r.a === id || r.b === id);
  const hub = state.hubs.includes(id);
  const A = CONFIG.airports;
  const airportLock = chapterRestriction(state, 'airports');
  const flightHint = chapterIncludes(state, 'jets') ? 'Setze mehr oder größere Flugzeuge ein.' : 'Setze mehr Flugzeuge ein.';
  const fullHint = flightHint + (airportLock ? '' : ' Du kannst auch das Terminal ausbauen.');
  const canHub = routes.length >= N.hubMinRoutes && ap.upgrades.terminal >= A.hubTerminalLevel;
  const forecasts = airportLock ? {} : investmentForecasts(state, id);
  const upgrades = airportLock ? [] : Object.entries(A.upgrades).map(([kind, def]) => {
    const price = upgradePrice(id, ap.upgrades, kind);
    return { kind, name: def.name, price, max: def.maxLevel ?? c.size, available: price !== null && state.cash >= price };
  });
  const key = JSON.stringify([id, total, cap, ap.upgrades, upgrades.map(u => u.available), forecasts,
    [...groups], state.routes.map(route => [route.id, route.tier]), state.hubs, state.development.upgrades, Math.round(state.reputation), state.lastDay, full, overloadDaysLeft, hub, state.cash >= N.hubCost, connectionDays, connection?.charged]);
  const sizeName = { 1: 'kleine Stadt', 2: 'mittlere Stadt', 3: 'Großstadt' }[c.size];
  const build = () => [
    el('div', { class: 'side-head' },
      symbol(id),
      el('h3', {}, c.name, hub ? el('span', { class: 'badge' }, 'Hub') : null),
      el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
    el('p', { class: 'muted' }, `${sizeName} · ${routes.length} ${routes.length === 1 ? 'Route' : 'Routen'}`),
    connection ? el('div', { class: 'connection-note' },
      el('strong', {}, 'Anschluss fehlt'),
      el('span', {}, connection.charged ? 'Reputation −' + CONFIG.cities.rhythm.reputationLoss
        : 'Reputation −' + CONFIG.cities.rhythm.reputationLoss + ' in ' + connectionDays + (connectionDays === 1 ? ' Tag' : ' Tagen')),
      el('small', {}, 'Ziehe eine Route nach ' + CITY[connection.dest].name + ' und setze ein Flugzeug ein.')) : null,
    el('div', { class: 'meter' }, el('div', { class: `meter-fill ${full ? 'bad' : total / cap > 0.7 ? 'warn' : ''}`, style: `width:${Math.min(100, (100 * total) / cap)}%` })),
    row('Terminalplätze belegt', `${int(total)} / ${int(cap)}`, full ? 'bad' : ''),
    full ? el('p', { class: 'warn-text' }, overloadDaysLeft === 0
      ? 'Terminal voll. Die Reputation sinkt. ' + fullHint
      : `Terminal voll. Noch ${overloadDaysLeft} ${overloadDaysLeft === 1 ? 'Tag' : 'Tage'} bis zum Rufverlust. ` + fullHint) : null,
    airportLock ? el('p', { class: 'muted' }, 'Flughafenausbau und Hubs: ' + airportLock) : el('h4', {}, 'Flughafen ausbauen'),
    !airportLock ? terminalStages(c, ap.upgrades) : null,
    ...upgrades.map(upgrade => airportUpgradeCard(state, id, upgrade, forecasts[upgrade.kind], ctx.dispatch)),
    el('h4', {}, 'Wartend nach Ziel'),
    groups.size === 0
      ? el('p', { class: 'muted' }, routes.length ? 'Niemand wartet.' : 'Ziehe eine Route von hier zu einer anderen Stadt.')
      : el('div', {}, ...[...groups].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => {
        const [dest, next] = k.split('|');
        return el('div', { class: 'destination-queue' },
          el('div', { class: 'row' },
            el('span', {}, symbol(dest), ` ${CITY[dest].name}`, next !== dest ? el('small', { class: 'via' }, ` über ${CITY[next].name}`) : null),
            el('b', {}, int(n))),
          el('div', { class: 'meter', 'aria-hidden': 'true' }, el('div', { class: 'meter-fill',
            style: `width:${Math.min(100, 100 * n / cap)}%;background:${destinationColor(dest)}` })));
      })),
    !airportLock ? el('h4', {}, 'Hub') : null,
    airportLock ? null : hub
      ? el('p', {}, `Umsteiger bringen hier +${Math.round(N.hubBonus * 100)} % Erlös. Das Terminal hat +${Math.round(N.hubCapacityBonus * 100)} % Plätze. Mehr Reisende wählen Verbindungen über ${c.name}. Gebühr: ${money(N.hubFeePerWeek)} pro Woche.`)
      : el('div', {},
        el('p', { class: 'muted' }, canHub
          ? `Ein Hub bringt +${Math.round(N.hubBonus * 100)} % Erlös je Umsteiger. Zusätzliche Nachfrage kann Platz im Terminal und in Flugzeugen beanspruchen.`
          : `Ein Hub braucht ${N.hubMinRoutes} Routen und Terminal-Stufe ${A.hubTerminalLevel}.`),
        canHub ? hubComparison(state, id) : null,
        el('button', {
          class: 'btn wide accent',
          disabled: !canHub || state.cash < N.hubCost ? '' : null,
          onclick: () => ctx.dispatch({ type: 'makeHub', city: id }),
        }, `Zum Hub machen · ${money(N.hubCost)}`),
        el('p', { class: 'muted' }, `Danach ${money(N.hubFeePerWeek)} Gebühr pro Woche.`)),
  ];
  return [key, build];
}

export function fleetBar(state, ctx) {
  const options = fleetOptions(state);
  const hangar = state.planes.filter((p) => p.route === null);
  const flying = state.planes.length - hangar.length;
  const sell = hangar[0];
  const sellValue = sell ? planeResale(state, sell) : 0;
  const key = JSON.stringify([options, hangar.length, flying, sell?.id, sell?.type, sell?.leased, sellValue]);
  const build = () => [
    el('div', { class: 'fleet-info' },
      el('span', { class: 'fleet-icon' }, icon('plane', 22)),
      el('span', {}, el('b', {}, String(flying)), ' im Einsatz · ', el('b', {}, String(hangar.length)), ' im Hangar')),
    ...options.map((option) => modelButton(option, { type: 'buyPlane' }, ctx)),
    hangar.length > 1 ? el('button', { class: 'btn fleet-model ghost', onclick: ctx.openHangar }, 'Hangar öffnen')
      : sell ? el('button', { class: 'btn fleet-model ghost', onclick: () => ctx.retirePlane(sell) },
      el('b', {}, CONFIG.planes[sell.type].name + (sell.leased ? ' zurückgeben' : ' verkaufen')),
      el('small', {}, sell.leased ? 'Spart ' + money(planeCosts(state, sell.type).leaseWeek) + ' pro Woche'
        : '+' + money(sellValue))) : null,
  ];
  return [key, build];
}

function reportTabs(active, show) {
  return el('div', { class: 'report-tabs', role: 'group', 'aria-label': 'Bilanzzeitraum' },
    ...[['month', 'Monat'], ['year', 'Jahr']].map(([period, name]) =>
      el('button', { class: 'btn' + (active === period ? ' accent' : ''), 'aria-pressed': String(active === period),
        onclick: () => show(period) }, name)));
}

export function yearReport(state, ctx, closed = false) {
  const year = closed ? state.lastYear : state.year;
  const first = (year.number - 1) * CONFIG.time.weeksPerYear;
  const empty = year.lastWeek < year.firstWeek;
  const firstWeek = year.firstWeek - first;
  const lastWeek = year.lastWeek - first;
  const period = 'Woche ' + firstWeek + (firstWeek === lastWeek ? '' : ' bis ' + lastWeek);
  const profit = year.revenue - year.costs;
  const growth = year.endValue - year.startValue;
  const routes = Object.values(year.routes).sort((a, b) => (b.revenue - b.costs) - (a.revenue - a.costs) || a.id - b.id);
  const scale = Math.max(1, year.revenue, year.costs);
  const routeResult = (label, route) => {
    const result = route.revenue - route.costs;
    return el('div', { class: 'year-route' },
      el('span', { class: 'muted' }, label),
      el('b', {}, el('i', { class: 'swatch', style: 'background:' + THEME.routes[route.colorIndex % THEME.routes.length] }),
        routeName(route)), el('span', { class: result < 0 ? 'year-loss' : 'year-profit' }, money(result)));
  };
  return [
    el('h2', {}, 'Jahresbilanz · Jahr ' + year.number),
    reportTabs('year', ctx.show),
    state.lastYear ? el('div', { class: 'report-tabs year-select', role: 'group', 'aria-label': 'Jahr wählen' },
      el('button', { class: 'btn' + (closed ? '' : ' accent'), 'aria-pressed': String(!closed), onclick: () => ctx.show('year') }, 'Laufendes Jahr'),
      el('button', { class: 'btn' + (closed ? ' accent' : ''), 'aria-pressed': String(closed), onclick: () => ctx.show('closed') },
        'Abschluss Jahr ' + state.lastYear.number)) : null,
    empty ? el('p', {}, 'Die erste Wochenbilanz füllt diese Übersicht.') : el('div', { class: 'year-report' },
      el('p', { class: 'muted' }, period + (closed ? '' : ' · bisher')),
      row('Umsatz', money(year.revenue)),
      el('progress', { class: 'year-revenue', max: scale, value: year.revenue, 'aria-label': 'Umsatz' }),
      row('Betriebskosten', money(year.costs)),
      el('progress', { class: 'year-costs', max: scale, value: year.costs, 'aria-label': 'Betriebskosten' }),
      row(profit < 0 ? 'Verlust' : 'Gewinn', money(profit), profit < 0 ? 'bad total' : 'good total'),
      el('h4', { class: 'report-h' }, 'Unternehmenswert'),
      row(money(year.startValue) + ' → ' + money(year.endValue), money(growth), growth < 0 ? 'bad' : 'good'),
      routes.length ? el('div', { class: 'year-routes' },
        routeResult(routes.length === 1 ? 'Einzige Route' : 'Beste Route', routes[0]),
        routes.length > 1 ? routeResult('Schwächste Route', routes.at(-1)) : null) : null),
    el('button', { class: 'btn wide accent', onclick: ctx.closeModal }, 'Weiterspielen'),
  ];
}

/** Monthly report (modal content). */
export function monthReport(state, ctx) {
  const m = state.lastMonth;
  if (!m) {
    return [
      el('h2', {}, 'Monatsbilanz'),
      reportTabs('month', ctx.show),
      el('p', {}, `Die erste Monatsbilanz erscheint nach ${CONFIG.report.weeksPerMonth} Wochen.`),
      el('button', { class: 'btn wide', onclick: ctx.closeModal }, 'Schließen'),
    ];
  }
  const t = m.totals;
  const routes = [...m.routes].sort((a, b) => b.profit - a.profit);
  const weakest = routes.length > 1 ? routes[routes.length - 1].id : null;
  const scale = Math.max(1, ...routes.map(({ profit }) => Math.abs(profit)));
  return [
    el('h2', {}, `Monatsbilanz ${m.no}`),
    reportTabs('month', ctx.show),
    el('p', { class: 'muted' }, `Letzte ${CONFIG.report.weeksPerMonth} Wochen · ${int(t.delivered)} Passagiere am Ziel · ${int(t.transfers ?? 0)} Umstiege`),
    row('Ticketumsatz', money(t.revenue - (t.loungeRevenue ?? 0))),
    t.loungeRevenue ? row('Lounge-Erlöse', money(t.loungeRevenue)) : null,
    row('Treibstoff', `−${money(t.fuel)}`),
    row('Wartung', `−${money(t.maintenance)}`),
    t.leasing ? row('Leasingraten', `−${money(t.leasing)}`) : null,
    row('Slotgebühren', `−${money(t.slots)}`),
    t.hubs ? row('Hub-Gebühren', `−${money(t.hubs)}`) : null,
    row('Verwaltung', `−${money(t.overhead)}`),
    el('p', { class: 'muted' }, usesFreePlayOverhead(state)
      ? `Die Grundgebühr deckt ${CONFIG.economy.freeIncludedPlanes} Flugzeuge ab. Für jedes weitere Flugzeug zahlst du einen Beitrag.`
      : state.profile === 'classic' ? 'Die Airline zahlt eine feste Verwaltungspauschale.'
        : 'Die Verwaltung berechnet einen Grundbetrag und einen Beitrag pro Flugzeug.'),
    t.loanInterest ? row('Kreditzinsen', money(-t.loanInterest)) : null,
    t.loanPrincipal ? row('Kredit getilgt', money(t.loanPrincipal)) : null,
    row(t.profit < 0 ? 'Verlust' : 'Gewinn', money(t.profit), t.profit < 0 ? 'bad total' : 'good total'),
    el('h4', { class: 'report-h' }, 'Routen nach Gewinn'),
    el('div', { class: 'report' },
      el('div', { class: 'report-row head' }, el('span', {}, 'Route'), el('span', {}, 'Pass.'), el('span', {}, 'Ausl.'), el('span', {}, 'Gewinn')),
      ...routes.map((r) => el('div', { class: `report-row ${r.id === weakest ? 'weak' : ''}` },
        el('span', { class: 'report-name' },
          el('i', { class: 'swatch', style: `background:${THEME.routes[r.colorIndex % THEME.routes.length]}` }),
          `${CITY[r.a].name} – ${CITY[r.b].name}`,
          r.id === weakest ? el('em', {}, 'schwächste') : null),
        el('span', {}, int(r.pax)),
        el('span', {}, `${Math.round(r.load * 100)} %`),
        el('b', { class: r.profit < 0 ? 'neg' : '' }, money(r.profit),
          el('meter', { class: 'profit-meter' + (r.profit < 0 ? ' neg' : ''), min: 0, max: scale,
            value: Math.abs(r.profit), 'aria-hidden': 'true' }))))),
    weakest !== null
      ? el('p', { class: 'muted' }, 'Tipp: Setze bei der schwächsten Route weniger Flugzeuge ein oder ändere den Ticketpreis.')
      : null,
    el('button', { class: 'btn wide accent', onclick: ctx.closeModal }, 'Weiterspielen'),
  ];
}

export function scenarioResult(state, progress, { retry, next, nextLocked, loss, menu }) {
  const { name, delivered, stars, targets, value, valueTarget } = progress;
  return [
    el('h2', {}, stars ? 'Kapitel geschafft' : 'Kapitel beendet'),
    el('p', {}, name + ' · ' + stars + ' von ' + targets.length + ' Sternen'),
    loss ? el('p', { class: 'warn-text' }, loss) : null,
    row(progress.passengerLabel ?? 'Passagiere am Ziel', int(delivered)),
    valueTarget ? row('Unternehmenswert', exactPrice(value)) : null,
    el('ul', { class: 'result-targets' }, ...targets.map((target, i) => {
      const missing = Math.max(0, target - delivered);
      const valueMissing = valueTarget && i === targets.length - 1 ? Math.max(0, valueTarget - value) : 0;
      const earned = !loss && i < stars;
      return el('li', {},
        el('strong', {}, el('span', { class: earned ? 'result-star earned' : 'result-star', 'aria-hidden': 'true' },
          icon('star', 16)), ' Stern ' + (i + 1) + ' · ' + int(target)),
        el('span', {}, loss ? 'Nicht gewertet' : missing || valueMissing
          ? 'Es fehlen ' + [missing ? int(missing) + ' Passagiere' : null,
            valueMissing ? exactPrice(valueMissing) + ' Unternehmenswert' : null].filter(Boolean).join(' und ')
          : 'Erreicht'));
    })),
    state.lastWeek ? row('Gewinn letzte Woche', money(state.lastWeek.profit), state.lastWeek.profit < 0 ? 'bad' : 'good') : null,
    row('Reputation', int(state.reputation) + ' / ' + CONFIG.reputation.max),
    el('button', { class: 'btn wide accent', onclick: retry }, 'Noch einmal spielen'),
    next ? el('button', { class: 'btn wide', onclick: next }, 'Nächstes Kapitel spielen') : null,
    nextLocked ? el('p', { class: 'muted' }, 'Erreiche einen Stern, um das nächste Kapitel freizuschalten.') : null,
    el('button', { class: 'btn wide', onclick: menu }, 'Hauptmenü'),
  ];
}

export function companyPanel(state, freeRecord, close) {
  const parts = companyValueBreakdown(state);
  return [
    el('h2', {}, 'Unternehmenswert'),
    row('Gesamtwert', exactPrice(parts.total)),
    row('Kasse', exactPrice(parts.cash)),
    row('Eigene Flugzeuge · Verkaufswert', exactPrice(parts.fleet)),
    row('Flughafenausbau · Baukosten', exactPrice(parts.airports)),
    row('Restschuld', exactPrice(-parts.loan)),
    state.lastWeek ? row('Gewinn letzte Woche', exactPrice(state.lastWeek.profit), state.lastWeek.profit < 0 ? 'bad' : 'good') : null,
    el('h3', {}, 'Verlauf je Woche'),
    valueChart(state.company.history),
    el('div', { class: 'value-range muted' },
      el('span', {}, exactPrice(state.company.history[0].value)),
      el('span', {}, exactPrice(state.company.history.at(-1).value))),
    row('Bestwert dieser Partie', exactPrice(state.company.best)),
    state.mode === 'free' && freeRecord ? row('Bestwert im Freien Spiel', exactPrice(freeRecord)) : null,
    state.company.starTarget ? row('Zielwert für den dritten Stern', exactPrice(state.company.starTarget)) : null,
    el('button', { class: 'btn wide', onclick: close }, 'Schließen'),
  ];
}

function drawPriceCurve(canvas, estimates, selected) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width / 2;
  const height = canvas.height / 2;
  const color = THEME.color;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const baseline = height - 24;
  const minPrice = estimates[0].price;
  const priceRange = Math.max(1, estimates.at(-1).price - minPrice);
  const peak = Math.max(1, ...estimates.map(({ demand }) => demand));
  const points = estimates.map(estimate => ({
    x: 34 + (estimate.price - minPrice) / priceRange * (width - 68),
    y: baseline - estimate.demand / peak * (baseline - 25),
    estimate,
  }));
  ctx.lineWidth = 1;
  ctx.strokeStyle = color.panelLine;
  ctx.beginPath();
  ctx.moveTo(10, baseline);
  ctx.lineTo(width - 10, baseline);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color.accent;
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.font = '600 12px ' + THEME.font;
  ctx.textAlign = 'center';
  for (const { x, y, estimate } of points) {
    ctx.beginPath();
    ctx.arc(x, y, estimate === selected ? 5 : 3, 0, Math.PI * 2);
    ctx.fillStyle = color.accent;
    ctx.fill();
    ctx.fillStyle = color.ink;
    ctx.fillText(int(estimate.demand), x, y - 10);
    ctx.fillText(exactPrice(estimate.price), x, height - 5);
  }
}

function rivalCard(route, diverted = null, weeks = null) {
  return el('div', { class: 'rival-card' },
    el('div', { class: 'rival-card-heading' },
      planePreview(CONFIG.competition.model, 84, rivalPlaneSpriteName, THEME.color.rival),
      row(CONFIG.competition.name, exactPrice(rivalPrice(route.a, route.b)))),
    weeks !== null ? el('small', {}, weeks === 1 ? 'Geplanter Start in 1 Woche' : `Geplanter Start in ${int(weeks)} Wochen`) : null,
    diverted === null ? null : el('small', {}, `Rund ${int(diverted)} deiner Direktbuchungen pro Woche gehen an die Konkurrenz.`));
}

export function pricePanel(state, route, { apply, close }) {
  const rival = rivalOnRoute(state, route.a, route.b);
  const estimates = priceForecast(state, route);
  const current = estimates.find(estimate => estimate.tier === route.tier);
  const canvas = el('canvas', { class: 'price-curve', width: 840, height: 220, role: 'img',
    'aria-label': 'Nachfrage pro Woche. ' + estimates.map(({ price, demand }) =>
      int(demand) + ' Passagiere bei ' + exactPrice(price)).join('. ') });
  const metrics = el('div', { class: 'price-metrics', 'aria-live': 'polite' });
  const tierText = el('strong', { class: 'price-choice' });
  const slider = el('input', { id: 'route-price-slider', type: 'range', min: 0, max: estimates.length - 1, step: 1,
    value: P.tiers.indexOf(route.tier), oninput: () => refresh() });
  const compare = (before, after, format) => before === after ? format(after) : format(before) + ' → ' + format(after);

  function refresh() {
    const next = estimates[Number(slider.value)];
    tierText.textContent = P[next.tier].name + ' · ' + exactPrice(next.price);
    slider.setAttribute('aria-valuetext', tierText.textContent);
    metrics.replaceChildren(
      row('Nachfrage', compare(current.demand, next.demand, int)),
      rival ? row('Buchungen an Konkurrenz', compare(current.diverted, next.diverted, int)) : null,
      row('Auslastung', compare(current.load, next.load, n => int(n) + ' %')),
      row('Umsatz', compare(current.revenue, next.revenue, money)),
      row('Routengewinn', compare(current.profit, next.profit, money), next.profit < 0 ? 'bad' : 'good'),
      el('p', { class: 'muted' }, TIER_HINT[next.tier]));
    drawPriceCurve(canvas, estimates, next);
  }
  refresh();
  return [
    el('h2', {}, 'Ticketpreis vergleichen'),
    el('p', { class: 'muted' }, routeName(route)),
    rival ? rivalCard(route) : null,
    el('h3', {}, 'Nachfrage pro Woche'),
    canvas,
    el('div', { class: 'price-control' }, el('label', { for: slider.id }, 'Preisstufe'), tierText, slider),
    el('h3', {}, 'Vorschau pro Woche'),
    metrics,
    el('p', { class: 'muted' }, 'Schätzung für Direktflüge mit der aktuellen Flotte.'),
    el('div', { class: 'price-actions' },
      el('button', { class: 'btn wide', onclick: close }, 'Abbrechen'),
      el('button', { class: 'btn wide accent', onclick: () => apply(estimates[Number(slider.value)].tier) }, 'Preis übernehmen')),
  ];
}

function financeWarning(state, forecast, showRoute) {
  const cause = bankruptcyCause(state);
  const weeks = forecast === 1 ? '1 Woche' : `${int(forecast)} Wochen`;
  let detail = null;
  let label = null;
  if (cause?.kind === 'route') {
    label = Object.hasOwn(state.lastWeek, 'lossSource') ? 'Größter Einzelverlust' : 'Größter erfasster Routenverlust';
    detail = row(`${routeName(cause)} · letzte Woche`, money(-cause.loss), 'bad');
  } else if (cause?.kind === 'hangar') {
    label = 'Größter Einzelverlust';
    detail = row(`${CONFIG.planes[cause.type].name} #${cause.id} · im Hangar letzte Woche`, money(-cause.loss), 'bad');
  } else if (cause) {
    label = 'Größter laufender Fixposten';
    const labels = { overhead: 'Verwaltung', loan: 'Kredit', hubs: 'Hub-Gebühren' };
    detail = row(`${labels[cause.kind]} · pro Woche`, money(-cause.loss), 'bad');
  }
  return el('section', { class: 'finance-warning' },
    el('small', { class: 'finance-warning-status' }, state.cash < 0 ? 'Kasse im Minus' : 'Kasse unter Druck'),
    el('strong', {}, `Pleite in ${weeks} bei gleichem Verlauf`),
    label ? el('small', {}, label) : null,
    detail,
    cause?.kind === 'route' && routeById(state, cause.id)
      ? el('button', { class: 'btn wide', onclick: () => showRoute(cause.id) }, 'Zur Route') : null);
}

export function financePanel(state, { confirm, request, close, showRoute }) {
  const { amount, termWeeks, interestPerWeek } = CONFIG.economy.loan;
  const forecast = bankruptcyWarning(state);
  const loan = state.loanBalance;
  const restriction = chapterRestriction(state, 'finance');
  const leasing = weeklyLeasing(state);
  const payment = loanPayment(loan || amount);
  return [
    el('h2', {}, confirm ? 'Kredit aufnehmen?' : 'Finanzen'),
    el('p', {}, CONFIG.profiles[state.profile].name),
    row('Kasse', money(state.cash), state.cash < 0 ? 'bad' : ''),
    row('Verwaltung pro Woche', money(weeklyOverhead(state))),
    leasing ? row('Leasingraten pro Woche', money(leasing)) : null,
    forecast !== null ? financeWarning(state, forecast, showRoute) : null,
    el('h3', {}, 'Kredit'),
    restriction ? el('p', { class: 'muted' }, restriction) : row(loan ? 'Restschuld' : 'Kreditbetrag', money(loan || amount)),
    restriction ? null : row('Tilgung pro Woche', money(payment.principal)),
    restriction ? null : row('Zinsen nächste Woche', money(payment.interest)),
    restriction ? null : el('p', { class: 'muted' }, (interestPerWeek * 100).toLocaleString('de-DE') + ' % Zins auf die Restschuld pro Woche. Laufzeit bei Aufnahme: ' + termWeeks + ' Wochen.'),
    !loan && !restriction ? el('button', { class: 'btn wide accent', onclick: request }, confirm ? 'Kredit verbindlich aufnehmen' : 'Kredit aufnehmen') : null,
    el('button', { class: 'btn wide', onclick: close }, confirm ? 'Abbrechen' : 'Schließen'),
  ];
}

export function reputationPanel(state, close) {
  const quote = serviceQuote(state);
  const airports = state.unlocked.filter((id) => state.airports[id].full);
  const refused = (state.week.gaveUp ?? 0) + (state.week.rejected ?? 0);
  return [
    el('h2', {}, 'Reputation'),
    row('Reputation', int(state.reputation) + ' / ' + CONFIG.reputation.max),
    row('Service-Quote', quote === null ? 'Noch keine Daten' : int(quote * 100) + ' %'),
    row('Diese Woche aufgegeben oder abgewiesen', int(refused)),
    el('p', {}, airports.length ? 'Volle Terminals: ' + airports.map((id) => CITY[id].name).join(', ') + '.' : 'Kein Terminal ist voll.'),
    el('p', {}, 'Ankünfte stärken die Reputation. Lange Wartezeiten und überfüllte Terminals schwächen sie. Günstige Tickets zählen bei Ankünften stärker.'),
    el('button', { class: 'btn wide accent', onclick: close }, 'Schließen'),
  ];
}

export function developmentPanel(state, { buy, close }) {
  const impacts = developmentImpacts(state);
  const best = Math.max(0, ...Object.entries(impacts)
    .filter(([id]) => !developmentReason(state, id)).map(([, impact]) => impact));
  const { branches, nodes, passengers, profitTarget, profitPoints } = CONFIG.development;
  const { points, milestones } = state.development;
  const next = passengers[milestones];
  const pointsLabel = points === 1 ? 'Entwicklungspunkt verfügbar' : 'Entwicklungspunkte verfügbar';
  return [
    el('h2', {}, 'Airline-Entwicklung'),
    el('p', {}, int(points) + ' ' + pointsLabel),
    el('p', { class: 'muted' }, next
      ? 'Nächster Meilenstein: ' + int(state.stats.delivered) + ' / ' + int(next) + ' beförderte Passagiere.'
      : 'Alle Passagier-Meilensteine erreicht.'),
    el('p', { class: 'muted' }, 'Ab ' + money(profitTarget) + ' Jahresgewinn erhältst du ' + int(profitPoints) + ' Entwicklungspunkte.'),
    el('div', { class: 'development-tree' },
      ...branches.map(({ name, nodes: ids }) => el('section', {},
        el('h3', {}, name),
        ...ids.map((id, index) => {
          const node = nodes[id];
          const bought = hasDevelopment(state, id);
          const reason = developmentReason(state, id);
          const price = int(node.cost) + (node.cost === 1 ? ' Punkt' : ' Punkte');
          const impact = impacts[id];
          const leading = !reason && best > 0 && impact === best;
          return el('article', { class: 'development-node' + (index ? ' child-node' : '') + (leading ? ' leading' : '') },
            el('strong', {}, icon(bought ? 'chart' : reason ? 'lock' : 'development', 16), node.name), el('p', {}, node.desc),
            !bought && impact !== undefined && state.routes.length ? el('p', { class: 'route-effect' },
              `≈ ${signed(impact, money)} / Woche auf Direktflügen`) : null,
            el('button', { class: 'btn wide', disabled: reason ? '' : null, onclick: () => buy(id) },
              bought ? 'Entwickelt' : 'Entwickeln · ' + price),
            !bought && reason ? el('small', {}, reason) : null);
        })))),
    el('button', { class: 'btn wide', onclick: close }, 'Schließen'),
  ];
}
