// QA 09.12. (Ausgeschöpft W12, v0.293.1): no extractor on a worked-out field, and the supply hint never asks for more
// extractors than the challenge allows or than fields with reserve left. When nothing can be built, it names the
// Sparwerk way (raw goods still arrive) or a depot towards the next field.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { getMap } from '../src/sim/map.js';
import { fieldIndexAt } from '../src/sim/reserves.js';
import { ammoBalance, fixFor } from '../src/sim/supply.js';
import { CONFIG } from '../src/config.js';

// Four sawmills (the challenge limit) on the two small forests next to the HQ.
const OPEN = [['sawmill', 13, 8], ['boltshop', 13, 11], ['crossbow', 15, 9], ['crossbow', 12, 7],
  ['sawmill', 14, 8], ['boltshop', 14, 11], ['crossbow', 14, 7], ['sawmill', 8, 10], ['sawmill', 9, 10]];

function atLimit() {
  const s = playBot(OPEN, { mapId: 'ausgeschoepft', rules: 'campaign', untilWave: 3 });
  s.gold = 2000;
  return s;
}

test('a sawmill cannot stand on a worked-out forest', () => {
  const s = atLimit();
  assert.equal(checkPlacement(s, 'sawmill', 8, 11).ok, true, 'reserve left: buildable');
  s.reserves[fieldIndexAt(getMap(s.mapId), 8, 11)] = 0;
  const r = checkPlacement(s, 'sawmill', 8, 11);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'Feld leer – 0 Holz');
  assert.equal(applyAction(s, { type: 'build', building: 'sawmill', col: 8, row: 11 }).ok, false);
});

test('the fix never asks for sawmills beyond the challenge (4/4)', () => {
  const s = atLimit();
  const fix = fixFor(s, 'bolts', [], 0, 500);
  assert.ok(!fix || !fix.types.includes('sawmill'), JSON.stringify(fix));
  // with room (one sawmill demolished) it may ask for one more, not three
  const one = s.buildings.find((b) => b.type === 'sawmill' && b.col === 9);
  s.buildings.splice(s.buildings.indexOf(one), 1);
  const fix2 = fixFor(s, 'bolts', [], 0, 500);
  assert.ok(fix2?.types.includes('sawmill'));
  assert.equal(fix2.counts[fix2.types.indexOf('sawmill')], 1);
});

test('nothing to build: Sparwerk while wood arrives, else a depot to the next forest', () => {
  const s = atLimit();
  const bal = ammoBalance(s, 'boltshop', { bolts: 9999 });
  assert.ok(bal.made > 0 && !bal.fix, JSON.stringify(bal));
  const spar = CONFIG.factoryWays.find((w) => w.tiers[0].free);
  assert.match(bal.alt.text, new RegExp(`${spar.name} an 2 Werkstätten`));
  assert.equal(bal.alt.cost, 2 * spar.tiers[0].cost);
  // every field next to the HQ is dry: no wood, the way is a depot
  const map = getMap(s.mapId);
  for (const [c, r] of [[13, 8], [8, 10]]) s.reserves[fieldIndexAt(map, c, r)] = 0;
  for (const b of s.buildings) if (b.type === 'sawmill') b.status = 'depleted';
  const dry = ammoBalance(s, 'crossbow', { bolts: 9999 });
  assert.equal(dry.made, 0, JSON.stringify(dry));
  assert.equal(dry.alt.text, 'Depot zum nächsten Feld: Wald');
});
