// Side-panel and fleet-bar content (DOM only, reads state, dispatches actions).
import { CONFIG } from './config.js';
import { el, icon } from './ui.js';
import { symbolIcon } from './shapes.js';
import { routeColor } from './render.js';
import { airportPicture } from './airport-view.js';
import { CITY, distanceKm, pairKey } from './sim/geo.js';
import { capacity, queueStatus } from './sim/demand.js';
import { acquisitionQuote } from './sim/acquisition.js';
import { canServe, planeCosts, planeName, planeResale, planeUnlocked, seatsPerWeek, TO_HANGAR } from './sim/fleet.js';
import { planesOnRoute, routeById, waitingFor } from './sim/state.js';
import { money, int, span, decimal, days } from './sim/format.js';
import { cityPassengers, cityRings, ringText, upgradePrice } from './sim/airport.js';
import { routeProfit } from './sim/finance.js';
import { featureRestriction, featureUnlocked } from './sim/progress.js';
import { fleetForecast, hubForecast, ringRoute, routeForecast, seatVerdict } from './sim/route-forecast.js';
import { rivalDaysLeft, rivalNotice, rivalOnRoute } from './sim/competition.js';
import { airportUpgradeEffect, weeklyTravellers } from './sim/investments.js';
import { connectionBonus } from './sim/city-rhythm.js';
import { fanFactor, rewardText, wishesAt, wishText } from './sim/wishes.js';
import { nextHop } from './sim/network.js';
import { hangarCost } from './sim/statement.js';
import { waitingLines } from './sim/queue-symbols.js';
import { currentSwing, swingText } from './sim/swings.js';
import { THEME } from './theme.js';
import { row, exactPrice, routeName, planePreview, signed, details, openDetails, keyNumbers, euro } from './panel-kit.js';
import { rivalCard } from './price-panel.js';
import { planeHelps, planeLoses, priceFix, queueClears, queuePlaneOffer, unseatedAdvice, unseatedFix } from './sim/price-advice.js';

function symbol(cityId) {
  return symbolIcon(cityId);
}

const models = Object.entries(CONFIG.planes);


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
      el('small', {}, enabled ? `${int(model.seats)} Sitze · ${int(model.range)} km` : detail)));
}

/** The first sentence of an advice: the panel shows the finding, the button below it shows the remedy. */
const firstSentence = text => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;

/** The demand swing that touches one of `cities`, as one line: announced ("in 5 Std.") or running ("noch 1 Tag"). */
function swingNote(state, cities) {
  const swing = currentSwing(state);
  if (!swing || !cities.includes(swing.city)) return null;
  const when = state.lastDay < swing.from ? `in ${span(swing.from - state.lastDay, true)}` : `noch ${span(swing.until - state.lastDay)}`;
  return el('p', { class: 'route-verdict ' + (swing.factor > 1 ? 'good' : 'warn'), 'data-swing': '' }, `${swingText(swing)} · ${when}`);
}

/**
 * Buy or lease (Gesellschafter 20.12.: „lohnt es sich?“). The player picks the route first; then both ways show
 * exactly that route: profit per day before → after, how full the seats are, the days until the price is earned.
 */
