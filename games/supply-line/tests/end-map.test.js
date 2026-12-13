import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState, isOver } from '../src/sim/state.js';
import { END_BUTTONS } from '../src/ui.js';

const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const endFlow = readFileSync(new URL('../src/endflow.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('ended matches keep only the statistics control when viewing the map', () => {
  for (const phase of ['won', 'lost']) {
    const state = createState(1);
    state.phase = phase;
    assert.ok(isOver(state));
  }
  assert.equal(END_BUTTONS.look, 'Karte ansehen');
  assert.match(css, /#ui\.end-map > :not\(\.wave-btn\):not\(\.modal\) \{ visibility: hidden; \}/);
  assert.match(ui, /setEndMap\(on\).*root\.classList\.toggle\('end-map', on\)/);
  assert.match(main, /onTap\(x, y\) \{\s*if \(isOver\(state\)\) return/);
  assert.match(endFlow, /function open\(\) \{[^}]*ui\.setEndMap\(false\)/); // Code-Atlas Scheibe 35
  assert.match(main, /ui\.setWave\(t\('Statistik zeigen'\), '', true, false\)/);
});
