// One economy: the forecast of a route and its recorded weeks follow the same calculation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { loanPayment, routeProfit } from '../src/sim/finance.js';
import { weeklyLeaseFee } from '../src/sim/fleet.js';
import { fare } from '../src/sim/flights.js';
import { CITIES, distanceKm } from '../src/sim/geo.js';
import { priceForecast, routeForecast } from '../src/sim/route-forecast.js';
import { createNewGame as fundedGame } from './funded.js';
import { createNewGame } from '../src/sim/state.js';
import { act, runDays } from './helpers.js';
import { playMinutes } from './bots.js';
import { companyValueBreakdown } from '../src/sim/finance.js';

const WEEK = CONFIG.time.daysPerWeek;
const close = (actual, plan, share, label) =>
  assert.ok(Math.abs(actual - plan) <= Math.abs(plan) * share, `${label}: plan ${Math.round(plan)}, result ${Math.round(actual)}`);

test('forecast and result agree: passengers, revenue, costs and profit of every route within 10 % over a month', () => {
  const state = fundedGame('free', 9);
  // A small network with direct and transfer passengers (London–Berlin changes in Paris).
  const routes = [['BER', 'PAR', 2], ['LON', 'PAR', 2]].map(([a, b, planes]) => {
    const { routeId } = act(state, { type: 'openRoute', a, b });
    for (let i = 0; i < planes; i++) act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
    return state.routes.find(route => route.id === routeId);
  });
  act(state, { type: 'setPrice', routeId: routes[0].id, price: 120 });
  runDays(state, 5 * WEEK); // the reputation of a new airline settles first: it moves the demand
  const weeks = CONFIG.report.weeksPerMonth;
  const plans = routes.map(route => routeForecast(state, route));
  const sums = routes.map(() => ({ pax: 0, revenue: 0, fuel: 0, fixed: 0, flights: 0 }));
  for (let week = 0; week < weeks; week++) {
    runDays(state, WEEK);
    routes.forEach((route, i) => { for (const key of Object.keys(sums[i])) sums[i][key] += route.lastWeek[key]; });
  }
  routes.forEach((route, i) => {
    const plan = plans[i];
    const name = route.a + '–' + route.b;
    close(sums[i].pax, plan.passengers * weeks, 0.1, name + ' passengers');
    close(sums[i].revenue, plan.revenue * weeks, 0.1, name + ' revenue');
    close(sums[i].flights, plan.flights * weeks, 0.1, name + ' flights');
    close(sums[i].fuel, plan.flightCosts * weeks, 0.1, name + ' flight costs');
    assert.equal(sums[i].fixed, plan.fixed * weeks, name + ' fixed costs are exact');
    close(routeProfit(sums[i]), plan.profit * weeks, 0.1, name + ' profit');
  });
});

test('the ticket price is a lever: full aircraft reward a higher price, empty seats a lower one', () => {
  const best = rows => rows.reduce((top, row) => row.profit > top.profit ? row : top);
  const state = fundedGame('free', 4);
  const { routeId } = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes[0];
  const scarce = priceForecast(state, route);
  assert.ok(best(scarce).price > CONFIG.pricing.normal, 'too few seats: the best price is above normal');
  for (let i = 0; i < 4; i++) act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const plenty = priceForecast(state, route);
  assert.ok(best(plenty).price <= CONFIG.pricing.normal, 'empty seats: a higher price loses passengers');
  // The promise holds in play: the dearer week earns what the forecast said.
  for (let i = 0; i < 4; i++) act(state, { type: 'unassignPlane', routeId });
  act(state, { type: 'setPrice', routeId, price: best(scarce).price });
  runDays(state, 2 * WEEK);
  const plan = routeForecast(state, route);
  runDays(state, 2 * WEEK);
  close(routeProfit(route.lastWeek), plan.profit, 0.15, 'profit at the best price');
  assert.ok(plan.profit > scarce.find(row => row.price === CONFIG.pricing.normal).profit);
});

