import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { newGame, stockMax, station } from '../src/sim/state.js';
import { applyAction as act } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { bend, buildPath, nearest, sample } from '../src/sim/route.js';
import { groupSize, planWave } from '../src/sim/waves.js';
import { deserialize, serialize } from '../src/sim/migrate.js';
import { seedRng, random } from '../src/engine/rng.js';
import { play } from './bots.js';

const run = (s, sec) => { for (let i = 0; i < sec * CONFIG.tickRate; i++) { step(s); s._ev.length = 0; } return s; };
const started = (seed = 1) => { const s = newGame(seed); act(s, { type: 'line', stops: ['d0', 't0'] }); return s; };

test('Wegführung: jedes Stück liegt gerade oder auf 45°, mit höchstens einem Knick', () => {
  const a = { x: 0, y: 0 };
  for (const b of [{ x: 200, y: 60 }, { x: -90, y: 300 }, { x: 100, y: 100 }, { x: 0, y: -80 }]) {
    const m = bend(a, b, { x: 1, y: 0 });
    for (const [p, q] of m ? [[a, m], [m, b]] : [[a, b]]) {
      const dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y);
      assert.ok(dx < 5 || dy < 5 || Math.abs(dx - dy) < 5, `${dx}/${dy}`);
    }
  }
});

test('Wegführung: Die Form springt nicht, wenn der Finger eine Richtung wechselt', () => {
  const far = (p, q) => { let m = 0; for (let i = 0; i < q.xs.length; i++) m = Math.max(m, nearest(p, q.xs[i], q.ys[i], { d: 0, gap: 0 }).gap); return m; };
  let last = null;
  for (let i = 0; i <= 720; i++) {
    const w = i / 360 * Math.PI, p = buildPath([{ x: -100, y: 0 }, { x: 0, y: 0 }, { x: Math.cos(w) * 200, y: Math.sin(w) * 200 }]);
    if (last) assert.ok(far(last, p) < 12, `Sprung bei ${i / 2}°: ${far(last, p)}`);
    last = p;
  }
});

test('Weg: Stationen liegen auf dem Weg, sample und nearest passen zusammen', () => {
  const p = buildPath([{ x: 0, y: 0 }, { x: 200, y: 60 }, { x: 260, y: 300 }]), at = sample(p, p.stop[1], {});
  assert.ok(Math.hypot(at.x - 200, at.y - 60) < 0.01);
  assert.ok(Math.abs(nearest(p, 200, 60, { d: 0, gap: 0 }).d - p.stop[1]) < 0.01);
});

test('Die Zeit beginnt erst mit der ersten Linie', () => {
  const s = newGame(1); run(s, 5);
  assert.equal(s.t, 0); assert.equal(s.phase, 'intro');
  assert.ok(act(s, { type: 'line', stops: ['d0', 't0'] }));
  assert.equal(s.phase, 'play'); assert.equal(s.freeLines, CONFIG.line.start - 1);
});

test('Linien: nur vom Depot zu Türmen der gleichen Ware, keiner doppelt, nur mit freier Linie', () => {
  const s = started(); s.towers.push({ ...s.towers[0], id: 't5', site: 5, ware: 'shell', x: 200, y: 500 });
  for (const stops of [['t0', 'd0'], ['d0'], ['d0', 't0', 't0'], ['d0', 't5'], ['d0', 'd0'], ['d0', 'x'], null, ['d0', 5]]) assert.equal(act(s, { type: 'line', stops }), false, String(stops));
  act(s, { type: 'line', stops: ['d0', 't0'] }); act(s, { type: 'line', stops: ['d0', 't0'] });
  assert.equal(s.freeLines, 0);
  assert.equal(act(s, { type: 'line', stops: ['d0', 't0'] }), false);
});

test('Ein Zug lädt am Depot und füllt den Turm; ohne Linie schweigt er', () => {
  const s = newGame(1); assert.equal(s.towers[0].stock, 0);
  act(s, { type: 'line', stops: ['d0', 't0'] }); run(s, 3);
  assert.ok(s.towers[0].stock > 5, 'der erste Zug kommt beladen');
  run(s, 8); assert.equal(s.stats.kills, CONFIG.waves.scouts);
  const lone = started(); act(lone, { type: 'remove', line: lone.lines[0].id }); run(lone, 60);
  assert.equal(lone.stats.kills, 0); assert.ok(lone.gate < CONFIG.gate.hp);
});

