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

const SEE = { phase: 'wave', wave: 1, ok: false, pulling: false, foes: 0, kills: 0, lying: 0, collected: 0, left: 30, marks: false, offer: -1, afford: true, bought: false, unit: false, canBuy: true };
const pass = (g, see, seconds) => { for (let t = 0; t < seconds; t += 0.1) g.update(0.1, see); };
/** main.js takes the yes back after every step: each step that waits wants its own. */
const yes = (g, see) => { see.ok = true; g.update(0.1, see); see.ok = false; };

test('order: goal, the own unit, steering, the cross, danger, what the unit does, light, clock – then buying, the star – then how the run ends', () => {
  assert.deepEqual(CONFIG.guide.steps.map(s => s.id), ['goal', 'mate', 'move', 'stop', 'cross', 'dodge', 'unit', 'light', 'clock', 'pick', 'buy', 'star', 'go', 'life']);
  const s = createState(1, { intro: true }), g = createGuide(), see = { ...SEE };
  g.begin(s);
  assert.equal(g.id(), 'goal'); assert.ok(g.hold(), 'the wave stands still');
  pass(g, see, 60); assert.equal(g.id(), 'goal', 'the goal stays until the player says yes, however long');
  yes(g, see); assert.equal(g.id(), 'mate'); assert.ok(g.hold() && g.mark() === 'unit', 'the unit is shown as the own one before it flies');
  pass(g, see, 20); assert.equal(g.id(), 'mate', 'it waits for its own yes');
  yes(g, see); assert.equal(g.id(), 'move'); assert.ok(g.hold());
  see.pulling = true; g.update(0.1, see); assert.equal(g.id(), 'stop'); assert.ok(!g.hold(), 'the finger has pulled: the wave runs');
  pass(g, see, 1); assert.equal(g.id(), 'stop', 'it waits for the finger to let go');
  see.pulling = false; pass(g, see, 0.6); assert.equal(g.id(), '', 'the core stood once');
  see.marks = true; g.update(0.1, see); assert.equal(g.id(), 'cross', 'the first sign of an arrival is explained while it stands there');
  pass(g, see, 3); assert.equal(g.id(), 'cross', 'the sentence stays as long as the cross');
  see.marks = false; see.foes = 3; g.update(0.1, see); assert.equal(g.id(), '', 'the cross is gone: so is its sentence');
  g.update(0.1, see); assert.equal(g.id(), 'dodge', 'enemies are on the field');
  see.marks = true; pass(g, see, 5); assert.equal(g.id(), 'dodge', 'the cross is not said twice');
  see.kills = 1; see.lying = 1; g.update(0.1, see); assert.equal(g.id(), 'unit', 'the first kill is the moment to say that the unit fights by itself');
  pass(g, see, 4.1); g.update(0.1, see); assert.equal(g.id(), 'light');
  see.collected = 3; g.update(0.1, see); assert.equal(g.id(), '', 'a breath without words');
  pass(g, see, 3); assert.equal(g.id(), '', 'nothing of the first wave is said twice');
  see.left = 6; g.update(0.1, see); assert.equal(g.id(), 'clock');
  Object.assign(see, { phase: 'shop', wave: 2, marks: false }); g.update(0.1, see); assert.equal(g.id(), 'pick');
  see.offer = 1; see.afford = false; g.update(0.1, see); assert.equal(g.id(), 'pick', 'a card that is too dear: pick another one');
  see.offer = 0; see.afford = true; g.update(0.1, see); assert.equal(g.id(), 'buy');
  see.offer = -1; g.update(0.1, see); assert.equal(g.id(), 'pick', 'the card was put back');
  see.offer = 2; g.update(0.1, see); see.bought = see.unit = true; see.offer = -1; g.update(0.1, see);
  assert.equal(g.id(), 'star', 'a unit was bought: what its star means'); assert.ok(!g.hold());
  pass(g, see, 6.2); assert.equal(g.id(), 'go');
  Object.assign(see, { phase: 'wave', left: 20 }); g.update(0.1, see); assert.equal(g.id(), 'life', 'from the second wave on the core can fall: said at its start');
  pass(g, see, 6.2); assert.ok(g.done && !g.on, 'the guide is through');
});

test('an item as the first buy: no word about stars, straight to the next wave', () => {
  const g = createGuide(), see = { ...SEE, phase: 'shop', wave: 2 };
  g.begin(createState(1, { intro: true }));
  g.update(0.1, see); see.offer = 1; g.update(0.1, see); see.bought = true; see.offer = -1; g.update(0.1, see);
  assert.equal(g.id(), 'go');
});

