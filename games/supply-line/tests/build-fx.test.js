// ART P1 „Aufsetzen“: timing of the set-down animation (src/buildfx.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPose, easeOutBack, linkTime } from '../src/buildfx.js';
import { CONFIG } from '../src/config.js';

const B = CONFIG.anim.build;

test('the piece is above its spot, comes down with a small overshoot and stands after 1.2 s', () => {
  assert.equal(buildPose(0).alpha, 0); // only the corners in the first 0.05 s
  assert.ok(buildPose(0).corners);
  const high = buildPose(B.drop.from + 0.01);
  assert.ok(high.dy < -0.3 && high.scale > 1.08 && high.shadowOff > 1.9 && high.shadowA < 0.6);
  const landed = buildPose(B.drop.to);
  assert.ok(Math.abs(landed.dy) < 1e-9 && Math.abs(landed.scale - 1) < 1e-9 && landed.shadowOff === 1 && landed.shadowA === 1);
  let over = 0;
  for (let k = 0; k <= 1; k += 0.001) over = Math.max(over, easeOutBack(k, B.drop.back));
  assert.ok(over > 1.03 && over < 1.05, `overshoot ${over}`);
  assert.equal(buildPose(B.total), null);
  assert.equal(buildPose(-0.1), null);
});

test('corners, dust ring, link and detail follow ART P1 in order', () => {
  assert.equal(buildPose(B.drop.to - 0.01).dust, null);
  assert.ok(buildPose(B.dust.at + 0.01).dust > 0);
  assert.equal(buildPose(B.corners.hold + B.corners.fade).corners, null);
  assert.equal(buildPose(B.link.at - 0.01).link, null);
  assert.ok(buildPose(B.link.at + 0.1).link > 0);
  assert.equal(buildPose(B.detail.at - 0.01).detail, null);
  assert.ok(buildPose(B.detail.at + 0.01).detail >= 0);
  assert.equal(linkTime(2), 0.25);
  assert.equal(linkTime(20), B.link.max);
  // the dot arrives before the piece stands (P1.4 ends ≤ 0.85 s)
  assert.ok(B.link.at + B.link.max <= B.detail.at + 1e-9);
});

test('in ≥ 6 of 15 frames (100 ms) the piece looks different from its final pose (Prüfung P)', () => {
  let moving = 0;
  for (let i = 0; i < 15; i++) {
    const p = buildPose(i * 0.1);
    if (p && (p.alpha < 1 || Math.abs(p.dy) > 0.005 || Math.abs(p.scale - 1) > 0.005 || p.corners || p.dust != null)) moving++;
  }
  assert.ok(moving >= 6, `moving frames ${moving}`);
});
