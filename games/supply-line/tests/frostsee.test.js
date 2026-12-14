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
import { getMap, TERRAIN } from '../src/sim/map.js';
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
  assert.equal(checkPlacement(s, 'gaswell', 25, 10).ok, false, 'the HQ does not reach the lake');
  assert.ok(applyAction(s, { type: 'build', building: 'depot', col: 26, row: 9 }).ok);
  assert.equal(checkPlacement(s, 'gaswell', 25, 10).ok, true, '(25,10) touches the lake');
  assert.equal(checkPlacement(s, 'gaswell', 28, 10).reason, 'Nur am Eis baubar');
  assert.equal(checkPlacement(s, 'flakworks', 28, 10).ok, true, 'the flak works stands anywhere');
});

test('flak: one burst hits every flyer nearby, never a ground enemy, and does not fire at the ground alone', () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.learned.flak = true;
  s.gold = 999;
  assert.ok(applyAction(s, { type: 'build', building: 'flak', col: 28, row: 7 }).ok);
  const flak = buildingAt(s, 28, 7);
  flak.input.flak = 8;
  spawnEnemy(s, 'runner', 1, 22.1);
  stepTowers(s, 0.01);
  assert.equal(flak.input.flak, 8, 'no flyer in range: no shot');
  for (const pos of [22, 22.4, 22.8]) spawnEnemy(s, 'flyer', 1, pos);
  spawnEnemy(s, 'flyer', 1, 33); // far from the burst, over the lake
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

test('loading a v41 Frostsee match starts it again on the ring; other maps keep their match', () => {
  const old = createState(7, ID, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 21, row: 10 }); // stood where the lake is now
  old.wave = 9;
  old.saveVersion = 41;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'nordlager', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 41;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});

// Own face (SL 1.1 Punkt 7, 08.12.): a ring round the frozen lake – the path goes once round it and crosses itself in the
// south-east; the HQ stands in the corner where the enemies turn, flyers cut straight over the lake.
test('Frostsee is a ring: the path crosses itself once, the lake fills the middle, the air route is shorter', () => {
  const m = getMap(ID);
  assert.equal(m.terrainAt(31, 20), TERRAIN.path, 'the crossing');
  const pts = m.routes[0].pts;
  assert.deepEqual([pts[0], pts[pts.length - 1]].map(([x, y]) => [Math.floor(x), Math.floor(y)]), [[31, 26], [40, 20]]);
  let ice = 0;
  for (let r = 4; r < 20; r++) for (let c = 8; c < 31; c++) if (m.terrainAt(c, r) === TERRAIN.water) ice++;
  assert.ok(ice >= 80, `${ice} ice tiles inside the ring`);
  assert.ok(m.air.len < m.routes[0].len - 8, `air ${m.air.len.toFixed(1)} vs ground ${m.routes[0].len.toFixed(1)}`);
  // the HQ corner sees two lanes: column 31 and row 3
  const hq = { x: m.hq.col + 1, y: m.hq.row + 1 };
  assert.ok(31.5 - hq.x <= 5 && hq.y - 3.5 <= 3);
});

test('bots: passive loses; with flak the air holds (≥ 12 ♥, 30–45 min), without flak flyers cost ≥ 8 ♥ more', (t) => {
  // Balance 09.12. (lateHp 2.5): the main bot spends its late gold on more towers (grow) like a player does. The bot that
  // stops building once its list is done loses the late waves – the gold has a purpose.
  const opts = { mapId: ID, rules: 'campaign', spend: true, grow: true };
  const passive = playBot(PASSIVE_F, opts);
  assert.equal(passive.phase, 'lost');
  const flak = playBot(FLAK_F, opts);
  assert.equal(flak.phase, 'won', `flak: wave ${flak.wave}`);
  assert.ok(flak.lives >= 12, `${flak.lives} lives`);
  assert.ok(flak.time >= 30 * 60 && flak.time <= 45 * 60, `${(flak.time / 60).toFixed(1)} min`);
  assert.ok((flak.stats.killsBy.flak ?? 0) >= 30, `flak kills ${flak.stats.killsBy.flak}`);
  const cross = playBot(CROSS_F, opts);
  assert.ok(cross.phase === 'lost' || flak.lives - cross.lives >= 8, `flak ${flak.lives} ♥ vs crossbows ${cross.phase} ${cross.lives} ♥`);
  // Kurs 2 (14.12.): 28 waves; the late waves ask – the fixed bot falls in the W18 flock long before the finale.
  assert.equal(CONFIG.maps[ID].campaign.waves.length, 28);
  const trace = [];
  const fixed = playBot(FLAK_F, { ...opts, grow: false, onWave: (st) => trace.push(st.lives) });
  assert.equal(fixed.phase, 'lost', `no towers after the list: ${fixed.phase} W${fixed.wave}, ${Math.round(fixed.gold)} gold`);
  assert.ok(trace[19] <= 10, `fixed bot after W20: ${trace[19]} ♥`);
  assert.ok(!flak.challenge?.broken, 'the main bot keeps the third star (at most 6 crossbows)');
  const iron = playBot(FLAK_F, { ...opts, difficulty: 'iron' });
  assert.equal(iron.phase, 'won', `Eisern: wave ${iron.wave}`);
  const easy = playBot(FLAK_F, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Flak ${flak.lives} ♥ ${(flak.time / 60).toFixed(1)} Min. (${flak.stats.killsBy.flak} Abschüsse) · ohne Flak ${cross.phase} ${cross.lives} ♥ · ohne Nachbau W${fixed.wave} · Eisern ${iron.lives} ♥ · Leicht ${easy.lives} ♥`);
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
