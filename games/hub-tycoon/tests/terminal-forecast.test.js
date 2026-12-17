import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { addWaiting, capacity } from '../src/sim/demand.js';
import { fleetForecast, priceForecast, routeForecast } from '../src/sim/route-forecast.js';
import { routeProfit } from '../src/sim/finance.js';
import { pricePanel } from '../src/price-panel.js';
import { planeHelps, planeLoses, planeMarginal, queueHint, queuePlaneOffer, queueSummary } from '../src/sim/price-advice.js';
import { createPlane, planeCosts } from '../src/sim/fleet.js';
import { int, money } from '../src/sim/format.js';
import { routePanel } from '../src/panels.js';
import { createNewGame } from './funded.js';
import { act, runDays } from './helpers.js';

function setup() {
  const state = createNewGame('free', 1);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  state.airports.BER.waiting = [];
  state.airports.PAR.waiting = [];
  return { state, route: state.routes.find(item => item.id === routeId) };
}

test('price advice names the seats actually free for a queue, including the people still waiting', () => {
  const { state, route } = setup();
  addWaiting(state.airports.BER, 'PAR', 'PAR', 220, state.day);
  const rows = priceForecast(state, route);
  const current = rows.find(row => row.price === route.price);
  const today = rows.reduce((top, row) => row.todayProfit > top.todayProfit ? row : top);
  const normal = rows.reduce((top, row) => row.profit > top.profit ? row : top);
  assert.ok(today.price > current.price && today.unseated > 0, 'the best price still leaves some passengers behind');
  const hint = queueHint(current, today, normal);
  assert.match(hint, new RegExp(`bis zu ${today.queued} von 220 Wartenden Platz`));
  assert.match(hint, new RegExp(`${today.unseated} warten weiter`));
  assert.doesNotMatch(hint, /lässt ihnen Platz|nimmt sie mit/);
  if (today !== normal) assert.match(hint, /Ab morgen zeigt der Plan bei .* den höchsten Gewinn/);
});

test('price advice never promises a larger aircraft carries every waiting passenger', () => {
  const current = { price: 100, ticket: 180, waiting: 220, queued: 0, unseated: 220, todayProfit: 1000 };
  const best = { price: 150, ticket: 270, waiting: 220, queued: 220, unseated: 0, todayProfit: 2000 };
  const allFit = queueHint(current, best, best);
  assert.match(allFit, /bis zu 220 von 220 Wartenden Platz/);
  assert.doesNotMatch(allFit, /warten weiter|Ab morgen zeigt/);
  assert.match(queueHint(best, best, best), /Laut Plan finden heute alle 220 Wartenden einen Sitz/);
});

test('full terminals are marked in route, price and fleet plans without inventing lost revenue', () => {
  const { state, route } = setup();
  const empty = routeForecast(state, route);
  assert.deepEqual(empty.fullTerminals, []);
  const emptyRun = structuredClone(state);
  runDays(emptyRun, 7);
  addWaiting(state.airports.BER, 'PAR', 'PAR', capacity('BER', state), state.day);
  assert.equal(state.airports.BER.full, false, 'the warning catches a full queue before the debounced full flag');
  const full = routeForecast(state, route);
  assert.deepEqual(full.fullTerminals, ['BER']);
  assert.equal(full.profit, empty.profit, 'the estimate stays a plan rather than a fabricated loss');
  assert.ok(priceForecast(state, route).every(row => row.fullTerminals.includes('BER')));
  assert.deepEqual(fleetForecast(state, route, 'turboprop').after.fullTerminals, ['BER']);
  runDays(state, 7);
  assert.ok(state.stats.rejected > emptyRun.stats.rejected, 'the full terminal really rejects more travellers');
});

