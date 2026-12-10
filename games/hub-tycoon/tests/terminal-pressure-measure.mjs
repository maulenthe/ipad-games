// Baseline for the follow-up: a full terminal rejects arrivals, while the route quote uses market demand.
import { createNewGame } from './funded.js';
import { act, runDays } from './helpers.js';
import { addWaiting, capacity } from '../src/sim/demand.js';
import { routeForecast } from '../src/sim/route-forecast.js';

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
