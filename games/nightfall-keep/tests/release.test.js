// The release check that runs in Node (docs/RELEASE_CHECK.md): stability, saves, numbers, words, type, contrast, the app shell.
// What needs a screen is checked by src/smoke.js in the browser (all four sizes, also in WebKit).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { CONFIG, GAME } from '../src/config.js';
import { TEXT, buildingName, num, pct } from '../src/texts.js';
import { THEME } from '../src/theme.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction, planWallPath } from '../src/sim/actions.js';
import { serialize, deserialize, check } from '../src/sim/save-format.js';
import { createSaver } from '../src/engine/save.js';
import { createLoop } from '../src/engine/loop.js';
import { buildCostOf, buildingDef, maxHpOf, rebuildCostOf, upgradeOptions } from '../src/sim/rules.js';
import { councilForecast } from '../src/sim/council-forecast.js';
import { morningIncome } from '../src/sim/day.js';
import { suggestWallLine } from '../src/sim/wall-line.js';
import { morningChoice } from '../src/sim/morning-choice.js';
import { defeatCause } from '../src/sim/campaign.js';
import { nextStage } from '../src/sim/keep.js';
import { seedRng, random } from '../src/engine/rng.js';
import { DT, goodBot, runNight, spot } from './helpers.js';

const here = (p) => new URL('../' + p, import.meta.url);
const file = (p) => readFileSync(here(p), 'utf8');
const ok = (state, action) => { const r = applyAction(state, action); assert.ok(r.ok, r.reason); return r; };

// ---------------------------------------------------------------------------------------------------- stability

/** Every number in the state is a number; gold and life are never negative. */
function sane(state, where) {
  const walk = (o, path) => {
    if (typeof o === 'number') { assert.ok(Number.isFinite(o), `${where}: ${path} is ${o}`); return; }
    if (o && typeof o === 'object') for (const k of Object.keys(o)) walk(o[k], path + '.' + k);
  };
  walk(state, 'state');
  assert.ok(state.gold >= 0, `${where}: gold ${state.gold}`);
  assert.ok(state.castle.hp >= 0 && state.castle.hp <= state.castle.maxHp + 1e-6, `${where}: keep ${state.castle.hp}/${state.castle.maxHp}`);
  for (const s of state.slots) if (s.building) assert.ok(s.building.hp >= 0 && s.building.hp <= s.building.maxHp + 1e-6, `${where}: building ${s.id}`);
}

