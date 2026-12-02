// QA 2026-12-02 (Rostfluss W12/W14): one demand in wave preview, build hint and upgrade card – measured with full
// supply, so it does not wander when the player only builds more production. A large gap names number and price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { forecastRun } from '../src/sim/forecast.js';
import { ammoBalance, upgradeBalance, fixFor, fixAdvice } from '../src/sim/supply.js';
import { supplyAdvice } from '../src/netplan.js';
import { needLine } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';
import { chainView, priceText } from '../src/ui.js';

// Same thin chain as forecast.test.js: one sawmill and one bolt shop for six crossbows on Kupferschlucht.
const THIN = [['sawmill', 23, 11], ['boltshop', 20, 9], ['crossbow', 18, 8], ['crossbow', 25, 8], ['crossbow', 21, 6],
  ['crossbow', 18, 11], ['crossbow', 25, 11], ['crossbow', 22, 6]];

function thin() {
  const s = playBot(THIN, { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 5 });
  s.gold += 2000;
  for (const [c, r] of [[18, 8], [25, 8], [21, 6], [18, 11]]) {
    const b = buildingAt(s, c, r);
    for (const p of [0, 0, 1, 1]) assert.ok(applyAction(s, { type: 'upgradeTower', id: b.id, path: p }).ok);
  }
  return s;
}

/** Builds `building` on the first free tile that allows it; true on success. */
function buildAnywhere(s, building) {
  for (let r = 0; r < s.world.rows; r++) {
    for (let c = 0; c < s.world.cols; c++) if (applyAction(s, { type: 'build', building, col: c, row: r }).ok) return true;
  }
  return false;
}

test('Bedarf bleibt gleich, wenn ich nur mehr herstelle (volle Versorgung gemessen)', () => {
  const s = thin();
  const f1 = forecastRun(s);
  assert.equal(f1.ok, false);
  assert.ok(f1.needs.bolts > 0);
  assert.equal(f1.demand.need, f1.needs.bolts);
  s.gold += 1000;
  for (let i = 0; i < 2; i++) { assert.ok(buildAnywhere(s, 'sawmill')); assert.ok(buildAnywhere(s, 'boltshop')); }
  const f2 = forecastRun(s);
  assert.ok(ammoBalance(s, 'crossbow').made > f1.demand.made, 'die Kette macht jetzt mehr');
  assert.equal(f2.needs.bolts, f1.needs.bolts, 'der Bedarf wandert nicht mit der Herstellung');
});

test('Eine Zahl: Vorschau, Bau-Hinweis und Ausbau-Karte zeigen denselben Bedarf', () => {
  const s = thin();
  const f = forecastRun(s);
  const need = f.needs.bolts;
  assert.equal(needLine(f.demand), `Braucht ca. ${need} Bolzen/min, du machst ${f.demand.made}`);
  const hint = ammoBalance(s, 'crossbow', f.needs);
  assert.equal(hint.need, need);
  assert.equal(hint.measured, true);
  assert.ok(hint.withNew > need, 'eine neue Armbrust braucht mehr');
  const tower = s.buildings.find((b) => b.type === 'crossbow' && upgradeBalance(s, b, 0));
  const card = upgradeBalance(s, tower, 0, f.needs);
  assert.equal(card.need, need);
  assert.ok(Number.isFinite(card.withUp) && card.withUp !== card.need, 'the upgrade changes the measured need by its estimate');
  // Without a forecast both fall back to the estimate (supply.fightShare).
  assert.equal(ammoBalance(s, 'crossbow').measured, false);
});

test('Große Lücke: Rat nennt Anzahl und Preis, die Menge schließt die Lücke', () => {
  const s = thin();
  const made = ammoBalance(s, 'crossbow').made;
  const gap = 170;
  const fix = fixFor(s, 'bolts', [], made, gap);
  assert.ok(fix.counts.some((n) => n > 1), JSON.stringify(fix));
  assert.ok(fix.gain >= gap, `+${fix.gain}/min schließt ${gap}`);
  const cost = fix.types.reduce((n, t, i) => n + CONFIG.buildings[t].cost * fix.counts[i], 0);
  assert.equal(fix.cost, cost);
  s.gold = 10000;
  const adv = fixAdvice(s, 'bolts', made, made + gap);
  assert.match(adv.hint, /^Zu wenig Bolzen: \+\d+ Sägewerke?, \+\d+ Werkstätte?n? \(\d+ Gold\)$/);
  assert.ok(adv.hint.includes(`(${cost} Gold)`));
  assert.ok(adv.act.length <= 32, adv.act);
  assert.equal(adv.gain, fix.gain); // QA 2026-12-02: light part of the need bar in the wave preview
  s.gold = 50;
  assert.ok(fixAdvice(s, 'bolts', made, made + gap).hint.endsWith(`(${cost} Gold, fehlen ${cost - 50})`));
  // Upgrade card and build hint show the same counts and price.
  const v = chainView({ good: 'bolts', made, need: made + 20, withUp: made + gap, fix });
  assert.deepEqual(v.fix.types.map((t) => t.text), fix.types.map((t, i) => `+${fix.counts[i]} ${fix.counts[i] > 1 ? CONFIG.supply.plural[t] : CONFIG.buildings[t].short}`));
  assert.equal(v.fix.cost, cost);
  assert.equal(priceText(180, 140), '180 Gold, fehlen 40');
  assert.equal(priceText(180, 500), '180 Gold');
  // A small gap keeps the one step.
  assert.match(fixAdvice(s, 'bolts', made, made + 10).hint, /^Zu wenig Bolzen: baue /);
  // The forecast advice uses the same measured gap.
  const f = forecastRun(s);
  if (f.demand.need > f.demand.made) assert.match(supplyAdvice(s, f), /^Zu wenig Bolzen: (baue |\+\d)/);
});
