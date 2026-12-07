// POLISH 2 „Schilder auf Gegnern und Gebäuden“: map labels move off cards and the HUD, edge signs over enemies are
// see-through (src/signfit.js). Browser check of the same rules: tests/sign-cover.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitRect, foesUnder } from '../src/signfit.js';
import { CONFIG } from '../src/config.js';

const view = { left: 0, top: 0, right: 1180, bottom: 820 };
const R = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });

test('a free label stays where it is', () => {
  assert.deepEqual(fitRect(R(100, 100, 120, 24), [R(600, 600, 200, 200)], view), { dx: 0, dy: 0 });
});

test('a label under a card moves to the nearest free side of it (QA 05.12. „No route to HQ“ under the depot panel)', () => {
  const panel = R(860, 120, 300, 560);
  const m = fitRect(R(840, 300, 120, 24), [panel], view);
  assert.ok(m);
  const r = R(840 + m.dx, 300 + m.dy, 120, 24);
  assert.ok(r.right <= panel.left, 'left of the panel – the shortest way');
  assert.equal(m.dy, 0);
});

test('a label cut by the screen edge moves into the view (Eisgang W7 „9 Turmplätze · 1 Wald …“)', () => {
  const m = fitRect(R(-40, 400, 200, 24), [], view);
  assert.deepEqual(m, { dx: 40, dy: 0 });
});

test('a label between two cards takes the free place past both', () => {
  const bar = R(280, 700, 620, 120); // build bar
  const warn = R(0, 650, 320, 50); // warning line
  const m = fitRect(R(290, 690, 100, 24), [bar, warn], view);
  assert.ok(m);
  const r = R(290 + m.dx, 690 + m.dy, 100, 24);
  for (const a of [bar, warn]) assert.ok(r.bottom <= a.top || r.top >= a.bottom || r.right <= a.left || r.left >= a.right);
});

test('a label far under a big card is left out, not moved across the map', () => {
  const big = R(200, 100, 800, 600);
  assert.equal(fitRect(R(560, 400, 100, 24), [big], view), null);
  assert.ok(CONFIG.signFit.maxMove < 300);
});

test('foesUnder counts enemies inside the sign and a few px around it (QA 06.12. „Anmarsch“ on the first enemies)', () => {
  const sign = R(12, 381, 124, 44);
  assert.equal(foesUnder(sign, [[88, 410], [-90, 410], [3, 410]]), 1);
  assert.equal(foesUnder(sign, [[8, 410]]), 1, 'within foePad');
  assert.equal(foesUnder(sign, []), 0);
});
