// Release check (docs/RELEASE_CHECK.md): every number on the screen is the number the simulation uses, a broken save never
// stops the game, and the words, colours and sizes keep the rules. Each test names the line of the checklist it proves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CONFIG, GAME, SAVE_VERSION } from '../src/config.js';
import { TEXT, money, num, percent, profit } from '../src/texts.js';
import { THEME } from '../src/theme.js';
import { createGame, step, hallOf, groundTime, flightProfit, weekSeconds, levelOf } from '../src/sim/state.js';
import { applyAction, buildPrice, planePrice } from '../src/sim/actions.js';
import { advise, movePreview, perkEffect, routePreview, seatsPerMinute } from '../src/sim/advice.js';
import { planeNeed, waitingFor } from '../src/sim/network.js';
import { fitLevel, maxHall, reachOf } from '../src/view.js';
import { distanceKm } from '../src/sim/geo.js';
import { starsFor, levelById } from '../src/sim/levels.js';
import { deserialize, isSound, serialize } from '../src/sim/save-format.js';
import { seedRng, random } from '../src/engine/rng.js';
import { activeMove, play } from './bots.js';
import { DT, quiet, run } from './helpers.js';

const file = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const LEVELS = [CONFIG.intro, ...CONFIG.levels];

// ---- 5. Stability -----------------------------------------------------------------------------------------------

/** Everything the picture and the simulation read is a sane value. */
function assertSane(s, where) {
  assert.ok(isSound(s), `${where}: the state is not sound`);
  assert.ok(s.cash === null || (Number.isInteger(s.cash) && s.cash >= 0), `${where}: cash ${s.cash}`);
  assert.ok(Number.isInteger(s.delivered) && s.delivered >= 0 && s.peak >= 0 && s.peak <= 1, where);
  for (const r of s.routes) assert.ok(Number.isInteger(r.profit), `${where}: profit ${r.profit}`);
  for (const id in s.cities) assert.ok(s.cities[id].ring >= 0 && s.cities[id].ring <= 1 && hallOf(s, id) >= CONFIG.airport.hall, where);
  for (const p of s.planes) assert.ok(p.load.length <= CONFIG.planes[p.type].seats && Number.isFinite(groundTime(s, p)), `${where}: aircraft ${p.id}`);
}

test('fuzz: 2,000 random actions on random targets never break a level (no error, no negative money, no NaN, the save still loads)', () => {
  for (const seed of [1, 2, 3]) {
    const dice = { rng: seedRng(seed * 7919) };
    const pick = (list) => list[Math.floor(random(dice) * list.length)];
    let s = createGame(pick(LEVELS).id, seed);
    for (let i = 0; i < 2000; i++) {
      const cities = [...Object.keys(s.cities), 'XXX', 'toString']; const routes = [...s.routes.map((r) => r.id), 0, -1, 99999]; const planes = [...s.planes.map((p) => p.id), 0, 99999];
      const action = pick([
        () => ({ type: 'openRoute', a: pick(cities), b: pick(cities) }),
        () => ({ type: 'openRoute', a: pick(cities), b: pick(cities) }),
        () => ({ type: 'closeRoute', route: pick(routes) }),
        () => ({ type: 'movePlane', plane: pick(planes), route: pick([...routes, null]) }),
        () => ({ type: 'movePlane', plane: pick(planes), route: pick([...routes, null]) }),
        () => ({ type: 'buyPlane', plane: pick(['prop', 'jet', 'jumbo', 'ufo', 'constructor']) }),
        () => ({ type: 'build', city: pick(cities), what: pick(['terminal', 'runway', 'tower', '__proto__']) }),
        () => ({ type: 'choose', index: pick([0, 1, 2, -1, 'x']) }),
        () => ({ type: pick(['hasOwnProperty', 'nonsense', undefined]) }),
        () => ({}),
      ])();
      const result = applyAction(s, action);
      assert.equal(typeof result.ok, 'boolean');
      if (!result.ok) { const t = TEXT.no[result.reason]; assert.ok(t, `no words for "${result.reason}"`); assert.ok(!/NaN|undefined/.test(typeof t === 'function' ? t(result.n) : t)); }
      if (s.choice && random(dice) < 0.5) applyAction(s, { type: 'choose', index: pick([0, 1]) });
      for (let n = Math.floor(random(dice) * 90); n > 0; n--) step(s, DT);
      if (i % 50 === 0) { assertSane(s, `seed ${seed}, action ${i}`); assert.equal(serialize(deserialize(serialize(s))), serialize(s)); }
      if (s.over || i % 400 === 399) s = createGame(pick(LEVELS).id, seed + i);
    }
  }
});

test('same seed and same moves give the same game, to the last value', () => {
  for (const level of ['scenario', 'europe']) assert.equal(serialize(play(level, 5, activeMove).state), serialize(play(level, 5, activeMove).state));
  assert.notEqual(serialize(play('scenario', 5, activeMove).state), serialize(play('scenario', 6, activeMove).state));
});

test('a save of v0.85 loads: same level, same routes, aircraft and travellers, whole money, and the level plays on to its end', () => {
  const old = JSON.parse(file('tests/fixtures/save-v0.85.json'));
  assert.equal(old.version, '0.85.0');
  assert.ok(old.saveVersion < SAVE_VERSION);
  for (const [level, json] of Object.entries(old.saves)) {
    const before = JSON.parse(json);
    const s = deserialize(json);
    assert.equal(s.saveVersion, SAVE_VERSION);
    assert.deepEqual([s.level, s.time, s.delivered, s.routes.length, s.planes.length, s.built], [level, before.time, before.delivered, before.routes.length, before.planes.length, before.built]);
    assert.deepEqual(Object.fromEntries(Object.entries(s.cities).map(([id, c]) => [id, c.waiting])), Object.fromEntries(Object.entries(before.cities).map(([id, c]) => [id, c.waiting])));
    assert.equal(s.cash, Math.round(before.cash));
    assertSane(s, level);
    let clock = 0;
    while (!s.over && clock < 600) { if (Math.round(clock * 30) % 60 === 0) activeMove(s); step(s, DT); clock += DT; }
    assert.ok(s.over, `${level} comes to an end`);
    assertSane(s, `${level} at its end`);
  }
});

