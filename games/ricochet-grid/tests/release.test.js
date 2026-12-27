// Release check (docs/RELEASE_CHECK.md): what can be proven without a browser. Numbers on the screen are the numbers
// the sim uses, saves survive, the texts are whole, nothing is too small, too pale or too fast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { TEXT, num, pct } from '../src/texts.js';
import { createState, addUnit, slotCount, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { beginWave, step, toShop } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { hitCore } from '../src/sim/core.js';
import { values, value, recalc, interestPer, interestCap } from '../src/sim/mods.js';
import { powerOf, priceOf, sellValue, rerollCost, canBuy, owned } from '../src/sim/shop.js';
import { secondsLeft } from '../src/sim/waves.js';
import { advise } from '../src/sim/advice.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { createSaver } from '../src/engine/save.js';
import { createLoop } from '../src/engine/loop.js';
import { seedRng, random } from '../src/engine/rng.js';
import { playRun, goodShop, runner } from './bots.js';

const file = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const shop = (light = 99, wave = 3, seed = 1, opts) => { const s = createState(seed, opts); s.wave = wave; s.light = light; toShop(s); return s; };

// ---- 5. Stability and saves ------------------------------------------------------------------------------------

/** Every number in the state is a real one. */
function sound(o, path = 'state') {
  if (typeof o === 'number') { assert.ok(Number.isFinite(o), `${path} is ${o}`); return; }
  if (!o || typeof o !== 'object' || ArrayBuffer.isView(o)) return;
  for (const k of Object.keys(o)) sound(o[k], `${path}.${k}`);
}

test('fuzz: 2,000 random actions on random targets never break a run (no error, no negative light, no NaN, the save still loads)', () => {
  for (const seed of [11, 12, 13]) {
    const own = { rng: seedRng(seed) }, r = () => random(own), pickOf = (list) => list[Math.floor(r() * list.length)];
    let s = createState(seed, { core: pickOf(Object.keys(CONFIG.cores)), danger: Math.floor(r() * 6), intro: r() < 0.3 });
    const odd = [NaN, Infinity, -1, 99, 1e9, 0.5, undefined, null, 'x'];
    for (let n = 0; n < 2000; n++) {
      const any = () => (r() < 0.2 ? pickOf(odd) : Math.floor(r() * 8));
      const action = pickOf([
        { type: 'buy', i: any() }, { type: 'buy', i: any() }, { type: 'sell', id: any() }, { type: 'reroll' }, { type: 'startWave' },
        { type: 'move', x: r() < 0.1 ? pickOf(odd) : r() * 4 - 2, y: r() < 0.1 ? pickOf(odd) : r() * 4 - 2 }, { type: 'endless' }, { type: 'nonsense' }, {},
      ]);
      applyAction(s, action);
      if (r() < 0.3) s.light += Math.floor(r() * 40); // a player who gathers
      for (let k = Math.floor(r() * 240); k > 0 && s.phase === 'wave'; k--) { if (r() < 0.02) s.core.hp = s.core.maxHp; step(s); }
      assert.ok(s.light >= 0 && Number.isInteger(s.light), `light ${s.light}`);
      assert.ok(s.core.hp >= 0 && s.core.hp <= s.core.maxHp && s.core.maxHp >= CONFIG.values.hp.min);
      assert.ok(s.units.length >= 1 && s.units.length <= slotCount(s));
      for (const u of s.units) assert.ok(u.tier >= 1 && u.tier <= CONFIG.tier.max);
      if (n % 50 === 0) { sound(s); const v = values(s); for (const k of Object.keys(v)) assert.ok(Number.isFinite(v[k])); }
      if (s.phase === 'shop' && n % 20 === 0) s = deserialize(serialize(s)); // closing the app at any point of the shop
      if (s.phase === 'lost') s = createState(seed + n, { core: pickOf(Object.keys(CONFIG.cores)) });
      if (s.phase === 'won') { assert.ok(deserialize(serialize(s))); if (r() < 0.5) s = createState(seed + n); }
    }
  }
});

/** A Storage for tests. */
function fakeStorage(init = {}) {
  const map = new Map(Object.entries(init));
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), map };
}