test('the price panel turns the queue into a choice: seats for those without one or a price they still fill', () => {
  const original = globalThis.document;
  const ctx = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => {}), set: (obj, key, value) => { obj[key] = value; return true; } });
  globalThis.document = { createElement: () => ({ style: {}, children: [], setAttribute(key, value) { this[key] = value; },
    addEventListener() {}, append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; }, getContext() { return ctx; } }) };
  try {
    const { state, route } = setup();
    addWaiting(state.airports.BER, 'PAR', 'PAR', capacity('BER', state), state.day);
    const collect = nodes => nodes.flatMap(node => typeof node === 'string' ? [node] : node?.children ? collect(node.children) : []).join(' ');
    const text = collect(pricePanel(state, route, { apply() {}, close() {} }));
    assert.match(text, /Terminal Berlin voll: Neue Reisende gehen verloren/);
    assert.match(text, /Alle 349 Sitze laut Plan voll · mindestens 200 warten weiter/);
    assert.match(text, /\+349 Sitze\/Tag: Turboprop leasen · heute 15 Tsd\. € · Fixkosten 11 Tsd\. € pro Tag \+ Flugkosten/);
    assert.match(text, /Gestrichelt: heute mit den \d+ Wartenden/);
    act(state, { type: 'addPlane', routeId: route.id, planeType: 'turboprop' });
    state.airports.BER.waiting = [];
    addWaiting(state.airports.BER, 'PAR', 'PAR', Math.floor(capacity('BER', state) / 2), state.day);
    const halfText = collect(pricePanel(state, route, { apply() {}, close() {} }));
    assert.match(halfText, /Wartende: bis 100 fliegen · mindestens 0 bleiben/);
    assert.doesNotMatch(halfText, /Turboprop leasen/);
    assert.match(halfText, /Heute mit Wartenden/);
    assert.doesNotMatch(halfText, /Terminal Berlin voll/);
    state.airports.BER.waiting = [];
    const emptyText = collect(pricePanel(state, route, { apply() {}, close() {} }));
    assert.doesNotMatch(emptyText, /Wartende/);
    assert.match(emptyText, /normalen Tag/);
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});

test('the route plan adds the waiting passengers for today and names those without a seat', () => {
  const original = globalThis.document;
  const originalImage = globalThis.Image;
  const originalFetch = globalThis.fetch;
  globalThis.Image = class { constructor() { this.complete = false; } };
  globalThis.fetch = async () => ({ ok: false });
  const ctx = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => {}), set: (obj, key, value) => { obj[key] = value; return true; } });
  globalThis.document = { createElement: () => ({ style: {}, children: [], setAttribute(key, value) { this[key] = value; },
    addEventListener() {}, append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; }, getContext() { return ctx; } }) };
  try {
    const { state, route } = setup();
    act(state, { type: 'addPlane', routeId: route.id, planeType: 'turboprop' });
    addWaiting(state.airports.BER, 'PAR', 'PAR', Math.floor(capacity('BER', state) / 2), state.day);
    const collect = nodes => nodes.flatMap(node => typeof node === 'string' ? [node] : node?.children ? collect(node.children) : []).join(' ');
    const text = collect(routePanel(state, route.id, {})[1]());
    assert.match(text, /Nur heute: \+\d+ Wartende fliegen mit · Gewinn heute bis [+−][\d.]+ €/);
    assert.doesNotMatch(text, /Wartende, Gewinn bis/, 'the today line sits under the profit, not under the passengers');
    assert.doesNotMatch(text, /Terminal Berlin ist voll/);
    addWaiting(state.airports.BER, 'PAR', 'PAR', capacity('BER', state), state.day);
    assert.match(collect(routePanel(state, route.id, {})[1]()), /Wartende finden heute keinen Sitz/);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalImage === undefined) delete globalThis.Image; else globalThis.Image = originalImage;
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});

test('the warning respects both ends, the full flag and terminal expansion', () => {
  const { state, route } = setup();
  addWaiting(state.airports.BER, 'PAR', 'PAR', capacity('BER', state), state.day);
  state.airports.PAR.full = true;
  assert.deepEqual(routeForecast(state, route).fullTerminals, ['BER', 'PAR']);
  state.airports.BER.upgrades.terminal = 1;
  assert.deepEqual(routeForecast(state, route).fullTerminals, ['PAR']);
  state.airports.PAR.full = false;
  assert.deepEqual(routeForecast(state, route).fullTerminals, []);
});

test('a full queue can make actual profit higher or lower than the demand-only plan', () => {
  const outcomes = [];
  for (const planes of [1, 2]) {
    const { state, route } = setup();
    if (planes === 2) act(state, { type: 'addPlane', routeId: route.id, planeType: 'turboprop' });
    addWaiting(state.airports.BER, 'PAR', 'PAR', capacity('BER', state), state.day);
    const plan = routeForecast(state, route);
    runDays(state, 7);
    outcomes.push({ plan: plan.profit, actual: routeProfit(route.lastWeek) });
  }
  assert.ok(outcomes[0].actual < outcomes[0].plan, 'one plane earns less than the plan');
  assert.ok(outcomes[1].actual > outcomes[1].plan, 'two planes clear the backlog and earn more');
});

