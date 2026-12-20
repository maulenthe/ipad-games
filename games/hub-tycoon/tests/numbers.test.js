// Every number a report shows is recalculated here against the simulation (Gesellschafter 20.12.: „Zahlen falsch“).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { playMinutes } from './bots.js';
import { act, runDays } from './helpers.js';
import { companyValueBreakdown, routeProfit } from '../src/sim/finance.js';
import { planeCosts, planeResale, legFuelCost } from '../src/sim/fleet.js';
import { distanceKm } from '../src/sim/geo.js';
import { migrate } from '../src/sim/migrate.js';
import { weeklySlotFee } from '../src/sim/network-cost.js';
import { routeForecast } from '../src/sim/route-forecast.js';
import { createNewGame, createState, planesOnRoute, SAVE_VERSION } from '../src/sim/state.js';
import { cashChange, financeStatement, hangarCost, monthStatement, reputationStatement, resultStatement, yearStatement } from '../src/sim/statement.js';
import { loanPayment } from '../src/sim/finance.js';
import { scenarioProgress } from '../src/sim/scenarios.js';

const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

/** Play a bot game and collect every closed day, week report and month report together with the account. */
function record(options) {
  const days = [];
  const months = [];
  const years = [];
  const plans = [];
  let cash = null;
  let plan = null;
  const { state, startCash } = playMinutes({ ...options, observe(s, phase) {
    if (phase === 'start') cash = s.cash;
    if (phase !== 'step') return;
    if (s.lastWeek && s.lastWeek !== days.at(-1)?.ledger) {
      days.push({ ledger: s.lastWeek, cashBefore: cash, cashAfter: s.cash, value: companyValueBreakdown(s).total,
        chart: s.company.history.at(-1).value });
      cash = s.cash;
      if (plan) for (const route of s.routes) if (plan.has(route.id) && route.lastWeek) plans.push({ plan: plan.get(route.id), real: route.lastWeek });
      plan = new Map(s.routes.map(route => [route.id, routeForecast(s, route)]));
      for (const route of s.routes) checkRoutePlan(s, route, plan.get(route.id));
    }
    if (s.lastMonth && s.lastMonth !== months.at(-1)) months.push(s.lastMonth);
    if (s.lastYear && s.lastYear !== years.at(-1)) years.push(s.lastYear);
  } });
  return { state, startCash, days, months, years, plans };
}

/** The lines of the route panel: every total is the product or the sum the panel prints next to it. */
function checkRoutePlan(state, route, plan) {
  const planes = planesOnRoute(state, route.id).filter(plane => plane.pendingRoute === null);
  const fixed = weeklySlotFee(state) + sum(planes, plane => {
    const { maintenance, leaseWeek } = planeCosts(state, plane.type);
    return maintenance + (plane.leased ? leaseWeek : 0);
  });
  assert.equal(plan.revenue, plan.passengers * plan.ticket, 'Umsatz = Fluggäste × Ticket');
  assert.equal(plan.fixed, fixed, 'Fixkosten = Flugzeuge + Route');
  assert.equal(plan.costs, plan.flightCosts + plan.fixed);
  assert.equal(plan.profit, plan.revenue - plan.flightCosts - plan.fixed, 'Gewinn = Umsatz − Flugkosten − Fixkosten');
  assert.equal(plan.load, plan.seats ? Math.round(100 * plan.passengers / plan.seats) : 0);
  if (plan.flightCost !== null) {
    assert.equal(plan.flightCost, legFuelCost(state, planes[0].type, distanceKm(route.a, route.b)), 'Preis je Flug wie in der Simulation');
    assert.equal(plan.flightCosts, Math.round(plan.flights * plan.flightCost), 'Flugkosten = Flüge × Preis je Flug');
  }
  assert.ok(plan.passengers <= plan.seats, 'nie mehr Fluggäste als Sitze');
}

const GAMES = [
  { name: 'Neues Spiel, Kauf', mode: 'free', financing: 'buy', seconds: 900, seed: 3 },
  { name: 'Neues Spiel, Leasing', mode: 'free', financing: 'lease', seconds: 900, seed: 5 },
  { name: 'Berlin–Paris', mode: 'scenario', financing: 'lease', seconds: 460, seed: 2 },
  { name: 'Europanetz', mode: 'network', financing: 'buy', seconds: 900, seed: 7 },
];