test('fuzz: 3 × 2,000 random actions on random targets never break a game (no error, no negative gold, no NaN, the save still loads)', () => {
  const maps = Object.keys(CONFIG.campaigns), types = [...Object.keys(CONFIG.buildings), 'nothing'], decrees = [...Object.keys(CONFIG.council.nodes), 'nothing'];
  for (const seed of [1, 2, 3]) {
    const dice = { rng: seedRng(seed * 7919) };
    const r = (n) => Math.floor(random(dice) * n);
    const xy = () => ({ x: r(900) - 450, y: r(900) - 450 });
    let state = createState(seed, ['easy', 'normal', 'hard'][seed % 3], maps[seed % maps.length], seed === 1);
    let done = 0, built = 0, nights = 0;
    for (let i = 0; i < 2000; i++) {
      const slot = r(state.slots.length + 2) - 1;
      const action = [
        () => ({ type: 'place', building: types[r(types.length)], ...xy() }),
        () => ({ type: 'place', building: ['house', 'archer'][r(2)], ...(spot(state, 'house', xy(), 120) ?? xy()) }),
        () => ({ type: 'buildWallPath', points: Array.from({ length: 2 + r(3) }, xy) }),
        () => { const p = state.paths[r(state.paths.length)]; const w = suggestWallLine(state, p.id); return { type: 'buildWallLine', start: w.start ?? xy(), end: w.end ?? xy() }; },
        () => ({ type: 'upgrade', slot, path: ['market', 'guild', 'longbow', 'ballista', 'fire', 'frost', 'knights', 'spears', 'stone', undefined][r(10)] }),
        () => ({ type: 'demolish', slot }),
        () => ({ type: 'rebuild', slot }),
        () => ({ type: 'relocate', slot, ...xy() }),
        () => ({ type: 'upgradeKeep' }),
        () => ({ type: 'sendSquad', slot }),
        () => ({ type: 'buyDecree', id: decrees[r(decrees.length)] }),
        () => ({ type: 'startNight' }),
        () => ({ type: 'skipNight' }),
        () => [null, undefined, 7, 'place', {}, { type: 'x' }, { type: 'place' }, { type: 'place', building: 'house', x: NaN, y: 1 }, { type: 'buildWallPath', points: 'no' },
          { type: 'buildWallLine', start: null }, { type: 'relocate', slot: 'a' }, { type: 'upgrade', slot: 1e9 }, { type: 'buyDecree' }, { type: 'sendSquad', slot: -1 }][r(14)],
      ][r(14)]();
      // A fuzzer that never has gold tests nothing: every now and then it is rich.
      if (state.phase === 'day' && r(12) === 0) state.gold += 150;
      const res = applyAction(state, action);
      assert.equal(typeof res.ok, 'boolean');
      if (res.ok) { done++; if (action.type === 'place' || action.type.startsWith('buildWall')) built++; }
      else assert.ok(typeof res.reason === 'string' && res.reason.length > 3 && !/undefined|NaN|\[object/.test(res.reason), `a refusal names its reason: ${JSON.stringify(action)} → ${res.reason}`);
      if (state.phase === 'night') { for (let t = 0; t < 40 && state.phase === 'night'; t++) step(state, DT); if (state.phase !== 'night') nights++; }
      sane(state, `seed ${seed}, action ${i} ${JSON.stringify(action)}`);
      if (i % 250 === 0) assert.deepEqual(deserialize(serialize(state)), JSON.parse(serialize(state)), 'the save loads as it was written');
      if (state.phase === 'won' || state.phase === 'lost') state = createState(seed + i, 'normal', maps[(seed + i) % maps.length]);
    }
    assert.ok(done > 300 && built > 30 && nights > 5, `seed ${seed}: the fuzz really played (${done} actions, ${built} buildings, ${nights} nights)`);
  }
});

test('a save of v0.155 loads: same village, same gold, same night, and the game plays on', () => {
  const raw = file('tests/fixtures/save-v0.155.json');
  const old = JSON.parse(raw);
  assert.equal(old.saveVersion, 30);
  const state = deserialize(raw);
  assert.equal(state.saveVersion, SAVE_VERSION);
  assert.deepEqual([state.campaign, state.night, state.gold, state.phase, state.castle.stage], [old.campaign, old.night, old.gold, old.phase, old.castle.stage]);
  assert.deepEqual(state.slots.map(s => s.building && [s.building.type, s.building.level, s.building.path, s.x, s.y]), old.slots.map(s => s.building && [s.building.type, s.building.level, s.building.path, s.x, s.y]));
  assert.deepEqual(state.council, old.council);
  assert.equal(state.troops.length, old.troops.length);
  assert.equal(state.intro, false);
  assert.ok(state.paths.every(p => !('name' in p)), 'roads carry no words any more');
  goodBot.day(state);
  runNight(state);
  assert.ok(state.night === old.night + 1 || state.phase === 'lost');
  // A lost game of v0.155: the end screen still names the side and the enemy.
  const lost = deserialize(file('tests/fixtures/save-v0.155-lost.json'));
  assert.equal(lost.phase, 'lost');
  const cause = defeatCause(lost);
  assert.deepEqual([TEXT.compass[cause.side], cause.enemy, cause.cause], ['Osten', 'raider', 'open']);
});

test('broken save: the backup loads; both broken: a new game and no broken save left; a save that would break the game counts as broken', () => {
  const store = new Map();
  globalThis.window = { localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) } };
  try {
    const first = createState(1, 'normal', 'graupass'), second = createState(1, 'normal', 'graupass');
    second.gold = 77;
    const saver = createSaver('nk');
    saver.save(first); saver.save(second);
    assert.equal(saver.load().gold, 77);
    for (const junk of ['{"saveVersion":31,"gold":', 'not json', '{}', 'null', '[]', JSON.stringify({ ...second, gold: null }), JSON.stringify({ ...second, slots: 'x' })]) {
      store.set('nk:save', junk);
      const again = createSaver('nk');
      assert.equal(again.load().gold, first.gold, 'the backup loads: ' + junk.slice(0, 20));
      assert.equal(again.broken, false);
    }
    store.set('nk:save-backup', '{"saveVersion":31');
    const none = createSaver('nk');
    assert.equal(none.load(), null);
    assert.equal(none.broken, true);
    assert.equal(store.has('nk:save') || store.has('nk:save-backup'), false, 'broken saves are removed: the next start is clean');
    assert.equal(createSaver('nk').load(), null);
  } finally { delete globalThis.window; }
  // Readable, but it would break the game.
  const good = JSON.parse(serialize(createState(1, 'normal', 'ford')));
  assert.doesNotThrow(() => check(structuredClone(good)));
  const breaks = [s => { s.gold = NaN; }, s => { s.gold = -5; }, s => { s.phase = 'dusk'; }, s => { s.campaign = 'atlantis'; }, s => { s.castle.stage = 9; }, s => { s.paths.pop(); },
    s => { s.slots[0].building.type = 'pyramid'; }, s => { s.slots[0].x = null; }, s => { s.wave.attacks[0].pathId = 99; }, s => { delete s.council; }, s => { s.enemies = [{ type: 'dragon', x: 0, y: 0, hp: 1 }]; }];
  for (const hurt of breaks) { const s = structuredClone(good); hurt(s); assert.throws(() => check(s), String(hurt)); }
});

