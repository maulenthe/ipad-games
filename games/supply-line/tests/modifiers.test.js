import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy, stepEnemies } from '../src/sim/combat.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { pathCoverage } from '../src/sim/breach.js';
import { applyModifiers, modMul, scoreFactor } from '../src/sim/modifiers.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { ammoBalance } from '../src/sim/supply.js';
import { buildCost } from '../src/sim/talents.js';
import { hasTech, recipeTime, techAllowed } from '../src/sim/tech.js';
import { checkWaveEnd, waveCount } from '../src/sim/waves.js';
import { LAB_K, playBot } from './helpers.js';
import { OPEN_M, CHAIN_B_M } from './bots-messing.js';
import { TESLA_K } from './bots-kupfer.js';
import { BRIDGE_R } from './bots-rost.js';
import { BOTH_E } from './bots-eisen.js';

function match(modifiers = [], map = 'rostfluss', rules = 'campaign') {
  return createState(1, map, 'normal', rules, modifiers);
}

test('modifiers are copied, canonical and unique, with multiplicative score', () => {
  const selected = ['noResearch', 'unknown', 'fastEnemies', 'fastEnemies'];
  const state = { modifiers: selected };
  assert.deepEqual(applyModifiers(state).modifiers, ['fastEnemies', 'noResearch']);
  assert.deepEqual(state.modifiers, ['noResearch', 'unknown', 'fastEnemies', 'fastEnemies']);
  assert.equal(scoreFactor([]), 1);
  assert.deepEqual(Object.keys(CONFIG.modifiers).map((id) => scoreFactor([id])), [1.3, 1.2, 1.4, 1.2, 1.5, 1.2]);
  assert.equal(scoreFactor(selected), scoreFactor(['fastEnemies', 'noResearch']));
  assert.ok(Math.abs(scoreFactor(selected) - 1.95) < 1e-10);
  const started = match(selected);
  selected.length = 0;
  assert.equal(modMul(started, 'enemySpeed'), 1.1);
  assert.equal(modMul(started, 'research'), 0);
});

test('older saves keep their countdown and rules, modified saves round trip', () => {
  const old = match();
  old.saveVersion = 19;
  old.countdown = 19.25;
  old.wave = 4;
  old.tech.ammoEff = true;
  delete old.modifiers;
  const migrated = deserialize(serialize(old));
  assert.deepEqual(migrated, { ...old, saveVersion: SAVE_VERSION, modifiers: [] });
  const challenge = match(['shortBuild', 'toughBosses']);
  assert.deepEqual(deserialize(serialize(challenge)), challenge);
});

test('faster enemies cover 10 percent more ground from the first wave', () => {
  const state = match(['fastEnemies']);
  assert.equal(applyAction(state, { type: 'startWave' }).ok, true);
  spawnEnemy(state, 'runner', 1);
  stepEnemies(state, 1);
  assert.equal(state.enemies[0].pos, CONFIG.enemies.runner.speed * 1.1);
  state.buildings.push(makeBuilding(state, 'crossbow', 12, 10));
  const normal = pathCoverage({ ...state, modifiers: [] }).inReach;
  assert.ok(normal > 0);
  assert.ok(Math.abs(pathCoverage(state).inReach - normal / 1.1) < 1e-10);
});

test('tough bosses multiply scaled boss health and leave other enemies as they were', () => {
  const state = match(['toughBosses']);
  spawnEnemy(state, 'colossus', 1.3);
  spawnEnemy(state, 'leviathan', 1.3);
  spawnEnemy(state, 'shield', 1.3);
  const tough = CONFIG.modifiers.toughBosses.effects.bossHp;
  assert.equal(state.enemies[0].maxHp, Math.round(CONFIG.enemies.colossus.hp * 1.3 * tough));
  assert.equal(state.enemies[1].hp, Math.round(CONFIG.enemies.leviathan.hp * 1.3 * tough));
  assert.equal(state.enemies[2].hp, Math.round(CONFIG.enemies.shield.hp * 1.3));
});

test('Balance 14.12.: tough bosses cost Eisenkessel hearts (BOTH_E like lesson-margins.mjs)', () => {
  const opts = { mapId: 'eisenkessel', rules: 'campaign', spend: true };
  const base = playBot(BOTH_E, opts);
  const tough = playBot(BOTH_E, { ...opts, modifiers: ['toughBosses'] });
  assert.equal(base.phase, 'won');
  assert.ok(base.lives >= 16, `without: ${base.lives} ♥`);
  assert.ok(tough.phase !== 'won' || tough.lives <= 10, `with: ${tough.phase} ${tough.lives} ♥`);
});

test('a depot build charges the quoted higher price', () => {
  const state = match(['costlyDepots'], 'rostfluss', 'classic');
  const base = CONFIG.buildings.depot.cost;
  assert.equal(buildCost(state, 'depot'), Math.round(base * 1.3));
  assert.equal(buildCost(state, 'boltshop'), CONFIG.buildings.boltshop.cost);
  const gold = state.gold;
  const built = applyAction(state, { type: 'build', building: 'depot', col: 12, row: 16 });
  assert.equal(built.ok, true, built.reason);
  assert.equal(state.gold, gold - buildCost(state, 'depot'));
  assert.equal(state.buildings.find((b) => b.id === built.id).invested, gold - state.gold);
});

