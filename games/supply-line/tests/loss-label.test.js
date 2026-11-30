// QA 2026-11-30: the red „−N ♥“ label at the gate fades after a few seconds, is gone after the
// wave end and never covers the side panel or the wave preview.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { trackLoss, lossFading } from '../src/hints.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const zOf = (css, sel) => {
  const r = css.split('}').find((x) => new RegExp(`\\n\\${sel} \\{`).test(x));
  return Number(/z-index: (\d+)/.exec(r ?? '')?.[1] ?? 0);
};

test('the label sums losses in a row, fades and is gone after showSeconds', () => {
  const { showSeconds, fadeSeconds } = CONFIG.alarm;
  assert.ok(showSeconds <= 3, 'about 3 s (QA)');
  assert.ok(fadeSeconds > 0 && fadeSeconds < showSeconds);
  const a = { lives: 20, lost: 0, until: 0 };
  assert.equal(trackLoss(a, 18, 'wave', 10), true, 'a loss flashes');
  assert.equal(trackLoss(a, 17, 'wave', 11), true);
  assert.equal(a.lost, 3, 'losses in a row add up');
  assert.equal(trackLoss(a, 17, 'wave', 11.5), false);
  assert.equal(lossFading(a, 11.5), false, 'fresh label is solid');
  assert.equal(lossFading(a, 11 + showSeconds - fadeSeconds / 2), true, 'fades at the end');
  trackLoss(a, 17, 'wave', 11 + showSeconds + 0.1);
  assert.equal(a.lost, 0, 'gone after showSeconds');
});

test('the wave end clears the label at once (the wave report names the loss)', () => {
  const a = { lives: 20, lost: 0, until: 0 };
  trackLoss(a, 16, 'wave', 5);
  assert.equal(a.lost, 4);
  trackLoss(a, 16, 'build', 5.2);
  assert.equal(a.lost, 0, 'no „−4 ♥“ over the wave preview after the wave');
});

test('side panel and wave preview lie over the alarm marker', () => {
  const css = read('style.css');
  const alarm = zOf(css, '.alarm');
  assert.ok(alarm > 0);
  assert.ok(zOf(css, '.info') > alarm, '.info over .alarm');
  assert.ok(zOf(css, '.preview') > alarm, '.preview over .alarm');
  assert.match(css, /\.alarm\.fade \{ opacity: 0; transition: opacity 0\.8s/, 'fade time as CONFIG.alarm.fadeSeconds');
  assert.equal(CONFIG.alarm.fadeSeconds, 0.8);
});
