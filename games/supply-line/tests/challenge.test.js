// Map challenge = third star (FEEDBACK Gesellschafter 2026-11-30, VISION §0.2): a limit for the
// whole match, visible before the start, latched once broken. Pure rules from src/sim/challenge.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { applyAction } from '../src/sim/actions.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import {
  challengeOf, mapChallenge, challengeText, challengeValue, stepChallenge, wouldBreak, challengeStatus, challengeProgress,
} from '../src/sim/challenge.js';
import { playBot, SOLID } from './helpers.js';
import { OPEN_M, CHAIN_B_M, SOLID_M } from './bots-messing.js';

const K = 'kohlental';
const M = 'messingkueste';
const camp = (mapId) => createState(1, mapId, 'normal', 'campaign');

test('every campaign map has a challenge with a player text; classic matches have none', () => {
  for (const id of CONFIG.campaign.order) {
    const c = mapChallenge(id);
    assert.ok(c, `${id}: challenge`);
    assert.ok(Number.isInteger(c.n) && c.n > 0, `${id}: limit`);
    assert.ok(challengeText(c).length > 8, `${id}: text`);
    assert.deepEqual(challengeOf(camp(id)), c);
  }
  assert.equal(challengeText(mapChallenge(K)), 'Höchstens 4 Depots');
  assert.equal(challengeText(mapChallenge(M)), 'Höchstens 8 Armbrüste');
  assert.equal(challengeOf(createState(1, K)), null);
  assert.equal(stepChallenge(createState(1, K)), false);
});

test('Kohlental: the fifth depot breaks the challenge for good; demolishing does not help', () => {
  const s = camp(K);
  for (let i = 0; i < 4; i++) s.buildings.push(makeBuilding(s, 'depot', 2 + i * 2, 16));
  assert.equal(stepChallenge(s), false);
  assert.equal(challengeValue(s, challengeOf(s)), 4);
  assert.equal(wouldBreak(s, { type: 'build', building: 'depot' }), true);
  assert.equal(wouldBreak(s, { type: 'build', building: 'crossbow' }), false);
  assert.equal(challengeProgress(challengeStatus(s)), 'Jetzt 4 von 4');
  s.buildings.push(makeBuilding(s, 'depot', 12, 16));
  assert.equal(stepChallenge(s), true);
  assert.equal(s.challenge.broken, true);
  const last = s.buildings.at(-1);
  assert.ok(applyAction(s, { type: 'demolish', id: last.id }).ok);
  assert.equal(s.challenge.broken, true, 'stays broken');
  assert.equal(wouldBreak(s, { type: 'build', building: 'depot' }), false, 'nothing left to warn about');
  assert.equal(challengeProgress(challengeStatus(s)), 'Verfehlt');
});

test('Messingküste: the ninth crossbow breaks the challenge; applyAction checks it', () => {
  const s = camp(M);
  for (let i = 0; i < 8; i++) s.buildings.push(makeBuilding(s, 'crossbow', 2 + i * 2, 24));
  assert.equal(stepChallenge(s), false);
  assert.equal(wouldBreak(s, { type: 'build', building: 'crossbow' }), true);
  assert.equal(wouldBreak(s, { type: 'build', building: 'mortar' }), false);
  s.buildings.push(makeBuilding(s, 'crossbow', 20, 24));
  applyAction(s, { type: 'startWave' });
  assert.equal(s.challenge.broken, true, 'every successful action checks the challenge');
});

test('kind maxTier still works (no map uses it since Balance 2026-12-01)', () => {
  const c = { kind: 'maxTier', n: 2 };
  assert.equal(challengeText(c), 'Kein Turm-Ausbau über Stufe 2');
  const s = camp(M);
  const t = makeBuilding(s, 'crossbow', 20, 12);
  t.ups = [2, 1];
  s.buildings.push(t);
  assert.equal(challengeValue(s, c), 2);
  t.ups = [3, 1];
  assert.equal(challengeValue(s, c), 3);
});

test('save v15 -> v16: a running match gets the challenge; one that already broke it keeps that', () => {
  const s = camp(K);
  delete s.challenge;
  s.saveVersion = 15;
  const back = deserialize(serialize(s));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.deepEqual(back.challenge, { broken: false, wave: 0 });
  const many = camp(K);
  delete many.challenge;
  many.saveVersion = 15;
  for (let i = 0; i < 5; i++) many.buildings.push(makeBuilding(many, 'depot', 2 + i * 2, 16));
  assert.equal(deserialize(serialize(many)).challenge.broken, true);
});