for (const game of GAMES) {
  test(`${game.name}: jeder Tag erklärt die Änderung der Kasse auf den Euro`, () => {
    const { days, months, startCash } = record(game);
    assert.ok(days.length >= 8, `${days.length} Tage`);
    for (const [i, { ledger, cashBefore, cashAfter, value, chart }] of days.entries()) {
      const profit = ledger.revenue + ledger.bonus - ledger.fuel - ledger.maintenance - ledger.leasing - ledger.slots
        - ledger.hubs - ledger.overhead - ledger.loanInterest;
      assert.equal(ledger.profit, profit, `Tag ${i + 1}: Gewinn = Summe der Posten`);
      assert.equal(cashAfter - cashBefore, cashChange(ledger), `Tag ${i + 1}: Kasse`);
      assert.equal(chart, value, `Tag ${i + 1}: Verlauf des Unternehmenswerts`);
    }
    assert.ok(months.length >= 1);
    const per = CONFIG.report.weeksPerMonth;
    for (const [i, month] of months.entries()) {
      const m = monthStatement(month);
      const week = days.slice(i * per, (i + 1) * per).map(day => day.ledger);
      // Totals of the report = the seven days.
      assert.equal(m.profit, sum(week, day => day.profit), `Woche ${m.no}: Gewinn = Summe der Tage`);
      assert.equal(m.revenue, sum(week, day => day.revenue));
      assert.equal(m.delivered, sum(week, day => day.delivered));
      // The account: start + lines = end, and the start is the end of the report before.
      assert.equal(m.cashStart, i ? months[i - 1].cashEnd : startCash, `Woche ${m.no}: Kasse am Anfang`);
      assert.equal(m.cashEnd, days[(i + 1) * per - 1].cashAfter, `Woche ${m.no}: Kasse am Ende`);
      assert.equal(m.cashStart + sum(m.cashLines, ([, amount]) => amount), m.cashEnd, `Woche ${m.no}: Posten = Änderung der Kasse`);
      // Where the profit comes from: routes − network costs + rewards.
      assert.equal(m.routesProfit - m.networkCosts + m.bonus, m.profit, `Woche ${m.no}: Routen − Netz + Prämien = Gewinn`);
      assert.equal(sum(m.network, ([, amount]) => amount), m.networkCosts);
      for (const [key, amount] of m.network) assert.ok(amount > 0, `${key} ist ein Kostenposten`);
      // The classic view of the same profit.
      assert.equal(m.revenue - m.flightCosts - m.fixed + m.bonus, m.profit, `Woche ${m.no}: Umsatz − Kosten + Prämien = Gewinn`);
      assert.equal(sum(m.fixedParts, ([, amount]) => amount), m.fixed);
      // Route lines.
      assert.equal(sum(m.routes, route => route.revenue), m.revenue, 'Umsatz der Routen = Umsatz');
      assert.equal(sum(m.routes, route => route.fuel), m.flightCosts, 'Flugkosten der Routen = Flugkosten');
      for (const route of m.routes) {
        assert.equal(route.profit, route.revenue - route.fuel - route.fixed);
        assert.ok(route.load >= 0 && route.load <= 1, 'Auslastung 0–100 %');
      }
      const carried = sum(m.routes, route => route.pax);
      assert.ok(carried >= m.delivered + m.transfers, 'Fluggäste der Routen ≥ am Ziel + Umstiege');
    }
  });
}

test('die Monatsbilanz zählt Prämien zum Gewinn: Gewinn = Summe der 28 Tage', () => {
  const { days, years } = record({ mode: 'free', financing: 'buy', seconds: 1700, seed: 3 });
  assert.equal(years.length, 1);
  const y = yearStatement(years[0]);
  const ledgers = days.slice(0, CONFIG.time.weeksPerYear).map(day => day.ledger);
  assert.ok(y.bonus > 0, 'die Partie hat Prämien');
  assert.equal(y.bonus, sum(ledgers, day => day.bonus));
  assert.equal(y.profit, sum(ledgers, day => day.profit));
  assert.equal(y.revenue + y.bonus - y.costs, y.profit);
  assert.equal(y.growth, y.endValue - y.startValue);
  assert.equal(y.endValue, days[CONFIG.time.weeksPerYear - 1].value);
  assert.deepEqual([y.firstDay, y.lastDay], [1, 28]);
});

