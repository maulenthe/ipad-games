// Netzlicht (ART.md A/B, layer 3): light only where the network reaches – one lamp per connected depot and HQ,
// a new lamp grows in CONFIG.netLight.grow seconds, chapter I stays without dusk (except the living-ways probe).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { netRadius } from '../src/sim/network.js';
import { netLightOn, lightSources } from '../src/netlight.js';

const L = CONFIG.netLight;

test('Netzlicht is on in chapter II and on the living-ways probe, off on the other chapter I maps', () => {
  for (const id of ['bergpass', 'salzkueste', 'ausgeschoepft', 'vorposten', 'hafenfestung']) {
    assert.equal(netLightOn(createState(1, id, 'normal', 'campaign')), true, id);
  }
  assert.equal(netLightOn(createState(1, 'kohlental', 'normal', 'campaign')), !!CONFIG.maps.kohlental.ways);
  for (const id of ['messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel']) {
    assert.equal(netLightOn(createState(1, id, 'normal', 'campaign')), false, id);
  }
});

test('every HQ is a lamp with radius netRadius + pad', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  const { list, growing } = lightSources(s);
  const hqs = s.buildings.filter((b) => b.type === 'hq');
  assert.equal(list.length, hqs.length);
  assert.equal(growing, false);
  for (const b of hqs) {
    const l = list.find((x) => x.id === b.id);
    assert.ok(Math.abs(l.r - (netRadius(s, b) + L.pad)) < 1e-9);
  }
});

test('a new depot opens its circle in grow seconds (ease-out); an unconnected depot gives no light', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  s.gold = 9999;
  const hq = s.buildings.find((b) => b.type === 'hq');
  // A depot next to the HQ (in reach) and one far away (not connected).
  let near = null;
  for (let d = 3; d < 8 && !near; d++) {
    for (const [c, r] of [[hq.col + d, hq.row], [hq.col - d, hq.row], [hq.col, hq.row + d], [hq.col, hq.row - d]]) {
      if (applyAction(s, { type: 'build', building: 'depot', col: c, row: r }).ok) { near = s.buildings.at(-1); break; }
    }
  }
  assert.ok(near, 'depot near the HQ');
  const born = new Map([[hq.id, -1e9], [near.id, 10]]);
  const full = netRadius(s, near) + L.pad;
  const at = (now) => lightSources(s, born, now);
  assert.equal(at(10).list.find((x) => x.id === near.id).r, 0);
  assert.equal(at(10).growing, true);
  const half = at(10 + L.grow / 2).list.find((x) => x.id === near.id).r;
  assert.ok(half > full / 2 && half < full, `ease-out: ${half} of ${full}`);
  assert.equal(at(10 + L.grow + 1e-6).growing, false);
  assert.ok(Math.abs(at(10 + L.grow + 1e-6).list.find((x) => x.id === near.id).r - full) < 1e-9);

  // A depot far from the network (placed directly: the build action only allows depots inside the network).
  const far = { ...near, id: 9999, col: 34, row: 20 };
  s.buildings.push(far);
  s.netRev++;
  assert.ok(far, 'far depot');
  assert.equal(lightSources(s).list.some((x) => x.id === far.id), false);
});
