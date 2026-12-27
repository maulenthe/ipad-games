// The hand without a browser: fingers as points in the world.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { createHand, LIFT } from '../src/hand.js';
import { BAD, lineRows } from '../src/show.js';

const T = [[392, 112], [330, 440], [752, 128]], D = [462, 337], MILL = [232, 330];
function setup(lines = [], towers = 3) {
  const s = newGame(1); s.gold = 1000;
  for (const [x, y] of T.slice(0, towers)) applyAction(s, { type: 'build', ware: 'bolt', x, y });
  const id = s.towers.map((t) => t.id), name = Object.fromEntries(id.map((q, i) => [q, `t${i}`]));
  for (const stops of lines) applyAction(s, { type: 'line', stops: stops.map((q) => (q[0] === 't' ? id[q[1]] : q)) });
  const said = [], h = createHand({ get: () => s, fx: { pop() {}, snap() {}, release() {}, back() {} }, changed() {}, hint: (t) => said.push(t) });
  const swipe = (...pts) => { h.down(...pts[0]); for (const p of pts.slice(1)) h.move(...p); h.up(); };
  return { s, h, id, swipe, said, stops: () => s.lines.map((l) => l.stops.map((q) => name[q] ?? q).join('-')) };
}

test('Turm aus der Leiste ziehen: Er steht über dem Finger und rastet auf dem Hügel ein', () => {
  const g = setup([], 0);
  g.h.lift('bolt', 490, 625); g.h.move(400, 200); g.h.move(380, 172);
  assert.ok(g.h.spot.ok && g.h.spot.hill); assert.deepEqual([g.h.spot.x, g.h.spot.y], T[0]);
  g.h.up(); assert.equal(g.s.towers.length, 1); assert.equal(g.s.gold, 950);
});
test('Zurück in die Leiste oder auf gesperrten Boden: nichts gebaut, nichts bezahlt', () => {
  const g = setup([], 0);
  g.h.lift('bolt', 490, 625); g.h.move(400, 300); g.h.move(480, 650); g.h.up(true);
  g.h.lift('bolt', 490, 625); g.h.move(880, 368); assert.equal(g.h.spot.ok, false); g.h.up();
  assert.equal(g.s.towers.length, 0); assert.equal(g.s.gold, 1000); assert.equal(g.said.length, 1);
});
test('Tippen statt Ziehen: Leiste antippen, dann den Platz antippen', () => {
  const g = setup([], 0); g.h.lift('bolt', 490, 625); g.h.up(); assert.equal(g.h.armed, 'bolt');
  g.h.down(392, 112); g.h.up(); assert.equal(g.s.towers.length, 1); assert.equal(g.h.armed, null);
});
test('Vom Depot über einen Turm ziehen: Die Linie rastet ein, auch bei einem schnellen Wisch', () => {
  const g = setup(); g.swipe(D, [396, 120]); assert.deepEqual(g.stops(), ['d0-t0']);
  const q = setup(); q.swipe(D, T[0], T[2]); assert.deepEqual(q.stops(), ['d0-t0-t2']);
});
test('Vor dem Turm loslassen baut nichts', () => { const g = setup(); g.swipe(D, [430, 220]); assert.deepEqual(g.stops(), []); assert.equal(g.s.phase, 'intro'); });
test('Vom einsamen Turm oder von der Mühle zum Depot ziehen geht auch', () => {
  const g = setup(); g.swipe(T[0], D); g.swipe(MILL, D); assert.deepEqual(g.stops(), ['d0-t0', 'd0-ymill']);
});
test('Linie an die Mühle weiterziehen: beide Zahlen, Turm wartet länger, Gold kommt', () => {
  const g = setup([['d0', 't0']]); g.h.down(...T[0]); g.h.move(300, 240); g.h.move(...MILL);
  const { from, to } = g.h.info; assert.ok(to.sec > from.sec * 2 && from.gold === 0 && to.gold > 10);
  g.h.up(); assert.deepEqual(g.stops(), ['d0-t0-ymill']);
});
test('Ende weiterziehen verlängert und löst nie einen alten Halt, auch über Depot und vorletzten Halt', () => {
  const g = setup([['d0', 't0']]);
  g.swipe(T[0], T[2]); assert.deepEqual(g.stops(), ['d0-t0-t2']);
  g.h.down(...T[2]); g.h.move(...T[0]); g.h.move(...D); assert.deepEqual(g.h.lost, []); g.h.move(...T[1]); assert.deepEqual(g.h.info.halts, [2, 3]);
  g.h.up(); assert.deepEqual(g.stops(), ['d0-t0-t2-t1']);
  const q = setup([['d0', 't0']]); q.h.down(...T[0]); q.h.move(...T[2]); q.h.move(...T[0]); q.h.move(...D); q.h.up(); assert.deepEqual(q.stops(), ['d0-t0'], 'what this drag caught lets go again, the old stop stays');
});
test('In die Linie greifen und zu einem Turm biegen fügt ihn dort ein', () => {
  const g = setup([['d0', 't0']]); g.swipe([462, 230], [400, 380], [334, 438]); assert.deepEqual(g.stops(), ['d0-t1-t0']);
});
test('Ein Tipp auf den Turm wählt ihn, ein Tipp auf die Linie wählt die Linie, der nächste hebt es auf', () => {
  const g = setup([['d0', 't0']]); g.swipe(T[0]); assert.equal(g.h.picked, g.id[0]);
  g.swipe([462, 230]); assert.equal(g.h.selected, g.s.lines[0].id); assert.equal(g.h.picked, null);
  g.swipe([462, 230]); assert.equal(g.h.selected, 0);
});
test('Ohne Gold und ohne freie Linie sagt das Depot es', () => { const g = setup([['d0', 't0'], ['d0', 't1']]); g.s.gold = 5; g.swipe(D, [500, 500]); assert.equal(g.said.length, 1); assert.equal(g.s.lines.length, 2); });
test('Zug ziehen oder antippen und dann auf die Linie tippen', () => {
  const g = setup([['d0', 't0']]);
  g.h.lift('train', 590, 625); g.h.move(460, 284); assert.ok(g.h.info.to.sec < g.h.info.from.sec); g.h.up(); assert.equal(g.s.lines[0].trains.length, 2);
  g.h.lift('train', 590, 625); g.h.up(); assert.equal(g.h.armed, 'train');
  g.h.down(460, 232); g.h.up(); assert.equal(g.s.lines[0].trains.length, 3); assert.equal(g.h.armed, null);
});

