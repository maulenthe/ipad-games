// Baseline for the follow-up: a full terminal rejects arrivals, while the route quote uses market demand.
import { createNewGame } from './funded.js';
import { act, runDays } from './helpers.js';
import { addWaiting, capacity } from '../src/sim/demand.js';
import { routeForecast } from '../src/sim/route-forecast.js';
import { routeProfit } from '../src/sim/finance.js';

const state = createNewGame('free', 1);
const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
const route = state.routes.find(item => item.id === routeId);
state.airports.BER.waiting = [];
state.airports.PAR.waiting = [];
const empty = routeForecast(state, route);
const emptyRun = structuredClone(state);
runDays(emptyRun, 7);
addWaiting(state.airports.BER, 'PAR', 'PAR', capacity('BER', state), state.day);
const full = routeForecast(state, route);
runDays(state, 7);
console.log(JSON.stringify({ empty, full, rejectedEmpty: emptyRun.stats.rejected, rejectedFull: state.stats.rejected }));

// Compare the unchanged model with the next player-day's observed route ledger.
// Identical seeds isolate the effect of different initial queue sizes.
for (const seed of [1, 7, 17]) for (const planes of [1, 2]) for (const share of [0, 0.5, 1]) {
  const s = createNewGame('free', seed);
  const opened = act(s, { type: 'openRoute', a: 'BER', b: 'PAR' });
  for (let i = 0; i < planes; i++) act(s, { type: 'addPlane', routeId: opened.routeId, planeType: 'turboprop' });
  const r = s.routes.find(item => item.id === opened.routeId);
  s.airports.BER.waiting = [];
  s.airports.PAR.waiting = [];
  addWaiting(s.airports.BER, 'PAR', 'PAR', Math.floor(capacity('BER', s) * share), s.day);
  const plan = routeForecast(s, r);
  runDays(s, 7);
  console.log(JSON.stringify({ seed, planes, share, planPax: plan.passengers, planProfit: plan.profit,
    actualPax: r.lastWeek.pax, actualProfit: routeProfit(r.lastWeek), rejected: s.stats.rejected,
    cash: Math.round(s.cash) }));
}