test('coming back from the background: no jump in time – a paused game takes no step, a running one starts its clock fresh', () => {
  let cb = null, now = 0, steps = 0, speed = 1;
  globalThis.requestAnimationFrame = (f) => { cb = f; return 1; };
  globalThis.cancelAnimationFrame = () => {};
  const realNow = performance.now;
  performance.now = () => now;
  try {
    const loop = createLoop({ tickRate: CONFIG.sim.tickRate, update: () => { steps++; }, render: () => {}, getSpeed: () => speed });
    loop.start();
    const frame = (ms) => { now += ms; cb(now); };
    frame(16); frame(16); frame(16); frame(16);
    assert.ok(steps >= 1 && steps <= 2, 'a running game steps at its pace');
    // Ten minutes in the background, at triple speed: not more than a blink is played.
    speed = 3; steps = 0;
    frame(600000);
    assert.ok(steps * (1 / CONFIG.sim.tickRate) <= 0.75, `${steps} steps after ten minutes away`);
    // The app says "I am back" (main.js: visibilitychange, focus): nothing at all is played.
    steps = 0; now += 600000; loop.resume(); frame(16);
    assert.ok(steps <= 1);
    // Paused (the pause menu waits): no step, however long.
    speed = 0; steps = 0; frame(600000); frame(16);
    assert.equal(steps, 0);
    loop.stop();
  } finally { performance.now = realNow; delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame; }
  const main = file('src/main.js');
  for (const event of ['visibilitychange', 'pagehide', "'blur'"]) assert.ok(main.includes(event), event);
});

// ------------------------------------------------------------------------------------------------------ numbers

test('price shown = gold taken: every building, every upgrade, the keep, a wall, rebuilding, moving; refund shown = gold returned', () => {
  for (const type of CONFIG.buildBar.filter(t => t !== 'palisade')) {
    const s = createState(1, 'normal', 'graupass'); s.gold = 5000; s.castle.stage = 4;
    const at = spot(s, type, { x: -120, y: 150 }, 300);
    const shown = buildCostOf(s, type); // the build bar and ✓ show this
    ok(s, { type: 'place', building: type, x: at.x, y: at.y });
    assert.equal(5000 - s.gold, shown, type);
    const slot = s.slots.find(x => x.building?.type === type && x.building.since !== null);
    for (let level = 2; level <= 3; level++) {
      const option = upgradeOptions(s, slot.building)[0];
      const before = s.gold, gain = buildingDef(type, option.level, option.path);
      ok(s, { type: 'upgrade', slot: slot.id, path: option.path });
      assert.equal(before - s.gold, option.cost, `${type} level ${level}`);
      // The card's "before → after" is the value the sim uses afterwards.
      assert.deepEqual(buildingDef(type, slot.building.level, slot.building.path), gain);
      assert.equal(slot.building.maxHp, maxHpOf(s, type, option.level, option.path));
    }
    // Moving and tearing down.
    let before = s.gold;
    const to = spot(s, type, { x: 150, y: -160 }, 300);
    ok(s, { type: 'relocate', slot: slot.id, x: to.x, y: to.y });
    assert.equal(before - s.gold, Math.ceil(shown * CONFIG.placement.moveFactor), 'moving ' + type);
    slot.building.ruined = true; slot.building.hp = 0;
    const again = rebuildCostOf(s, type, 3, slot.building.path);
    before = s.gold;
    ok(s, { type: 'rebuild', slot: slot.id });
    assert.equal(before - s.gold, again, 'rebuilding ' + type);
    before = s.gold;
    const { refund } = ok(s, { type: 'demolish', slot: slot.id });
    assert.equal(s.gold - before, refund);
    assert.equal(refund, Math.floor(CONFIG.buildings[type].cost * CONFIG.placement.refundFactor), 'the question before tearing down names this amount');
  }
  // A wall: the price beside ✓ is the price paid, for the suggested wall and for a drawn one with a corner.
  const s = createState(1, 'normal', 'graupass'); s.gold = 500;
  const line = suggestWallLine(s, s.wave.attacks[0].pathId);
  ok(s, { type: 'buildWallLine', start: line.start, end: line.end });
  assert.equal(500 - s.gold, line.cost);
  const points = [{ x: -260, y: -120 }, { x: -260, y: 20 }, { x: -150, y: 130 }];
  const plan = planWallPath(s, points), before = s.gold;
  assert.equal(ok(s, { type: 'buildWallPath', points }).cost, plan.cost);
  assert.equal(before - s.gold, plan.cost);
  // The keep: the button's price, and what the window promises.
  const k = createState(1, 'normal', 'graupass'); k.gold = 5000;
  for (let n = nextStage(k); n; n = nextStage(k)) {
    const was = { gold: k.gold, hp: k.castle.maxHp, income: morningIncome(k) };
    ok(k, { type: 'upgradeKeep' });
    assert.deepEqual([was.gold - k.gold, k.castle.maxHp - was.hp, morningIncome(k) - was.income], [n.cost, n.hp, n.income], n.name);
  }
});

