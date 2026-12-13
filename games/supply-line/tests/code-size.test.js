// Code-Atlas (CEO 08.12.): no file over 1500 lines. ui.js reached it with Scheibe 23 (13.12.), render.js with Scheibe 30
// (13.12.) – both must stay there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lines = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n').length;

test('Code-Atlas: ui.js stays at 1500 lines or less; the wave preview and the choice windows live in their own files', () => {
  assert.ok(lines('ui.js') <= 1500, `ui.js ${lines('ui.js')} lines`);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /import \{ previewNodes \} from '\.\/previewview\.js';/);
  assert.match(ui, /import \{ createChoiceWindows \} from '\.\/choicewindow\.js';/);
});

test('Code-Atlas: render.js stays at 1400 lines or less – upgrade moments, build ghost, dry marks, enemies and map text live in their own files', () => {
  assert.ok(lines('render.js') <= 1400, `render.js ${lines('render.js')} lines`);
  const render = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  assert.match(render, /createUpgradeFx\(ctx, \{ zoom: \(\) => zoomNow, lamp: \(\) => socketLamp \}\)/);
  assert.match(render, /createGhostView\(ctx, \{ zoom: \(\) => zoomNow, badge, signs: signQ \}\)/);
  assert.match(render, /import \{ drawDryMarks \} from '\.\/drymarks\.js';/);
  assert.match(render, /createEnemyPass\(ctx, \{ zoom: \(\) => zoomNow, cull, signs: signQ, smoke: \(\) => smokeCol \}\)/);
  assert.match(render, /createSignLayer\(ctx\)/);
  assert.doesNotMatch(render, /function drawGhost|function drawDryMarks|function drawEnemyPass|function drawStatus|function drawLabels|function drawPlateSigns|function pill\(/);
});

test('Code-Atlas: main.js shrinks – tutorial flow in coachflow.js, debug hooks in devhooks.js, supply line in supplypreview.js, ★ question in steerview.js', () => {
  assert.ok(lines('main.js') <= 1870, `main.js ${lines('main.js')} lines`);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /import \{ createCoachFlow \} from '\.\/coachflow\.js';/);
  assert.match(main, /import \{ installDevHooks \} from '\.\/devhooks\.js';/);
  assert.match(main, /import \{ createSupplyPreview \} from '\.\/supplypreview\.js';/);
  assert.match(main, /const steer = createSteerView\(\{ state: \(\) => state, fc \}\);/);
  assert.doesNotMatch(main, /function updateTutorial|window\.__game = |function supplyPreview|function steerPreview|function updateSteerTrial/);
});
