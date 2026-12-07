import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { morning, morningIncome } from '../src/sim/day.js';
import { createState, SAVE_VERSION, step } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { buildingDef, upgradeOptions } from '../src/sim/rules.js';
import { councilForecast } from '../src/sim/council-forecast.js';
import { castleArrowDamage, councilManaCap, councilManaRate } from '../src/sim/council.js';
import { DT, playGame, runNight, turtleBot } from './helpers.js';

const { nodes, branches, pointsPerNight, pointsPerBoss } = CONFIG.council;
const buy = (state, id) => applyAction(state, { type: 'buyDecree', id });
const buyBranch = (state, branch) => {
  state.council.points = 30;
  for (const id of branch.nodes) assert.ok(buy(state, id).ok);
};

test('surviving earns points and council purchases require daytime, a predecessor and a budget', () => {
  const state = createState(1);
  const base = morningIncome(state);
  assert.equal(buy(state, 'tax').ok, false);
  assert.equal(buy(state, 'toString').ok, false);
  state.phase = 'night';
  assert.equal(buy(state, 'tax').ok, false);
  morning(state);
  assert.equal(state.council.points, pointsPerNight);
  assert.equal(buy(state, 'trade').ok, false);
  assert.ok(buy(state, 'tax').ok);
  assert.equal(state.council.points, 0);
  assert.equal(buy(state, 'tax').ok, false);
  assert.equal(morningIncome(state), base + nodes.tax.gold);
});

test('the budget funds any one branch by night 30 and cannot fund every branch with three bosses', () => {
  const costs = branches.map((branch) => branch.nodes.reduce((sum, id) => sum + nodes[id].cost, 0));
  assert.ok(costs.every((cost) => cost <= 30 * pointsPerNight));
  assert.ok(costs.reduce((sum, cost) => sum + cost, 0) > 30 * pointsPerNight + 3 * pointsPerBoss);
});

test('council forecasts read actual morning income, upgrade prices and combat modifiers', () => {
  const state = createState(1, 'normal', 'short');
  state.council.points = 30;
  const previous = serialize(state);
  const [tax] = councilForecast(state, 'tax');
  const [arrow, upgrade] = councilForecast(state, 'armory');
  const [rate, cap] = councilForecast(state, 'blessing');
  assert.equal(serialize(state), previous);
  assert.equal(tax.before, morningIncome(state));
  assert.equal(arrow.before, castleArrowDamage(state));
  assert.equal(rate.before, 0);
  assert.equal(cap.before, 0);
  for (const id of ['tax', 'armory', 'blessing']) assert.ok(buy(state, id).ok);
  assert.equal(tax.after, morningIncome(state));
  assert.equal(arrow.after, castleArrowDamage(state));
  assert.equal(upgrade.after, upgradeOptions(state, { type: 'archer', level: 2, path: 'longbow' })[0].cost);
  assert.equal(rate.after, councilManaRate(state));
  assert.equal(cap.after, councilManaCap(state));
});

test('locked council previews assume the prerequisite and quote the effect of that choice only', () => {
  const state = createState(1, 'normal', 'short');
  state.regions[1].owned = true;
  const [perRegion, income] = councilForecast(state, 'charter');
  assert.equal(perRegion.before, nodes.trade.gold);
  assert.equal(perRegion.after, nodes.trade.gold + nodes.charter.gold);
  assert.equal(income.after - income.before, nodes.charter.gold);
  const [cap] = councilForecast(state, 'reservoir');
  assert.equal(cap.before, nodes.blessing.manaCap);
  assert.equal(cap.after, nodes.blessing.manaCap + nodes.reservoir.extraMana);
  assert.deepEqual(state.council.decrees, {});
  for (const id of Object.keys(nodes)) assert.ok(councilForecast(state, id).every(row => Number.isFinite(row.after)), id);
});