test('a partially full queue can change which price earns most in the next day', () => {
  const { state, route } = setup();
  act(state, { type: 'addPlane', routeId: route.id, planeType: 'turboprop' });
  addWaiting(state.airports.BER, 'PAR', 'PAR', Math.floor(capacity('BER', state) / 2), state.day);
  const outcomes = priceForecast(state, route).map(plan => {
    const copy = structuredClone(state);
    const copyRoute = copy.routes.find(item => item.id === route.id);
    copyRoute.price = plan.price;
    runDays(copy, 7);
    const actual = routeProfit(copyRoute.lastWeek);
    let eightDays = actual;
    for (let day = 1; day < 8; day++) { runDays(copy, 7); eightDays += routeProfit(copyRoute.lastWeek); }
    return { price: plan.price, planned: plan.profit, actual, eightDays };
  });
  const best = key => outcomes.reduce((top, item) => item[key] > top[key] ? item : top);
  assert.notEqual(best('planned').price, best('actual').price);
  assert.ok(best('actual').actual > best('planned').actual);
  const firstDayWinner = best('actual');
  const planWinner = best('planned');
  assert.ok(planWinner.eightDays > firstDayWinner.eightDays, 'the first-day winner can lose over a longer period');
});

test('waiting passengers fill only the free seats of the plan and pay once', () => {
  for (const [planes, share] of [[1, 1], [2, 0.5], [2, 1]]) {
    const { state, route } = setup();
    if (planes === 2) act(state, { type: 'addPlane', routeId: route.id, planeType: 'turboprop' });
    const waiting = Math.floor(capacity('BER', state) * share);
    addWaiting(state.airports.BER, 'PAR', 'PAR', waiting, state.day);
    const plan = routeForecast(state, route);
    assert.equal(plan.waiting, waiting);
    assert.ok(plan.queued <= plan.seats - plan.passengers, 'no more passengers than free seats');
    assert.equal(plan.queued + plan.unseated, waiting);
    assert.equal(plan.todayProfit, plan.profit + plan.queued * plan.ticket);
    runDays(state, 7);
    const actual = routeProfit(route.lastWeek);
    // An upper bound for today: the real day stays below it and closer to it than to the ordinary day.
    assert.ok(actual <= plan.todayProfit, `${planes} planes: ${actual} ≤ ${plan.todayProfit}`);
    if (plan.queued) assert.ok(plan.todayProfit - actual < actual - plan.profit, `${planes} planes: today line beats the plan`);
  }
  const { state, route } = setup();
  assert.deepEqual([routeForecast(state, route).waiting, routeForecast(state, route).queued], [0, 0]);
});


test('the zero-queue explanation distinguishes full, directional and absent seats', () => {
  assert.match(queueSummary({ queued: 0, unseated: 51, seats: 349, passengers: 349 }), /Alle 349 Sitze laut Plan voll/);
  assert.match(queueSummary({ queued: 0, unseated: 51, seats: 349, passengers: 200 }), /Keine passenden Sitze/);
  assert.doesNotMatch(queueSummary({ queued: 0, unseated: 51, seats: 349, passengers: 200 }), /alle|voll/i);
  assert.match(queueSummary({ queued: 0, unseated: 51, seats: 0, passengers: 0 }), /Keine Sitze im Plan/);
  assert.match(queueSummary({ queued: 10, unseated: 41 }), /bis 10 fliegen · mindestens 41 bleiben/);
});

test('the waiting panel quote follows actual costs, affordability and hangar availability', () => {
  const { state, route } = setup();
  const quote = planeCosts(state, 'turboprop');
  state.cash = quote.signing;
  const affordable = queuePlaneOffer(state, route);
  assert.equal(affordable.kind, 'lease');
  assert.equal(affordable.signing, quote.signing);
  assert.equal(affordable.perDay, quote.leaseWeek + quote.maintenance);
  assert.equal(affordable.affordable, true);
  state.cash--;
  assert.equal(queuePlaneOffer(state, route).affordable, false);
  const idle = createPlane(999, 'turboprop', state.day);
  state.planes.push(idle);
  const hangar = queuePlaneOffer(state, route);
  assert.equal(hangar.kind, 'hangar');
  assert.ok(hangar.seats > 0);
  assert.equal(idle.route, null, 'the forecast must not assign the aircraft');
});

