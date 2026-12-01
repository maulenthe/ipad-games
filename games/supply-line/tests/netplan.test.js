// SL-023: network planning – what a new depot adds, depot suggestions, supply route of a tower.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork } from '../src/sim/network.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { depotGain, gainLabel, depotSuggestions, supplyRoute, suggestionText } from '../src/netplan.js';
import { placementPreview } from '../src/placement.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });

function rich() {
  const s = createState(1, 'kohlental');
  s.gold = 99999;
  return s;
}

test('depot gain: lists only tiles the network does not cover yet and does not change the state', () => {
  const s = rich();
  const rev = s.netRev;
  const before = getNetwork(s);
  const g = depotGain(s, 'depot', 10, 11);
  assert.ok(g.connected);
  assert.ok(g.count > 0, 'a depot at the edge adds tiles');
  for (const [c, r] of g.tiles) assert.equal(before.covered(c, r), false);
  assert.equal(s.netRev, rev);
  assert.equal(s.buildings.some((b) => b.id === -1), false);
  // After building, exactly these tiles are covered.
  assert.ok(build(s, 'depot', 10, 11).ok);
  const after = getNetwork(s);
  for (const [c, r] of g.tiles) assert.equal(after.covered(c, r), true);
  assert.match(gainLabel(g), /^\+\d+ Felder/);
});

test('depot gain: a depot next to the HQ adds less than one at the edge of the network', () => {
  const s = rich();
  const hq = s.buildings.find((b) => b.type === 'hq');
  const inner = depotGain(s, 'depot', hq.col + 2, hq.row);
  const edge = depotGain(s, 'depot', 10, 11);
  assert.ok(inner.count < edge.count);
});

test('placement preview of a depot carries the gain and a label', () => {
  const s = rich();
  const p = placementPreview(s, 'depot', 10, 11);
  assert.ok(p.ok);
  assert.ok(p.gain && p.gain.count > 0);
  assert.equal(typeof p.label, 'string');
  const bad = placementPreview(s, 'depot', 0, 0);
  assert.equal(bad.ok, false);
  assert.equal(bad.gain, null);
});

test('depot suggestions: 1–3 valid, distinct spots that add tiles, best first', () => {
  const s = rich();
  const list = depotSuggestions(s, 'depot');
  assert.ok(list.length >= 1 && list.length <= CONFIG.netplan.suggestions);
  const rad = CONFIG.buildings.depot.depot.radius;
  for (let i = 0; i < list.length; i++) {
    const sg = list[i];
    assert.ok(checkPlacement(s, 'depot', sg.col, sg.row).ok);
    assert.ok(sg.score >= CONFIG.netplan.minScore);
    assert.ok(depotGain(s, 'depot', sg.col, sg.row).count > 0);
    if (i) assert.ok(list[i - 1].score >= sg.score);
    for (let j = 0; j < i; j++) assert.ok(Math.hypot(list[j].col - sg.col, list[j].row - sg.row) > rad);
  }
  assert.deepEqual(depotSuggestions(s, 'crossbow'), [], 'only depots get suggestions');
});

test('depot suggestions: an offline building pulls the suggestion towards it', () => {
  const s = rich();
  const fresh = depotGain(s, 'depot', 10, 11).tiles; // tiles only this depot covers
  assert.ok(build(s, 'depot', 10, 11).ok);
  const dep = s.buildings.find((b) => b.type === 'depot');
  // A crossbow on such a tile, then the depot is torn down: the crossbow is offline.
  let tower = null;
  for (const [c, r] of fresh) {
    if (build(s, 'crossbow', c, r).ok) { tower = s.buildings[s.buildings.length - 1]; break; }
  }
  assert.ok(tower, 'found a tower spot in the depot radius');
  assert.ok(applyAction(s, { type: 'demolish', id: dep.id }).ok);
  assert.equal(getNetwork(s).online(tower), false);
  const list = depotSuggestions(s, 'depot');
  assert.ok(list.some((sg) => sg.reason === 'online'), 'one suggestion reconnects the tower');
  const best = list.find((sg) => sg.reason === 'online');
  const g = depotGain(s, 'depot', best.col, best.row);
  assert.ok(g.online.some((o) => o.id === tower.id && o.tower));
  assert.match(gainLabel(g), /Turm versorgt/);
});

test('supply route: tower ammo comes from the workshop over the depots, bottleneck = busiest depot', () => {
  const s = rich();
  assert.ok(build(s, 'sawmill', 11, 7).ok);
  assert.ok(build(s, 'boltshop', 10, 9).ok);
  assert.ok(build(s, 'crossbow', 9, 5).ok);
  const bow = s.buildings.find((b) => b.type === 'crossbow');
  const shop = s.buildings.find((b) => b.type === 'boltshop');
  const hq = s.buildings.find((b) => b.type === 'hq');
  hq.store.bolts = 0; // HQ is empty: the workshop is the only real source
  shop.output.bolts = 5;
  const sr = supplyRoute(s, bow);
  assert.equal(sr.good, 'bolts');
  assert.equal(sr.online, true);
  assert.equal(sr.src, shop);
  assert.ok(sr.depots.length >= 1);
  assert.ok(sr.pts.length >= 4);
  assert.equal(sr.bottleneck, null);
  // A depot on the route at full load is the bottleneck – while the tower lacks ammo in a wave.
  sr.depots[0].load = CONFIG.logistics.loadFull + 0.1;
  s.phase = 'wave';
  bow.status = 'noAmmo';
  const again = supplyRoute(s, bow);
  assert.equal(again.bottleneck, sr.depots[0]);
  assert.equal(again.level, 'full');
  // Buildings without inputs have no supply route.
  assert.equal(supplyRoute(s, hq), null);
});

test('CEO 2026-11-30: a suggestion and the build preview name the resource fields they add', () => {
  const NAME = { forest: 'Wald', ore: 'Erz', coal: 'Kohle', oil: 'Öl', copper: 'Kupfer' };
  const s = createState(1, 'kohlental'); // depot open from the start
  const list = depotSuggestions(s);
  const x = list.find((o) => o.reason === 'path' && o.resTiles);
  assert.ok(x, 'one of the first suggestions also reaches forest');
  assert.equal(suggestionText(x), `${x.spots} Turmplätze · ${Object.entries(x.resTiles).map(([n, k]) => `${k} ${NAME[n]}`).join(' · ')}`);
  for (const o of list) if (!o.resTiles && o.reason === 'path') assert.equal(suggestionText(o), `${o.spots} Turmplätze`);
  const label = gainLabel(depotGain(s, 'depot', x.col, x.row));
  assert.match(label, /\d+ Turmplätze/);
  for (const [n, k] of Object.entries(depotGain(s, 'depot', x.col, x.row).resources)) assert.ok(label.includes(`${k} ${NAME[n]}`), label);
});
