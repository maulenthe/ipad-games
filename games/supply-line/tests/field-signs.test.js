// CEO 2026-12-01 ("Kartenstart wirkt leer und dunkel"): each free resource field shows one sign with the
// icon of its good. The sign goes away when the field's extractor stands on it; it is faded before research.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { getMap, mapIds, TERRAIN_NAMES } from '../src/sim/map.js';
import { mapFields, fieldSignState, fieldsOpenedBy, fieldSignQuiet } from '../src/sim/fields.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';

test('every map has signs for wood, and each sign stands on its own field', () => {
  for (const id of mapIds()) {
    const map = getMap(id);
    const fields = mapFields(map);
    assert.ok(fields.some((f) => f.good === 'wood'), `${id}: a wood field`);
    for (const f of fields) {
      assert.equal(TERRAIN_NAMES[map.terrainAt(f.col, f.row)], f.kind, `${id}: sign on its field`);
      assert.ok(f.tiles.has(f.row * map.cols + f.col));
      assert.ok(f.size >= CONFIG.fieldSign.minTiles);
      assert.equal(CONFIG.buildings[f.extractor].terrain, f.kind);
    }
    // No tile belongs to two fields.
    const all = fields.reduce((n, f) => n + f.size, 0);
    assert.equal(new Set(fields.flatMap((f) => [...f.tiles])).size, all, `${id}: fields do not overlap`);
  }
});

test('the sign hides when its extractor stands on the field, ore is faded before research', () => {
  const s = createState(1, 'kohlental');
  const map = getMap('kohlental');
  const fields = mapFields(map);
  const woods = fields.filter((f) => f.good === 'wood');
  for (const f of woods) assert.equal(fieldSignState(s, map, f), 'open');
  const ore = fields.find((f) => f.good === 'ore');
  if (ore) assert.equal(fieldSignState(s, map, ore), 'locked', 'mine needs chain B');
  // Build a sawmill on a field tile that is not the sign tile (the first one the rules allow):
  // the whole field counts as used.
  let wood = null;
  for (const f of woods) {
    for (const j of f.tiles) {
      if (j === f.row * map.cols + f.col) continue;
      const before = s.buildings.length;
      const col = j % map.cols;
      applyAction(s, { type: 'build', building: 'sawmill', col, row: (j - col) / map.cols });
      if (s.buildings.length > before) { wood = f; break; }
    }
    if (wood) break;
  }
  assert.ok(wood, 'a sawmill was built');
  assert.equal(fieldSignState(s, map, wood), 'hidden');
  // A building on the sign tile hides it as well.
  const s2 = createState(1, 'kohlental');
  s2.buildings.push({ id: 999, type: 'sawmill', col: wood.col, row: wood.row });
  assert.equal(fieldSignState(s2, map, wood), 'hidden');
});

test('research chain B opens the ore and coal fields of Kohlental and the toast names them', () => {
  const map = getMap('kohlental');
  const opened = fieldsOpenedBy(map, 'chainB');
  assert.deepEqual([...opened].sort(), ['coal', 'ore']);
  assert.deepEqual(fieldsOpenedBy(map, 'depot2'), []);
  const s = createState(1, 'kohlental');
  const ore = mapFields(map).find((f) => f.good === 'ore');
  assert.equal(fieldSignState(s, map, ore), 'locked');
  s.fp = CONFIG.tech.nodes.chainB.cost + 10;
  const r = applyAction(s, { type: 'research', node: 'chainB' });
  assert.ok(r.ok, r.reason);
  assert.equal(fieldSignState(s, map, ore), 'open', 'the sign lights up (render pops it once)');
});

test('a campaign map without the chain shows no sign on its fields (no false promise)', () => {
  const map = getMap('kohlental');
  const s = createState(1, 'kohlental', CONFIG.difficulty.default, 'campaign');
  const ore = mapFields(map).find((f) => f.good === 'ore');
  const wood = mapFields(map).find((f) => f.good === 'wood');
  const allowed = CONFIG.maps.kohlental.campaign?.tech;
  if (allowed && !allowed.includes('chainB')) assert.equal(fieldSignState(s, map, ore), 'hidden');
  assert.equal(fieldSignState(s, map, wood), 'open');
  // Maps that hand out a chain at the start show its fields open.
  for (const id of mapIds()) {
    const m = getMap(id);
    const st = createState(1, id, CONFIG.difficulty.default, 'campaign');
    for (const f of mapFields(m)) {
      const tech = CONFIG.buildings[f.extractor].tech;
      if (tech && st.tech?.[tech]) assert.equal(fieldSignState(st, m, f), 'open', `${id}: ${f.good}`);
    }
  }
});

// Art 2026-12-02: once the player extracts a good, the other fields of that good step back, own buildings stand out.
test('signs of a good the player already extracts are quiet, other goods stay in full', () => {
  const s = createState(1, 'kohlental');
  const map = getMap('kohlental');
  const woods = mapFields(map).filter((f) => f.good === 'wood');
  assert.ok(woods.length >= 2);
  for (const f of woods) assert.equal(fieldSignQuiet(s, f), false, 'no sawmill yet: every wood sign in full');
  const [first, other] = woods;
  const j = [...first.tiles].find((t) => t !== first.row * map.cols + first.col);
  const col = j % map.cols;
  s.buildings.push({ id: 998, type: 'sawmill', col, row: (j - col) / map.cols });
  assert.equal(fieldSignState(s, map, other), 'open', 'the other wood field keeps its sign');
  assert.equal(fieldSignQuiet(s, other), true, '… but quiet');
  for (const f of mapFields(map).filter((x) => x.good !== 'wood')) assert.equal(fieldSignQuiet(s, f), false);
  const F = CONFIG.fieldSign;
  assert.ok(F.quietScale < 1 && F.quietAlpha < 1 && F.quietAlpha > F.otherAlpha, 'quiet, yet visible');
});
