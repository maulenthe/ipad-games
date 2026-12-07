// POLISH (QA-Spaß 07.12., Frostsee): the shot moves (crossbow snap, flamer jet, flak recoil) were hard to see at
// zoom 1. Below the Normal start zoom they grow by refZoom / zoom, capped; from the start zoom up nothing changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { kickGain } from '../src/lod.js';

const K = CONFIG.anim.kick;

test('shot moves keep their size from the start zoom up', () => {
  assert.equal(kickGain(K.refZoom), 1);
  assert.equal(kickGain(2.5), 1);
});

test('shot moves grow below the start zoom, capped', () => {
  assert.equal(kickGain(1), K.refZoom);
  assert.ok(kickGain(1) >= 1.4, 'at zoom 1 the snap is at least 1.4 × as large');
  assert.ok(kickGain(0.75) > kickGain(1));
  assert.equal(kickGain(0.2), K.maxGain);
  assert.equal(kickGain(0), 1, 'no camera: no change');
});

test('at zoom 1 the crossbow snap moves at least 2.5 screen px', () => {
  const px = CONFIG.anim.crossbow.snapDx * kickGain(1) * CONFIG.world.tile * 1;
  assert.ok(px >= 2.5, `${px.toFixed(1)} px`);
});
