// Reports and money panels: year and month report, chapter result, company value, finance, reputation, development.
import { CONFIG } from './config.js';
import { el, icon, valueChart } from './ui.js';
import { THEME } from './theme.js';
import { CITY } from './sim/geo.js';
import { routeById, serviceQuote } from './sim/state.js';
import { money, int, days } from './sim/format.js';
import { developmentReason, hasDevelopment } from './sim/development.js';
import { bankruptcyCause, companyValueBreakdown, loanPayment, weeklyLeasing, weeklyOverhead } from './sim/finance.js';
import { chapterRestriction } from './sim/scenarios.js';
import { developmentImpacts } from './sim/route-forecast.js';
import { routeProfitAdvice } from './sim/report-advice.js';
import { row, exactPrice, routeName, signed } from './panel-kit.js';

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
  const profit = year.revenue + year.bonus - year.costs;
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
      year.bonus ? row('Prämien für Meilensteine', money(year.bonus)) : null,
      !year.bonusComplete ? el('p', { class: 'muted' }, 'Ältere Prämien sind in dieser Bilanz nicht enthalten.') : null,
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
  const last = routes.at(-1);
  const advice = last && routeById(state, last.id)
    ? routeProfitAdvice(last, state.planes.filter(plane => plane.pendingRoute === last.id
      || (plane.route === last.id && plane.pendingRoute === null)).length) : null;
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
    advice ? el('p', { class: 'muted' }, advice) : null,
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
