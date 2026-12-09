// SL-055 map 8 "Ausgeschöpft": the new idea is finite resource fields (src/sim/reserves.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { mapFields } from '../src/sim/fields.js';
import { fieldIndexAt, reserveInfo, reserveText, fieldsLeft, newlyEmpty } from '../src/sim/reserves.js';
import { recipeTime } from '../src/sim/tech.js';
import { isMapUnlocked } from '../src/campaign.js';
import { challengeOf, challengeText } from '../src/sim/challenge.js';
import { statusMark } from '../src/marks.js';
import { missingLink, linkAdvice } from '../src/sim/supply.js';
import { migrate } from '../src/sim/migrate.js';
import { DT, run, playBot } from './helpers.js';
import { PASSIVE_A, MAIN_A, STAY_A, worksFrom } from './bots-ausg.js';

const ID = 'ausgeschoepft';
const camp = () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.gold = 1e5;
  return s;
};
const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const near = (s) => fieldIndexAt(getMap(ID), 13, 8); // the 2-tile forest right of the HQ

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
  assert.ok(build(s, 'sawmill', 13, 8).ok);
  assert.ok(build(s, 'boltshop', 13, 11).ok);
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
  assert.ok(build(s, 'sawmill', 8, 10).ok);
  assert.ok(build(s, 'sawmill', 9, 10).ok);
  assert.ok(build(s, 'boltshop', 10, 12).ok);
  const i = fieldIndexAt(getMap(ID), 8, 10);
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

test('loading a v40 Ausgeschöpft match starts it again on the new shape; other maps keep their match', () => {
  const old = createState(7, ID, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 12, row: 6 }); // stood where the path is now
  old.wave = 9;
  old.saveVersion = 40;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'rostfluss', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 40;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});

// Own face (SL 1.1 Punkt 7, 08.12.): the steps of an open-pit mine – the path only goes right and down until the pit
// floor, so no tile sees two lanes (the old loop let one tower guard two rows).
test('Ausgeschöpft is a staircase: five steps down, then back along the pit floor', () => {
  const p = CONFIG.maps[ID].path;
  const floor = p.findIndex(([c, r], k) => k > 0 && c < p[k - 1][0]);
  for (let k = 1; k < floor; k++) assert.ok(p[k][0] >= p[k - 1][0] && p[k][1] >= p[k - 1][1], `step ${k} goes right or down`);
  assert.ok(floor >= 9, 'at least four steps before the floor');
  assert.equal(getMap(ID).terrainAt(30, 3), TERRAIN.water, 'the flooded pit up on the right');
});

test('Ausgeschöpft: passive loses, staying put loses, wandering wins on normal and easy in 24–46 minutes', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 } }; // Ernte 08.12.: gold above the next order goes into tiers
  const passive = playBot(PASSIVE_A, { mapId: ID, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  const stay = playBot(STAY_A, opts);
  assert.equal(stay.phase, 'lost', `staying next to the HQ must not win (wave ${stay.wave})`);
  t.diagnostic(`Passiv: Welle ${passive.wave} · Bleiben: Welle ${stay.wave}`);
  let main = null;
  for (const difficulty of ['normal', 'easy']) {
    // Probe „Werk mit Weiche“ (09.12.): the main bot puts its works on Sparwerk from wave 12 (factory-way.test.js)
    const r = playBot(MAIN_A, { ...opts, difficulty, each: worksFrom(12) });
    assert.equal(r.phase, 'won', `${difficulty}: wave ${r.wave}, lives ${r.lives}`);
    const min = r.time / 60;
    assert.ok(min >= 24 && min <= 46, `${difficulty}: ${min.toFixed(1)} min`);
    assert.equal(r.challenge.broken, false, 'at most 4 sawmills kept');
    assert.ok(r.reserves.filter((x) => x === 0).length >= 3, 'the network moved on from worked-out fields');
    t.diagnostic(`${difficulty}: ${min.toFixed(1)} min, ${r.lives} Leben`);
    if (difficulty === 'normal') main = r;
  }
  // SL-052 probe „Störsender“ (waves 10, 12, 14): carriers in its radio hole stand still. Own shape (08.12.): the
  // lives with and without the radio hole are no longer a clean measure (18 ♥ with, 13 ♥ with harmless jammers – the
  // match runs at the edge of the HP cliff), so the test checks that jammers do stop the wandering network
  // (the rule itself: jammer.test.js).
  assert.ok((main.stats.jammed ?? 0) >= 20, `jammers stop carriers of the wandering network (${main.stats.jammed})`);
});

// QA-Spaß 08.12. (6/10: „Ich sehe keinen Tagebau“): every tread of the path is the lip of a bench; the pit falls to the floor.
test('Ausgeschöpft: the benches of the pit – one per tread, deeper to the bottom, the HQ in the valley', async () => {
  const { terraceLevel } = await import('../src/slopeview.js');
  const map = getMap('ausgeschoepft');
  const treads = [];
  for (let r = 0; r < map.rows; r++) {
    let n = 0;
    for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === TERRAIN.path) n++;
    if (n > 2) treads.push(r);
  }
  assert.deepEqual(map.terraces, treads, 'one lip under each tread of the path');
  assert.deepEqual([0, 2, 9, 22, 25].map((r) => terraceLevel(map, r)), [0, 1, 2, 4, 5]);
  assert.equal(getMap('kohlental').terraces, null, 'only the pit has benches');
});
