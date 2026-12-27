import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { goodsShare, newGame, price, rangeOf, sellPrice, stockMax, station, yieldOf } from '../src/sim/state.js';
import { DOTS, blocked, judge, magnet } from '../src/sim/ground.js';
import { applyAction as act } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { bend, buildPath, nearest, sample } from '../src/sim/route.js';
import { groupSize, planWave } from '../src/sim/waves.js';
import { deserialize, serialize } from '../src/sim/migrate.js';
import { seedRng, random } from '../src/engine/rng.js';
import { play } from './bots.js';

const run = (s, sec) => { for (let i = 0; i < sec * CONFIG.tickRate; i++) { step(s); s._ev.length = 0; } return s; };
const [H0, H1, H2] = CONFIG.hills;
const build = (s, at, ware = 'bolt') => { assert.ok(act(s, { type: 'build', ware, x: at.x, y: at.y })); return s.towers.at(-1); };
const started = (seed = 1, extra = []) => { const s = newGame(seed); const t = build(s, H0); act(s, { type: 'line', stops: ['d0', t.id, ...extra] }); s.gold = 1000; return s; };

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

test('Die Zeit beginnt erst mit Turm und Linie; der erste Angriff kommt dort, wo der Turm steht', () => {
  const s = newGame(1); run(s, 5); assert.equal(s.t, 0);
  assert.equal(act(s, { type: 'line', stops: ['d0', 'ymill'] }), false, 'die erste Linie versorgt einen Turm');
  const t = build(s, CONFIG.hills[3]); assert.equal(s.gold, CONFIG.start.gold - CONFIG.towers.bolt.price);
  assert.ok(act(s, { type: 'line', stops: ['d0', t.id] }));
  assert.equal(s.phase, 'play'); assert.equal(s.plan.groups[0].road, 'se'); assert.equal(s.freeLines, CONFIG.line.start - 1);
});

test('Gelände: Wald, Wasser, Weg, Tor, Ertragsorte und andere Türme sperren; weit weg vom Weg geht nicht', () => {
  const s = newGame(1), no = (x, y, why) => { assert.equal(judge(s, 'bolt', x, y).why, why, `${x}/${y}`); assert.equal(act(s, { type: 'build', ware: 'bolt', x, y }), false); };
  no(880, 316, 'water'); no(604, 172, 'wood'); no(300, 150, 'road'); no(590, 270, 'full'); no(232, 330, 'full'); no(270, 522, 'later'); no(600, 20, 'edge'); no(1000, 440 - 90, 'later'); no(718, 343, 'later');
  assert.equal(judge(s, 'bolt', 60, 330).why, 'far');
  build(s, H0); assert.equal(blocked(s, H0.x + 40, H0.y), 'full');
  s.gold = 10; assert.equal(act(s, { type: 'build', ware: 'bolt', x: H1.x, y: H1.y }), false); assert.equal(s.gold, 10);
  assert.equal(act(s, { type: 'build', ware: 'shell', x: H1.x, y: H1.y }), false, 'ohne Granat-Depot kein Granatturm');
  for (const bad of [{ x: NaN, y: 1 }, { x: '5', y: 5 }, {}]) assert.equal(act(s, { type: 'build', ware: 'bolt', ...bad }), false);
});

test('Hügel gibt mehr Reichweite, nah am Weg gibt mehr Treffer', () => {
  const s = newGame(1), hill = judge(s, 'bolt', H0.x, H0.y), c = CONFIG.towers;
  assert.equal(hill.range, c.bolt.range * c.hill);
  const flat = [...Array(30)].map((_, i) => judge(s, 'bolt', 1010 + i, 440 - i * 0)).find((j) => j.ok), far = judge(s, 'bolt', 1010, 430), near = judge(s, 'bolt', 1010, 490);
  assert.ok(flat && !near.hill && near.hits > far.hits, `${near.hits} > ${far.hits}`); assert.ok(near.risk && !far.risk);
});

