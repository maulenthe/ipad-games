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
    if ((s?.id ?? '') !== id) { id = s?.id ?? ''; t = 0; if (id && !order.includes(id)) { order.push(id); at[id] = { real, time: state.time, week: state.week, delivered: state.delivered, peak: state.peak }; } }
    t += DT; real += DT;
    if (s && STEPS[id].time && t >= STEPS[id].time) seen.add(id);
    if (t >= react || state.choice) { if (act(state, s)) t = 0; }
    if (!(s && STEPS[id].hold)) step(state, DT);
  }
  return { state, order, at, real };
}

test('the guided flight follows the order: what to do (at once), what it does, the goal, reward, how to lose and what the stars cost (before a ring strikes), the rescue, how to win', () => {
  const { state, order, at, real } = fly();
  assert.ok(state.over?.won, 'who follows the finger wins');
  for (const id of ['route', 'fly', 'goal', 'shape', 'city', 'full', 'lose', 'stars', 'ring', 'win']) assert.ok(order.includes(id), `step ${id} never stood (${order})`);
  const rank = (id) => CONFIG.guide.order.indexOf(id);
  for (const [a, b] of [['route', 'fly'], ['fly', 'goal'], ['goal', 'shape'], ['full', 'lose'], ['lose', 'stars'], ['stars', 'ring'], ['stars', 'win']]) {
    assert.ok(order.indexOf(a) < order.indexOf(b), `${a} before ${b} (${order})`);
    assert.ok(rank(a) < rank(b));
  }
  assert.equal(at.lose.week >= 1, true, 'the first reward comes before the first danger');
  // Blind test 2: a rule is shown before it strikes. The clock holds while the two sentences stand; no star is lost before they are over.
  assert.ok(STEPS.full.hold && STEPS.full.time && STEPS.lose.hold && STEPS.stars.hold && STEPS.lose.time && STEPS.stars.time);
  // Blind test 3: the red number is named first (it is what the player sees first), then the ring, then its marks.
  assert.match(TEXT.guide.full('London'), /London ist zu voll: Die rote Zahl/);
  assert.ok(at.full.peak < 0.02);
  assert.ok(at.lose.peak < 0.02 && at.stars.peak < 0.02, `the ring stood at ${at.stars.peak} when the rules were said`);
  assert.ok(at.ring.peak < CONFIG.stars.three, 'three stars are still there when the player is asked to act');
  assert.ok(at.fly.real < 15 && state.delivered > 0);
  assert.ok(real > 60 && real < 150, `the guided flight takes ${Math.round(real)} s`);
});

test('blind test 1: the first picture says what to do; a quick player still learns how a level is lost and how stars are counted', () => {
  // The very first step is the instruction itself, with the drag to show – no sentence stands before it.
  const fresh = createGame(INTRO.id, INTRO.seed);
  assert.deepEqual(introStep(fresh, new Set()), { id: 'route', cities: ['BER', 'PAR'] });
  assert.match(TEXT.guide.route('Berlin', 'Paris'), /^Reisende in Berlin wollen nach Paris: Zieh/);
  assert.ok(STEPS.route.hold && STEPS.route.mark === 'drag' && !STEPS.route.time);
  assert.equal(CONFIG.guide.order[0], 'route');
  // The travellers of the first picture really want what the sentence says.
  assert.ok(fresh.cities.BER.waiting.length >= 3 && fresh.cities.BER.waiting.every((d) => d === 'PAR'));
  // Whoever reacts within a third of a second never sees a ring run for long – and is told all the same.
  for (const react of [0.3, 1, 4]) {
    const { order, state } = fly({ react });
    assert.ok(state.over?.won);
    for (const id of ['lose', 'stars', 'win']) assert.ok(order.includes(id), `react ${react}: step ${id} never stood (${order})`);
  }
  assert.match(TEXT.guide.lose, /läuft der rote Ring: Ganz herum heißt verloren/);
  assert.match(TEXT.guide.stars, /zwei Marken.*Stern/);
  assert.equal(CONFIG.stars.three, 0.3);
});

