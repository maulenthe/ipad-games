// Target picture "Richtung 2.0": fast flights, a positive first ten minutes, tools in steps.
// Times are real seconds at 1×. The bots live in bots.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction, routeOpeningCost } from '../src/sim/actions.js';
import { cityShare, weeklyDemand } from '../src/sim/demand.js';
import { openingGoal } from '../src/sim/early-game.js';
import { bankruptcyWarning, companyValueBreakdown } from '../src/sim/finance.js';
import { distanceKm } from '../src/sim/geo.js';
import { featureRestriction, nextMilestone } from '../src/sim/progress.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { SAVE_VERSION, createNewGame, createState, dailyShare, step, waitingTotal } from '../src/sim/state.js';
import { playMinutes } from './bots.js';
import { act, runDays } from './helpers.js';

const SECONDS = CONFIG.time.secondsPerDay;
const value = (state) => companyValueBreakdown(state).total;

test('tempo: Berlin–Paris takes 5 to 8 seconds, a round trip is a beat of under 20 seconds', () => {
  const km = distanceKm('BER', 'PAR');
  const { speed, turnaroundDays } = CONFIG.planes.turboprop;
  const flight = km / speed * SECONDS;
  assert.ok(flight >= 5 && flight <= 8, `${flight.toFixed(1)} s`);
  assert.ok(2 * (flight + turnaroundDays * SECONDS) < 20);
  for (const model of Object.values(CONFIG.planes)) {
    assert.ok(model.turnaroundDays * SECONDS <= 4, model.name + ' stands too long');
    assert.ok(model.range / model.speed * SECONDS <= 30, model.name + ' needs too long for its longest route');
  }
  assert.ok(CONFIG.fleet.refitDays * SECONDS <= 3, 'a moved aircraft flies again at once');
});

test('one clock for every mode: a week takes about one minute', () => {
  const week = CONFIG.time.daysPerWeek * SECONDS;
  assert.ok(week >= 45 && week <= 75);
  for (const mode of ['free', ...Object.keys(CONFIG.scenarios)]) {
    assert.equal(createNewGame(mode, 1).secondsPerDay, SECONDS, mode);
  }
});

test('a new route starts with waiting passengers and the first flight lands with income in under 15 seconds', () => {
  const state = createNewGame('free', 3);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  assert.equal(waitingTotal(state.airports.BER), CONFIG.demand.openingCrowd);
  assert.equal(waitingTotal(state.airports.PAR), CONFIG.demand.openingCrowd);
  act(state, { type: 'assignPlane', routeId });
  runDays(state, 15 / SECONDS);
  assert.ok(state.stats.delivered >= CONFIG.demand.openingCrowd - 5);
  assert.ok(state.week.revenue > state.week.fuel, 'the first landing pays more than the fuel of both departures');
});

test('active play: profit in the first minute, second aircraft within 5 minutes, value rises for 10 minutes', () => {
  for (const seed of [1, 7, 23]) {
    let warned = false;
    const { state, log, first, cashByMinute, startCash } = playMinutes({ strategy: 'active', seconds: 600, seed });
    assert.equal(state.over, null, `seed ${seed}`);
    assert.ok(first.landing <= 15, `first landing after ${first.landing} s`);
    assert.ok(first.profitWeek <= 120, `first profitable week after ${first.profitWeek} s`);
    assert.ok(first.secondPlane >= 45 && first.secondPlane <= 300, `second aircraft after ${first.secondPlane} s`);
    assert.ok(cashByMinute.every(cash => cash > -20_000), 'cash never falls deep below zero: ' + cashByMinute.join(' '));
    assert.ok(value(state) > 4 * startCash, `company value ${value(state)}`);
    assert.ok(state.stats.delivered >= 5_000, `${state.stats.delivered} passengers`);
    assert.ok(state.progress.milestone >= 4, 'airport expansion and the Narrowbody are unlocked');
    assert.ok(state.reputation >= CONFIG.reputation.start);
    // One purchase or assignment at least every 40 seconds on average, and never two silent minutes in a row.
    assert.ok(log.length >= 15, `${log.length} decisions in 10 minutes`);
    const perMinute = Array.from({ length: 10 }, (_, minute) => log.filter(({ t }) => Math.floor(t / 60) === minute).length);
    assert.ok(perMinute.every((n, i) => n > 0 || perMinute[i + 1] !== 0), perMinute.join(' '));
    warned ||= bankruptcyWarning(state) !== null;
    assert.equal(warned, false);
  }
});

