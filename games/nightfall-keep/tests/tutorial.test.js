import test from 'node:test';
import assert from 'node:assert/strict';
import { guideStep, advance, buildTarget, campaignUnlocked, citadelGuide, firstTip, restartGuide } from '../src/tutorial.js';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';

test('guide accepts only each specified event, including after a meta reload', () => {
  let meta = { step: 0 };
  for (const step of CONFIG.guide) {
    assert.equal(guideStep(meta), step);
    assert.equal(advance(meta, 'wrong'), false);
    assert.ok(advance(meta, step.event));
    meta = JSON.parse(JSON.stringify(meta));
  }
  assert.equal(guideStep(meta), undefined);
  assert.equal(advance(meta, 'house'), false);
});

test('a saved first-night tutorial waits for dawn without requiring a spell', () => {
  const meta = { step: 5 };
  assert.equal(guideStep(meta).event, 'watchNight');
  assert.equal(advance(meta, 'fireRain'), false);
  assert.equal(advance(meta, 'watchNight'), true);
  assert.equal(guideStep(meta).event, 'inspect');
});
test('both marked buildings fit the opening budget on every attack direction', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const state = createState(seed);
    for (const building of ['house', 'archer']) {
      const slot = buildTarget(state, building).id;
      assert.ok(applyAction(state, { type: 'build', building, slot }).ok);
    }
  }
});
test('context tips survive reload, disabled tips stay unseen', () => {
  const meta = { tips:false, seen:[] };
  assert.equal(firstTip(meta, 'upgrade'), false);
  meta.tips = true;
  assert.ok(firstTip(meta, 'upgrade'));
  assert.equal(firstTip(JSON.parse(JSON.stringify(meta)), 'upgrade'), false);
});


test('Steinkrone unlocks once the Kronland guide finishes and stays open during a replay', () => {
  const meta = { step: CONFIG.guide.length - 1, seen: [], records: {} };
  assert.equal(campaignUnlocked(meta, 'short'), true);
  assert.equal(campaignUnlocked(meta, 'endless'), true);
  assert.equal(campaignUnlocked(meta, 'citadel'), false);
  assert.ok(advance(meta, 'inspect'));
  assert.equal(campaignUnlocked(meta, 'citadel'), true);

  restartGuide(meta);
  restartGuide(meta);
  assert.equal(guideStep(meta), CONFIG.guide[0]);
  assert.equal(meta.seen.length, 1);
  assert.equal(campaignUnlocked(JSON.parse(JSON.stringify(meta)), 'citadel'), true);
});

test('an existing Steinkrone victory keeps that campaign open at every difficulty', () => {
  const meta = { step: 0, seen: [], records: { 'citadel:hard': 1 } };
  assert.equal(campaignUnlocked(meta, 'citadel'), true);
});

test('Steinkrone points to the barracks, the quarry and then the stone mason', () => {
  const state = createState(7, 'normal', 'citadel');
  const barracks = buildTarget(state, 'house');
  const quarry = state.regions.find(region => region.key === CONFIG.campaigns.citadel.targetRegion);
  state.gold = 150;

  assert.match(citadelGuide(state), /Kaserne/);
  assert.ok(applyAction(state, { type: 'build', slot: barracks.id, building: 'barracks' }).ok);
  assert.match(citadelGuide(state), /Kronstein/);
  assert.ok(applyAction(state, { type: 'conquer', region: quarry.id }).ok);
  assert.match(citadelGuide(state), /Steinmetz/);
});
