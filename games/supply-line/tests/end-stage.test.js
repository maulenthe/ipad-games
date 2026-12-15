// ART H3 Ende-Bildschirm (Art 05.12.): a stage band with the chapter picture; the stars snap in one after another
// and every move ends by 2 s; the last map of a chapter, won the first time, gets the big „Kapitel gewonnen“ stage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { chapterEnd, endStage } from '../src/endstage.js';

const E = CONFIG.anim.end;
const won = (marks, before = {}, challenge = 'x') => ({ marks, before, challenge });

test('the last maps of the chapters: Eisenkessel, Hafenfestung, Polarnacht', () => {
  const ends = CONFIG.campaign.order.filter((id) => chapterEnd(id) >= 0);
  assert.deepEqual(ends, ['eisenkessel', 'hafenfestung', 'polarnacht']);
  assert.deepEqual(ends.map(chapterEnd), [0, 1, 2]);
});

test('victory: slots win → lives → challenge, each later than the one before, all within the limit', () => {
  const st = endStage('rostfluss', true, won({ win: true, lives: true }));
  assert.deepEqual(st.slots.map((s) => [s.key, s.on]), [['win', true], ['lives', true], ['challenge', false]]);
  for (let i = 1; i < st.slots.length; i++) assert.ok(st.slots[i].delay > st.slots[i - 1].delay);
  assert.ok(st.slots.every((s) => s.delay + E.pop <= E.limit));
  assert.ok(st.after + E.report <= E.limit, 'the report is in by the limit');
  assert.equal(st.chapterWon, false);
  assert.equal(st.image, CONFIG.campaign.chapters[0].menu);
});

test('fresh = new on this map, kept = from an earlier match; no challenge = two slots', () => {
  const st = endStage('rostfluss', true, won({ win: true }, { win: true, lives: true }, null));
  assert.deepEqual(st.slots.map((s) => [s.key, s.on, s.kept, s.fresh]), [['win', true, false, false], ['lives', false, true, false]]);
});

test('chapter won: only the last map, only the first victory, with its own picture', () => {
  const first = endStage('eisenkessel', true, won({ win: true }));
  assert.equal(first.chapterWon, true);
  assert.equal(first.image, CONFIG.campaign.chapters[0].won);
  assert.equal(endStage('eisenkessel', true, won({ win: true }, { win: true })).chapterWon, false, 'won before');
  assert.equal(endStage('polarnacht', true, won({ win: true })).image, CONFIG.campaign.chapters[2].won);
  assert.equal(endStage('rostfluss', true, won({ win: true })).chapterWon, false);
});

test('defeat: empty slots show which stars the map has; endless has none', () => {
  const st = endStage('kohlental', false, null, { challenge: 'Höchstens 8 Türme', need: 15 });
  assert.deepEqual(st.slots.map((s) => [s.key, s.on]), [['win', false], ['lives', false], ['challenge', false]]);
  assert.equal(endStage('kohlental', false, null, { challenge: null }).slots.length, 2);
  assert.equal(endStage('kohlental', true, null, null).slots.length, 0);
});

test('the chapter pictures exist as WebP ≤ 150 kB', () => {
  for (const c of CONFIG.campaign.chapters) {
    const f = new URL(`../${c.won}`, import.meta.url);
    assert.ok(existsSync(f), c.won);
    assert.ok(statSync(f).size <= 150 * 1024, `${c.won} too big`);
  }
});

test('CSS: stage 150 px (chapter 240 px), defeat grey with a red line, ≤ 18 sparks, tap skips, window ≤ 96 % high (QA 09.12.: chart above the buttons at 820 px)', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.end-stage \{[^}]*height: 150px/);
  assert.match(css, /\.end-stage\.chapter \{ height: 240px; \}/);
  assert.match(css, /\.end-stage\.lose \.stage-pic \{[^}]*grayscale\(\.75\) brightness\(\.65\)/);
  assert.match(css, /\.end-stage\.lose::after \{[^}]*height: 2px/);
  assert.match(css, /\.panel\.end\.skip, \.panel\.end\.skip \* \{ animation: none !important; \}/);
  assert.match(css, /\.panel\.end \{ max-height: 96vh;/);
  assert.ok(E.sparks * 3 <= 18);
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /panel\.addEventListener\('pointerdown', \(\) => panel\.classList\.add\('skip'\)/);
  assert.match(ui, /strokeStyle = won \? THEME\.brass : THEME\.ok/, 'H3.4: lives chart in brass after a victory');
});