test('the seat warning names only steps the player can take now', async () => {
  const { createNewGame: realGame } = await import('../src/sim/state.js');
  const { unseatedAdvice } = await import('../src/sim/price-advice.js');
  // First route of a real new game: the start plane flies, the hangar is empty.
  const state = realGame('free', 1);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes.find(item => item.id === routeId);
  assert.ok(!state.planes.some(plane => plane.route === null), 'the hangar is empty');
  const offer = queuePlaneOffer(state, route);
  assert.equal(offer.kind, 'lease');
  assert.ok(offer.affordable, 'the first lease fits the start cash');
  const gains = { ...offer, profitAfter: offer.profitBefore + 20_000 };
  assert.match(unseatedAdvice(54, gains), /^54 Wartende finden heute keinen Sitz\. Ein geleaster Turboprop bringt \+\d+ Sitze pro Tag\. Oder erhöhe den Preis\.$/);
  assert.doesNotMatch(unseatedAdvice(54, gains), /unten|Lease /, 'one verb, no pointer to a hidden part of the panel');
  assert.doesNotMatch(unseatedAdvice(54, gains), /Hangar/);
  // Too little money: only the price helps now.
  state.cash = 0;
  assert.match(unseatedAdvice(54, queuePlaneOffer(state, route)), /Erhöhe den Preis\. Später hilft ein weiteres Flugzeug/);
  // An idle plane in the hangar comes first.
  state.planes.push(createPlane(99, 'turboprop', state.day));
  assert.match(unseatedAdvice(54, queuePlaneOffer(state, route)), /Ein Turboprop aus dem Hangar bringt \+\d+ Sitze/);
  assert.equal(unseatedAdvice(54, null), '54 Wartende finden heute keinen Sitz. Erhöhe den Preis.');
});

test('the seat advice is one tap: the button leases exactly the quoted plane and adds its seats', async () => {
  const { createNewGame: realGame } = await import('../src/sim/state.js');
  const { unseatedFix } = await import('../src/sim/price-advice.js');
  const state = realGame('free', 1);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes.find(item => item.id === routeId);
  const offer = queuePlaneOffer(state, route);
  const fix = unseatedFix(routeId, offer);
  assert.equal(fix.label, `Turboprop leasen · ${money(offer.signing)}`);
  const cash = state.cash;
  const before = state.planes.length;
  act(state, fix.action);
  assert.equal(state.planes.length, before + 1);
  const added = state.planes.at(-1);
  assert.equal(added.route, routeId);
  assert.equal(added.leased, true);
  assert.equal(cash - state.cash, offer.signing, 'the button costs what it says');
  // Hangar plane: the button deploys it, no lease.
  state.planes.push(createPlane(99, 'turboprop', state.day));
  const hangar = unseatedFix(routeId, queuePlaneOffer(state, route));
  assert.equal(hangar.label, 'Turboprop einsetzen · aus dem Hangar');
  const cash2 = state.cash;
  act(state, hangar.action);
  assert.equal(state.planes.find(plane => plane.id === 99).route, routeId);
  assert.equal(state.cash, cash2);
  // No money, no plane in reach: no button.
  state.cash = 0;
  assert.equal(unseatedFix(routeId, queuePlaneOffer(state, route)), null);
  assert.equal(unseatedFix(routeId, null), null);
});

