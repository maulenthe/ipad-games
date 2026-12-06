// SLC-018 Wiederholbare Forschung (Endlos II): 3 nodes that can be researched again and again in endless mode.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { waveCount } from '../src/sim/waves.js';
import { techAllowed, techCost, techLevel, checkResearch, recipeTime } from '../src/sim/tech.js';
import { talentMul } from '../src/sim/talents.js';
import { techNodeView } from '../src/techview.js';
import { techDelta } from '../src/techdelta.js';
import { migrate } from '../src/sim/migrate.js';
import { serialize, deserialize } from '../src/sim/save-format.js';

const T = CONFIG.tech;
const REPEAT = Object.keys(T.nodes).filter((id) => T.nodes[id].repeat);
const endless = (mapId = 'eisenkessel', rules = 'campaign') => {
  const s = createState(1, mapId, 'normal', rules);
  s.endless = true;
  s.wave = waveCount(s) + 1;
  return s;
};

test('three repeatable nodes, one per branch, each with a factor and an English text', () => {
  assert.equal(REPEAT.length, 3);
  assert.deepEqual(new Set(REPEAT.map((id) => T.nodes[id].branch)), new Set(T.branches.map((b) => b.id)));
  for (const id of REPEAT) {
    const fx = T.nodes[id].fx;
    assert.ok(Object.values(fx).every((f) => f > 1 && f <= 1.1), `${id}: a small step per level`);
    assert.deepEqual(T.nodes[id].requires, []);
  }
  assert.ok(T.repeatGrowth > 1);
});

test('only in endless mode – campaign, free play and the victory wave do not offer them', () => {
  for (const rules of ['campaign', 'classic']) {
    const s = createState(1, 'eisenkessel', 'normal', rules);
    for (const id of REPEAT) assert.equal(techAllowed(s, id), false, `${rules} ${id}`);
    s.endless = true;
    for (const id of REPEAT) assert.equal(techAllowed(s, id), true, `${rules} endless ${id}`);
  }
  const off = endless();
  off.modifiers = ['noResearch'];
  for (const id of REPEAT) assert.equal(checkResearch(off, id).ok, false, '„Ohne Forschung“ holds');
});

test('every level costs more FP, raises the level and applies the factor once more', () => {
  const s = endless();
  s.fp = 100000;
  let price = 0;
  for (let l = 0; l < 4; l++) {
    const cost = techCost(s, 'gunnery');
    assert.ok(cost > price, 'the price rises');
    price = cost;
    const fp = s.fp;
    assert.equal(applyAction(s, { type: 'research', node: 'gunnery' }).ok, true);
    assert.equal(s.fp, fp - cost);
    assert.equal(techLevel(s, 'gunnery'), l + 1);
  }
  assert.equal(techCost(s, 'gunnery'), Math.round(T.nodes.gunnery.cost * T.repeatGrowth ** 4));
  assert.ok(Math.abs(talentMul(s, 'damage') - T.nodes.gunnery.fx.damage ** 4) < 1e-9);
  assert.equal(s.tech.gunnery, undefined, 'never „erforscht“ – it stays open');
  assert.equal(checkResearch(s, 'gunnery').ok, true);
  s.fp = 0;
  assert.match(checkResearch(s, 'gunnery').reason, /Forschungspunkte/);
});

test('Förderung makes every works faster, Umschlag carriers and depots, each level on top of the others', () => {
  const s = endless();
  s.fp = 100000;
  const bolt = recipeTime(s, { type: 'boltshop' });
  const saw = recipeTime(s, { type: 'sawmill' });
  applyAction(s, { type: 'research', node: 'output' });
  applyAction(s, { type: 'research', node: 'output' });
  const f = T.nodes.output.fx.speed ** 2;
  assert.ok(Math.abs(recipeTime(s, { type: 'boltshop' }) - bolt / f) < 1e-9);
  assert.ok(Math.abs(recipeTime(s, { type: 'sawmill' }) - saw / f) < 1e-9, 'raw material too');
  applyAction(s, { type: 'research', node: 'haulage' });
  assert.ok(Math.abs(talentMul(s, 'carrierSpeed') - T.nodes.haulage.fx.carrierSpeed) < 1e-9);
  assert.ok(Math.abs(talentMul(s, 'throughput') - T.nodes.haulage.fx.throughput) < 1e-9);
});

test('the node shows its level and the next effect before → after', () => {
  const s = endless();
  s.fp = 100000;
  applyAction(s, { type: 'research', node: 'gunnery' });
  const v = techNodeView({ state: 'ok', cost: techCost(s, 'gunnery'), repeat: true, level: 1 });
  assert.equal(v.badge, '1');
  assert.match(v.button.label, /2/);
  assert.equal(techNodeView({ state: 'ok', cost: 120, repeat: true, level: 0 }).badge, '');
  const rows = techDelta(s, 'gunnery');
  assert.equal(rows.length, 2, 'Gesamt + Schaden Armbrust');
  assert.deepEqual(rows[0], { label: 'Gesamt', before: '+10 %', after: '+21 %' });
  assert.notEqual(rows[1].before, rows[1].after);
});

test('levels survive save and load; old saves get none', () => {
  const s = endless();
  s.techLevel = { output: 2, gunnery: 1 };
  assert.deepEqual(deserialize(serialize(s)).techLevel, { output: 2, gunnery: 1 });
  const old = structuredClone(s);
  delete old.techLevel;
  old.saveVersion = 33;
  assert.deepEqual(migrate(old).techLevel, {});
});

test('Säule 7 (CEO 06.12.): a level is a felt step – +10 % each, the card shows the whole bonus before and after', () => {
  for (const id of ['output', 'haulage', 'gunnery']) {
    for (const v of Object.values(CONFIG.tech.nodes[id].fx)) assert.ok(v >= 1.1, `${id}: ${v}`);
  }
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  assert.deepEqual(techDelta(s, 'gunnery')[0], { label: 'Gesamt', before: '+0 %', after: '+10 %' });
  s.techLevel = { gunnery: 2 };
  assert.deepEqual(techDelta(s, 'gunnery')[0], { label: 'Gesamt', before: '+21 %', after: '+33 %' });
  assert.ok(!techDelta(s, 'drillYard').some((r) => r.label === 'Gesamt'), 'only repeatable nodes add up');
});
