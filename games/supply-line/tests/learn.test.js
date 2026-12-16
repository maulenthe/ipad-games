// SL-022: staged learning on Kohlental – chain, then network, then research, then tower upgrades.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement, buildingAt } from '../src/sim/buildings.js';
import { checkResearch } from '../src/sim/tech.js';
import { checkTowerUpgrade } from '../src/sim/towers.js';
import { learnStages, learnBlock } from '../src/sim/learn.js';
import { DT } from './helpers.js';

const camp = (mapId = 'kohlental') => createState(1, mapId, 'normal', 'campaign');
const sentences = (t) => t.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;

test('learning stages are data: valid ids, triggers and short texts', () => {
  const stages = CONFIG.maps.kohlental.campaign.learn;
  assert.deepEqual(stages.map((s) => s.id), ['network', 'veterans', 'upgrade', 'research', 'bonds', 'airway']); // CEO 05.12.: ranks + Verbund; POLISH 1: lab after wave 5; QA-Spaß 16.12.: air route
  for (const st of stages) {
    for (const o of st.opens) assert.ok(CONFIG.buildings[o] || o === 'research' || o === 'upgrade', `${st.id}: ${o}`);
    assert.ok(st.when.built ? CONFIG.buildings[st.when.built] : Number.isInteger(st.when.after), st.id);
    assert.ok(CONFIG.buildings[st.icon], `${st.id}: icon`);
    for (const k of ['locked', 'title', 'text', 'tip']) assert.ok(st[k], `${st.id}.${k}`);
    assert.ok(sentences(st.text) <= 2 && sentences(st.tip) <= 2, `${st.id}: at most 2 sentences (STANDARDS §10)`);
  }
});

test('the depot opens with the first crossbow and stays open', () => {
  const s = camp();
  assert.equal(checkPlacement(s, 'depot', 10, 11).ok, false);
  assert.match(checkPlacement(s, 'depot', 10, 11).reason, /Armbrust/);
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 }).ok);
  step(s, DT);
  assert.equal(s.learned.network, true);
  assert.ok(checkPlacement(s, 'depot', 10, 11).ok);
  applyAction(s, { type: 'demolish', id: buildingAt(s, 9, 5).id });
  step(s, DT);
  assert.equal(learnBlock(s, 'depot'), null, 'tearing the crossbow down does not close the network again');
});

test('tower upgrades open after wave 4, research after wave 5 (POLISH 1: the lab card comes when it is needed)', () => {
  const s = camp();
  s.fp = 500;
  s.gold = 5000;
  applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  const xb = buildingAt(s, 9, 5);
  step(s, DT);
  assert.equal(checkPlacement(s, 'lab', 6, 10).ok, false);
  assert.match(checkResearch(s, 'ammoEff').reason, /Welle 5/);
  assert.equal(checkTowerUpgrade(s, xb, 0).rule, 'learn');
  s.wave = 4; s.phase = 'build';
  step(s, DT);
  assert.ok(checkTowerUpgrade(s, xb, 0).ok);
  assert.ok(learnBlock(s, 'research'), 'research still closed after wave 4');
  s.wave = 5; s.phase = 'wave';
  step(s, DT);
  assert.ok(learnBlock(s, 'research'), 'still closed while wave 5 runs');
  s.phase = 'build';
  step(s, DT);
  assert.ok(checkResearch(s, 'ammoEff').ok);
  assert.ok(checkPlacement(s, 'lab', 6, 10).ok);
});

test('Messingküste and classic matches have everything from the start', () => {
  // CEO 05.12.: the only card on Messingküste explains the switches and locks nothing.
  assert.deepEqual(learnStages(camp('messingkueste')).map((st) => [st.id, st.opens.length]), [['switches', 0]]);
  const c = createState(1, 'kohlental');
  assert.equal(learnStages(c).length, 0);
  assert.ok(checkPlacement(c, 'depot', 10, 11).ok);
});

test('a v14 campaign save opens the stages its match has passed', () => {
  const s = camp();
  delete s.learned;
  s.saveVersion = 14;
  s.wave = 5;
  const back = deserialize(serialize(s));
  assert.equal(back.saveVersion, SAVE_VERSION);
  // CEO 05.12.: ranks open after wave 3; POLISH 1 (07.12.): the lab after wave 5
  assert.deepEqual(back.learned, { veterans: true, upgrade: true, research: true });
});

test('the tutorial asks for a building only after its stage has opened', () => {
  const steps = CONFIG.tutorial.steps;
  for (const st of CONFIG.maps[CONFIG.tutorialMap].campaign.learn) {
    const ask = steps.findIndex((x) => x.build && st.opens.includes(x.build));
    if (ask < 0) continue;
    assert.ok(st.when.built, `${st.id}: the tutorial needs a build trigger`);
    assert.ok(steps.findIndex((x) => x.build === st.when.built) < ask, `${st.id}: trigger before the tutorial step`);
  }
});

test('every stage card names what its tip says: „Wann?“ only for a moment, else „So geht’s:“', () => {
  for (const [id, map] of Object.entries(CONFIG.maps)) {
    for (const st of map.campaign?.learn ?? []) {
      assert.ok(['Wann?', 'So geht’s:'].includes(st.tipHead), `${id}/${st.id}: tipHead`);
      if (st.tipHead === 'Wann?') assert.match(st.tip, /\b(wenn|jetzt|sobald|bevor|ab Welle)\b/i, `${id}/${st.id}: a „Wann?“ tip names a moment`);
    }
  }
});
