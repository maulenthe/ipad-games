// Arrival, the ways enemies hunt, bosses, light they drop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, addUnit } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { beginWave, step } from '../src/sim/step.js';
import { spawnAt, announce, hurt, markRadius } from '../src/sim/enemies.js';
import { runner } from './bots.js';
import { planWave, dropScale, waveDef, secondsLeft } from '../src/sim/waves.js';

function quiet(wave = 1) { const s = createState(2); s.wave = wave; beginWave(s); s.rt.spawns = []; s.units = []; return s; }
const run = (s, n, each) => { for (let i = 0; i < n; i++) { s.core.hp = s.core.maxHp; step(s); if (each) each(i); } };
const d = (s, e) => Math.hypot(e.x - s.rt.me.x, e.y - s.rt.me.y);

test('arrival: a sign stands first, never on the core; then the pack stands there', () => {
  const s = quiet();
  for (let i = 0; i < 40; i++) { const m = announce(s, 'runner', 3); assert.ok(Math.hypot(m.x - s.rt.me.x, m.y - s.rt.me.y) >= CONFIG.mark.clear); }
  assert.equal(s.rt.alive, 0);
  run(s, CONFIG.mark.time * 60 + 1);
  assert.equal(s.rt.alive, 120);
});

test('they come from the frame and from inside the field', () => {
  const s = quiet(); let edge = 0;
  for (let i = 0; i < 40; i++) { const m = announce(s, 'brute'); if (m.x < 30 || m.y < 30 || m.x > 1170 || m.y > 810) edge++; }
  assert.ok(edge > 8 && edge < 32, `${edge} of 40 at the frame`);
});

test('Jäger: turns with the core wherever it runs', () => {
  const s = quiet(), e = spawnAt(s, 'runner', 100, 100);
  applyAction(s, { type: 'move', x: 1, y: 0 });
  run(s, 200);
  assert.ok(Math.abs(Math.atan2(e.dy, e.dx) - Math.atan2(s.rt.me.y - e.y, s.rt.me.x - e.x)) < 0.05);
});

test('Stürmer: stops, shows a lane that no longer turns, dashes past a core that steps aside, rests', () => {
  const s = quiet(), e = spawnAt(s, 'charger', s.rt.me.x - 320, s.rt.me.y), modes = new Set();
  while (e.mode !== 1) step(s);
  const lane = [e.dx, e.dy], x = e.x;
  applyAction(s, { type: 'move', x: 0, y: 1 });
  const hp = s.core.hp;
  for (let i = 0; i < 100; i++) { step(s); modes.add(e.mode); if (e.mode === 1) assert.equal(e.x, x); if (e.mode < 3 && e.mode) assert.deepEqual([e.dx, e.dy], lane); }
  assert.ok(modes.has(2) && modes.has(3)); assert.equal(s.core.hp, hp, 'a step aside is enough');
  assert.ok(CONFIG.enemies.charger.aim >= 0.6, 'time to see it');
});

test('Werfer: keeps its distance and throws bolts slower than the core runs', () => {
  const s = quiet(), e = spawnAt(s, 'shooter', s.rt.me.x - 500, s.rt.me.y);
  let bolts = 0;
  run(s, 600, () => { bolts = Math.max(bolts, s.rt.bolts.filter(b => b.alive).length); });
  assert.ok(d(s, e) > 200); assert.ok(bolts >= 1); assert.ok(CONFIG.bolt.speed < CONFIG.core.speed * 0.6);
});

test('a bolt hurts once; the elite throws a ring', () => {
  const s = quiet(12), e = spawnAt(s, 'elite', 300, 500); e.speed = 0;
  let most = 0;
  run(s, 220, () => { most = Math.max(most, s.rt.bolts.filter(b => b.alive).length); });
  assert.equal(most, CONFIG.enemies.elite.ring);
});

test('a pack spreads: overlapping enemies push each other apart', () => {
  const s = quiet(), list = Array.from({ length: 10 }, (_, i) => spawnAt(s, 'runner', 200 + i, 200));
  run(s, 60);
  let close = 0;
  for (const a of list) for (const b of list) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < 16) close++;
  assert.ok(close <= 4, `${close} pairs melt together`);
});

