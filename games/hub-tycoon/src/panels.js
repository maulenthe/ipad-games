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
import { acquisitionQuote } from './sim/acquisition.js';
import { canServe, planeCosts, planeName, planeResale, planeUnlocked, seatsPerWeek } from './sim/fleet.js';
import { planesOnRoute, routeById, serviceQuote } from './sim/state.js';
import { money, int, days, span } from './sim/format.js';

import { developmentReason, hasDevelopment } from './sim/development.js';
import { upgradePrice } from './sim/airport.js';
import { bankruptcyCause, companyValueBreakdown, loanPayment, routeProfit, weeklyLeasing, weeklyOverhead } from './sim/finance.js';
import { chapterIncludes, chapterRestriction } from './sim/scenarios.js';
import { featureRestriction, featureUnlocked } from './sim/progress.js';
import { developmentImpacts, fleetForecast, hubForecast, priceForecast, rivalChoice, routeForecast } from './sim/route-forecast.js';
import { dearerPercent, rivalDaysLeft, rivalNotice, rivalOnRoute, rivalPrice } from './sim/competition.js';
import { fare } from './sim/flights.js';
import { airportUpgradeEffect, weeklyTravellers } from './sim/investments.js';
import { connectionBonus } from './sim/city-rhythm.js';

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

const models = Object.entries(CONFIG.planes);

// Open "Details" sections survive the rebuild of a panel.
const openDetails = new Set();
function details(id, label, ...content) {
  const node = el('details', { class: 'more', open: openDetails.has(id) ? '' : null }, el('summary', {}, label), ...content);
  node.addEventListener('toggle', () => { if (node.open) openDetails.add(id); else openDetails.delete(id); });
  return node;
}
const routeName = (r) => `${CITY[r.a].name} – ${CITY[r.b].name}`;

