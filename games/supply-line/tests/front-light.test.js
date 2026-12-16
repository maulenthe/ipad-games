// ART M2 „Licht an der Front“ (Art 07.12., decision 16.12.: „ein Blitz, kein Hof“): muzzle flashes only in real
// darkness, within the light limit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap, mapIds } from '../src/sim/map.js';
import { darknessOf, frontLightOn, slotFor, createFrontLight, spotShare, fitsCap } from '../src/frontlight.js';

const F = CONFIG.anim.fx.front;
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const ch = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const Lstar = (c) => {
  const Y = 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2]);
  return 116 * (Y > 0.008856 ? Math.cbrt(Y) : 7.787 * Y + 16 / 116) - 16;
};

test('M2: only Polarnacht lies in real darkness, every day plate stays without front light', () => {
  const on = mapIds().filter((id) => { const m = getMap(id); return darknessOf(biomeOf(m.look ?? m.biome).light) >= F.minDark; });
  assert.deepEqual(on, ['polarnacht']);
  for (const look of ['day', 'mountainDay', 'coastDay', 'winterDay']) {
    assert.equal(darknessOf(biomeOf(look).light, 1.6), 0, `${look}: a pale haze is no darkness, even in the deep night shift`);
  }
  assert.ok(darknessOf(biomeOf('winter').light, 2) <= THEME.endlessShift.duskMax, 'capped like the net light');
  assert.equal(frontLightOn(0.3, F.minZoom - 0.01), false, 'off under minZoom');
  assert.equal(frontLightOn(0.3, 1), true);
});

test('M2 limit (Art 16.12.): one muzzle flashes ≈ +8 L*, the cap keeps every spot centre ≤ +14 L*', () => {
  const L = THEME.fx.front;
  for (const name of Object.keys(THEME.biomes)) {
    const light = biomeOf(name).light;
    if (darknessOf(light, 1) < F.minDark) continue;
    for (const f of [1, 2]) {
      const a = darknessOf(light, f);
      const base = rgb(biomeOf(name).ground).map((v, i) => v * (1 - a) + rgb(light.dusk)[i] * a);
      const lift = (al) => Lstar(base.map((v, i) => Math.min(255, v + al * rgb(L.muzzle.color)[i]))) - Lstar(base); // blend 'lighter'
      assert.ok(lift(L.muzzle.alpha) >= 7, `${name} ×${f}: one muzzle +${lift(L.muzzle.alpha).toFixed(1)} L* – a flash, visible`);
      assert.ok(lift(L.cap) <= 14, `${name} ×${f}: cap +${lift(L.cap).toFixed(1)} L*`);
    }
  }
  assert.equal(CONFIG.anim.fx.front.hit, undefined, 'no glow at the hit – it made the halo');
  assert.equal(F.max, 8);
});

test('M2 cap: a second flash on the same spot gives way, one beside it may burn', () => {
  assert.equal(spotShare(0), 1);
  assert.equal(spotShare(1), 0);
  assert.ok(Math.abs(spotShare(0.35) - 0.6) < 1e-9);
  const live = [{ kind: 'muzzle', x: 10, y: 10, t0: 0, dur: F.muzzle.life }];
  assert.equal(fitsCap(live, 'muzzle', 10, 10, 0.001), false, 'on top: the summed light would pass the cap');
  assert.equal(fitsCap(live, 'muzzle', 10 + 2 * F.muzzle.r, 10, 0.001), true, 'apart: no overlap');
  assert.equal(fitsCap(live, 'muzzle', 10, 10, F.muzzle.life), true, 'the old flash has ended');
});

test('M2 budget: a free slot first, else the oldest spot gives way', () => {
  const spots = [{ t0: 5, dur: 0.1 }, { t0: 1, dur: 0.1 }, { t0: 3, dur: 0.1 }];
  assert.equal(slotFor(spots, 5.05), 1, 'slot 1 has ended');
  assert.equal(slotFor([{ t0: 5, dur: 1 }, { t0: 4, dur: 2 }, { t0: 4.5, dur: 1 }], 5.05), 1, 'all burn: the oldest');
});

test('M2: a shot flashes the ground ahead of the tower, no glow at the enemy', () => {
  const fl = createFrontLight();
  const state = { fx: [], shells: [] };
  fl.note(state, 0); // first frame of a state: nothing old flashes
  state.fx.push({ kind: 'shot', id: 1, src: 2, x: 10, y: 10, x2: 13, y2: 14, ttl: 0.12, max: 0.12 });
  fl.note(state, 1);
  assert.equal(fl.spots.length, 1, 'muzzle only');
  const [m] = fl.spots;
  assert.equal(m.kind, 'muzzle');
  assert.ok(Math.abs(Math.hypot(m.x - 10, m.y - 10) - F.reach) < 1e-9, 'under the muzzle, reach tiles ahead');
  assert.ok(m.x > 10 && m.y > 10, 'towards the target');
  assert.ok(Math.abs(m.dur - F.muzzle.life) < 1e-9);
  fl.note(state, 1.01);
  assert.equal(fl.spots.length, 1, 'a shot counts once');
  // a mortar shell lights its muzzle; a crowd of towers in a row never makes more than `max` spots
  for (let i = 0; i < 20; i++) state.shells.push({ x0: 20 + i * 2, y0: 5, x: 20 + i * 2, y: 9, t: 0, dur: 1 });
  fl.note(state, 1.02);
  assert.equal(fl.spots.length, F.max);
  // ten shells from one tower: the cap lets one flash through
  const fl2 = createFrontLight();
  const st2 = { fx: [], shells: [] };
  fl2.note(st2, 0);
  for (let i = 0; i < 10; i++) st2.shells.push({ x0: 5, y0: 5, x: 8, y: 5, t: 0, dur: 1 });
  fl2.note(st2, 1);
  assert.equal(fl2.spots.length, 1);
});

test('M2: a loaded state shows none of its old shots', () => {
  const fl = createFrontLight();
  fl.note({ fx: [], shells: [] }, 0);
  const loaded = { fx: [{ kind: 'blast', x: 1, y: 1, r: 1, ttl: 0.2, max: 0.25 }], shells: [] };
  fl.note(loaded, 1);
  assert.equal(fl.spots.length, 0);
});
