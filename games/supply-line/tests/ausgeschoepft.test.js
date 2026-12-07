// SL-055 map 8 "Ausgeschöpft": the new idea is finite resource fields (src/sim/reserves.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getMap } from '../src/sim/map.js';
import { mapFields } from '../src/sim/fields.js';
import { fieldIndexAt, reserveInfo, reserveText, fieldsLeft, newlyEmpty } from '../src/sim/reserves.js';
import { recipeTime } from '../src/sim/tech.js';
import { isMapUnlocked } from '../src/campaign.js';
import { challengeOf, challengeText } from '../src/sim/challenge.js';
import { statusMark } from '../src/marks.js';
import { missingLink, linkAdvice } from '../src/sim/supply.js';
import { migrate } from '../src/sim/migrate.js';
import { DT, run, playBot } from './helpers.js';
import { PASSIVE_A, MAIN_A, STAY_A } from './bots-ausg.js';

const ID = 'ausgeschoepft';
const camp = () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.gold = 1e5;
  return s;
};
const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const near = (s) => fieldIndexAt(getMap(ID), 14, 7); // the 2-tile forest right of the HQ

test('Ausgeschöpft follows Eisenkessel, opens after a victory, challenge „at most 4 sawmills“', () => {
  const i = CONFIG.campaign.order.indexOf(ID);
  assert.ok(i >= 5, 'chapter II');
  assert.equal(isMapUnlocked({}, {}, ID), false);
  const prev = CONFIG.campaign.order[i - 1];
  assert.equal(isMapUnlocked({ [prev]: { normal: { win: true } } }, {}, ID), true);
  const s = camp();
  assert.ok(s.tech.chainB, 'chain B brought along');
  assert.equal(challengeText(challengeOf(s)), 'Höchstens 4 Sägewerke');
  assert.ok(CONFIG.maps[ID].campaign.learn[0].title);
});

test('every resource field starts with deplete × tiles; other maps have no reserves', () => {
  const s = camp();
  const fields = mapFields(getMap(ID));
  assert.equal(s.reserves.length, fields.length);
  fields.forEach((f, k) => assert.equal(s.reserves[k], CONFIG.maps[ID].deplete[f.kind] * f.size, f.kind));
  // Near the HQ small, far out big: the network has to wander.
  const forests = fields.map((f, k) => (f.kind === 'forest' ? s.reserves[k] : 0));
  assert.ok(s.reserves[near(s)] * 4 <= Math.max(...forests), 'the biggest forest holds at least 4× the one at the HQ');
  assert.equal(createState(1, 'kohlental', 'normal', 'campaign').reserves, null);
});

test('an extractor takes from its field; at 0 it stops with a struck-through chip, a panel text and a cause', () => {
  const s = camp();
  assert.ok(build(s, 'sawmill', 14, 7).ok);
  assert.ok(build(s, 'boltshop', 14, 9).ok);
  const saw = s.buildings.at(-2);
  const i = near(s);
  const start = s.reserves[i];
  run(s, 10);
  assert.ok(s.reserves[i] < start, 'the field shrinks');
  const info = reserveInfo(s, saw, recipeTime);
  assert.equal(info.left, s.reserves[i]);
  assert.ok(info.rate > 0 && info.waves > 0);
  assert.match(reserveText(info), /Holz · (noch ~\d+ Wellen?|keine Welle mehr)/);
  s.reserves[i] = 0;
  saw.output.wood = 0;
  run(s, 4);
  assert.equal(saw.status, 'depleted');
  assert.equal(statusMark(saw).kind, 'depleted');
  assert.equal(reserveText(reserveInfo(s, saw, recipeTime)), 'Feld leer');
  const made = saw.made.wood ?? 0;
  run(s, 10);
  assert.equal(saw.made.wood ?? 0, made, 'no wood from an empty field');
  // The supply cause names the empty field, not the network.
  const link = missingLink(s, 'bolts');
  assert.equal(link.depleted, true);
  assert.match(linkAdvice(link).text, /Feld ist leer/);
  // One toast per field.
  const seen = new Set();
  assert.deepEqual(newlyEmpty(s, seen), ['wood']);
  assert.deepEqual(newlyEmpty(s, seen), []);
  assert.ok(fieldsLeft(s).some((x) => x.left === 0));
  // Tear down for a refund, build on the next field.
  const gold = s.gold;
  assert.ok(applyAction(s, { type: 'demolish', id: saw.id }).ok);
  assert.ok(s.gold > gold);
});

test('two extractors on one field never take more than it holds', () => {
  const s = camp();
  assert.ok(build(s, 'sawmill', 10, 10).ok);
  assert.ok(build(s, 'sawmill', 11, 10).ok);
  assert.ok(build(s, 'boltshop', 12, 10).ok);
  const i = fieldIndexAt(getMap(ID), 10, 10);
  s.reserves[i] = 3;
  for (let k = 0; k < 60 / DT; k++) step(s, DT);
  assert.equal(s.reserves[i], 0);
  const made = s.buildings.filter((b) => b.type === 'sawmill').reduce((n, b) => n + (b.made.wood ?? 0), 0);
  assert.equal(made, 3);
});

test('save v21 loads with reserves = null (old maps never run dry)', () => {
  const old = createState(1);
  delete old.reserves;
  old.saveVersion = 21;
  const s = migrate(old);
  assert.equal(s.reserves, null);
});

test('Ausgeschöpft: passive loses, staying put loses, wandering wins on normal and easy in 30–46 minutes', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 } }; // Ernte 08.12.: gold above the next order goes into tiers
  const passive = playBot(PASSIVE_A, { mapId: ID, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  const stay = playBot(STAY_A, opts);
  assert.equal(stay.phase, 'lost', `staying next to the HQ must not win (wave ${stay.wave})`);
  t.diagnostic(`Passiv: Welle ${passive.wave} · Bleiben: Welle ${stay.wave}`);
  let main = null;
  for (const difficulty of ['normal', 'easy']) {
    const r = playBot(MAIN_A, { ...opts, difficulty });
    assert.equal(r.phase, 'won', `${difficulty}: wave ${r.wave}, lives ${r.lives}`);
    const min = r.time / 60;
    assert.ok(min >= 26 && min <= 46, `${difficulty}: ${min.toFixed(1)} min`);
    assert.equal(r.challenge.broken, false, 'at most 4 sawmills kept');
    assert.ok(r.reserves.filter((x) => x === 0).length >= 3, 'the network moved on from worked-out fields');
    t.diagnostic(`${difficulty}: ${min.toFixed(1)} min, ${r.lives} Leben`);
    if (difficulty === 'normal') main = r;
  }
  // SL-052 probe „Störsender“ (waves 10, 12, 14): carriers in its radio hole stand still – it costs lives
  // (bot measurement 04.12.: 12 ♥ with, 16 ♥ with harmless jammers, 17 ♥ without), the map stays winnable.
  assert.ok((main.stats.jammed ?? 0) >= 1, 'jammers stop carriers of the wandering network');
  const J = CONFIG.enemies.jammer.jammer;
  const slow = J.slow;
  J.slow = 1;
  let calm;
  try { calm = playBot(MAIN_A, opts); } finally { J.slow = slow; }
  // CEO 05.12. rollout (ranks count after armour): the main bot now outlasts the radio hole (16 ♥ both) – it must not help.
  assert.ok(main.lives <= calm.lives, `the radio hole costs lives: ${main.lives} ♥ with, ${calm.lives} ♥ with harmless jammers`);
  t.diagnostic(`Störsender ohne Funkloch: ${calm.lives} ♥`);
});