test('the first success comes in the first minute, even for a slow player', () => {
  const state = createGame(INTRO.id, INTRO.seed);
  const seen = new Set();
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
  assert.equal(introStep(s, new Set(['goal', 'shape'])).id, 'route');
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
  const say = { route: G.route('Berlin', 'Paris'), fly: G.fly, goal: G.goal(60), shape: G.shape, city: G.city('München', false, true), park: G.park('Berlin', 'Paris', 5), empty: G.empty, close: G.close, full: G.full('London'), lose: G.lose, stars: G.stars, ring: G.ring('London'), win: G.win(60) };
  assert.deepEqual(Object.keys(say), CONFIG.guide.order);
  assert.deepEqual(Object.keys(STEPS).sort(), [...CONFIG.guide.order].sort());
  for (const [id, text] of Object.entries({ ...say, routeAny: G.routeAny('Berlin', 'Paris'), cityFull: G.city('London', true, true), cityNoPlane: G.city('Kopenhagen', false, false), cityFullNoPlane: G.city('Kopenhagen', true, false), parkAny: G.parkAny, parkTwo: G.park('Berlin', 'Paris', 5, 2) })) {
    assert.ok(words(text) <= 12, `${id}: ${words(text)} words`);
    assert.equal(text.split(/[.!?]/).filter((part) => part.trim()).length, 1, `${id}: one sentence`);
    assert.ok(!/Halle|Hangar|Andrang|Kasse|Terminal|Umsetzen|Drehkreuz/.test(text), `${id} uses a word of a later level`);
  }
  for (const id of ['route', 'city', 'park', 'empty', 'ring']) {
    assert.ok(!STEPS[id].time && typeof G[`${id}Again`] !== 'undefined', `${id} waits for the player and can say it again`);
    assert.match(typeof G[`${id}Again`] === 'function' ? G[`${id}Again`]('Berlin', 'Paris') : G[`${id}Again`], /Leg den Finger|Tippe auf/);
  }
  assert.equal(CONFIG.guide.nudge, 8);
  assert.ok(STEPS.route.hold, 'nothing happens before the first route');
});

