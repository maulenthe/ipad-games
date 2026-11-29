import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { send, stepCarriers } from '../src/sim/logistics.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';

test('one refused dispatch marks only its saturated depot and time window', () => {
  const s = createState(4);
  applyAction(s, {type:'build', building:'crossbow', col:9, row:5});
  applyAction(s, {type:'startWave'});
  const [hq, tower] = s.buildings;
  const report = s.reports[0];
  hq.tokens = 1;
  assert.ok(send(s, hq, tower, 'bolts'));
  assert.deepEqual(report.depots,{});
  for (const bin of [0,0,1,3]) {
    s.waveTime = CONFIG.logistics.reportWindowSeconds * bin;
    assert.equal(send(s, hq, tower, 'bolts'), false);
  }
  assert.deepEqual(report.depots[hq.id].windows, [[0,1],[3,3]]);
  stepCarriers(s,100);
  assert.equal(report.arrivals,1);
  assert.deepEqual(deserialize(serialize(s)).reports,s.reports);
});

test('v8 resumes a partial wave and never invents past delivery data', () => {
  const s = createState(1);
  for (const phase of ['build','wave','won','lost']) {
    const data = {...s, wave:7, phase, saveVersion:8};
    delete data.reports;
    const saved = deserialize(serialize(data));
    assert.equal(saved.reports.length,phase === 'wave' ? 1 : 0);
    if (phase === 'wave') assert.deepEqual(saved.reports[0],{wave:7,partial:true,depots:{},arrivals:0,lostLives:0});
  }
});
