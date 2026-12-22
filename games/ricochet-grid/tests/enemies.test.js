// The five late enemy types and the boss of wave 20 (VISION "Gegner").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit } from '../src/sim/state.js';
import { step, beginWave, hurt } from '../src/sim/step.js';
import { spawnAt, spawnFlock } from '../src/sim/enemies.js';
import { recalc } from '../src/sim/mods.js';
import { dropScale, planWave, waveDef } from '../src/sim/waves.js';
import { near } from '../src/render.js';

const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2, HZ = CONFIG.tickRate;

/** A running wave with no planned enemies and exactly the given units. */
function arena(types = []) {
  const s = createState(5);
  s.units = types.map(t => makeUnit(s, t));
  recalc(s);
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }]; // keeps the wave open
  return s;
}
/** A standing wall of light across the way of an enemy at (x, y). */
function wallAt(s, x, y) {
  Object.assign(s.rt.walls[0], { x1: x, y1: y - 30, x2: x, y2: y + 30, born: 0, until: 1e9, dmg: 1, slot: 0 });
}
const shard = (s, x, y, val = 1) => Object.assign(s.rt.shards[s.rt.shardTop++], { alive: true, x, y, val, born: 0 });

test('ten enemy types and two bosses stand in the wave table; wave 20 brings the Gegen-Kern', () => {
  const seen = new Set(CONFIG.waveTable.flatMap(row => Object.keys(row.mix)));
  for (const t of seen) assert.ok(CONFIG.enemies[t], `unknown enemy ${t}`);
  const bosses = [...seen].filter(t => CONFIG.enemies[t].boss);
  assert.deepEqual(bosses.sort(), ['anticore', 'ram']);
  assert.equal(seen.size - bosses.length, 10);
  assert.equal(CONFIG.waveTable[19].mix.anticore, 1);
  assert.equal(CONFIG.waveTable[9].mix.ram, 1);
});

test('Springer: a wall of light burns a runner, the Springer leaps over it', () => {
  const s = arena();
  const run = spawnAt(s, 'runner', 200, CY, 3), jump = spawnAt(s, 'jumper', 200, CY - 200, 3);
  wallAt(s, 200, CY); 
  Object.assign(s.rt.walls[1], { x1: 200, y1: CY - 230, x2: 200, y2: CY - 170, born: 0, until: 1e9, dmg: 1, slot: 0 });
  for (let i = 0; i < CONFIG.wall.check * 2; i++) step(s);
  assert.ok(run.hp < run.maxHp, 'the runner burns');
  assert.equal(jump.hp, jump.maxHp, 'the Springer does not');
});

test('Löscher: walls of light in its reach go out, walls further away stay', () => {
  const s = arena();
  const e = spawnAt(s, 'eraser', 200, CY, 3), reach = CONFIG.enemies.eraser.erase;
  wallAt(s, 200 + reach - 20, CY);
  Object.assign(s.rt.walls[1], { x1: 200 + reach + 60, y1: 100, x2: 200 + reach + 60, y2: 160, born: 0, until: 1e9, dmg: 1, slot: 0 });
  for (let i = 0; i < CONFIG.wall.check; i++) step(s);
  assert.ok(e.alive);
  assert.ok(s.rt.walls[0].until <= s.rt.waveTick, 'the near wall is out');
  assert.ok(s.rt.walls[1].until > s.rt.waveTick, 'the far wall still burns');
});

test('Störer: a unit in its reach keeps only a share of its speed', () => {
  const far = arena(['orbiter']), near = arena(['orbiter']);
  const u = near.units[0];
  spawnAt(near, 'jammer', u.x + 40, u.y, 1).speed = 0;
  for (let i = 0; i < 30; i++) { step(far); step(near); }
  const turnFar = far.units[0].oa - far.units[0].ha, turnNear = u.oa - u.ha;
  assert.equal(near.rt.jammed[0], 1);
  assert.equal(far.rt.jammed[0], 0);
  // The first tick runs free (the Störer is seen after it has moved once).
  assert.ok(Math.abs(turnNear / turnFar - CONFIG.jamShare) < 0.03, `share ${turnNear / turnFar}`);
});

test('Dieb: takes lying light and carries it over the frame – the light is lost', () => {
  const s = arena();
  const bag = CONFIG.enemies.thief.bag;
  for (let k = 0; k < bag; k++) shard(s, 60 + k * 14, CY, 2);
  const t = spawnAt(s, 'thief', 20, CY, 3);
  const light = s.light;
  for (let i = 0; i < 10 * HZ && t.alive; i++) step(s);
  assert.ok(!t.alive, 'the thief left the field');
  assert.equal(s.last.stolen, bag * 2);
  assert.equal(s.light, light);
  assert.ok(s.rt.shards.every(o => !o.alive));
  assert.equal(s.core.hp, s.core.maxHp, 'it never touched the core');
});

