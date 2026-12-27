// The introduction (docs/RELEASE_CHECK.md, "Tutorial"): order, one sentence at a time, never lost, never stuck, survives a restart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';
import { STEPS, TALK, guideStep, guideAllows, guideMark, guideWall, priceOf, stepBuilding, buildTarget, wallCrossesAttack, dueTip } from '../src/guide.js';
import { createState, finishBattle } from '../src/sim/state.js';
import { applyAction, planWallPath } from '../src/sim/actions.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { planNight } from '../src/sim/waves.js';

const G = CONFIG.guide;
const intro = () => createState(G.seed, G.difficulty, G.map, true);
const ok = (state, action) => { const r = applyAction(state, action); assert.ok(r.ok, r.reason); return r; };

/** Plays the introduction as a player who does what it shows. `each(step, state)` sees every step once. */
function play(each = () => {}) {
  const state = intro(), seen = {}, steps = [];
  let view = {};
  for (let guard = 0; guard < 60; guard++) {
    const step = guideStep(state, seen, view);
    if (!step) break;
    if (steps.at(-1) !== step) { steps.push(step); each(step, state); }
    const type = stepBuilding(step);
    if (TALK.includes(step)) seen[step] = true;
    else if (step.startsWith('pick')) view = { placing: type, preview: false };
    else if (step.startsWith('place') || step === 'drawWall') view = { placing: type, preview: true };
    else if (step.startsWith('confirm')) {
      if (type === 'palisade') { const w = guideWall(state); ok(state, { type: 'buildWallLine', start: w.start, end: w.end }); }
      else { const at = buildTarget(state, type); ok(state, { type: 'place', building: type, x: at.x, y: at.y }); }
      view = {};
    } else if (step.startsWith('startNight')) ok(state, { type: 'startNight' });
    else if (step === 'watch') assert.ok(finishBattle(state));
  }
  return { state, steps };
}

test('order: goal → first act → what it does → buying and why → danger → how to lose', () => {
  const { state, steps } = play();
  assert.deepEqual(steps, STEPS, 'a player who follows sees every step once, in this order');
  const at = (name) => STEPS.indexOf(name);
  assert.equal(at('goal'), 0);
  assert.ok(at('goal') < at('pickTower') && at('confirmTower') < at('watch') && at('watch') < at('pickHouse')
    && at('confirmHouse') < at('danger') && at('danger') < at('drawWall') && at('confirmWall') < at('lose'));
  assert.deepEqual([state.phase, state.night], ['night', 2], 'it ends when the second night begins');
  assert.equal(guideStep(state, {}, {}), null);
});

test('one sentence at a time, short, in the words the game uses', () => {
  for (const step of STEPS) {
    const line = TEXT.guide.steps[step];
    assert.ok(line, step);
    assert.equal(line.replace(/[^.!?]/g, '').length, 1, `${step}: one sentence ("${line}")`);
    assert.ok(line.split(/\s+/).length <= 12, `${step}: ${line.split(/\s+/).length} words`);
  }
  assert.match(TEXT.guide.steps.goal, /zwölf Nächte/);
  assert.equal(CONFIG.campaigns[G.map].nights, 12);
  // The buttons a step names are called exactly so.
  for (const [step, type] of [['pickTower', 'archer'], ['pickHouse', 'house'], ['pickWall', 'palisade']]) assert.ok(TEXT.guide.steps[step].includes(`„${TEXT.buildings[type].name}“`));
  assert.ok(TEXT.guide.steps.startNight.startsWith('Starte') && TEXT.hud.startNight(1).endsWith('starten'));
});

test('the player can pay for everything the introduction shows, and the first success comes within a minute', () => {
  const paid = [];
  let seconds = 0;
  play((step, state) => {
    const type = stepBuilding(step);
    if (step.startsWith('pick')) { assert.ok(state.gold >= priceOf(state, type), `${step}: ${state.gold} gold, costs ${priceOf(state, type)}`); paid.push(type); }
    if (step === 'pickHouse') seconds = state.report.seconds;
  });
  assert.deepEqual(paid, ['archer', 'house', 'palisade']);
  // Night one at normal pace, with the five taps before it (goal, tower, place, ✓, start): well under a minute.
  assert.ok(seconds > 3 && seconds + 20 < 60, `night one takes ${seconds} s`);
});