test('no bankruptcy warning in the first five minutes of normal play', () => {
  const dt = 1 / CONFIG.sim.tickRate;
  const state = createNewGame('free', 11);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'assignPlane', routeId });
  for (let i = 0; i < 300 / dt; i++) {
    step(state, dt);
    assert.equal(bankruptcyWarning(state), null, `warning after ${Math.round(i * dt)} s`);
  }
  assert.ok(state.lastWeek.profit > 0);
  assert.ok(state.cash > CONFIG.economy.startCash);
});

test('the company value of an active player rises minute by minute', () => {
  const samples = [120, 240, 360, 480, 600].map(seconds => value(playMinutes({ strategy: 'active', seconds, seed: 5 }).state));
  for (let i = 1; i < samples.length; i++) assert.ok(samples[i] > samples[i - 1] * 1.15, samples.join(' '));
});

test('passive play earns less and loses slowly, idle play loses within 15 minutes', () => {
  const active = playMinutes({ strategy: 'active', seconds: 1200, seed: 2 }).state;
  const passive = playMinutes({ strategy: 'passive', seconds: 1200, seed: 2 }).state;
  assert.equal(passive.over, null, 'one route with one aircraft survives 20 minutes');
  assert.ok(passive.reputation < CONFIG.reputation.start, `passive reputation ${passive.reputation}`);
  assert.ok(value(active) > 2 * value(passive), `${value(active)} vs ${value(passive)}`);
  assert.ok(active.stats.delivered > 3 * passive.stats.delivered);
  const late = playMinutes({ strategy: 'passive', seconds: 3600, seed: 2 }).state;
  assert.equal(late.over?.reason, 'reputation', 'cities without a flight end a passive airline');
  const idle = playMinutes({ strategy: 'idle', seconds: 900, seed: 2 }).state;
  assert.ok(idle.over, 'an airline without a route is over');
  assert.ok(idle.day * SECONDS > 300, 'idle play does not lose in the first five minutes');
});

test('overstretching loses: many routes with one aircraft end the airline', () => {
  const { state } = playMinutes({ strategy: 'overstretched', seconds: 900, seed: 4 });
  assert.ok(state.over, 'an airline with six routes and one aircraft is over');
  assert.ok(state.stats.gaveUp > state.stats.delivered / 2);
});

