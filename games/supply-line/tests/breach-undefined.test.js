// QA 2026-12-04 (Ausgeschöpft W12): the defeat text showed „undefined“ twice – a worked-out field (link.depleted)
// had no `none` and no `build`. Every missing-link kind must give whole sentences.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { linkAdvice } from '../src/sim/supply.js';
import { breachReport } from '../src/sim/breach.js';


test('linkAdvice: every maker and every kind has whole sentences', () => {
  const ids = Object.keys(CONFIG.buildings).filter((id) => CONFIG.buildings[id].recipe?.out);
  assert.ok(ids.length >= 3);
  for (const maker of ids) {
    const good = Object.keys(CONFIG.buildings[maker].recipe.out)[0];
    for (const kind of [{}, { depleted: true }]) {
      const a = linkAdvice({ good, maker, ...kind });
      for (const key of ['lack', 'none', 'build', 'act', 'text']) {
        assert.ok(typeof a[key] === 'string' && a[key].length > 3, `${maker} ${JSON.stringify(kind)} ${key}`);
        assert.doesNotMatch(a[key], /undefined/);
      }
    }
    const off = linkAdvice({ good, maker, offline: true });
    for (const key of ['lack', 'act', 'text']) assert.doesNotMatch(off[key], /undefined/);
  }
});

test('Ausgeschöpft: empty forests → the end text is one whole sentence chain without „undefined“', () => {
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  const saw = makeBuilding(s, 'sawmill', hq.col + 3, hq.row + 3);
  saw.status = 'depleted';
  s.buildings.push(saw, makeBuilding(s, 'boltshop', hq.col - 3, hq.row));
  const tower = makeBuilding(s, 'crossbow', hq.col + 2, hq.row);
  tower.status = 'noAmmo';
  tower.ammo = 0;
  s.buildings.push(tower);
  s.netRev = (s.netRev ?? 0) + 1;
  s.lives = 0;
  const r = breachReport(s);
  assert.doesNotMatch(`${r.title} ${r.text}`, /undefined/);
  assert.equal(r.reason, 'ammo');
  assert.equal(r.icon, 'sawmill');
  assert.match(r.text, /^Die Wälder an deinem Netz sind leer\. Deine Armbrüste hatten keine Bolzen, denn Holz fehlt\. Reiß die leeren Werke ab/);
});
