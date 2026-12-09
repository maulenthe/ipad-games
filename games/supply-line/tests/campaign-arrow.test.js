// POLISH 4 (QA 05.–06.12., Feldzug): the delivery arrow never sits on the name under the target ring,
// and the points line of the map card stands under the map text (record grey, 13 px).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrowGap, nameBox, netNodes } from '../src/campaignview.js';
import { THEME } from '../src/theme.js';

const inside = (p, b) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;
const gap = THEME.role.node.r * THEME.campaignNet.node + 1;
const size = THEME.campaignNet.arrow;

test('an arrow from below moves back until its head is clear of the name', () => {
  const to = { x: 300, y: 200 };
  const box = nameBox(to, 90);
  for (const deg of [90, 70, 110, 60, 120]) { // travel upwards (the source lies below the ring)
    const ux = Math.cos((deg * Math.PI) / 180) * 1;
    const uy = -Math.sin((deg * Math.PI) / 180);
    const g = arrowGap(to, ux, uy, gap, size, box);
    for (const s of [g, g + size / 2, g + size]) {
      const p = { x: to.x - ux * s, y: to.y - uy * s };
      assert.ok(!inside(p, box), `deg ${deg}: point at ${s} px lies on the name`);
    }
  }
});

test('an arrow from above or from the side keeps the ring edge as its tip', () => {
  const to = { x: 300, y: 200 };
  const box = nameBox(to, 90);
  assert.equal(arrowGap(to, 0, 1, gap, size, box), gap); // from above
  assert.equal(arrowGap(to, 1, 0, gap, size, box), gap); // from the left
  assert.equal(arrowGap(to, 0, -1, gap, size, null), gap); // no box
});

test('on the real net every delivery arrow is clear of every name', () => {
  const nodes = netNodes(1180, 590);
  for (const to of nodes) {
    const box = nameBox(to, 104);
    for (const from of nodes) {
      if (from === to) continue;
      const d = Math.hypot(to.x - from.x, to.y - from.y);
      const ux = (to.x - from.x) / d; const uy = (to.y - from.y) / d;
      const g = arrowGap(to, ux, uy, gap, size, box);
      if (g + size > d / 2) continue; // too close to say anything
      assert.ok(!inside({ x: to.x - ux * g, y: to.y - uy * g }, box), `${from.id} → ${to.id}`);
    }
  }
});

test('the points line stands under the map text, the record grey and small', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.maps \.map-card \.rec \{ grid-column: 2 \/ 4; grid-row: 3;/);
  assert.match(css, /\.maps \.map-card \.rec-best \{ font-size: var\(--fs-label\); color: var\(--muted\); \}/);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/campaignwindow.js', import.meta.url), 'utf8'); // the campaign window lives in campaignwindow.js
  assert.match(ui, /class: 'rec-best' \}, t\('Rekord: \{n\} Punkte \(\{rec\}\)'/);
});