test('Magnet: Der Turm rastet auf dem Hügel ein und springt vom Weg auf freien Boden', () => {
  const s = newGame(1), a = magnet(s, 'bolt', H0.x + 20, H0.y - 15); assert.deepEqual([a.x, a.y], [H0.x, H0.y]);
  const p = DOTS.find((q) => q.road === 'nw' && q.d > 260), b = magnet(s, 'bolt', p.x + 12, p.y - 12); assert.ok(b.ok && Math.hypot(b.x - p.x, b.y - p.y) < 60);
});

test('Linien: vom Depot zu Türmen der gleichen Ware und zu Ertragsorten, keiner doppelt; die dritte kostet Gold', () => {
  const s = started(), t = s.towers[0].id; s.towers.push({ ...s.towers[0], id: 't99', ware: 'shell', x: 200, y: 400 });
  for (const stops of [[t, 'd0'], ['d0'], ['d0', t, t], ['d0', 't99'], ['d0', 'd0'], ['d0', 'x'], null, ['d0', 5], ['d0', 'ygold']]) assert.equal(act(s, { type: 'line', stops }), false, String(stops));
  assert.ok(act(s, { type: 'line', stops: ['d0', 'ymill', t] })); assert.equal(s.freeLines, 0); assert.equal(s.gold, 1000);
  assert.ok(act(s, { type: 'line', stops: ['d0', 'ysaw'] })); assert.equal(s.gold, 1000 - CONFIG.line.price);
  s.gold = 0; assert.equal(act(s, { type: 'line', stops: ['d0', 'ymine'] }), false);
});

test('Ein Zug lädt am Depot und füllt den Turm; ohne Linie schweigt er', () => {
  const s = started(); assert.equal(s.towers[0].stock, 0); run(s, 4);
  assert.ok(s.towers[0].stock > 5, 'der erste Zug kommt beladen');
  run(s, 9); assert.equal(s.stats.kills, CONFIG.waves.scouts);
  const lone = started(); act(lone, { type: 'remove', line: lone.lines[0].id }); run(lone, 70);
  assert.equal(lone.stats.kills, 0); assert.ok(lone.gate < CONFIG.gate.hp);
});

test('Ein Zug teilt sich: Jeder Halt bekommt den gleichen Anteil, Ertrag kommt als Gold zum Depot', () => {
  assert.equal(goodsShare(['d0', 't1']), 1); assert.equal(goodsShare(['d0', 't1', 'ymill']), 0.5); assert.equal(goodsShare(['d0', 'ymill']), 0);
  const s = started(1, ['ymill']), g = s.gold; let most = 0, sacks = 0;
  for (let i = 0; i < 30 * CONFIG.tickRate; i++) { step(s); const t = s.lines[0].trains[0]; if (t.stop === 0 && t.pos === 0) most = t.cargo; sacks = Math.max(sacks, t.sacks); }
  assert.equal(most, CONFIG.train.cargo / 2); assert.equal(sacks, CONFIG.train.cargo / 2);
  assert.ok(s.stats.earned > 0); assert.equal(s.gold, g + s.stats.earned + s.stats.kills * CONFIG.enemies.runner.gold);
});

test('Vorschau: Die Zahlen stimmen mit dem, was der Zug wirklich bringt', () => {
  const s = started(1, ['ymill']), l = s.lines[0], say = yieldOf(s, l.stops, l._path.len);
  s.t = -400; s.waveAt = 1e9; run(s, 30); const from = s.stats.earned; run(s, 240);
  const real = (s.stats.earned - from) / 4; assert.ok(Math.abs(real - say.gold) < say.gold * 0.15, `${real} gegen ${say.gold}`);
  const alone = yieldOf(s, l.stops.slice(0, 2), l._path.stop[1]); assert.ok(say.sec > alone.sec * 2 && alone.gold === 0);
});

test('Plündern: Der Feind legt einen Ertragsort still, der nächste Zug weckt ihn', () => {
  const s = started(); s.waveAt = 1e9; const y = station(s, 'ymine');
  for (let i = 0; i < 8; i++) s.enemies.push({ id: 900 + i, road: 'ne', kind: 'brute', d: 100, hp: 9999, max: 9999, off: 0 });
  run(s, 18); assert.ok(y.down && y.stock === 0); assert.equal(s.stats.raids, 1); s.enemies.length = 0;
  run(s, 20); assert.equal(y.stock, 0, 'ruht');
  act(s, { type: 'line', stops: ['d0', 'ymine'] }); run(s, 12); assert.ok(!y.down); run(s, 12); assert.ok(s.stats.earned > 0);
});