export function acquisitionPanel(state, { planeType, routeId }, { choose, pick, close }) {
  const model = CONFIG.planes[planeType];
  const route = routeById(state, routeId);
  const { choices, recommend, ranking, best, worst } = acquisitionQuote(state, planeType, route);
  const head = el('div', { class: 'acquisition-model' }, planePreview(planeType, 136),
    el('div', {}, el('h2', {}, model.name), el('p', { class: 'muted' }, `${int(model.seats)} Sitze · ${int(model.range)} km`)));
  const routeLine = (r) => [el('span', { class: 'swatch', style: `background:${routeColor(r)}` }), el('b', {}, routeName(r))];
  if (!route && ranking.length) {
    // No route chosen: the best and the weakest route for this aircraft, the others behind one tap.
    const offer = ({ route: r, gain }, label) => el('button', { class: 'btn acquisition-route', onclick: () => pick(r.id) },
      el('span', { class: 'acquisition-route-name' }, ...routeLine(r), label ? el('small', {}, label) : null),
      el('span', { class: 'acquisition-gain ' + (gain < 0 ? 'bad' : 'good') }, euro(gain), el('small', {}, 'pro Tag')));
    const rest = ranking.slice(1, -1);
    return [
      head,
      el('p', {}, 'Auf welcher Route soll es fliegen?'),
      offer(best, worst ? 'bringt am meisten' : null),
      worst ? offer(worst, 'bringt am wenigsten') : null,
      rest.length ? details('acquisition-routes', `${rest.length} weitere ${rest.length === 1 ? 'Route' : 'Routen'}`, ...rest.map(entry => offer(entry))) : null,
      el('button', { class: 'btn wide', onclick: close }, 'Abbrechen'),
    ];
  }
  const [buy] = choices;
  const short = choices.some(c => c.affordable && c.short && c.gain > 0);
  // A forecast with two ends (CEO 20.12.): the demand of today … the demand with the best reputation.
  const wide = (low, high) => high - low >= Math.max(CONFIG.acquisition.spanMin, CONFIG.acquisition.spanShare * Math.abs(low));
  // A span is an estimate: from 10,000 € on it is shown in thousands ("+31 bis +46 Tsd. €").
  const thousands = n => (n > 0 ? '+' : n < 0 ? '−' : '') + int(Math.abs(n) / 1000);
  const range = (low, high) => !wide(low, high) ? euro(low)
    : Math.min(Math.abs(low), Math.abs(high)) >= 10_000 ? `${thousands(low)} bis ${thousands(high)} Tsd. €` : `${euro(low)} bis ${euro(high)}`;
  const spans = choices.some(c => c.gain !== null && wide(c.gain, c.gainBest));
  return [
    head,
    route ? el('div', { class: 'acquisition-on' }, ...routeLine(route),
      buy.loadBefore === null ? null : el('span', { class: 'muted' }, `Sitze voll: ${buy.loadBefore} % → ${buy.loadAfter} %`))
      : el('p', { class: 'muted' }, 'Du hast noch keine Route für dieses Flugzeug. Es wartet im Hangar.'),
    el('div', { class: 'acquisition-choices' }, ...choices.map(({ leased, today, weekly, gain, gainBest, before, after, afterBest, payback, paybackBest, affordable }) => {
      const label = leased ? 'Leasen' : 'Kaufen';
      const accent = recommend === (leased ? 'lease' : 'buy') ? ' accent' : '';
      return el('section', { class: 'acquisition-choice' },
        el('h3', {}, label),
        gain === null ? null : el('div', { class: 'acquisition-gain ' + (gainBest < 0 ? 'bad' : gain < 0 ? '' : 'good') + (wide(gain, gainBest) ? ' span' : '') },
          range(gain, gainBest), el('small', {}, 'Gewinn pro Tag')),
        gain === null ? null : el('div', { class: 'acquisition-before' }, el('small', {}, 'Diese Route pro Tag'), el('b', {}, `${euro(before)} → ${range(after, afterBest)}`)),
        row(leased ? 'Jeden Tag' : 'Preis', leased ? exactPrice(weekly) : exactPrice(today)),
        gain === null ? null : el('p', { class: 'route-verdict ' + (payback === null ? 'warn' : 'good') },
          paybackBest === null ? 'Verdient sich auf dieser Route nicht.'
            : payback === null ? `Verdient sich erst bei bestem Ruf: in ${days(paybackBest, true)}.`
              : paybackBest < payback ? `Verdient in ${int(paybackBest)} bis ${days(payback, true)}.` : `Verdient in ${days(payback, true)}.`),
        el('button', { class: 'btn wide' + accent, disabled: affordable ? null : '', onclick: () => choose(leased) },
          affordable ? `${label} · ${exactPrice(today)}` : `Zu wenig Geld · ${exactPrice(today)}`));
    })),
    spans ? el('p', { class: 'muted' }, 'Von–bis: von der Nachfrage heute bis zum besten Ruf.') : null,
    buy.fullTerminals.length ? el('p', { class: 'route-verdict warn' },
      `Terminal ${buy.fullTerminals.map(id => CITY[id].name).join(' und ')} ist voll: Dort gehen Reisende verloren, der Gewinn kann niedriger sein.`) : null,
    short ? el('p', { class: 'route-verdict bad' }, 'Der Kauf leert die Kasse: Morgen fehlt Geld.') : null,
    el('button', { class: 'btn wide', onclick: close }, 'Abbrechen'),
  ];
}