test('saves of v0.16, v0.17, v0.18 and v0.19 load: same shop, same units, same light, and the run plays on', () => {
  for (const [name, version] of [['save-v0.16.json', 10], ['save-v0.17.json', 11], ['save-v0.18.json', 12], ['save-v0.19.json', 13]]) loads(name, version);
});
function loads(name, version) {
  const raw = file(`tests/fixtures/${name}`), old = JSON.parse(raw);
  assert.equal(old.saveVersion, version);
  const s = deserialize(raw);
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.deepEqual([s.phase, s.wave, s.light, s.kind, s.intro], ['shop', old.wave, old.light, old.kind, !!old.intro]);
  if (version < 12) for (const u of s.units) assert.equal(u.dealt, 0, 'no damage is known from the wave before');
  else assert.deepEqual(s.units.map(u => u.dealt), old.units.map(u => u.dealt));
  if (version < 13) assert.deepEqual([s.last.swept, s.last.boss, s.last.bosses, s.last.down], [0, '', 0, 0], 'a wave from before knows no swept light and no boss');
  else assert.equal(s.last.swept, old.last.swept);
  assert.deepEqual(s.units.map(u => [u.type, u.tier]), old.units.map(u => [u.type, u.tier]));
  assert.deepEqual(s.items, old.items); assert.deepEqual(s.shop.offers, old.shop.offers);
  assert.deepEqual(s.last.by, old.last.by || {});
  assert.ok(applyAction(s, { type: 'startWave' }));
  const hands = runner();
  while (s.phase === 'wave') { hands(s); s.core.hp = s.core.maxHp; step(s); }
  assert.equal(s.phase, 'shop'); assert.equal(s.wave, old.wave + 1);
  sound(s);
}

test('broken save: the backup loads; both broken: a new run instead of an error; broken twice in a row: the run is dropped', () => {
  const a = shop(40, 4), key = 'rg:save', backup = 'rg:save-backup';
  const st = fakeStorage(), saver = createSaver('rg', () => st);
  assert.equal(saver.load(), null, 'nothing stored: a new run');
  saver.save(a); applyAction(a, { type: 'reroll' }); saver.save(a);
  assert.ok(st.getItem(backup), 'the save before the last one is the backup');
  assert.equal(saver.load().shop.rerolls, 1);
  for (const junk of ['', '{', 'null', '[]', '{"saveVersion":11}', serialize(a).slice(0, 300), serialize(a).replace('"runner"', '"dragon"'), serialize(a).replace(/"light":\d+/, '"light":null')]) {
    st.setItem(key, junk);
    const back = saver.load();
    assert.ok(back && back.shop.rerolls === 0, `the backup loads when the save is ${JSON.stringify(junk).slice(0, 30)}`);
    st.setItem(backup, junk);
    assert.equal(saver.load(), null, 'both broken: no save – the title offers a new run');
    st.setItem(backup, serialize(shop(40, 4)));
  }
  // A save that loads but breaks the game: the error screen keeps it once, the second time in a row it goes.
  saver.save(a);
  assert.equal(saver.crashed(), false); assert.ok(saver.load());
  saver.healthy();
  assert.equal(saver.crashed(), false, 'a finished wave in between: all is well again');
  assert.equal(saver.crashed(), true); assert.equal(saver.load(), null, 'the run is dropped, nobody is stuck');
  assert.equal(saver.crashed(), false, 'and the count starts anew');
  // No storage at all (private mode): the game runs without saving.
  const none = createSaver('rg', () => { throw new Error('denied'); });
  assert.equal(none.save(a), false); assert.equal(none.load(), null); assert.equal(none.crashed(), false);
  assert.ok(none.loadMeta().runs === 0);
});

test('coming back from the background: no jump in time – a paused game takes no step, a running one at most a fifth of a second', () => {
  let cb = null, steps = 0, speed = 1;
  const raf = globalThis.requestAnimationFrame, caf = globalThis.cancelAnimationFrame, perf = globalThis.performance;
  let now = 0;
  globalThis.requestAnimationFrame = (f) => { cb = f; return 1; }; globalThis.cancelAnimationFrame = () => {};
  Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });
  try {
    const loop = createLoop({ tickRate: 60, update: () => { steps++; }, render: () => {}, getSpeed: () => speed });
    loop.start();
    now = 16; cb(now); now = 33; cb(now);
    steps = 0; now += 30 * 60 * 1000; cb(now); // half an hour in the background
    assert.ok(steps <= 12, `${steps} steps after half an hour away`);
    speed = 0; steps = 0; now += 60 * 1000; cb(now); now += 16; cb(now);
    assert.equal(steps, 0, 'paused: nothing moves');
    loop.stop();
  } finally {
    globalThis.requestAnimationFrame = raf; globalThis.cancelAnimationFrame = caf;
    Object.defineProperty(globalThis, 'performance', { value: perf, configurable: true });
  }
});

