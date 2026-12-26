// The guided first flight and the tips of later levels (docs/RELEASE_CHECK.md, "Tutorial").
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';
import { createGame, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { cleanCareer } from '../src/sim/levels.js';
import { introStep, levelStep } from '../src/guide.js';
import { DT, run } from './helpers.js';

const INTRO = CONFIG.intro;
const STEPS = CONFIG.guide.steps;

/** What a player does who follows the finger: the move of the step, or nothing while a sentence only stands. */
export function follow(state, s) {
  if (state.choice) return applyAction(state, { type: 'choose', index: 0 });
  if (!s) return null;
  if (s.id === 'route' || s.id === 'city') return applyAction(state, { type: 'openRoute', a: s.cities[0], b: s.cities[1] });
  if (s.id === 'park' || s.id === 'empty' || s.id === 'ring') return applyAction(state, { type: 'movePlane', plane: s.plane, route: s.route });
  return null;
}

/** The guided flight as main.js runs it: sentences that only stand are over after their time, the clock waits where the step holds. */
function fly({ react = 2, until = 400, act = follow } = {}) {
  const state = createGame(INTRO.id, INTRO.seed);
  const seen = new Set(); const order = []; const at = {};
  let id = ''; let t = 0; let real = 0;
  while (!state.over && real < until) {
    const s = introStep(state, seen);
    if ((s?.id ?? '') !== id) { id = s?.id ?? ''; t = 0; if (id && !order.includes(id)) { order.push(id); at[id] = { real, time: state.time, week: state.week, delivered: state.delivered }; } }
    t += DT; real += DT;
    if (s && STEPS[id].time && t >= STEPS[id].time) seen.add(id);
    if (t >= react || state.choice) { if (act(state, s)) t = 0; }
    if (!(s && STEPS[id].hold)) step(state, DT);
  }
  return { state, order, at, real };
}

test('the guided flight follows the order: goal, first move, what it does, reward, danger, how to lose and to win', () => {
  const { state, order, at, real } = fly();
  assert.ok(state.over?.won, 'who follows the finger wins');
  for (const id of ['goal', 'route', 'fly', 'shape', 'city', 'park', 'ring', 'lose', 'win']) assert.ok(order.includes(id), `step ${id} never stood (${order})`);
  const rank = (id) => CONFIG.guide.order.indexOf(id);
  for (const [a, b] of [['goal', 'route'], ['route', 'fly'], ['fly', 'shape'], ['shape', 'city'], ['ring', 'lose'], ['lose', 'win']]) {
    assert.ok(order.indexOf(a) < order.indexOf(b), `${a} before ${b} (${order})`);
    assert.ok(rank(a) < rank(b));
  }
  assert.equal(at.lose.week >= 1, true, 'the first reward comes before the first danger');
  assert.ok(at.fly.real < 15 && state.delivered > 0);
  assert.ok(real > 60 && real < 150, `the guided flight takes ${Math.round(real)} s`);
});

test('the first success comes in the first minute, even for a slow player', () => {
  const state = createGame(INTRO.id, INTRO.seed);
  const seen = new Set(['goal']);
  follow(state, introStep(state, seen));
  run(state, 12);
  assert.ok(state.delivered >= 3, `${state.delivered} travellers after 12 s`);
});

test('nobody can lose the guided flight: not by waiting, not by wrong moves', () => {
  const idle = fly({ act: (state) => (state.choice ? applyAction(state, { type: 'choose', index: 1 }) : null), until: 300 });
  assert.equal(idle.state.over, null);
  assert.equal(idle.state.time, 0, 'the clock waits for the first route');
  const stubborn = fly({ act: (state, s) => (state.choice ? applyAction(state, { type: 'choose', index: 0 }) : s?.id === 'route' ? follow(state, s) : null), until: 600 });
  assert.ok(!stubborn.state.over || stubborn.state.over.won);
  for (const id in stubborn.state.cities) assert.ok(stubborn.state.cities[id].ring <= INTRO.safe);
  assert.ok(stubborn.state.peak <= INTRO.safe);
  // Closing every route leads back to the first step instead of into a dead end.
  const s = createGame(INTRO.id, INTRO.seed);
  const route = applyAction(s, { type: 'openRoute', a: 'BER', b: 'PAR' }).route;
  run(s, 20);
  for (const r of [...s.routes]) applyAction(s, { type: 'closeRoute', route: r.id });
  assert.equal(introStep(s, new Set(['goal'])).id, 'route');
  assert.ok(route);
});

test('closing the app in the guided flight: the step that stands is read from the saved game alone', () => {
  const state = createGame(INTRO.id, INTRO.seed);
  applyAction(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  run(state, 16);
  const copy = JSON.parse(JSON.stringify(state));
  assert.deepEqual(introStep(copy, new Set()), introStep(state, new Set()));
  assert.equal(introStep(copy, new Set()).id, 'city');
});

test('every step: one short sentence without a word that was not shown yet; steps that wait have a clearer second sentence', () => {
  const words = (text) => text.split(/\s+/).length;
  const G = TEXT.guide;
  const say = { goal: G.goal(60), route: G.route('Berlin', 'Paris'), fly: G.fly, shape: G.shape, city: G.city('München'), park: G.park, empty: G.empty, ring: G.ring('London'), lose: G.lose, win: G.win(60) };
  assert.deepEqual(Object.keys(say), CONFIG.guide.order);
  assert.deepEqual(Object.keys(STEPS).sort(), [...CONFIG.guide.order].sort());
  for (const [id, text] of Object.entries(say)) {
    assert.ok(words(text) <= 12, `${id}: ${words(text)} words`);
    assert.equal(text.split(/[.!?]/).filter((part) => part.trim()).length, 1, `${id}: one sentence`);
    assert.ok(!/Halle|Hangar|Andrang|Kasse|Terminal|Umsetzen|Drehkreuz/.test(text), `${id} uses a word of a later level`);
  }
  for (const id of ['route', 'city', 'park', 'empty', 'ring']) {
    assert.ok(!STEPS[id].time && typeof G[`${id}Again`] !== 'undefined', `${id} waits for the player and can say it again`);
    assert.match(typeof G[`${id}Again`] === 'function' ? G[`${id}Again`]('Berlin', 'Paris') : G[`${id}Again`], /Leg den Finger/);
  }
  assert.equal(CONFIG.guide.nudge, 8);
  assert.ok(STEPS.goal.hold && STEPS.route.hold, 'nothing happens before the first route');
});

test('later levels: every new thing is said once, at its first moment', () => {
  const none = {};
  const all = Object.fromEntries(Object.keys(CONFIG.tips).map((id) => [id, true]));
  const open = (level) => { const s = createGame(level, 5); const [a, b] = Object.keys(s.cities); applyAction(s, { type: 'openRoute', a, b }); return s; };
  // Level 3: the till first, then the first aircraft to buy, later the profit tag.
  const money = open('alpine');
  assert.equal(levelStep(money, { empty: true, ring: true }, 0).id, 'cash');
  assert.equal(levelStep(money, { empty: true, ring: true, cash: true }, 0).id, 'buy');
  run(money, 12);
  assert.equal(levelStep(money, { empty: true, ring: true, cash: true, buy: true }, 0).id, 'profit');
  assert.equal(levelStep(money, all, 0), null);
  // Level 4: the jumbo. Level 2: the flag. Level 5: building, when an airport fills up.
  assert.equal(levelStep(open('transatlantic'), { ...all, jumbo: false }, 0).id, 'jumbo');
  const fair = open('network');
  while (!fair.rush) step(fair, DT);
  assert.deepEqual(levelStep(fair, { ...all, rush: false }, 0), { id: 'rush', city: fair.rush.city });
  const hub = open('hub');
  hub.cities.MUC.waiting = Array(9).fill('ROM');
  assert.deepEqual(levelStep(hub, { ...all, build: false }, 0), { id: 'build', city: 'MUC' });
  // Every tip has its sentence and its mark.
  for (const id of Object.keys(CONFIG.tips)) assert.ok(TEXT.tips[id] || TEXT.guide[id], id);
  assert.ok(none);
});

test('a player who waits 8 seconds is shown the next move again, in every level; who skipped the guided flight is shown the basics once', () => {
  const all = Object.fromEntries(Object.keys(CONFIG.tips).map((id) => [id, true]));
  for (const level of CONFIG.levels) {
    const s = createGame(level.id, 3);
    assert.equal(levelStep(s, all, 0), null, `${level.id}: quiet at the start`);
    assert.equal(levelStep(s, all, CONFIG.guide.nudge).id, 'route');
    const [a, b, c] = Object.keys(s.cities);
    applyAction(s, { type: 'openRoute', a, b });
    if (c) assert.deepEqual(levelStep(s, all, CONFIG.guide.nudge).cities[1], c);
  }
  const s = createGame('scenario', 3);
  applyAction(s, { type: 'openRoute', a: 'BER', b: 'PAR' }); applyAction(s, { type: 'movePlane', plane: s.planes[1].id, route: s.routes[0].id });
  run(s, 16);
  applyAction(s, { type: 'openRoute', a: 'BER', b: 'MUC' });
  const tip = levelStep(s, cleanCareer({ learned: true }).tips, 0);
  assert.equal(tip.id, 'empty');
  assert.ok(applyAction(s, { type: 'movePlane', plane: tip.plane, route: tip.route }).ok, 'the finger shows a move that works');
});
