import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction, buildCost } from '../src/sim/actions.js';
import { createState } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { planNight, waveDef, waveTotal } from '../src/sim/waves.js';
import { archerCampaignBot, runNight, turtleBot, wallCampaignBot } from './helpers.js';

const seeds = [3, 7, 13, 17, 31];

function fortifiedLongbows(state) {
  for (const { id, building } of state.slots) {
    if (building?.type === 'archer' && !building.ruined && building.level < 3) {
      applyAction(state, { type: 'upgrade', slot: id, path: 'longbow' });
    }
  }
  wallCampaignBot.day(state);
}

function basicFortress(state) {
  const desired = state.night < 3 ? 1 : state.night < 6 ? 2 : 3;
  const fronts = state.wave.attacks.map(({ pathId }) => state.slots[state.paths[pathId].walls[0].slot]);
  const isBuildSlot = slot => slot.regionId === 0 && slot.kind === 'build';
  const distance = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const range = CONFIG.buildings.archer.range ** 2;
  for (const front of fronts) {
    const nearby = state.slots.filter(slot => isBuildSlot(slot) && distance(slot, front) <= range);
    const towers = nearby.filter(({ building }) => building?.type === 'archer' && !building.ruined).length;
    const empty = nearby.filter(slot => !slot.building).sort((a, b) => distance(a, front) - distance(b, front));
    for (const slot of empty.slice(0, Math.max(0, desired - towers))) {
      if (!applyAction(state, { type: 'build', slot: slot.id, building: 'archer' }).ok) break;
    }
    if (!front.building) applyAction(state, { type: 'build', slot: front.id, building: 'palisade' });
  }
  if (state.gold < buildCost('house') || state.slots.filter(slot => slot.building?.type === 'house').length >= 2) return;
  const safety = slot => Math.min(...fronts.map(front => distance(slot, front)));
  const plot = state.slots.filter(slot => isBuildSlot(slot) && !slot.building)
    .sort((a, b) => safety(b) - safety(a))[0];
  if (plot) applyAction(state, { type: 'build', slot: plot.id, building: 'house' });
}

test('Kronland has a gentle first wave and escalates into the last three nights', () => {
  const state = createState(7, 'normal', 'short');
  assert.equal(waveTotal(state.wave), 4);
  const { rounds } = CONFIG.nights.campaignAssaults.short;
  assert.ok(rounds.every((amount, i) => i === 0 || amount >= rounds[i - 1]));
  assert.ok(waveTotal(planNight(state, 10)) > waveTotal(planNight(state, 7)));
  const citadel = createState(7, 'normal', 'citadel');
  assert.ok(waveTotal(planNight(state, 10)) > waveTotal(planNight(citadel, 10)));
});

test('only Kronland from night five plans a compact group of three shieldbearers and preserves its queued save', () => {
  const compactGuards = wave => wave.queue.filter(({ type, pathId, t }, i, queue) => {
    const previous = queue[i - 1];
    return type === 'shieldbearer' && previous?.type === type && previous.pathId === pathId
      && t - previous.t === 0.25;
  });
  for (const campaign of ['short', 'citadel', 'endless']) {
    const state = createState(7, 'normal', campaign);
    for (const night of [4, 5, 6, 8, 9]) {
      const wave = planNight(state, night);
      const formation = compactGuards(wave);
      assert.equal(formation.length, campaign === 'short' && night >= 5 && night <= 8 ? 2 : 0);
      if (formation.length) assert.equal(formation[0].pathId, formation[1].pathId);
      assert.equal(wave.attacks.reduce((total, { counts }) => total + (counts.shieldbearer ?? 0), 0),
        wave.queue.filter(({ type }) => type === 'shieldbearer').length);
    }
  }

  const old = createState(7, 'normal', 'short');
  old.night = 5;
  const schedule = CONFIG.nights.campaignAssaults.short;
  const previous = schedule.shieldFormation;
  schedule.shieldFormation = undefined;
  try { old.wave = planNight(old, old.night); }
  finally { schedule.shieldFormation = previous; }
  const resumed = deserialize(serialize(old));
  assert.deepEqual(resumed.wave, old.wave);
  assert.ok(applyAction(resumed, { type: 'startNight' }).ok);
  assert.deepEqual(resumed.wave, old.wave);
  assert.equal(compactGuards(resumed.wave).length, 0);
  assert.equal(compactGuards(planNight(resumed, resumed.night + 1)).length, 2);
});

test('the QA build takes castle damage from night five while upgraded fortresses still win within 20–30 minutes', () => {
  for (const seed of [3, 7, 11, 13, 17, 31]) {
    const simple = createState(seed, 'normal', 'short');
    let firstDamage;
    while (simple.phase === 'day') {
      basicFortress(simple);
      runNight(simple);
      if (simple.report.castleDamage) firstDamage ??= simple.report.night;
    }
    assert.ok(firstDamage >= 5 && firstDamage <= 8, `seed ${seed}: first damage on night ${firstDamage}`);

    const fortified = createState(seed, 'normal', 'short');
    while (fortified.phase === 'day') {
      fortifiedLongbows(fortified);
      runNight(fortified);
    }
    assert.equal(fortified.phase, 'won', `seed ${seed}`);
    assert.ok(fortified.time >= 20 * 60 && fortified.time <= 30 * 60, `seed ${seed}: ${fortified.time} seconds`);
  }
});

test('at 1.5 times pressure fortified longbows and fire traps hold against the reinforced attacks', () => {
  const difficulty = CONFIG.difficulty.hard;
  const previous = difficulty.enemies;
  difficulty.enemies = 1.5;
  try {
    const results = bot => seeds.map(seed => {
      const state = createState(seed, 'hard', 'short');
      let castleHp = state.castle.hp;
      while (state.phase === 'day') {
        bot.day(state);
        runNight(state);
        castleHp = Math.min(castleHp, state.report.castleHp);
      }
      const paths = new Set(state.slots.map(({ building }) => building?.path).filter(Boolean));
      return { won: state.phase === 'won', castleHp, paths };
    });
    const median = outcomes => outcomes.map(result => result.castleHp).sort((a, b) => a - b)[Math.floor(seeds.length / 2)];
    const bows = results(archerCampaignBot);
    const combined = results({ day: fortifiedLongbows });
    const withTraps = median(results(turtleBot));
    const withoutTraps = median(results({ day: state => turtleBot.day(state, false) }));
    assert.ok(combined.every(({ won, paths }) => won && paths.has('stone') && paths.has('longbow')));
    assert.ok(median(combined) >= median(bows),
      `fortified longbows ${median(combined)} LP, pure longbows ${median(bows)} LP`);
    assert.ok(withTraps > withoutTraps, `with fire traps ${withTraps} LP, without them ${withoutTraps} LP`);
  } finally {
    difficulty.enemies = previous;
  }
});
