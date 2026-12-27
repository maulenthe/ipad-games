// The guided first game (docs/RELEASE_CHECK.md "Tutorial"): order of the steps, the nudge after 8 seconds,
// skipping, closing the app in the middle, and that it cannot be lost. The tips: once, never during the intro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/text.js';
import { createGuide } from '../src/guide.js';
import { newGame, price, station } from '../src/sim/state.js';
import { applyAction as act } from '../src/sim/actions.js';
import { step } from '../src/sim/step.js';
import { deserialize, serialize } from '../src/sim/migrate.js';
import { planWave, startWave } from '../src/sim/waves.js';

const G = CONFIG.guide, H = CONFIG.hills, HILL = { nw: 0, sw: 1, ne: 2, se: 3 };
const fresh = () => ({ guided: false, tips: {} });
/** One second of the game with the intro looking on, ten pictures a second. */
const second = (s, g, n = 1) => { for (let i = 0; i < n * 10; i++) { for (let k = 0; k < CONFIG.tickRate / 10; k++) { step(s); s._ev.length = 0; } g.update(0.1, s); if (g.over) { g.over = false; act(s, { type: 'guide', on: false }); } } };
/** A player who does at once what each step asks for. Returns the steps in the order they came. */
function follow(s, g, stopAt) {
  const seen = [];
  for (let i = 0; i < 400 && s.guide; i++) {
    second(s, g);
    if (g.step && seen.at(-1) !== g.step) seen.push(g.step);
    if (g.step === stopAt) break;
    if (g.step === 'tower') act(s, { type: 'build', ware: 'bolt', x: H[0].x, y: H[0].y });
    else if (g.step === 'line') act(s, { type: 'line', stops: ['d0', s.towers[0].id] });
    else if (g.step === 'mill') act(s, { type: 'line', stops: ['d0', 'ymill'] });
    else if (g.step === 'buy') { const h = H[HILL[s.plan.groups[0].road] || 1]; act(s, { type: 'build', ware: 'bolt', x: h.x, y: h.y }); }
    else if (g.step === 'link') act(s, { type: 'route', line: s.lines[0].id, stops: [...s.lines[0].stops, s.towers[1].id] });
  }
  return seen;
}

test('The intro goes: goal, tower, line, tower fires, mill and gold, buy, danger, how it ends', () => {
  const s = newGame(5, true), meta = fresh(), g = createGuide(meta), seen = follow(s, g);
  assert.deepEqual(seen, G.steps.map((x) => x.id)); assert.deepEqual(seen, ['goal', 'tower', 'line', 'fire', 'mill', 'gold', 'buy', 'link', 'foe', 'raid', 'end']);
  assert.equal(s.guide, false); assert.equal(meta.guided, true); assert.equal(g.step, '');
  for (const x of G.steps) assert.ok(TEXT.guide[x.id], `step ${x.id} needs its sentence`);
  assert.ok(s.t < 150, `the intro of a quick player takes ${s.t.toFixed(0)} s of the game`);
});

test('The first success comes in the first minute: the tower shoots the scouts', () => {
  const s = newGame(5, true), g = createGuide(fresh()); follow(s, g, 'mill');
  assert.equal(s.stats.kills, CONFIG.waves.scouts); assert.ok(s.t < 30, `${s.t}`); assert.equal(s.gate, CONFIG.gate.hp);
});

test('Eight seconds without the move: the step shows itself again, bolder; steps that only show never do', () => {
  const s = newGame(5, true), g = createGuide(fresh());
  for (let i = 0; i < (G.steps[0].time + 1) * 10; i++) g.update(0.1, s);
  assert.equal(g.step, 'tower'); assert.equal(g.bold, false);
  for (let i = 0; i < G.nudge * 10 - 15; i++) g.update(0.1, s); assert.equal(g.bold, false);
  for (let i = 0; i < 20; i++) g.update(0.1, s); assert.equal(g.bold, true);
  act(s, { type: 'build', ware: 'bolt', x: H[0].x, y: H[0].y }); g.update(0.1, s);
  assert.equal(g.step, 'line'); assert.equal(g.bold, false, 'a new step starts quiet');
  g.wrong(); assert.equal(g.bold, true, 'a wrong move makes it bold at once');
  act(s, { type: 'line', stops: ['d0', s.towers[0].id] }); second(s, g, 0.2); assert.equal(g.step, 'fire');
  g.wrong(); for (let i = 0; i < 20; i++) g.update(0.1, s); assert.equal(g.bold, false, 'the game shows something here, the player need not act');
});

test('The player reaches for the tower: the sentence about the goal makes way', () => {
  const s = newGame(5, true), g = createGuide(fresh()); g.update(0.1, s); assert.equal(g.step, 'goal');
  g.seen(); g.update(0.1, s); assert.equal(g.step, 'tower');
});

test('The intro cannot be lost; after it the gate can fall', () => {
  const s = newGame(5, true), g = createGuide(fresh()); follow(s, g, 'mill');
  for (let i = 0; i < 40; i++) s.enemies.push({ id: 900 + i, road: 'se', kind: 'brute', d: 640, hp: 1e6, max: 1e6, off: 0 });
  second(s, g, 3); assert.equal(s.phase, 'play'); assert.equal(s.gate, G.gate);
  assert.ok(act(s, { type: 'guide', on: false })); assert.equal(act(s, { type: 'guide', on: false }), false);
  for (let i = 0; i < 40; i++) s.enemies.push({ id: 990 + i, road: 'se', kind: 'brute', d: 640, hp: 1e6, max: 1e6, off: 0 });
  second(s, g, 3); assert.equal(s.phase, 'lost');
  const normal = newGame(5); assert.equal(normal.guide, false); assert.equal(normal.easy, false);
});

