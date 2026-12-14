// QA 2026-12-03 (Kohlental W8–12): the warning and the defeat give the same step for the same problem.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { breachReport } from '../src/sim/breach.js';
import { breachStep, dryStep } from '../src/netplan.js';

const camp = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.phase = 'wave';
  return s;
};
const put = (s, type, col, row, status = 'ok') => {
  const b = makeBuilding(s, type, col, row);
  b.status = status;
  if (status === 'noAmmo') s.waveTime = b.dry = 10;
  s.buildings.push(b);
  s.netRev = (s.netRev ?? 0) + 1;
  return b;
};
// Two sawmills, two workshops: the chain makes enough – the network is the problem.
const fullChain = (s) => { put(s, 'sawmill', 11, 7); put(s, 'boltshop', 10, 9); put(s, 'boltshop', 6, 9); put(s, 'sawmill', 11, 5); };

test('empty towers next to the HQ: the defeat says „Baue das HQ aus“ like the warning and marks the HQ', () => {
  const s = camp();
  fullChain(s);
  const a = put(s, 'crossbow', 10, 6, 'noAmmo');
  const hq = s.buildings.find((b) => b.type === 'hq');
  hq.store.bolts = CONFIG.dryWarning.hqStock;
  const warn = dryStep(s, 'crossbow', [a.id]);
  assert.equal(warn.act, 'Baue das HQ aus');
  s.phase = 'lost';
  const raw = breachReport(s);
  assert.equal(raw.reason, 'ammo');
  if (!raw.slow) return assert.fail(`expected the slow-supply report, got: ${raw.title}`);
  const r = breachStep(s, raw);
  assert.match(r.text, /Baue das HQ aus\./);
  assert.doesNotMatch(r.text, /Baue ein Depot nahe den leeren Türmen/);
  assert.equal(r.node, hq.id, '„Karte“ marks the HQ');
  assert.equal(r.icon, 'hq');
  assert.equal(r.title, 'Durchbruch: Bolzen fehlen', 'POLISH (QA 12.12.): same cause as the preview; the slow HQ is in the text');
  assert.match(r.text, /liefert zu langsam/);
});

test('other defeat reports stay as they are', () => {
  const s = camp();
  const r = { reason: 'range', title: 'x', text: 'y', empty: [] };
  assert.equal(breachStep(s, r), r);
  assert.equal(breachStep(s, null), null);
});
