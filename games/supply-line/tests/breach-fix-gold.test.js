// QA 2026-12-02 (Kohlental v0.76.10, Normal, Welle 13): the defeat said „Zu wenig Bolzen: baue ein Sägewerk.“ and
// „411 Gold nicht genutzt – das sind 8 Armbrüste.“ More crossbows need even more bolts. The reason now uses the
// measured demand of the lost wave (like the preview) and the gold line names the same factories with the price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { ensureStats, idleFixText } from '../src/sim/stats.js';
import { breachReport } from '../src/sim/breach.js';
import { ammoBalance } from '../src/sim/supply.js';

function lost(gold) {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const ids = [];
  for (const col of [9, 12, 15]) { const b = makeBuilding(s, 'crossbow', col, 5); b.status = 'ok'; s.buildings.push(b); ids.push(b.id); }
  s.buildings.push(makeBuilding(s, 'boltshop', 11, 8), makeBuilding(s, 'sawmill', 11, 7));
  s.netRev = (s.netRev ?? 0) + 1;
  s.wave = 13;
  s.gold = gold;
  const st = ensureStats(s);
  st.waveDry = {};
  st.history.push({ wave: 13, towerTime: 100, readyTime: 40, dry: { id: ids[0], list: ids.map((id) => ({ id, secs: 30 })) } });
  return s;
}

test('the measured demand of the lost wave gives the amount and the price', () => {
  const s = lost(411);
  const made = ammoBalance(s, 'crossbow').made;
  const r = breachReport(s, { bolts: made * 4 });
  assert.equal(r.reason, 'ammo');
  assert.ok(r.fix, 'reason has the fix');
  assert.ok(r.fix.counts.some((n) => n > 1), `several factories: ${r.fix.counts}`);
  assert.match(r.text, /Baue \+\d+ Sägewerke?, \+\d+ Werkstätte?n? \(\d+ Gold/);
  assert.doesNotMatch(r.text, /Zu wenig Bolzen/); // Clean-Pass 2026-12-03: the title says it
  assert.doesNotMatch(r.text, /baue ein Sägewerk/);
});

test('the gold line names the factories of the reason, not crossbows', () => {
  const s = lost(411);
  const made = ammoBalance(s, 'crossbow').made;
  const r = breachReport(s, { bolts: made * 4 });
  const line = idleFixText({ gold: 411, towers: 8, fix: r.fix });
  assert.doesNotMatch(line, /Armbr/);
  assert.match(line, /^411 Gold nicht genutzt – das sind \+\d+ Sägewerke?, \+\d+ Werkstätte?n? \(\d+ Gold\)\.$/);
});

test('gold below the price: the line says what is missing', () => {
  const line = idleFixText({ gold: 211, towers: 4, fix: { types: ['sawmill', 'boltshop'], counts: [5, 2], cost: 240 } });
  assert.equal(line, '211 Gold nicht genutzt – +5 Sägewerke, +2 Werkstätten kosten 240 Gold, es fehlen 29.');
});