test('Teiler: breaks into two halves', () => {
  const s = quiet(), e = spawnAt(s, 'divider', 200, 200);
  hurt(s, e, 999, 0);
  assert.deepEqual(s.rt.enemies.filter(o => o.alive).map(o => o.type), ['half', 'half']);
});

test('Rammbock: shows its lane, locks it, charges to the far side, calls a swarm; when it falls the wave is won', () => {
  const s = quiet(10), e = spawnAt(s, 'ram', 60, 400);
  while (e.timer >= CONFIG.enemies.ram.lock * 60) step(s);
  const lane = e.dy;
  applyAction(s, { type: 'move', x: 0, y: -1 });
  while (e.mode === 0) step(s);
  assert.equal(e.dy, lane, 'the last moment of the lane stands still');
  run(s, 200);
  assert.ok(e.x > 600); assert.ok(s.rt.enemies.some(o => o.alive && o.type === 'swarm'));
  hurt(s, e, 1e9, 0);
  assert.ok(secondsLeft(s) <= 2);
});

test('Gegen-Kern: each lost quarter closes the frame in, the core has to stay inside', () => {
  const s = quiet(20), e = spawnAt(s, 'anticore', 600, 80);
  hurt(s, e, e.maxHp * 0.3, 0);
  assert.equal(s.rt.inset, CONFIG.shrink);
  applyAction(s, { type: 'move', x: -1, y: 0 }); run(s, 400);
  assert.ok(s.rt.me.x > CONFIG.shrink);
  assert.ok(s.rt.bolts.some(b => b.alive));
});

test('the wave ends with its time: the field is empty, the shop opens', () => {
  const s = createState(1); beginWave(s);
  assert.equal(secondsLeft(s), 20);
  let guard = 0;
  while (s.phase === 'wave' && guard++ < 5000) { s.core.hp = 100; step(s); }
  assert.equal(guard, 20 * 60); assert.deepEqual([s.phase, s.wave, s.rt.alive], ['shop', 2, 0]);
});

test('plan: everything of the row arrives before the end; light stays inside the budget', () => {
  for (let w = 1; w <= 20; w++) {
    const s = createState(w); s.wave = w;
    const plan = planWave(s), row = waveDef(w), n = Object.values(row.mix).reduce((a, b) => a + b, 0);
    assert.equal(plan.reduce((a, p) => a + p.n, 0), n);
    assert.ok(plan.every(p => p.tick < (row.len - 2) * 60));
    assert.ok(dropScale(w) <= 1);
  }
  assert.ok(dropScale(18) < 0.6);
});

test('nothing hides behind the numbers: the field ends under the band – no sign of an arrival, no enemy, no bolt, no light, no unit and no shot is ever above it', () => {
  const TOP = CONFIG.field.top, M = CONFIG.mark;
  assert.ok(CONFIG.core.top - CONFIG.core.r - 11 >= TOP, 'the core with its ring of life stays below the band, too');
  // Every kind, announced a hundred times: the whole sign (its ring at its widest) stands below the band.
  const q = quiet(10);
  for (const type of Object.keys(CONFIG.enemies)) for (let i = 0; i < 100; i++) {
    const n = 1 + (i % 6), m = announce(q, type, n);
    assert.ok(m.y - markRadius(type, n) * M.ring >= TOP - 1e-9, `${type} × ${n} is announced at y ${m.y.toFixed(0)}`);
    m.alive = false;
  }
  // Whole waves with the core held at the very top (the pack comes up to it): the bosses, the throwers, the dividers.
  for (const wave of [5, 9, 10, 12, 20]) {
    const s = createState(wave); s.wave = wave;
    for (const t of wave % 2 ? ['orbiter', 'pulsar', 'weaver', 'shuttle', 'gunner'] : ['tracer', 'anchor', 'orbiter', 'gunner', 'pulsar']) addUnit(s, t);
    beginWave(s);
    const hands = runner();
    for (let t = 0; t < 40 * 60 && s.phase === 'wave'; t++) {
      if (t % 600 < 300) applyAction(s, { type: 'move', x: Math.sin(t / 90), y: -1 }); else hands(s);
      s.core.hp = s.core.maxHp; step(s);
      if (s.phase !== 'wave') break;
      for (const m of s.rt.marks) if (m.alive) assert.ok(m.y - markRadius(m.type, m.n) * M.ring >= TOP - 1e-9, `wave ${wave}: a sign at y ${m.y.toFixed(0)}`);
      for (const e of s.rt.enemies) if (e.alive) assert.ok(e.y - e.r >= TOP - 1e-9, `wave ${wave}: ${e.type} at y ${e.y.toFixed(1)}`);
      for (const b of s.rt.bolts) if (b.alive) assert.ok(b.y >= TOP, `wave ${wave}: a bolt at y ${b.y.toFixed(1)}`);
      for (const l of s.rt.shards) if (l.alive) assert.ok(l.y >= TOP, `wave ${wave}: light at y ${l.y.toFixed(1)}`);
      for (const u of s.units) assert.ok(u.y - CONFIG.units[u.type].r >= TOP - 1e-6, `wave ${wave}: ${u.type} at y ${u.y.toFixed(1)}`);
      for (const b of s.rt.shots) if (b.alive) assert.ok(b.y >= TOP, `wave ${wave}: a shot at y ${b.y.toFixed(1)}`);
    }
  }
});