test('Skipping ends the intro for good; a new game is then a plain one', () => {
  const s = newGame(5, true), meta = fresh(), g = createGuide(meta); second(s, g, 1); assert.equal(g.step, 'goal');
  act(s, { type: 'guide', on: false }); meta.guided = true; second(s, g, 1);
  assert.equal(g.step, ''); assert.equal(s.guide, false);
  act(s, { type: 'build', ware: 'bolt', x: H[0].x, y: H[0].y }); second(s, g, 12); assert.equal(g.step, '', 'no step comes back');
});

test('Closing the app in the middle: the intro goes on at the step the game asks for', () => {
  for (const stop of ['line', 'mill', 'gold', 'link']) {
    const s = newGame(5, true), g = createGuide(fresh()); follow(s, g, stop);
    const back = deserialize(serialize(s)), g2 = createGuide(fresh()); g2.begin(); g2.update(0.1, back);
    assert.equal(g2.step, stop);
    assert.equal(follow(back, g2).at(-1), 'end'); assert.equal(back.guide, false);
  }
});

test('The first game is easier: weaker enemies in the first attacks, only there', () => {
  const E = G.ease, hpOf = (easy, n) => { const s = newGame(3, easy); s.t = 50; s.plan = planWave(s, n); startWave(s); return s.spawns[0].hp / s.plan.hp; };
  assert.equal(hpOf(true, 1), E.hp); assert.equal(hpOf(true, E.until), E.hp); assert.equal(hpOf(true, E.until + 1), 1); assert.equal(hpOf(false, 1), 1);
  assert.ok(E.hp < 1 && E.hp >= 0.6);
  const s = newGame(5, true), g = createGuide(fresh()); follow(s, g); assert.equal(s.easy, true, 'it stays the easier game after the intro');
});

test('The finger shows the real move: from the bar to the hill, from the depot to the tower, from the end of the line on', () => {
  const s = newGame(5, true), g = createGuide(fresh()), slot = { x: 500, y: 700 }, handle = (l, out) => { out.x = 1; out.y = 2; return out; };
  for (let i = 0; i < 60; i++) g.update(0.1, s);
  let m = g.finger(s, slot, handle); assert.equal(m.from, slot); assert.equal(m.to, H[0]); assert.equal(m.ware, 'bolt');
  act(s, { type: 'build', ware: 'bolt', x: 1010, y: 430 }); g.update(0.1, s);
  m = g.finger(s, slot, handle); assert.equal(m.from, s.depots[0]); assert.equal(m.to, s.towers[0], 'to the tower where the player put it');
  follow(s, g, 'mill'); m = g.finger(s, slot, handle); assert.equal(m.from, s.depots[0]); assert.equal(m.to, station(s, 'ymill'));
  follow(s, g, 'buy'); m = g.finger(s, slot, handle); assert.equal(m.to, H[HILL[s.plan.groups[0].road]]); assert.ok(s.gold >= price(s, 'bolt'));
  follow(s, g, 'link'); m = g.finger(s, slot, handle); assert.deepEqual([m.from.x, m.from.y], [1, 2]); assert.equal(m.to, s.towers[1]);
  const at = {}; follow(s, g, 'foe'); assert.ok(g.ring(s, at)); follow(s, g, 'raid'); g.ring(s, at); assert.deepEqual([at.x, at.y], [CONFIG.yards.mine.x, CONFIG.yards.mine.y]);
});

test('Tips: each comes once when its moment is there, never during the intro, and is remembered', () => {
  const s = newGame(5, true), meta = fresh(); let kept = 0; const g = createGuide(meta, () => { kept++; });
  follow(s, g, 'mill'); station(s, 'ymine').down = true; second(s, g, 1); assert.equal(g.tip, '', 'the intro speaks alone');
  follow(s, g); station(s, 'ymine').down = true; s.stats.raids = 1; second(s, g, 0.5);
  assert.equal(g.tip, 'raid'); assert.ok(TEXT.tips.raid);
  const at = {}; assert.ok(g.ring(s, at)); assert.equal(at.x, CONFIG.yards.mine.x);
  second(s, g, CONFIG.tips.time + 1); assert.equal(meta.tips.raid, true); assert.ok(kept >= 2); assert.notEqual(g.tip, 'raid', 'never again');
  const g2 = createGuide(meta); second(s, g2, 2); assert.notEqual(g2.tip, 'raid', 'the next game knows it too');
  for (const k of CONFIG.tips.order) assert.ok(TEXT.tips[k], k);
  // Shells: the red depot opens.
  const m = { guided: true, tips: { raid: true, hungry: true, up: true, brute: true, swarm: true } }, q = newGame(3), gq = createGuide(m);
  act(q, { type: 'build', ware: 'bolt', x: H[0].x, y: H[0].y }); act(q, { type: 'line', stops: ['d0', q.towers[0].id] });
  second(q, gq, 2); assert.equal(gq.tip, ''); q.t = CONFIG.shellAt; second(q, gq, 1); assert.equal(gq.tip, 'shell');
});
