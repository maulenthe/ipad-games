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
import { row, exactPrice, routeName, signed, details } from './panel-kit.js';
import { monthStatement, yearStatement } from './sim/statement.js';

function reportTabs(active, show) {
  return el('div', { class: 'report-tabs', role: 'group', 'aria-label': 'Bilanzzeitraum' },
    ...[['month', 'Woche'], ['year', 'Monat']].map(([period, name]) =>
      el('button', { class: 'btn' + (active === period ? ' accent' : ''), 'aria-pressed': String(active === period),
        onclick: () => show(period) }, name)));
}

const swatch = route => el('i', { class: 'swatch', style: 'background:' + THEME.routes[route.colorIndex % THEME.routes.length] });
const euro = n => (n > 0 ? '+' : n < 0 ? '−' : '') + exactPrice(Math.abs(n));
const tone = n => n < 0 ? 'bad' : 'good';

export function yearReport(state, ctx, closed = false) {
  const y = yearStatement(closed ? state.lastYear : state.year);
  const period = 'Tag ' + y.firstDay + (y.firstDay === y.lastDay ? '' : ' bis ' + y.lastDay);
  const routeResult = (label, route) => el('div', { class: 'year-route' },
    el('span', { class: 'muted' }, label),
    el('b', {}, swatch(route), routeName(route)),
    el('span', { class: route.profit < 0 ? 'year-loss' : 'year-profit' }, euro(route.profit)));
  return [
    el('h2', {}, 'Monatsbilanz · Monat ' + y.number),
    reportTabs('year', ctx.show),
    state.lastYear ? el('div', { class: 'report-tabs year-select', role: 'group', 'aria-label': 'Monat wählen' },
      el('button', { class: 'btn' + (closed ? '' : ' accent'), 'aria-pressed': String(!closed), onclick: () => ctx.show('year') }, 'Laufender Monat'),
      el('button', { class: 'btn' + (closed ? ' accent' : ''), 'aria-pressed': String(closed), onclick: () => ctx.show('closed') },
        'Abschluss Monat ' + state.lastYear.number)) : null,
    y.empty ? el('p', {}, 'Der erste Tagesabschluss füllt diese Übersicht.') : el('div', { class: 'year-report statement' },
      el('p', { class: 'muted' }, period + (closed ? '' : ' · bisher')),
      row('Umsatz', euro(y.revenue)),
      y.bonus ? row('Prämien', euro(y.bonus)) : null,
      row('Kosten', euro(-y.costs)),
      row(y.profit < 0 ? 'Verlust' : 'Gewinn', euro(y.profit), tone(y.profit) + ' total'),
      row('Unternehmenswert', exactPrice(y.startValue) + ' → ' + exactPrice(y.endValue), tone(y.growth)),
      y.best ? el('div', { class: 'year-routes' },
        routeResult(y.worst ? 'Beste Route' : 'Einzige Route', y.best),
        y.worst ? routeResult('Schwächste Route', y.worst) : null) : null),
    el('button', { class: 'btn wide accent', onclick: ctx.closeModal }, 'Weiterspielen'),
  ];
}

const NETWORK_LINES = { hangar: 'Flugzeuge im Hangar', overhead: 'Verwaltung', hubs: 'Hubs', interest: 'Zinsen' };
const FIXED_PARTS = { planes: 'Flugzeuge', routes: 'Routen', hubs: 'Hubs', overhead: 'Verwaltung', interest: 'Zinsen' };
const CASH_LINES = { profit: 'Gewinn', invest: 'Gekauft', sales: 'Verkauft', loan: 'Kredit erhalten', principal: 'Kredit getilgt' };

/** The report of the last seven days (modal content). Every number comes from `monthStatement`. */
export function monthReport(state, ctx) {
  if (!state.lastMonth) {
    return [
      el('h2', {}, 'Wochenbilanz'),
      reportTabs('month', ctx.show),
      el('p', {}, `Die erste Wochenbilanz erscheint nach ${CONFIG.report.weeksPerMonth} Tagen.`),
      el('button', { class: 'btn wide', onclick: ctx.closeModal }, 'Schließen'),
    ];
  }
  const m = monthStatement(state.lastMonth);
  const last = m.routes.at(-1);
  const advice = last && routeById(state, last.id)
    ? routeProfitAdvice(last, state.planes.filter(plane => plane.pendingRoute === last.id
      || (plane.route === last.id && plane.pendingRoute === null)).length) : null;
  const scale = Math.max(1, ...m.routes.map(({ profit }) => Math.abs(profit)));
  return [
    el('h2', {}, `Wochenbilanz ${m.no}`),
    reportTabs('month', ctx.show),
    el('div', { class: 'statement' },
      // The account first: where it started, what changed it, where it stands.
      m.cashStart === null ? null : el('div', { class: 'cash-flow' },
        el('span', {}, 'Kasse'),
        el('b', {}, exactPrice(m.cashStart), el('i', { 'aria-hidden': 'true' }, ' → '), exactPrice(m.cashEnd))),
      ...m.cashLines.map(([key, amount]) => row(key === 'profit' && amount < 0 ? 'Verlust' : CASH_LINES[key], euro(amount),
        key === 'profit' ? tone(amount) + ' total' : '')),
      el('h4', { class: 'report-h' }, 'Woher der Gewinn kommt'),
      ...m.routes.map(r => el('div', { class: 'statement-route' },
        el('span', { class: 'report-name' }, swatch(r), routeName(r)),
        el('span', { class: 'profit-bar' + (r.profit < 0 ? ' neg' : ''), 'aria-hidden': 'true' },
          el('i', { style: `transform:scaleX(${Math.abs(r.profit) / scale})` })),
        el('b', { class: r.profit < 0 ? 'neg' : '' }, euro(r.profit)))),
      ...m.network.map(([key, amount]) => row(NETWORK_LINES[key], euro(-amount))),
      m.bonus ? row('Prämien', euro(m.bonus)) : null,
      row(m.profit < 0 ? 'Verlust' : 'Gewinn', euro(m.profit), tone(m.profit) + ' total'),
      advice ? el('p', { class: 'muted' }, advice) : null,
      details('month', 'Mehr Zahlen',
        row('Passagiere am Ziel', int(m.delivered)),
        m.transfers ? row('Umstiege', int(m.transfers)) : null,
        row('Umsatz', euro(m.revenue)),
        row('Flugkosten', euro(-m.flightCosts)),
        row('Fixkosten', euro(-m.fixed)),
        ...m.fixedParts.map(([key, amount]) => row('davon ' + FIXED_PARTS[key], euro(-amount), 'sub')),
        el('div', { class: 'report' },
          el('div', { class: 'report-row head' }, el('span', {}, 'Route'), el('span', {}, 'Fluggäste'), el('span', {}, 'Sitze voll'), el('span', {}, 'Umsatz')),
          ...m.routes.map(r => el('div', { class: 'report-row' },
            el('span', { class: 'report-name' }, swatch(r), routeName(r)),
            el('span', {}, int(r.pax)),
            el('span', {}, `${Math.round(r.load * 100)} %`),
            el('span', {}, exactPrice(r.revenue))))))),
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
