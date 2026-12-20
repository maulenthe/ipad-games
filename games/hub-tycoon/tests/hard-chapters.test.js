// Level 1 (Berlin–Paris) and level 2 (Europanetz) are hard (Gesellschafter 20.12.): little money, dear leasing,
// demand that swings. The bots hold the bounds: lazy play misses the goal clearly, active play passes narrowly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { playMinutes } from './bots.js';
import { act, runDays } from './helpers.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { planeCosts } from '../src/sim/fleet.js';
import { ticketPrice, fare } from '../src/sim/flights.js';
import { distanceKm } from '../src/sim/geo.js';
import { migrate } from '../src/sim/migrate.js';
import { milestoneReward } from '../src/sim/progress.js';
import { createNewGame, SAVE_VERSION } from '../src/sim/state.js';
import { currentSwing, swingFactor, swingText } from '../src/sim/swings.js';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
// Every chapter with hard rules and the number of the eight bot games the active bot must pass.
const HARD = { scenario: 8, network: 8, alpine: 7 };

for (const [mode, mustPass] of Object.entries(HARD)) {
  const scenario = CONFIG.scenarios[mode];
  const goal = scenario.passengers[0];
  const seconds = scenario.days * CONFIG.time.secondsPerDay + 5;
  const play = (strategy, seed, observe = null) => playMinutes({ mode, strategy, financing: 'lease', seed, seconds, observe });

  test(`${scenario.name}: „lease 2 Flugzeuge und warte“ verfehlt das Ziel klar`, () => {
    for (const seed of SEEDS) {
      const { state } = play('lazy', seed);
      assert.equal(state.planes.length, 3, 'the starter aircraft and two leased ones');
      assert.equal(state.over.stars ?? 0, 0, `seed ${seed}: ${state.stats.delivered} passengers`);
      assert.ok(state.stats.delivered <= 0.72 * goal, `seed ${seed}: ${state.stats.delivered} of ${goal}`);
    }
  });

  test(`${scenario.name}: ein einziges Flugzeug und sonst nichts verfehlt das Ziel`, () => {
    const { state } = play('passive', 1);
    assert.equal(state.over.stars ?? 0, 0);
    assert.ok(state.stats.delivered <= 0.72 * goal, `${state.stats.delivered} of ${goal}`);
  });

  test(`${scenario.name}: der aktive Bot schafft das Ziel knapp (${mustPass} von 8 Partien) und holt nie drei Sterne`, () => {
    const results = SEEDS.map(seed => play('active', seed));
    for (const [i, { state, cashByMinute }] of results.entries()) {
      assert.equal(state.over.reason, 'scenario', `seed ${SEEDS[i]}: no bankruptcy`);
      assert.ok(state.over.stars <= 2, `seed ${SEEDS[i]}: ${state.over.stars} stars, ${state.stats.delivered} passengers`);
      // Money stays tight: the account never grows into a pile.
      assert.ok(Math.max(...cashByMinute) <= 3 * scenario.startCash, `seed ${SEEDS[i]}: cash ${Math.max(...cashByMinute)}`);
    }
    const passed = results.map(({ state }) => state.stats.delivered).filter(delivered => delivered >= goal);
    assert.ok(passed.length >= mustPass, `${passed.length} of 8 games reach ${goal}`);
    assert.ok(Math.min(...passed) <= 1.15 * goal, `narrow on the weakest passed run: ${Math.min(...passed)} of ${goal}`);
    assert.ok(Math.max(...passed) < scenario.passengers[2], 'three stars need a better player than the bot');
  });

  test(`${scenario.name}: nie länger als 60 Sekunden ohne neuen Anlass zu entscheiden`, () => {
    for (const seed of [1, 5]) {
      let time = 0;
      let lastEvent = 0;
      const prompts = [];
      const { log } = play('active', seed, (state, phase) => {
        if (phase !== 'step') return;
        time += 1 / CONFIG.sim.tickRate;
        const newest = state.events.at(-1)?.id ?? 0;
        if (newest > lastEvent) { lastEvent = newest; prompts.push(time); } // swing, new city, milestone
      });
      const moments = [...prompts, ...log.map(action => action.t), seconds].sort((x, y) => x - y);
      let longest = 0;
      for (let i = 1; i < moments.length; i++) longest = Math.max(longest, moments[i] - moments[i - 1]);
      assert.ok(longest <= 60, `seed ${seed}: ${Math.round(longest)} s without a prompt`);
    }
  });
}

test('Berlin–Paris: „leasen und fertig“ endet in der Pleite', () => {
  const scenario = CONFIG.scenarios.scenario;
  const { state } = playMinutes({ mode: 'scenario', strategy: 'lazy', seed: 3, seconds: scenario.days * CONFIG.time.secondsPerDay + 5 });
  assert.equal(state.over.reason, 'bankrupt');
});

