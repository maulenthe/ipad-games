// The guided first run (docs/RELEASE_CHECK.md "Tutorial"): steps in order, one sentence each, the wave waits for the
// finger, a step shows itself again after 8 seconds, the run forgives. The DOM side is checked in the smoke test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';
import { createGuide } from '../src/guide.js';
import { createState } from '../src/sim/state.js';
import { beginWave, step } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { hitCore } from '../src/sim/core.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { canBuy } from '../src/sim/shop.js';
import { playRun, noShop, stand } from './bots.js';

const SEE = { phase: 'wave', wave: 1, pulling: false, kills: 0, lying: 0, collected: 0, left: 20, marks: false, offer: -1, afford: true, bought: false, canBuy: true };
const pass = (g, see, seconds) => { for (let t = 0; t < seconds; t += 0.1) g.update(0.1, see); };

test('order: goal, first move, what it does, light, clock – then buying, then danger and how the run ends', () => {
  assert.deepEqual(CONFIG.guide.steps.map(s => s.id), ['goal', 'move', 'foe', 'light', 'clock', 'pick', 'buy', 'go', 'cross', 'life']);
  const s = createState(1, { intro: true }), g = createGuide(), see = { ...SEE };
  g.begin(s);
  assert.equal(g.id(), 'goal'); assert.ok(g.hold(), 'the wave stands still');
  pass(g, see, 3); assert.equal(g.id(), 'move'); assert.ok(g.hold());
  see.pulling = true; g.update(0.1, see); assert.equal(g.id(), 'foe'); assert.ok(!g.hold(), 'the finger has pulled: the wave runs');
  see.kills = 1; see.lying = 1; g.update(0.1, see); assert.equal(g.id(), 'light');
  see.collected = 3; g.update(0.1, see); assert.equal(g.id(), '', 'a breath without words');
  see.left = 6; g.update(0.1, see); assert.equal(g.id(), 'clock');
  Object.assign(see, { phase: 'shop', wave: 2 }); g.update(0.1, see); assert.equal(g.id(), 'pick');
  see.offer = 1; see.afford = false; g.update(0.1, see); assert.equal(g.id(), 'pick', 'a card that is too dear: pick another one');
  see.offer = 0; see.afford = true; g.update(0.1, see); assert.equal(g.id(), 'buy');
  see.offer = -1; g.update(0.1, see); assert.equal(g.id(), 'pick', 'the card was put back');
  see.offer = 2; g.update(0.1, see); see.bought = true; see.offer = -1; g.update(0.1, see); assert.equal(g.id(), 'go');
  Object.assign(see, { phase: 'wave', left: 20 }); g.update(0.1, see); assert.equal(g.id(), '');
  see.marks = true; g.update(0.1, see); assert.equal(g.id(), 'cross');
  pass(g, see, 5.2); assert.equal(g.id(), 'life');
  pass(g, see, 6.2); assert.ok(g.done && !g.on, 'the guide is through');
});

test('8 seconds without the wanted move: the step shows itself again, bolder; steps that only inform do not nag', () => {
  const g = createGuide(), see = { ...SEE };
  g.begin(createState(1, { intro: true }));
  pass(g, see, 2.7); assert.equal(g.id(), 'move');
  pass(g, see, CONFIG.guide.nudge - 0.5); assert.ok(!g.bold);
  pass(g, see, 1); assert.ok(g.bold);
  see.pulling = true; g.update(0.1, see); assert.ok(!g.bold, 'a new step starts quiet');
  pass(g, see, 12); assert.equal(g.id(), 'foe'); assert.ok(!g.bold);
  see.lying = 2; g.update(0.1, see); pass(g, see, 9); assert.ok(g.id() === 'light' && g.bold, 'light lies there and nobody fetches it');
  Object.assign(see, { phase: 'shop', wave: 2 }); g.update(0.1, see); pass(g, see, 9); assert.ok(g.id() === 'pick' && g.bold);
});

