// Side-panel and fleet-bar content (DOM only, reads state, dispatches actions).
import { CONFIG } from './config.js';
import { el, icon } from './ui.js';
import { symbolIcon } from './shapes.js';
import { routeColor } from './render.js';
import { THEME } from './theme.js';
import { CITY, distanceKm } from './sim/geo.js';
import { capacity, weeklyDemand } from './sim/demand.js';
import { fare } from './sim/flights.js';
import { planesOnRoute, routeById, waitingTotal } from './sim/state.js';
import { money, int } from './sim/format.js';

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

const P = CONFIG.pricing;
const days = (d) => { const v = Math.round(d * 10) / 10; return `${v.toLocaleString('de-DE')} ${v === 1 ? 'Tag' : 'Tage'}`; };
const pct = (f) => `${f > 1 ? '+' : '−'}${Math.round(Math.abs(f - 1) * 100)} %`;
const TIER_HINT = {
  low: `Nachfrage ${pct(P.low.demand)}, Reputation pro Passagier ${pct(P.low.rep)}.`,
  normal: 'Ausgewogene Nachfrage und Marge.',
  premium: `Nachfrage ${pct(P.premium.demand)}, Erlös pro Ticket ${pct(P.premium.fare)}. Entlastet volle Terminals.`,
};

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
  const demand = Math.round(weeklyDemand(state, r.a, r.b, r.tier) + weeklyDemand(state, r.b, r.a, r.tier));
  const legDays = dist / T.speed + T.turnaroundDays;
  const seatsPerWeek = Math.round((planes.length * T.seats * CONFIG.time.daysPerWeek) / legDays);
  const key = JSON.stringify([r.id, planes.length, idle, wAB, wBA, lw, ctx.confirmClose, Math.floor(state.cash / 1e4), demand, seatsPerWeek, r.tier]);
  const build = () => {
    const addLabel = idle > 0 ? '＋ Flugzeug aus dem Hangar einsetzen' : `＋ Flugzeug kaufen · ${money(T.price)}`;
    return [
      el('div', { class: 'side-head' },
        el('span', { class: 'swatch', style: `background:${routeColor(r)}` }),
        el('h3', {}, `${CITY[r.a].name} – ${CITY[r.b].name}`),
        el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
      el('p', { class: 'muted' }, `${int(dist)} km · Flugzeit ${days(dist / T.speed)}`),
      el('h4', {}, 'Ticketpreis'),
      el('div', { class: 'seg' }, ...P.tiers.map((t) => el('button', {
        class: `btn seg-btn ${r.tier === t ? 'active' : ''}`,
        onclick: () => ctx.dispatch({ type: 'setPriceTier', routeId: r.id, tier: t }),
      }, el('span', {}, P[t].name), el('small', {}, `${fare(dist, t)} €`)))),
      el('p', { class: 'muted' }, TIER_HINT[r.tier]),
      el('div', { class: 'planes' },
        el('div', { class: 'plane-count' }, el('span', { class: 'big' }, String(planes.length)), ` ${planes.length === 1 ? 'Flugzeug' : 'Flugzeuge'}`),
        el('button', { class: 'btn', onclick: () => ctx.dispatch({ type: 'unassignPlane', routeId: r.id }), disabled: planes.length === 0 ? '' : null }, '－')),
      el('button', { class: 'btn wide accent', onclick: () => ctx.dispatch({ type: 'addPlane', routeId: r.id }) }, addLabel),
      el('h4', {}, 'Wartende Passagiere'),
      el('div', { class: 'row' }, el('span', {}, `${CITY[r.a].name} → ${CITY[r.b].name}`), el('b', {}, int(wAB))),
      el('div', { class: 'row' }, el('span', {}, `${CITY[r.b].name} → ${CITY[r.a].name}`), el('b', {}, int(wBA))),
      el('p', { class: 'muted' }, 'Zählt auch Umsteiger, die mit dieser Route weiterfliegen.'),
      row('Nachfrage / Woche', `${int(demand)}`),
      row('Sitzplätze / Woche', `${int(seatsPerWeek)}`, seatsPerWeek < demand ? 'bad' : 'good'),
      el('h4', {}, 'Letzte Woche'),
      lw
        ? el('div', {},
          row('Passagiere', int(lw.pax)),
          lw.transfers > 0 ? row('davon Umsteiger', `${int(lw.transfers)} (${Math.round((100 * lw.transfers) / Math.max(1, lw.boarded))} %)`) : null,
          row('Auslastung', load === null ? '–' : `${load} %`),
          row('Ticketumsatz', money(lw.revenue)),
          row('Treibstoff', `−${money(lw.fuel)}`),
          row('Fixkosten', `−${money(lw.fixed)}`),
          row('Gewinn', money(lw.revenue - lw.fuel - lw.fixed), lw.revenue - lw.fuel - lw.fixed < 0 ? 'bad' : 'good'))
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
  const N = CONFIG.network;
  const total = waitingTotal(ap);
  const cap = capacity(id, state);
  const groups = new Map(); // "dest|next" -> n
  for (const b of ap.waiting) {
    const k = `${b.dest}|${b.next}`;
    groups.set(k, (groups.get(k) ?? 0) + b.n);
  }
  const routes = state.routes.filter((r) => r.a === id || r.b === id);
  const hub = state.hubs.includes(id);
  const canHub = routes.length >= N.hubMinRoutes;
  const key = JSON.stringify([id, total, [...groups], routes.length, ap.full, ap.overload, hub, state.cash >= N.hubCost]);
  const sizeName = { 1: 'kleine Stadt', 2: 'mittlere Stadt', 3: 'Großstadt' }[c.size];
  const build = () => [
    el('div', { class: 'side-head' },
      symbol(id),
      el('h3', {}, c.name, hub ? el('span', { class: 'badge' }, 'Hub') : null),
      el('button', { class: 'btn close', onclick: ctx.close }, '✕')),
    el('p', { class: 'muted' }, `${sizeName} · ${routes.length} ${routes.length === 1 ? 'Route' : 'Routen'}`),
    el('div', { class: 'meter' }, el('div', { class: `meter-fill ${ap.full ? 'bad' : total / cap > 0.7 ? 'warn' : ''}`, style: `width:${Math.min(100, (100 * total) / cap)}%` })),
    row('Terminal', `${int(total)} / ${int(cap)}`, ap.full ? 'bad' : ''),
    ap.overload > 0 ? row('Überlastung', `${ap.overload.toLocaleString('de-DE', { maximumFractionDigits: 1 })} / ${CONFIG.airports.overloadGraceDays} Tage`, 'bad') : null,
    ap.full ? el('p', { class: 'warn-text' }, `Das Terminal ist voll. Setze mehr Flugzeuge ein. Nach ${CONFIG.airports.overloadGraceDays} vollen Tagen sinkt die Reputation.`) : null,
    el('h4', {}, 'Wartend nach Ziel'),
    groups.size === 0
      ? el('p', { class: 'muted' }, routes.length ? 'Niemand wartet.' : 'Ziehe eine Route von hier zu einer anderen Stadt.')
      : el('div', {}, ...[...groups].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => {
        const [dest, next] = k.split('|');
        return el('div', { class: 'row' },
          el('span', {}, symbol(dest), ` ${CITY[dest].name}`, next !== dest ? el('small', { class: 'via' }, ` über ${CITY[next].name}`) : null),
          el('b', {}, int(n)));
      })),
    el('h4', {}, 'Hub'),
    hub
      ? el('p', {}, `Umsteiger bringen hier +${Math.round(N.hubBonus * 100)} % Erlös. Das Terminal hat +${Math.round(N.hubCapacityBonus * 100)} % Plätze. Mehr Reisende wählen Verbindungen über ${c.name}. Gebühr: ${money(N.hubFeePerWeek)} pro Woche.`)
      : el('div', {},
        el('p', { class: 'muted' }, canHub
          ? `Ein Hub zieht Umsteiger an (+${Math.round(N.hubBonus * 100)} % Erlös pro Umsteiger) und erhält +${Math.round(N.hubCapacityBonus * 100)} % Terminal-Plätze. Achtung: Mehr Umsteiger füllen das Terminal.`
          : `Ein Hub braucht mindestens ${N.hubMinRoutes} Routen.`),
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

/** Monthly report (modal content). */
export function monthReport(state, ctx) {
  const m = state.lastMonth;
  if (!m) {
    return [
      el('h2', {}, 'Monatsbilanz'),
      el('p', {}, `Die erste Monatsbilanz erscheint nach ${CONFIG.report.weeksPerMonth} Wochen.`),
      el('button', { class: 'btn wide', onclick: ctx.closeModal }, 'Schließen'),
    ];
  }
  const t = m.totals;
  const routes = [...m.routes].sort((a, b) => b.profit - a.profit);
  const weakest = routes.length > 1 ? routes[routes.length - 1].id : null;
  return [
    el('h2', {}, `Monatsbilanz ${m.no}`),
    el('p', { class: 'muted' }, `Letzte ${CONFIG.report.weeksPerMonth} Wochen · ${int(t.delivered)} Passagiere am Ziel · ${int(t.transfers ?? 0)} Umstiege`),
    row('Ticketumsatz', money(t.revenue)),
    row('Treibstoff', `−${money(t.fuel)}`),
    row('Wartung', `−${money(t.maintenance)}`),
    row('Slotgebühren', `−${money(t.slots)}`),
    t.hubs ? row('Hub-Gebühren', `−${money(t.hubs)}`) : null,
    row('Verwaltung', `−${money(t.overhead)}`),
    row('Gewinn', money(t.profit), t.profit < 0 ? 'bad total' : 'good total'),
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
        el('b', { class: r.profit < 0 ? 'neg' : '' }, money(r.profit))))),
    weakest !== null
      ? el('p', { class: 'muted' }, 'Tipp: Setze bei der schwächsten Route weniger Flugzeuge ein oder ändere den Ticketpreis.')
      : null,
    el('button', { class: 'btn wide accent', onclick: ctx.closeModal }, 'Weiterspielen'),
  ];
}
