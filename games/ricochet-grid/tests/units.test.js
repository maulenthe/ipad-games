// What each unit type does around the moving core.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { UNIT_GLYPH } from '../src/glyphs.js';
import { createState, addUnit, placeUnit } from '../src/sim/state.js';
import { recalc } from '../src/sim/mods.js';
import { applyAction } from '../src/sim/actions.js';
import { beginWave, step } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';

/** A wave with one unit of `type`; enemies placed by hand stand still. */
function lone(type, tier = 1) {
  const s = createState(3);
  s.units = [];
  const u = addUnit(s, type); u.tier = tier;
  recalc(s); beginWave(s);
  s.rt.spawns = [];
  return { s, u, me: s.rt.me, foe: (dx, dy, kind = 'brute') => { const e = spawnAt(s, kind, s.rt.me.x + dx, s.rt.me.y + dy); e.speed = 0; e.hp = e.maxHp = 1e6; return e; } };
}
const run = (s, n, each) => { for (let i = 0; i < n; i++) { step(s); if (each) each(i); } };
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('bouncers stay inside the frame and pass close by the core wherever it stands', () => {
  const { s, u, me } = lone('runner');
  me.x = 260; me.y = 640; placeUnit(u, 0, 1, me);
  let near = 0, was = false;
  run(s, 1000, () => {
    assert.ok(u.x >= 0 && u.y >= 0 && u.x <= CONFIG.field.w && u.y <= CONFIG.field.h);
    const close = d(u, me) < 130; if (close && !was) near++; was = close;
  });
  assert.ok(near >= 8, `${near} passes in 17 s`);
});

test('Orbiter, Pulsar, Weber hang on the moving core; the Schütze goes along; the Anker trails behind', () => {
  for (const type of ['orbiter', 'pulsar', 'weaver', 'gunner', 'anchor']) {
    const { s, u, me } = lone(type), def = CONFIG.units[type];
    applyAction(s, { type: 'move', x: -1, y: 0.3 });
    run(s, 80);
    const far = type === 'anchor' ? 230 : def.orbit ? def.orbit + 1 : type === 'weaver' ? Math.hypot(def.eightW, def.eightH) : 120;
    assert.ok(d(u, me) <= far, `${type} ${d(u, me)} px away`);
  }
});

test('the Pendler lunges at the nearest enemy and comes back', () => {
  const { s, u, me, foe } = lone('shuttle'), e = foe(0, 230);
  let out = 0;
  run(s, 180, () => { out = Math.max(out, d(u, me)); });
  assert.ok(e.hp < e.maxHp); assert.ok(out > 250 && out <= CONFIG.units.shuttle.out + 1);
});

test('one touch is one hit; the Schütze shoots only in range; the Weber cuts with its thread; the Pulsar strikes all around', () => {
  const r = lone('orbiter'), e = r.foe(Math.cos(r.u.oa) * CONFIG.units.orbiter.orbit, Math.sin(r.u.oa) * CONFIG.units.orbiter.orbit);
  run(r.s, CONFIG.ramPause * 60 - 2);
  assert.equal(e.maxHp - e.hp, CONFIG.units.orbiter.ram, 'touching it for a while is one hit');
  const g = lone('gunner'), near = g.foe(200, 0), far = g.foe(560, 0);
  run(g.s, 120); assert.ok(near.hp < near.maxHp); assert.equal(far.hp, far.maxHp);
  const w = lone('weaver'), c = w.foe(70, 0);
  run(w.s, 200); assert.ok(c.hp < c.maxHp);
  const p = lone('pulsar'), a = p.foe(60, 0), b = p.foe(0, 60);
  run(p.s, 240); assert.ok(a.hp < a.maxHp && b.hp < b.maxHp);
});

test('the wall of the Spurleger burns and fades; the circle of the Anker slows', () => {
  const t = lone('tracer');
  run(t.s, 60);
  const w = t.s.rt.walls.find(o => o.until > t.s.rt.waveTick);
  const e = t.foe(0, 0); e.x = w.x1; e.y = w.y1; run(t.s, 12);
  assert.ok(e.hp < e.maxHp);
  assert.ok(w.until - w.born <= CONFIG.units.tracer.wallLife * 60);
  const walk = (type) => { const { s, me } = lone(type), o = spawnAt(s, 'brute', me.x + 150, me.y); o.speed = 60; run(s, 40); return me.x + 150 - o.x; };
  assert.ok(walk('anchor') < walk('gunner') * 0.8);
});

test('stars: two of a kind become one that is stronger; ★★★★ adds its own effect', () => {
  const s = createState(1);
  const u = s.units[0]; addUnit(s, 'runner'); recalc(s);
  assert.equal(s.units.length, 1); assert.equal(u.tier, 2); assert.equal(u.power, CONFIG.tier.power[1]);
  const twin = lone('orbiter', 4), a = twin.foe(CONFIG.units.orbiter.orbit, 0), b = twin.foe(-CONFIG.units.orbiter.orbit, 0);
  run(twin.s, 12); // a quarter turn at most: only a twin can have reached the other side as well
  assert.ok(a.hp < a.maxHp || b.hp < b.maxHp);
});

test('every type has a colour and a silhouette of its own – none looks like an enemy or like light', () => {
  const types = Object.keys(CONFIG.units), rgb = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  assert.equal(new Set(types.map(t => String(UNIT_GLYPH[t]))).size, 8);
  const gap = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  for (const a of types) {
    for (const foe of [THEME.ember, THEME.rose, THEME.volt]) assert.ok(gap(THEME.unit[a], foe) > 100, `${a} looks like ${foe}`);
    for (const b of types) if (a !== b) assert.ok(gap(THEME.unit[a], THEME.unit[b]) > 70, `${a} and ${b}`);
  }
});
