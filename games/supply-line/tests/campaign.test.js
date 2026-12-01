// SL-020: campaign progress – maps unlock one after another, 1–3 stars per map and difficulty
// (VISION §0.2): ★ victory, ★ few lives lost, ★ map challenge. Pure rules from src/campaign.js; no DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { waveCount } from '../src/sim/waves.js';
import {
  campaignOrder, starsFor, starsOf, marksOf, normalizeStars, isMapUnlocked, nextMap, enterVictory, starTotal, livesForStar, cardState, openStars,
} from '../src/campaign.js';

const [FIRST, SECOND] = CONFIG.campaign.order;

test('campaign order lists existing maps, starting with the tutorial map', () => {
  const order = campaignOrder();
  assert.ok(order.length >= 2);
  assert.equal(order[0], CONFIG.tutorialMap);
  for (const id of order) assert.ok(CONFIG.maps[id], id);
  for (const id of Object.keys(CONFIG.maps)) assert.ok(order.includes(id), `${id} fehlt in der Kampagne`);
});

test('stars: victory, lives (75 % of the start lives) and the map challenge count one each', () => {
  assert.equal(starsFor(false, 20, 20, true), 0);
  assert.equal(starsFor(true, 1, 20), 1);
  assert.equal(starsFor(true, 14, 20), 1);
  assert.equal(starsFor(true, 15, 20), 2);
  assert.equal(starsFor(true, 1, 20, true), 2, 'the challenge star does not need lives');
  assert.equal(starsFor(true, 20, 20, true), 3);
  assert.equal(livesForStar(20), 15);
  assert.equal(livesForStar(10), 8); // Eisern
  assert.equal(livesForStar(30), 23); // Leicht
  for (const start of [10, 15, 20, 30]) {
    assert.equal(starsFor(true, livesForStar(start), start), 2);
    assert.equal(starsFor(true, livesForStar(start) - 1, start), 1);
  }
});

test('the first map is always free; the next one opens after a victory on any difficulty', () => {
  assert.equal(isMapUnlocked({}, {}, FIRST), true);
  assert.equal(isMapUnlocked({}, {}, SECOND), false);
  // a lost match does not open the next map
  assert.equal(isMapUnlocked({}, { [FIRST]: { normal: { wave: 12, won: false, lives: 0 } } }, SECOND), false);
  assert.equal(isMapUnlocked({ [FIRST]: { easy: { win: true } } }, {}, SECOND), true);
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
  assert.equal(starsOf(stars, FIRST, 'normal'), 2, 'victory + lives; the challenge was not known then');
  assert.equal(starsOf(stars, FIRST, 'iron'), 1);
  assert.equal(starsOf(stars, SECOND, 'normal'), 0);
  // star numbers of v0.14–v0.26 keep their count; broken values go
  const kept = normalizeStars({ [FIRST]: { normal: 3, hard: 2, easy: 7, iron: 'x' } }, {});
  assert.deepEqual(kept, { [FIRST]: { normal: { win: true, lives: true, challenge: true }, hard: { win: true, lives: true, challenge: false } } });
  assert.deepEqual(normalizeStars(kept, {}), kept, 'the new format survives a reload');
  assert.deepEqual(normalizeStars(null, null), {});
});

test('a victory enters stars; stars of different matches add up and never drop', () => {
  let r = enterVictory({}, {}, FIRST, 'normal', 8, 20);
  assert.equal(r.gained, 1);
  assert.equal(r.prev, 0);
  assert.deepEqual(r.unlocked, [SECOND]);
  assert.equal(starsOf(r.stars, FIRST, 'normal'), 1);
  r = enterVictory(r.stars, {}, FIRST, 'normal', 19, 20);
  assert.equal(r.gained, 2);
  assert.equal(r.prev, 1);
  assert.deepEqual(r.unlocked, []); // already free
  r = enterVictory(r.stars, {}, FIRST, 'normal', 2, 20, true); // challenge kept, but few lives
  assert.equal(r.gained, 2);
  assert.equal(r.total, 3, 'the lives star of the match before stays');
  assert.deepEqual(marksOf(r.stars, FIRST, 'normal'), { win: true, lives: true, challenge: true });
  r = enterVictory(r.stars, {}, FIRST, 'normal', 1, 20);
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
  const won1 = { [FIRST]: { normal: { win: true } } };
  assert.equal(nextMap(won1, {}, 'normal'), SECOND);
  assert.equal(nextMap(won1, {}, 'iron'), FIRST, 'each difficulty has its own progress');
  const all = Object.fromEntries(campaignOrder().map((id) => [id, { normal: { win: true, lives: true, challenge: true } }]));
  assert.equal(nextMap(all, {}, 'normal', FIRST), FIRST, 'all won: the last played map');
  assert.equal(nextMap(all, {}, 'normal', null), campaignOrder().at(-1));
  assert.equal(nextMap({}, {}, 'normal', SECOND), FIRST, 'a locked map is never picked');
});

test('Art 2026-12-01: campaign card look – locked, open and won differ', () => {
  assert.equal(cardState(false, { win: true }), 'locked');
  assert.equal(cardState(true, undefined), 'open');
  assert.equal(cardState(true, { win: false, lives: false, challenge: false }), 'open');
  assert.equal(cardState(true, { win: true, lives: false, challenge: false }), 'won');
});

test('Spielgefühl: open stars after a victory name what is still to earn', () => {
  assert.deepEqual(openStars({ win: true, lives: false, challenge: true }), ['lives']);
  assert.deepEqual(openStars({ win: true, lives: true, challenge: false }), ['challenge']);
  assert.deepEqual(openStars({ win: true, lives: false, challenge: false }), ['lives', 'challenge']);
  assert.deepEqual(openStars({ win: true, lives: true, challenge: true }), []);
  assert.deepEqual(openStars({ win: true, lives: true, challenge: false }, false), [], 'no challenge: 2 stars are all');
  assert.deepEqual(openStars({ win: false }), [], 'no victory: the defeat screen has its own „Nochmal“');
});