test('broken save: the backup loads; both broken: a new game instead of an error; a level that breaks the game twice is dropped', async () => {
  const good = createGame('alpine', 4); applyAction(good, { type: 'openRoute', a: 'ZRH', b: 'PAR' }); run(good, 30);
  // Saves that can be read, but would break the game.
  const breaks = [
    (s) => { s.cash = 'viel'; }, (s) => { s.cash = -5; }, (s) => { s.cash = 1.5; }, (s) => { s.time = null; }, (s) => { s.cities = []; }, (s) => { s.cities.XXX = s.cities.ZRH; },
    (s) => { s.cities.ZRH.waiting.push('NOWHERE'); }, (s) => { s.cities.ZRH.ring = 7; }, (s) => { s.cities.ZRH.terminal = 9; }, (s) => { s.routes[0].a = 'ATH'; },
    (s) => { s.routes.push({ ...s.routes[0] }); }, (s) => { s.planes[0].type = 'zeppelin'; }, (s) => { s.planes[0].route = 4711; }, (s) => { s.planes[0].to = 'LIS'; },
    (s) => { s.planes[0].load = null; }, (s) => { s.choice = ['prop']; }, (s) => { s.choice = ['prop', 'gold']; }, (s) => { s.over = { won: 'ja' }; },
    (s) => { s.rush = { city: 'XXX' }; }, (s) => { delete s.events; }, (s) => { s.hall = 0; }, (s) => { s.peak = NaN; }, (s) => { s.level = 'moon'; s.saveVersion = SAVE_VERSION; },
  ];
  for (const [i, hurt] of breaks.entries()) {
    const s = JSON.parse(serialize(good)); hurt(s);
    let out = 'threw';
    try { out = deserialize(JSON.stringify(s)); } catch { /* refused */ }
    assert.ok(out === 'threw' || out === null, `broken save ${i} was accepted`);
  }
  for (const junk of ['', '{', 'null', '[]', '"x"', '{"saveVersion":"36"}']) assert.throws(() => deserialize(junk), `junk ${junk}`);
  assert.equal(deserialize('{"saveVersion":36}'), null, 'a save without a level is no save');
  // The store, as the game uses it.
  const box = new Map();
  globalThis.window = { localStorage: { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) } };
  const info = console.info; console.info = () => {};
  const { createSaver } = await import('../src/engine/save.js');
  const saver = createSaver('test');
  saver.save(good); run(good, 5); saver.save(good);
  box.set('test:save', '{"saveVersion":36,"level":"alpine","cash":"x"}');
  assert.ok(saver.load().time < good.time, 'the backup (one save older) loads');
  box.set('test:save-backup', 'garbage');
  assert.equal(saver.load(), null, 'both broken: no save, the game starts fresh');
  assert.equal(saver.crashes(), 0);
  saver.crashes(saver.crashes() + 1); saver.crashes(saver.crashes() + 1);
  assert.equal(saver.crashes(), 2);
  saver.clear();
  assert.equal(box.has('test:save') || box.has('test:save-backup'), false);
  // Broken once: the level is still there. Broken twice in a row: it is dropped at the next start, the stars stay.
  saver.save(good); saver.saveMeta({ stars: { scenario: 3 } }); saver.crashes(1);
  assert.equal(saver.begin().dropped, false);
  saver.crashes(2);
  const again = saver.begin();
  assert.deepEqual([again.dropped, again.state, saver.crashes(), saver.loadMeta({}).stars.scenario], [true, null, 0, 3]);
  assert.match(file('src/main.js'), /saver\.begin\(\)/); assert.match(file('src/main.js'), /saver\.crashes\(saver\.crashes\(\) \+ 1\)/);
  console.info = info; delete globalThis.window;
});

test('coming back from the background: a paused game takes no step, a running one at most a quarter of a second', async () => {
  let frame = null; let now = 0;
  globalThis.requestAnimationFrame = (f) => { frame = f; return 1; }; globalThis.cancelAnimationFrame = () => {};
  const perf = Object.getOwnPropertyDescriptor(globalThis, 'performance');
  Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });
  const { createLoop } = await import('../src/engine/loop.js');
  let steps = 0; let speed = 1;
  const loop = createLoop({ tickRate: 30, update: () => { steps += 1; }, render: () => {}, getSpeed: () => speed });
  loop.start();
  now = 16; frame(now);
  speed = 0; now = 600000; frame(now); // ten minutes away, in the menu
  assert.ok(steps <= 1, `${steps} steps while away`);
  speed = 1; steps = 0; now += 16; frame(now);
  assert.ok(steps <= 1);
  now += 900000; frame(now); // the clock of the device jumped while the game ran
  assert.ok(steps <= 8, `${steps} steps after a jump (at most 0.25 s)`);
  loop.stop();
  Object.defineProperty(globalThis, 'performance', perf);
  assert.match(file('src/main.js'), /visibilitychange[\s\S]*pagehide[\s\S]*'blur'/, 'home button, call and control centre all lead to away()');
});

// ---- 2. Numbers -------------------------------------------------------------------------------------------------

test('price shown = price paid, for every aircraft and every extension; "Es fehlen" names the missing amount', () => {
  const s = quiet(createGame('europe', 3)); s.cash = 90000;
  for (let i = 0; i < 5; i++) for (const type of levelOf(s).shop) {
    const shown = planePrice(s, type); const before = s.cash;
    assert.ok(Number.isInteger(shown) && shown > 0);
    assert.ok(applyAction(s, { type: 'buyPlane', plane: type }).ok);
    assert.equal(before - s.cash, shown, `${type} number ${i + 1}`);
  }
  const cities = Object.keys(s.cities);
  for (const what of ['terminal', 'runway', 'terminal']) for (const city of cities) {
    const shown = buildPrice(s, what); const before = s.cash;
    if (!applyAction(s, { type: 'build', city, what }).ok) continue;
    assert.equal(before - s.cash, shown, `${what} in ${city}`);
  }
  s.cash = 7;
  const no = applyAction(s, { type: 'buyPlane', plane: 'prop' });
  assert.deepEqual([no.ok, no.reason, no.n], [false, 'short', planePrice(s, 'prop') - 7]);
  assert.equal(TEXT.no.short(no.n), `Es fehlen ${money(planePrice(s, 'prop') - 7)}.`);
  assert.equal(s.cash, 7, 'a refused buy costs nothing');
});

test('preview = result: the seats a terminal promises are the seats the hall has afterwards; rewards give what their card says', () => {
  const s = quiet(createGame('hub', 3)); s.cash = 5000;
  for (let i = 0; i < CONFIG.build.terminal.max; i++) {
    const from = hallOf(s, 'MUC'); const to = from + CONFIG.build.terminal.hall;
    assert.equal(TEXT.build.terminal.gain(from, to), `${from} → ${to} Plätze`);
    applyAction(s, { type: 'build', city: 'MUC', what: 'terminal' });
    assert.equal(hallOf(s, 'MUC'), to);
    // The seats count: one traveller more than the hall holds starts the ring, exactly the hall does not.
    s.cities.MUC.waiting = Array(to).fill('ROM'); s.cities.MUC.ring = 0; step(s, DT);
    assert.equal(s.cities.MUC.ring, 0);
    s.cities.MUC.waiting.push('ROM'); step(s, DT);
    assert.ok(s.cities.MUC.ring > 0);
    s.cities.MUC.waiting.length = 0;
  }
  assert.match(TEXT.build.terminal.text, new RegExp(`\\+${CONFIG.build.terminal.hall} Plätze`));
  assert.equal(CONFIG.build.runway.ground, 0.5); assert.match(TEXT.build.runway.text, /Halbe Zeit am Boden/);
  // Rewards.
  const give = (id) => { const g = quiet(createGame('europe', 2)); g.choice = [id, id]; const was = { hall: g.hall, ground: g.ground, cash: g.cash, planes: g.planes.length }; applyAction(g, { type: 'choose', index: 0 }); return [was, g]; };
  let [was, g] = give('hall');
  assert.equal(g.hall - was.hall, CONFIG.perks.hall.hall); assert.equal(TEXT.perk.hall.text, `+${g.hall - was.hall} Plätze in jeder Halle`);
  for (const id in g.cities) assert.equal(hallOf(g, id), was.hall + CONFIG.perks.hall.hall);
  [was, g] = give('cash');
  assert.equal(TEXT.perk.cash.text, `+${money(g.cash - was.cash)}`);
  [was, g] = give('crew');
  assert.equal(g.ground / was.ground, 0.5); assert.equal(TEXT.perk.crew.text, 'Halbe Zeit am Boden');
  [was, g] = give('prop2');
  assert.equal(g.planes.length - was.planes, 2); assert.match(TEXT.perk.prop2.title, /Zwei/);
  // Aircraft: seats on the card are the seats that fly; "doppelt so schnell" is exactly twice; "langes Einsteigen" is the longest stay.
  for (const type of Object.keys(CONFIG.planes)) assert.ok(TEXT.plane[type].fact.startsWith(`${CONFIG.planes[type].seats} Plätze`), type);
  assert.equal(CONFIG.planes.jet.kmPerSec, 2 * CONFIG.planes.prop.kmPerSec); assert.match(TEXT.plane.jet.fact, /doppelt so schnell/);
  assert.equal(Math.max(...Object.values(CONFIG.planes).map((p) => p.ground)), CONFIG.planes.jumbo.ground);
  const full = quiet(createGame('transatlantic', 2)); full.cash = 999;
  applyAction(full, { type: 'buyPlane', plane: 'jumbo' });
  full.cities.ROM.waiting = Array(30).fill('BCN');
  applyAction(full, { type: 'openRoute', a: 'ROM', b: 'BCN' });
  const jumbo = full.planes.at(-1); applyAction(full, { type: 'movePlane', plane: jumbo.id, route: full.routes[0].id });
  run(full, 4);
  assert.equal(jumbo.load.length, CONFIG.planes.jumbo.seats);
});