test('harte Kapitel: weniger Startgeld, teureres Leasing, billigere Tickets, kleine Prämien', () => {
  const free = createNewGame('free', 1);
  for (const mode of Object.keys(HARD)) {
    const state = createNewGame(mode, 1);
    const { rules } = CONFIG.scenarios[mode];
    assert.equal(planeCosts(state, 'turboprop').leaseWeek, CONFIG.planes.turboprop.price * rules.leaseRate);
    assert.ok(planeCosts(state, 'turboprop').leaseWeek > 2 * planeCosts(free, 'turboprop').leaseWeek, 'leasing costs more than twice the free game');
    const km = distanceKm('BER', 'PAR');
    assert.ok(Math.abs(ticketPrice(state, km) - rules.fare * fare(km)) <= CONFIG.economy.fareStep / 2, 'tickets at the price level of the chapter');
    assert.equal(ticketPrice(state, km) % CONFIG.economy.fareStep, 0);
    assert.equal(milestoneReward(state, CONFIG.milestones[0]), CONFIG.milestones[0].reward * rules.rewardShare);
    assert.ok(state.cash <= 200_000);
  }
  assert.equal(ticketPrice(free, 880), fare(880), 'the free game keeps its prices');
  assert.equal(milestoneReward(free, CONFIG.milestones[0]), CONFIG.milestones[0].reward);
});

test('Nachfrage schwankt: eine Schwankung ist angekündigt, wirkt nur auf ihre Stadt und endet', () => {
  const state = createNewGame('network', 5);
  const rules = CONFIG.scenarios.network.rules.swings;
  const routeId = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
  act(state, { type: 'assignPlane', routeId });
  assert.equal(currentSwing(state), null);
  runDays(state, rules.firstDay);
  const swing = currentSwing(state);
  assert.ok(swing, 'the first swing is announced');
  assert.ok(['BER', 'PAR'].includes(swing.city), 'only a city the airline serves');
  assert.equal(swing.from, state.lastDay + rules.leadDays);
  assert.equal(swing.until, swing.from + rules.lastDays);
  assert.ok([rules.up, rules.down].includes(swing.factor));
  assert.equal(swingFactor(state, 'BER', 'PAR'), 1, 'announced, not running yet');
  assert.ok(state.events.some(event => event.cityId === swing.city && event.text.startsWith(swingText(swing))));
  const before = weeklyDemand(state, 'BER', 'PAR');
  const reputation = state.reputation;
  runDays(state, rules.leadDays);
  assert.equal(swingFactor(state, 'BER', 'PAR'), swing.factor);
  assert.equal(swingFactor(state, 'PAR', 'BER'), swing.factor, 'both directions');
  const other = swing.city === 'BER' ? 'PAR' : 'BER';
  assert.equal(swingFactor(state, other, 'LON'), 1, 'a trip that does not touch the city is unchanged');
  state.reputation = reputation; // compare the demand at the same reputation
  assert.ok(Math.abs(weeklyDemand(state, 'BER', 'PAR') / before - swing.factor) < 0.02, 'the demand follows the factor');
  runDays(state, rules.lastDays);
  // The swing has ended. The next one is announced on the same day and goes the other way: a boom follows a slump.
  const next = currentSwing(state);
  assert.ok(next && next !== swing && next.from === state.lastDay + rules.leadDays);
  assert.equal(swingFactor(state, 'BER', 'PAR'), 1, 'between two swings the demand is normal');
  assert.ok((next.factor > 1) !== (swing.factor > 1), 'a boom follows a slump');
  assert.ok(rules.everyDays * CONFIG.time.secondsPerDay <= 60, 'a new swing at least once a minute');
});

test('Schwankungen gibt es nur in den harten Kapiteln; ein alter Spielstand bekommt sie nachträglich', () => {
  assert.equal(createNewGame('free', 1).swings, null);
  assert.equal(createNewGame('transatlantic', 1).swings, null);
  const old = JSON.parse(JSON.stringify(createNewGame('scenario', 2)));
  const routeId = act(old, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
  act(old, { type: 'assignPlane', routeId });
  runDays(old, 12);
  old.saveVersion = 32;
  delete old.swings;
  const loaded = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual(loaded.swings, { current: null, nextDay: loaded.lastDay + CONFIG.scenarios.scenario.rules.swings.firstDay, lastUp: null });
  runDays(loaded, 3 * CONFIG.time.daysPerWeek);
  assert.ok(loaded.events.some(event => /Messe|Flaute/.test(event.text)));
  const free = JSON.parse(JSON.stringify(createNewGame('free', 2)));
  free.saveVersion = 32;
  delete free.swings;
  assert.equal(migrate(free).swings, null);
});
