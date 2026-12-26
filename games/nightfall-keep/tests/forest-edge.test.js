// NK-182: forests have bays and tongues; the ground rules, the paths and the picture follow the same edge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { checkGround, forestGap, forestReach, groundAt, inForest, terrainOf } from '../src/sim/terrain.js';
import { blockedAt } from '../src/sim/detour.js';
import { TEXT } from '../src/texts.js';

const TAU = Math.PI * 2;
const forests = Object.values(CONFIG.campaigns).flatMap((c) => c.terrain?.forests ?? []);

test('forest edge: never beyond the old circle, never deeper than the lobe depth, and no circle', () => {
  const L = CONFIG.map.forestLobes;
  assert.ok(forests.length > 10);
  for (const f of forests) {
    const reach = Array.from({ length: 72 }, (_, i) => forestReach(f, i / 72 * TAU));
    for (const d of reach) assert.ok(d <= f[2] + 1e-9 && d >= f[2] * (1 - L.depth) - 1e-9, `${f} ${d}`);
    // A visible bay: the edge comes in by at least an eighth of the radius somewhere.
    assert.ok(Math.max(...reach) - Math.min(...reach) > f[2] / 8, `forest ${f} looks like a circle`);
  }
});

test('forest edge: the same forest keeps its shape (deterministic, from its position)', () => {
  const f = forests[0];
  assert.equal(forestReach(f, 1.234), forestReach([...f], 1.234));
  assert.notEqual(forestReach(forests[0], 0) / forests[0][2], forestReach(forests[1], 0) / forests[1][2]);
});

test('forest edge: in a bay the ground is open, paths go through it, and a woodcutter may build at its edge', () => {
  const state = createState(1, 'normal', 'graupass');
  const T = terrainOf(state);
  // The deepest bay of a forest in the village ground.
  const f = T.forests.reduce((a, b) => (Math.hypot(a[0], a[1]) - a[2] < Math.hypot(b[0], b[1]) - b[2] ? a : b));
  let a = 0;
  for (let i = 0; i < 144; i++) if (forestReach(f, i / 144 * TAU) < forestReach(f, a)) a = i / 144 * TAU;
  const d = (forestReach(f, a) + f[2]) / 2; // inside the old circle, outside the new edge
  const [x, y] = [f[0] + Math.cos(a) * d, f[1] + Math.sin(a) * d];
  assert.ok(forestGap([f], x, y) > 0);
  assert.notEqual(groundAt(T, x, y), 'forest');
  assert.equal(blockedAt(T, [], x, y), groundAt(T, x, y) !== 'meadow' && groundAt(T, x, y) !== 'hill');
  // Deep inside it is forest: no building, no path.
  assert.equal(groundAt(T, f[0], f[1]), 'forest');
  assert.equal(checkGround(state, T, 'house', f[0], f[1]), TEXT.no.forest);
  assert.equal(blockedAt(T, [], f[0], f[1]), true);
  // Right at the bay's edge the woodcutter finds his forest.
  const e = forestReach(f, a) + T.nearRadius / 2;
  const [ex, ey] = [f[0] + Math.cos(a) * e, f[1] + Math.sin(a) * e];
  if (groundAt(T, ex, ey) === 'meadow') assert.doesNotMatch(String(checkGround(state, T, 'lumber', ex, ey)), /Waldrand/);
});

test('forest edge: the fast inside check agrees with the edge distance', () => {
  for (let i = 0; i < 4000; i++) {
    const f = forests[i % forests.length];
    const a = i * 2.399; const d = f[2] * (0.5 + (i % 97) / 97 * 0.7);
    const [x, y] = [f[0] + Math.cos(a) * d, f[1] + Math.sin(a) * d];
    assert.equal(inForest(forests, x, y), forestGap(forests, x, y) < 0, `${x},${y}`);
  }
});
