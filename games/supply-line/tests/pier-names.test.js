// QA 2026-12-02 (Eisenkessel v0.76.3, start view 1180 × 820): the fronts stood twice at the right edge – the edge
// signs „Nordfront“/„Südfront“ next to the map names, which were cut („Nordfron“). Every front has one readable name:
// a front with an edge sign shows no name on the map, else the name stands whole inside the view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { signRoutes, pierLabelX, gateSigns } from '../src/gatesign.js';

test('a front with an entry sign at the edge hides its map name', () => {
  const box = { l: 12, r: 1168, t: 80, b: 700 };
  const gates = [
    { route: 0, name: 'Nordfront', kind: 'entry', s: { x: 1300, y: 254 } }, // off screen right
    { route: 1, name: 'Südfront', kind: 'entry', s: { x: 1300, y: 480 } },
    { route: 0, name: 'Nordtor', s: { x: -200, y: 100 } }, // a gate sign does not hide a pier name
  ];
  const signs = gateSigns(gates, box);
  assert.deepEqual(signRoutes(signs), [0, 1]);
  // entrance on screen: no sign, the name stays on the map
  assert.deepEqual(signRoutes(gateSigns([{ route: 1, name: 'Südfront', kind: 'entry', s: { x: 600, y: 480 } }], box)), []);
});

test('the map name stands whole inside the view', () => {
  // name centre near the right edge (world px), half width 40, view 0..1000
  assert.equal(pierLabelX(990, 40, 0, 1000), 960);
  assert.equal(pierLabelX(10, 40, 0, 1000), 40);
  assert.equal(pierLabelX(500, 40, 0, 1000), 500);
  assert.equal(pierLabelX(500, 80, 0, 100), 50); // view narrower than the name: centred
});

test('render draws the pier names each frame with the sign routes from main', () => {
  const render = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  assert.match(render, /drawPierNames\(map, view\.signRoutes, T, cam, view\.labelBox\);/); // Art 17.12.: in the band above the build bar
  assert.doesNotMatch(render, /for \(const p of map\.piers\) g\.fillText/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const watch = readFileSync(new URL('../src/mapwatch.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 15
  assert.match(watch, /view\.signed = signRoutes\(signs\);/);
  assert.match(main, /signRoutes: mapWatch\.view\.signed/);
});
