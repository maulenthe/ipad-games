// Threat alerts (threatalerts.js, moved out of main.js, Code-Atlas Scheibe 9): pure functions of the state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { threatAim, threatDepot, threatJam, sabotageAlert, thawAlert, convoyAlert, convoyRoute, netHint } from '../src/threatalerts.js';

test('a quiet map: no threat line, no rings, no convoy', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(sabotageAlert(s), null);
  assert.equal(thawAlert(s), null);
  assert.equal(convoyAlert(s), null);
  assert.equal(convoyRoute(s, 1), -1);
  assert.equal(threatAim(s), null);
  assert.equal(threatDepot(s), null);
  assert.equal(threatJam(s), null);
  assert.match(netHint(s), /^Netz: /);
});

test('Vorposten: the link over the path is named before the saboteur wave, and only in the build phase', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.gold = 5000;
  for (const [col, row] of [[9, 11], [12, 11], [15, 11], [18, 11], [21, 11]]) assert.ok(applyAction(s, { type: 'build', building: 'depot', col, row }).ok);
  s.wave = 6; // wave 7 brings saboteurs
  const line = sabotageAlert(s);
  assert.equal(line?.id, 'sabotage');
  assert.match(line.text, /Saboteure in Welle 7/);
  assert.equal(`link:${threatAim(s)}`, line.focus, 'the ring on the map is the link of the line');
  s.phase = 'wave';
  assert.equal(threatAim(s), null, 'no ring while the wave runs');
});

test('Hafenfestung: a convoy in the next wave is announced with its path', () => {
  const s = createState(1, 'hafenfestung', 'normal', 'campaign');
  s.wave = 3; // wave 4 brings the first wagon
  assert.ok(convoyRoute(s, 4) >= 0);
  const line = convoyAlert(s);
  assert.equal(line?.focus, 'convoy:');
  assert.match(line.text, /Tross in Welle 4/);
});
