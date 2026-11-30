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

test('upgrade delta: "Verbrauch" is ammo per minute – a faster tower shows that it needs more supply', () => {
  const rows = (ups, path) => upgradeDelta('crossbow', ups, path).rows;
  const ammo = (ups, path) => rows(ups, path).find((r) => r.key === 'ammo');
  // Kadenz I (Doppelmagazin): same ammo per shot, 67 % more shots → the drawback is visible.
  const kad = ammo([0, 0], 1);
  assert.ok(kad, 'Kadenz shows the ammo row');
  assert.equal(kad.from, 109);
  assert.ok(kad.to > kad.from * 1.6, `${kad.from} → ${kad.to}`);
  // Bolzenhagel: one bolt per target, up to 3 targets.
  const hail = ammo([0, 2], 1);
  assert.ok(hail && hail.to > hail.from * 2.9);
  // Scharfschütze: 2 bolts per shot, but much slower → fewer bolts per minute, shown as a gain.
  const sniper = ammo([2, 0], 0);
  assert.ok(sniper && sniper.to < sniper.from, `${sniper.from} → ${sniper.to}`);
});

test('ammo per minute: small values keep one decimal (Tesla, Flamme)', async () => {
  const { ammoPerMinute } = await import('../src/sim/towers.js');
  assert.equal(ammoPerMinute({ interval: 1, ammoPerShot: 1 / 6 }), 10);
  assert.equal(ammoPerMinute({ interval: 2, ammoPerShot: 0.25 }), 7.5);
  assert.equal(ammoPerMinute({ interval: 0.55, ammoPerShot: 1, multi: 1 }), 109);
});
