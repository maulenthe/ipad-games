// ART AG2 „Die Stange gehört dem Weg“ (Art 15.12.) and QA-Spaß 15.12. („Erz fehlt“ with „Zeigen ›“ to the next free
// pole): the pennant of a free pole waves, its tap target is ≥ 44 px at every zoom, the preview line leads to a pole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { getMap } from '../src/sim/map.js';
import { missingLink } from '../src/sim/supply.js';
import { poleToShow } from '../src/sim/chainplan.js';
import { waveScale, poleNear } from '../src/pennantview.js';
import { EN } from '../src/lang/en.js';
import { playBot } from './helpers.js';
import { STAY_G } from './bots-glacier.js';

const ID = 'gletscher';
const P = CONFIG.anim.pennant;
const T = CONFIG.world.tile;

test('ART AG2: the pennant waves once – scaleX 1 → 0.8 → 1 in 0.8 s, still between two waves', () => {
  assert.deepEqual([P.w, P.h, P.every, P.wave, P.low], [0.28, 0.18, 6, 0.8, 0.8]);
  assert.equal(waveScale(0, 0), 1);
  assert.ok(Math.abs(waveScale(P.wave / 2, 0) - P.low) < 1e-9, 'lowest in the middle');
  assert.ok(waveScale(P.wave / 4, 0) > P.low && waveScale(P.wave / 4, 0) < 1, 'eases in');
  assert.equal(waveScale(P.wave, 0), 1, 'back at the end');
  assert.equal(waveScale(3, 0), 1, 'still between two waves');
  assert.equal(waveScale(0.1, 0.2), 1, 'not before its start (stagger up the trail)');
  assert.ok(getMap(ID).trail.length * P.stagger + P.wave < P.every, 'all poles waved before the next round');
});

test('ART AG2: the tap target of a free pole is ≥ 44 px on screen at every zoom', () => {
  const map = getMap(ID);
  const free = () => true;
  const [c, r] = map.trail[0];
  const mid = [(c + 0.5) * T, (r + 0.5) * T];
  assert.deepEqual(poleNear(map, free, ...mid, T, 1), [c, r], 'on the pole');
  // zoom 1: the tile (48 px) is the target – a tap on the next tile is no pole tap
  assert.equal(poleNear(map, free, mid[0] + T, mid[1], T, 1), null);
  // zoom 0.45 (smallest): a tile is 21.6 px – a tap 20 px on screen beside the pole still hits it
  const z = CONFIG.camera.minZoom;
  const off = 20 / z;
  assert.ok(off > T / 2, 'the tap is outside the pole tile');
  assert.deepEqual(poleNear(map, free, mid[0] + off, mid[1], T, z), [c, r]);
  assert.equal(poleNear(map, free, mid[0] + 30 / z, mid[1], T, z), null, '30 px beside: no pole');
  assert.equal(poleNear(map, () => false, ...mid, T, z), null, 'a building on the pole hides it');
  assert.equal(poleNear(getMap('kohlental'), free, ...mid, T, z), null, 'a map without a trail');
});

test('QA-Spaß 15.12. (W17, pocket empty): „Erz fehlt“ leads to the free pole nearest the north vein', () => {
  let s = null;
  playBot(STAY_G, { mapId: ID, rules: 'campaign', spend: true, untilWave: 18, onWave: (st) => { if (st.wave === 17) s = JSON.parse(JSON.stringify(st)); } });
  assert.ok(s, 'the bot reaches wave 17');
  assert.ok(missingLink(s, 'grenades')?.depleted || s.buildings.some((b) => b.status === 'depleted'), 'the field is worked out');
  const p = poleToShow(s);
  assert.ok(p, 'a free pole');
  assert.equal(p.tower, 'mortar');
  assert.equal(buildingAt(s, p.col, p.row), null, 'the pole is free');
  const ys = getMap(ID).trail.filter(([c, r]) => !buildingAt(s, c, r)).map(([, r]) => r);
  assert.equal(p.row, Math.min(...ys), `the top free pole, by the vein: ${p.col},${p.row}`);
  assert.ok(EN.text['Stange zeigen']);
});

test('QA-Spaß 15.12.: no free pole or no map with poles – no „Zeigen ›“ to a pole', () => {
  assert.equal(poleToShow(createState(1, 'kohlental', 'normal', 'campaign')), null);
  const s = createState(1, ID, 'normal', 'campaign');
  s.gold = 1e6;
  for (const [c, r] of getMap(ID).trail) applyAction(s, { type: 'build', building: 'depot', col: c, row: r });
  assert.equal(poleToShow(s), null);
});