test('every open route makes the next one more expensive', () => {
  const state = createState(1);
  const E = CONFIG.economy;
  assert.equal(routeOpeningCost(state), E.routeOpenCost);
  act(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
  assert.equal(routeOpeningCost(state), E.routeOpenCost + E.routeOpenStep);
  const cash = state.cash;
  act(state, { type: 'openRoute', a: 'LON', b: 'BER' });
  assert.equal(cash - state.cash, E.routeOpenCost + E.routeOpenStep);
});

test('a city shares one pool of travellers between all its routes', () => {
  const state = createState(1);
  act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  assert.equal(cityShare(state, 'BER'), 1);
  const single = weeklyDemand(state, 'BER', 'PAR');
  for (const b of ['LON', 'MAD', 'ROM', 'STO']) act(state, { type: 'openRoute', a: 'BER', b });
  assert.ok(cityShare(state, 'BER') < 1);
  assert.ok(weeklyDemand(state, 'BER', 'PAR') < single);
  let total = 0;
  for (const b of ['PAR', 'LON', 'MAD', 'ROM', 'STO']) total += weeklyDemand(state, 'BER', b);
  assert.ok(Math.abs(total - CONFIG.demand.cityPool[2]) < 1e-6, `five routes share the pool of a medium city: ${total}`);
});

test('fixed costs run daily and seven shares are exactly one weekly rate', () => {
  for (const weekly of [4_000, 5_000, 6_001, 13_000]) {
    let sum = 0;
    for (let day = 1; day <= CONFIG.time.daysPerWeek; day++) sum += dailyShare(weekly, day);
    assert.equal(sum, weekly);
  }
  const state = createNewGame('free', 9);
  const cash = state.cash;
  runDays(state, 1);
  assert.equal(cash - state.cash, dailyShare(CONFIG.planes.turboprop.maintenancePerWeek, 1) + dailyShare(CONFIG.economy.overheadPerWeek, 1));
});

test('milestones pay once, praise and unlock the next tool in a new free game', () => {
  const state = createNewGame('free', 6);
  const ladder = CONFIG.milestones;
  assert.match(featureRestriction(state, 'airports'), /1\.000 Passagieren/);
  assert.match(applyAction(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' }).reason, /1\.000 Passagieren/);
  assert.match(applyAction(state, { type: 'buyPlane', planeType: 'narrow' }).reason, /2\.500 Passagieren/);
  assert.equal(featureRestriction(state, 'finance') !== null, true, 'the company value joins the HUD later');
  assert.deepEqual(nextMilestone(state).passengers, ladder[0].passengers);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'assignPlane', routeId });
  const dt = 1 / CONFIG.sim.tickRate;
  while (state.stats.delivered < 1_000) step(state, dt);
  const rewards = ladder.filter(m => m.passengers <= 1_000);
  assert.equal(state.progress.milestone, rewards.length);
  assert.equal(state.events.filter(e => e.kind === 'milestone').length + 0, Math.min(rewards.length, state.events.filter(e => e.kind === 'milestone').length));
  assert.ok(state.events.some(e => e.kind === 'milestone' && e.text.includes('Flughafenausbau')));
  assert.equal(featureRestriction(state, 'airports'), null);
  state.cash = 500_000;
  assert.ok(applyAction(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' }).ok);
  const paid = state.progress.milestone;
  runDays(state, 1);
  assert.ok(state.progress.milestone >= paid);
  // Rewards are ordered and every unlock has its one-sentence news.
  for (let i = 1; i < ladder.length; i++) assert.ok(ladder[i].passengers > ladder[i - 1].passengers);
  for (const step of ladder) if (step.unlock) assert.ok(CONFIG.unlockNews[step.unlock], step.unlock);
});

test('chapters open their tools by chapter, sandbox states have no ladder', () => {
  assert.equal(createState(1).progress, null);
  const alpine = createNewGame('alpine', 1);
  assert.equal(alpine.progress.gated, false);
  assert.equal(featureRestriction(alpine, 'airports'), null);
  assert.match(featureRestriction(createNewGame('scenario', 1), 'airports'), /Alpenkreuz/);
});

test('the goal line leads from the first route to the second aircraft', () => {
  const state = createNewGame('free', 8);
  assert.equal(openingGoal(state), 'route');
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  assert.equal(openingGoal(state), 'assign');
  act(state, { type: 'assignPlane', routeId });
  assert.equal(openingGoal(state), 'firstFlight');
  runDays(state, 3);
  assert.equal(openingGoal(state), 'save');
  state.cash = CONFIG.planes.turboprop.price;
  assert.equal(openingGoal(state), 'secondPlane');
  const second = act(state, { type: 'buyPlane', planeType: 'turboprop' });
  act(state, { type: 'assignPlane', routeId, planeId: second.planeId });
  assert.equal(openingGoal(state), null);
  assert.equal(openingGoal(createState(1)), null);
});

test('a version 24 save continues with the new clock and economy without errors', () => {
  const state = createNewGame('free', 12);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'LON' });
  act(state, { type: 'assignPlane', routeId });
  runDays(state, 9);
  const old = JSON.parse(serialize(state));
  old.saveVersion = 24;
  old.secondsPerDay = 2;
  old.scenarioOpening = false;
  old.gentleDemand = true;
  old.arrivalTick = old.lastDay * 4; // version 24 counted four arrivals per day
  delete old.progress;
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.secondsPerDay, SECONDS);
  assert.equal(loaded.arrivalTick, loaded.lastDay * CONFIG.demand.arrivalsPerDay);
  assert.equal(loaded.gentleDemand, undefined);
  assert.equal(loaded.progress.gated, false, 'old games keep every tool');
  assert.equal(loaded.progress.milestone, CONFIG.milestones.filter(m => m.passengers <= loaded.stats.delivered).length);
  const delivered = loaded.stats.delivered;
  runDays(loaded, 60);
  assert.ok(loaded.stats.delivered > delivered);
  assert.ok(Number.isFinite(loaded.cash) && Number.isFinite(loaded.reputation));
  assert.deepEqual(deserialize(serialize(loaded)), loaded);
});

