// QA 2026-12-02 (Kohlental W4): idle gold shows in the wave preview before the wave, not only in the report after it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { coverGold } from '../src/sim/breach.js';
import { coverGoldText } from '../src/wavebar.js';
import { createState } from '../src/sim/state.js';

const bow = CONFIG.buildings.crossbow.cost;
const depot = CONFIG.buildings.depot.cost;

test('idle gold from CONFIG.preview.idleTowers crossbows on, only with build advice', () => {
  const s = createState(1);
  s.gold = bow * CONFIG.preview.idleTowers;
  assert.deepEqual(coverGold(s, 'crossbow'), { gold: s.gold, towers: CONFIG.preview.idleTowers, tower: false, depot: false });
  s.gold = bow * CONFIG.preview.idleTowers - 1;
  assert.equal(coverGold(s, 'crossbow'), null, 'too little gold: no line');
  s.gold = 430;
  assert.equal(coverGold(s, 'upgrade'), null, 'at the tower limit the advice is upgrades');
  assert.equal(coverGold(s, null), null, 'green reach: no line');
  assert.equal(coverGold(s, 'crossbow').towers, Math.floor(430 / bow));
});

test('a depot first costs its price', () => {
  const s = createState(1);
  s.gold = depot + 3 * bow;
  const g = coverGold(s, 'depot');
  assert.equal(g.towers, 3);
  assert.equal(g.depot, true);
  assert.equal(coverGoldText(g), `${s.gold} Gold frei: das reicht für ein Depot und 3 Armbrüste`);
});

test('text names crossbows or towers', () => {
  assert.equal(coverGoldText({ gold: 430, towers: 4, tower: false, depot: false }), '430 Gold frei: das reicht für 4 Armbrüste');
  assert.equal(coverGoldText({ gold: 200, towers: 2, tower: true, depot: false }), '200 Gold frei: das reicht für 2 Türme');
  assert.equal(coverGoldText(null), null);
});

test('the reach chip shows the gold line', () => {
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8'));
  assert.match(ui, /step\.gold \? \[el\('small', \{ class: 'act gold' \}, coverGoldText\(step\.gold\)\)\]/); // SL-041: via coverStep
});
