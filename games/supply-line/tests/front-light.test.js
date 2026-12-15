// ART M2 „Licht an der Front“ (Art 07.12.): muzzle light and hit glow only in real darkness, within the light limit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap, mapIds } from '../src/sim/map.js';
import { darknessOf, frontLightOn, slotFor, createFrontLight } from '../src/frontlight.js';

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

test('M2 limit: two spots on top of each other lift the darkest ground by at most 8 L*', () => {
  for (const name of Object.keys(THEME.biomes)) {
    const light = biomeOf(name).light;
    if (darknessOf(light, 1) < F.minDark) continue;
    for (const f of [1, 2]) {
      const a = darknessOf(light, f);
      const base = rgb(biomeOf(name).ground).map((v, i) => v * (1 - a) + rgb(light.dusk)[i] * a);
      for (const kind of ['muzzle', 'hit']) {
        const L = THEME.fx.front[kind];
        const up = base.map((v, i) => Math.min(255, v + 2 * L.alpha * rgb(L.color)[i])); // blend 'lighter', sprite core = 1
        const lift = Lstar(up) - Lstar(base);
        assert.ok(lift <= 8, `${name} ×${f} ${kind}: +${lift.toFixed(1)} L*`);
        assert.ok(lift >= 5, `${name} ×${f} ${kind}: +${lift.toFixed(1)} L* – still visible`);
      }
    }
  }
});

test('M2 budget: a free slot first, else the oldest spot gives way', () => {
  const spots = [{ t0: 5, dur: 0.1 }, { t0: 1, dur: 0.1 }, { t0: 3, dur: 0.1 }];
  assert.equal(slotFor(spots, 5.05), 1, 'slot 1 has ended');
  assert.equal(slotFor([{ t0: 5, dur: 1 }, { t0: 4, dur: 2 }, { t0: 4.5, dur: 1 }], 5.05), 1, 'all burn: the oldest');
});

test('M2: a shot lights the ground ahead of the tower and glows at the enemy when the bolt lands', () => {
  const fl = createFrontLight();
  const state = { fx: [], shells: [] };
  fl.note(state, 0, 1); // first frame of a state: nothing old flashes
  state.fx.push({ kind: 'shot', id: 1, src: 2, x: 10, y: 10, x2: 13, y2: 14, ttl: 0.12, max: 0.12 });
  fl.note(state, 1, 1);
  const [m, h] = fl.spots;
  assert.equal(m.kind, 'muzzle');
  assert.ok(Math.abs(Math.hypot(m.x - 10, m.y - 10) - F.reach) < 1e-9, 'under the muzzle, reach tiles ahead');
  assert.ok(m.x > 10 && m.y > 10, 'towards the target');
  assert.equal(h.kind, 'hit');
  assert.deepEqual([h.x, h.y], [13, 14]);
  assert.ok(Math.abs(h.t0 - (1 + CONFIG.anim.fx.bolt.flight * 0.12)) < 1e-9, 'the glow waits for the bolt');
  fl.note(state, 1.1, 1);
  assert.equal(fl.spots.length, 2, 'a shot counts once');
  // a mortar shell lights its muzzle; a crowd never makes more than `max` spots
  for (let i = 0; i < 20; i++) state.shells.push({ x0: 5, y0: 5, x: 8, y: 5, t: 0, dur: 1 });
  fl.note(state, 1.2, 1);
  assert.equal(fl.spots.length, F.max);
});

test('M2: a loaded state shows none of its old shots', () => {
  const fl = createFrontLight();
  fl.note({ fx: [], shells: [] }, 0, 1);
  const loaded = { fx: [{ kind: 'blast', x: 1, y: 1, r: 1, ttl: 0.2, max: 0.25 }], shells: [] };
  fl.note(loaded, 1, 1);
  assert.equal(fl.spots.length, 0);
});
