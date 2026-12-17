// POLISH (QA 17.12., Kohlental W10): the open air route under the wave preview – airHidden finds it, camview glides
// it left of the panel (revealLeftOf). Probe in the browser: tests/air-line-try.mjs 10.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { getMap } from '../src/sim/map.js';
import { airHidden, airGuards } from '../src/airview.js';
import { revealLeftOf } from '../src/engine/camera.js';
import { CONFIG } from '../src/config.js';
import { playBot, LAB_K_AIR } from './helpers.js';

const T = CONFIG.world.tile;
const panel = { left: 867, top: 330, right: 1166, bottom: 720 }; // the open preview at 1180 × 820
const free = { left: 12, top: 76, right: 1180, bottom: 698 };
const kohlental = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.learned.airway = true;
  return s;
};
// the start view of QA: the line (col 19) at screen x ≈ 881, under the panel
const cam = { x: 624, y: 520, zoom: 0.93, viewW: 1180, viewH: 820 };

test('the air route under the preview is found and the glide puts it left of the panel', () => {
  const s = kohlental();
  const hid = airHidden(s, getMap(s.mapId), cam, panel, free);
  assert.deepEqual(hid, { x0: 19.5 * T, x1: 19.5 * T });
  const x = revealLeftOf(cam, hid.x0 - T, hid.x1 + T, panel.left, CONFIG.camera.panelGap);
  const after = airHidden(s, getMap(s.mapId), { ...cam, x }, panel, free);
  assert.equal(after, null, 'after the glide an open stretch shows left of the panel');
});

test('no look needed: line already left of the panel or not taught yet; covered stretches drop out', () => {
  const s = kohlental();
  assert.equal(airHidden(s, getMap(s.mapId), { ...cam, x: 800 }, panel, free), null);
  const fresh = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(airHidden(fresh, getMap(fresh.mapId), cam, panel, free), null);
  // the bot with its crossbows at the line (LAB_K_AIR, W13): what they cover needs no look
  const b = playBot(LAB_K_AIR, { untilWave: 13, mapId: 'kohlental', rules: 'campaign', spend: true });
  const hid = airHidden(b, getMap(b.mapId), cam, panel, free);
  const open = airHidden(kohlental(), getMap('kohlental'), cam, panel, free);
  assert.ok(airGuards(b) >= 1, 'crossbows guard the line');
  assert.ok(!hid || hid.x1 - hid.x0 <= open.x1 - open.x0, 'covered samples drop out');
});
