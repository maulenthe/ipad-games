// ART AK (Art 16.12.) „Der Tross trägt seine Beute offen“: the supply wagon is a wind-up cart of dark iron with an
// amber lower edge and open crates of bolts (AK1); when it falls the HQ pulses as its loot lands (AK3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { drawEnemyShape } from '../src/enemyview.js';
import { lootPulse } from '../src/shotview.js';

/** Records the colour of every fill, fillRect and stroke. */
function recCtx() {
  const used = [];
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1.5 }, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'fill' || k === 'fillRect') return () => used.push(o.fillStyle);
      if (k === 'stroke' || k === 'strokeRect') return () => used.push(o.strokeStyle);
      if (k === 'save') return () => { o.stack = [...(o.stack ?? []), o.globalAlpha]; };
      if (k === 'restore') return () => { o.globalAlpha = o.stack.pop(); };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  return { ctx, used };
}

const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const lum = (c) => {
  const [r, g, b] = rgb(c).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const lstar = (c) => { const y = lum(c); return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
const hue = (c) => {
  const [r, g, b] = rgb(c);
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  if (!d) return null; // grey
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};
const hueGap = (a, b) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); };
const sat = (c) => { const v = rgb(c); return Math.max(...v) - Math.min(...v); };
const C = THEME.enemies.convoy;

test('AK1: the wagon shows iron, an amber edge, crates and bolts – never red, never violet', () => {
  const { ctx, used } = recCtx();
  drawEnemyShape(ctx, 'convoy', 50, 50, CONFIG.enemies.convoy.radius * CONFIG.world.tile, 0.3);
  for (const k of ['body', 'edge', 'crate', 'bolt', 'brass', 'wheel']) assert.ok(used.includes(C[k]), `${k} is drawn`);
  for (const c of used.filter((x) => /^#[0-9a-f]{6}$/i.test(x))) {
    if (sat(c) < 0.25) continue; // iron, wood and greys carry no signal colour
    assert.ok(hueGap(c, THEME.danger) >= 15, `${c} reads as red`);
    assert.ok(hueGap(c, THEME.enemies.saboteur.body) >= 60, `${c} reads as violet`);
  }
  assert.ok(lstar(C.bolt) >= 55 && lstar(C.brass) >= 55, 'the load and the key are the light parts (A2)');
  const contrast = (lum(C.edge) + 0.05) / (lum('#54402b') + 0.05);
  assert.ok(contrast >= 2.5, `amber edge on the path ${contrast.toFixed(2)} : 1`);
});

test('AK3: the HQ pulses only while the loot of a fallen wagon lands', () => {
  const L = CONFIG.anim.fx.loot;
  const max = CONFIG.enemies.convoy.convoy.fxTime;
  const at = (age, more = {}) => ({ fx: [{ kind: 'convoy', ok: true, n: 15, x: 1, y: 1, ttl: max - age, max, ...more }] });
  assert.ok(L.pop + L.fly + L.pulse <= max, 'the flight ends before the fx');
  assert.equal(lootPulse(at(0), 1), null, 'not before the goods land');
  const p = lootPulse(at(L.pop + L.fly + L.pulse / 2), 1);
  assert.ok(Math.abs(p.scale - L.pulseScale) < 1e-6, 'peak in the middle of the pulse');
  assert.equal(lootPulse(at(L.pop + L.fly + L.pulse / 2, { ok: false }), 1), null, 'a wagon through brings nothing');
  assert.equal(lootPulse(at(L.pop + L.fly + L.pulse / 2, { n: 0 }), 1), null, 'a full HQ gets nothing');
  assert.equal(lootPulse(at(L.pop + L.fly + L.pulse / 2), L.minZoom - 0.1), null, 'zoomed out: only the sign');
});
