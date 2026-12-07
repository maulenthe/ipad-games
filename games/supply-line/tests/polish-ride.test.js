// POLISH (QA 07.12.): the delivery train of the Sieg-Fahrt stops before the target's name; a number and its unit
// never break apart in a message („+10“ | „% damage“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trainEnd, nameBox } from '../src/campaignview.js';
import { THEME } from '../src/theme.js';

test('train from below: loco and kit badge stop under the name box', () => {
  const to = { x: 67, y: 212 };
  const box = nameBox(to, 90);
  const B = THEME.campaignNet.train;
  const end = trainEnd(to, 0, -1, 16, box);
  assert.ok(to.y + end > box.y1, `loco front ${to.y + end} under ${box.y1}`);
  // badge centre: half a loco behind the front, badge.dy above it
  const badgeTop = to.y + end + B.locoW / 2 + B.badge.dy - B.badge.r;
  assert.ok(badgeTop > box.y1, `badge top ${badgeTop} under ${box.y1}`);
  assert.equal(trainEnd(to, 0, 1, 16, box), 16, 'from above: the ring edge as before');
  assert.equal(trainEnd(to, 1, 0, 16, null), 16, 'no name box: the ring edge');
});

test('toast keeps a number and its unit together', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /toast\.textContent = keepUnits\(m\.text\)/);
  const src = ui.match(/const keepUnits = (\(text\) => .+);/)[1];
  const keepUnits = (0, eval)(src);
  assert.equal(keepUnits('Rank I · +10 % damage'), 'Rank I · +10 % damage');
  assert.equal(keepUnits('3 von 17 ♥ bleiben · 12 s'), '3 von 17 ♥ bleiben · 12 s');
});