test('the council: "before → after" of every decree is what the decree gives', () => {
  const state = createState(1, 'normal', 'graupass');
  state.gold = 999; state.council.points = 99;
  for (const { nodes } of CONFIG.council.branches) for (const id of nodes) {
    const promised = councilForecast(state, id);
    assert.ok(promised.some(e => e.before !== e.after), `${id} changes something`);
    ok(state, { type: 'buyDecree', id });
    const now = councilForecast(state, id);
    assert.deepEqual(now.map(e => e.after), promised.map(e => e.after), id);
    for (const e of promised) assert.ok(Number.isFinite(e.before) && Number.isFinite(e.after) && e.label, id);
  }
});

test('morning report and end screen are the game: gold of the morning, kills, buildings, the cause of a defeat', () => {
  const state = createState(2, 'normal', 'ford');
  let kills = 0, earned = 0;
  while (state.phase === 'day' && state.night <= 6) {
    goodBot.day(state);
    const promised = morningIncome(state); // the council shows this as "Gold am Morgen"
    const gold = state.gold;
    runNight(state);
    if (state.phase !== 'day') break;
    const r = state.report;
    kills += r.kills; earned += r.income;
    assert.equal(r.night, state.night - 1);
    assert.ok(state.gold - gold <= r.income, 'the report names the gold of this morning');
    assert.ok(r.income >= promised - 80 && r.income <= promised + 1, 'income is what stood before the night, less what was destroyed');
    assert.equal(Object.values(r.incomeSources).reduce((a, b) => a + b, 0), r.income, 'the bars add up to the number');
    assert.ok(r.castleHp >= 0 && r.castleHp <= r.castleMaxHp);
  }
  assert.equal(state.stats.kills, kills, 'the end screen counts the same enemies as the reports');
  assert.equal(state.stats.goldEarned, earned);
  // The morning's question: its price is the price of what it asks for.
  const c = morningChoice(state);
  for (const side of c.sides) {
    assert.equal(side.safe, side.cost === 0, 'a side that holds costs nothing, an open one names its price');
    assert.ok(side.next <= side.cost && Number.isInteger(side.cost), 'the next tap is part of the whole price');
  }
  assert.ok(c.weak.protection >= 0 && Number.isFinite(c.weak.protection));
});

test('German numbers: 1.250 · 3,5 · −15 · 35 % · never NaN, undefined or −0', () => {
  assert.equal(num(1250), '1.250');
  assert.equal(num(3.5), '3,5');
  assert.equal(num(-15), '−15');
  assert.equal(num(-0), '0');
  assert.equal(num(NaN), '0');
  assert.equal(num(undefined), '0');
  assert.equal(num(12345.678), '12.345,7');
  assert.equal(pct(0.35), '35\u00a0%');
  assert.equal(TEXT.gold(1250), '1.250 Gold');
  assert.equal(TEXT.hud.nightOf(3, 12), 'Nacht 3 von 12');
  assert.equal(TEXT.hud.nightOf(14, null), 'Nacht 14');
  assert.equal(TEXT.count('wolf', 1), '1 Wolf');
  assert.equal(TEXT.count('wolf', 6), '6 Wölfe');
});

