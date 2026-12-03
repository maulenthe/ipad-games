// SL-042 rest (QA 2026-12-03, Kupferschlucht W8–9): the preview named a fire step that saves more lives than more
// ammo („Mehr Munition rettet weniger: …“). The line of a new enemy type gives no other counter, and the defeat window
// of that wave names the same step instead of the ammo fix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { ensureStats } from '../src/sim/stats.js';
import { breachReport } from '../src/sim/breach.js';
import { ammoBalance } from '../src/sim/supply.js';
import { breachFire, breachStep } from '../src/netplan.js';
import { fireFirst } from '../src/wavebar.js';
import { enemyAdvise } from '../src/hints.js';

function lost() {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const ids = [];
  for (const col of [9, 12, 15]) { const b = makeBuilding(s, 'crossbow', col, 5); b.status = 'ok'; s.buildings.push(b); ids.push(b.id); }
  s.buildings.push(makeBuilding(s, 'boltshop', 11, 8), makeBuilding(s, 'sawmill', 11, 7));
  s.netRev = (s.netRev ?? 0) + 1;
  s.wave = 9;
  const st = ensureStats(s);
  st.waveDry = {};
  st.history.push({ wave: 9, towerTime: 100, readyTime: 40, dry: { id: ids[0], list: ids.map((id) => ({ id, secs: 30 })) } });
  return s;
}

test('the line of a new enemy names its counter only without a proven fire step', () => {
  assert.equal(enemyAdvise(false, true, null), true);
  assert.equal(enemyAdvise(false, true, 'Mehr Munition rettet weniger: …'), false);
  assert.equal(enemyAdvise(true, true, null), false); // tutorial: no counter
  assert.equal(enemyAdvise(false, false, null), false); // no forecast loss: no counter
});

test('the defeat window names the fire step of the preview', () => {
  const s = lost();
  const r = breachStep(s, breachReport(s, { bolts: ammoBalance(s, 'crossbow').made * 4 }));
  assert.equal(r.reason, 'ammo');
  assert.ok(r.fix && r.head, 'ammo report with fix and head');
  const text = fireFirst('tesla', { type: 'tesla', cost: 120 });
  const b = breachFire(r, { text, type: 'tesla' });
  assert.equal(b.text, `${r.head} ${text}.`);
  assert.equal(b.icon, 'tesla');
  assert.equal(b.title, r.title); // the cause stays: the towers ran dry
  assert.equal(b.fire, true);
  // upgrade step: icon of the tower to upgrade
  const up = breachFire(r, { text: fireFirst('upgrade', { type: 'crossbow', cost: 80, name: 'Schnellspanner' }), type: 'crossbow' });
  assert.match(up.text, /Schnellspanner/);
  assert.equal(up.icon, 'crossbow');
});

test('without a fire step, or for another cause, the report stays as it is', () => {
  const s = lost();
  const r = breachReport(s, { bolts: ammoBalance(s, 'crossbow').made * 4 });
  assert.equal(breachFire(r, null), r);
  assert.equal(breachFire(r, { text: '' }), r);
  const power = { reason: 'power', title: 'x', text: 'y' };
  assert.equal(breachFire(power, { text: 'z', type: 'tesla' }), power);
  const slow = { reason: 'ammo', title: 'x', text: 'y', slow: { head: 'h' } }; // no fix: the way was too slow
  assert.equal(breachFire(slow, { text: 'z', type: 'tesla' }), slow);
});
