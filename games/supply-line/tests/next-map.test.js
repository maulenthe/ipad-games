// Gesellschafter: „Will ich nach einer Karte sofort die nächste starten?“ – after a victory the end screen
// starts the next campaign map directly, with its new idea and challenge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { campaignOrder, enterVictory, mapAfter } from '../src/campaign.js';

test('after a victory the next campaign map is free and comes next', () => {
  const v = enterVictory({}, {}, 'kohlental', 'normal', 20, 20, true);
  assert.equal(mapAfter(v.stars, {}, 'kohlental'), 'messingkueste');
});

test('no next map before its predecessor is won, on the last map, or outside the campaign', () => {
  assert.equal(mapAfter({}, {}, 'kohlental'), null);
  const order = campaignOrder();
  let stars = {};
  for (const id of order) stars = enterVictory(stars, {}, id, 'normal', 20, 20, true).stars;
  assert.equal(mapAfter(stars, {}, order[order.length - 1]), null);
  assert.equal(mapAfter(stars, {}, 'nowhere'), null);
});

test('every campaign map names its new idea in one short line', () => {
  for (const id of campaignOrder()) {
    const idea = CONFIG.maps[id].idea;
    assert.ok(idea && idea.length <= 40, `${id}: idea fits the button (${idea})`);
  }
});

test('the victory end screen has a main button „Weiter: <Karte> ›“ with preview in one line', () => {
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/campaignwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /pic, el\('b', \{\}, t\('Weiter: \{name\} ›', \{ name: n\.name \}\)\)\);/); // Clean-Pass 2026-12-03
  assert.match(ui, /drawMapPlan\(pic, n\.id/); // QA 2026-12-01: the same plan as in the campaign
  assert.match(ui, /next: \(\) => nextButton\(opts\.next, host\)/); // Fehler 03.12.: buttons from endButtonIds
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endflow.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 35
  assert.match(main, /next: nextView\(\)/);
  // A won save opens behind the main menu: endless mode closes the menu (no toast over the menu).
  assert.match(main, /if \(!r\.ok\) return;\n\s+closeTitle\(\);/);
});

test('Sieg-Fahrt (CEO-Ja 07.12.): „Weiter“ always opens the Feldzug with the next map, its level and the won map', () => {
  assert.equal(CONFIG.campaign.victoryRide, undefined, 'no switch any more');
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/campaignwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /\n\s+host\.openCampaign\(.*\{ pick: n\.id, diff: n\.difficulty, ride: true, from: n\.from \}\);\n\s+\};/);
  assert.doesNotMatch(ui, /n\.start\(\)/, 'no branch that starts the map directly');
  assert.match(ui, /t\('Neue Front: \{name\}'/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endflow.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 35
  assert.doesNotMatch(main, /victoryRide/);
  assert.match(main, /from: state\.mapId, \/\/ the won map/);
});