// Balance: every challenge is reachable with a sensible plan, and it is a real trade-off.
const drop = (list, keys) => list.filter((o) => !keys.some((k) => o[0] === k[0] && o[1] === k[1] && o[2] === k[2]));
const LAB = [...SOLID.slice(0, 9), ['lab', 6, 10], ['research', 'ammoEff'], ['research', 'doubleShift'], ['research', 'depot2'],
  ['research', 'reserve'], ['research', 'masterwork'], ...SOLID.slice(9)];

test('Kohlental: a bot with 4 depots wins and keeps the challenge; the 5-depot bot breaks it', () => {
  const lean = drop(LAB, [['depot', 7, 17], ['crossbow', 5, 17], ['crossbow', 8, 19], ['crossbow', 7, 19], ['crossbow', 9, 19]]);
  const s = playBot(lean, { rules: 'campaign', spend: true });
  assert.equal(s.phase, 'won');
  assert.equal(s.challenge.broken, false);
  const wide = playBot(LAB, { rules: 'campaign', spend: true });
  assert.equal(wide.phase, 'won');
  assert.equal(wide.challenge.broken, true);
});

// Balance 2026-12-01: a real trade-off – the main bot builds 14 crossbows and breaks it; 8 crossbows and the mortars
// still win. Own face 09.12.: the 6 extra crossbows stand on the mole (two in the opening, four after chain B); „wide“ is
// the same plan without the limit (the full SOLID_M keeps gold for chain C and ends with fewer lives).
const EXTRA_BOWS = [['crossbow', 25, 11], ['crossbow', 23, 14], ['crossbow', 29, 12], ['crossbow', 23, 11], ['crossbow', 26, 11], ['crossbow', 31, 14]];
test('Messingküste: a bot with 8 crossbows wins and keeps the challenge; the main bot breaks it', () => {
  const lean = [...drop(OPEN_M, EXTRA_BOWS), ...drop(CHAIN_B_M, EXTRA_BOWS)];
  const s = playBot(lean, { mapId: M, rules: 'campaign', spend: true });
  assert.equal(s.phase, 'won');
  assert.equal(s.challenge.broken, false);
  assert.equal(s.buildings.filter((b) => b.type === 'crossbow').length, 8);
  const wide = playBot([...OPEN_M, ...CHAIN_B_M], { mapId: M, rules: 'campaign', spend: true });
  assert.equal(wide.phase, 'won');
  assert.equal(wide.challenge.broken, true);
  assert.equal(playBot(SOLID_M, { mapId: M, rules: 'campaign', spend: true }).challenge.broken, true);
  // CEO 05.12. ranks + Verbund: both end at 20 ♥ (own face 09.12.) – the limit must not help.
  assert.ok(wide.lives >= s.lives, `the challenge costs lives: ${wide.lives} > ${s.lives}`);
});

// QA 2026-12-01: the advice for unused gold respects the tower limit of the challenge.
test('idle gold names only the crossbows the challenge allows, the rest as upgrades', async () => {
  const { crossbowRoom } = await import('../src/sim/challenge.js');
  const { summarize, idleGold } = await import('../src/sim/stats.js');
  const s = createState(1, 'kupferschlucht', 'normal', 'campaign');
  assert.equal(crossbowRoom(s), 4);
  s.gold = 1e5;
  for (const [c, r] of [[18, 8], [25, 8], [21, 6]]) assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok);
  assert.equal(crossbowRoom(s), 1);
  s.phase = 'lost'; s.lives = 0; s.gold = 788;
  assert.deepEqual(summarize(s).idle, { gold: 788, towers: 1, limited: true });
  assert.equal(crossbowRoom({ ...s, challenge: { broken: true } }), Infinity, 'a broken challenge sets no limit');
  assert.equal(crossbowRoom(createState(1, 'rostfluss', 'normal', 'campaign')), Infinity, 'a depot limit is no tower limit');
  assert.deepEqual(idleGold(788, 0, 20, 0), { gold: 788, towers: 0, limited: true });
});