test('Dieb: its loot falls when it dies; with no light on the field it walks to the core', () => {
  const s = arena();
  shard(s, 60, CY, 3);
  const t = spawnAt(s, 'thief', 20, CY, 3);
  for (let i = 0; i < HZ && t.carry === 0; i++) step(s);
  assert.equal(t.carry, 3);
  s.rt.dropScale = 0; // its own light does not fall, the loot does
  hurt(s, t, 1e6, 0);
  const dropped = s.rt.shards.filter(o => o.alive);
  assert.equal(dropped.length, 1);
  assert.equal(dropped[0].val, 3);

  const s2 = arena();
  s2.wave = 7; // a wave whose enemies hit the core in full
  const t2 = spawnAt(s2, 'thief', 20, CY, 3);
  for (let i = 0; i < 30 * HZ && t2.alive; i++) step(s2);
  assert.equal(s2.core.hp, s2.core.maxHp - CONFIG.enemies.thief.hit);
});

test('Elite: its light always falls and is no part of the wave budget', () => {
  const s = arena();
  s.rt.dropScale = 0;
  hurt(s, spawnAt(s, 'elite', 300, 300, 0), 1e6, 0);
  hurt(s, spawnAt(s, 'brute', 500, 300, 0), 1e6, 0);
  const dropped = s.rt.shards.filter(o => o.alive);
  assert.equal(dropped.length, 1);
  assert.equal(dropped[0].val, CONFIG.enemies.elite.light);
  // Wave 12 has an elite: the drop share is the same as without it.
  const row = CONFIG.waveTable[11], count = row.mix.elite;
  const withElite = dropScale(12);
  delete row.mix.elite;
  const without = dropScale(12);
  row.mix.elite = count;
  assert.equal(withElite, without);
});

test('heavy and special enemies arrive after the start of a wave, a thief when light is lying', () => {
  const s = createState(3);
  s.wave = 17;
  const plan = planWave(s), ticks = CONFIG.waveTable[16].win * HZ;
  for (const p of plan) {
    const late = CONFIG.enemies[p.type].late || 0;
    assert.ok(p.tick >= Math.floor(late * ticks), `${p.type} at ${p.tick}`);
  }
  assert.ok(plan.some(p => p.type === 'thief') && plan.some(p => p.type === 'elite') && plan.some(p => p.type === 'eraser'));
});

test('Gegen-Kern: satellites take most of a blow; each lost quarter closes the frame and calls them back', () => {
  const s = arena(['runner']);
  s.wave = 20;
  const def = CONFIG.enemies.anticore;
  const boss = spawnAt(s, 'anticore', CX, 0, 0);
  const sats = () => s.rt.enemies.filter(e => e.alive && e.type === 'sat');
  assert.equal(sats().length, def.sats);
  assert.equal(boss.charges, def.sats);
  hurt(s, boss, 100, 0);
  assert.ok(Math.abs(boss.maxHp - boss.hp - 100 * def.guarded) < 1e-6, 'guarded');
  for (const e of sats()) hurt(s, e, 1e6, 0);
  assert.equal(boss.charges, 0);
  const before = boss.hp;
  hurt(s, boss, 100, 0);
  assert.ok(Math.abs(before - boss.hp - 100) < 1e-6, 'open');
  // Down to three quarters: stage 1.
  hurt(s, boss, boss.hp - boss.maxHp * 0.75 + 1, 0);
  assert.equal(boss.mode, 1);
  assert.equal(s.rt.inset, CONFIG.shrink);
  assert.equal(sats().length, def.sats, 'the satellites are back');
  // Units end up inside the new frame and stay there.
  const u = s.units[0], lo = CONFIG.shrink + CONFIG.units.runner.r;
  for (let i = 0; i < 20 * HZ; i++) {
    step(s);
    if (i > 2 * HZ) assert.ok(u.x >= lo - 1e-6 && u.x <= W - lo + 1e-6 && u.y >= lo - 1e-6 && u.y <= H - lo + 1e-6, `unit at ${u.x}, ${u.y}`);
  }
  // All stages: the frame closes three times, never more.
  hurt(s, boss, 0, 0);
  for (const e of sats()) hurt(s, e, 1e6, 0);
  hurt(s, boss, boss.hp - 1, 0);
  assert.equal(boss.mode, 1 + 1, 'one blow, one stage');
  for (const e of sats()) hurt(s, e, 1e6, 0);
  hurt(s, boss, 0.1, 0);
  for (const e of sats()) hurt(s, e, 1e6, 0);
  hurt(s, boss, 0.1, 0);
  assert.equal(s.rt.inset, CONFIG.shrink * def.stages);
});

