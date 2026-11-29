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

test('wave reports count lives actually lost and keep separate waves', async () => {
  const { spawnEnemy, stepEnemies } = await import('../src/sim/combat.js');
  const { checkWaveEnd } = await import('../src/sim/waves.js');
  const s = createState(18);
  applyAction(s,{type:'startWave'});
  s.spawnQueue.length = 0;
  checkWaveEnd(s);
  applyAction(s,{type:'startWave'});
  s.lives = 1;
  for (let i=0; i<2; i++) spawnEnemy(s,'runner',1,10000);
  stepEnemies(s,.05);
  assert.deepEqual(s.reports.map(r => [r.wave,r.lostLives]), [[1,0],[2,1]]);
});

test('a shipment sent to a demolished destination never counts as an arrival', () => {
  const s=createState(6);
  applyAction(s,{type:'build',building:'crossbow',col:9,row:5});
  applyAction(s,{type:'startWave'});
  const [hq,tower]=s.buildings;
  hq.tokens = 1;
  assert.ok(send(s,hq,tower,'bolts'));
  assert.ok(applyAction(s,{type:'demolish',id:tower.id}).ok);
  stepCarriers(s,100);
  assert.equal(s.reports[0].arrivals,0);
});
