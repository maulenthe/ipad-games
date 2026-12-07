// Säule 6 (SL-Lead 06.12., QA-Spaß „Alleine sehe ich nichts davon“): the Werkmeister – the main bot of the map –
// stands on every daily board. Its results come from the generated table sim/dailybench.js (tests/daily-bench.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { benchResult, dailyBoard, dailyTarget, dailyOrder, dailyPlausible, addRival } from '../src/sim/daily.js';
import { BENCH } from '../src/sim/dailybench.js';
import { scoreFrom } from '../src/sim/score.js';
import { scoreFactor } from '../src/sim/modifiers.js';
import { waveCount } from '../src/sim/waves.js';
import { level } from '../src/sim/difficulty.js';
import { houseText } from '../src/daily-ui.js';
import { CONFIG } from '../src/config.js';
import { benchRun } from './daily-bench.mjs';

test('the table holds every order: each campaign map × daily difficulty × modifier, each a possible result', () => {
  for (const mapId of CONFIG.campaign.order) {
    const waves = waveCount({ rules: 'campaign', mapId });
    for (const difficulty of CONFIG.daily.difficulties) {
      for (const mod of Object.keys(CONFIG.modifiers)) {
        const row = BENCH[mapId]?.[difficulty]?.[mod];
        assert.ok(row, `${mapId} ${difficulty} ${mod} fehlt – node tests/daily-bench.mjs`);
        const [wave, lives, stars, hard] = row;
        assert.ok(wave >= 1 && wave <= waves && lives <= level(difficulty).lives, `${mapId} ${difficulty} ${mod}`);
        assert.ok(lives > 0 ? wave === waves && stars >= 1 : stars === 0, `${mapId} ${difficulty} ${mod}: Sieg/Niederlage`);
        assert.ok(hard.length <= 2 && hard.every((w) => w >= 1 && w <= wave));
      }
    }
  }
});

test('the table is up to date: one order played again gives the stored result (else: node tests/daily-bench.mjs)', () => {
  assert.deepEqual(benchRun('kohlental', 'normal', 'shortBuild'), BENCH.kohlental.normal.shortBuild,
    'Balance geändert? Tabelle neu schreiben: node tests/daily-bench.mjs');
});

test('the Werkmeister result counts like a player result and fits its order', () => {
  for (const day of ['2026-12-06', '2026-12-20', '2027-03-01']) {
    const order = dailyOrder(`${day}T00:00:00Z`);
    const b = benchResult(order);
    const [wave, lives] = BENCH[order.mapId][order.difficulty][order.modifiers[0]];
    assert.equal(b.points, scoreFrom(lives > 0 ? wave : wave - 1, lives, scoreFactor(order.modifiers)));
    assert.ok(b.house);
    assert.equal(dailyPlausible(b), true, day);
  }
  assert.equal(benchResult({ ...dailyOrder('2026-12-06T00:00:00Z'), mapId: 'nirgendwo' }), null);
});

test('alone on the board the Werkmeister is the target; a tie puts the player above it; it never becomes a stored rival', () => {
  const order = dailyOrder('2026-12-06T00:00:00Z');
  const house = { ...benchResult(order), name: 'Werkmeister' };
  const empty = dailyBoard(order, null, [], house);
  assert.equal(empty.rivals, 1);
  assert.equal(dailyTarget(empty).name, 'Werkmeister');
  const same = { date: order.date, mapId: order.mapId, wave: house.wave, lives: house.lives, points: house.points, stars: house.stars };
  const tie = dailyBoard(order, same, [], house);
  assert.equal(tie.rows[0].me, true);
  assert.equal(tie.me.rank, tie.rows[1].rank);
  assert.equal(dailyTarget(tie), null);
  // Another day's house row stays off the board.
  assert.equal(dailyBoard(order, null, [], { ...house, date: '2026-12-05' }).rivals, 0);
  assert.equal(addRival([], order, same, 'Jonas').some((r) => r.house), false);
});

test('the telegram note names the hard waves of the Werkmeister', () => {
  assert.equal(houseText({ hard: [9, 12] }), 'Werkmeister-Notiz: Wellen 9 und 12 kosten die meisten ♥\u00a0·\u00a0STOP', 'QA 06.12.: „· STOP“ never alone on a line');
  assert.equal(houseText({ hard: [7] }), 'Werkmeister-Notiz: Welle 7 kostet die meisten ♥\u00a0·\u00a0STOP');
  assert.equal(houseText({ hard: [] }), '');
  assert.equal(houseText(null), '');
});