test('der Plan einer Route trifft die Simulation (Neues Spiel, Summe aller Routen-Tage)', () => {
  // A chapter with demand swings is no fair comparison: the plan of the morning cannot know a swing that starts at noon.
  const { plans } = record({ mode: 'free', financing: 'buy', seconds: 900, seed: 3 });
  assert.ok(plans.length > 40);
  const near = (real, plan, share, name) => assert.ok(Math.abs(real - plan) <= share * real, `${name}: Plan ${plan}, wirklich ${real}`);
  near(sum(plans, p => p.real.revenue), sum(plans, p => p.plan.revenue), 0.08, 'Umsatz');
  near(sum(plans, p => p.real.fuel), sum(plans, p => p.plan.flightCosts), 0.05, 'Flugkosten');
  near(sum(plans, p => p.real.fixed), sum(plans, p => p.plan.fixed), 0.03, 'Fixkosten');
  near(sum(plans, p => routeProfit(p.real)), sum(plans, p => p.plan.profit), 0.12, 'Gewinn');
});

test('eine geschlossene Route bleibt mit ihren Zahlen in der Wochenbilanz', () => {
  const state = createState(4);
  const keep = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  const drop = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
  act(state, { type: 'addPlane', routeId: keep });
  act(state, { type: 'addPlane', routeId: drop, planeType: 'turboprop', leased: true });
  runDays(state, 3 * CONFIG.time.daysPerWeek);
  act(state, { type: 'closeRoute', routeId: drop });
  runDays(state, 4 * CONFIG.time.daysPerWeek);
  const m = monthStatement(state.lastMonth);
  assert.equal(m.routes.length, 2);
  assert.ok(m.routes.find(route => route.id === drop).revenue > 0);
  assert.equal(sum(m.routes, route => route.revenue), m.revenue);
  assert.equal(m.routesProfit - m.networkCosts + m.bonus, m.profit);
  // The parked leased aircraft is the hangar line: four days of its lease rate (no maintenance in the hangar).
  const parked = state.planes.find(plane => plane.route === null);
  assert.deepEqual(m.network.find(([key]) => key === 'hangar'), ['hangar', 4 * hangarCost(state, parked)]);
  assert.deepEqual(state.closedRoutes, []);
});

test('Kauf, Verkauf, Ausbau und Kredit stehen als eigene Posten in der Kasse', () => {
  const state = createState(6);
  const start = state.cash;
  const routeId = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  act(state, { type: 'addPlane', routeId });
  const spare = act(state, { type: 'buyPlane', planeType: 'turboprop' }).planeId;
  act(state, { type: 'upgradeAirport', city: 'LON', kind: 'terminal' });
  act(state, { type: 'takeLoan' });
  const resale = planeResale(state, state.planes.find(plane => plane.id === spare));
  act(state, { type: 'sellPlane', planeId: spare });
  const spent = CONFIG.economy.routeOpenCost + CONFIG.planes.narrow.price + CONFIG.planes.turboprop.price + CONFIG.airports.upgrades.terminal.price;
  assert.equal(state.week.invest, spent);
  assert.equal(state.week.sales, resale);
  assert.equal(state.week.loan, CONFIG.economy.loan.amount);
  assert.equal(state.cash, start - spent + resale + CONFIG.economy.loan.amount);
  runDays(state, CONFIG.report.weeksPerMonth * CONFIG.time.daysPerWeek);
  const m = monthStatement(state.lastMonth);
  const line = key => m.cashLines.find(([name]) => name === key)[1];
  assert.equal(line('invest'), -spent);
  assert.equal(line('sales'), resale);
  assert.equal(line('loan'), CONFIG.economy.loan.amount);
  assert.equal(m.cashStart, start);
  assert.equal(m.cashEnd, state.cash);
});

test('ein Flugzeug im Hangar kostet pro Tag genau den Betrag, den Hangar und Flottenleiste nennen', () => {
  const state = createNewGame('free', 2);
  act(state, { type: 'buyPlane', planeType: 'turboprop', leased: true });
  const expected = sum(state.planes, plane => hangarCost(state, plane));
  runDays(state, CONFIG.time.daysPerWeek);
  assert.equal(state.lastWeek.maintenance + state.lastWeek.leasing, expected);
});

test('Unternehmenswert = Kasse + Verkaufswert der Flotte + Ausbau − Restschuld', () => {
  const { state } = record({ mode: 'free', financing: 'buy', seconds: 600, seed: 9 });
  const parts = companyValueBreakdown(state);
  assert.equal(parts.total, parts.cash + parts.fleet + parts.airports - parts.loan);
  assert.equal(parts.cash, state.cash);
  assert.equal(parts.fleet, sum(state.planes, plane => planeResale(state, plane)));
});

