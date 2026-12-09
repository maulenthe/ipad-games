// Code-Umbau Scheibe 5 (CEO 08.12., Code-Atlas): main menu and campaign cards as pure models (src/menumodel.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { mapName, titleModel, campaignCards } from '../src/menumodel.js';

const fresh = { tutorial: 'done', stars: {}, best: {}, tipsSeen: {} };

test('menu model: a new match offers no „Weiterspielen“; a running one names map, wave and level', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const m = titleModel(s, fresh);
  assert.equal(m.cont, null);
  assert.equal(m.last, null);
  assert.equal(m.first, true);
  assert.equal(m.next.id, 'kohlental');
  assert.equal(m.next.name, mapName('kohlental'));
  s.wave = 4; // running from wave 1 on
  const r = titleModel(s, fresh);
  assert.equal(r.cont, `${CONFIG.maps.kohlental.name} · Welle 4/${CONFIG.maps.kohlental.campaign.waves.length} · Normal`);
  assert.equal(r.contMap, 'kohlental');
});

test('menu model: a lost match waits as „Niederlage“ and the same map is offered again', () => {
  const s = createState(1, 'kohlental', 'easy', 'campaign');
  s.wave = 7;
  s.phase = 'lost';
  const m = titleModel(s, { ...fresh, difficulty: 'normal', diffChosen: true });
  assert.equal(m.cont, null);
  assert.match(m.last, /^Niederlage · .+ · Welle 7\/\d+ · Leicht$/, 'the other level is named');
  assert.equal(m.again, true);
});

test('campaign cards: one per map in order, the first open, the next locked by its predecessor', () => {
  const cards = campaignCards(fresh);
  assert.deepEqual(cards.map((c) => c.id), CONFIG.campaign.order);
  assert.equal(cards[0].unlocked, true);
  assert.equal(cards[1].unlocked, false);
  assert.equal(cards[1].lockedBy, mapName(CONFIG.campaign.order[0]));
  for (const c of cards) {
    assert.deepEqual(Object.keys(c.stars), CONFIG.difficulty.order);
    assert.equal(c.waves, CONFIG.maps[c.id].campaign.waves.length);
    assert.equal(c.records.normal, null, 'no record line before the first match');
  }
});
