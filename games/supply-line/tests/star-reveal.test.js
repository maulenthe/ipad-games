// Spielgefühl 2026-11-30: the end screen reveals the stars one after another. A star that is new
// on this map and difficulty pops and says „neu“; a star from an earlier match stays „kept“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { starReveal, enterVictory } from '../src/campaign.js';

test('rows come in order win → lives → challenge with a growing delay', () => {
  const { lead, step } = CONFIG.anim.starReveal;
  const r = starReveal({ win: true, lives: true, challenge: false }, { win: false, lives: false, challenge: false });
  assert.deepEqual(r.rows.map((x) => x.key), ['win', 'lives', 'challenge']);
  assert.deepEqual(r.rows.map((x) => x.delay), [lead, lead + step, lead + 2 * step]);
  assert.equal(r.after, lead + 3 * step, 'the sum line comes after the last star');
  assert.ok(r.after <= 2, 'the whole reveal is short (no artificial wait)');
});

test('fresh = new on this map, kept = from an earlier match, missed = neither', () => {
  const r = starReveal({ win: true, lives: false, challenge: true }, { win: true, lives: true, challenge: false });
  const [win, lives, ch] = r.rows;
  assert.deepEqual([win.on, win.fresh, win.kept], [true, false, false], 'second victory: not new');
  assert.deepEqual([lives.on, lives.fresh, lives.kept], [false, false, true], 'lives star from before stays');
  assert.deepEqual([ch.on, ch.fresh, ch.kept], [true, true, false], 'challenge star is new');
});

test('without a challenge there are two rows', () => {
  const r = starReveal({ win: true, lives: true }, {}, false);
  assert.equal(r.rows.length, 2);
  assert.ok(r.rows.every((x) => x.fresh), 'first victory: both stars new');
});

test('works with the result of enterVictory (first win on Kohlental)', () => {
  const v = enterVictory({}, {}, 'kohlental', 'normal', 20, 20, true);
  const r = starReveal(v.marks, v.before);
  assert.equal(r.rows.filter((x) => x.fresh).length, 3);
});

test('the end screen snaps its stars in one after another (ART H3.2, reduced motion respected)', () => {
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /endStage\(opts\.waves\.mapId/);
  assert.match(ui, /'star-new' \}, t\('neu'\)/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.star-slot\.on \.star \{[^}]*star-snap/);
  assert.match(css, /prefers-reduced-motion: reduce[^\n]*\.panel\.end/);
});
