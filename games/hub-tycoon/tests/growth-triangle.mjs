// Controlled comparison: both runs start from the same artificially funded triangle.
import { CONFIG } from '../src/config.js';
import { createState, step, isOver, waitingTotal } from '../src/sim/state.js';
import { capacity, weeklyDemand } from '../src/sim/demand.js';
import { applyAction, routeOpeningCost } from '../src/sim/actions.js';
import { canServe, seatsPerWeek } from '../src/sim/fleet.js';
import { companyValueBreakdown } from '../src/sim/finance.js';
import { upgradePrice } from '../src/sim/airport.js';
import { legFlows } from '../src/sim/route-forecast.js';

const dt = 1 / CONFIG.sim.tickRate;
const endDay = 52 * 7 * CONFIG.time.daysPerWeek;
function act(state, action) {
  const result = applyAction(state, action);
  if (!result.ok) throw new Error(`${action.type}: ${result.reason ?? JSON.stringify(result)}`);
  return result;
}
function baseline(seed) {
  const state = createState(seed);
  state.cash = 3_000_000; // Artificial funding isolates the network, not the opening.
  for (const [a, b, type] of [['BER', 'PAR', 'turboprop'], ['LON', 'PAR', 'narrow'], ['BER', 'LON', 'narrow']]) {
    const route = act(state, { type: 'openRoute', a, b });
    act(state, { type: 'addPlane', routeId: route.routeId, planeType: type });
  }
  return state;
}
for (const seed of [1, 7, 23]) {
  const original = baseline(seed);
  for (const variant of ['triangle', 'grow', 'grow-upgrade', 'grow-upgrade-fleet', 'grow-upgrade-capped', 'grow-upgrade-demand', 'grow-upgrade-flow']) {
    const grow = variant !== 'triangle';
    const state = structuredClone(original);
    let lastDay = -1;
    let beforeLoss = null;
    let terminalUpgrades = 0;
    let addedPlanes = 0;
    const connected = () => new Set(state.routes.flatMap(route => [route.a, route.b]));
    while (state.day < endDay && !isOver(state)) {
      if (grow && Math.floor(state.day) !== lastDay) {
        lastDay = Math.floor(state.day);
        const nodes = connected();
        const extra = state.unlocked.find(city => !nodes.has(city) && canServe({ a: 'PAR', b: city }, CONFIG.planes.turboprop));
        const price = routeOpeningCost(state) + CONFIG.planes.turboprop.price;
        if (extra && state.cash >= 600_000 + price) {
          const opened = act(state, { type: 'openRoute', a: 'PAR', b: extra });
          act(state, { type: 'addPlane', routeId: opened.routeId, planeType: 'turboprop' });
        }
        if (['grow-upgrade', 'grow-upgrade-fleet', 'grow-upgrade-capped', 'grow-upgrade-demand', 'grow-upgrade-flow'].includes(variant)) {
          for (const city of state.unlocked) {
            const airport = state.airports[city];
            const cost = upgradePrice(city, airport.upgrades, 'terminal');
            if (cost !== null && state.cash >= 600_000 + cost
                && waitingTotal(airport) >= capacity(city, state) * 0.7) {
              const result = applyAction(state, { type: 'upgradeAirport', city, kind: 'terminal' });
              if (result.ok) terminalUpgrades++;
            }
          }
        }
        if (['grow-upgrade-fleet', 'grow-upgrade-capped', 'grow-upgrade-demand', 'grow-upgrade-flow'].includes(variant)
            && state.cash >= 600_000 + CONFIG.planes.turboprop.price) {
          let best = null;
          const flows = variant === 'grow-upgrade-flow' ? legFlows(state) : null;
          for (const route of state.routes) {
            if (!canServe(route, CONFIG.planes.turboprop)) continue;
            if (variant === 'grow-upgrade-capped' && state.planes.filter(plane => plane.route === route.id).length >= 2) continue;
            if (variant === 'grow-upgrade-demand') {
              const planes = state.planes.filter(plane => plane.route === route.id);
              const demand = weeklyDemand(state, route.a, route.b, route.price) + weeklyDemand(state, route.b, route.a, route.price);
              if (seatsPerWeek(route, planes, state) >= demand * 0.9) continue;
            }
            if (flows) {
              const planes = state.planes.filter(plane => plane.route === route.id && plane.pendingRoute === null);
              const directionalSeats = seatsPerWeek(route, planes, state) / 2;
              if (Math.max(flows.get(`${route.a}>${route.b}`) ?? 0, flows.get(`${route.b}>${route.a}`) ?? 0) <= directionalSeats * 1.1) continue;
            }
            const waiting = [[route.a, route.b], [route.b, route.a]].reduce((total, [from, to]) =>
              total + state.airports[from].waiting.filter(group => group.next === to).reduce((sum, group) => sum + group.n, 0), 0);
            if (waiting >= 100 && (!best || waiting > best.waiting)) best = { route, waiting };
          }
          if (best && applyAction(state, { type: 'addPlane', routeId: best.route.id, planeType: 'turboprop' }).ok) addedPlanes++;
        }
      }
      step(state, dt);
      if (!beforeLoss && state.day >= 350) {
        beforeLoss = { reputation: state.reputation, delivered: state.stats.delivered,
          gaveUp: state.stats.gaveUp, rejected: state.stats.rejected,
          fullAirports: state.unlocked.filter(city => waitingTotal(state.airports[city]) >= capacity(city, state)).length,
          connected: connected().size, unlocked: state.unlocked.length };
      }
    }
    console.log(JSON.stringify({ seed, variant, terminalUpgrades, addedPlanes, targetDays: endDay, reachedDays: state.day,
      value: companyValueBreakdown(state).total, cash: state.cash, reputation: state.reputation,
      routes: state.routes.length, delivered: state.stats.delivered, gaveUp: state.stats.gaveUp,
      rejected: state.stats.rejected, beforeLoss, over: state.over }));
  }
}
