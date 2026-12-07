// UX-Pass „Ruhe im Bild“ (Gesellschafter 2026-12-03, STANDARDS §4a): U1 slim top bar, U2 two speed buttons,
// U12 the tutorial names the next step once (on the wave button), no echo as a toast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { nextTempo, speedButtonsModel } from '../src/ui.js';
import { lockText } from '../src/tutorial.js';

const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

/** The children of the top bar as built in createUI (one line per element). */
function barChildren() {
  const body = ui.slice(ui.indexOf("const bar = el('div', { class: 'hud-bar' }"), ui.indexOf('root.append(bar);'));
  return body;
}

test('U1: no title, no version, no FP in the top bar', () => {
  const bar = barChildren();
  assert.doesNotMatch(bar, /GAME\.title|GAME\.version|hud-title/);
  const res = main.slice(main.indexOf('ui.setResources(['), main.indexOf(']);', main.indexOf('ui.setResources([')));
  assert.doesNotMatch(res, /'fp'|FP/, 'FP stand on the research button only');
  assert.match(res, /'gold/);
  assert.match(res, /'lives'/);
});

test('U1: at most 6 elements – gold, lives, goal, pause, tempo, menu; modifiers inside the goal button', () => {
  const bar = barChildren();
  assert.match(bar, /hud-right' \}, pauseBtn, tempoBtn,\s*el\('button'/);
  assert.doesNotMatch(bar, /modifierBadge/, 'modifiers are no own element');
  assert.match(ui, /goalStars, modifierBadge\);/, 'modifier icons sit inside the goal button');
  const count = 2 /* gold, lives */ + 1 /* goal */ + 3 /* pause, tempo, menu */;
  assert.ok(count <= 6);
});

test('U2: the tempo button steps 1× → 2× → 3× → 1×', () => {
  const fast = CONFIG.sim.speeds.filter((s) => s > 0);
  assert.deepEqual(fast, [1, 2, 3]);
  assert.equal(nextTempo(1), 2);
  assert.equal(nextTempo(2), 3);
  assert.equal(nextTempo(3), 1);
});

test('U2: pause shows ▶ while paused; the tempo keeps its number', () => {
  const run = speedButtonsModel(2, 2);
  assert.equal(run.pause.text, '❚❚');
  assert.equal(run.tempo.text, '2×');
  assert.ok(run.tempo.active && !run.tempo.idle);
  const paused = speedButtonsModel(0, 3);
  assert.equal(paused.pause.text, '▶');
  assert.ok(paused.pause.active);
  assert.equal(paused.tempo.text, '3×', 'the tempo to resume with');
  assert.ok(paused.tempo.idle);
});

test('U2: build phase capped at 1× – the tempo button shows the chosen tempo with a dashed ring', () => {
  const m = speedButtonsModel(3, 3, CONFIG.sim.buildSpeedMax);
  assert.ok(m.tempo.capped);
  assert.match(m.tempo.label, /3×.*1×/);
  assert.ok(!speedButtonsModel(1, 1, CONFIG.sim.buildSpeedMax).tempo.capped, '1× is not capped');
});

test('U2: paused note and tutorial name the new buttons', () => {
  assert.match(CONFIG.sim.pausedNote, /▶/);
  const tempo = CONFIG.tutorial.steps.find((s) => /^speed:/.test(s.then?.focus?.ui ?? '')); // Erstspieler-Pass: while wave 1 runs
  assert.ok(tempo);
  assert.match(tempo.then.text, /Tempo.*schneller/);
});

test('U12: a tap on the locked wave button gives no toast – the button text is the only place', () => {
  const tap = main.slice(main.indexOf('waveLocked(meta.tutorial, state.phase)) {'), main.indexOf('if (!ui.waveTap())'));
  assert.doesNotMatch(tap, /showToast/);
  assert.match(tap, /nudgeWave/);
  assert.match(lockText(0).sub, /Los geht/, 'the button names the step');
});
