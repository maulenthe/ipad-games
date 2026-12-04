// SL-053 Türme mit Charakter – Verbund (probe on map 8 „Ausgeschöpft“, sim/bonds.js, ART.md D5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy, stepTowers } from '../src/sim/combat.js';
import { buildingAt } from '../src/sim/buildings.js';
import { towerStats } from '../src/sim/towers.js';
import { bondOn, bondCount, bondMul, bondBonus, bondPairs, bondPreview } from '../src/sim/bonds.js';
import { confirmPlace } from '../src/placement.js';
import { EN } from '../src/lang/en.js';
import { playBot } from './helpers.js';
import { MAIN_A } from './bots-ausg.js';

const B = CONFIG.bonds;
const ID = 'ausgeschoepft';
const camp = (id = ID) => {
  const s = createState(1, id, 'normal', 'campaign');
  s.gold = 1e5;
  return s;
};
const build = (s, building, col, row) => {
  assert.ok(applyAction(s, { type: 'build', building, col, row }).ok, `${building} at ${col},${row}`);
  return buildingAt(s, col, row);
};

test('bonds only on the probe map; +8 % fire rate per partner, at most 4 partners', () => {
  assert.equal(bondOn(camp()), true);
  assert.equal(bondOn(camp('kohlental')), false, 'maps 1–5 keep their balance');
  assert.deepEqual([0, 1, 2, 4, 6].map((n) => Math.round(bondBonus(n) * 100)), [0, 8, 16, 32, 32]);
  const k = camp('kohlental');
  const a = build(k, 'crossbow', 6, 5);
  build(k, 'crossbow', 7, 5);
  assert.equal(bondCount(k, a), 0);
  assert.equal(bondMul(k, a), 1);
});

test('touching towers of the same kind bond – side by side and diagonally; other kinds and gaps do not', () => {
  const s = camp();
  const a = build(s, 'crossbow', 15, 5);
  assert.equal(bondCount(s, a), 0);
  const side = build(s, 'crossbow', 15, 6);
  assert.equal(bondCount(s, a), 1);
  assert.equal(bondCount(s, side), 1);
  const diag = build(s, 'crossbow', 14, 7 - 3); // (14,4): diagonal to (15,5)
  assert.equal(bondCount(s, a), 2);
  assert.equal(bondCount(s, diag), 1, '(14,4) does not touch (15,6)');
  const gap = build(s, 'crossbow', 13, 5); // one tile left of (14,4)'s column, touches (14,4) diagonally only
  assert.equal(bondCount(s, gap), 1);
  assert.equal(bondCount(s, a), 2, 'two tiles away: no bond');
  build(s, 'boltshop', 16, 6);
  assert.equal(bondCount(s, a), 2, 'a workshop is no partner');
  assert.equal(bondPairs(s).length, 3);
  assert.ok(Math.abs(bondMul(s, a) - (1 + 2 * B.per)) < 1e-9);
});

test('a bonded tower fires faster and so uses more ammo per minute', () => {
  const cooldownOf = (partners) => {
    const s = camp();
    const a = build(s, 'crossbow', 15, 5);
    if (partners) build(s, 'crossbow', 15, 6);
    a.input.bolts = 20;
    spawnEnemy(s, 'runner', 1, 22, 0); // on row 4 near the bend, in reach of (15,5)
    s.enemies.at(-1).hp = 1e6;
    stepTowers(s, 0.01);
    assert.equal(a.shots, 1);
    return a.cooldown;
  };
  const t = towerStats({ type: 'crossbow', ups: [0, 0] });
  const lone = cooldownOf(false);
  const bonded = cooldownOf(true);
  assert.ok(Math.abs(lone - t.interval) < 1e-9, `lone: ${lone}`);
  assert.ok(Math.abs(bonded - t.interval / (1 + B.per)) < 1e-9, `bonded: ${bonded}`);
});

test('the placement preview names the partners and the bonus; the build button says „Verbund +8 %“', () => {
  const s = camp();
  build(s, 'crossbow', 15, 5);
  const p = bondPreview(s, 'crossbow', 15, 6);
  assert.equal(p.partners.length, 1);
  assert.ok(Math.abs(p.bonus - B.per) < 1e-9);
  assert.equal(bondPreview(s, 'mortar', 15, 6).partners.length, 0, 'other kind');
  assert.equal(bondPreview(s, 'sawmill', 15, 6), null, 'no tower');
  assert.equal(bondPreview(camp('kohlental'), 'crossbow', 6, 5), null, 'map without bonds');
  const a = { x: 100, y: 100 };
  const b = { x: 140, y: 140 };
  const plain = confirmPlace(a, b, 1180, 820, true, 50);
  const bonded = confirmPlace(a, b, 1180, 820, true, 50, false, null, 0, 8);
  assert.equal(plain.bond, 0);
  assert.equal(bonded.bond, 8);
  assert.equal(bonded.w, CONFIG.buildConfirm.wWarn, 'room for the second line');
  assert.equal(confirmPlace(a, b, 1180, 820, true, 50, true, null, 0, 8).bond, 0, 'the star warning wins');
});

test('learn card „Neu: Verbund“ names the configured numbers, in German and English', () => {
  const learn = CONFIG.maps[ID].campaign.learn;
  const i = learn.findIndex((l) => l.id === 'bonds');
  assert.ok(i >= 0);
  for (const text of [learn[i].text, EN.config.maps[ID].campaign.learn[i].text]) {
    assert.ok(text.includes(`${Math.round(B.per * 100)} %`), text);
    assert.ok(text.includes(String(B.max)), text);
  }
  for (const de of ['Verbund', 'je Nachbar +{p} % Feuerrate', '+{n} % Feuerrate', 'Verbund +{p} %']) {
    assert.ok(EN.text[de], `English for „${de}“`);
  }
});

test('map 8 with bonds: the main bot still wins in 20–30 minutes and builds at least one bond', () => {
  let bonded = 0;
  const r = playBot(MAIN_A, {
    mapId: ID, rules: 'campaign',
    onWave: (s) => { bonded = Math.max(bonded, bondPairs(s).length); },
  });
  assert.equal(r.phase, 'won', `wave ${r.wave}, lives ${r.lives}`);
  assert.ok(bonded >= 1, 'the bot has bonded towers');
});
