// Morning report: every damaged building says clearly where it stood.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { pointOnPath } from '../src/sim/map.js';
import { damageLabel, noteDamage, openNightReport, recordNightReport } from '../src/sim/night-report.js';
import { place } from './helpers.js';

test('a damaged wall names the road it stands on, with its slot for the map', () => {
  const state = createState(1, 'normal', 'graupass');
  const path = state.paths[state.wave.attacks[0].pathId];
  const wall = place(state, 'palisade', pointOnPath(path, path.length - 200));
  assert.equal(wall?.pathId, path.id);
  // Hits from another road still name the road the wall stands on.
  state.nightReport = openNightReport(state);
  noteDamage(state, (path.id + 1) % state.paths.length, 30, wall.id);
  recordNightReport(state);
  const row = state.report.damagedBuildings.find(({ slot }) => slot === wall.id);
  assert.ok(row);
  assert.equal(row.kind, 'wall');
  assert.equal(damageLabel(row), `${row.name} an der Straße nach ${path.name}`);
});

test('other buildings name the road the attack came from', () => {
  const row = { name: 'Bogenturm', kind: 'build', direction: 'Bachfurt' };
  assert.equal(damageLabel(row), 'Bogenturm · Angriff aus Bachfurt');
  assert.equal(damageLabel({ ...row, multipleDirections: true }), 'Bogenturm · vor allem aus Bachfurt');
  assert.equal(damageLabel({ name: 'Haus' }), 'Haus');
});