function fleetOptions(state, route = null) {
  return models.filter(([type]) => type === 'turboprop' || featureUnlocked(state, 'jets')).map(([type, model]) => {
    const idle = route && state.planes.some((p) => p.route === null && p.type === type);
    const inRange = !route || canServe(route, model);
    const unlocked = planeUnlocked(state, model);
    const compare = !idle;
    const signing = compare ? planeCosts(state, type).signing : model.price;
    const detail = !inRange ? 'Reichweite zu gering'
      : idle ? 'Aus Hangar einsetzen'
      : !unlocked ? `Entwicklung oder Monat ${model.unlockYear}`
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
  const { choices, recommendLease, weeks } = acquisitionQuote(state, planeType, route);
  return [
    el('h2', {}, model.name + ' · Kauf oder Leasing'),
    el('div', { class: 'acquisition-model' }, planePreview(planeType, 136),
      el('div', {}, el('b', {}, `${int(model.seats)} Sitze · ${int(model.range)} km`),
        el('p', { class: 'muted' }, (route ? routeName(route) : 'Flugzeug für den Hangar') + ' · Kasse ' + exactPrice(state.cash)))),
    el('div', { class: 'acquisition-choices' }, ...choices.map(({ leased, today, weekly, gain, affordable }) => {
      const label = leased ? 'Leasen' : 'Kaufen';
      return el('section', { class: 'acquisition-choice' },
        el('h3', {}, label),
        row('Heute', exactPrice(today)),
        row('Pro Tag', exactPrice(weekly)),
        row('Bringt pro Tag', gain === null ? 'Erst auf einer Route' : signed(gain, money), gain < 0 ? 'bad' : 'good'),
        el('button', { class: 'btn wide accent', disabled: affordable ? null : '', onclick: () => choose(leased) },
          affordable ? label : 'Zu wenig Geld'));
    })),
    el('p', { class: 'muted' }, recommendLease
      ? 'Leasing schont deine Kasse und kostet dafür jeden Tag mehr.'
      : `Kaufen ist über ${weeks} Tage günstiger und das Flugzeug gehört dir.`),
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
        el('div', {}, el('b', {}, '„' + planeName(plane) + '“ · ' + model.name),
          el('p', { class: 'muted' }, plane.leased ? money(leaseWeek) + ' Leasingrate pro Tag' : money(resale) + ' bei Verkauf')),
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
    return el('p', { class: 'muted route-month-pending' }, 'Bilanz nach der ersten Woche');
  }
  const loss = monthly.profit < 0;
  const costs = monthly.fuel === null
    ? [row('Kosten gesamt', money(monthly.costs))]
    : [row('Flugkosten', money(monthly.fuel)), row('Fixkosten', money(monthly.fixed))];
  return el('section', { class: 'route-month' },
    el('h4', {}, `Woche ${number} · Bilanz`),
    row(loss ? 'Verlust' : 'Gewinn', money(monthly.profit), loss ? 'bad' : 'good'),
    row('Umsatz', money(monthly.revenue)), ...costs);
}

/**
 * One calculation, two columns: the plan for a week and what the last week really brought.
 * passengers × ticket = revenue · flights × cost per flight · fixed costs · profit.
 */
function routeCalc(plan, lw) {
  const cell = (value, cls) => el('b', { class: cls ?? null }, value);
  const tone = (n) => n < 0 ? 'bad' : 'good';
  const last = (value, cls) => cell(lw ? value() : '–', lw ? cls?.() : null);
  const note = (text) => el('small', { class: 'calc-note' }, text);
  const euro = (n) => signed(n, exactPrice);
  const perFlight = plan.flights ? Math.round(plan.flightCosts / plan.flights / 10) * 10 : 0;
  const lastProfit = lw ? routeProfit(lw) : 0;
  return el('div', { class: 'calc', role: 'table', 'aria-label': 'Rechnung der Route pro Tag' },
    el('span', {}), el('small', {}, 'Plan'), el('small', {}, 'Gestern'),
    el('span', {}, 'Fluggäste'), cell(int(plan.passengers)), last(() => int(lw.pax)),
    note(`${int(plan.seats)} Sitze pro Tag · ${plan.load} % voll`),
    el('span', {}, 'Umsatz'), cell(exactPrice(plan.revenue)), last(() => exactPrice(lw.revenue)),
    note(`Fluggäste × Ticket ${exactPrice(plan.ticket)}`),
    el('span', {}, 'Flugkosten'), cell(euro(-plan.flightCosts)), last(() => euro(-lw.fuel)),
    note(`${int(plan.flights)} Flüge × ${exactPrice(perFlight)}`),
    el('span', {}, 'Fixkosten'), cell(euro(-plan.fixed)), last(() => euro(-lw.fixed)),
    note('Flugzeuge und Route, auch ohne Flug'),
    el('span', { class: 'calc-total' }, 'Gewinn'),
    cell(euro(plan.profit), 'calc-total ' + tone(plan.profit)),
    last(() => euro(lastProfit), () => 'calc-total ' + tone(lastProfit)));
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
    name: planeName(p),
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
  const plan = routeForecast(state, r);
  const fullAt = [r.a, r.b].find(city => state.airports[city].full) ?? null;
  const { demand, diverted } = plan;
  const rival = rivalOnRoute(state, r.a, r.b);
  const upcoming = rivalNotice(state);
  const rivalWeeks = upcoming && pairKey(r.a, r.b) === pairKey(upcoming.a, upcoming.b) ? upcoming.weeks : null;
  const weeklySeats = seatsPerWeek(r, planes, state);
  const key = JSON.stringify([r.id, fleet.map((p) => [p.id, p.type, p.leased, p.pending?.id, p.refit, p.canMove]), openDetails.has('route'),
    options, wAB, wBA, lw, ctx.confirmClose, demand, weeklySeats, state.development.upgrades, r.price, plan, fullAt, monthNo, monthly, rival, rivalWeeks, diverted,
    rivalDaysLeft(state)]);
  const build = () => {
    const U = CONFIG.ui;
    const waiting = wAB + wBA;
    // One verdict for the route: do the seats fit the demand?
    const verdict = planes.length === 0 ? ['bad', 'Kein Flugzeug. Hier wartet man vergeblich.']
      : fullAt ? ['warn', `Terminal ${CITY[fullAt].name} ist voll. Reisende gehen verloren: Du verdienst weniger als geplant.`]
      : weeklySeats < demand * U.routeTightShare ? ['warn', 'Zu wenig Sitze. Setze ein Flugzeug ein oder erhöhe den Preis.']
        : weeklySeats > demand * U.routeEmptyShare ? ['', 'Viele leere Sitze. Senke den Preis oder ziehe ein Flugzeug ab.']
          : ['good', 'Sitze und Nachfrage passen zusammen.'];
    return [
      el('div', { class: 'side-head' },
        el('span', { class: 'swatch', style: `background:${routeColor(r)}` }),
        el('h3', {}, routeName(r)),
        el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
      el('div', { class: 'route-status' },
        el('span', { class: 'big' }, int(waiting)), ' warten',
        el('span', { class: 'muted' }, ` · ${int(dist)} km · ${int(demand)} wollen pro Tag fliegen`)),
      el('p', { class: 'route-verdict ' + verdict[0] }, verdict[1]),
      planes.length ? routeCalc(plan, lw) : null,
      el('button', { class: 'btn wide', 'data-price-preview': '', onclick: () => ctx.openPrice(r.id) },
        `Ticketpreis ändern · ${exactPrice(plan.ticket)}`),
      rival ? rivalCard(state, r, { diverted }) : rivalWeeks !== null ? rivalCard(state, r, { weeks: rivalWeeks }) : null,
      el('div', { class: 'planes' },
        el('div', { class: 'plane-count' }, el('span', { class: 'big' }, String(planes.length)), ` ${planes.length === 1 ? 'Flugzeug' : 'Flugzeuge'}`),
        el('button', { class: 'btn', 'aria-label': 'Ein Flugzeug in den Hangar stellen',
          onclick: () => ctx.dispatch({ type: 'unassignPlane', routeId: r.id }), disabled: planes.length === 0 ? '' : null }, '－')),
      ...fleet.map((p) => el('div', { class: 'row fleet-plane' },
        el('div', {}, el('b', {}, `„${p.name}“`), el('span', { class: 'muted' }, '\u00a0· ' + CONFIG.planes[p.type].name),
          p.leased ? el('span', { class: 'badge lease-badge' }, 'Leasing') : null,
          p.pending ? el('div', { class: 'muted' }, `Nach Landung: ${routeName(p.pending)}`)
            : p.refit ? el('div', { class: 'muted' }, 'In Umrüstung') : null),
        p.canMove ? el('button', { class: 'btn', 'aria-label': `${p.name} verschieben`,
          onclick: () => ctx.openMove(p.id) }, 'Verschieben') : null)),
      el('h4', { id: 'route-forecast-title' }, 'Flugzeug einsetzen · Vorschau pro Tag'),
      el('div', { class: 'fleet-choices route-models' }, ...options.map(option => {
        const idle = option.idle ? state.planes.find(plane => plane.route === null && plane.type === option.type) : null;
        const plan = option.enabled ? fleetForecast(state, r, option.type, { idle, leased: option.quoteLease }) : null;
        return modelButton(option, { type: 'addPlane', routeId: r.id }, ctx, plan);
      })),
      details('route', 'Details',
        el('div', { class: 'row' }, el('span', {}, `${CITY[r.a].name} → ${CITY[r.b].name}`), el('b', {}, int(wAB))),
        el('div', { class: 'row' }, el('span', {}, `${CITY[r.b].name} → ${CITY[r.a].name}`), el('b', {}, int(wBA))),
        chapterIncludes(state, 'transfers') ? el('p', { class: 'muted' }, 'Zählt auch Umsteiger, die mit dieser Route weiterfliegen.') : null,
        lw?.transfers > 0 ? row('Umsteiger gestern', `${int(lw.transfers)} (${Math.round((100 * lw.transfers) / Math.max(1, lw.boarded))} %)`) : null,
        monthly ? routeMonth(monthNo, monthly) : null,
        ctx.confirmClose
          ? el('button', { class: 'btn wide danger', onclick: () => ctx.dispatch({ type: 'closeRoute', routeId: r.id }) }, 'Ja, Route schließen')
          : el('button', { class: 'btn wide ghost', onclick: ctx.askClose }, 'Route schließen')),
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
    row('Warteplätze', `${int(capacity)} → ${int(nextCapacity)}`),
    row('Umsteiger pro Tag', `${int(transfers)} → ${int(nextTransfers)}`));
}

/** One upgrade, one benefit: the number before and after. */
function airportUpgradeCard(state, city, upgrade, dispatch) {
  const { kind, name, price, max, available } = upgrade;
  const { level, next, before, after } = airportUpgradeEffect(state, city, kind);
  const artwork = kind === 'terminal' ? terminalSpriteName(next) : airportFacilitySpriteNames[kind];
  const labels = { terminal: 'Warteplätze', runway: 'Flüge pro Tag', marketing: 'Reisende pro Tag' };
  const effect = next === level ? int(before)
    : kind === 'runway' && after === before ? `Abfertigung ${Math.round(CONFIG.airports.runwaySpeed * 100)} % schneller`
      : int(before) + ' → ' + int(after);
  return el('button', {
    class: 'btn airport-upgrade' + (level ? ' built' : ''), disabled: available ? null : '', 'data-upgrade': kind,
    onclick: () => dispatch({ type: 'upgradeAirport', city, kind }),
  },
  spritePreview(artwork, 112, (ctx, center) => drawAirportUpgradeSymbol(ctx, center, kind)),
  el('span', { class: 'airport-upgrade-copy' },
    el('span', { class: 'airport-upgrade-title' }, el('b', {}, name), el('small', {}, 'Stufe ' + level + '/' + max)),
    el('small', { class: 'airport-effect' }, labels[kind], el('strong', {}, effect))),
  el('span', { class: 'airport-upgrade-price' }, price === null ? 'Fertig' : money(price),
    price !== null && !available ? el('small', {}, 'Zu wenig Geld') : null));
}

export function airportPanel(state, id, ctx) {
  const ap = state.airports[id];
  if (!ap) return null;
  const c = CITY[id];
  const N = CONFIG.network;
  const cap = capacity(id, state);
  const { waiting: total, transfers, full, overloadDaysLeft } = queueStatus(ap, cap, state.rhythm);
  const connection = ap.connection;
  const bonus = connection ? connectionBonus(state, connection) : null;
  const groups = new Map(); // "dest|next" -> n
  const changing = new Map(); // … of these, passengers who change planes here
  for (const b of ap.waiting) {
    const k = `${b.dest}|${b.next}`;
    groups.set(k, (groups.get(k) ?? 0) + b.n);
    if (b.transfer) changing.set(k, (changing.get(k) ?? 0) + b.n);
  }
  const routes = state.routes.filter((r) => r.a === id || r.b === id);
  const hub = state.hubs.includes(id);
  const A = CONFIG.airports;
  const airportLock = featureRestriction(state, 'airports');
  const flightHint = featureUnlocked(state, 'jets') ? 'Setze mehr oder größere Flugzeuge ein.' : 'Setze mehr Flugzeuge ein.';
  const fullHint = flightHint + (airportLock ? '' : ' Du kannst auch das Terminal ausbauen.');
  const canHub = routes.length >= N.hubMinRoutes && ap.upgrades.terminal >= A.hubTerminalLevel;
  const upgrades = airportLock ? [] : Object.entries(A.upgrades).map(([kind, def]) => {
    const price = upgradePrice(id, ap.upgrades, kind);
    return { kind, name: def.name, price, max: def.maxLevel ?? c.size, available: price !== null && state.cash >= price };
  });
  // A crowded terminal shows its remedy next to the queue. Everything else waits behind "Ausbau und Hub".
  const crowded = full || total >= cap * CONFIG.ui.queueImpatientShare;
  const relief = crowded ? upgrades.find(upgrade => upgrade.kind === 'terminal' && upgrade.price !== null) ?? null : null;
  const hubLock = featureRestriction(state, 'hubs');
  const travellers = weeklyTravellers(state, id);
  const key = JSON.stringify([id, relief?.kind, openDetails.has('airport'), airportLock, hubLock, total, transfers, cap, travellers, ap.upgrades,
    upgrades.map(u => u.available), [...groups], state.routes.length, state.planes.length, state.hubs, full, overloadDaysLeft, hub,
    state.cash >= N.hubCost, bonus]);
  const sizeName = { 1: 'Kleine Stadt', 2: 'Mittlere Stadt', 3: 'Großstadt' }[c.size];
  const most = Math.max(1, ...groups.values());
  const build = () => [
    el('div', { class: 'side-head' },
      symbol(id),
      el('h3', {}, c.name, hub ? el('span', { class: 'badge' }, 'Hub') : null),
      el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
    el('div', { class: 'route-status' },
      el('span', { class: 'big' }, int(total)), ' warten',
      el('span', { class: 'muted' }, ` · ${int(cap)} Plätze`)),
    el('div', { class: 'meter' }, el('div', { class: `meter-fill ${full ? 'bad' : total / cap > 0.7 ? 'warn' : ''}`, style: `width:${Math.min(100, (100 * total) / cap)}%` })),
    full ? el('p', { class: 'warn-text' }, overloadDaysLeft === 0
      ? 'Terminal voll. Die Reputation sinkt. ' + fullHint
      : `Terminal voll. Noch ${span(overloadDaysLeft)} bis zum Rufverlust. ` + fullHint) : null,
    relief ? airportUpgradeCard(state, id, relief, ctx.dispatch) : null,
    connection ? el('div', { class: 'connection-note' },
      el('strong', {}, 'Anschluss fehlt'),
      el('span', {}, bonus > 0 ? `Der erste Flug bringt +${money(bonus)}. Der Bonus sinkt jeden Tag und ist in ${span(connection.due - state.lastDay, true)} weg.`
        : 'Kein Bonus mehr. Die Stadt wartet ohne Strafe.'),
      el('small', {}, 'Ziehe eine Route nach ' + CITY[connection.dest].name + ' und setze ein Flugzeug ein. Danach kommt die nächste Stadt.')) : null,
    groups.size === 0
      ? el('p', { class: 'muted' }, routes.length ? 'Niemand wartet.' : 'Ziehe eine Route von hier zu einer anderen Stadt.')
      : el('div', { class: 'destinations' }, ...[...groups].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => {
        const [dest, next] = k.split('|');
        return el('div', { class: 'destination-queue' },
          el('div', { class: 'row' },
            el('span', {}, symbol(dest), el('span', { class: 'destination-name' }, CITY[dest].name,
              next !== dest ? el('small', { class: 'via' }, `über ${CITY[next].name}`) : null,
              changing.has(k) ? el('small', { class: 'via' }, `${int(changing.get(k))} Umsteiger`) : null)),
            el('b', {}, int(n))),
          el('div', { class: 'meter', 'aria-hidden': 'true' }, el('div', { class: 'meter-fill',
            style: `width:${Math.min(100, 100 * n / most)}%;background:${destinationColor(dest)}` })));
      })),
    transfers > 0 ? el('p', { class: 'muted' }, `${int(transfers)} Umsteiger warten hier auf den nächsten Flug. Sie steigen um, bis sie am Ziel sind.`) : null,
    el('p', { class: 'muted' }, `${sizeName}: ${int(travellers)} Reisende pro Tag starten hier. Sie verteilen sich auf alle Ziele deines Netzes.`),
    CONFIG.cityQuips[id] ? el('p', { class: 'quip' }, '„' + CONFIG.cityQuips[id] + '“') : null,
    details('airport', 'Ausbau und Hub',
      el('h4', {}, 'Ausbau'),
      airportLock ? el('p', { class: 'muted' }, airportLock)
        : el('p', { class: 'muted' }, 'Der Ausbau macht diese eine Stadt stärker: mehr Platz, mehr Flüge, mehr Reisende.'),
      ...upgrades.filter(upgrade => upgrade !== relief).map(upgrade => airportUpgradeCard(state, id, upgrade, ctx.dispatch)),
      el('h4', {}, 'Hub'),
      hubLock ? el('p', { class: 'muted' }, hubLock) : hub
        ? el('p', {}, `${c.name} ist dein Umsteige-Knoten: doppelt so viele Umsteiger und +${Math.round(N.hubCapacityBonus * 100)} % Plätze. Gebühr: ${money(N.hubFeePerWeek)} pro Tag.`)
        : el('div', {},
          el('p', { class: 'muted' }, 'Ein Hub macht die Stadt zum Umsteige-Knoten für das ganze Netz: Doppelt so viele Reisende steigen hier um. Jeder Umsteiger zahlt je Flug ein Ticket.'),
          canHub ? hubComparison(state, id)
            : el('p', { class: 'muted' }, `Ein Hub braucht ${N.hubMinRoutes} Routen und Terminal-Stufe ${A.hubTerminalLevel}.`),
          el('button', {
            class: 'btn wide accent',
            disabled: !canHub || state.cash < N.hubCost ? '' : null,
            onclick: () => ctx.dispatch({ type: 'makeHub', city: id }),
          }, `Zum Hub machen · ${money(N.hubCost)}`),
          el('p', { class: 'muted' }, `Danach ${money(N.hubFeePerWeek)} Gebühr pro Tag.`))),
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
      el('small', {}, sell.leased ? 'Spart ' + money(planeCosts(state, sell.type).leaseWeek) + ' pro Tag'
        : '+' + money(sellValue))) : null,
  ];
  return [key, build];
}

function reportTabs(active, show) {
  return el('div', { class: 'report-tabs', role: 'group', 'aria-label': 'Bilanzzeitraum' },
    ...[['month', 'Woche'], ['year', 'Monat']].map(([period, name]) =>
      el('button', { class: 'btn' + (active === period ? ' accent' : ''), 'aria-pressed': String(active === period),
        onclick: () => show(period) }, name)));
}

export function yearReport(state, ctx, closed = false) {
  const year = closed ? state.lastYear : state.year;
  const first = (year.number - 1) * CONFIG.time.weeksPerYear;
  const empty = year.lastWeek < year.firstWeek;
  const firstWeek = year.firstWeek - first;
  const lastWeek = year.lastWeek - first;
  const period = 'Tag ' + firstWeek + (firstWeek === lastWeek ? '' : ' bis ' + lastWeek);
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
    el('h2', {}, 'Monatsbilanz · Monat ' + year.number),
    reportTabs('year', ctx.show),
    state.lastYear ? el('div', { class: 'report-tabs year-select', role: 'group', 'aria-label': 'Monat wählen' },
      el('button', { class: 'btn' + (closed ? '' : ' accent'), 'aria-pressed': String(!closed), onclick: () => ctx.show('year') }, 'Laufender Monat'),
      el('button', { class: 'btn' + (closed ? ' accent' : ''), 'aria-pressed': String(closed), onclick: () => ctx.show('closed') },
        'Abschluss Monat ' + state.lastYear.number)) : null,
    empty ? el('p', {}, 'Der erste Tagesabschluss füllt diese Übersicht.') : el('div', { class: 'year-report' },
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
      el('h2', {}, 'Wochenbilanz'),
      reportTabs('month', ctx.show),
      el('p', {}, `Die erste Wochenbilanz erscheint nach ${CONFIG.report.weeksPerMonth} Tagen.`),
      el('button', { class: 'btn wide', onclick: ctx.closeModal }, 'Schließen'),
    ];
  }
  const t = m.totals;
  const fixedParts = [['Flugzeuge', t.maintenance + (t.leasing ?? 0)], ['Routen', t.slots], ['Hubs', t.hubs ?? 0],
    ['Verwaltung', t.overhead], ['Zinsen', t.loanInterest ?? 0]];
  const fixed = fixedParts.reduce((sum, [, n]) => sum + n, 0);
  const routes = [...m.routes].sort((a, b) => b.profit - a.profit);
  const weakest = routes.length > 1 ? routes[routes.length - 1].id : null;
  const scale = Math.max(1, ...routes.map(({ profit }) => Math.abs(profit)));
  return [
    el('h2', {}, `Wochenbilanz ${m.no}`),
    reportTabs('month', ctx.show),
    el('p', { class: 'muted' }, `Letzte ${CONFIG.report.weeksPerMonth} Tage · ${int(t.delivered)} Passagiere am Ziel · ${int(t.transfers ?? 0)} Umstiege`),
    row('Umsatz', money(t.revenue)),
    row('Flugkosten', `−${money(t.fuel)}`),
    row('Fixkosten', `−${money(fixed)}`),
    el('p', { class: 'muted' }, 'Fixkosten: ' + fixedParts.filter(([, n]) => n).map(([name, n]) => `${name} ${money(n)}`).join(' · ')),
    t.bonus ? row('Prämien für Meilensteine', money(t.bonus)) : null,
    row(t.profit < 0 ? 'Verlust' : 'Gewinn', money(t.profit), t.profit < 0 ? 'bad total' : 'good total'),
    t.loanPrincipal ? el('p', { class: 'muted' }, `Dazu ${money(t.loanPrincipal)} Kredit getilgt.`) : null,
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
    state.lastWeek ? row('Gewinn gestern', money(state.lastWeek.profit), state.lastWeek.profit < 0 ? 'bad' : 'good') : null,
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
    state.lastWeek ? row('Gewinn gestern', exactPrice(state.lastWeek.profit), state.lastWeek.profit < 0 ? 'bad' : 'good') : null,
    el('h3', {}, 'Verlauf je Tag'),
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
  const low = Math.min(0, ...estimates.map(({ profit }) => profit));
  const span = Math.max(1, ...estimates.map(({ profit }) => profit)) - low;
  const points = estimates.map(estimate => ({
    x: 34 + (estimate.price - minPrice) / priceRange * (width - 68),
    y: baseline - (estimate.profit - low) / span * (baseline - 25),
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
    if (estimate === selected) ctx.fillText(money(estimate.profit), Math.max(44, Math.min(width - 44, x)), y - 10);
    ctx.fillText(exactPrice(estimate.ticket), x, height - 5);
  }
}

/** Rival on this route: both tickets, what it costs you, and the counter (stay not dearer for `beatDays`). */
function rivalCard(state, route, { diverted = null, weeks = null } = {}) {
  const C = CONFIG.competition;
  const theirs = rivalPrice(route.a, route.b);
  const dearer = dearerPercent(state, route.a, route.b, route.price);
  const left = weeks === null ? rivalDaysLeft(state) : C.beatDays;
  const effect = weeks !== null ? `Startet in ${days(weeks, true)}. Je 1 % teurer bucht 1 % deiner Reisenden bei ${C.name}.`
    : dearer === 0 ? 'Du bist nicht teurer: Niemand wechselt.'
      : `Du bist ${dearer} % teurer: ${diverted === null ? Math.min(dearer, C.maxShare * 100) + ' %' : int(diverted)} deiner Reisenden pro Tag buchen bei ${C.name}.`;
  const counter = dearer > 0 || weeks !== null
    ? `Gegenmittel: Ticket ${exactPrice(theirs)} oder weniger. Nach ${days(C.beatDays, true)} gibt ${C.name} auf.`
    : `Noch ${days(left)} nicht teurer, dann gibt ${C.name} auf.`;
  return el('div', { class: 'rival-card' },
    el('div', { class: 'rival-card-heading' },
      planePreview(C.model, 84, rivalPlaneSpriteName, THEME.color.rival),
      el('div', { class: 'rival-tickets' },
        row(C.name, exactPrice(theirs)),
        row('Dein Ticket', exactPrice(fare(distanceKm(route.a, route.b), route.price, state.profile))))),
    el('small', {}, effect),
    el('div', { class: 'rival-beat', role: 'img', 'aria-label': `${C.beatDays - left} von ${C.beatDays} Tagen geschafft` },
      ...Array.from({ length: C.beatDays }, (_, i) => el('span', { class: i < C.beatDays - left ? 'done' : '' }))),
    el('small', {}, counter));
}

/** Match the rival or stay dearer: both profits per day side by side, the better one marked. */
function rivalChoiceCard(state, route) {
  const choice = rivalChoice(state, route);
  if (!choice) return null;
  const { match, stay } = choice;
  const C = CONFIG.competition;
  const option = (label, estimate, note) => el('div', { class: 'rival-option' + (estimate.profit >= Math.max(match.profit, stay.profit) ? ' best' : '') },
    el('span', {}, `${label} · ${exactPrice(estimate.ticket)}`),
    el('strong', {}, signed(estimate.profit, money) + ' pro Tag'),
    el('small', {}, note));
  return el('div', { class: 'rival-choice', role: 'group', 'aria-label': 'Gewinn pro Tag: mitgehen oder bleiben' },
    option('Mitgehen', match, `Nach ${days(C.beatDays, true)} gibt ${C.name} auf.`),
    option('Bleiben', stay, `${C.name} bleibt.`));
}

export function pricePanel(state, route, { apply, close }) {
  const rival = rivalOnRoute(state, route.a, route.b);
  const estimates = priceForecast(state, route);
  const current = estimates.find(estimate => estimate.price === route.price);
  const best = estimates.reduce((top, estimate) => estimate.profit > top.profit ? estimate : top);
  const canvas = el('canvas', { class: 'price-curve', width: 840, height: 220, role: 'img',
    'aria-label': 'Gewinn pro Tag je Ticketpreis. ' + estimates.map(({ ticket, profit }) =>
      money(profit) + ' bei ' + exactPrice(ticket)).join('. ') });
  const metrics = el('div', { class: 'price-metrics', 'aria-live': 'polite' });
  const priceText = el('strong', { class: 'price-choice' });
  const slider = el('input', { id: 'route-price-slider', type: 'range', min: 0, max: estimates.length - 1, step: 1,
    value: estimates.indexOf(current), oninput: () => refresh() });
  const compare = (before, after, format) => before === after ? format(after) : format(before) + ' → ' + format(after);

  function refresh() {
    const next = estimates[Number(slider.value)];
    priceText.textContent = exactPrice(next.ticket) + (next.price === P.normal ? ' · Normalpreis' : ` · ${signed(next.price - P.normal, int)} %`);
    slider.setAttribute('aria-valuetext', priceText.textContent);
    metrics.replaceChildren(...[
      row('Wollen fliegen', compare(current.demand, next.demand, int)),
      rival ? row('Buchungen an Konkurrenz', compare(current.diverted, next.diverted, int)) : null,
      row(`Fluggäste (${int(next.seats)} Sitze)`, compare(current.passengers, next.passengers, int)),
      row('Umsatz', compare(current.revenue, next.revenue, money)),
      row('Kosten', money(next.costs)),
      row('Gewinn pro Tag', compare(current.profit, next.profit, money), next.profit < 0 ? 'bad total' : 'good total'),
      rival ? el('p', { class: 'rival-hint' }, dearerPercent(state, route.a, route.b, next.price) === 0
        ? `Nicht teurer als ${CONFIG.competition.name}: Nach ${days(CONFIG.competition.beatDays, true)} gibt sie auf.`
        : `Teurer als ${CONFIG.competition.name}: Sie bleibt und nimmt dir Reisende.`) : null,
      el('p', { class: 'muted' }, next === best ? 'Dieser Preis bringt mit deinen Flugzeugen den höchsten Gewinn.'
        : next.demand > next.seats ? 'Mehr Reisende als Sitze: Ein höherer Preis kostet dich keine Fluggäste.'
          : 'Leere Sitze: Ein niedrigerer Preis füllt die Flugzeuge.')].filter(Boolean));
    drawPriceCurve(canvas, estimates, next);
  }
  refresh();
  return [
    el('h2', {}, 'Ticketpreis · ' + routeName(route)),
    el('p', { class: 'muted' }, '10 % teurer: 10 % weniger Reisende. Die Kurve zeigt den Gewinn pro Tag.'),
    rival ? rivalCard(state, route) : null,
    rivalChoiceCard(state, route),
    canvas,
    el('div', { class: 'price-control' }, el('label', { for: slider.id }, 'Ticketpreis'), priceText, slider),
    metrics,
    el('div', { class: 'price-actions' },
      el('button', { class: 'btn wide', onclick: close }, 'Abbrechen'),
      el('button', { class: 'btn wide accent', onclick: () => apply(estimates[Number(slider.value)].price) }, 'Preis übernehmen')),
  ];
}

function financeWarning(state, forecast, showRoute) {
  const cause = bankruptcyCause(state);
  const weeks = days(forecast, true);
  let detail = null;
  let label = null;
  if (cause?.kind === 'route') {
    label = Object.hasOwn(state.lastWeek, 'lossSource') ? 'Größter Einzelverlust' : 'Größter erfasster Routenverlust';
    detail = row(`${routeName(cause)} · gestern`, money(-cause.loss), 'bad');
  } else if (cause?.kind === 'hangar') {
    label = 'Größter Einzelverlust';
    detail = row(`${CONFIG.planes[cause.type].name} #${cause.id} · im Hangar gestern`, money(-cause.loss), 'bad');
  } else if (cause) {
    label = 'Größter laufender Fixposten';
    const labels = { overhead: 'Verwaltung', loan: 'Kredit', hubs: 'Hub-Gebühren' };
    detail = row(`${labels[cause.kind]} · pro Tag`, money(-cause.loss), 'bad');
  }
  return el('section', { class: 'finance-warning' },
    el('small', { class: 'finance-warning-status' }, state.cash < 0 ? 'Kasse im Minus' : 'Kasse unter Druck'),
    el('strong', {}, `Pleite in ${weeks} bei gleichem Verlauf`),
    label ? el('small', {}, label) : null,
    detail,
    cause?.kind === 'route' && routeById(state, cause.id)
      ? el('button', { class: 'btn wide', onclick: () => showRoute(cause.id) }, 'Zur Route') : null);
}

export function financePanel(state, { confirm, forecast, request, close, showRoute }) {
  const { amount, termWeeks } = CONFIG.economy.loan;
  const loan = state.loanBalance;
  const restriction = chapterRestriction(state, 'finance');
  const leasing = weeklyLeasing(state);
  const payment = loanPayment(loan || amount);
  const perWeek = payment.principal + payment.interest;
  return [
    el('h2', {}, confirm ? 'Kredit aufnehmen?' : 'Finanzen'),
    el('p', {}, CONFIG.profiles[state.profile].name),
    row('Kasse', money(state.cash), state.cash < 0 ? 'bad' : ''),
    row('Verwaltung pro Tag', money(weeklyOverhead())),
    leasing ? row('Leasingraten pro Tag', money(leasing)) : null,
    forecast !== null ? financeWarning(state, forecast, showRoute) : null,
    el('h3', {}, 'Kredit'),
    restriction ? el('p', { class: 'muted' }, restriction) : row(loan ? 'Restschuld' : 'Kreditbetrag', money(loan || amount)),
    restriction ? null : row('Rate pro Tag', money(perWeek)),
    restriction ? null : el('p', { class: 'muted' }, loan
      ? `Davon ${money(payment.principal)} Tilgung und ${money(payment.interest)} Zinsen. Noch ${Math.ceil(loan / payment.principal)} Tage.`
      : `Die Bank leiht dir einmal ${money(amount)}. Du zahlst ${termWeeks} Tage lang ${money(perWeek)} pro Tag zurück: ${money(payment.principal)} Tilgung und ${money(payment.interest)} Zinsen. Ein Kredit lohnt sich, wenn ein neues Flugzeug mehr als ${money(perWeek)} pro Tag bringt.`),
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
    row('Heute aufgegeben oder abgewiesen', int(refused)),
    el('p', {}, airports.length ? 'Volle Terminals: ' + airports.map((id) => CITY[id].name).join(', ') + '.' : 'Kein Terminal ist voll.'),
    el('p', {}, 'Ankünfte stärken die Reputation. Lange Wartezeiten und überfüllte Terminals schwächen sie.'),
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
    el('p', { class: 'muted' }, 'Ab ' + money(profitTarget) + ' Gewinn in einem Monat (28 Tage) erhältst du ' + int(profitPoints) + (profitPoints === 1 ? ' Entwicklungspunkt.' : ' Entwicklungspunkte.')),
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
              `≈ ${signed(impact, money)} / Tag auf Direktflügen`) : null,
            el('button', { class: 'btn wide', disabled: reason ? '' : null, onclick: () => buy(id) },
              bought ? 'Entwickelt' : 'Entwickeln · ' + price),
            !bought && reason ? el('small', {}, reason) : null);
        })))),
    el('button', { class: 'btn wide', onclick: close }, 'Schließen'),
  ];
}