test('ein Spielstand vor v0.74 bekommt die neuen Posten mit 0', () => {
  const old = JSON.parse(JSON.stringify(record({ mode: 'free', financing: 'buy', seconds: 480, seed: 1 }).state));
  old.saveVersion = 31;
  for (const ledger of [old.week, old.month, old.lastWeek, old.lastMonth.totals]) for (const key of ['invest', 'sales', 'loan']) delete ledger[key];
  delete old.year.bonus;
  delete old.closedRoutes;
  delete old.lastMonth.cashEnd;
  const loaded = migrate(old);
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual([loaded.week.invest, loaded.lastWeek.sales, loaded.lastMonth.totals.loan, loaded.year.bonus], [0, 0, 0, 0]);
  assert.deepEqual(loaded.closedRoutes, []);
  const m = monthStatement(loaded.lastMonth);
  assert.equal(m.cashStart, null, 'ein alter Bericht kennt die Kasse nicht und zeigt sie nicht');
  assert.equal(m.routesProfit - m.networkCosts + m.bonus, m.profit);
  runDays(loaded, CONFIG.report.weeksPerMonth * CONFIG.time.daysPerWeek);
  assert.equal(Number.isFinite(loaded.cash), true);
});

test('die Berichtsfenster rechnen nicht selbst: Sie zeigen nur die Zahlen aus sim/statement.js', () => {
  const source = readFileSync(new URL('../src/report-panels.js', import.meta.url), 'utf8');
  const reports = source.slice(source.indexOf('export function yearReport'), source.indexOf('export function scenarioResult'));
  assert.doesNotMatch(reports, /\.totals\b|\.(maintenance|leasing|slots|overhead|loanInterest|fuel)\b/);
  assert.match(reports, /monthStatement\(/);
  assert.match(reports, /yearStatement\(/);
});

test('Finanzen, Ruf und Level-Ende zeigen Zahlen aus sim/statement.js', () => {
  const { state } = record({ mode: 'free', financing: 'buy', seconds: 480, seed: 4 });
  const f = financeStatement(state);
  assert.deepEqual([f.cash, f.profit, f.value], [state.cash, state.lastWeek.profit, companyValueBreakdown(state).total]);
  const offer = loanPayment(CONFIG.economy.loan.amount);
  assert.deepEqual(f.loan, { running: false, balance: CONFIG.economy.loan.amount, perDay: offer.principal + offer.interest,
    principal: offer.principal, interest: offer.interest, daysLeft: CONFIG.economy.loan.termWeeks });
  state.progress.gated = false;
  act(state, { type: 'takeLoan' });
  runDays(state, 3 * CONFIG.time.daysPerWeek);
  const running = financeStatement(state).loan;
  assert.equal(running.running, true);
  assert.equal(running.balance, state.loanBalance);
  assert.equal(running.daysLeft, CONFIG.economy.loan.termWeeks - 3, 'three rates are paid');
  assert.equal(running.daysLeft * running.principal, state.loanBalance);

  const r = reputationStatement(state);
  assert.equal(r.reputation, Math.round(state.reputation));
  assert.equal(r.lost, state.week.gaveUp + state.week.rejected);
  assert.ok(r.quote >= 0 && r.quote <= 100);
  assert.deepEqual(r.full, state.unlocked.filter(id => state.airports[id].full));
  assert.equal(reputationStatement(createNewGame('free', 1)).quote, null, 'no quote before the first passengers');

  const chapter = createNewGame('network', 1);
  chapter.stats.delivered = CONFIG.scenarios.network.passengers[0] + 500;
  const result = resultStatement(scenarioProgress(chapter));
  assert.equal(result.stars, 1);
  assert.deepEqual(result.targets.map(t => [t.earned, t.missing]),
    CONFIG.scenarios.network.passengers.map((target, i) => [i === 0, Math.max(0, target - chapter.stats.delivered)]));
  assert.equal(resultStatement(scenarioProgress(chapter), true).stars, 0, 'a lost game earns no star');

  const source = readFileSync(new URL('../src/report-panels.js', import.meta.url), 'utf8');
  for (const name of ['financePanel', 'reputationPanel']) {
    const body = source.slice(source.indexOf('export function ' + name)).split('\nexport function ')[0];
    assert.doesNotMatch(body, /loanPayment|serviceQuote|weeklyLeasing|\.gaveUp|\.rejected/, name + ' rechnet nicht selbst');
  }
});
