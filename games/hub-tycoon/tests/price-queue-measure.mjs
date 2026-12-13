// Reproduce the QA queue and print the alternative shown by the price window.
import { addWaiting } from '../src/sim/demand.js';
import { priceForecast } from '../src/sim/route-forecast.js';
import { queueHint } from '../src/sim/price-advice.js';
import { createNewGame } from './funded.js';
import { act } from './helpers.js';

const state = createNewGame('free', 1);
const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
state.airports.BER.waiting = [];
state.airports.PAR.waiting = [];
addWaiting(state.airports.BER, 'PAR', 'PAR', 220, state.day);
const route = state.routes.find(item => item.id === routeId);
const rows = priceForecast(state, route);
const current = rows.find(row => row.price === route.price);
const today = rows.reduce((top, row) => row.todayProfit > top.todayProfit ? row : top);
const normal = rows.reduce((top, row) => row.profit > top.profit ? row : top);
console.log(JSON.stringify({ current, today, normal, advice: queueHint(current, today, normal) }));
