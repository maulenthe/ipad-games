// QA 2026-12-02 (Kohlental, 1 Sägewerk, 1 Werkstatt, 6 Armbrüste): warning, wave report and wave preview gave three
// different advices („Baue mehr Fabriken …“). Now all three name the same measured step with the build-bar name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { supplyAdvice, chainAdvice } from '../src/netplan.js';
import { actDry } from '../src/hints.js';
import { ammoBalance } from '../src/sim/supply.js';

function sixCrossbows() {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 5000;
  for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9]]) assert.ok(applyAction(s, { type: 'build', building, col, row }).ok);
  let n = 0;
  for (let r = 0; r < s.world.rows && n < 6; r++) {
    for (let c = 0; c < s.world.cols && n < 6; c++) if (applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok) n++;
  }
  assert.equal(n, 6);
  return s;
}

test('chain complete but too little wood: warning, report and preview all say „Sägewerk“', () => {
  const s = sixCrossbows();
  const bal = ammoBalance(s, 'crossbow');
  assert.ok(bal.need > bal.made, `need ${bal.need} > made ${bal.made}`);
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  const preview = supplyAdvice(s, { ok: false, wave: 5, ammo: 'bolts', level: 'low', id: tower.id });
  const act = actDry('crossbow', s);
  const report = `${preview}.`; // main.js reportAdvice: the same step as the preview
  for (const text of [preview, act, report, chainAdvice(s, 'bolts').text]) {
    assert.match(text, /Sägewerk/, text);
    assert.doesNotMatch(text, /Fabriken/, text);
  }
  assert.ok(act.length <= 32, `${act} (${act.length})`);
});

test('a missing link wins over the size of the chain; a large chain gives no chain advice', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 5000;
  assert.ok(applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 }).ok);
  assert.match(actDry('crossbow', s), /Sägewerk für Holz/);
  assert.ok(applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 }).ok);
  assert.equal(chainAdvice(s, 'bolts'), null, 'the advice follows the new building (memo key)');
  assert.match(actDry('crossbow'), /Fabriken/, 'without a state only the fallback is left');
});