test('Nah am Weg: Der Feind zerstört den Turm, er schweigt, der Zug richtet ihn auf', () => {
  const s = started(), t = build(s, judge(s, 'bolt', 1010, 490)); s.waveAt = 1e9;
  for (let i = 0; i < 6; i++) s.enemies.push({ id: 900 + i, road: 'se', kind: 'brute', d: 120, hp: 9999, max: 9999, off: 0 });
  run(s, 16); assert.ok(t.down); s.enemies.length = 0; act(s, { type: 'line', stops: ['d0', t.id] }); run(s, 14); assert.ok(!t.down && t.stock > 0);
});

test('Umlegen: Zug behält Ort und Ladung, ein Stopp weniger als zwei löst die Linie auf', () => {
  const s = started(), l = s.lines[0]; run(s, 16);
  const t = l.trains[0]; t.pos = 150; t.cargo = 5;
  const old = sample(l._path, 150, {});
  assert.ok(act(s, { type: 'route', line: l.id, stops: ['d0', s.towers[0].id, 'ymill'] }));
  const now = sample(l._path, t.pos, {});
  assert.ok(Math.hypot(now.x - old.x, now.y - old.y) < 12); assert.equal(t.cargo, 5);
  act(s, { type: 'drop', kind: 'train', target: l.id }); act(s, { type: 'drop', kind: 'wagon', target: l.id });
  assert.ok(act(s, { type: 'route', line: l.id, stops: ['d0'] }));
  assert.deepEqual([s.freeLines, s.tray.train, s.tray.wagon], [CONFIG.line.start, 1, 1]);
  assert.equal(price(s, 'train'), 0, 'ein Zug aus dem Vorrat ist schon bezahlt');
});

test('Ein Turm genau auf dem Gleis seiner Ware hängt sofort an der Linie', () => {
  const s = started(), a = s.towers[0]; act(s, { type: 'route', line: s.lines[0].id, stops: ['d0', a.id] });
  const p = s.lines[0]._path; let at = null;
  for (let d = 80; d < p.len - 60 && !at; d += 5) { const q = sample(p, d, {}); if (judge(s, 'bolt', q.x, q.y).ok) at = { x: q.x, y: q.y }; }
  assert.ok(at); const t = build(s, at); assert.deepEqual(s.lines[0].stops, ['d0', t.id, a.id]);
});

test('Ausbau: zwei Stufen gegen Gold; Verkauf gibt einen Teil zurück und nimmt den Turm von der Linie', () => {
  const s = started(), t = s.towers[0], a = stockMax(t), r = rangeOf(t), up = CONFIG.towers.up.price;
  assert.ok(act(s, { type: 'up', tower: t.id })); assert.ok(stockMax(t) > a && rangeOf(t) > r); assert.equal(s.gold, 1000 - up[0]);
  assert.ok(act(s, { type: 'up', tower: t.id })); assert.equal(act(s, { type: 'up', tower: t.id }), false);
  const gold = s.gold, back = sellPrice(t); assert.ok(back < CONFIG.towers.bolt.price + up[0] + up[1]);
  assert.ok(act(s, { type: 'sell', tower: t.id })); assert.equal(s.gold, gold + back); assert.equal(s.lines.length, 0); assert.equal(s.towers.length, 0);
});