test('the introduction cannot be lost: without a single building the keep stands after its two nights', () => {
  const state = intro();
  for (let night = 1; night <= G.safeNights; night++) {
    ok(state, { type: 'startNight' });
    assert.ok(finishBattle(state));
    assert.equal(state.phase, 'day', `night ${night}`);
    assert.ok(state.report.castleHp >= state.report.castleMaxHp * G.floor - 1e-9);
  }
  // The same nights without the introduction: the keep can fall (the floor is the introduction's, not the game's).
  const plain = createState(G.seed, 'hard', 'graupass');
  for (let night = 1; night <= 3 && plain.phase === 'day'; night++) { ok(plain, { type: 'startNight' }); finishBattle(plain); }
  assert.equal(plain.phase, 'lost');
  // After the safe nights it is a real game.
  ok(state, { type: 'startNight' });
  state.castle.hp = 1; state.intro = true;
  for (let i = 0; i < 4000 && state.phase === 'night'; i++) finishBattle(state);
  assert.equal(state.phase, 'lost');
});

test('wrong taps do nothing: only the shown building, the night only when it is asked for', () => {
  for (const step of STEPS) {
    const type = stepBuilding(step);
    for (const other of CONFIG.buildBar) assert.equal(guideAllows(step, 'pick:' + other), other === type, `${step} / ${other}`);
    assert.equal(guideAllows(step, 'startNight'), step.startsWith('startNight'), step);
    for (const what of ['upgrade', 'demolish', 'relocate', 'upgradeKeep', 'buyDecree', 'rebuild']) assert.equal(guideAllows(step, what), false, `${step} / ${what}`);
  }
  assert.equal(guideAllows(null, 'upgradeKeep'), true, 'without the introduction everything is free');
  // A wall beside the road is not the wall of the step; any wall across the red road is.
  const state = intro();
  state.night = 2; state.wave = planNight(state, 2); state.gold = 500;
  const w = guideWall(state);
  assert.ok(wallCrossesAttack(state, planWallPath(state, [w.start, w.end]).lines));
  const beside = planWallPath(state, [{ x: -250, y: -60 }, { x: -250, y: 80 }]);
  assert.ok(beside.lines && !wallCrossesAttack(state, beside.lines), 'a wall across another road');
});

test('closing the app at any step: the saved game leads back to the same step', () => {
  const seenAt = [];
  const { steps } = play((step, state) => { seenAt.push([step, serialize(state)]); });
  assert.equal(seenAt.length, steps.length);
  const talked = {};
  for (const [step, json] of seenAt) {
    const again = guideStep(deserialize(json), talked, {});
    // Half-done moves (a picked building, a waiting ✓) start again at "pick"; nothing is lost, nothing is skipped.
    const want = step.replace(/^(place|confirm|draw)/, 'pick');
    assert.equal(again, want, step);
    if (TALK.includes(step)) talked[step] = true;
  }
});

test('every step points at something: a control, a place on the map or a way to draw', () => {
  play((step, state) => {
    const mark = guideMark(state, step);
    if (step === 'watch') return assert.equal(mark, null);
    assert.ok(mark && (mark.ui || mark.at || (mark.from && mark.to)), step);
    if (mark.at) assert.ok(Math.hypot(mark.at.x, mark.at.y) < 700, `${step}: the mark lies in the village`);
  });
});

test('the game after the introduction is the easy one; a normal game has no introduction', () => {
  assert.equal(G.difficulty, 'easy');
  const easy = intro(), normal = createState(G.seed, 'normal', G.map);
  const count = (s) => { let sum = 0; for (let n = 1; n <= 12; n++) for (const a of planNight(s, n).attacks) for (const c of Object.values(a.counts)) sum += c; return sum; };
  assert.ok(count(easy) < count(normal) * 0.9, `${count(easy)} enemies instead of ${count(normal)}`);
  assert.equal(guideStep(normal, {}, {}), null);
  assert.equal(easy.intro, true);
});

test('hints after the introduction: first what the card means, then what only counts today, then the council; each is due once', () => {
  const state = createState(1, 'normal', 'graupass');
  state.council.points = 1;
  assert.equal(dueTip(state, []), 'choice');
  assert.equal(dueTip(state, ['choice']), 'council');
  state.wave = { ...state.wave, special: 'wolves' };
  assert.equal(dueTip(state, ['choice']), 'special');
  state.wave = { ...state.wave, attacks: [...state.wave.attacks, state.wave.attacks[0]] };
  assert.equal(dueTip(state, ['choice']), 'twoSides');
  const all = ['twoSides', 'special', 'newRoad', 'ruin', 'council', 'squad', 'choice', 'upgrade'];
  assert.equal(dueTip(state, all), null);
  for (const id of all) assert.ok(TEXT.tips[id], id);
});
