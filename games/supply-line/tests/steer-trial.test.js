// CEO 06.12. (Frostsee W8, Probe Werk-Vorrang): „Die Prognose ‚3 von 17 ♥‘ sagt nicht, wie viel ★ ändert.“
// The ★ question of the wave preview plays both choices on copies (sim/steertrial.js) and shows only when ★ saves
// lives; it looks one wave further, so a ground wave before a big air wave already asks for the flak works.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { steerAhead, steerHorizon, steerTrialRun, steerCost } from '../src/sim/steertrial.js';
import { playBot } from './helpers.js';
import { FLAK_F, FLAK_F_NOSTEER } from './bots-frost.js';
import { CROSSBOWS_K } from './bots-kupfer.js';

const OPTS = { mapId: 'frostsee', rules: 'campaign', spend: true };
// Probe „★ als Tausch“ (14.12.): these tests keep the hard ★ and its one-way question – the way back if the probe ends.
delete CONFIG.maps.frostsee.prioYield;

/** The bot's state late in the build phase after wave w (its builds of that phase are done). */
function buildPhase(bot, w) {
  let snap = null;
  playBot(bot, { ...OPTS, untilWave: w + 1, each: (s) => {
    if (!snap && s.wave === w && s.phase === 'build' && s.countdown < 2) snap = JSON.parse(JSON.stringify(s));
  } });
  return snap;
}

test('before air wave 8 without ★: the trial shows how many lives ★ on the flak works saves', () => {
  const s = buildPhase(FLAK_F_NOSTEER, 7);
  const h = steerAhead(s);
  assert.equal(s.buildings.find((b) => b.id === h.id).type, 'flakworks');
  assert.equal(h.wave, 8);
  assert.equal(h.air, true);
  const r = steerTrialRun(s, h);
  assert.equal(r.until, 9, 'the trial plays two waves');
  assert.ok(r.without <= 5, `as it stands ${r.without} ♥`);
  assert.ok(r.gain >= 6, `★ saves ${r.gain} ♥`); // v0.256 (ring): 7 ♥
  // QA-Spaß 06.12.: the price of ★ – the flak gets full, no other tower stands empty for it.
  assert.ok(r.relief.every((x) => x.type === 'flak'), JSON.stringify(r.relief));
  assert.deepEqual(r.price, []);
});

test('the price of ★: towers that stand empty only with ★ (and the ones it fills)', () => {
  const g = (type, n, of) => ({ type, n, of });
  const c = steerCost([g('flak', 3, 3), g('mortar', 0, 2), g('crossbow', 1, 6)], [g('flak', 1, 3), g('mortar', 2, 2), g('crossbow', 1, 6)]);
  assert.deepEqual(c.relief, [{ type: 'flak', from: 3, to: 1, of: 3 }]);
  assert.deepEqual(c.price, [{ type: 'mortar', from: 0, to: 2, of: 2 }]);
  // v0.256 (ring): a ★ for the flak works before air wave 14 (FLAK_F after wave 12) leaves the mortars empty in the
  // ground waves on the way: price, no gain – no question.
  const s = buildPhase(FLAK_F, 12);
  const r = steerTrialRun(s);
  assert.equal(s.buildings.find((b) => b.id === r.id).type, 'flakworks');
  assert.ok(r.price.some((x) => x.type === 'mortar' && x.to > x.from), JSON.stringify(r.price));
  assert.ok(r.gain <= 0);
});

test('no flak tower yet: ★ changes nothing, so the preview does not ask', () => {
  const s = playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 7 }); // the bot builds its first flak later in this phase
  assert.ok(!s.buildings.some((b) => b.type === 'flak'));
  const r = steerTrialRun(s);
  assert.ok(r && r.gain <= 0, `gain ${r?.gain}`);
});

// Ernte 08.12. („Keine Welle ohne Wahl“): the beetle column of wave 10 is the ground wave before the flyer flock of 11.
test('a ground wave before the big air wave 11: the question comes one wave ahead', () => {
  const s = buildPhase(FLAK_F, 9); // the bot gave the foundry ★ for ground wave 10
  const h = steerAhead(s);
  assert.equal(h.wave, 11);
  assert.equal(s.buildings.find((b) => b.id === h.id).type, 'flakworks');
  assert.equal(steerHorizon(s, h), 11);
  const r = steerTrialRun(s, h);
  assert.ok(r.gain >= 6, `without ${r.without} ♥, with ${r.with} ♥`);
});

test('the right works already goes first: no question; other maps never ask', () => {
  const s = buildPhase(FLAK_F, 7); // flak works has ★, ground wave 9 would want the foundry
  const r = steerTrialRun(s);
  assert.ok(!r || r.gain <= 0, 'a ★ for the foundry before wave 9 would starve air wave 10 – no advice');
  const k = playBot(CROSSBOWS_K, { mapId: 'kupferschlucht', rules: 'campaign', spend: true, untilWave: 5 });
  assert.equal(steerAhead(k), null);
  assert.equal(CONFIG.steerTrial.ahead, 2);
});