test('later levels: every new thing is said once, at its first moment', () => {
  const none = {};
  const all = Object.fromEntries(Object.keys(CONFIG.tips).map((id) => [id, true]));
  const open = (level) => { const s = createGame(level, 5); const [a, b] = Object.keys(s.cities); applyAction(s, { type: 'openRoute', a, b }); return s; };
  // Level 3: the till first, then the first aircraft to buy, later the profit tag.
  const money = open('alpine');
  assert.equal(levelStep(money, { empty: true, ring: true }, 0).id, 'cash');
  // Own play, round 3: buying is not urged while the halls are empty (the aircraft would fly empty and cost money) – only when an airport fills up.
  assert.notEqual(levelStep(money, { empty: true, ring: true, cash: true }, 0)?.id, 'buy');
  money.cities.ZRH.waiting = Array(Math.ceil(10 * CONFIG.airport.rushAt)).fill('VIE');
  assert.equal(levelStep(money, { empty: true, ring: true, cash: true }, 0).id, 'buy');
  money.cities.ZRH.waiting.length = 0;
  run(money, 12);
  assert.equal(levelStep(money, { empty: true, ring: true, cash: true, buy: true }, 0).id, 'profit');
  assert.equal(levelStep(money, all, 0), null);
  // Level 4: the jumbo. Level 2: the flag. Level 5: building, when an airport fills up.
  assert.equal(levelStep(open('transatlantic'), { ...all, jumbo: false }, 0).id, 'jumbo');
  const fair = open('network');
  while (!fair.rush) step(fair, DT);
  // Blind test 3: the first crowd of every level is announced in words (main.js, event "rush"), the flag carries its number.
  assert.ok(fair.events.some((e) => e.type === 'rush' && e.city === fair.rush.city) && fair.rushes === 1);
  assert.match(TEXT.say.rush('Skiferien', 'Wien', 7), /Skiferien in Wien: Gleich kommen 7 Reisende dazu/);
  const hub = open('hub');
  hub.cities.MUC.waiting = Array(9).fill('ROM');
  assert.deepEqual(levelStep(hub, { ...all, build: false }, 0), { id: 'build', city: 'MUC' });
  // Every tip has its sentence and its mark.
  for (const id of Object.keys(CONFIG.tips)) assert.ok(TEXT.tips[id] || TEXT.guide[id], id);
  // Blind test 1. Who skipped the guided flight is told at the first ring what a full one means.
  const first = open('scenario');
  first.cities.BER.waiting = Array(22).fill('PAR'); run(first, 0.5); // said at once, before the first mark on the ring
  assert.deepEqual(levelStep(first, {}, 0), { id: 'danger', city: 'BER' });
  assert.notEqual(levelStep(first, { danger: true }, 0)?.id, 'danger');
  // An empty till after a buy: the aircraft fly on, only buying has to wait.
  const poor = open('alpine'); applyAction(poor, { type: 'buyPlane', plane: 'prop' }); poor.cash = 0;
  assert.equal(levelStep(poor, { ...all, broke: false }, 0).id, 'broke');
  assert.match(TEXT.tips.broke, /fliegen weiter/); assert.match(TEXT.tips.cash, /kaufst du Flugzeuge.*Pleite gehen kannst du nicht/);
  // Blind test 2: the rule about prices is said before the first buy, not after it (the card of the shop shows the next price as well).
  assert.match(TEXT.tips.buy('Propeller'), /Tippe unten darauf/);
  assert.ok(!('dearer' in CONFIG.tips));
  // Blind test 2: the advice fits the situation. A new city with no aircraft to spare: the sentence names both moves.
  const grown = open('scenario'); run(grown, 20);
  const lonely = levelStep(grown, {}, CONFIG.guide.nudge);
  if (lonely?.id === 'city') assert.equal(lonely.plane, grown.planes.some((p) => p.route === null && p.at === null));
  assert.match(TEXT.guide.city('Rom', false, false), /Route hin, dann ein Flugzeug herüber/);
  assert.match(TEXT.say.newCity('Rom', false), /dann ein Flugzeug herüber/);
  // Own play, round 3: with money for an aircraft the sentence says to buy one.
  assert.match(TEXT.guide.city('Berlin', false, false, true), /Route hin und kauf unten ein Flugzeug/); assert.match(TEXT.say.newCity('Berlin', false, true), /kauf unten ein Flugzeug/);
  // A free aircraft: the sentence gives the reason for the route it points to.
  assert.match(TEXT.guide.park('Paris', 'Zürich', 5), /auf Paris–Zürich: Dort warten 5/);
  // A route without an aircraft and none to spare: the guide shows (when the player waits) that a tap closes it.
  const stuck = createGame('scenario', 3);
  applyAction(stuck, { type: 'openRoute', a: 'BER', b: 'PAR' }); run(stuck, 16);
  applyAction(stuck, { type: 'openRoute', a: 'BER', b: 'MUC' });
  const third = applyAction(stuck, { type: 'openRoute', a: 'PAR', b: 'MUC' }).route;
  // Blind test 3: nothing is urged. That an empty route can be closed is said once, never again – not even to a player who waits.
  assert.deepEqual(levelStep(stuck, { ...all, close: false }, 0), { id: 'close', route: third });
  assert.equal(levelStep(stuck, all, 0), null);
  assert.equal(levelStep(stuck, all, CONFIG.guide.nudge), null);
  assert.match(TEXT.guide.close, /kannst du antippen und schließen/);
  // Own play, round 3 (level 5): the guide urged an aircraft onto a route nobody waited for, while two airports overflowed.
  // A route without an aircraft is only pointed at when someone would take it.
  const calmNet = createGame('scenario', 3);
  applyAction(calmNet, { type: 'openRoute', a: 'BER', b: 'PAR' }); applyAction(calmNet, { type: 'openRoute', a: 'BER', b: 'MUC' });
  for (const id of Object.keys(calmNet.cities)) calmNet.cities[id].waiting.length = 0;
  const idleRoute = applyAction(calmNet, { type: 'openRoute', a: 'PAR', b: 'MUC' }).route; // both ends are served, nobody waits
  assert.ok(!calmNet.planes.some((p) => p.route === idleRoute));
  assert.notEqual(levelStep(calmNet, all, CONFIG.guide.nudge)?.id, 'empty');
  calmNet.cities.PAR.waiting = Array(6).fill('MUC'); // now six would take it (it is the shorter way)
  assert.equal(levelStep(calmNet, all, CONFIG.guide.nudge)?.route, idleRoute);
  // With money for an aircraft the advice is to buy one – not to pull one over from another route.
  const rich = open('alpine'); rich.planes.length = 1;
  const [x, , z] = Object.keys(rich.cities); const bare = applyAction(rich, { type: 'openRoute', a: x, b: z }).route;
  rich.cash = 500;
  assert.deepEqual(levelStep(rich, all, 0), { id: 'buyFor', route: bare, type: 'prop' });
  assert.match(TEXT.tips.buyFor('Zürich', 'Wien', 'Propeller'), /Zürich–Wien hat kein Flugzeug: Kauf unten einen Propeller/);
  // Own play, round 3 (level 5): a red ring, money for an aircraft – the sentence names buying first.
  const hotCity = open('alpine'); hotCity.cash = 500; hotCity.planes.push({ ...hotCity.planes[0], id: 99 }); // a second aircraft flies elsewhere: one could be pulled over
  const hc = hotCity.routes[0]; hotCity.cities[hc.a].waiting = Array(30).fill(hc.b); run(hotCity, 1);
  applyAction(hotCity, { type: 'openRoute', a: hc.a, b: Object.keys(hotCity.cities)[2] }); for (const p of hotCity.planes) if (p.route === null) applyAction(hotCity, { type: 'movePlane', plane: p.id, route: hotCity.routes[1].id });
  const helpStep = levelStep(hotCity, { ...all, ring: false }, 0);
  assert.deepEqual([helpStep.id, helpStep.buy], ['ring', true]);
  assert.match(TEXT.guide.ringBuy('Zürich'), /Kauf unten ein Flugzeug oder zieh eins herüber/);
  // A free aircraft is not urged onto a route where nearly nobody waits (it would fly empty and cost money).
  const calm = open('scenario'); run(calm, 1);
  for (const id of Object.keys(calm.cities)) calm.cities[id].waiting.length = 0;
  assert.ok(calm.planes.some((p) => p.route === null && p.at === null));
  assert.notEqual(levelStep(calm, all, CONFIG.guide.nudge)?.id, 'park');
  const [c1, c2] = [calm.routes[0].a, calm.routes[0].b]; calm.cities[c1].waiting = Array(CONFIG.guide.parkFrom).fill(c2);
  assert.equal(levelStep(calm, all, CONFIG.guide.nudge)?.id, 'park');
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