// -------------------------------------------------------------------------------------------------------- words

test('all words live in texts.js: every thing has its name, config.js holds none, no text is broken or speaks of a browser', () => {
  for (const id of Object.keys(CONFIG.buildings)) assert.ok(TEXT.buildings[id].name && TEXT.buildings[id].desc, id);
  for (const [type, paths] of Object.entries(CONFIG.upgrades)) for (const path of Object.keys(paths)) { assert.ok(TEXT.upgrades[type][path].name && TEXT.upgrades[type][path].desc, path); assert.equal(buildingName(type, 2, path), TEXT.upgrades[type][path].name); }
  for (const id of Object.keys(CONFIG.enemies)) { const e = TEXT.enemies[id]; assert.ok(e.name && e.plural && e.desc && (id === 'raider' || e.answer), id); }
  for (const id of new Set(Object.values(CONFIG.campaigns).flatMap(m => m.specials))) assert.ok(TEXT.enemies[id].night, id + ' has a name for its night');
  for (const id of Object.keys(CONFIG.council.nodes)) assert.ok(TEXT.council.nodes[id].name && TEXT.council.nodes[id].desc, id);
  for (const { id } of CONFIG.council.branches) assert.ok(TEXT.council.branches[id], id);
  for (const id of Object.keys(CONFIG.campaigns)) assert.ok(TEXT.maps[id].name && TEXT.maps[id].goal && TEXT.maps[id].story, id);
  for (const id of Object.keys(CONFIG.difficulty)) assert.ok(TEXT.difficulty[id].name && TEXT.difficulty[id].desc, id);
  for (const id of Object.keys(CONFIG.castle.unlocks)) assert.ok(TEXT.unlocks[id].name && TEXT.unlocks[id].desc, id);
  assert.equal(TEXT.stages.length, CONFIG.castle.stages.length);
  assert.equal(TEXT.walls.length, CONFIG.castle.walls.length);
  assert.equal(TEXT.compass.length, 8);
  // Every string (functions are called with plain arguments) is whole.
  const walk = (o, path) => {
    if (typeof o === 'function') {
      const tries = [[3, 20, 5, 2], ['wolf', 3], [{ effect: 'income', amount: 3 }], ['Osten', ['Wölfe', 'Oger']], ['Turm', 'build', 2, false], [null, ['Osten', 'Westen'], ['6 Wölfe']],
        [{ source: 'pair', partner: 'palisade', effect: 'range', amount: 35, wall: true, towers: 2, cost: 50, idle: 1, movable: 1 }],
        [[{ source: 'ground', label: 'Hügel', amount: 45 }]], [12, 175, [{ source: 'ground', label: 'Hügel', amount: 45 }]], ['Bogenturm', 2, false, 1]];
      const fn = o; o = undefined;
      for (const args of tries) { try { const out = fn(...args); if (out !== undefined && !/undefined|NaN/.test(JSON.stringify(out))) { o = out; break; } } catch { /* other arguments */ } }
      assert.ok(o !== undefined, `${path} gives no text`);
    }
    if (typeof o === 'string') {
      assert.ok(o.length > 0 && !/undefined|NaN|\[object|Infinity/.test(o), `${path}: ${o}`);
      assert.ok(!/Safari|Browser|Homescreen|Home-Bildschirm|Startbildschirm|Lesezeichen|Webseite|Tab\b/i.test(o), `${path} speaks of the browser`);
      assert.ok(!/\bLP\b|Upgrade|Tutorial|Bergfried/.test(o), `${path} uses a word the game has dropped: ${o}`);
      return;
    }
    if (Array.isArray(o) || (o && typeof o === 'object')) for (const k of Object.keys(o)) if (!(o === TEXT && ['num', 'pct', 'gold', 'list'].includes(k))) walk(o[k], `${path}.${k}`);
  };
  walk(TEXT, 'TEXT');
  const words = (o, path) => { if (typeof o === 'string') assert.ok(!/\s|[A-ZÄÖÜäöüß]/.test(o), `config.js holds a text at ${path}: "${o}"`); else if (o && typeof o === 'object') for (const k of Object.keys(o)) words(o[k], path + '.' + k); };
  words(CONFIG, 'CONFIG');
  // No German sentence hides in the code (a quick net: no umlaut and no „quote“ outside texts.js, comments aside).
  for (const f of readdirSync(here('src/'), { recursive: true })) {
    if (!f.endsWith('.js') || f === 'texts.js') continue;
    const code = file('src/' + f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    assert.ok(!/[äöüÄÖÜß„“]/.test(code), `src/${f} holds German text`);
  }
  assert.ok(!/[äöüÄÖÜß]/.test(file('index.html').replace(/<title>.*<\/title>/, '')), 'index.html holds no sentence');
  assert.ok(!/Safari|Browser|Home/i.test(file('index.html').replace(/apple-mobile-web-app|mobile-web-app/g, '')));
});

test('the texts say the numbers of the game', () => {
  const B = CONFIG.buildings, N = CONFIG.council.nodes, E = CONFIG.enemies;
  assert.ok(TEXT.buildings.house.desc.includes(String(B.house.income)));
  assert.ok(TEXT.buildings.farm.desc.includes(String(CONFIG.synergies.bonuses.house.amount)));
  assert.ok(TEXT.enemies.shieldbearer.desc.includes(pct(1 - E.shieldbearer.arrowDamageFactor)));
  assert.ok(TEXT.council.nodes.tax.desc.includes(String(N.tax.gold)) && TEXT.council.nodes.armory.desc.includes(pct(1 - N.armory.factor)) && TEXT.council.nodes.blessing.desc.includes(String(N.blessing.heal)));
  assert.ok(TEXT.upgrades.house.guild.desc.includes(pct(1 - CONFIG.upgrades.house.guild[0].upgradeFactor)));
  assert.ok(TEXT.lookup.signs.some(([, , what]) => what.includes(String(CONFIG.economy.castleIncome))));
  assert.ok(TEXT.no.squads.includes('fünf') && CONFIG.troops.maxSquads === 5);
  assert.ok(TEXT.maps.short.goal.includes('zwölf') && CONFIG.campaigns.short.nights === 12);
  assert.ok(TEXT.armor(E.king.armor).includes(String(E.king.armor)));
});

test('"So spielst du": at most five cards (goal, building, gold and growth, the night, three tips), short lines; the lists know every thing', () => {
  const cards = TEXT.manualCards;
  assert.deepEqual(cards.map(c => c.id), ['goal', 'touch', 'gold', 'danger', 'tips']);
  for (const card of cards) {
    assert.ok(card.title && card.lines.length >= 2 && card.lines.length <= 3, card.id);
    for (const line of card.lines) assert.ok(line.split(/\s+/).length <= 14, `${card.id}: "${line}"`);
  }
  assert.equal(cards.at(-1).lines.length, 3);
  assert.deepEqual(Object.keys(TEXT.lookup.lists), ['signs', 'buildings', 'keep', 'enemies']);
  for (const [sign, name, what] of TEXT.lookup.signs) assert.ok(sign && name && what.length > 15, name);
  const menu = file('src/ui-menu.js');
  for (const source of ['CONFIG.buildings', 'CONFIG.upgrades', 'CONFIG.castle', 'CONFIG.enemies']) assert.ok(menu.includes(source), 'the lists are built from ' + source);
});

// ------------------------------------------------------------------------------------------- type, colour, motion

const css = file('style.css');

test('type: nothing in style.css is set under 13 px, every size follows the text scale', () => {
  const sizes = [...css.matchAll(/font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]));
  assert.ok(sizes.length > 60);
  assert.ok(Math.min(...sizes) >= 13, `smallest type: ${Math.min(...sizes)} px`);
  for (const m of css.matchAll(/font-size:\s*([^;}]+)/g)) assert.ok(m[1].includes('var(--ts)') || m[1].includes('clamp('), `a size ignores the text scale: ${m[0]}`);
  assert.ok(!/\d(rem|em)\b(?![^;]*letter)/.test(css.replace(/letter-spacing:[^;]+;/g, '').replace(/[\d.]+em\b/g, m => (parseFloat(m) < 0.2 ? '' : m))), 'no rem or em sizes: they would follow the system text size');
  // Signs on the map are drawn at a fixed size on screen.
  assert.match(file('src/render-signs.js'), /const fs = 17 \/ z;/);
  assert.ok(THEME.attackSide.sign.font >= 17);
});

