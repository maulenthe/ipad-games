// Kapitel III, map 11 "Frostsee" (probe chain F, 04.12.): gas from under the ice + iron → shrapnel; the flak hits
// only flyers, but every flyer near its burst. Air waves with flyer flocks and armoured airships.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement, isUnlocked, buildingAt } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { spawnEnemy, stepTowers } from '../src/sim/combat.js';
import { migrate } from '../src/sim/migrate.js';
import { statsFor, towerPower } from '../src/sim/towers.js';
import { drawBuildingShape, drawEnemyShape } from '../src/render.js';
import { THEME } from '../src/theme.js';
import { playBot } from './helpers.js';
import { PASSIVE_F, CROSS_F, FLAK_F } from './bots-frost.js';

const ID = 'frostsee';
const F = ['gaswell', 'flakworks', 'flak'];

test('Frostsee opens chapter III in the winter biome; chain F waits for its card after wave 2', () => {
  const order = CONFIG.campaign.order;
  assert.equal(order[10], ID);
  assert.equal(CONFIG.campaign.chapters[2].first, ID);
  assert.equal(CONFIG.maps[ID].biome, 'winter');
  const s = createState(1, ID, 'normal', 'campaign');
  assert.ok(s.tech.chainB && s.tech.chainF, 'chains B and F come with the map');
  for (const type of F) {
    assert.ok(isUnlocked(s, type), type);
    assert.equal(learnBlock(s, type)?.id, 'flak', `${type} waits for the card`);
  }
  assert.deepEqual(CONFIG.maps[ID].campaign.learn.find((c) => c.id === 'flak').when, { after: 2 });
  for (const id of ['kohlental', 'salzkueste', 'hafenfestung']) assert.equal(isUnlocked(createState(1, id, 'normal', 'campaign'), 'flak'), false, id);
});

test('the gas well stands only by the ice; one depot reaches the lake', () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.learned.flak = true;
  s.gold = 999;
  assert.ok(applyAction(s, { type: 'build', building: 'depot', col: 19, row: 10 }).ok);
  assert.equal(checkPlacement(s, 'gaswell', 19, 13).ok, true, 'row 13 touches the lake');
  assert.equal(checkPlacement(s, 'gaswell', 19, 12).reason, 'Nur am Eis baubar');
  assert.equal(checkPlacement(s, 'flakworks', 19, 13).ok, true, 'the flak works stands anywhere');
});

test('flak: one burst hits every flyer nearby, never a ground enemy, and does not fire at the ground alone', () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.learned.flak = true;
  s.gold = 999;
  assert.ok(applyAction(s, { type: 'build', building: 'flak', col: 21, row: 7 }).ok);
  const flak = buildingAt(s, 21, 7);
  flak.input.flak = 8;
  spawnEnemy(s, 'runner', 1, 22.1);
  stepTowers(s, 0.01);
  assert.equal(flak.input.flak, 8, 'no flyer in range: no shot');
  for (const pos of [22, 22.4, 22.8]) spawnEnemy(s, 'flyer', 1, pos);
  spawnEnemy(s, 'flyer', 1, 29); // far from the burst
  flak.cooldown = 0;
  stepTowers(s, 0.01);
  assert.equal(flak.input.flak, 7, '1 shrapnel per shot');
  const [runner, a, b, c, far] = s.enemies;
  assert.equal(runner.hp, runner.maxHp, 'the runner on the ground stays whole');
  for (const e of [a, b, c]) assert.ok(e.hp <= 0, `flyer at ${e.pos} falls`);
  assert.equal(far.hp, far.maxHp, 'outside the burst radius');
  assert.ok(s.fx.some((f) => f.kind === 'flak'));
});

test('airships: armour 3 – the flak pierces 2, upgrades show the burst radius', () => {
  const ship = CONFIG.enemies.airship;
  assert.ok(ship.air && ship.armor === 3 && ship.leak === 2);
  const base = statsFor('flak', 0, 0);
  assert.equal(base.burst, 1.1);
  assert.equal(statsFor('flak', 1, 0).burst, 1.5);
  assert.ok(towerPower(statsFor('flak', 1, 0)) > towerPower(base));
  assert.ok(statsFor('flak', 2, 0).pierce >= 4, 'Splitterhülle breaks the armour');
});

