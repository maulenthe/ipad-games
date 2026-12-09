// ART T „Panzer spricht“ (Art 09.12.): every hit on armour has a grade – Abprall (grey ricochet + ping ring, no body
// flash), Kratzer (sparks as before), Durchschlag (orange sparks out of the back + an armour plate). Acid that turns a
// bounce shows two acid bubbles. A tower whose hits mostly bounce carries the bounce mark (T2). Limits T3.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { hitGrade, damageEnemy, GRADE, spawnEnemy, stepTowers } from '../src/sim/combat.js';
import { resetFx, fxAlive, spawnGradeHit, noteFx, noteTowerHit, bouncing, drawBounceMarks } from '../src/fxview.js';

const G = CONFIG.anim.fx.grade;
const T = 48;
const bolt = CONFIG.buildings.crossbow.tower.damage;

test('T1 hitGrade: runners never, a bolt bounces off the beetle, a heavy shell pierces the colossus', () => {
  for (const amount of [1, bolt, 24, 100]) assert.equal(hitGrade('runner', amount), GRADE.NONE);
  assert.equal(hitGrade('beetle', bolt), GRADE.BOUNCE, `bolt ${bolt} on armour 4`);
  assert.equal(hitGrade('beetle', 3), GRADE.BOUNCE);
  assert.equal(hitGrade('colossus', 24), GRADE.PIERCE);
  assert.equal(hitGrade('beetle', 12), GRADE.SCRATCH, '4 of 12 = 33 %');
  assert.equal(hitGrade('beetle', bolt, 4), GRADE.PIERCE, 'Durchschlag path: pierce 4');
});

test('T1 damageEnemy writes the grade into the hit entry; acid that turns a bounce is marked', () => {
  const state = createState(1, 'salzkueste', 'normal', 'campaign');
  spawnEnemy(state, 'beetle', 1, 3);
  spawnEnemy(state, 'beetle', 1, 3);
  const [plain, etched] = state.enemies;
  etched.corrosion = { remaining: 2, damagePerSecond: 6, elapsed: 0 };
  const a = {};
  damageEnemy(state, plain, bolt, null, 0, 1, a);
  assert.equal(a.grade, GRADE.BOUNCE);
  assert.equal(a.acid, undefined);
  const b = {};
  damageEnemy(state, etched, bolt, null, 0, 1, b);
  assert.ok(b.grade > GRADE.BOUNCE, `etched grade ${b.grade}`);
  assert.equal(b.acid, true);
});

test('T1 a crossbow shot at a beetle carries its tower and the grade (Ausgeschöpft, net in reach)', () => {
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  s.gold = 1e5;
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 10, row: 8 }).ok);
  const a = buildingAt(s, 10, 8);
  a.input.bolts = 20;
  const e = spawnEnemy(s, 'beetle', 1, 17, 0); // in reach of (10,8), like bonds.test.js
  e.hp = 1e6;
  s.phase = 'wave';
  stepTowers(s, 0.01);
  const shot = s.fx.find((f) => f.kind === 'shot');
  assert.ok(shot, 'the crossbow fired');
  assert.equal(shot.src, a.id);
  assert.equal(shot.grade, GRADE.BOUNCE);
});

test('T1 pictures: bounce = ring + ricochet, scratch = 3 sparks, pierce = 4 sparks + plate, acid +2 bubbles', () => {
  resetFx();
  assert.equal(spawnGradeHit(GRADE.BOUNCE, false, 100, 100, 10, 0, T, 0, 1, false), 2);
  assert.equal(spawnGradeHit(GRADE.SCRATCH, false, 100, 100, 10, 0, T, 0, 1, false), CONFIG.anim.fx.spark.n);
  assert.equal(spawnGradeHit(GRADE.PIERCE, false, 100, 100, 10, 0, T, 0, 1, true), G.pierce.n + 1);
  assert.equal(spawnGradeHit(GRADE.PIERCE, true, 100, 100, 10, 0, T, 0, 1, false), G.pierce.n + 1 + G.bubble.n);
});

test('T3 under zoom 0.6 only the ping ring; at most 12 ricochets at once', () => {
  resetFx();
  assert.equal(spawnGradeHit(GRADE.BOUNCE, false, 0, 0, 10, 0, T, 0, 0.5, false), 1, 'ring only');
  assert.equal(spawnGradeHit(GRADE.PIERCE, false, 0, 0, 10, 0, T, 0, 0.5, false), 0);
  resetFx();
  for (let i = 0; i < 15; i++) spawnGradeHit(GRADE.BOUNCE, false, 0, 0, 10, 0, T, i * 0.001, 1, false);
  assert.equal(fxAlive(), 15 + G.maxRico, '15 rings, the 3 oldest ricochets made room');
});

test('T3 one bounce picture per enemy every 0.12 s, other enemies keep theirs', () => {
  resetFx();
  const beetle = { id: 1, type: 'beetle', x: 3, y: 3, hp: 10 };
  const other = { id: 2, type: 'beetle', x: 5, y: 3, hp: 10 };
  const state = { enemies: [beetle, other], buildings: [], phase: 'wave', fx: [] };
  noteFx(state, T, 0, 1, false);
  const shot = (id) => ({ kind: 'shot', id, src: 7, x: 1, y: 3, x2: 3, y2: 3, ttl: 0.12, max: 0.12, grade: GRADE.BOUNCE });
  state.fx.push(shot(1));
  assert.equal(noteFx(state, T, 0.01, 1, false), 2);
  state.fx.push(shot(1), shot(2));
  assert.equal(noteFx(state, T, 0.05, 1, false), 2, 'only the other beetle');
  state.fx.push(shot(1));
  assert.equal(noteFx(state, T, 0.01 + G.gap, 1, false), 2);
});

test('T2 the bounce mark: ≥ 60 % of ≥ 5 hits in the last 4 s, then it fades out', () => {
  resetFx();
  for (let i = 0; i < 4; i++) noteTowerHit(1, true, i * 0.1);
  assert.equal(bouncing(1, 0.5), false, '4 hits are not enough');
  noteTowerHit(1, true, 0.5);
  assert.equal(bouncing(1, 0.5), true);
  for (let i = 0; i < 3; i++) noteTowerHit(1, false, 0.6 + i * 0.1);
  assert.equal(bouncing(1, 0.9), true, '5 of 8 bounced');
  noteTowerHit(1, false, 1);
  assert.equal(bouncing(1, 1), false, '5 of 9 is under 60 %');
  assert.equal(bouncing(1, 1 + G.markWindow + 0.1), false, 'old hits fall out');
  // drawn only in the combat phase, fades in over markFade
  resetFx();
  for (let i = 0; i < 6; i++) noteTowerHit(5, true, i * 0.1);
  let strokes = 0;
  const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() { strokes++; } };
  const state = { phase: 'build', buildings: [{ id: 5, type: 'crossbow', col: 2, row: 2 }] };
  drawBounceMarks(ctx, state, T, 0.6, false);
  drawBounceMarks(ctx, state, T, 0.7, false);
  assert.equal(strokes, 0, 'not in the build phase');
  for (let i = 0; i < 6; i++) noteTowerHit(5, true, 0.7 + i * 0.01);
  state.phase = 'wave';
  drawBounceMarks(ctx, state, T, 0.8, false);
  drawBounceMarks(ctx, state, T, 0.8 + G.markFade, false);
  assert.ok(strokes >= 1);
  assert.ok(ctx.globalAlpha > G.markAlpha * 0.9, `alpha ${ctx.globalAlpha}`);
});