test('a quick player: the first kill comes while another sentence stands – the unit is still named, the clock always wins', () => {
  const g = createGuide(), see = { ...SEE };
  g.begin(createState(1, { intro: true }));
  yes(g, see); yes(g, see); see.pulling = true; g.update(0.1, see); assert.equal(g.id(), 'stop');
  see.kills = 2; see.lying = 2; see.foes = 4; pass(g, see, 4.2); g.update(0.1, see);
  assert.equal(g.id(), 'unit', 'never "dodge" after the first kill');
  see.left = 5; g.update(0.1, see); assert.equal(g.id(), 'clock');
});

test('8 seconds without the wanted move: the step shows itself again, bolder; steps that only inform do not nag', () => {
  const g = createGuide(), see = { ...SEE };
  g.begin(createState(1, { intro: true }));
  pass(g, see, CONFIG.guide.nudge - 0.5); assert.ok(g.id() === 'goal' && !g.bold);
  pass(g, see, 1); assert.ok(g.bold, 'the goal asks for its yes');
  yes(g, see); assert.ok(g.id() === 'mate' && !g.bold, 'a new step starts quiet');
  yes(g, see); assert.ok(g.id() === 'move' && !g.bold);
  pass(g, see, CONFIG.guide.nudge + 0.5); assert.ok(g.bold);
  see.pulling = true; g.update(0.1, see); see.pulling = false; pass(g, see, 1); see.foes = 2; g.update(0.1, see);
  pass(g, see, 12); assert.equal(g.id(), 'dodge'); assert.ok(!g.bold);
  see.kills = 1; see.lying = 2; g.update(0.1, see); pass(g, see, 4.2); g.update(0.1, see); pass(g, see, 9);
  assert.ok(g.id() === 'light' && g.bold, 'light lies there and nobody fetches it');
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
  const texts = [...CONFIG.guide.steps.map(s => s.id).filter(id => id !== 'unit' && id !== 'buy' && id !== 'mate').map(id => TEXT.guide[id]),
    TEXT.guide.unit('Spurleger'), TEXT.guide.mate('Spurleger'), TEXT.guide.buyUnit('Spurleger'), TEXT.guide.buyItem, TEXT.guide.moveAgain, TEXT.guide.lightAgain, TEXT.guide.poor, TEXT.guide.pickOther];
  for (const t of texts) {
    assert.equal(typeof t, 'string');
    assert.ok(t.split(' ').length <= 12, `too long: ${t}`);
    assert.ok(t.replace(/[^.!?]/g, '').length <= 2, `two short sentences at most: ${t}`);
  }
  // Who steers what is said in so many words: in the guided run and on the card of the steering.
  assert.ok(TEXT.guide.mate('Läufer').includes('allein') && TEXT.guide.mate('Läufer').includes('du lenkst nur den Kern'));
  assert.ok(TEXT.guide.light.includes('Kreis'), 'the dashed circle around the core is named where it matters');
  assert.ok(TEXT.guide.star.includes(String(CONFIG.tier.power[1])), 'what a second star gives comes from config.js');
});

test('the guided run forgives: wave 1 cannot be lost and pays for a first card, its light waits, hits cost less through wave 5', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = createState(seed, { intro: true });
    beginWave(s);
    assert.equal(s.rt.endTick, (CONFIG.waveTable[0].len + CONFIG.guide.ease.more) * CONFIG.tickRate, 'the first wave of the guided run lasts longer');
    assert.ok(s.rt.spawns[0].tick >= CONFIG.guide.ease.wait * CONFIG.tickRate, 'its first enemy waits until the finger is learnt');
    { // the very first cross stands long enough to read its sentence; the later ones come as always
      const t = createState(seed, { intro: true }); beginWave(t);
      const stands = () => { while (!t.rt.marks.some(m => m.alive)) step(t); const m = t.rt.marks.find(o => o.alive), from = t.rt.waveTick; while (m.alive) step(t); return (t.rt.waveTick - from) / CONFIG.tickRate; };
      assert.ok(Math.abs(stands() - CONFIG.guide.ease.cross) < 0.1, 'the first cross of the guided run stands four seconds'); assert.ok(CONFIG.guide.ease.cross >= 3.5);
      assert.ok(stands() < 1, 'the second one stands as always');
    }
    { // every sign of the first wave stands near enough to the core for the runner to meet it soon
      const t = createState(seed, { intro: true }); beginWave(t);
      while (t.phase === 'wave') { step(t); for (const m of t.rt.marks) if (m.alive) assert.ok(Math.hypot(m.x - t.rt.me.x, m.y - t.rt.me.y) <= CONFIG.guide.ease.near + 1); }
    }
    assert.ok(s.rt.spawns.at(-1).tick + CONFIG.mark.time * CONFIG.tickRate < s.rt.endTick - 5 * CONFIG.tickRate, 'and its last one has come well before the clock runs out');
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
