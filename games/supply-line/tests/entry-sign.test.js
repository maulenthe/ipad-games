// QA 2026-12-01 (Kupferschlucht): the entrance has a sign at the screen edge like the gate („Anmarsch“), so the
// player sees where the enemies come from, also when the entrance lies under a HUD button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { getMap, entriesOf, entrySpot } from '../src/sim/map.js';
import { gateSigns, entryName } from '../src/gatesign.js';

test('every map has an entrance on the map, one per distinct start point', () => {
  for (const id of Object.keys(CONFIG.maps)) {
    const map = getMap(id);
    const list = entriesOf(map);
    assert.ok(list.length >= 1, id);
    for (const e of list) {
      assert.ok(e.x > 0 && e.y > 0 && e.x < map.cols && e.y < map.rows, `${id}: entrance inside the map`);
    }
    const starts = new Set(map.routes.map((r) => `${r.pts[0]}`));
    assert.equal(list.length, starts.size, id);
  }
  // Kupferschlucht: the path starts at the bottom left.
  const k = entrySpot(getMap('kupferschlucht'));
  assert.ok(k.x < 6 && k.y > 20);
});

test('the entrance is called „Anmarsch“, on maps with piers it has the pier name', () => {
  assert.equal(entryName(getMap('kupferschlucht'), 0), 'Anmarsch');
  assert.equal(entryName(getMap('messingkueste'), 1), 'Südsteg');
});

test('an entrance under a HUD button gets a sign at the edge of the free area, with its kind', () => {
  const box = { l: 20, r: 1160, t: 80, b: 620 };
  const view = { l: 0, r: 1180, t: 0, b: 820 };
  const hud = [{ left: 10, top: 720, right: 210, bottom: 810 }]; // „Netz-Ansicht“ and „Forschung“
  const s = { x: 120, y: 760 };
  const [sign] = gateSigns([{ route: 0, name: 'Anmarsch', kind: 'entry', s }], box, [], view, hud);
  assert.equal(sign.kind, 'entry');
  assert.equal(sign.y, box.b);
  assert.ok(sign.angle > 0, 'the arrow points down to the entrance');
  // Free on screen: no sign.
  assert.equal(gateSigns([{ route: 0, name: 'Anmarsch', kind: 'entry', s: { x: 600, y: 700 } }], box, [], view, hud).length, 0);
  // A gate sign keeps its kind.
  assert.equal(gateSigns([{ route: 0, name: 'Tor', s: { x: 1179, y: 10 } }], box, [], view, hud)[0].kind, 'gate');
});