// ---- 2. Numbers ------------------------------------------------------------------------------------------------

test('card: the damage it names is the damage one hit does – every unit, every star, with items and cores', () => {
  for (const core of ['prisma', 'pendel', 'spiegel', 'bank']) for (const items of [[], ['force', 'glass', 'sprint'], ['lens', 'force', 'force']]) {
    const s = shop(99, 3, 1, { core });
    s.items = items; recalc(s);
    for (const type of Object.keys(CONFIG.units)) for (let tier = 1; tier <= CONFIG.tier.max; tier++) {
      const def = CONFIG.units[type], shown = powerOf(s, type, tier);
      if (def.slow) { assert.equal(shown, `${Math.round(def.slow[tier - 1] * 100)} %`); continue; }
      s.units = []; for (let k = 0; k < tier; k++) addUnit(s, type); recalc(s);
      const u = s.units[0], base = def.ram || def.shot || def.burn || def.pulse || def.cut;
      assert.equal(shown, Math.round(base * u.power), `${core} ${items} ${type} ★${tier}`);
    }
  }
  // And one hit really takes that much: an orbiter ★★ with +15 % rams a brute once.
  const s = shop(); s.items = ['force']; s.units = []; addUnit(s, 'orbiter'); addUnit(s, 'orbiter'); recalc(s);
  const shown = powerOf(s, 'orbiter', 2);
  beginWave(s); s.rt.spawns = [];
  const e = spawnAt(s, 'brute', s.units[0].x, s.units[0].y); e.speed = 0; e.hp = e.maxHp = 1e6;
  step(s);
  assert.equal(Math.round(e.maxHp - e.hp), shown);
});

test('card: before → after is exactly what the buy gives – one more star for every unit; price paid = price shown', () => {
  for (const type of Object.keys(CONFIG.units)) {
    const s = shop(999); s.units = []; addUnit(s, type); recalc(s);
    for (let tier = 1; tier < CONFIG.tier.max; tier++) {
      const before = powerOf(s, type, tier), after = powerOf(s, type, tier + 1), price = priceOf(s, type), light = s.light;
      s.shop.offers = [{ kind: 'unit', type, price, sold: false }];
      assert.ok(applyAction(s, { type: 'buy', i: 0 }));
      assert.equal(owned(s, type).tier, tier + 1);
      assert.equal(powerOf(s, type, owned(s, type).tier), after, `${type}: ${before} → ${after}`);
      assert.equal(s.light, light - price, 'the price on the card is what is taken');
    }
  }
});

test('the band of the HUD: the core never runs higher than its upper bound, wherever the finger pulls', () => {
  const s = createState(2); beginWave(s); s.rt.spawns = [];
  applyAction(s, { type: 'move', x: 0.3, y: -1 });
  for (let i = 0; i < 600; i++) { s.core.hp = s.core.maxHp; step(s); }
  assert.equal(s.rt.me.y, CONFIG.core.top);
  assert.ok(CONFIG.core.top > CONFIG.core.edge);
});