test('a boss wave has an outcome: beaten (the wave ends at once, its light is yours) or survived – the shop knows which', () => {
  // Survived: the clock runs out, the boss still stands.
  const a = createState(4); a.wave = 10; beginWave(a);
  assert.deepEqual([a.last.boss, a.last.bosses, a.last.down], ['ram', 1, 0]);
  const dodge = runner();
  while (a.phase === 'wave') { dodge(a); a.core.hp = a.core.maxHp; a.units.length = 0; step(a); }
  assert.equal(a.phase, 'shop'); assert.deepEqual([a.last.wave, a.last.boss, a.last.down], [10, 'ram', 0], 'not beaten: no light of the boss');
  // Beaten: the wave ends a moment later, and the light the boss drops is part of what the wave brought.
  const b = createState(4); b.wave = 10; beginWave(b);
  while (b.phase === 'wave' && !b.rt.enemies.some(e => e.alive && e.type === 'ram')) { b.core.hp = b.core.maxHp; step(b); }
  const boss = b.rt.enemies.find(e => e.alive && e.type === 'ram'), at = b.rt.waveTick;
  hurt(b, boss, 1e6, 0);
  assert.equal(b.last.down, 1);
  const hp = b.core.hp;
  step(b);
  assert.equal(b.phase, 'shop', 'the wave ends at once: the very next tick is the shop'); assert.ok(b.rt.waveTick - at <= 1);
  assert.equal(b.core.hp, hp, 'nothing hurts any more'); assert.ok(!b.rt.enemies.some(e => e.alive) && !b.rt.bolts.some(o => o.alive));
  assert.ok(b.last.swept >= CONFIG.enemies.ram.light && b.last.collected >= b.last.swept, 'its light was swept up with the rest');
  // A wave without a boss knows none.
  const c = createState(4); c.wave = 3; beginWave(c); assert.deepEqual([c.last.boss, c.last.bosses], ['', 0]);
});

test('light that still lies at the end of a wave is swept up – and the shop can say how much that was', () => {
  const s = quiet(3);
  for (let i = 0; i < 7; i++) Object.assign(s.rt.shards[i], { alive: true, x: 200 + i * 40, y: 600, val: i === 0 ? 4 : 1, born: 0, pull: 0 });
  s.rt.shardTop = 7; s.rt.waveTick = s.rt.endTick - 60; for (const l of s.rt.shards) l.born = s.rt.waveTick;
  const before = s.light;
  while (s.phase === 'wave') step(s);
  assert.equal(s.last.swept, 10); assert.equal(s.last.collected, 10); assert.equal(s.light, before + 10 + s.last.interest);
});

test('an enemy in a burning lane keeps its colour: it blinks white for a moment, at most 3 times a second', () => {
  const s = quiet(12), e = spawnAt(s, 'brute', 300, 300); e.maxHp = e.hp = 1e6;
  let blinks = 0, white = 0, last = false;
  run(s, 300, () => { if (s.rt.waveTick % CONFIG.wall.check === 0) hurt(s, e, 1, 0, 0, true); const on = e.flash > 0; if (on) white++; if (on && !last) blinks++; last = on; });
  assert.ok(blinks > 5 && blinks <= 15, `${blinks} blinks in 5 s`); assert.ok(white <= 45, `${white} of 300 ticks white`);
  hurt(s, e, 1, 0); assert.equal(e.flash, 4, 'a blow always shows');
});