test('Besondere Wahl: nach jedem fünften Angriff zwei verschiedene, das Tal ändert sich wirklich', () => {
  for (const kind of CONFIG.special.kinds) {
    const s = started(); s.wave = 5; s.waveAt = 1e9; s.t = 99; s.stats.scouts = true; run(s, 0.1);
    assert.equal(s.phase, 'reward'); assert.notEqual(s.offer[0], s.offer[1]);
    const t = s.t; run(s, 3); assert.equal(s.t, t); assert.equal(act(s, { type: 'remove', line: s.lines[0].id }), false);
    s.offer = [kind, 'x']; assert.ok(act(s, { type: 'reward', pick: 0 })); assert.equal(s.phase, 'play'); run(s, 1); assert.equal(s.phase, 'play', 'nur einmal');
    if (kind === 'gold') assert.ok(station(s, 'ygold'));
    if (kind === 'depot') assert.ok(station(s, 'd2'));
    if (kind === 'clear') assert.ok(judge(s, 'bolt', CONFIG.hills[4].x, CONFIG.hills[4].y).ok);
    if (kind === 'marsh') {
      const go = (road) => { const e = { id: 9, road, kind: 'runner', d: 150, hp: 9, max: 9, off: 0 }; s.enemies.push(e); run(s, 2); s.enemies.length = 0; return e.d; };
      assert.ok(go('se') < go('ne') - 10);
    }
  }
});

test('Der Druck wandert: Zwei Angriffe nacheinander haben nie die gleiche Hauptseite', () => {
  for (let seed = 1; seed < 20; seed++) {
    const s = newGame(seed); let last = null;
    for (let n = 1; n <= CONFIG.waves.count; n++) { s.plan = planWave(s, n); assert.notEqual(s.plan.groups[0].road, last); last = s.plan.groups[0].road; assert.ok(s.plan.groups.every((g) => groupSize(g) > 0)); }
  }
});

test('Die zweite Ware kommt nach 7 Minuten mit eigenem Depot und einer Linie', () => {
  const s = play('gut', 7919, 5, CONFIG.shellAt - 1), n = s.freeLines + s.lines.length; run(s, 2);
  assert.ok(station(s, 'd1')); assert.equal(s.freeLines + s.lines.length, n + 1);
});

test('Spielstand: speichern und laden ergibt die gleiche Partie; alte und kaputte Stände werden abgelehnt', () => {
  const a = play('gut', 3, 5, 300), b = deserialize(serialize(a));
  assert.ok(!/"_/.test(serialize(a)));
  run(a, 40); run(b, 40);
  assert.equal(serialize(a), serialize(b));
  for (const bad of ['null', '{}', '{"saveVersion":99}', '{"saveVersion":1,"towers":[]}', 'x']) assert.throws(() => deserialize(bad));
});

test('Fuzz: 2.000 zufällige Aktionen ohne Absturz, ohne NaN, ohne negative Mengen', () => {
  const s = started(5), r = { rng: seedRng(9) }, any = (l) => l[Math.floor(random(r) * l.length)];
  for (let i = 0; i < 2000; i++) {
    const ids = ['d0', 'd1', 'd2', 'd9', 'ymill', 'ysaw', 'ymine', 'ygold', ...s.towers.map((t) => t.id), 't99'], stops = Array.from({ length: 1 + Math.floor(random(r) * 4) }, () => any(ids));
    if (random(r) < 0.7) stops[0] = 'd0';
    const line = any([...s.lines.map((l) => l.id), 999]), tower = any(ids);
    act(s, any([{ type: 'line', stops }, { type: 'route', line, stops }, { type: 'remove', line }, { type: 'drop', kind: any(['train', 'wagon', 'up', 'line', 'x']), target: any([line, any(ids)]) }, { type: 'reward', pick: any([0, 1, 7]) },
      { type: 'build', ware: any(['bolt', 'shell', 'constructor']), x: random(r) * 1180, y: random(r) * 660 }, { type: 'up', tower }, { type: 'sell', tower: random(r) < 0.3 ? tower : 'x' }, { type: 'toString' }, null, {}]));
    run(s, 0.3); s.gate = 20; if (random(r) < 0.1) s.gold += 100;
  }
  assert.ok(!/NaN|Infinity|null,"stock/.test(serialize(s)));
  assert.ok(s.gold >= 0 && s.freeLines >= 0 && Object.values(s.tray).every((n) => n >= 0) && s.towers.every((t) => t.stock >= 0 && t.stock <= stockMax(t)));
  assert.ok(s.lines.every((l) => l.trains.every((t) => t.cargo >= 0 && t.sacks >= 0 && Number.isFinite(t.pos)) && l.stops.every((id) => station(s, id))));
});