test('QA-Spaß 07.12.: from fairFrom on every drawn order leaves the Werkmeister ≥ houseShare of the lives; all modifiers still come', () => {
  const from = Date.parse(`${CONFIG.daily.fairFrom}T00:00:00Z`);
  const seen = new Set();
  const perMap = new Map();
  for (let i = 0; i < 180; i++) {
    const o = dailyOrder(from + i * CONFIG.daily.dayMs);
    const [, lives] = BENCH[o.mapId][o.difficulty][o.modifiers[0]];
    assert.ok(lives >= CONFIG.daily.houseShare * level(o.difficulty).lives, `${o.date} ${o.mapId} ${o.difficulty} ${o.modifiers[0]}: Werkmeister ${lives} ♥`);
    seen.add(o.modifiers[0]);
    perMap.set(o.mapId, (perMap.get(o.mapId) ?? new Set()).add(o.modifiers[0]));
  }
  assert.equal(seen.size, Object.keys(CONFIG.modifiers).length, 'every modifier still comes');
  assert.equal(perMap.size, CONFIG.campaign.order.length, 'every map still comes');
  // Eisenkessel · Eisern: the QA wall (fastEnemies, Werkmeister 2 ♥) no longer comes.
  for (let i = 0; i < 180; i++) {
    const o = dailyOrder(from + i * CONFIG.daily.dayMs);
    assert.ok(!(o.mapId === 'eisenkessel' && o.difficulty === 'iron' && o.modifiers[0] === 'fastEnemies'), o.date);
  }
});

test('QA-Spaß 07.12.: the order of 2026-12-07 stays as it was (codes of that day stay valid)', () => {
  const o = dailyOrder('2026-12-07T12:00:00Z');
  assert.deepEqual([o.mapId, o.difficulty, o.modifiers[0]], ['eisenkessel', 'iron', 'fastEnemies']);
  for (let i = 1; i <= 30; i++) {
    const old = dailyOrder(Date.UTC(2026, 11, 7) - i * CONFIG.daily.dayMs);
    assert.ok(!(old.modifiers[0] === 'noResearch' && CONFIG.daily.skipMods.noResearch.includes(old.mapId)), old.date);
  }
});

test('Balance 07.12.: without research the bot skips the lab and what waits for research instead of stalling', () => {
  // Hafenfestung: the old bot waited for depot stage II forever and lost W14 on Normal.
  const [, lives, stars] = benchRun('hafenfestung', 'normal', 'noResearch');
  assert.ok(lives > 0 && stars >= 1, 'Sieg ohne Forschung');
});

// POLISH (QA 06.12., Rostfluss): the own most expensive wave beside the Werkmeister's note.
test('own result: the wave that cost the most ♥, counted like the Werkmeister', async () => {
  const { worstWave } = await import('../src/sim/daily.js');
  const { ownWorstText } = await import('../src/daily-ui.js');
  const h = (wave, lives) => ({ wave, lives });
  const base = { mapId: 'rostfluss', difficulty: 'normal', rules: 'campaign' };
  assert.deepEqual(worstWave({ ...base, phase: 'won', wave: 5, stats: { history: [h(1, 20), h(2, 19), h(3, 19), h(4, 16), h(5, 16)] } }), { wave: 4, lost: 3 });
  assert.deepEqual(worstWave({ ...base, phase: 'won', wave: 3, stats: { history: [h(1, 18), h(2, 16), h(3, 16)] } }), { wave: 1, lost: 2 }, 'a tie: the earlier wave');
  assert.equal(worstWave({ ...base, phase: 'won', wave: 2, stats: { history: [h(1, 20), h(2, 20)] } }), null);
  assert.deepEqual(worstWave({ ...base, phase: 'lost', wave: 4, stats: { history: [h(1, 20), h(2, 18), h(3, 18)] } }), { wave: 4, lost: 18 }, 'the lost wave takes the rest');
  assert.deepEqual(worstWave({ ...base, phase: 'lost', wave: 3, stats: { history: [h(1, 20), h(2, 18), h(3, 5)] } }), { wave: 3, lost: 18 }, 'a lost wave in the history counts down to 0');
  assert.equal(ownWorstText({ wave: 4, lost: 3 }), 'Dich kostete Welle 4 am meisten: −3 ♥ · STOP');
  assert.equal(ownWorstText(null), '');
});
