// QA 2026-12-02: a defeat without a single tower. The end screen tile „Türme feuerbereit“ shows „–“ and
// „kein Turm gebaut“ in grey, never „100 %“, and an empty „Hergestellt“ says „Nichts hergestellt.“
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState, isOver } from '../src/sim/state.js';
import { summarize, readyTile } from '../src/sim/stats.js';
import { breachReport } from '../src/sim/breach.js';
import { run } from './helpers.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('a match lost without towers: the ready tile shows „–“, not 100 %', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  run(s, 3600);
  assert.ok(isOver(s) && s.phase !== 'won', 'without towers the front breaks');
  const m = summarize(s);
  assert.equal(m.noTowers, true);
  assert.equal(m.goods.length, 0, 'nothing made');
  const t = readyTile(m, breachReport(s));
  assert.equal(t.value, '–');
  assert.equal(t.sub, CONFIG.stats.noTowerText);
  assert.equal(t.none, true);
  assert.doesNotMatch(`${t.value} ${t.sub}`, /100 %/);
});

test('with towers the tile keeps the share and the lost wave', () => {
  const m = { noTowers: false, ready: 72, won: false, wave: 5 };
  assert.deepEqual(readyTile(m, { supply: 40 }), { value: '72 %', sub: 'Welle 5: 40 %', none: false });
  assert.equal(readyTile({ ...m, wave: 1 }, { supply: 40 }).sub, '', 'wave 1 = whole match');
  assert.equal(readyTile({ ...m, won: true }, null).sub, '');
});

test('the end screen greys the empty tile and fills an empty „Hergestellt“', () => {
  const ui = (read('src/ui.js') + read('src/endwindow.js'));
  assert.match(ui, /readyTile\(m, opts\.breach\)/);
  assert.match(ui, /m\.goods\.length \? goods : .*noGoodsText/);
  assert.match(read('style.css'), /\.end-tile\.none b/);
});

test('„kein Turm“ stands alone: no second tip about towers, no kills line about „deine Türme“', async () => {
  const { endTips } = await import('../src/sim/stats.js');
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  run(s, 3600);
  const br = breachReport(s);
  assert.equal(br.reason, 'none');
  assert.deepEqual(endTips(summarize(s), br), []);
  assert.match((read('src/ui.js') + read('src/endwindow.js')), /m\.noTowers \? CONFIG\.stats\.noTowerKillsText/);
});