test('Über der Leiste loslassen bricht ab: nichts gebaut, nichts umgelegt, nichts bezahlt', () => {
  const g = setup([['d0', 't0']]), gold = g.s.gold;
  g.h.down(...T[0]); g.h.move(360, 280); g.h.move(...T[1]); assert.ok(g.h.dragging()); assert.deepEqual(g.h.info.halts, [1, 2]); g.h.up(true);
  assert.deepEqual(g.stops(), ['d0-t0'], 'the line stays as it was');
  g.h.down(...D); g.h.move(430, 300); g.h.move(...MILL); g.h.up(true); assert.equal(g.s.lines.length, 1);
  g.h.lift('bolt', 500, 700); g.h.move(752, 128 + 52); g.h.up(true); assert.equal(g.s.towers.length, 3); assert.equal(g.s.gold, gold);
  g.h.lift('train', 700, 700); g.h.move(430, 220); g.h.up(true); assert.equal(g.s.lines[0].trains.length, 1);
  g.h.down(...T[0]); g.h.up(true); assert.equal(g.h.picked, g.id[0], 'a tap is a tap, wherever the finger lifts');
});

test('Ein Ertragsort hängt an nur einer Linie: Eine zweite rastet dort nicht ein und sagt warum', () => {
  const g = setup([['d0', 't0'], ['d0', 'ymill']]);
  g.h.down(...T[0]); g.h.move(300, 230); g.h.move(...MILL);
  assert.equal(g.h.refused, 'ymill'); assert.equal(g.h.snapped, null); g.h.up();
  assert.deepEqual(g.stops(), ['d0-t0', 'd0-ymill']);
  g.swipe(MILL, [250, 570], [690, 548]); assert.deepEqual(g.stops(), ['d0-t0', 'd0-ymill-ysaw'], 'its own line goes on from it');
});

test('Die Marke am Linienende gibt es nicht mehr: Wer ins Leere tippt, greift keine Linie', () => {
  const g = setup([['d0', 't0']]), at = g.h.handle(g.s.lines[0], { x: 0, y: 0, a: 0 });
  g.swipe([at.x, at.y], T[1]); assert.deepEqual(g.stops(), ['d0-t0']);
});