test('a queue the planes of today fly away soon gets no plane button; otherwise the button shows its profit effect', async () => {
  const { createNewGame: realGame } = await import('../src/sim/state.js');
  const { queueClears, unseatedAdvice, unseatedFix } = await import('../src/sim/price-advice.js');
  const state = realGame('free', 1);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes.find(item => item.id === routeId);
  state.airports.BER.waiting = [];
  state.airports.PAR.waiting = [];
  addWaiting(state.airports.BER, 'PAR', 'PAR', capacity('BER', state) - 10, state.day);
  // One plane, demand above its seats: the queue never shrinks, so the button offers a plane and its effect.
  const tight = routeForecast(state, route);
  assert.ok(tight.unseated > 0);
  assert.equal(tight.clearDays, null, 'more travellers arrive than seats leave');
  assert.equal(queueClears(tight), false);
  const offer = queuePlaneOffer(state, route);
  const { before, after } = fleetForecast(state, route, offer.type, { leased: true });
  assert.equal(offer.profitBefore, before.profit);
  assert.equal(offer.profitAfter, after.profit);
  const fix = unseatedFix(routeId, offer);
  assert.match(fix.effect, planeLoses(offer) ? /^(nur \+[\d.]+ Fluggäste|\+[\d.]+ Fluggäste|kein Fluggast mehr) pro Tag bei [\d.]+ € · senkt den Gewinn um [\d.]+ €$/ : /^Gewinn pro Tag [+−][\d.]+ € → [+−][\d.]+ €$/);
  // Second plane: free seats every day, the queue is gone within the limit.
  act(state, fix.action);
  const eased = routeForecast(state, route);
  assert.ok(eased.unseated > 0, 'some still wait today');
  assert.ok(eased.clearDays >= 2 && eased.clearDays <= CONFIG.queueAdvice.clearDays);
  assert.equal(queueClears(eased), true);
  const text = unseatedAdvice(eased.unseated, null, eased.clearDays);
  assert.match(text, /fliegen alle innerhalb von \d Tagen ab\. Ein weiteres Flugzeug ist nicht nötig\.$/);
  assert.doesNotMatch(text, /leasen|Hangar|Preis/);
  // A full terminal loses travellers meanwhile: then the plane offer stays.
  state.airports.BER.full = true;
  assert.equal(queueClears(routeForecast(state, route)), false);
  // Nobody waiting: nothing to clear.
  state.airports.BER.full = false;
  state.airports.BER.waiting = [];
  assert.equal(routeForecast(state, route).clearDays, 0);
});

test('when the offered plane lowers the profit, a dearer ticket leads and the plane follows in grey', async () => {
  const { createNewGame: realGame } = await import('../src/sim/state.js');
  const { priceFix, unseatedAdvice, unseatedFix } = await import('../src/sim/price-advice.js');
  const state = realGame('free', 1);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes.find(item => item.id === routeId);
  addWaiting(state.airports.BER, 'PAR', 'PAR', 220, state.day);
  const plan = routeForecast(state, route);
  const offer = queuePlaneOffer(state, route);
  assert.ok(plan.unseated > 0 && unseatedFix(routeId, offer), 'the plane is in reach');
  assert.ok(planeLoses(offer), 'a second turboprop on Berlin–Paris lowers the profit per day');
  const dearer = priceFix(state, route);
  assert.ok(dearer.action.price > route.price);
  const best = priceForecast(state, route).reduce((top, row) => row.profit > top.profit ? row : top);
  assert.equal(dearer.action.price, best.price, 'the button quotes the best price of the plan');
  assert.match(dearer.effect, /^Gewinn pro Tag \+[\d.]+ € → \+[\d.]+ €$/);
  assert.match(unseatedAdvice(plan.unseated, offer, null, true), /Ein höherer Preis bringt mehr Gewinn als ein weiteres Flugzeug\.$/);
  // QA 17.12.: many waiting and still a loss reads like a bug, so the advice names the limit: demand at today's price.
  assert.ok(offer.passengers * 2 < offer.seats, 'the second turboprop flies more than half empty');
  assert.equal(unseatedAdvice(plan.unseated, offer), `${int(plan.unseated)} Wartende finden heute keinen Sitz. `
    + `Bei ${int(offer.ticket)} € wollen nur ${int(offer.demand)} pro Tag fliegen, ${int(offer.seatsNow)} Sitze gibt es schon. `
    + `Ein geleaster Turboprop bringt +${int(offer.seats)} Sitze, aber nur +${int(offer.passengers)} Fluggäste pro Tag: Er senkt den Gewinn.`,
    'without a better price the advice still names the loss and its reason');
  // The panel: price button blue first, plane button grey below.
  const original = globalThis.document;
  const originalImage = globalThis.Image;
  globalThis.Image = class { constructor() { this.complete = false; } };
  const ctx = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => {}), set: (obj, key, value) => { obj[key] = value; return true; } });
  globalThis.document = { createElement: () => ({ style: {}, children: [], setAttribute(key, value) { this[key] = value; },
    addEventListener() {}, append(...children) { this.children.push(...children); }, getContext() { return ctx; } }) };
  try {
    const flat = nodes => nodes.flatMap(node => node && typeof node === 'object' ? [node, ...flat(node.children ?? [])] : []);
    const buttons = flat(routePanel(state, route.id, {})[1]()).filter(node => 'data-advice-price' in node || 'data-advice-fix' in node);
    assert.deepEqual(buttons.map(node => 'data-advice-price' in node), [true, false], 'price first, plane second');
    assert.match(buttons[0].className, /accent/);
    assert.doesNotMatch(buttons[1].className, /accent/);
    assert.match(buttons[1].className, /\bdim\b/, 'the plane that lowers the profit looks grey');
    const loss = offer.profitBefore - offer.profitAfter;
    assert.equal(unseatedFix(routeId, offer).effect, `nur +${int(offer.passengers)} Fluggäste pro Tag bei ${int(offer.ticket)} € · senkt den Gewinn um ${int(loss)} €`);
  } finally {
    if (original === undefined) delete globalThis.document; else globalThis.document = original;
    if (originalImage === undefined) delete globalThis.Image; else globalThis.Image = originalImage;
  }
  // One tap sets the price; then today's price is best and the price button is gone.
  act(state, dearer.action);
  assert.equal(route.price, best.price);
  assert.equal(priceFix(state, route), null);
});

