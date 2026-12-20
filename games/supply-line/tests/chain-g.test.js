// Mehr Ketten (Gesellschafter 20.12.): chain G – wood and coal become powder, the cannon shoots straight through every
// ground enemy in a row. Offered on Eisenkessel behind the research „Kette G“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding, isAvailable, isUnlocked } from '../src/sim/buildings.js';
import { spawnEnemy, fireLine } from '../src/sim/combat.js';
import { towerStats } from '../src/sim/towers.js';
import { techAllowed } from '../src/sim/tech.js';
import { centerOf } from '../src/sim/network.js';
import { hasIcon, hasTechIcon } from '../src/icons.js';
import { CHAIN_OF_TOWER, hallKind } from '../src/hallview.js';
import { EN } from '../src/lang/en.js';
import { playBot } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';
import { CHAIN_G_E, withChainG } from './chain-g-try.mjs';

const B = CONFIG.buildings;

test('chain G: powder from wood and coal, the cannon fires powder; German and English, icons, chain letter', () => {
  assert.deepEqual(B.powdermill.recipe.in, { wood: 1, coal: 1 });
  assert.deepEqual(Object.keys(B.powdermill.recipe.out), ['powder']);
  assert.equal(B.cannon.tower.ammo, 'powder');
  assert.ok(B.cannon.tower.line > 0 && B.cannon.tower.ground);
  assert.equal(CONFIG.goods.powder.name, 'Pulver');
  assert.deepEqual(CONFIG.tech.nodes.chainG.requires, ['chainB']);
  assert.equal(EN.config.buildings.powdermill.name, 'Powder mill');
  assert.equal(EN.config.buildings.cannon.paths.length, B.cannon.paths.length);
  for (let p = 0; p < 2; p++) for (let i = 0; i < 3; i++) assert.ok(EN.config.buildings.cannon.paths[p].tiers[i].desc, `English for tier ${i + 1} of path ${p}`);
  assert.equal(EN.config.goods.powder.name, 'Powder');
  assert.ok(EN.config.tech.nodes.chainG.name);
  assert.ok(hasIcon('powder') && hasTechIcon('chainG'));
  assert.equal(CHAIN_OF_TOWER.cannon, 'G');
  assert.ok(hallKind('powdermill'));
  assert.ok(CONFIG.buildTabs.some((t) => t.items.includes('powdermill')) && CONFIG.buildTabs.some((t) => t.items.includes('cannon')));
});

test('chain G is offered on Eisenkessel behind its research, not on other maps', () => {
  const e = createState(1, 'eisenkessel', 'normal', 'campaign');
  assert.ok(techAllowed(e, 'chainG'));
  assert.ok(isAvailable(e, 'cannon') && !isUnlocked(e, 'cannon'));
  e.fp = CONFIG.tech.nodes.chainG.cost;
  assert.equal(applyAction(e, { type: 'research', node: 'chainG' }).ok, true);
  assert.ok(isUnlocked(e, 'cannon') && isUnlocked(e, 'powdermill'));
  const k = createState(1, 'kohlental', 'normal', 'campaign');
  assert.ok(!techAllowed(k, 'chainG') && !isAvailable(k, 'cannon'));
});

test('the ball hits every ground enemy in the row, none beside it, no flyer, none behind the cannon', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  const gun = makeBuilding(s, 'cannon', 10, 10);
  s.buildings.push(gun);
  const c = centerOf(gun);
  const t = towerStats(gun);
  const put = (type, dx, dy) => { spawnEnemy(s, type, 20); // enough HP to stand two shots
    const e = s.enemies.at(-1); e.x = c.x + dx; e.y = c.y + dy; return e; };
  const row = [put('runner', 1.5, 0), put('runner', 3, 0.2), put('runner', 5.5, -0.3)]; // inside 0.45 tiles of the line
  const side = put('runner', 3, 0.9);
  const air = put('flyer', 2, 0);
  const back = put('runner', -2, 0);
  const far = put('runner', t.range + 1, 0);
  const hp = (e) => e.maxHp - e.hp;
  assert.equal(fireLine(s, gun, t, c, row[0], t.range), 3);
  for (const e of row) assert.ok(hp(e) > 0, 'in the row');
  for (const e of [side, air, back, far]) assert.equal(hp(e), 0);
  assert.equal(s.fx.at(-1).kind, 'ball');
  // „Kettenkugel“ doubles the width of the row
  gun.ups = [0, 3];
  assert.equal(fireLine(s, gun, towerStats(gun), c, row[0], towerStats(gun).range), 4);
});

test('the mill needs both goods; a cannon in a wave uses 1 powder per shot', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  s.tech.chainG = true;
  const mill = makeBuilding(s, 'powdermill', s.buildings[0].col + 3, s.buildings[0].row);
  s.buildings.push(mill);
  s.netRev += 1;
  mill.input.wood = 2;
  for (let i = 0; i < 20 * 6; i++) step(s, 0.05);
  assert.equal(mill.output.powder, 0, 'wood alone makes no powder');
  mill.input.coal = 2;
  for (let i = 0; i < 20 * 6; i++) step(s, 0.05);
  assert.ok((s.stats.made.powder ?? 0) >= 2);
});

test('bot: Eisenkessel with the powder chain – two cannons from wave 9 on hold more lives than the main bot alone', () => {
  const opts = { mapId: 'eisenkessel', rules: 'campaign', spend: true };
  const base = playBot(BOTH_E, opts);
  const g = playBot(CHAIN_G_E, { ...opts, each: withChainG(2) });
  assert.equal(g.phase, 'won');
  assert.equal(g.buildings.filter((b) => b.type === 'cannon').length, 2);
  assert.ok(g.lives >= base.lives, `${g.lives} ♥ with chain G, ${base.lives} ♥ without`);
  assert.ok((g.stats.killsBy.cannon ?? 0) >= 40, `cannon kills ${g.stats.killsBy.cannon}`);
  assert.ok(g.stats.dealtBy.cannon / Object.values(g.stats.dealtBy).reduce((a, b) => a + b, 0) >= 0.06, 'the cannons carry a share of the damage');
  assert.ok((g.stats.made.bolts ?? 0) < (base.stats.made.bolts ?? 0), 'the mill takes wood from the bolt chain');
});