const lum = (hex) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('contrast: every text colour stands at least 4.5 : 1 on the surface it is used on', () => {
  const u = THEME.ui;
  const pairs = [['text', 'panel'], ['muted', 'panel'], ['accentText', 'panel'], ['danger', 'panel'], ['safe', 'panel'], ['text', 'field'], ['muted', 'field'], ['accentText', 'field'],
    ['danger', 'field'], ['safe', 'field'], ['text', 'accent'], ['nightText', 'night'], ['accent', 'night'], ['panel', 'danger'], ['text', 'line'], ['panel', 'safe']];
  for (const [ink, ground] of pairs) assert.ok(contrast(u[ink], u[ground]) >= 4.5, `${ink} on ${ground}: ${contrast(u[ink], u[ground]).toFixed(2)}`);
  for (const { color, ink } of Object.values(THEME.council).filter(v => v?.ink)) { assert.ok(contrast(ink, u.panel) >= 4.5, 'a decided medal is dark with a light sign: ' + ink); assert.ok(color); }
  // On the accent the text is dark: the accent's own ink would be too weak there.
  assert.ok(!/background: var\(--accent\);[^}]*color: var\(--accent-text\)/.test(css), 'accent-text on accent is under 4.5 : 1');
  assert.ok(contrast(THEME.squad.ink, THEME.squad.badge) >= 4.5 && contrast(THEME.accent.previewText, THEME.squad.danger) >= 4.5, 'the red sign of an attack');
  // A thing that waits is dimmed as a whole, never half-readable text on a live button.
  assert.ok(!/\.poor\s*\{[^}]*opacity/.test(css) && !/\.option\.closed\s*\{[^}]*opacity/.test(css));
});