export function hangarPanel(state, retire, close) {
  return [
    el('h2', {}, 'Hangar'),
    ...state.planes.filter((plane) => plane.route === null).map((plane) => {
      const model = CONFIG.planes[plane.type];
      const resale = planeResale(state, plane);
      const cost = hangarCost(state, plane);
      return el('div', { class: 'row' },
        el('div', {}, el('b', {}, '„' + planeName(plane) + '“ · ' + model.name),
          el('p', { class: 'muted' }, plane.leased ? `Kostet ${exactPrice(cost)} Leasing pro Tag` : `Kostet nichts · ${exactPrice(resale)} bei Verkauf`)),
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
  const lastProfit = lw ? routeProfit(lw) : 0;
  return el('div', { class: 'calc', role: 'table', 'aria-label': 'Rechnung der Route pro Tag' },
    el('span', {}), el('small', {}, 'Plan'), el('small', {}, 'Gestern'),
    el('span', {}, 'Fluggäste'), cell(int(plan.passengers)), last(() => int(lw.pax)),
    note(`${int(plan.seats)} Sitze pro Tag · ${plan.load} % voll`),
    el('span', {}, 'Umsatz'), cell(exactPrice(plan.revenue)), last(() => exactPrice(lw.revenue)),
    note(`Fluggäste × Ticket ${exactPrice(plan.ticket)}`),
    el('span', {}, 'Flugkosten'), cell(euro(-plan.flightCosts)), last(() => euro(-lw.fuel)),
    note(decimal(plan.flights) + ' Flüge' + (plan.flightCost === null ? '' : ` × ${exactPrice(plan.flightCost)}`)),
    el('span', {}, 'Fixkosten'), cell(euro(-plan.fixed)), last(() => euro(-lw.fixed)),
    note('Flugzeuge und Route, auch ohne Flug'),
    el('span', { class: 'calc-total' }, 'Gewinn'),
    cell(euro(plan.profit), 'calc-total ' + tone(plan.profit)),
    last(() => euro(lastProfit), () => 'calc-total ' + tone(lastProfit)),
    // Today the waiting travellers fly on top of the normal day: say so under the profit, not under the passengers.
    plan.queued ? note(`Nur heute: +${int(plan.queued)} Wartende fliegen mit · Gewinn heute bis ${euro(plan.todayProfit)}`) : null);
}

const SEAT_VERDICT = {
  tight: ['warn', 'Zu wenig Sitze. Setze ein Flugzeug ein oder erhöhe den Preis.'],
  empty: ['', 'Viele leere Sitze. Senke den Preis oder ziehe ein Flugzeug ab.'],
  fits: ['good', 'Sitze und Nachfrage passen zusammen.'],
};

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
    toHangar: p.pendingRoute === TO_HANGAR,
    hangarCost: hangarCost(state, p),
    refit: p.mode === 'refit',
    canMove: p.pendingRoute === null && state.routes.some((q) => q !== r && canServe(q, CONFIG.planes[p.type])),
  }));
  const wAB = waitingFor(state, r.a, r.b);
  const wBA = waitingFor(state, r.b, r.a);
  const lw = r.lastWeek;
  const monthNo = state.lastMonth?.no;
  const monthly = state.lastMonth?.routes?.find((route) => route.id === r.id);
  const plan = routeForecast(state, r);
  const fullAt = plan.fullTerminals[0] ?? null;
  const { demand, diverted } = plan;
  const rival = rivalOnRoute(state, r.a, r.b);
  const upcoming = rivalNotice(state);
  const rivalWeeks = upcoming && pairKey(r.a, r.b) === pairKey(upcoming.a, upcoming.b) ? upcoming.weeks : null;
  const weeklySeats = seatsPerWeek(r, planes, state);
  const clears = queueClears(plan);
  const offer = planes.length && plan.unseated && !clears ? queuePlaneOffer(state, r) : null;
  const fix = plan.unseated ? unseatedFix(r.id, offer) : null;
  // A dearer ticket leads when the plane on offer is out of reach or lowers the profit.
  const dearer = planes.length && plan.unseated && !clears && (!fix || planeLoses(offer)) ? priceFix(state, r) : null;
  const key = JSON.stringify([r.id, offer, dearer?.action.price, fleet.map((p) => [p.id, p.type, p.leased, p.pending?.id, p.toHangar, p.refit, p.canMove]), openDetails.has('route'),
    options, wAB, wBA, lw, ctx.confirmClose, demand, weeklySeats, state.development.upgrades, r.price, plan, fullAt, monthNo, monthly, rival, rivalWeeks, diverted,
    rivalDaysLeft(state), currentSwing(state) && state.lastDay]);
  const build = () => {
    const waiting = wAB + wBA;
    // One verdict for the route: do the seats fit the demand?
    const verdict = planes.length === 0 ? ['bad', 'Kein Flugzeug. Hier wartet man vergeblich.']
      : plan.unseated ? [clears ? '' : 'warn', unseatedAdvice(plan.unseated, offer, clears ? plan.clearDays : null, !!dearer)]
      : fullAt ? ['warn', `Terminal ${CITY[fullAt].name} ist voll: Neue Reisende gehen verloren. Auf dieser Route hat jeder Wartende einen Sitz.`]
      : SEAT_VERDICT[seatVerdict(weeklySeats, demand)];
    // accent: the advised step (blue); a plane that lowers the profit or barely changes it stays grey.
    const adviceButton = (step, accent) => el('button', { class: 'btn wide ' + (accent ? 'accent' : 'dim'),
      [step.action.type === 'setPrice' ? 'data-advice-price' : 'data-advice-fix']: '', onclick: () => ctx.dispatch(step.action) },
      step.label, el('small', { class: 'btn-sub' }, step.effect));
    return [
      el('div', { class: 'side-head' },
        el('span', { class: 'swatch', style: `background:${routeColor(r)}` }),
        el('h3', {}, routeName(r)),
        el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
      // Three numbers (Gesellschafter 20.12.): what the route earns, how full it flies, who waits. The calculation is one tap away.
      keyNumbers(
        ['Gewinn pro Tag', planes.length ? euro(plan.profit) : '–', planes.length ? (plan.profit < 0 ? 'bad' : 'good') : ''],
        ['Sitze voll', planes.length ? plan.load + ' %' : '–'],
        ['warten', int(waiting), plan.unseated && !clears ? 'bad' : '']),
      el('p', { class: 'route-verdict ' + verdict[0] }, firstSentence(verdict[1])),
      swingNote(state, [r.a, r.b]),
      dearer ? adviceButton(dearer, true) : null,
      fix ? adviceButton(fix, planeHelps(offer)) : null,
      el('button', { class: 'btn wide', 'data-price-preview': '', onclick: () => ctx.openPrice(r.id) },
        `Ticketpreis ändern · ${exactPrice(plan.ticket)}`),
      rival ? rivalCard(state, r, { diverted }) : rivalWeeks !== null ? rivalCard(state, r, { weeks: rivalWeeks }) : null,
      el('div', { class: 'planes' },
        el('div', { class: 'plane-count' }, el('span', { class: 'big' }, String(planes.length)), ` ${planes.length === 1 ? 'Flugzeug' : 'Flugzeuge'}`)),
      ...fleet.map((p) => el('div', { class: 'fleet-plane' },
        el('div', {}, el('b', {}, `„${p.name}“`), el('span', { class: 'muted' }, '\u00a0· ' + CONFIG.planes[p.type].name),
          p.leased ? el('span', { class: 'badge lease-badge' }, 'Leasing') : null,
          p.toHangar ? el('div', { class: 'muted' }, 'Nach der Landung: Hangar')
            : p.pending ? el('div', { class: 'muted' }, `Nach Landung: ${routeName(p.pending)}`)
            : p.refit ? el('div', { class: 'muted' }, 'In Umrüstung') : null),
        p.pending || p.toHangar ? null : el('div', { class: 'fleet-plane-actions' },
          p.canMove ? el('button', { class: 'btn', 'aria-label': `${p.name} verschieben`,
            onclick: () => ctx.openMove(p.id) }, 'Verschieben') : null,
          // One tap parks exactly this aircraft: no flights, no maintenance; a leased one keeps its rate.
          el('button', { class: 'btn', 'data-park': '', 'aria-label': `${p.name} in den Hangar stellen`,
            onclick: () => ctx.dispatch({ type: 'unassignPlane', planeId: p.id }) },
          'In den Hangar', p.hangarCost ? el('small', { class: 'btn-sub' }, `${money(p.hangarCost)}/Tag`) : null)))),
      el('h4', { id: 'route-forecast-title' }, 'Flugzeug einsetzen · pro Tag'),
      el('div', { class: 'fleet-choices route-models' }, ...options.map(option => {
        const idle = option.idle ? state.planes.find(plane => plane.route === null && plane.type === option.type) : null;
        const plan = option.enabled ? fleetForecast(state, r, option.type, { idle, leased: option.quoteLease }) : null;
        return modelButton(option, { type: 'addPlane', routeId: r.id }, ctx, plan);
      })),
      details('route', 'Rechnung und Details',
        verdict[1] !== firstSentence(verdict[1]) ? el('p', { class: 'muted' }, verdict[1]) : null,
        planes.length ? routeCalc(plan, lw) : null,
        row('Wollen pro Tag fliegen', int(demand)),
        row('Strecke', `${int(dist)} km`),
        el('div', { class: 'row' }, el('span', {}, `Warten ${CITY[r.a].name} → ${CITY[r.b].name}`), el('b', {}, int(wAB))),
        el('div', { class: 'row' }, el('span', {}, `Warten ${CITY[r.b].name} → ${CITY[r.a].name}`), el('b', {}, int(wBA))),
        lw?.transfers > 0 ? row('Umsteiger gestern', `${int(lw.transfers)} (${Math.round((100 * lw.transfers) / Math.max(1, lw.boarded))} %)`) : null,
        monthly ? routeMonth(monthNo, monthly) : null,
        ctx.confirmClose
          ? el('button', { class: 'btn wide danger', onclick: () => ctx.dispatch({ type: 'closeRoute', routeId: r.id }) }, 'Ja, Route schließen')
          : el('button', { class: 'btn wide ghost', onclick: ctx.askClose }, 'Route schließen')),
    ];
  };
  return [key, build];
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
  const labels = { terminal: 'Warteplätze', runway: 'Flüge pro Tag', marketing: 'Reisende pro Tag' };
  const effect = next === level ? int(before)
    : kind === 'runway' && after === before ? `Abfertigung ${Math.round(CONFIG.airports.runwaySpeed * 100)} % schneller`
      : int(before) + ' → ' + int(after);
  return el('button', {
    class: 'btn airport-upgrade' + (level ? ' built' : ''), disabled: available ? null : '', 'data-upgrade': kind,
    onclick: () => dispatch({ type: 'upgradeAirport', city, kind }),
  },
  el('span', { class: 'airport-upgrade-copy' },
    el('span', { class: 'airport-upgrade-title' }, el('b', {}, name),
      el('span', { class: 'level-dots', role: 'img', 'aria-label': `Stufe ${level} von ${max}` },
        ...Array.from({ length: max }, (_, i) => el('i', { class: i < level ? 'on' : '' })))),
    el('small', { class: 'airport-effect' }, labels[kind], el('strong', {}, effect))),
  el('span', { class: 'airport-upgrade-price' }, price === null ? 'Fertig' : money(price),
    price !== null && !available ? el('small', {}, 'Zu wenig Geld') : null));
}

// The best route to the next ring, once per player day and network (QA 17.12.); the panel refreshes five times a second.
let ringMemo = { key: '', offer: null };
function ringOffer(state, id) {
  const key = [id, state.lastDay, state.routes.length, state.planes.length, state.unlocked.length, state.hubs.length].join('|');
  if (ringMemo.key !== key) ringMemo = { key, offer: ringRoute(state, id) };
  return ringMemo.offer;
}

/** The city itself (QA 17.12.): size, travellers, its rings on the map and the next route that brings it closer to a ring. */
function cityGrowth(state, id, travellers, served) {
  const steps = CONFIG.ui.cityRings;
  const n = cityRings(served);
  const sizeName = { 1: 'Kleine Stadt', 2: 'Mittlere Stadt', 3: 'Großstadt' }[CITY[id].size];
  const glyph = el('span', { class: 'ring-glyph', role: 'img', 'aria-label': `${n} von ${steps.length} Ringen` });
  glyph.innerHTML = `<svg viewBox="0 0 40 40"><circle class="ring-core" cx="20" cy="20" r="7"/>${
    steps.map((_, i) => `<circle class="${i < n ? 'on' : ''}" cx="20" cy="20" r="${10 + 3 * i}"/>`).join('')}</svg>`;
  const flown = state.routes.some(r => r.a === id || r.b === id);
  return el('div', { class: 'city-growth' },
    el('div', { class: 'city-growth-head' }, glyph,
      el('span', {}, el('b', {}, `${CITY[id].name}, ${sizeName}`),
        el('small', {}, `${int(travellers)} Reisende pro Tag starten hier.`))),
    flown ? el('small', {}, ringText(served)) : null,
    flown && n < steps.length ? el('div', { class: 'meter', 'aria-hidden': 'true' },
      el('div', { class: 'meter-fill', style: `width:${Math.min(100, 100 * served / steps[n])}%` })) : null);
}

/** The one next step for a city: the new route that brings it closest to its next ring, with price and effect. */
function ringButton(state, id, ring, ctx) {
  return el('button', {
    class: 'btn airport-upgrade', disabled: state.cash >= ring.cost ? null : '',
    onclick: () => ctx.openRoute(id, ring.to),
  },
  el('span', { class: 'airport-upgrade-copy' },
    el('b', {}, `Neue Route nach ${CITY[ring.to].name}`),
    el('small', {}, `+${int(ring.gain)} Fluggäste pro Tag`)),
  el('span', { class: 'airport-upgrade-price' }, money(ring.cost),
    state.cash >= ring.cost ? null : el('small', {}, 'Zu wenig Geld')));
}

export function airportPanel(state, id, ctx) {
  const ap = state.airports[id];
  if (!ap) return null;
  const U = CONFIG.ui;
  const c = CITY[id];
  const N = CONFIG.network;
  const cap = capacity(id, state);
  const { waiting: total, full, overloadDaysLeft } = queueStatus(ap, cap, state.rhythm);
  const connection = ap.connection;
  const bonus = connection ? connectionBonus(state, connection) : null;
  const wishes = wishesAt(state, id);
  const fans = fanFactor(state, id) > 1;
  // The short list (Gesellschafter 20.12.): colour of the route, destination, number. The largest groups first.
  const lines = waitingLines(state, id);
  const waitingRows = lines.flatMap(line => line.destinations.map(({ dest, n }) => ({ dest, n, next: line.next, colorIndex: line.colorIndex })))
    .sort((a, b) => b.n - a.n || a.dest.localeCompare(b.dest));
  const listed = waitingRows.slice(0, U.waitingListRows);
  const others = waitingRows.slice(U.waitingListRows).reduce((sum, { n }) => sum + n, 0);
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
  const served = cityPassengers(state, id);
  const ring = routes.length && cityRings(served) < CONFIG.ui.cityRings.length ? ringOffer(state, id) : null;
  const key = JSON.stringify([id, relief?.kind, openDetails.has('airport'), airportLock, hubLock, total, cap, travellers, served, ring, ring && state.cash >= ring.cost, ap.upgrades,
    upgrades.map(u => u.available), waitingRows, state.routes.length, state.planes.length, state.hubs, full, overloadDaysLeft, hub,
    state.cash >= N.hubCost, bonus, wishes.map(wish => [wish.id, wish.arrived, wish.due - state.lastDay, rewardText(state, wish)]), fans,
    currentSwing(state)?.city === id && state.lastDay]);
  const dot = colorIndex => el('i', { class: 'queue-dot' + (colorIndex === null ? ' no-route' : ''),
    style: colorIndex === null ? null : `background:${THEME.routes[colorIndex % THEME.routes.length]}` });
  const build = () => [
    el('div', { class: 'side-head' },
      symbol(id),
      el('h3', {}, c.name, hub ? el('span', { class: 'badge' }, 'Hub') : null),
      el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
    keyNumbers(
      [`von ${int(cap)} Plätzen`, int(total), full ? 'bad' : ''],
      ['Fluggäste pro Tag', int(served)],
      ['Ringe', `${cityRings(served)} / ${CONFIG.ui.cityRings.length}`]),
    el('div', { class: 'meter' }, el('div', { class: `meter-fill ${full ? 'bad' : total / cap > 0.7 ? 'warn' : ''}`, style: `width:${Math.min(100, (100 * total) / cap)}%` })),
    swingNote(state, [id]),
    full ? el('p', { class: 'warn-text' }, overloadDaysLeft === 0
      ? 'Terminal voll. Die Reputation sinkt. ' + fullHint
      : `Terminal voll. Noch ${span(overloadDaysLeft)} bis zum Rufverlust. ` + fullHint) : null,
    relief ? airportUpgradeCard(state, id, relief, ctx.dispatch) : null,
    connection ? el('div', { class: 'connection-note' },
      el('strong', {}, 'Anschluss fehlt'),
      el('span', {}, bonus > 0 ? `Der erste Flug bringt +${money(bonus)}. Der Bonus sinkt jeden Tag und ist in ${span(connection.due - state.lastDay, true)} weg.`
        : 'Kein Bonus mehr. Die Stadt wartet ohne Strafe.'),
      el('small', {}, 'Ziehe eine Route nach ' + CITY[connection.dest].name + ' und setze ein Flugzeug ein. Danach kommt die nächste Stadt.')) : null,
    ...wishes.map(wish => el('div', { class: 'connection-note wish-note' },
      el('strong', {}, 'Wunsch: ' + wishText(wish)),
      el('span', {}, `Bring alle in ${span(wish.due - state.lastDay, true)} ans Ziel. Lohn: ${rewardText(state, wish).replace(/ (?=€|%)/g, '\u00a0')}. Verpasst kostet nichts.`),
      nextHop(state, id, wish.to) ? null
        : el('small', {}, `Noch kein Weg nach ${CITY[wish.to].name}: Ziehe eine Route dorthin.`))),
    waitingRows.length === 0
      ? el('p', { class: 'muted' }, routes.length ? 'Niemand wartet.' : 'Ziehe eine Route von hier zu einer anderen Stadt.')
      : el('div', { class: 'destinations' },
        ...listed.map(({ dest, n, next, colorIndex }) => el('div', { class: 'row' },
          el('span', {}, dot(colorIndex), el('span', { class: 'destination-name' }, CITY[dest].name,
            next === null ? el('small', { class: 'via no-route' }, 'keine Route')
              : next !== dest ? el('small', { class: 'via' }, `über ${CITY[next].name}`) : null)),
          el('b', {}, int(n)))),
        others ? el('div', { class: 'row' }, el('span', { class: 'muted' }, 'weitere Ziele'), el('b', {}, int(others))) : null,
        el('small', { class: 'muted dot-legend' }, el('i', { class: 'queue-dot legend' }), ` = ${U.queuePassengersPerSymbol} Wartende auf der Karte`)),
    ring ? ringButton(state, id, ring, ctx) : null,
    details('airport', 'Stadt, Ausbau und Hub',
      cityGrowth(state, id, travellers, served),
      fans ? el('small', { class: 'fan-note' }, `♥ Fans seit einem erfüllten Wunsch: +${Math.round(CONFIG.wishes.fanDemand * 100)}\u00a0% Reisende ab hier.`) : null,
      CONFIG.cityQuips[id] ? el('p', { class: 'quip' }, '„' + CONFIG.cityQuips[id] + '“') : null,
      airportPicture(state, id),
      el('h4', {}, 'Ausbau'),
      airportLock ? el('p', { class: 'muted', 'data-upgrade': 'runway marketing' }, airportLock) : null,
      ...upgrades.filter(upgrade => upgrade !== relief).map(upgrade => airportUpgradeCard(state, id, upgrade, ctx.dispatch)),
      el('h4', {}, 'Hub'),
      hubLock ? el('p', { class: 'muted', 'data-upgrade': 'hub' }, hubLock) : hub
        ? el('p', {}, `${c.name} ist dein Umsteige-Knoten: doppelt so viele Umsteiger und +${Math.round(N.hubCapacityBonus * 100)} % Plätze. Gebühr: ${money(N.hubFeePerWeek)} pro Tag.`)
        : el('div', { 'data-upgrade': 'hub' },
          el('p', { class: 'muted' }, 'Ein Hub verdoppelt die Umsteiger in dieser Stadt.'),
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
    el('div', hangar.length && ctx.grabHangar
      ? { class: 'fleet-info fleet-grab', role: 'button', 'aria-label': 'Flugzeug aus dem Hangar auf eine Route ziehen', onpointerdown: ctx.grabHangar }
      : { class: 'fleet-info' },
      el('span', { class: 'fleet-icon' }, icon('plane', 22)),
      el('span', {}, el('b', {}, String(flying)), ' im Einsatz · ', el('b', {}, String(hangar.length)), ' im Hangar')),
    ...options.map((option) => modelButton(option, { type: 'buyPlane' }, ctx)),
    hangar.length > 1 ? el('button', { class: 'btn fleet-model ghost', onclick: ctx.openHangar }, 'Hangar öffnen')
      : sell ? el('button', { class: 'btn fleet-model ghost', onclick: () => ctx.retirePlane(sell) },
      el('b', {}, CONFIG.planes[sell.type].name + (sell.leased ? ' zurückgeben' : ' verkaufen')),
      el('small', {}, sell.leased ? `Spart ${money(hangarCost(state, sell))} pro Tag` : '+' + money(sellValue))) : null,
  ];
  return [key, build];
}