test('Fehlversuche nennen ihren Grund: zu teuer mit Betrag, Zug daneben, zu viele Züge', () => {
  const g = setup([['d0', 't0']]);
  g.s.gold = 20; g.h.lift('train', 700, 700); g.h.move(430, 220); g.h.up(); assert.equal(g.said.at(-1), 'Es fehlen 40 Gold');
  g.s.gold = 1000; g.h.lift('train', 700, 700); g.h.move(900, 560); g.h.up(); assert.equal(g.said.at(-1), 'Zieh ihn auf eine Linie');
  for (let i = 0; i < 3; i++) { g.h.lift('train', 700, 700); g.h.move(430, 220); g.h.up(); }
  assert.equal(g.s.lines[0].trains.length, 4); g.h.lift('train', 700, 700); g.h.move(430, 220); g.h.up();
  assert.equal(g.said.at(-1), 'Mehr als 4 Züge fahren hier nicht'); assert.equal(g.s.lines[0].trains.length, 4);
});

test('Einen Halt lösen: Die Vorschau sagt es rot und zeigt kein Grün', () => {
  const g = setup([['d0', 't0', 't2']]); g.h.down(572, 120); g.h.move(500, 118); g.h.move(...T[0]);
  assert.deepEqual(g.h.lost, [g.id[0]]); const rows = lineRows(g.h.info, 'bolt');
  assert.deepEqual([rows[0][1], rows[0][3]], ['Turm verliert Anschluss', BAD]); assert.ok(rows.every((r) => r[3] === '' || r[3] === BAD));
  g.h.up(true); assert.deepEqual(g.stops(), ['d0-t0-t2'], 'given up over the bar');
});
test('Unmögliches ist schon beim Ziehen rot: fünfter Zug, vierter Wagen, falsche Ware, erste Linie ohne Turm', () => {
  const g = setup([['d0', 't0']]), l = g.s.lines[0];
  for (let i = 0; i < 3; i++) applyAction(g.s, { type: 'drop', kind: 'train', target: l.id });
  g.h.lift('train', 700, 700); g.h.move(430, 272); assert.equal(g.h.deny, 'Mehr als 4 Züge fahren hier nicht'); assert.equal(g.h.info, null); g.h.up(); assert.equal(g.said.at(-1), 'Mehr als 4 Züge fahren hier nicht');
  for (const t of l.trains) t.wagons = 3;
  g.h.lift('wagon', 700, 700); g.h.move(430, 272); assert.equal(g.h.deny, 'Jeder Zug zieht höchstens 3 Wagen'); g.h.move(900, 560); assert.equal(g.h.deny, ''); g.h.up(true);
  g.s.towers[1].ware = 'shell'; g.h.down(...T[0]); g.h.move(300, 300); g.h.move(...T[1]); assert.equal(g.h.deny, 'Dieser Turm braucht Granaten'); g.h.up(); assert.deepEqual(g.stops(), ['d0-t0']);
  const q = setup([]); q.h.down(...D); q.h.move(...MILL); assert.equal(q.h.deny, 'Die erste Linie führt zum Turm'); q.h.up(); assert.equal(q.said.length, 1);
});
test('Am Finger gilt, worauf das Symbol zeigt: Zug und Turm hängen immer gleich weit darüber, auch am Hügel', () => {
  const g = setup([['d0', 't0'], ['d0', 't1']]), [a, b] = g.s.lines;
  g.h.lift('train', 700, 700); g.h.move(400, 330 + LIFT / 2); const under = g.h.target; g.h.move(330, 440); assert.equal(g.h.tip.y, 440 - LIFT); assert.equal(under, b.id);
  g.h.move(420, 170 + LIFT); assert.equal(g.h.target, a.id); assert.equal(g.h.tip.y, 170); g.h.up(true);
  g.h.lift('bolt', 700, 700);
  for (const [x, y] of [[770, 150], [752, 180], [700, 260]]) { g.h.move(x, y + LIFT); assert.deepEqual([g.h.tip.x, g.h.tip.y], [x, y]); }
  g.h.move(940, 420 + LIFT); assert.deepEqual([g.h.tip.x, g.h.tip.y], [940, 420]); assert.deepEqual([g.h.spot.x, g.h.spot.y], [930, 434], 'the hill takes it, the symbol does not jump');
  g.h.up(); assert.deepEqual([g.s.towers.at(-1).x, g.s.towers.at(-1).y], [930, 434]);
});