test('defeating a boss grants the boss bonus in addition to the night reward', () => {
  const state = createState(1);
  CONFIG.enemies.testBoss = { ...CONFIG.enemies.raider, boss: true, hp: CONFIG.buildings.fireTrap.damage };
  try {
    const [entry] = state.wave.queue;
    state.wave.queue = [{ ...entry, type: 'testBoss' }];
    const slot = state.paths[entry.pathId].walls[0].slot;
    assert.ok(applyAction(state, { type: 'build', slot, building: 'fireTrap' }).ok);
    runNight(state);
    assert.equal(state.report.trapKills, 1);
    assert.equal(state.phase, 'day');
    assert.equal(state.council.points, pointsPerNight + pointsPerBoss);
  } finally {
    delete CONFIG.enemies.testBoss;
  }
});

test('trade pays for conquered land', () => {
  const state = createState(1);
  const base = morningIncome(state);
  buyBranch(state, branches[0]);
  state.regions[1].owned = true;
  assert.equal(morningIncome(state), base + nodes.tax.gold + nodes.trade.gold + nodes.treasury.gold + nodes.charter.gold);
});

test('the armory discounts level three, and an intact barracks recruits one guard', () => {
  const state = createState(2);
  const barracks = state.slots.find((slot) => slot.kind === 'build');
  assert.ok(applyAction(state, { type: 'build', slot: barracks.id, building: 'barracks' }).ok);
  buyBranch(state, branches[1]);
  const [option] = upgradeOptions(state, { type: 'archer', level: 2, path: 'longbow' });
  assert.equal(option.cost, Math.ceil(buildingDef('archer', 3, 'longbow').cost * nodes.armory.factor));
  morning(state);
  morning(state);
  const guards = state.troops.filter((troop) => troop.guard);
  assert.equal(guards.length, 1);
  assert.equal(guards[0].hp, nodes.guard.hp);
  assert.equal(guards[0].home, barracks.id);
});

test('the blessing waits for enough damage and heals automatically with council mana', () => {
  const state = createState(3);
  buyBranch(state, branches[2]);
  assert.ok(applyAction(state, { type: 'startNight' }).ok);
  state.castle.hp -= nodes.blessing.heal - 1;
  step(state, DT);
  assert.equal(state.castle.hp, state.castle.maxHp - nodes.blessing.heal + 1);
  state.castle.hp -= 1;
  step(state, DT);
  assert.equal(state.castle.hp, state.castle.maxHp);
  const afterHeal = state.council.mana;
  assert.ok(afterHeal < 1);
  step(state, DT);
  assert.equal(state.council.mana, afterHeal + DT * (nodes.blessing.regen + nodes.spring.regen));
  assert.equal(applyAction(state, { type: 'castleBlessing' }).ok, false);
});

test('old mid-night saves get credit for completed nights and keep their current wave', () => {
  const state = createState(4);
  morning(state);
  morning(state);
  assert.ok(applyAction(state, { type: 'startNight' }).ok);
  state.saveVersion = 4;
  delete state.council;
  const restored = deserialize(serialize(state));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.council.points, 2 * pointsPerNight);
  assert.deepEqual(restored.wave, state.wave);
  assert.equal(restored.phase, 'night');
  assert.deepEqual(deserialize(serialize(restored)), restored);
});

test('the same defensive bot survives the opening act more often with the military branch', () => {
  const councilBot = {
    ...turtleBot,
    day(state) {
      for (const id of ['armory', 'guard', 'volleys']) buy(state, id);
      turtleBot.day(state);
    },
  };
  const seeds = Array.from({ length: 12 }, (_, i) => i + 1);
  const opening = CONFIG.nights.nextActNight - 1;
  const wins = (bot) => seeds.filter((seed) => playGame(createState(seed), bot, opening).night > opening).length;
  const baseline = wins(turtleBot);
  const withCouncil = wins(councilBot);
  assert.ok(withCouncil > baseline, `without: ${baseline}, with: ${withCouncil}`);
});
