// SL-020: campaign progress – maps unlock one after another, 1–3 stars per map and difficulty
// (VISION §0.2). Pure rules from src/campaign.js; no DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { waveCount } from '../src/sim/waves.js';
import {
  campaignOrder, starsFor, starsOf, normalizeStars, isMapUnlocked, nextMap, enterVictory, starTotal,
} from '../src/campaign.js';

const [FIRST, SECOND] = CONFIG.campaign.order;

test('campaign order lists existing maps, starting with the tutorial map', () => {
  const order = campaignOrder();
  assert.ok(order.length >= 2);
  assert.equal(order[0], CONFIG.tutorialMap);
  for (const id of order) assert.ok(CONFIG.maps[id], id);
  for (const id of Object.keys(CONFIG.maps)) assert.ok(order.includes(id), `${id} fehlt in der Kampagne`);
});

test('stars: 1 for a victory, 2 from 50 % start lives, 3 from 90 %', () => {
  assert.equal(starsFor(false, 20, 20), 0);
  assert.equal(starsFor(true, 1, 20), 1);
  assert.equal(starsFor(true, 9, 20), 1);
  assert.equal(starsFor(true, 10, 20), 2);
  assert.equal(starsFor(true, 17, 20), 2);
  assert.equal(starsFor(true, 18, 20), 3);
  assert.equal(starsFor(true, 20, 20), 3);
  assert.equal(starsFor(true, 9, 10), 3); // Eisern: 10 start lives
  assert.equal(starsFor(true, 27, 30), 3); // Leicht: 30 start lives
});

test('the first map is always free; the next one opens after a victory on any difficulty', () => {
  assert.equal(isMapUnlocked({}, {}, FIRST), true);
  assert.equal(isMapUnlocked({}, {}, SECOND), false);
  // a lost match does not open the next map
  assert.equal(isMapUnlocked({}, { [FIRST]: { normal: { wave: 12, won: false, lives: 0 } } }, SECOND), false);
  assert.equal(isMapUnlocked({ [FIRST]: { easy: 1 } }, {}, SECOND), true);
  // a map the player already played stays free (players from v0.10–v0.13)
  assert.equal(isMapUnlocked({}, { [SECOND]: { normal: { wave: 5, won: false, lives: 0 } } }, SECOND), true);
});

test('records of older versions become stars; endless records give 1 star; stars never drop', () => {
  const last = waveCount();
  const best = {
    [FIRST]: { normal: { wave: last, won: true, lives: 19 }, iron: { wave: last + 6, won: true, lives: 0 } },
    [SECOND]: { normal: { wave: 23, won: false, lives: 0 } },
  };
  const stars = normalizeStars(undefined, best);
  assert.equal(starsOf(stars, FIRST, 'normal'), 3);
  assert.equal(starsOf(stars, FIRST, 'iron'), 1);
  assert.equal(starsOf(stars, SECOND, 'normal'), 0);
  // existing stars stay, broken values go
  const kept = normalizeStars({ [FIRST]: { normal: 3, easy: 7, iron: 'x' } }, {});
  assert.deepEqual(kept, { [FIRST]: { normal: 3 } });
  assert.deepEqual(normalizeStars(null, null), {});
});

test('a victory enters stars, keeps the better result and names newly free maps', () => {
  let r = enterVictory({}, {}, FIRST, 'normal', 8, 20);
  assert.equal(r.gained, 1);
  assert.equal(r.prev, 0);
  assert.deepEqual(r.unlocked, [SECOND]);
  assert.equal(starsOf(r.stars, FIRST, 'normal'), 1);
  r = enterVictory(r.stars, {}, FIRST, 'normal', 19, 20);
  assert.equal(r.gained, 3);
  assert.equal(r.prev, 1);
  assert.deepEqual(r.unlocked, []); // already free
  r = enterVictory(r.stars, {}, FIRST, 'normal', 2, 20);
  assert.equal(starsOf(r.stars, FIRST, 'normal'), 3, 'a weaker victory keeps 3 stars');
  assert.deepEqual(starTotal(r.stars, 'normal'), { got: 3, max: campaignOrder().length * 3 });
  assert.deepEqual(starTotal(r.stars, 'iron'), { got: 0, max: campaignOrder().length * 3 });
});

test('a victory whose record is already in the records still counts as new (order in main.js)', () => {
  const best = { [FIRST]: { normal: { wave: waveCount(), won: true, lives: 15 } } };
  const r = enterVictory({}, best, FIRST, 'normal', 15, 20);
  assert.equal(r.prev, 0);
  assert.equal(r.gained, 2);
  assert.deepEqual(r.unlocked, [SECOND]);
});

test('"Neues Spiel" picks the first free map without a victory on this difficulty', () => {
  assert.equal(nextMap({}, {}, 'normal'), FIRST);
  const won1 = { [FIRST]: { normal: 2 } };
  assert.equal(nextMap(won1, {}, 'normal'), SECOND);
  assert.equal(nextMap(won1, {}, 'iron'), FIRST, 'each difficulty has its own progress');
  const all = Object.fromEntries(campaignOrder().map((id) => [id, { normal: 3 }]));
  assert.equal(nextMap(all, {}, 'normal', FIRST), FIRST, 'all won: the last played map');
  assert.equal(nextMap(all, {}, 'normal', null), campaignOrder().at(-1));
  assert.equal(nextMap({}, {}, 'normal', SECOND), FIRST, 'a locked map is never picked');
});