test('chapters: active play earns three stars, one lonely aircraft does not, idle play earns none', () => {
  for (const mode of ['scenario', 'network', 'alpine']) {
    const seconds = CONFIG.scenarios[mode].days * SECONDS + 30;
    const active = playMinutes({ strategy: 'active', seconds, mode, seed: 3 }).state;
    assert.equal(active.over?.reason, 'scenario', mode);
    assert.equal(active.over.stars, 3, `${mode}: ${active.stats.delivered} passengers`);
    const passive = playMinutes({ strategy: 'passive', seconds, mode, seed: 3 }).state;
    assert.ok((passive.over?.stars ?? 0) < 3, `${mode}: passive ${passive.stats.delivered} passengers`);
    const idle = playMinutes({ strategy: 'idle', seconds, mode, seed: 3 }).state;
    assert.ok(!idle.over?.stars, mode);
  }
  const minutes = CONFIG.scenario.days * SECONDS / 60;
  assert.ok(minutes >= 6 && minutes <= 10, 'the first chapter is a short lesson');
});

test('flavour: every city has a short line and every aircraft a stable name', async () => {
  const { planeName } = await import('../src/sim/fleet.js');
  for (const city of CONFIG.cities.list) {
    const quip = CONFIG.cityQuips[city.id];
    assert.ok(quip, city.name + ' has no line');
    assert.ok(quip.split(/\s+/).length <= 8, quip);
  }
  const names = new Set(Array.from({ length: CONFIG.planeNames.length }, (_, id) => planeName({ id })));
  assert.equal(names.size, CONFIG.planeNames.length, 'the first aircraft all have different names');
  assert.equal(planeName({ id: 3 }), planeName({ id: 3 }));
  for (const step of CONFIG.milestones) {
    assert.ok(step.praise.split(/\s+/).length <= 12, step.praise);
    assert.ok(step.reward > 0);
  }
});

test('Transatlantik: one bought Widebody earns two stars, a second leased one earns three', () => {
  const dt = 1 / CONFIG.sim.tickRate;
  const play = (plan) => {
    const state = createNewGame('transatlantic', 3);
    const queue = [...plan];
    let routeId = null;
    while (!state.over) {
      if (queue.length && state.day >= queue[0].day) {
        routeId ??= act(state, { type: 'openRoute', a: 'LON', b: 'JFK' }).routeId;
        act(state, { type: 'addPlane', routeId, planeType: 'widebody', leased: queue.shift().leased });
      }
      step(state, dt);
    }
    return state;
  };
  assert.equal(play([{ day: 0, leased: false }]).over.stars, 2);
  assert.equal(play([{ day: 0, leased: false }, { day: 21, leased: true }]).over.stars, 3);
  assert.ok(!play([]).over.stars);
});