test('save v29 → v30: every HQ stores gas and shrapnel', () => {
  const s = createState(1, ID, 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  delete hq.store.gas; delete hq.store.flak; delete hq.incoming.gas; delete hq.incoming.flak;
  s.saveVersion = 29;
  const m = migrate(JSON.parse(JSON.stringify(s)));
  assert.equal(m.saveVersion, SAVE_VERSION);
  const h = m.buildings.find((b) => b.type === 'hq');
  assert.deepEqual([h.store.gas, h.store.flak, h.incoming.gas, h.incoming.flak], [0, 0, 0, 0]);
});

test('bots: passive loses; with flak the air holds (≥ 14 ♥, 30–46 min), without flak flyers cost ≥ 6 ♥ more', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  const passive = playBot(PASSIVE_F, opts);
  assert.equal(passive.phase, 'lost');
  const flak = playBot(FLAK_F, opts);
  assert.equal(flak.phase, 'won', `flak: wave ${flak.wave}`);
  assert.ok(flak.lives >= 14, `${flak.lives} lives`);
  assert.ok(flak.time >= 30 * 60 && flak.time <= 46 * 60, `${(flak.time / 60).toFixed(1)} min`);
  assert.ok((flak.stats.killsBy.flak ?? 0) >= 30, `flak kills ${flak.stats.killsBy.flak}`);
  assert.ok(flak.buildings.filter((b) => b.type === 'crossbow').length <= 6, 'the main bot keeps the third star');
  const cross = playBot(CROSS_F, opts);
  // v0.237 (25 waves): the late air waves end a match without flak – the second and third chain pay.
  assert.ok(cross.phase === 'lost' || flak.lives - cross.lives >= 6, `flak ${flak.lives} ♥ vs crossbows ${cross.phase} ${cross.lives} ♥`);
  const easy = playBot(FLAK_F, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Flak ${flak.lives} ♥ ${(flak.time / 60).toFixed(1)} Min. (${flak.stats.killsBy.flak} Abschüsse) · ohne Flak ${cross.lives} ♥ · Leicht ${easy.lives} ♥`);
});

/** Records fills and strokes with the path that was drawn: { kind, style, arcs, lines }. */
function record(draw) {
  const ops = [];
  let path = { arcs: 0, lines: 0 };
  const o = { globalAlpha: 1, lineWidth: 1, strokeStyle: '', fillStyle: '', lineCap: 'butt' };
  const ctx = new Proxy(o, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'beginPath') return () => { path = { arcs: 0, lines: 0 }; };
      if (k === 'arc') return () => { path.arcs++; };
      if (k === 'lineTo') return () => { path.lines++; };
      if (k === 'fill' || k === 'stroke') return () => ops.push({ kind: k, style: k === 'fill' ? t.fillStyle : t.strokeStyle, ...path });
      if (k === 'fillRect') return () => ops.push({ kind: 'fill', style: t.fillStyle, arcs: 0, lines: 0 });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  draw(ctx);
  return ops;
}

test('ART D3: tower F stands on a square socket; shrapnel is its accent; twin barrel at Lafette III', () => {
  const tower = (ups) => record((ctx) => drawBuildingShape(ctx, 'flak', 0, 0, 48, { ups, aim: 0.3, input: { flak: 8 }, output: {} }));
  const plate = tower([0, 0]).find((p) => p.kind === 'fill' && p.style === THEME.socket.plate);
  assert.deepEqual([plate.arcs, plate.lines], [0, 3], 'square: moveTo + 3 lineTo, no arc');
  assert.ok(tower([0, 0]).some((p) => p.style === THEME.goods.flak));
  const barrels = (ups) => tower(ups).filter((p) => p.kind === 'fill' && p.style === THEME.steelLight).length;
  assert.equal(barrels([0, 0]), 1);
  assert.equal(barrels([0, 3]), 2);
  for (const type of ['gaswell', 'flakworks']) assert.ok(record((ctx) => drawBuildingShape(ctx, type, 0, 0, 48, { working: true, output: { gas: 3, flak: 6 }, input: {} })).length > 3, type);
  assert.ok(record((ctx) => drawEnemyShape(ctx, 'airship', 0, 0, 10, 0.5)).some((p) => p.style === THEME.enemies.airship.body));
});
