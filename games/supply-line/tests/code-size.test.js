// Code-Atlas (CEO 08.12.): no file over 1500 lines. ui.js reached it with Scheibe 23 (13.12.), render.js with Scheibe 30
// (13.12.), main.js with Scheibe 38 (14.12.) – all must stay there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lines = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n').length;

test('Code-Atlas: ui.js stays at 1500 lines or less; the wave preview, the choice windows and the toast live in their own files', () => {
  assert.ok(lines('ui.js') <= 1500, `ui.js ${lines('ui.js')} lines`);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /import \{ previewNodes \} from '\.\/previewview\.js';/);
  assert.match(ui, /import \{ createChoiceWindows \} from '\.\/choicewindow\.js';/);
  assert.match(ui, /import \{ createToasts \} from '\.\/toastview\.js';/); // Scheibe 16.12.: the toast queue
  assert.doesNotMatch(ui, /function (placeToast|toastRoom|holdToast)\(/);
});

test('Code-Atlas: render.js stays at 1400 lines or less – upgrade moments, build ghost, dry marks, enemies and map text live in their own files', () => {
  assert.ok(lines('render.js') <= 1400, `render.js ${lines('render.js')} lines`);
  const render = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  assert.match(render, /createUpgradeFx\(ctx, \{ zoom: \(\) => zoomNow, lamp: \(\) => socketLamp \}\)/);
  assert.match(render, /createGhostView\(ctx, \{ zoom: \(\) => zoomNow, badge, signs: signQ \}\)/);
  assert.match(render, /import \{ drawDryMarks \} from '\.\/drymarks\.js';/);
  assert.match(render, /createEnemyPass\(ctx, \{ zoom: \(\) => zoomNow, cull, signs: signQ, smoke: \(\) => smokeCol, smokeA: \(\) => smokeA \}\)/);
  assert.match(render, /createSignLayer\(ctx\)/);
  assert.doesNotMatch(render, /function drawGhost|function drawDryMarks|function drawEnemyPass|function drawStatus|function drawLabels|function drawPlateSigns|function pill\(/);
});

test('Code-Atlas: main.js stays at 1500 lines or less – tutorial flow in coachflow.js, debug hooks in devhooks.js, supply line in supplypreview.js, ★ question in steerview.js, end screen in endflow.js, held wave in heldmoment.js, defeat notes in defeatnotes.js, map lines, probe layers, menu camera and „neu“ marks in their own files', () => {
  assert.ok(lines('main.js') <= 1500, `main.js ${lines('main.js')} lines`);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /import \{ createCoachFlow \} from '\.\/coachflow\.js';/);
  assert.match(main, /import \{ installDevHooks, devFrameText \} from '\.\/devhooks\.js';/);
  assert.match(main, /import \{ createSupplyPreview \} from '\.\/supplypreview\.js';/);
  assert.match(main, /import \{ milestoneWindow \} from '\.\/milestoneline\.js';/);
  assert.match(main, /const soonLines = createSoonLines\(\{ state: \(\) => state, flow \}\);/);
  assert.match(main, /const probeViews = createProbeLayers\(/);
  assert.match(main, /const titleCam = createTitleCam\(/);
  assert.match(main, /const fresh = createFreshMarks\(/);
  assert.match(main, /const steer = createSteerView\(\{ state: \(\) => state, fc \}\);/);
  assert.match(main, /import \{ createEndFlow \} from '\.\/endflow\.js';/);
  assert.match(main, /const held = createHeldMoment\(\{ state: \(\) => state, cam, ui: \(\) => ui \}\);/);
  assert.match(main, /import \{ createDefeatNotes \} from '\.\/defeatnotes\.js';/);
  // Scheibe 41 (17.12.): where a „Zeigen ›“ leads – warning line, supply button, cause button, gaps of the network.
  assert.match(main, /const focus = createMapFocus\(\{/);
  assert.doesNotMatch(main, /function (showLink|showJamZone|showConvoy|fixCause|fixGap|pinGap|nextGapDepot|showJammer|gapLine)\(|let gapFix|netPeekUntil/);
  assert.doesNotMatch(main, /function updateTutorial|window\.__game = |function supplyPreview|function steerPreview|function updateSteerTrial|function openEndScreen|function updateRecord|function replayView|let endStars|function updateHeld|function homesNow|let held = |function noteFire|let slowNote|let goldNote|let breach = |function updateSoon|function soonLine|function radioLine|const probeLayers|function devFrame|function showcaseFrame|function driftCamera|function freshMarked/);
});

// Code-Atlas Scheibe 33 (13.12.): the two longest functions of the frame split in parts that say what they do.
const bodyLines = (f, head) => {
  const src = readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n');
  const i = src.findIndex((l) => l.startsWith(head));
  const ind = head.match(/^ */)[0];
  return src.slice(i).findIndex((l) => l === `${ind}}`);
};

test('Code-Atlas: updateUI and drawBuildings stay under 80 lines – wave button, phase change, piece, way and smoke apart', () => {
  assert.ok(bodyLines('main.js', 'function updateUI() {') <= 80, `updateUI ${bodyLines('main.js', 'function updateUI() {')} lines`);
  assert.ok(bodyLines('render.js', '  function drawBuildings(') <= 80, `drawBuildings ${bodyLines('render.js', '  function drawBuildings(')} lines`);
  for (const head of ['function updateWaveButton() {', 'function onPhaseChange() {']) assert.ok(bodyLines('main.js', head) > 0, head);
  for (const head of ['  function drawPiece(', '  function drawWay(', '  function drawSmoke(']) assert.ok(bodyLines('render.js', head) > 0, head);
});

// Code-Atlas Scheibe 34 (13.12.): the frame of a picture is a list of its layers; each layer group is its own function.
test('Code-Atlas: draw() stays under 25 lines – frame setup, ground, net, guides, battle and warnings apart', () => {
  assert.ok(bodyLines('render.js', '  function draw(state, cam, view) {') <= 25, `draw ${bodyLines('render.js', '  function draw(state, cam, view) {')} lines`);
  for (const head of ['  function beginFrame(', '  function drawGround(', '  function drawNetLayer(', '  function drawGuides(', '  function drawBattle(', '  function drawWarnings(']) {
    const n = bodyLines('render.js', head);
    assert.ok(n > 0 && n <= 45, `${head.trim()} ${n} lines`);
  }
});
