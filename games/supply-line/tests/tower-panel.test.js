// QA 2026-11-30: tower panel – the ammo cost row has the panel's name and good, a locked upgrade names its reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { upgradeDelta } from '../src/sim/towers.js';
import { lockShort } from '../src/sim/learn.js';

test('upgrade delta: the ammo row is called "Verbrauch" and names the ammo good', () => {
  const tiers = CONFIG.buildings.crossbow.paths[0].tiers;
  let found = null;
  for (let k = 0; k < tiers.length && !found; k++) {
    const d = upgradeDelta('crossbow', [k, 0], 0);
    if (!d) break;
    found = d.rows.find((r) => r.key === 'ammo') ? d : null;
  }
  assert.ok(found, 'a crossbow tier changes the ammo per shot');
  const row = found.rows.find((r) => r.key === 'ammo');
  assert.equal(row.label, 'Verbrauch');
  assert.equal(found.ammo, 'bolts');
  assert.ok(row.to > row.from, 'more bolts per shot is the drawback shown');
});

test('lock text on a locked button: "nach Welle 4" for the upgrade stage', () => {
  const stage = CONFIG.maps.kohlental.campaign.learn.find((st) => st.opens.includes('upgrade'));
  assert.equal(lockShort(stage), `nach Welle ${stage.when.after}`);
  assert.equal(lockShort(null), '');
  assert.match(lockShort({ when: { built: 'crossbow' } }), /^nach /);
});