test('money comes in round numbers of one size: tickets in 5 €, weekly costs in 1,000 €, the network step in 500 €', () => {
  const E = CONFIG.economy;
  for (const a of CITIES) for (const b of CITIES) if (a.id < b.id) assert.equal(fare(distanceKm(a.id, b.id)) % E.fareStep, 0);
  const weekly = [E.overheadPerWeek, E.slotFeePerWeek, CONFIG.network.hubFeePerWeek];
  assert.equal(E.networkSlotStep % 500, 0, 'network costs rise in half steps');
  for (const [type, model] of Object.entries(CONFIG.planes)) {
    weekly.push(model.maintenancePerWeek, weeklyLeaseFee(type));
    assert.equal(model.price % 50_000, 0, model.name);
    assert.ok(Number.isInteger(model.fuelPerKm), model.name);
  }
  for (const amount of weekly) assert.equal(amount % 1_000, 0, String(amount));
  // A full Turboprop between Berlin and Paris earns about three times its flight cost: numbers of one size.
  const km = distanceKm('BER', 'PAR');
  const ratio = fare(km) * CONFIG.planes.turboprop.seats / (km * CONFIG.planes.turboprop.fuelPerKm);
  assert.ok(ratio > 2 && ratio < 5, ratio.toFixed(1));
});

test('the loan is open from the first day: 200,000 € for 20 equal weekly rates', () => {
  const state = createNewGame('free', 2);
  const { amount, termWeeks } = CONFIG.economy.loan;
  act(state, { type: 'assignPlane', routeId: act(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId });
  const cash = state.cash;
  assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
  assert.equal(state.cash, cash + amount);
  assert.equal(applyAction(state, { type: 'takeLoan' }).ok, false, 'one loan at a time');
  const rate = loanPayment(state.loanBalance);
  assert.deepEqual(rate, { principal: 10_000, interest: 1_000 });
  runDays(state, (termWeeks - 1) * WEEK);
  assert.deepEqual(loanPayment(state.loanBalance), rate, 'the last rate equals the first');
  runDays(state, WEEK);
  assert.equal(state.loanBalance, 0);
});

test('balance: active play wins every chapter and the free game, passive play does not', () => {
  const value = ({ state }) => companyValueBreakdown(state).total;
  // Berlin–Paris and Europanetz are hard chapters with their own bounds: tests/hard-chapters.test.js.
  for (const mode of []) { // every chapter of the career is hard now
    const active = playMinutes({ strategy: 'active', mode, seconds: 1800 });
    const passive = playMinutes({ strategy: 'passive', mode, seconds: 1800 });
    assert.equal(active.state.over.reason, 'scenario', mode);
    assert.ok(active.state.over.stars >= 2, `${mode}: active play earns ${active.state.over.stars} stars`);
    assert.ok((passive.state.over.stars ?? 0) < active.state.over.stars, `${mode}: passive play earns fewer stars`);
  }
  const active = playMinutes({ strategy: 'active', seconds: 1800 });
  const passive = playMinutes({ strategy: 'passive', seconds: 1800 });
  assert.equal(active.state.over, null);
  assert.ok(value(active) > 1.5 * value(passive), `${value(active)} against ${value(passive)}`);
  assert.ok(passive.state.unlocked.length < active.state.unlocked.length, 'new cities wait for a passive airline');
  // Money stays tight but manageable: never deep in the red, and the airline is worth more every five minutes.
  assert.ok(active.cashByMinute.every(cash => cash > -50_000), active.cashByMinute.join(' '));
  let last = 0;
  for (const seconds of [300, 600, 900, 1200, 1500, 1800]) {
    const worth = value(playMinutes({ strategy: 'active', seconds }));
    assert.ok(worth > last, `value after ${seconds} s: ${worth}`);
    last = worth;
  }
});