test('the six values are the numbers the sim uses – also at their floors (a glass cannon never shows −5 life)', () => {
  const s = shop();
  s.items = ['glass', 'glass', 'glass', 'glass', 'glass', 'glass', 'glass', 'glass', 'lead', 'lead', 'lead', 'lead', 'lead', 'lead', 'lead', 'lead', 'lead', 'plate', 'rush', 'rush', 'boots', 'magnet'];
  recalc(s);
  const v = values(s), m = s.rt.m;
  assert.equal(v.hp, s.core.maxHp); assert.equal(v.hp, CONFIG.values.hp.min, 'life stops at its floor, and the list says so');
  assert.equal(v.move, Math.round(CONFIG.values.move.min * 100), 'so does the own speed');
  assert.equal(v.armor, value(m, 'armor'));
  // Life: what the list says is what a wave starts with. Armour: its number comes off every hit.
  beginWave(s); assert.equal(s.core.hp, v.hp);
  const plain = shop(); beginWave(plain); hitCore(plain, 40, 'runner', 0, 0);
  const armed = shop(); armed.items = ['plate', 'plate']; recalc(armed); beginWave(armed); hitCore(armed, 40, 'runner', 0, 0);
  assert.equal(plain.last.damage - armed.last.damage, values(armed).armor);
  // Own speed: +8 % on the list is 8 % more way.
  const way = (st) => { beginWave(st); st.rt.spawns = []; st.units = []; applyAction(st, { type: 'move', x: 1, y: 0 }); for (let i = 0; i < 20; i++) step(st); return st.rt.me.vx; };
  const fast = shop(); fast.items = ['boots']; recalc(fast);
  assert.ok(Math.abs(way(fast) / way(shop()) - (1 + values(fast).move / 100)) < 1e-9);
  // Unit speed and damage: the share on the list is the share on the unit.
  const strong = shop(); strong.items = ['force', 'spring']; recalc(strong);
  const base = shop();
  assert.ok(Math.abs(strong.units[0].power / base.units[0].power - (1 + values(strong).dmg / 100)) < 1e-9);
  assert.ok(Math.abs(strong.units[0].spd / base.units[0].spd - (1 + values(strong).speed / 100)) < 1e-9);
  // Never a broken number in the list, whatever is bought.
  for (const id of Object.keys(CONFIG.items)) { const t = shop(); t.items = Array(30).fill(id); recalc(t); const x = values(t); for (const k of Object.keys(x)) assert.ok(Number.isFinite(x[k]) && !Object.is(x[k], -0), `${id} ${k}`); }
});

test('damage of the last wave: every unit counts the life it really took – the sum is what the enemies lost; a new wave starts at zero', () => {
  const s = createState(3); s.wave = 4; s.light = 0; toShop(s);
  for (const t of ['orbiter', 'gunner', 'tracer', 'pulsar', 'weaver']) addUnit(s, t);
  recalc(s); beginWave(s);
  const hands = runner();
  let lost = 0; // wave 4 has no enemy that splits, so a place in the pool is never refilled within a tick
  for (let i = 0; i < 900 && s.phase === 'wave'; i++) {
    const before = new Map(); for (const e of s.rt.enemies) if (e.alive) before.set(e, e.hp);
    hands(s); s.core.hp = s.core.maxHp; step(s);
    for (const [e, hp] of before) lost += hp - (e.alive ? e.hp : 0); // a fallen enemy lost all it had
  }
  const dealt = s.units.reduce((a, u) => a + u.dealt, 0);
  assert.ok(dealt > 50, `the units fought (${dealt})`);
  assert.ok(Math.abs(dealt - lost) < 1e-6, `dealt ${dealt}, lost ${lost}`);
  for (const u of s.units) assert.ok(u.dealt >= 0 && Number.isFinite(u.dealt));
  assert.ok(s.units.filter(u => u.dealt > 0).length >= 3, 'several units have their share');
  // One blow never counts more than the enemy had; the next wave starts at zero.
  const t = createState(1); beginWave(t); t.rt.spawns = [];
  const e = spawnAt(t, 'runner', t.units[0].x, t.units[0].y); e.speed = 0; e.hp = 2;
  step(t);
  assert.equal(t.units[0].dealt, 2, 'a blow of 11 on an enemy with 2 life counts 2');
  t.phase = 'shop'; beginWave(t); assert.equal(t.units[0].dealt, 0);
});