test('the till and the profit tags add up: every landing books one whole amount to the till and to its route; the goal counts arrivals', () => {
  for (const level of CONFIG.levels.filter((l) => l.money !== undefined)) {
    const s = createGame(level.id, 6);
    let seen = 0; let landed = 0; let tags = 0; let clock = 0; let fromRoutes = 0; let arrivals = 0;
    while (!s.over && clock < 240) {
      if (Math.round(clock * 30) % 60 === 0 && !s.choice) {
        const cash = s.cash; activeMove(s);
        assert.ok(s.cash <= cash, 'an action never earns money');
      }
      if (s.choice) { const cash = s.cash; const id = s.choice[0]; applyAction(s, { type: 'choose', index: 0 }); assert.equal(s.cash - cash, CONFIG.perks[id].cash ?? 0); tags = 0; }
      const cash = s.cash; const profitNow = s.routes.reduce((n, r) => n + r.profit, 0);
      const week = s.week;
      step(s, DT); clock += DT;
      let earned = 0; let booked = 0;
      for (const e of s.events) if (e.id > seen) { seen = e.id; if (e.type === 'land') { earned += e.earned; arrivals += e.arrived; landed += 1; if (e.route !== null) booked += e.earned; assert.ok(Number.isInteger(e.earned)); } }
      assert.equal(s.cash - cash, earned, 'the till moves by what the landings brought');
      if (s.week === week) assert.equal(s.routes.reduce((n, r) => n + r.profit, 0) - profitNow, booked, 'the tags move by the same amount');
      else assert.ok(s.routes.every((r) => r.profit === 0), 'a new week starts every tag at 0');
      fromRoutes += booked; tags += booked;
    }
    assert.ok(landed > 30 && fromRoutes !== 0, level.id);
    assert.equal(arrivals, s.delivered, 'the goal counts every traveller who arrived, once');
  }
  // One flight: tickets of the travellers minus the cost of the flight, rounded once.
  const km = distanceKm('ZRH', 'PAR');
  assert.equal(flightProfit('prop', km, 6), Math.round(6 * (CONFIG.money.ticketBase + CONFIG.money.ticketPerKm * km) - CONFIG.planes.prop.costPerKm * km));
  assert.ok(flightProfit('prop', km, 0) < 0 && flightProfit('jumbo', km, 16) > flightProfit('prop', km, 6));
  // The till never falls below 0, and the tag shows what the till really lost.
  const poor = quiet(createGame('alpine', 2)); poor.cash = 1;
  const { route } = applyAction(poor, { type: 'openRoute', a: 'ZRH', b: 'VIE' });
  run(poor, 12);
  assert.equal(poor.cash, 0);
  assert.equal(poor.routes.find((r) => r.id === route).profit, -1);
});

test('end of a level: stars, the ring in per cent and the sentence about the next star never contradict each other', () => {
  for (let peak = 0; peak <= 1; peak += 0.0007) {
    const stars = starsFor(peak); const shown = Number(percent(peak).replace(/\D/g, ''));
    assert.equal(stars, shown < 30 ? 3 : shown < 60 ? 2 : 1, `peak ${peak}: ${percent(peak)} and ${stars} stars`);
  }
  assert.equal(percent(0.29999), '29\u00a0%'); assert.equal(percent(0.3), '30\u00a0%'); assert.equal(percent(1), '100\u00a0%');
  assert.match(TEXT.end.more(2), /unter 30\s%.*3 Sterne/); assert.match(TEXT.end.more(1), /unter 60\s%.*2 Sterne/); assert.match(TEXT.end.best, /30\s%/);
  assert.match(TEXT.signs.stars.what, /30\s%.*60\s%/); assert.match(TEXT.cards[4].lines[2], /30\s%/);
  // A won level: the counter shows the goal, the peak is the highest ring any airport had.
  const { state } = play('scenario', 3, activeMove);
  assert.ok(state.over.won && state.delivered >= levelOf(state).goal);
  assert.equal(TEXT.goalCount(Math.min(state.delivered, levelOf(state).goal), levelOf(state).goal), '260 von 260 Reisenden');
  assert.equal(state.over.stars, starsFor(state.peak));
});

test('a lost level names what would have helped: a missing route, a parked aircraft, unspent money, or too few aircraft', () => {
  const lose = (prepare) => { const s = quiet(createGame('alpine', 2)); prepare(s); s.cities.ZRH.ring = 0.999; run(s, 1); assert.equal(s.over?.won, false); return advise(s); };
  assert.deepEqual(lose((s) => { s.cities.ZRH.waiting = [...Array(8).fill('VIE'), ...Array(4).fill('PAR')]; }), { code: 'noWay', city: 'VIE', n: 8 });
  const open = (s) => { applyAction(s, { type: 'openRoute', a: 'ZRH', b: 'PAR' }); s.cities.ZRH.waiting = Array(40).fill('PAR'); };
  assert.deepEqual(lose(open), { code: 'parked' });
  const used = (s) => { open(s); for (const p of s.planes) if (p.route === null) applyAction(s, { type: 'movePlane', plane: p.id, route: s.routes[0].id }); };
  assert.deepEqual(lose((s) => { used(s); s.cash = 500; }), { code: 'rich', n: 500, plane: 'prop' });
  // Blind test 3: the advice knows what flew. One aircraft: "a second one". More than one: no advice that is already followed.
  const n = createGame('alpine', 2).planes.length;
  assert.deepEqual(lose((s) => { used(s); s.cash = 3; }), { code: 'crowded', city: 'PAR', n: 40, planes: n });
  assert.deepEqual(lose((s) => { open(s); s.planes.length = 1; if (s.planes[0].route === null) applyAction(s, { type: 'movePlane', plane: s.planes[0].id, route: s.routes[0].id }); s.cash = 3; }), { code: 'thin', city: 'PAR', n: 40, planes: 1 });
  assert.match(TEXT.end.advice.crowded(40, 'Paris', 3), /40 wollten nach Paris, obwohl dort 3 Flugzeuge flogen/); assert.ok(!/zweites Flugzeug/.test(TEXT.end.advice.crowded(40, 'Paris', 3)));
  const a = TEXT.end.advice;
  for (const text of [a.noWay(8, 'Wien'), a.noWayOne('Wien'), a.parked, a.rich(500, 'Propeller'), a.thin('Paris')]) assert.match(text, /: (Zieh|Kauf)/, 'reason, then advice');
  assert.equal(advise(play('scenario', 2, activeMove).state), null);
});

