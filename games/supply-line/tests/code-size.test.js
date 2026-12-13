// Code-Atlas (CEO 08.12.): no file over 1500 lines. ui.js reached it with Scheibe 23 (13.12.) – it must stay there.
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

test('Code-Atlas: render.js shrinks – the upgrade moments live in upgradefx.js, the build ghost in ghostview.js, the dry marks in drymarks.js', () => {
  assert.ok(lines('render.js') <= 1650, `render.js ${lines('render.js')} lines`);
  const render = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  assert.match(render, /createUpgradeFx\(ctx, \{ zoom: \(\) => zoomNow, lamp: \(\) => socketLamp \}\)/);
  assert.match(render, /createGhostView\(ctx, \{ zoom: \(\) => zoomNow, badge, labels: labelQ \}\)/);
  assert.match(render, /import \{ drawDryMarks \} from '\.\/drymarks\.js';/);
  assert.doesNotMatch(render, /function drawGhost|function drawDryMarks/);
});

test('Code-Atlas: main.js shrinks – tutorial flow in coachflow.js, debug hooks in devhooks.js, supply line in supplypreview.js', () => {
  assert.ok(lines('main.js') <= 1930, `main.js ${lines('main.js')} lines`);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /import \{ createCoachFlow \} from '\.\/coachflow\.js';/);
  assert.match(main, /import \{ installDevHooks \} from '\.\/devhooks\.js';/);
  assert.match(main, /import \{ createSupplyPreview \} from '\.\/supplypreview\.js';/);
  assert.doesNotMatch(main, /function updateTutorial|window\.__game = |function supplyPreview/);
});