test('shop: selling pays the shown amount, new cards cost the shown amount, interest is what the header says', () => {
  const s = shop(60);
  s.shop.offers = [{ kind: 'unit', type: 'pulsar', price: 15, sold: false }]; applyAction(s, { type: 'buy', i: 0 });
  const u = s.units[1], pays = sellValue(u), l = s.light;
  applyAction(s, { type: 'sell', id: u.id }); assert.equal(s.light, l + pays);
  const cost = rerollCost(s), l2 = s.light; applyAction(s, { type: 'reroll' }); assert.equal(s.light, l2 - cost);
  // A buy the player cannot pay changes nothing.
  s.light = 3; const snap = serialize(s);
  for (let i = 0; i < 4; i++) if (!canBuy(s, i)) applyAction(s, { type: 'buy', i });
  assert.equal(serialize(s), snap);
  const w = shop(37); beginWave(w); w.rt.spawns = []; w.rt.waveTick = w.rt.endTick - 1; step(w);
  assert.equal(w.light, 37 + w.last.interest); assert.equal(w.last.interest, Math.min(CONFIG.economy.interestCap, Math.floor(37 / CONFIG.economy.interestPer)));
  // What the texts say about interest is what the sim pays – also for the Bankhaus.
  const b = createState(1, { core: 'bank' });
  assert.ok(TEXT.cores.bank.plus.includes(`1 je ${interestPer(b)} Licht, bis ${interestCap(b)}`));
  assert.equal(TEXT.interestOf(3, interestPer(w), interestCap(w)), '+3 Zinsen (1 je 10 Licht)', 'the rule stands where the number stands');
  assert.equal(TEXT.interestOf(5, interestPer(w), interestCap(w)), '+5 Zinsen (1 je 10 Licht, höchstens 5)');
  assert.ok(file('src/ui.js').includes('TEXT.interestOf(last.interest, interestPer(state), interestCap(state))'));
  assert.ok(TEXT.cards[4].lines[2].includes(`Je ${interestPer(w)}`) && TEXT.cards[4].lines[2].includes(`höchstens ${interestCap(w)}`));
});

test('HUD and end sheet: the clock counts whole seconds to zero; light, kills and the fallen wave are the run', () => {
  const s = createState(4); beginWave(s);
  assert.equal(secondsLeft(s), CONFIG.waveTable[0].len);
  s.rt.waveTick = s.rt.endTick - 1; assert.equal(secondsLeft(s), 1);
  const r = playRun(7, goodShop(), runner()), st = r.state;
  assert.ok(st.stats.kills > 0 && st.stats.collected > 0);
  // Everything the player ever had came from gathering, interest and selling; nothing appears from nowhere.
  let alive = 0; for (const e of st.rt.enemies) if (e.alive) alive++;
  assert.equal(alive, st.rt.alive);
  const t = createState(4); beginWave(t); t.rt.spawns = []; t.units = [];
  for (const [x, hp] of [[100, 1], [200, 1], [300, 5]]) { const e = spawnAt(t, 'runner', x, 100); e.speed = 0; e.hp = hp; }
  for (const e of t.rt.enemies) if (e.alive && e.hp === 1) { e.hp = 0; }
  assert.equal(t.stats.kills, 0, 'only a blow counts a kill');
});

test('lost run: the sheet names who took the most life in the last wave and gives one concrete piece of advice', () => {
  const s = createState(1); s.wave = 6; s.light = 4; toShop(s); beginWave(s);
  hitCore(s, 30, 'charger', 0, 0); s.rt.me.safe = 0; hitCore(s, 10, 'runner', 0, 0);
  let a = advise(s);
  assert.deepEqual([a.worst, a.dmg, a.tip], ['charger', s.last.by.charger, 'units'], 'one unit in wave 6: buy units');
  addUnit(s, 'orbiter'); addUnit(s, 'gunner'); s.light = 40; s.last.collected = 10;
  a = advise(s); assert.deepEqual([a.tip, a.spare], ['light', 30], 'light that lay unspent before the wave');
  s.light = 12; a = advise(s); assert.equal(a.tip, 'enemy');
  s.light = 30; s.wave = 18; assert.equal(advise(s).tip, 'enemy', '20 light buys no card in wave 18: no advice to spend it');
  s.light = 45; assert.equal(advise(s).tip, 'light'); s.wave = 6;
  for (const t of Object.keys(CONFIG.enemies)) assert.ok(TEXT.enemies[t].tip.length > 8, `advice against ${t}`);
  assert.ok(TEXT.adviceUnits(1).includes('1 Einheit:') && TEXT.adviceUnits(2).includes('2 Einheiten') && TEXT.adviceLight(1250).includes('1.250'));
  // The last wave only: an earlier wave is forgiven (every wave starts whole).
  const t = createState(1); beginWave(t); hitCore(t, 50, 'brute', 0, 0); t.phase = 'shop'; beginWave(t); hitCore(t, 5, 'swarm', 0, 0);
  assert.equal(advise(t).worst, 'swarm');
});