test('scarcity reduces extraction rate by 25 percent and leaves workshop production unchanged', () => {
  const state = match(['scarceResources']);
  const sawmill = makeBuilding(state, 'sawmill', 10, 12);
  const workshop = makeBuilding(state, 'boltshop', 12, 12);
  assert.equal(recipeTime(state, sawmill), CONFIG.buildings.sawmill.recipe.time / 0.75);
  assert.equal(recipeTime(state, workshop), CONFIG.buildings.boltshop.recipe.time);
  state.buildings.push(workshop);
  const planned = ammoBalance(state, 'sawmill').newMade;
  const normal = ammoBalance({ ...state, modifiers: [] }, 'sawmill').newMade;
  assert.ok(planned < normal);
  assert.equal(applyAction(state, { type: 'build', building: 'sawmill', col: 10, row: 12 }).ok, true);
  assert.equal(ammoBalance(state, 'sawmill').made, planned);
});

test('no research blocks unlocking via player actions and retains the map’s starting technology', () => {
  const state = match(['noResearch']);
  state.fp = CONFIG.tech.nodes.ammoEff.cost;
  assert.equal(techAllowed(state, 'ammoEff'), false);
  assert.equal(hasTech(state, 'chainB'), true);
  const attempted = applyAction(state, { type: 'research', node: 'ammoEff' });
  assert.deepEqual(attempted, { ok: false, reason: CONFIG.modifiers.noResearch.disabled });
  assert.equal(state.fp, CONFIG.tech.nodes.ammoEff.cost);
  assert.equal(hasTech(state, 'ammoEff'), false);
});

test('short build time applies before the first wave, between waves and on entering endless', () => {
  const state = match(['shortBuild']);
  assert.equal(state.countdown, CONFIG.waves.firstBuildSeconds * 0.6);
  state.phase = 'wave';
  state.wave = 1;
  checkWaveEnd(state);
  assert.equal(state.phase, 'build');
  assert.equal(state.countdown, CONFIG.waves.buildSeconds * 0.6);
  state.phase = 'wave';
  state.wave = waveCount(state);
  checkWaveEnd(state);
  assert.equal(applyAction(state, { type: 'endless' }).ok, true);
  assert.equal(state.countdown, CONFIG.waves.buildSeconds * 0.6);
  assert.deepEqual(state.modifiers, ['shortBuild']);
});

const BOTS = {
  kohlental: LAB_K,
  messingkueste: [...OPEN_M, ...CHAIN_B_M],
  kupferschlucht: TESLA_K,
  rostfluss: BRIDGE_R,
  eisenkessel: BOTH_E,
};

// A build list for the no-research rules drops orders that depend on new research.
function withoutNewTech(orders, mapId) {
  const available = CONFIG.maps[mapId].campaign.startTech ?? [];
  const skipped = orders.filter(([type, col, row]) => {
    const tech = CONFIG.buildings[type]?.tech;
    if (tech && !available.includes(tech)) return true;
    // These two extractors only fit in the Tier II depots' network.
    return mapId === 'eisenkessel' && ((type === 'mine' && col === 21 && row === 6) ||
      (type === 'colliery' && col === 21 && row === 19));
  });
  return orders.filter((order) => {
    const [type, col, row] = order;
    if (type === 'research' || type === 'upgradeDepot' || skipped.includes(order)) return false;
    return type !== 'upgrade' || !skipped.some(([, x, y]) => x === col && y === row);
  });
}

function campaignBot(mapId, modifier, untilWave, endless = false) {
  const orders = BOTS[mapId];
  return playBot(modifier === 'noResearch' ? withoutNewTech(orders, mapId) : orders, {
    mapId, rules: 'campaign', spend: true, modifiers: modifier ? [modifier] : [], untilWave, endless,
    tierCap: 2, // SLC-017: the endless tiers (III without research, Meisterstück) would push every run to the same wall wave
  });
}

test('Rostfluss: every modifier costs BRIDGE_R at least one wave', (t) => {
  // Probe „HQ mit Weiche“ (09.12.): measured without it. With it the spend bot grows the HQ to Leitstelle III in the
  // campaign, and „toughBosses“ outlasts the baseline by chance (the run moves, not the modifier).
  const ways = CONFIG.hqBranches;
  CONFIG.hqBranches = [];
  t.after(() => { CONFIG.hqBranches = ways; });
  const base = campaignBot('rostfluss', null, 55, true);
  assert.equal(base.phase, 'lost');
  assert.equal(base.wave - waveCount(base) - 1, 22, 'baseline completed 22 endless waves'); // CEO 05.12. ranks + Verbund: 19 → 22
  let costly = 0;
  for (const id of Object.keys(CONFIG.modifiers)) {
    const modified = campaignBot('rostfluss', id, base.wave, true);
    assert.equal(modified.phase, 'lost', id);
    assert.ok(modified.wave >= 12, `${id}: reached wave ${modified.wave}`);
    assert.ok(modified.wave <= base.wave, `${id}: reached wave ${modified.wave}, baseline ${base.wave}`);
    if (modified.wave < base.wave) costly++;
  }
  // CEO 05.12. ranks + Verbund: the bot now falls at a wall wave (38) – three modifiers still cost 3–6 waves,
  // „costlyDepots“, „toughBosses“ and „shortBuild“ fall at the same wall. None may help.
  assert.ok(costly >= Object.keys(CONFIG.modifiers).length / 2, `${costly} modifiers cost a wave`);
});

for (const mapId of Object.keys(BOTS).filter((id) => id !== 'rostfluss')) {
  test(`${mapId}: the main bot reaches wave 12 with each individual modifier`, () => {
    for (const id of Object.keys(CONFIG.modifiers)) {
      const state = campaignBot(mapId, id, 12);
      assert.ok(state.wave >= 12, `${id}: reached wave ${state.wave}`);
    }
  });
}