test('a plane that barely changes the profit is neutral: no blue advice, no grey warning, the same verdict on both sides of zero', async () => {
  const { createNewGame: realGame } = await import('../src/sim/state.js');
  const { unseatedAdvice, unseatedFix } = await import('../src/sim/price-advice.js');
  const state = realGame('free', 1);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
  const route = state.routes.find(item => item.id === routeId);
  const base = queuePlaneOffer(state, route);
  // QA 17.12.: the same route swung between −1.237 € and +1.283 € within hours.
  const at = (profitBefore, profitAfter) => ({ ...base, profitBefore, profitAfter });
  const minus = at(35_323, 34_086);
  const plus = at(35_323, 36_606);
  for (const offer of [minus, plus]) {
    assert.equal(planeMarginal(offer), true);
    assert.equal(planeHelps(offer), false, 'no blue button for a coin flip');
    assert.match(unseatedAdvice(54, offer), /aber nur \+\d+ Fluggäste pro Tag: Der Gewinn ändert sich kaum\.$/);
    // A plane that fills its seats has no demand limit to name.
    assert.match(unseatedAdvice(54, { ...offer, passengers: offer.seats }), /bringt \+\d+ Sitze pro Tag, ändert den Gewinn aber kaum\.$/);
  }
  const pax = `nur +${int(base.passengers)} Fluggäste pro Tag bei ${int(base.ticket)} €`;
  assert.equal(unseatedFix(routeId, minus).effect, `${pax} · lohnt sich kaum: Gewinn −1.237 €`);
  assert.equal(unseatedFix(routeId, plus).effect, `${pax} · lohnt sich kaum: Gewinn +1.283 €`);
  // Clear effects keep their colour: a gain above 5 % is advised, a loss above 5 % is named.
  assert.equal(planeHelps(at(35_323, 40_000)), true);
  const loss = at(35_323, 30_000);
  assert.equal(planeMarginal(loss), false);
  assert.equal(unseatedFix(routeId, loss).effect, `${pax} · senkt den Gewinn um 5.323 €`);
  // No extra traveller at all: say so in words, not "+0".
  const none = { ...loss, passengers: 0 };
  assert.equal(unseatedFix(routeId, none).effect, `kein Fluggast mehr pro Tag bei ${int(base.ticket)} € · senkt den Gewinn um 5.323 €`);
  assert.match(unseatedAdvice(54, none), /bringt \+\d+ Sitze, aber keinen Fluggast mehr pro Tag: Er senkt den Gewinn\.$/);
  // Near zero profit the floor applies: ±999 € is still neutral, 1.000 € is not.
  assert.equal(planeMarginal(at(200, 1_199)), true);
  assert.equal(planeHelps(at(200, 1_200)), true);
  assert.equal(planeMarginal(null), false);
  assert.equal(planeHelps(null), false);
});