test('no light for a card: the guide goes straight to the next wave; it never waits for something impossible', () => {
  const g = createGuide();
  g.begin(createState(1, { intro: true }));
  g.update(0.1, { ...SEE, phase: 'shop', wave: 2, canBuy: false });
  assert.equal(g.id(), 'go');
});

test('closing the app: the guide picks up where the run stands; a later run is not guided', () => {
  const fresh = createGuide(), s = createState(1, { intro: true });
  fresh.begin(s); assert.equal(fresh.id(), 'goal');
  const shop = createGuide(); shop.begin({ ...s, wave: 2, phase: 'shop', items: [] }); assert.equal(shop.id(), 'pick');
  const bought = createGuide(); bought.begin({ ...s, wave: 2, phase: 'shop', items: ['heart'] }); assert.equal(bought.id(), 'go');
  const late = createGuide(); late.begin({ ...s, wave: 5, phase: 'shop' }); assert.ok(late.done && !late.on);
  assert.equal(deserialize(serialize(s)).intro, true, 'the save knows it is the guided run');
});

test('skip: the sentences stop at once', () => {
  const g = createGuide();
  g.begin(createState(1, { intro: true }));
  g.finish();
  assert.ok(g.done && !g.on && g.id() === '' && !g.hold());
  assert.equal(g.update(0.1, SEE), false);
});

test('every step has one short sentence; the bolder ones too', () => {
  const texts = [...CONFIG.guide.steps.map(s => s.id).filter(id => id !== 'foe' && id !== 'buy').map(id => TEXT.guide[id]),
    TEXT.guide.foe('Läufer'), TEXT.guide.buyUnit('Spurleger'), TEXT.guide.buyItem, TEXT.guide.moveAgain, TEXT.guide.lightAgain, TEXT.guide.poor, TEXT.guide.pickOther];
  for (const t of texts) {
    assert.equal(typeof t, 'string');
    assert.ok(t.split(' ').length <= 11, `too long: ${t}`);
    assert.equal(t.replace(/[^.!?]/g, '').length, 1, `one sentence at a time: ${t}`);
  }
});

test('the guided run forgives: wave 1 cannot be lost and pays for a first card, its light waits, hits cost less through wave 5', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = createState(seed, { intro: true });
    beginWave(s);
    while (s.phase === 'wave') step(s); // nobody touches the glass
    assert.equal(s.phase, 'shop', `seed ${seed}: the first wave of the guided run ends in the shop`);
    assert.ok(s.light >= CONFIG.guide.ease.light && s.shop.offers.some((o, i) => canBuy(s, i)), `seed ${seed}: ${s.light} light buys a first card`);
    assert.equal(s.last.collected + s.last.interest, s.light, 'the header of the shop names what the purse holds');
  }
  const hard = createState(1, { intro: true }); beginWave(hard);
  for (let i = 0; i < 40; i++) { hard.rt.me.safe = 0; hitCore(hard, 50, 'runner', 0, 0); }
  assert.equal(hard.core.hp, 1, 'even forty hits leave one life');
  const dmg = (intro, wave) => { const s = createState(1, { intro }); s.wave = wave; beginWave(s); hitCore(s, 20, 'runner', 0, 0); return s.last.damage; };
  assert.ok(dmg(true, 3) < dmg(false, 3)); assert.equal(dmg(true, CONFIG.guide.ease.until + 1), dmg(false, CONFIG.guide.ease.until + 1));
  // Light of the first wave does not go out before the player has learnt to fetch it.
  const lit = (intro) => { const s = createState(1, { intro }); beginWave(s); s.rt.spawns = []; s.units = []; const e = spawnAt(s, 'runner', 60, 60); e.speed = 0; e.hp = 0.1;
    Object.assign(s.rt.shards[0], { alive: true, x: 80, y: 80, val: 1, born: 0, pull: 0 }); s.rt.shardTop = 1;
    for (let i = 0; i < (CONFIG.economy.fade + 1) * CONFIG.tickRate; i++) step(s); return s.rt.shards[0].alive; };
  assert.ok(lit(true) && !lit(false));
  // The guided run is easier, not another game: standing still still loses it soon after.
  const r = playRun(3, noShop, stand, {}); assert.ok(!r.won);
});