test('German numbers: 1.250 · 3,5 · −15 · money with its unit · never NaN, undefined or −0', () => {
  assert.deepEqual([num(1250), num(3.5), num(-15), num(-0), num(0), num(NaN), num(undefined)], ['1.250', '3,5', '−15', '0', '0', '0', '0']);
  assert.deepEqual([money(1250), money(0), money(-3), profit(12), profit(-4), profit(0)].map((t) => t.replace(/\u00a0/g, ' ')), ['1.250 Tsd. €', '0 Tsd. €', '−3 Tsd. €', '+12 Tsd. €', '−4 Tsd. €', '0 Tsd. €']);
  assert.equal(weekSeconds(CONFIG.levels[0]), CONFIG.weekSeconds);
});

// ---- 8. Texts, 3. look ---------------------------------------------------------------------------------------------

test('all words live in texts.js: every thing has its name, config.js holds none, no text is broken or speaks of the browser', () => {
  for (const id of Object.keys(CONFIG.cities)) assert.ok(TEXT.city[id], id);
  for (const id of Object.keys(CONFIG.planes)) assert.ok(TEXT.plane[id].name && TEXT.plane[id].fact && TEXT.planeFacts(id) && TEXT.planeCost(id), id);
  for (const id of Object.keys(CONFIG.perks)) assert.ok(TEXT.perk[id].title && TEXT.perk[id].text, id);
  for (const id of Object.keys(CONFIG.build)) assert.ok(TEXT.build[id].name && TEXT.build[id].text && TEXT.buildFacts[id], id);
  for (const level of LEVELS) { assert.ok(TEXT.level[level.id], level.id); if (level.rush) assert.ok(TEXT.rush[level.id], level.id); }
  assert.equal(TEXT.home.parts.length, CONFIG.levels.length + 1, 'one part of the airport per level, and the start');
  assert.equal(TEXT.days.length, 7);
  // Every reason a refused action gives has its words.
  for (const m of file('src/sim/actions.js').matchAll(/no\('(\w+)'/g)) assert.ok(TEXT.no[m[1]], `TEXT.no.${m[1]}`);
  const walk = (o, path) => {
    if (typeof o === 'function') o = o(3, 20, 2, 4);
    if (typeof o === 'string') { assert.ok(o.length > 0 && !/undefined|NaN|null|\[object|Infinity/.test(o), `${path}: ${o}`); assert.ok(!/Safari|Browser|Homescreen|Home-Bildschirm|Startbildschirm|Tab\b|Webseite/i.test(o), `${path} speaks of the browser`); return; }
    for (const k of Object.keys(o)) if (k !== 'planeFacts' && k !== 'planeCost' && k !== 'dearer') walk(o[k], `${path}.${k}`); // these take an aircraft or a list: checked on their own
  };
  walk(TEXT, 'TEXT');
  const words = (o, path) => { if (typeof o === 'string') assert.ok(!/\s|[äöüÄÖÜß]/.test(o), `config.js holds a text at ${path}: "${o}"`); else if (o && typeof o === 'object') for (const k of Object.keys(o)) words(o[k], `${path}.${k}`); };
  words(CONFIG, 'CONFIG');
  // No German sentence hides in the code (a quick net: no umlaut outside texts.js, no words in the page itself).
  for (const f of readdirSync(new URL('../src/', import.meta.url), { recursive: true })) if (f.endsWith('.js') && f !== 'texts.js') assert.ok(!/[äöüÄÖÜß]/.test(file(`src/${f}`)), `src/${f} holds German text`);
  assert.ok(!/[äöüÄÖÜß]/.test(file('style.css')), 'style.css holds German text');
  const body = file('index.html').split('<body>')[1].replace(/<[^>]+>/g, '').trim();
  assert.equal(body, '', 'index.html holds words');
  assert.ok(!/Safari|Browser|Homescreen/i.test(file('manifest.webmanifest') + file('meta.json')));
  assert.equal(JSON.parse(file('meta.json')).version, GAME.version);
});

test('"So spielst du": at most five cards (goal, steering, money and building, dangers, three tips), short lines, numbers from config.js; the lookup knows every thing', () => {
  assert.deepEqual(TEXT.cards.map((c) => c.id), ['goal', 'move', 'money', 'danger', 'tips']);
  for (const card of TEXT.cards) { assert.ok(card.lines.length <= 4 && card.title.length <= 18); for (const line of card.lines) assert.ok(line.length <= 110, line); }
  assert.equal(TEXT.cards[4].lines.length, 3);
  const all = TEXT.cards.flatMap((c) => c.lines).join(' ');
  for (const n of [CONFIG.airport.hall, CONFIG.airport.ringSeconds, CONFIG.weekSeconds, CONFIG.levels.findIndex((l) => l.money !== undefined) + 1, CONFIG.levels.findIndex((l) => l.build) + 1]) assert.ok(all.includes(String(n)), `the cards do not name ${n}`);
  assert.equal(CONFIG.airport.ringSeconds / CONFIG.airport.drainSeconds, 2); assert.match(all, /doppelt so schnell zurück/);
  assert.deepEqual(Object.keys(TEXT.tabs), ['signs', 'cities', 'planes', 'build', 'perks']);
  const signs = Object.values(TEXT.signs).map((s) => s.what).join(' ');
  for (const n of [CONFIG.airport.hall, CONFIG.airport.group, CONFIG.airport.ringSeconds, CONFIG.rush.warnSeconds, CONFIG.weekSeconds]) assert.ok(signs.includes(String(n)), `the signs do not name ${n}`);
  assert.match(TEXT.planeFacts('jet'), /8 Plätze · Tempo 2× · 1,8 s am Boden/);
  assert.match(TEXT.planeCost('prop').replace(/\u00a0/g, ' '), /ab 40 Tsd\. € · Flug über 1\.000 km: 2,2 Tsd\. €/);
  assert.match(TEXT.buildFacts.terminal.replace(/\u00a0/g, ' '), /\+6 Plätze.*2-mal.*45 Tsd\. €/);
  assert.match(TEXT.buildNote.replace(/\u00a0/g, ' '), /11 Tsd\. € teurer/);
});

const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('contrast: every text colour stands at least 4.5 : 1 on its ground; travellers and routes at least 3 : 1 on paper; no route is red', () => {
  const C = THEME.color;
  // The tinted fields of a paper card (buttons, steps): ink at 9 % on paper.
  const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
  const tint = mix(C.paper, C.ink, 0.09);
  for (const ground of [C.paper, tint]) for (const ink of ['ink', 'inkSoft', 'alarmInk', 'good']) assert.ok(contrast(C[ink], ground) >= 4.5, `${ink} on ${ground}: ${contrast(C[ink], ground).toFixed(2)}`);
  assert.ok(contrast(C.paper, C.ink) >= 4.5 && contrast(C.paper, C.alarmInk) >= 4.5, 'paper on ink, the number on the red badge');
  // The flag is large type (bold from 19 px): 3 : 1 is its rule.
  assert.ok(contrast(C.ink, C.sun) >= 3);
  assert.match(file('src/render.js'), /function drawFlag[\s\S]{0,260}700 19px/);
  assert.match(file('src/airport.js'), /ctx\.fillStyle = C\.alarmInk;\s*ctx\.beginPath\(\); ctx\.arc\(bx, by/);
  for (const [i, c] of THEME.routes.entries()) {
    assert.ok(contrast(c, C.paper) >= 3, `route ${i} on paper: ${contrast(c, C.paper).toFixed(2)}`);
    assert.ok(contrast(c, C.alarmPale) >= 2.4, `route ${i} on a full hall: ${contrast(c, C.alarmPale).toFixed(2)}`);
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
    assert.ok(!(r > 180 && g < 90 && b < 90), `route ${i} is red: red is the alarm`);
  }
  // Blind test 1: one route was almost white on bright land, and its travellers had another colour than the line.
  // One palette for line, aircraft and traveller; every colour differs clearly from every other one.
  assert.equal(new Set(THEME.routes).size, 8);
  assert.ok(!('routesOnPaper' in THEME) && !('cream' in THEME));
  const rgb = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
  for (const [i, a] of THEME.routes.entries()) for (const b of THEME.routes.slice(i + 1)) {
    const d = Math.hypot(...rgb(a).map((v, k) => v - rgb(b)[k]));
    assert.ok(d >= 60 || contrast(a, b) >= 1.6, `${a} and ${b} look alike`);
  }
  const render = file('src/render.js');
  assert.match(render, /return route \? routeColor\(route\) : null/, 'a traveller has the colour of the route line');
  assert.match(render, /const color = route \? routeColor\(route\) : C\.inkSoft/, 'an aircraft has it too');
  assert.ok(Math.max(...CONFIG.levels.map((l) => l.maxRoutes)) <= THEME.routes.length, 'every route of a level has its own colour');
  const css = file('style.css');
  assert.ok(!/opacity: 0?\.[1-7]\d*;[^}]*}/.test(css.split('\n').filter((l) => /^\.(buy|step|level|card|btn)/.test(l) && !/canvas/.test(l)).join('\n')), 'no text is dimmed by opacity');
});

test('type: nothing is set under 13 px – in style.css and on the map', () => {
  const css = file('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/font-size:\s*([\d.]+)px/g)) assert.ok(+m[1] >= 13, `font-size ${m[1]}px`);
  for (const m of css.matchAll(/font:\s*[^;]*?([\d.]+)px/g)) assert.ok(+m[1] >= 13, `font ${m[1]}px`);
  assert.match(css, /body \{\s*font: 400 18px/);
  for (const f of ['render.js', 'airport.js']) for (const m of file(`src/${f}`).matchAll(/(?:700|400) \$?\{?(\d+)(?: \+ [^}]*\})?px/g)) assert.ok(+m[1] >= 14, `${f}: ${m[0]}`);
  assert.match(file('src/render.js'), /drawText\(text, x, y, size = 18/);
});

test('nothing flashes fast, and "Bewegung reduzieren" is kept: clouds, finger, tags, the growing airport', () => {
  const css = file('style.css');
  for (const m of css.matchAll(/animation: \w+ (\d+)ms[^;]*infinite/g)) assert.ok(+m[1] >= 1000, `endless animation of ${m[1]} ms`);
  assert.match(css, /prefers-reduced-motion: reduce\) \{[\s\S]*animation: none/);
  for (const f of ['src/render.js', 'src/main.js', 'src/ui.js']) assert.match(file(f), /prefers-reduced-motion|calm\.matches/, f);
  for (const m of file('src/render.js').matchAll(/now % (\d+)/g)) assert.ok(+m[1] >= 1000);
  for (const m of file('src/main.js').matchAll(/now % (\d+)/g)) assert.ok(+m[1] >= 1000);
});

test('safe areas, upright hint, no zoom, no selection, no scrolling of the page', () => {
  const css = file('style.css'); const html = file('index.html');
  for (const side of ['left', 'right', 'top', 'bottom']) assert.ok(css.includes(`env(safe-area-inset-${side})`), side);
  for (const rule of ['.head { position: absolute; inset: var(--top) var(--edge)', 'bottom: var(--bottom)', '.career-title { position: absolute; left: var(--edge); top: var(--top)']) assert.ok(css.includes(rule), rule);
  assert.match(css, /orientation: portrait\) \{ \.rotate-hint \{ display: flex/);
  assert.match(file('src/main.js'), /!upright\.matches/, 'the clock stands while the device is upright');
  assert.match(html, /user-scalable=no/); assert.match(html, /viewport-fit=cover/);
  assert.match(css, /user-select: none/); assert.match(css, /overflow: hidden; overscroll-behavior: none/); assert.match(css, /touch-action: manipulation/);
  assert.ok(!/https?:\/\//.test(html + css.replace(/\/\*[\s\S]*?\*\//g, '')), 'no address outside the app');
});

test('app icon: 1024 × 1024, no transparency; the smaller ones too', () => {
  for (const size of [1024, 512, 180]) {
    const png = readFileSync(new URL(`../icon-${size}.png`, import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size]);
    assert.equal(png[25], 2, `icon-${size}.png: colour type ${png[25]} (2 = RGB without alpha)`);
  }
  assert.match(file('manifest.webmanifest'), /icon-1024\.png/);
});

test('colour-blind: every city of a level has its own form, a traveller without a way is hollow, profit carries its sign', () => {
  for (const level of LEVELS) {
    const shapes = level.cities.map(([id]) => CONFIG.cities[id].shape);
    assert.equal(new Set(shapes).size, shapes.length, level.id);
  }
  assert.match(file('src/render.js'), /return route \? routeColor\(route\) : null/);
  assert.match(file('src/airport.js'), /color \? r : r - 1\.2/);
  assert.equal(profit(5)[0], '+'); assert.equal(profit(-5)[0], '−');
  assert.ok(levelById('intro'));
});

// ---- Blind test 1 (docs/RELEASE_CHECK.md, "Gegenprobe") ----------------------------------------------------------------

test('prices: the sentence about dearer aircraft is the rule – every buy adds a fixed amount to every type, and the game names the amounts', () => {
  const s = quiet(createGame('europe', 3)); s.cash = 90000;
  const P = CONFIG.planes;
  for (let n = 0; n < 8; n++) {
    for (const type of Object.keys(P)) assert.equal(planePrice(s, type), P[type].price + n * P[type].step, `${type} after ${n} buys`);
    const before = Object.fromEntries(Object.keys(P).map((type) => [type, planePrice(s, type)]));
    applyAction(s, { type: 'buyPlane', plane: n % 2 ? 'jet' : 'prop' });
    // One buy – of whatever type – makes every type dearer by its own step.
    for (const type of Object.keys(P)) assert.equal(planePrice(s, type) - before[type], P[type].step);
  }
  // Blind test 2: the rule is shown before it strikes. Every card of the shop names its next price, and the first tip says the rule before the buy.
  assert.equal(planePrice({ bought: 1 }, 'prop'), P.prop.price + P.prop.step);
  assert.equal(TEXT.then(58), 'nächster: 58'); // two testers read "danach 58" as the money left
  assert.match(file('src/ui.js'), /TEXT\.then\(planePrice\(\{ bought: state\.bought \+ 1 \}, type\)\)/);
  assert.match(TEXT.then(58), /nächster/);
  assert.match(TEXT.ticket.replace(/\u00a0/g, ' '), new RegExp(`Propeller \\+${P.prop.step}, Jet \\+${P.jet.step}, Jumbo \\+${P.jumbo.step} Tsd\\. €`));
  for (const text of [TEXT.ticket, TEXT.buildNote]) assert.ok(!/%/.test(text), `no per cent in "${text}"`);
  // Building: the same, one amount.
  const b = quiet(createGame('hub', 3)); b.cash = 90000;
  for (let n = 0; n < 4; n++) {
    for (const what of Object.keys(CONFIG.build)) assert.equal(buildPrice(b, what), CONFIG.build[what].price + n * CONFIG.build[what].step);
    applyAction(b, { type: 'build', city: Object.keys(b.cities)[n % 3], what: n === 3 ? 'runway' : 'terminal' });
  }
  assert.equal(CONFIG.build.terminal.step, CONFIG.build.runway.step);
});

test('rewards: what a card says it changes right now is what the simulation then does', () => {
  const mid = (level) => { const { state } = play(level, 4, activeMove, { until: 40 }); state.choice = null; return state; };
  // Bigger halls: the fullest airport, its travellers, its seats before and after.
  let s = mid('alpine'); s.cities.ZRH.waiting = Array(9).fill('PAR');
  let e = perkEffect(s, 'hall');
  assert.deepEqual([e.code, e.city, e.n, e.from], ['hall', 'ZRH', 9, hallOf(s, 'ZRH')]);
  s.choice = ['hall', 'cash']; applyAction(s, { type: 'choose', index: 0 });
  assert.equal(hallOf(s, 'ZRH'), e.to);
  // Money: the till afterwards, the cheapest aircraft, and whether it is enough.
  s = mid('alpine'); s.cash = 5;
  e = perkEffect(s, 'cash');
  // Blind test 2: the card names what the money newly pays for – never an aircraft the till could buy anyway.
  assert.deepEqual(e, { code: 'cash', from: 5, total: 5 + CONFIG.perks.cash.cash, plane: 'prop', lacks: 0 });
  s.choice = ['cash', 'hall']; applyAction(s, { type: 'choose', index: 0 });
  assert.equal(s.cash, e.total);
  assert.equal(applyAction(s, { type: 'buyPlane', plane: e.plane }).ok, true);
  s = mid('alpine'); s.cash = planePrice(s, 'prop') + 3; // a propeller is paid for already: the card speaks of the jet
  e = perkEffect(s, 'cash');
  assert.equal(e.plane, 'jet');
  assert.equal(e.lacks, Math.max(0, planePrice(s, 'jet') - e.total));
  s.cash = 900; assert.deepEqual(perkEffect(s, 'cash'), { code: 'cash', from: 900, total: 900 + CONFIG.perks.cash.cash, plane: null, lacks: 0 });
  // Quick crews: seconds on the ground of the type that flies most, before and after.
  s = mid('scenario');
  e = perkEffect(s, 'crew');
  const plane = s.planes.find((p) => p.type === e.plane); const where = Object.keys(s.cities)[0];
  assert.equal(groundTime(s, { type: plane.type, at: where }), e.from);
  s.choice = ['crew', 'prop']; applyAction(s, { type: 'choose', index: 0 });
  assert.equal(groundTime(s, { type: plane.type, at: where }), e.to);
  // An aircraft goes where the need is greatest, and every card speaks of itself: its own seats per minute, never the same sentence twice.
  s = quiet(createGame('scenario', 2));
  assert.deepEqual(perkEffect(s, 'jet'), { code: 'none' });
  const first = applyAction(s, { type: 'openRoute', a: 'BER', b: 'PAR' }).route;
  s.cities.BER.waiting = Array(7).fill('PAR'); s.cities.PAR.waiting = ['BER'];
  const jet = perkEffect(s, 'jet'); const two = perkEffect(s, 'prop2');
  assert.deepEqual([jet.code, jet.a, jet.b, two.code], ['busy', 'BER', 'PAR', 'busy']);
  assert.equal(jet.from, seatsPerMinute(s, 'BER', 'PAR', ['prop'])); assert.equal(two.from, jet.from);
  assert.equal(jet.to, seatsPerMinute(s, 'BER', 'PAR', ['prop', 'jet'])); assert.equal(two.to, seatsPerMinute(s, 'BER', 'PAR', ['prop', 'prop', 'prop']));
  assert.notEqual(jet.to, two.to, 'two cards, two numbers');
  // The number is what the simulation flies: one propeller on a route that never runs dry.
  const flown = quiet(createGame('scenario', 2)); applyAction(flown, { type: 'openRoute', a: 'BER', b: 'PAR' });
  for (let t = 0; t < 180; t += DT) { quiet(flown); flown.cities.BER.waiting = Array(8).fill('PAR'); flown.cities.PAR.waiting = Array(8).fill('BER'); step(flown, DT); if (flown.choice) flown.choice = null; }
  const perMinute = flown.delivered / 3; const said = seatsPerMinute(flown, 'BER', 'PAR', ['prop']);
  assert.ok(Math.abs(perMinute - said) <= said * 0.15, `said ${said} seats a minute, flown ${perMinute.toFixed(1)}`);
  // A route without an aircraft comes before the fullest one; a city without any route comes first of all (blind test 2).
  s.time = 20; run(s, 0.1); s.cities.BER.waiting.length = 0; s.cities.PAR.waiting.length = 0;
  applyAction(s, { type: 'movePlane', plane: s.planes[1].id, route: first });
  applyAction(s, { type: 'openRoute', a: 'BER', b: 'MUC' });
  assert.deepEqual(perkEffect(s, 'prop2'), { code: 'empty', a: 'BER', b: 'MUC', per: seatsPerMinute(s, 'BER', 'MUC', ['prop', 'prop']) });
  // A new aircraft never waits below while routes exist – also when a city has no route yet (own play, round 3:
  // the aircraft waited for Lisbon while Barcelona overflowed, and the end sheet blamed the parked aircraft).
  const late = mid('network'); late.planes.forEach((p) => { if (p.route === null) p.route = late.routes[0].id; });
  late.cities.DUB ??= { ...late.cities.LON, waiting: [], ring: 0 };
  e = perkEffect(late, 'jumbo');
  assert.ok(e.code === 'busy' || e.code === 'empty', e.code);
  late.choice = ['jumbo', 'hall']; const got = applyAction(late, { type: 'choose', index: 0 });
  assert.ok(late.routes.some((r) => r.id === got.route && r.a === e.a && r.b === e.b), 'the aircraft flies on the route its card named');
  // Every reward of every level has its sentence.
  const N = TEXT.perkNow;
  for (const text of [N.empty('Berlin', 'Paris', 46), N.busy('Berlin', 'Warschau', 46, 138), N.none, N.hall('Zürich', 9, 10, 14), N.ground('Propeller', 1.4, 0.7), N.cash(900, 960), N.cashFresh(5, 65, 'Propeller'), N.cashShort(65, 125, 'Jet', 5)]) {
    assert.ok(text.length >= 12 && text.length <= 72 && /^(Jetzt|Fliegt sofort|Wartet unten)/.test(text) && !/undefined|NaN/.test(text), text);
  }
  for (const level of LEVELS) for (const pair of level.weekends) for (const id of pair) { const g = createGame(level.id, 2); assert.ok(perkEffect(g, id).code, `${level.id}: ${id}`); }
  // Blind test 2: the two cards of a weekend never say the same. Played to every weekend of every level.
  for (const level of LEVELS) {
    const { state: g } = play(level.id, 4, (st) => { if (st.choice) { const [x, y] = st.choice.map((id) => JSON.stringify(perkEffect(st, id))); assert.notEqual(x, y, `${level.id}, week ${st.week}: ${st.choice} say the same (${x})`); } return activeMove(st); });
    assert.ok(g.week >= 1, level.id);
  }
});

test('blind test 2: so close to the goal a weekend brings no reward, and the head says "Wochenende" while one waits', () => {
  const s = quiet(createGame('scenario', 3)); const level = levelOf(s);
  s.delivered = Math.ceil(level.goal * (1 - CONFIG.lastStretch)); s.time = weekSeconds(level) - DT;
  run(s, 1);
  assert.equal(s.week, 1); assert.equal(s.choice, null, 'no choice with a tenth of the goal left');
  // Blind test 3: the weekend without a reward says why.
  assert.ok(s.events.some((e) => e.type === 'noReward')); assert.match(TEXT.say.noReward, /Kurz vor dem Ziel.*keine Belohnung/);
  const early = quiet(createGame('scenario', 3)); early.time = weekSeconds(level) - DT; run(early, 1);
  assert.deepEqual(early.choice, level.weekends[0]);
  assert.match(file('src/ui.js'), /const day = state\.choice \? 7 :/);
  assert.match(file('src/ui.js'), /day === 7 \? TEXT\.weekend\.title : TEXT\.days\[day\]/);
});

test('the bars at the top and the bottom never lie on an airport or its ring; "+3" and the flag never lie on a neighbour', () => {
  const U = CONFIG.ui;
  for (const level of LEVELS) for (const [w, h] of [[1180, 660], [1180, 820], [1366, 1024], [1133, 744]]) {
    const fit = fitLevel(level, w, h);
    // On the screens of the app the biggest hall of the level fits; with the browser bar (660 high) one terminal or one reward does.
    const hall = h >= 744 ? maxHall(level) : Math.min(maxHall(level), CONFIG.airport.hall + CONFIG.build.terminal.hall);
    const reach = reachOf(hall);
    for (const [id, p] of Object.entries(fit.at)) {
      assert.ok(p.y - reach >= U.hudBar - 1, `${level.id} ${w}×${h}: ${id} reaches under the head (${Math.round(p.y - reach)})`);
      assert.ok(p.y + reach <= h - U.hudBar + 1, `${level.id} ${w}×${h}: ${id} reaches under the bar at the bottom (${Math.round(h - p.y - reach)})`);
      // The "+3" of this airport, where it ends its rise: clear of every red number and of every other airport.
      const d = fit.pop[id]; const out = reachOf(CONFIG.airport.hall) + 27; const x = p.x + d.dx * out; const y = p.y + d.dy * out;
      for (const [other, q] of Object.entries(fit.at)) {
        const badge = reachOf(CONFIG.airport.hall) * 0.86;
        assert.ok(Math.hypot(q.x + badge - x, q.y + badge - y) >= 30, `${level.id} ${w}×${h}: the "+3" of ${id} lies on the red number of ${other}`);
        if (other !== id) assert.ok(Math.hypot(q.x - x, q.y - y) >= reachOf(CONFIG.airport.hall) + 12, `${level.id} ${w}×${h}: the "+3" of ${id} lies on ${other}`);
      }
      // The flag of a crowd ("Messe") stands clear of every other airport and its travellers.
      // Blind test 2 ("Skif+1ien"): the "+3" of an airport never rises into its own flag, and the flag has room for its count ("Messe +7").
      { const g = fit.flag[id]; assert.ok(Math.abs(g.x - x) >= g.half + 12 || Math.abs(g.y - y) >= 26, `${level.id} ${w}×${h}: the "+3" of ${id} lies on its flag`); assert.ok(g.half >= ((TEXT.rush[level.id] ?? '').length + 3) * 5); }
      const f = fit.flag[id]; const base = reachOf(CONFIG.airport.hall);
      const far = f.dx ? base + 16 + f.half : base + 36 + (f.own ? 30 : 0); const fx = p.x + f.dx * far; const fy = p.y + f.dy * far;
      for (const [other, q] of Object.entries(fit.at)) {
        if (other !== id && level.rush) assert.ok(Math.abs(q.x - fx) >= base + f.half || Math.abs(q.y - fy) >= base + 14, `${level.id} ${w}×${h}: the flag of ${id} lies on ${other}`);
      }
    }
  }
  assert.equal(maxHall(CONFIG.levels[0]), 14); assert.equal(maxHall(CONFIG.levels[4]), 22);
  assert.ok(reachOf(22) > reachOf(10));
});

test('the weekend takes the first tap and waits for a lifted finger; a drag into the open is answered; the speed is stored', () => {
  const main = file('src/main.js'); const ui = file('src/ui.js');
  assert.ok(!/guardMs|openedAt|isTrusted/.test(main + ui + file('src/config.js')), 'no lock time on the reward cards: a tap that is seen is a tap that counts');
  // Own play, round 3: the strip lies where the shop is. A shield in the style sheet (real time, not game time) keeps a tap aimed at the shop from choosing a reward.
  assert.match(file('style.css'), /\.weekend\.open \.sheet::after \{[^}]*animation: shield 1ms linear 350ms forwards/);
  assert.match(main, /if \(state\.choice && !ui\.modalOpen && !busy\)/);
  assert.ok(!/queued/.test(main) && !/no\('choose'\)/.test(file('src/sim/actions.js')), 'a move finished while the weekend begins is carried out at once');
  assert.match(main, /renderer\.miss\(x, y\);/); assert.match(main, /TEXT\.say\.noAirport/); assert.match(main, /TEXT\.say\.noRoute/);
  assert.match(main, /career\.fast = rate === 2; saver\.saveMeta\(career\)/);
});

test('blind test 2: what the guide points at stays readable, signs explain themselves, sentences end when their move is made', () => {
  const render = file('src/render.js'); const main = file('src/main.js'); const airport = file('src/airport.js');
  // The ring and the dotted way of the guide are drawn under signs, red numbers and names.
  const draw = render.slice(render.indexOf('function draw('));
  assert.ok(draw.indexOf('drawMark(view.mark') > 0 && draw.indexOf('drawMark(view.mark') < draw.indexOf('drawTooMany(') && draw.indexOf('drawMark(view.mark') < draw.indexOf('drawName('));
  // Blind test 3: an aircraft is never hidden by a sign with a profit, and a running ring shows above aircraft on the ground.
  assert.ok(draw.indexOf('drawProfit(') < draw.indexOf('drawAircraft(') && draw.indexOf('drawAircraft(') < draw.indexOf('drawRing('));
  // The finger of the guide lets an aircraft go beside the middle of a route: the sign with the profit stands in the middle.
  assert.ok(!/onArc\(f, r(oute)?\.a, r(oute)?\.b, 0\.5, tmp\)/.test(main));
  // The ring carries its two marks, at the shares that cost a star.
  assert.match(airport, /for \(const share of \[CONFIG\.stars\.three, CONFIG\.stars\.two\]\)/);
  // The flag says how many travellers come, and stays a moment after the last one.
  assert.match(render, /`\$\{TEXT\.rush\[state\.level\]\} \+\$\{left\}`/); assert.match(render, /FLAG_STAYS/);

  // A move that worked ends the sentence of the moment.
  assert.match(main, /if \(result\.ok\) \{ idle = 0; ui\.hush\(\); \}/);
  // The two blues are the third and the last colour: levels with up to seven routes never show both.
  assert.equal(THEME.routes.indexOf('#1f4f7d'), 2); assert.equal(THEME.routes.indexOf('#2a86c4'), 7);
  // One word, one meaning: "Halle" is the waiting hall of a city; the building of the career is the hangar.
  assert.ok(!TEXT.home.parts.includes('Halle')); assert.ok(TEXT.home.parts.includes('Hangar'));
  // The sign of a route: its profit of this week.
  assert.match(TEXT.tips.profit, /diese Woche/);
});

test('blind test 3: a move shows what it means before it is made – the cost of a flight, who waits, the way there, a last aircraft; a new aircraft flies at once', () => {
  const s = quiet(createGame('alpine', 2));
  const r1 = applyAction(s, { type: 'openRoute', a: 'ZRH', b: 'PAR' }).route;
  // A new route: the first free aircraft flies it (as openRoute takes it); its flight costs what an empty flight books, and pays from `even` travellers on.
  const v = routePreview(s, 'ZRH', 'VIE'); const km = distanceKm('ZRH', 'VIE');
  assert.equal(v.type, 'prop'); assert.equal(v.money.cost, -flightProfit('prop', km, 0)); assert.ok(v.money.cost > 0);
  assert.ok(flightProfit('prop', km, v.money.even) > 0 && flightProfit('prop', km, v.money.even - 1) <= 0);
  assert.equal(routePreview(quiet(createGame('scenario', 2)), 'BER', 'PAR').money, null, 'no money before level 3');
  const jet = movePreview({ ...s, planes: [{ ...s.planes[0], type: 'jet' }] }, s.planes[0].id, r1) ?? null; assert.ok(jet);
  // An aircraft on its way to another route: who waits there (counted like the picture), and what its old route loses.
  const r2 = applyAction(s, { type: 'openRoute', a: 'ZRH', b: 'VIE' }).route;
  s.cities.ZRH.waiting = ['PAR', 'PAR', 'PAR', 'VIE']; s.cities.PAR.waiting = ['ZRH'];
  const first = s.planes.find((p) => p.route === r1);
  const m = movePreview(s, first.id, r2);
  assert.equal(m.waiting, waitingFor(s, s.routes.find((r) => r.id === r2))); assert.equal(m.waiting, 1);
  assert.deepEqual(m.last, { a: 'ZRH', b: 'PAR', n: 4 }); // three in Zürich, one in Paris: none of them has another way
  assert.equal(m.money.cost, -flightProfit('prop', km, 0));
  // The move does what the warning said: those travellers have no way any more.
  const before = s.cities.ZRH.waiting.filter((d) => d === 'PAR').length;
  applyAction(s, { type: 'movePlane', plane: first.id, route: r2 });
  assert.equal(waitingFor(s, s.routes.find((r) => r.id === r1)), 0); assert.equal(before, 3);
  // Own play, round 3: a route without an aircraft said "nobody waits here" while its airport overflowed. The preview counts who would take it.
  const full = quiet(createGame('alpine', 2)); applyAction(full, { type: 'openRoute', a: 'ZRH', b: 'PAR' });
  for (const p of full.planes) if (p.route === null) applyAction(full, { type: 'movePlane', plane: p.id, route: full.routes[0].id });
  full.cities.VIE.waiting = Array(9).fill('ZRH');
  assert.equal(routePreview(full, 'ZRH', 'VIE').waiting, 9); assert.equal(routePreview(full, 'ZRH', 'VIE').type, null);
  const bare = applyAction(full, { type: 'openRoute', a: 'ZRH', b: 'VIE' }).route;
  assert.equal(movePreview(full, full.planes[0].id, bare).waiting, 9);
  assert.equal(movePreview(full, full.planes[0].id, bare).last, null, 'two more aircraft stay on its old route');
  // A free aircraft from below: no warning, no way to fly. An aircraft elsewhere: its way in seconds.
  const free = s.planes.find((p) => p.route === null);
  assert.deepEqual([movePreview(s, free.id, r1).last, movePreview(s, free.id, r1).ferry], [null, 0]);
  const r3 = applyAction(s, { type: 'openRoute', a: 'PAR', b: 'VIE' }).route; // takes the free one
  const far = s.planes.find((p) => p.route === r2 && p.at === 'ZRH' && !p.to) ?? s.planes.find((p) => p.route === r2);
  if (far.at === 'ZRH' && !far.to) assert.equal(movePreview(s, far.id, r3).ferry, Math.round(Math.min(distanceKm('ZRH', 'PAR'), distanceKm('ZRH', 'VIE')) / CONFIG.planes.prop.kmPerSec));
  // A reward aircraft flies at once where its card said: the route in need. Without such a route it waits below.
  const g = quiet(createGame('alpine', 2)); applyAction(g, { type: 'openRoute', a: 'ZRH', b: 'PAR' });
  for (const p of g.planes) if (p.route === null) applyAction(g, { type: 'movePlane', plane: p.id, route: g.routes[0].id });
  applyAction(g, { type: 'openRoute', a: 'ZRH', b: 'VIE' }); // a route without an aircraft
  const need = planeNeed(g); assert.equal(need.kind, 'empty');
  g.choice = ['prop', 'cash']; const n = g.planes.length;
  const res = applyAction(g, { type: 'choose', index: 0 });
  assert.equal(res.route, need.route.id); assert.ok(!file('src/sim/network.js').includes("kind: 'new'")); assert.equal(g.planes.length, n + 1); assert.equal(g.planes.at(-1).route, need.route.id);
  const lone = quiet(createGame('network', 2)); // three cities, no route, aircraft below: nothing to fly to yet
  lone.choice = ['jet', 'hall']; assert.equal(applyAction(lone, { type: 'choose', index: 0 }).route, null); assert.equal(lone.planes.at(-1).route, null);
  // The words: short lines, and the button of a route says what closing does to its aircraft.
  const P = TEXT.preview;
  for (const text of [P.waiting(0), P.waiting(1), P.waiting(7), P.money('Jet', 6, 4), P.money('Jumbo', 9, null), P.ferry(10), P.last('Athen', 'Istanbul', 7), P.last('Athen', 'Istanbul', 0), P.route('Propeller'), P.noPlane]) assert.ok(text.length >= 10 && text.length <= 62 && !/undefined|NaN/.test(text), text);
  assert.match(TEXT.closeRoute(1), /Flugzeug wird frei/); assert.match(TEXT.closeRoute(2), /2 Flugzeuge werden frei/); assert.equal(TEXT.closeRoute(0), 'Route schließen');
  assert.match(TEXT.end.cash(71), /bleibt in diesem Level/);
  assert.match(TEXT.perWeek('+4'), /^Woche /);
  // Own play, round 3 (level 5): the price of building rose after the first step without a word before it.
  assert.equal(TEXT.buildDearer.replace(/\u00a0/g, ' '), `Jeder Ausbau macht den nächsten ${CONFIG.build.terminal.step} Tsd. € teurer.`); assert.equal(CONFIG.build.terminal.step, CONFIG.build.runway.step);
  assert.match(file('src/ui.js'), /class: 'note' \}, TEXT\.buildDearer/);
});
