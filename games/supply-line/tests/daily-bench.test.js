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

test('Balance 07.12.: every drawable order „Ohne Forschung“ has a Werkmeister win on Normal; skipped maps never draw it', () => {
  const skip = CONFIG.daily.skipMods.noResearch;
  for (const mapId of CONFIG.campaign.order) {
    if (skip.includes(mapId)) continue;
    const [, lives] = BENCH[mapId].normal.noResearch;
    assert.ok(lives > 0, `${mapId}: Werkmeister verliert „Ohne Forschung“ auf Normal – in CONFIG.daily.skipMods aufnehmen`);
  }
  const start = Date.UTC(2026, 11, 7);
  const seen = new Set();
  for (let i = 0; i < 180; i++) {
    const o = dailyOrder(start + i * CONFIG.daily.dayMs);
    seen.add(o.modifiers[0]);
    assert.ok(!(o.modifiers[0] === 'noResearch' && skip.includes(o.mapId)), `${o.date} ${o.mapId}`);
  }
  assert.equal(seen.size, Object.keys(CONFIG.modifiers).length, 'every modifier still comes');
});

test('Balance 07.12.: without research the bot skips the lab and what waits for research instead of stalling', () => {
  // Hafenfestung: the old bot waited for depot stage II forever and lost W14 on Normal.
  const [, lives, stars] = benchRun('hafenfestung', 'normal', 'noResearch');
  assert.ok(lives > 0 && stars >= 1, 'Sieg ohne Forschung');
});