test('nothing flashes fast, and "Bewegung reduzieren" stops what moves by itself', () => {
  for (const m of css.matchAll(/animation:\s*([\w-]+)\s+([\d.]+)s[^;]*infinite/g)) assert.ok(Number(m[2]) >= 1, `${m[1]} repeats every ${m[2]} s`);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{ animation: none !important;/);
  // On the map nothing beats more than three times a second.
  for (const f of readdirSync(here('src/')).filter(f => f.endsWith('.js'))) {
    for (const m of file('src/' + f).matchAll(/Math\.(?:sin|cos)\(\(?(?:now|t|time) \* ([\d.]+)/g)) assert.ok(Number(m[1]) / (2 * Math.PI) <= 3, `src/${f}: ${m[0]}`);
  }
  assert.ok(file('src/main.js').includes("matchMedia('(prefers-reduced-motion: reduce)')") && file('src/render.js').includes('view.calm'), 'the map knows the setting');
});

// ---------------------------------------------------------------------------------------------------- the app

test('safe areas, upright hint, no zoom, no selection, no scrolling of the page', () => {
  const html = file('index.html');
  assert.match(html, /user-scalable=no/); assert.match(html, /viewport-fit=cover/); assert.match(html, /maximum-scale=1/);
  for (const side of ['top', 'right', 'bottom', 'left']) assert.ok(css.includes(`env(safe-area-inset-${side})`), side);
  for (const [box, vars] of [['.hud-bar', ['--safe-t', '--safe-r', '--safe-l']], ['.build-bar', ['--safe-l', '--safe-b']], ['.main-action', ['--safe-r', '--safe-b']], ['.modal', ['--safe-t', '--safe-r', '--safe-b', '--safe-l']], ['.toast', ['--safe-b']], ['.sheet', ['--safe-r', '--safe-t']]]) {
    const rule = css.slice(css.indexOf('\n' + box + ' {'), css.indexOf('}', css.indexOf('\n' + box + ' {')));
    for (const v of vars) assert.ok(rule.includes(v), `${box} keeps ${v} free`);
  }
  assert.match(css, /user-select: none/); assert.match(css, /overscroll-behavior: none/); assert.match(css, /-webkit-touch-callout: none/); assert.match(css, /touch-action: none/);
  assert.match(css, /@media \(orientation: portrait\) \{\s*\.rotate-hint \{/);
  assert.ok(TEXT.rotate.length > 10);
  assert.ok(file('src/engine/input.js').includes("'gesturestart'") && file('src/engine/input.js').includes("'dblclick'"));
});

/** Width, height and colour type of a PNG (2 = RGB without alpha). */
function png(path) { const b = readFileSync(here(path)); return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), type: b[25] }; }

test('app icon: 1024 × 1024, no transparency; the smaller ones match', () => {
  assert.deepEqual(png('icon-1024.png'), { width: 1024, height: 1024, type: 2 });
  assert.deepEqual(png('icon-512.png'), { width: 512, height: 512, type: 2 });
  assert.deepEqual(png('icon-180.png'), { width: 180, height: 180, type: 2 });
  const manifest = JSON.parse(file('manifest.webmanifest'));
  for (const icon of manifest.icons) assert.ok(existsSync(here(icon.src)), icon.src);
  assert.ok(manifest.icons.some(i => i.sizes === '1024x1024'));
});

test('flight mode and no way out: no foreign address, no link, no developer function a player could reach', () => {
  for (const f of ['index.html', 'style.css', 'manifest.webmanifest', ...readdirSync(here('src/'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => 'src/' + f)]) {
    const text = file(f);
    assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(text), f + ' names an address');
    assert.ok(!/<a\s|window\.open|location\.href\s*=|target="_blank"/.test(text), f + ' leads out of the game');
    assert.ok(!/location\.search|location\.hash|URLSearchParams|addEventListener\('key|onkeydown|'FPS|FPS ·|debugOn|setDebug/.test(text), f + ' has a developer door');
    assert.ok(!/<textarea|<input|contenteditable/.test(text), f + ' opens the keyboard');
  }
  const main = file('src/main.js');
  assert.ok(main.includes('window.__game') && main.includes('window.__smoke'), 'the test hooks exist, reachable only from the console');
  assert.equal(GAME.version, JSON.parse(file('meta.json')).version);
});

test('no leftovers: every picture in assets is used and listed, every listed picture exists, nothing waits to be ordered', () => {
  const pictures = readdirSync(here('assets/')).filter(f => f.endsWith('.png'));
  const listed = file('assets/ASSETS.md');
  const code = readdirSync(here('src/')).filter(f => f.endsWith('.js')).map(f => file('src/' + f)).join('\n');
  for (const p of pictures) {
    const name = p.replace('.png', '');
    assert.ok(listed.includes('`' + p + '`'), p + ' is not listed in ASSETS.md (the game would not load it)');
    const stem = name.replace(/-(\d+|v\d+)$/, '');
    assert.ok(code.includes(`'${name}'`) || code.includes(`'${stem}-'`) || code.includes(`'${stem}'`) || new RegExp(`['-]${name.split('-').slice(1).join('-')}'`).test(code), p + ' is used nowhere');
  }
  for (const m of listed.matchAll(/`([\w-]+\.png)`/g)) assert.ok(pictures.includes(m[1]), m[1] + ' is listed but missing');
  for (const f of readdirSync(here('assets/')).filter(f => f.startsWith('requests'))) {
    const open = JSON.parse(file('assets/' + f));
    for (const r of Array.isArray(open) ? open : open.requests ?? []) assert.ok(pictures.includes(r.file ?? r.name + '.png'), `${f} still orders ${r.file ?? r.name}`);
  }
});

test('the council fits the twelve nights: one whole branch can be had before the last night, never two', () => {
  const before = (CONFIG.campaigns.short.nights - 1) * CONFIG.council.pointsPerNight;
  for (const { id, nodes } of CONFIG.council.branches) {
    const cost = nodes.reduce((sum, n) => sum + CONFIG.council.nodes[n].cost, 0);
    assert.ok(cost <= before, `${id}: ${cost} points, the campaign brings ${before}`);
    assert.ok(cost * 2 > before);
    nodes.forEach((n, i) => { if (i) { assert.equal(CONFIG.council.nodes[n].requires, nodes[i - 1]); assert.ok(CONFIG.council.nodes[n].cost > CONFIG.council.nodes[nodes[i - 1]].cost); } });
  }
});

test('closing the app in the middle of a night: the saved game goes on exactly as it would have', () => {
  const live = createState(4, 'normal', 'ford');
  for (let n = 0; n < 3; n++) { goodBot.day(live); runNight(live); }
  goodBot.day(live);
  ok(live, { type: 'startNight' });
  for (let i = 0; i < 260; i++) step(live, DT);
  assert.equal(live.phase, 'night');
  assert.ok(live.enemies.length > 0, 'the fight is on');
  const saved = deserialize(serialize(live));
  assert.deepEqual(saved, JSON.parse(serialize(live)));
  for (const s of [live, saved]) for (let i = 0; i < 20000 && s.phase === 'night'; i++) step(s, DT);
  assert.deepEqual([saved.phase, saved.night, saved.gold, saved.stats, saved.castle.hp], [live.phase, live.night, live.gold, live.stats, live.castle.hp]);
});
