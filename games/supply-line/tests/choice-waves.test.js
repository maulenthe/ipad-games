// Ernte 08.12. (CEO, „Keine Welle ohne Wahl“, Spaß 7 → 8): from wave 6 the waves of Bergpass, Salzküste and Frostsee ask for
// another answer every few waves – only the enemies per wave changed, no new rule. tests/choice-map.mjs measures it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { EN } from '../src/lang/en.js';
import { createState } from '../src/sim/state.js';
import { surgeTypes, newEnemyTypes } from '../src/sim/waves.js';
import { threatLine, enemyLine } from '../src/hints.js';
import { previewRow } from '../src/wavebar.js';
import { measure, CHOICE_LIVES } from './choice-map.mjs';

test('surge: a known type in far greater numbers is marked once, like a new type', () => {
  const salt = createState(1, 'salzkueste', 'normal', 'campaign');
  assert.deepEqual(surgeTypes(6, salt), ['swarm'], '24 swarms after 8');
  assert.deepEqual(newEnemyTypes(9, salt), ['beetle']);
  assert.deepEqual(newEnemyTypes(12, salt), ['flyer']);
  assert.deepEqual(surgeTypes(15, salt), ['beetle'], '15 beetles after 5');
  assert.deepEqual(surgeTypes(16, salt), []);
  const frost = createState(1, 'frostsee', 'normal', 'campaign');
  assert.deepEqual(surgeTypes(8, frost), ['flyer']);
  assert.deepEqual(surgeTypes(13, frost), ['swarm']);
  assert.deepEqual(surgeTypes(9, createState(1, 'kohlental', 'normal', 'campaign')), [], 'the usual growth is no surge');
  const row = previewRow({ type: 'swarm', count: 32, surge: true });
  assert.equal(row.surge, true);
  assert.equal(previewRow({ type: 'beetle', count: 4, fresh: true, surge: true }).surge, false, 'new wins over more');
});

test('the line names the danger in words first – the problem, not the answer (DE and EN)', () => {
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
  assert.equal(threatLine(s, 'beetle', false), 'Bolzen prallen ab · Panzerung 4 · kostet 2 ♥');
  assert.equal(threatLine(s, 'swarm', false), 'Einzelschüsse kommen nicht nach');
  // QA 07.12. (Frostsee W8): an air type names the towers of the map that hit it, and no line names a build.
  assert.equal(threatLine(s, 'airship', false), 'nur Armbrüste treffen es · Panzerung 3 · kostet 2 ♥');
  assert.equal(threatLine(s, 'beetle', true), 'Bolzen prallen ab · Panzerung 4 · kostet 2 ♥', 'with advice: still no build');
  const frost = createState(1, 'frostsee', 'normal', 'campaign');
  assert.equal(threatLine(frost, 'flyer', true), 'nur Armbrüste und Flak treffen sie');
  const coal = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(threatLine(coal, 'flyer', false), enemyLine(coal, 'flyer', false), 'only crossbows: flying is no special danger');
  assert.ok(EN.config.preview.dangerAir.flyer.includes('{list}'));
  assert.equal(threatLine(s, 'colossus', false), enemyLine(s, 'colossus', false), 'no danger text: the old line');
  for (const type of [...Object.keys(CONFIG.preview.danger), ...Object.keys(CONFIG.preview.dangerAir)]) {
    assert.ok(CONFIG.enemies[type], type);
    assert.ok(EN.config.preview.danger[type] ?? EN.config.preview.dangerAir[type], `EN ${type}`);
    for (const mapId of ['salzkueste', 'frostsee', 'kohlental']) {
      const line = threatLine(createState(1, mapId, 'normal', 'campaign'), type);
      assert.ok(line.length <= 90, `${mapId} ${type}: ${line}`);
      assert.doesNotMatch(line, /undefined/);
    }
  }
});

// Bergpass, Salzküste, Ausgeschöpft and Frostsee left the list on 08.12.: own shape (SL 1.1 Punkt 7); „Keine Welle ohne Wahl“
// is not rolled out further. Their bot tests (bergpass, salzkueste, ausgeschoepft, frostsee .test.js) measure the new shapes.
for (const [mapId, most] of [['vorposten', 3], ['hafenfestung', 2]]) {
  test(`${mapId}: from wave 6 at most ${most} waves in a row without a choice; ≤ 150 gold idle from wave 9`, (t) => {
    // v0.288: measured with the plain depot stages – this checks the waves, not the Weiche (Hafenfestung has it since
    // v0.288; with Umschlag the W14 mortar answer saves 2 ♥ instead of 3, the bot itself wins with 15 ♥).
    const ways = CONFIG.depotBranches;
    CONFIG.depotBranches = [];
    t.after(() => { CONFIG.depotBranches = ways; });
    const { rows: all, end } = measure(mapId);
    assert.equal(end.phase, 'won');
    // v0.237: „Keine Welle ohne Wahl“ is not rolled out further (Gesellschafter 07.12.) – the rule holds for the waves
    // of the old plan; the late waves before the finale are measured by the bot tests of each map.
    const late = CONFIG.campaign.late.c2.waves.length;
    const rows = all.filter((r) => r.wave < CONFIG.maps[mapId].campaign.waves.length - late);
    let gap = 0;
    let run = 0;
    for (const r of rows) { run = r.choice ? 0 : run + 1; gap = Math.max(gap, run); }
    const picks = rows.filter((r) => r.choice);
    assert.ok(gap <= most, `${gap} waves in a row without a choice`);
    assert.ok(picks.every((r) => r.saved >= CHOICE_LIVES));
    assert.ok(new Set(picks.map((r) => r.best.replace(/×\d+/, ''))).size >= 2, 'more than one kind of answer');
    for (const r of rows) if (r.wave >= 9 && r.gold != null) assert.ok(r.gold <= 150, `W${r.wave}: ${r.gold} gold`);
    t.diagnostic(picks.map((r) => `W${r.wave} ${r.best} +${r.saved} ♥`).join(' · '));
  });
}