test('German numbers: 1.250 · 3,5 · −15 · never NaN, undefined or −0', () => {
  assert.equal(num(1250), '1.250'); assert.equal(num(3.5), '3,5'); assert.equal(num(-15), '−15'); assert.equal(num(-0), '0'); assert.equal(num(undefined), '0');
  assert.equal(pct(0.15), '+15\u00a0%'); assert.equal(pct(-0.08), '−8\u00a0%');
});

// ---- 8. Texts --------------------------------------------------------------------------------------------------

test('all words live in texts.js: every thing has its name, config.js holds none, no text is broken', () => {
  for (const id of Object.keys(CONFIG.units)) assert.ok(TEXT.units[id].name && TEXT.units[id].what, id);
  for (const id of Object.keys(CONFIG.items)) assert.ok(TEXT.items[id], id);
  for (const id of Object.keys(CONFIG.enemies)) assert.ok(TEXT.enemies[id].name && TEXT.enemies[id].what && TEXT.enemies[id].tip, id);
  for (const id of Object.keys(CONFIG.values)) assert.ok(TEXT.values[id].name && TEXT.values[id].what, id);
  for (const id of Object.keys(CONFIG.cores)) assert.ok(TEXT.cores[id].plus, id);
  for (const id of Object.keys(CONFIG.feats)) assert.ok(TEXT.feats[id], id);
  assert.equal(TEXT.dangers.length, CONFIG.danger.levels);
  for (const id of CONFIG.tips.keys) assert.ok(TEXT.tips[id], id);
  // Every string (functions are called with plain arguments) is whole.
  const walk = (o, path) => {
    if (typeof o === 'function') o = o(3, 20);
    if (typeof o === 'string') { assert.ok(o.length > 0 && !/undefined|NaN|null|\[object|Infinity/.test(o), `${path}: ${o}`); assert.ok(!/Safari|Browser|Homescreen|Home-Bildschirm|Startbildschirm/i.test(o), `${path} speaks of the browser`); return; }
    for (const k of Object.keys(o)) walk(o[k], `${path}.${k}`);
  };
  walk(TEXT, 'TEXT');
  const words = (o) => { if (typeof o === 'string') assert.ok(!/\s|[A-ZÄÖÜäöüß]/.test(o), `config.js holds a text: "${o}"`); else if (o && typeof o === 'object') for (const k of Object.keys(o)) words(o[k]); };
  words(CONFIG);
  // No German sentence hides in the code (a quick net: no umlaut outside texts.js).
  for (const f of readdirSync(new URL('../src/', import.meta.url), { recursive: true })) if (f.endsWith('.js') && f !== 'texts.js') assert.ok(!/[äöüÄÖÜß]/.test(file(`src/${f}`)), `src/${f} holds German text`);
});

test('lines of a running wave are short enough for their room in the band of the numbers (two lines at the smallest size)', () => {
  const T = TEXT.tips, G = TEXT.guide, names = Object.keys(CONFIG.units).map(t => TEXT.units[t].name);
  const lines = [T.refill, T.safe, T.hit, T.fade, G.stop, G.cross, G.dodge, G.light, G.lightAgain, G.clock, G.life,
    ...Object.keys(CONFIG.enemies).filter(t => !CONFIG.enemies[t].boss).map(t => T.foe(TEXT.enemies[t].name, TEXT.enemies[t].tip)),
    ...Object.keys(CONFIG.enemies).filter(t => CONFIG.enemies[t].boss).map(t => T.boss(TEXT.enemies[t].name)), ...names.map(n => G.unit(n))];
  for (const l of lines) { assert.equal(typeof l, 'string'); assert.ok(l.length <= 72, `${l.length} signs: ${l}`); }
  for (const t of Object.keys(CONFIG.enemies).filter(t => CONFIG.enemies[t].boss)) assert.ok(/Halte durch/.test(T.boss(TEXT.enemies[t].name)) && /Besiegst du ihn/.test(T.boss(TEXT.enemies[t].name)), 'a boss wave says what counts');
  assert.ok(/[Bb]lass/.test(T.fade) && /Wellenende/.test(T.fade), 'pale light runs out, and what lies at the end is yours: said once, while it can be seen');
});

test('what the shop says about the wave before: swept light, the boss – and armour says what it does to a hit, also below zero', () => {
  assert.equal(TEXT.swept(9), 'davon lag am Ende noch da: 9');
  assert.ok(TEXT.bossDown('Rammbock', CONFIG.enemies.ram.light).includes(`${CONFIG.enemies.ram.light} Licht`)); assert.ok(TEXT.bossLeft('Rammbock').includes('nicht besiegt'));
  assert.ok(TEXT.bossRule('Rammbock', 30).includes('30 Licht') && TEXT.bossRule('Rammbock', 30).includes('endet die Welle sofort'));
  assert.equal(TEXT.armorHit(-1), 'Treffer +1'); assert.equal(TEXT.armorHit(3), 'Treffer −3');
  // The sim does what the card says: one armour less than none makes every hit one dearer.
  const hit = (items) => { const s = shop(); s.items = items; recalc(s); beginWave(s); hitCore(s, 20, 'runner', 0, 0); return s.last.damage; };
  assert.equal(hit(['rush']) - hit([]), 1); assert.equal(hit([]) - hit(['lead']), 3);
  assert.ok(file('src/ui.js').includes('TEXT.armorHit(v)') && file('src/ui.js').includes('TEXT.swept(last.swept)') && file('src/ui.js').includes('TEXT.bossLeft('));
  assert.ok(TEXT.ask.intro.sub.includes('verloren') && TEXT.ends, 'the menu says which buttons end the run, and the question says it again');
});

test('the picture: light lies still and shrinks before it goes out, a big light shows its number, bolts are dots with a tail, no bar of a boss lies on the field', () => {
  const r = file('src/render.js');
  assert.ok(!/bossBar/.test(r) && !('bossBar' in CONFIG.look), 'the life of a boss is the arc around it');
  assert.ok(/s\.val >= LOOK\.worth/.test(r) && CONFIG.look.worth <= CONFIG.enemies.brute.light, 'a Brocken, an Elite and a boss drop light that shows its number');
  assert.ok(/BOLT_TAIL/.test(r) && !/sprites\.bolt[^\n]*Math\.sin/.test(r), 'a bolt is a steady dot with a tail');
  assert.ok(!/shards[\s\S]{0,400}Math\.sin\(time/.test(r.slice(r.indexOf('Light lies still'), r.indexOf('drawUnits(state, fx, alpha, time)'))), 'light does not pulse');
  assert.ok(/ctx\.clip\(\)/.test(r) && /top: TOP/.test(r), 'the field is drawn below the band of the numbers only');
  assert.ok(!/S\.near/.test(r), 'no ring around the core that nobody explains');
  assert.ok(TEXT.signs.arc && TEXT.signs.bolt && /Kreis/.test(TEXT.values.collect.what), 'every sign of the field is in the lookup: the arc of life, the bolt, the dashed circle');
});

test('"So spielst du": at most five cards (goal, steering, light and shop, dangers, three tips), short lines, numbers from config.js', () => {
  assert.deepEqual(TEXT.cards.map(c => c.id), ['goal', 'move', 'shop', 'danger', 'tips']);
  for (const c of TEXT.cards) { assert.ok(c.lines.length <= 3); for (const l of c.lines) assert.ok(l.split(' ').length <= 14, l); }
  assert.equal(TEXT.cards[4].lines.length, 3);
  assert.ok(TEXT.cards[0].lines[0].includes(String(CONFIG.waves)) && TEXT.cards[0].lines[0].includes('20 bis 60'));
  assert.ok(TEXT.cards[0].lines[1].includes('10 und 20'));
  assert.ok(TEXT.cards[2].lines[1].includes(String(CONFIG.economy.fade)));
  assert.ok(TEXT.cards[1].lines[2].includes('allein'), 'units fight alone: the card of the steering says so');
  assert.ok(TEXT.cards[3].lines[1].includes('0,7'));
});

// ---- 3. and 8. Picture ------------------------------------------------------------------------------------------

const lum = (hex) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('contrast: every text colour stands at least 4.5 : 1 on glass and on a chosen card; style.css mirrors theme.js', () => {
  const grounds = [THEME.void, THEME.void2, '#0e1e30'], inks = { ink: THEME.ink, inkDim: THEME.inkDim, ion: THEME.ion, ionHot: THEME.ionHot, volt: THEME.volt, ember: THEME.ember, rose: THEME.rose, ...THEME.unit };
  for (const g of grounds) for (const k of Object.keys(inks)) if (k !== 'rose' || g !== grounds[2]) assert.ok(contrast(inks[k], g) >= 4.5, // rose never stands on a card
    `${k} on ${g}: ${contrast(inks[k], g).toFixed(2)}`);
  assert.ok(contrast(THEME.void, THEME.ionHot) >= 4.5, 'dark text on the main button');
  const css = file('style.css');
  for (const [k, v] of Object.entries({ '--void': THEME.void, '--void-2': THEME.void2, '--ion': THEME.ion, '--ion-hot': THEME.ionHot, '--ember': THEME.ember, '--rose': THEME.rose, '--volt': THEME.volt, '--ink': THEME.ink, '--ink-dim': THEME.inkDim })) assert.ok(css.includes(`${k}: ${v}`), `${k} differs`);
  for (const t of Object.keys(THEME.unit)) assert.ok(css.includes(`--u-${t}: ${THEME.unit[t]}`));
  assert.ok(!/opacity: \.[0-6]\d*;[^}]*}\s*$/m.test(css.split('\n').filter(l => /^(s|\.value s|\.fact s) /.test(l)).join('\n')), 'old values are not dimmed by opacity');
});