test('Umlegen: Zug behält Ort und Ladung, ein Stopp weniger als zwei löst die Linie auf', () => {
  const s = started(); run(s, 16);
  const t = s.lines[0].trains[0]; t.pos = 150; t.cargo = 5;
  const old = sample(s.lines[0]._path, 150, {});
  assert.ok(act(s, { type: 'route', line: s.lines[0].id, stops: ['d0', 't0', 't3'] }));
  const now = sample(s.lines[0]._path, t.pos, {});
  assert.ok(Math.hypot(now.x - old.x, now.y - old.y) < 12); assert.equal(t.cargo, 5);
  s.tray.train = 1; s.tray.wagon = 1;
  act(s, { type: 'drop', kind: 'train', target: s.lines[0].id }); act(s, { type: 'drop', kind: 'wagon', target: s.lines[0].id });
  assert.ok(act(s, { type: 'route', line: s.lines[0].id, stops: ['d0'] }));
  assert.deepEqual([s.freeLines, s.tray.train, s.tray.wagon], [CONFIG.line.start, 1, 1]);
});

test('Belohnung: nach 2 Minuten hält das Spiel an, zwei verschiedene zur Wahl', () => {
  for (let seed = 1; seed < 12; seed++) {
    const s = play('warten', seed, 1, 119.5); s.gate = 20;
    while (s.phase === 'play') step(s);
    assert.equal(s.phase, 'reward'); assert.notEqual(s.offer[0], s.offer[1]);
    const t = s.t; run(s, 3); assert.equal(s.t, t);
    assert.equal(act(s, { type: 'remove', line: s.lines[0].id }), false);
    assert.ok(act(s, { type: 'reward', pick: 1 })); assert.equal(s.phase, 'play');
  }
});

test('Ausbau: mehr Vorrat, höchstens drei Stufen', () => {
  const s = started(); s.tray.up = 5; const a = stockMax(s.towers[0]);
  assert.ok(act(s, { type: 'drop', kind: 'up', target: 't0' })); assert.ok(stockMax(s.towers[0]) > a);
  act(s, { type: 'drop', kind: 'up', target: 't0' });
  assert.equal(act(s, { type: 'drop', kind: 'up', target: 't0' }), false); assert.equal(s.tray.up, 3);
});

test('Der Druck wandert: Zwei Angriffe nacheinander haben nie die gleiche Hauptseite', () => {
  for (let seed = 1; seed < 20; seed++) {
    const s = newGame(seed); let last = null;
    for (let n = 1; n <= CONFIG.waves.count; n++) { s.plan = planWave(s, n); assert.notEqual(s.plan.groups[0].road, last); last = s.plan.groups[0].road; assert.ok(s.plan.groups.every((g) => groupSize(g) > 0)); }
  }
});

test('Die zweite Ware kommt nach 8 Minuten mit eigenem Depot und Turm', () => {
  const s = play('gut', 7919, 6, 8 * 60 + 3);
  assert.equal(s.depots.length, 2); assert.ok(s.towers.some((t) => t.ware === 'shell'));
});

test('Spielstand: speichern und laden ergibt die gleiche Partie; kaputte Stände werden abgelehnt', () => {
  const a = play('gut', 3, 6, 300), b = deserialize(serialize(a));
  assert.ok(!serialize(a).includes('_path'));
  run(a, 40); run(b, 40);
  assert.equal(serialize(a), serialize(b));
  for (const bad of ['null', '{}', '{"saveVersion":99}', 'x']) assert.throws(() => deserialize(bad));
});

test('Fuzz: 2.000 zufällige Aktionen ohne Absturz, ohne NaN, ohne negative Mengen', () => {
  const s = newGame(5), r = { rng: seedRng(9) }, any = (l) => l[Math.floor(random(r) * l.length)];
  for (let i = 0; i < 2000; i++) {
    const ids = ['d0', 'd1', 'd9', ...s.towers.map((t) => t.id), 't99'], stops = Array.from({ length: 1 + Math.floor(random(r) * 4) }, () => any(ids));
    if (random(r) < 0.7) stops[0] = 'd0';
    const line = any([...s.lines.map((l) => l.id), 999]);
    act(s, any([{ type: 'line', stops }, { type: 'route', line, stops }, { type: 'remove', line }, { type: 'drop', kind: any(['train', 'wagon', 'up', 'line', 'x']), target: any([line, any(ids)]) }, { type: 'reward', pick: any([0, 1, 7]) }, { type: 'toString' }, null, {}]));
    run(s, 0.3); s.gate = 20;
    if (random(r) < 0.05) s.tray.train++;
  }
  const json = serialize(s);
  assert.ok(!/NaN|null,"stock|:-?Infinity/.test(json));
  assert.ok(s.freeLines >= 0 && Object.values(s.tray).every((n) => n >= 0) && s.towers.every((t) => t.stock >= 0 && t.stock <= stockMax(t)));
  assert.ok(s.lines.every((l) => l.trains.every((t) => t.cargo >= 0 && Number.isFinite(t.pos)) && l.stops.every((id) => station(s, id))));
});
