// Morning report: every damaged building says clearly where it stood.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { pointOnPath } from '../src/sim/map.js';
import { noteDamage, openNightReport, recordNightReport } from '../src/sim/night-report.js';
import { sideOf } from '../src/sim/morning-choice.js';
import { place } from './helpers.js';
import { TEXT } from '../src/texts.js';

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
  assert.equal(row.direction, sideOf(state, path.id), 'the side of its own road');
  assert.equal(TEXT.report.where('Palisade', row.kind, row.direction, row.multipleDirections), 'Palisade im ' + TEXT.compass[row.direction]);
});

test('other buildings name the road the attack came from', () => {
  const name = TEXT.buildings.archer.name;
  assert.equal(TEXT.report.where(name, 'build', 0, false), `${name} · aus ${TEXT.compass[0]}`);
  assert.equal(TEXT.report.where(name, 'build', 4, true), `${name} · vor allem aus ${TEXT.compass[4]}`);
  assert.equal(TEXT.report.where(name, 'build', null, false), name);
});
