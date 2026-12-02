// QA 2026-12-02: the upgrade card shows the chain balance like the build hint – made vs. need with the upgrade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot } from './helpers.js';
import { upgradeBalance, ammoBalance } from '../src/sim/supply.js';
import { buildingAt } from '../src/sim/buildings.js';
import { applyAction } from '../src/sim/actions.js';
import { chainView } from '../src/ui.js';

const THIN = [['sawmill', 23, 11], ['boltshop', 20, 9], ['crossbow', 18, 8], ['crossbow', 25, 8], ['crossbow', 21, 6],
  ['crossbow', 18, 11], ['crossbow', 25, 11], ['crossbow', 22, 6]];

test('Ausbau-Bilanz: gleiche Herstellung und gleicher Bedarf wie der Bau-Hinweis, Kadenz braucht mehr', () => {
  const s = playBot(THIN, { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 2 });
  const b = buildingAt(s, 25, 11);
  const bal = ammoBalance(s, 'crossbow');
  const up = upgradeBalance(s, b, 1); // Kadenz: more shots, more bolts
  assert.equal(up.good, 'bolts');
  assert.equal(up.made, bal.made);
  assert.ok(Math.abs(up.need - bal.need) <= 1, `${up.need} ≈ ${bal.need}`);
  assert.ok(up.withUp > up.need, 'Kadenz erhöht den Bedarf');
  // After the upgrade the build hint counts the same need as the card promised.
  s.gold += 500;
  assert.ok(applyAction(s, { type: 'upgradeTower', id: b.id, path: 1 }).ok);
  assert.ok(Math.abs(ammoBalance(s, 'crossbow').need - up.withUp) <= 1);
});

test('Ausbau-Karte: „zu wenig“ mit Rat, „reicht“ ohne, nichts ohne Mehrbedarf', () => {
  const short = chainView({ good: 'bolts', made: 60, need: 50, withUp: 70, fix: { types: ['sawmill'], gain: 30 } });
  assert.equal(short.short, true);
  assert.deepEqual(short.fix.types.map((t) => t.type), ['sawmill']);
  assert.deepEqual([short.from, short.to, short.made], [50, 70, 60]);
  const ok = chainView({ good: 'bolts', made: 90, need: 50, withUp: 70 });
  assert.equal(ok.short, false);
  assert.equal(ok.fix, null);
  assert.equal(chainView({ good: 'bolts', made: 60, need: 50, withUp: 50 }), null);
  assert.equal(chainView(null), null);
});

test('Ausbau-Bilanz: null für Türme ohne nächste Stufe und Gebäude ohne Munition', () => {
  const s = playBot(THIN, { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 1 });
  assert.equal(upgradeBalance(s, buildingAt(s, 23, 11), 0), null);
  const b = buildingAt(s, 18, 8);
  b.ups = [9, 0];
  assert.equal(upgradeBalance(s, b, 0), null);
});