test('type: nothing in style.css is set under 13 px', () => {
  const css = file('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/font-size:\s*([\d.]+)px/g)) assert.ok(+m[1] >= 13, `font-size ${m[1]}px`);
  for (const m of css.matchAll(/font:\s*[^;]*?([\d.]+)px/g)) assert.ok(+m[1] >= 13, `font ${m[1]}px`);
  assert.ok(/html, body \{[^}]*font-size: 15px/.test(css), 'running text is 15 px');
});

test('nothing flashes fast: no light on the field beats more than 3 times a second, no endless CSS animation under a second', () => {
  const src = file('src/render.js');
  for (const m of src.matchAll(/Math\.(?:sin|cos)\(time \* ([\d.]+)/g)) assert.ok(+m[1] / (2 * Math.PI) <= 3, `time * ${m[1]} = ${(+m[1] / (2 * Math.PI)).toFixed(1)} Hz`);
  assert.ok(!/% 8 < 3/.test(src));
  const css = file('style.css');
  for (const m of css.matchAll(/animation: [\w-]+ ([\d.]+)(m?s)[^;]*infinite/g)) assert.ok(+m[1] * (m[2] === 'ms' ? 0.001 : 1) >= 1, m[0]);
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)') && /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/.test(file('src/main.js')));
});

test('safe areas, upright hint, no zoom, no selection, no scrolling of the page', () => {
  const css = file('style.css'), html = file('index.html');
  for (const side of ['top', 'right', 'bottom', 'left']) assert.ok(css.includes(`env(safe-area-inset-${side}`), side);
  assert.ok(/#ui \{[^}]*top: var\(--sa-t\); right: var\(--sa-r\); bottom: var\(--sa-b\); left: var\(--sa-l\)/.test(css));
  assert.ok(html.includes('viewport-fit=cover') && html.includes('user-scalable=no'));
  assert.ok(/@media \(orientation: portrait\) \{ \.rotate-hint \{ display: flex/.test(css) && html.includes('rotate-hint'));
  assert.ok(css.includes('user-select: none') && css.includes('touch-action: none') && css.includes('overflow: hidden') && css.includes('overscroll-behavior: none'));
  assert.ok(!/https?:\/\//.test(html + css.replace(/\/\*[\s\S]*?\*\//g, '')), 'no address outside the app');
});

test('app icon: 1024 × 1024, no transparency', () => {
  const png = readFileSync(new URL('../icon-1024.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), 1024); assert.equal(png.readUInt32BE(20), 1024);
  assert.equal(png[25], 2, 'colour type 2 = RGB without an alpha channel');
});