test('Gegen-Kern: it circles in, calls help, and strikes the core once when nobody stops it', () => {
  const s = arena();
  s.wave = 20;
  const def = CONFIG.enemies.anticore;
  const boss = spawnAt(s, 'anticore', CX, 0, 0);
  let called = 0;
  for (let i = 0; i < 200 * HZ && boss.alive && s.phase === 'wave'; i++) {
    step(s);
    called = Math.max(called, s.rt.alive);
    for (const e of s.rt.enemies) if (e.alive && e !== boss && e.type !== 'sat') { e.alive = false; s.rt.alive--; } // the helpers are not the point here
  }
  assert.ok(called > 1 + def.sats, 'it called help');
  assert.ok(!boss.alive);
  // Its own blow, and at most a few helpers it called right at the core in its last moments.
  assert.ok(s.core.hp <= s.core.maxHp - def.hit && s.core.hp >= s.core.maxHp - def.hit - 20, `core at ${s.core.hp}`);
  // Its satellites are free now and head for the core.
  const sat = s.rt.enemies.find(e => e.alive && e.type === 'sat');
  if (s.phase === 'wave' && sat) { const d0 = Math.hypot(sat.x - CX, sat.y - CY); for (let i = 0; i < 30; i++) step(s); assert.ok(!sat.alive || Math.hypot(sat.x - CX, sat.y - CY) < d0); }
});

test('a shuttle turns back at the frame that has closed in', () => {
  const s = arena(['shuttle']);
  const u = s.units[0];
  for (let i = 0; i < 40; i++) step(s);
  s.rt.inset = 2 * CONFIG.shrink;
  const lo = s.rt.inset + CONFIG.units.shuttle.r;
  for (let i = 0; i < 10 * HZ; i++) {
    step(s);
    if (i > HZ) assert.ok(u.x >= lo - 1e-6 && u.x <= W - lo + 1e-6, `shuttle at ${u.x}`);
  }
});

// v0.15 "Lesbarkeit": few enemies with meaning instead of a field full of outlines.
test('a late wave shows at most 40 threats at once (a flock counts once); the boss waves bring only a few guards', async () => {
  const { playRun, goodBot, pilot } = await import('./bots.js');
  const most = Array(21).fill(0), grps = new Set();
  for (const seed of [1, 2, 3]) {
    const hands = pilot();
    playRun(seed, goodBot(), { hands: (st) => {
      hands(st);
      let n = 0; grps.clear();
      for (let i = 0; i < st.rt.top; i++) { const e = st.rt.enemies[i]; if (e.alive) { if (e.grp) grps.add(e.grp); else n++; } }
      most[st.wave] = Math.max(most[st.wave], n + grps.size);
    } });
  }
  assert.ok(Math.max(...most) <= 40, `most threats at once by wave: ${most.slice(1)}`);
  for (let wave = 11; wave <= 19; wave++) {
    const s = createState(4);
    s.wave = wave;
    assert.ok(planWave(s).filter(r => r.type === 'swarm').every(r => r.flock === CONFIG.flock.size), 'a swarm arrives as whole flocks');
  }
  for (const wave of [10, 20]) {
    const mix = waveDef(wave).mix, guards = Object.entries(mix).filter(([t]) => !CONFIG.enemies[t].boss).reduce((a, [, n]) => a + n, 0);
    assert.ok(guards <= 24, `wave ${wave}: ${guards} besides the boss`);
  }
});

test('a flock keeps its shape: members on a ring inside the frame, one group, all walking the same way', () => {
  const s = arena();
  spawnFlock(s, 'swarm', 300, 0, 6, 0);
  const m = s.rt.enemies.filter(e => e.alive && e.type === 'swarm');
  assert.equal(m.length, 6);
  assert.ok(m.every(e => e.grp === m[0].grp && e.grp > 0 && e.dx === m[0].dx && e.dy === m[0].dy));
  assert.deepEqual(m.map(e => e.k).sort(), [0, 1, 2, 3, 4, 5]);
  assert.ok(m.every(e => e.y > 0), 'the ring is inside the frame, not squashed on the edge');
  const gap = () => Math.hypot(m[0].x - m[3].x, m[0].y - m[3].y), before = gap();
  for (let i = 0; i < 120; i++) step(s);
  assert.ok(Math.abs(gap() - before) < 0.01, 'the shape holds while it walks');
  spawnFlock(s, 'swarm', 900, 0, 6, 0);
  assert.ok(s.rt.enemies.some(e => e.alive && e.grp && e.grp !== m[0].grp), 'the next flock is another group');
});

test('nothing enters under the core number; far enemies are quiet, near ones burn', () => {
  const s = createState(9);
  for (let wave = 1; wave <= 19; wave++) {
    s.wave = wave;
    for (const r of planWave(s)) if (r.edge === 0) assert.ok(r.t < CONFIG.hudGap[0] || r.t > CONFIG.hudGap[1], `wave ${wave} t ${r.t}`);
  }
  assert.ok(near(CX + 100, CY) === 1 && near(40, 40) === CONFIG.look.dim);
  assert.ok(near(CX, 40) < CONFIG.look.dim, 'faint under the core number');
});
