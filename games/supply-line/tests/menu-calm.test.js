// Art 2026-12-03 (SL-043): the title of the main menu stands on a calm, dark surface. The showcase starts right of
// the button column: HQ at x ≈ 820 px (1180 wide), no enemy left of x = 480 px, the shade opaque to 40 %.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createShowcase, stepShowcase, enterPos, showcaseView } from '../src/sim/showcase.js';
import { getMap, pointOnPath } from '../src/sim/map.js';

const S = CONFIG.menu.showcase;
const T = CONFIG.world.tile;
const screenX = (wx, v, viewW) => (wx - v.x) * v.zoom + viewW / 2;
// the drift is a sine: its extremes give the worst case
const views = (viewW) => [0, Math.PI / 2, Math.PI, 1.5 * Math.PI].map((ph) => showcaseView(viewW, ph / S.drift.speed));

test('enemies enter the showcase only from enterCol on', () => {
  const s = createShowcase(S);
  const pos = enterPos(s.mapId, S);
  assert.ok(pos > 0);
  const p = pointOnPath(getMap(s.mapId), pos, { x: 0, y: 0 });
  assert.ok(p.x >= S.enterCol + 0.5 && p.x < S.enterCol + 1);
  const dt = 1 / CONFIG.sim.tickRate;
  for (let i = 0; i < 600; i++) {
    stepShowcase(s, dt, S);
    for (const e of s.enemies) assert.ok(e.pos >= pos, `enemy ${e.id} at ${e.pos}`);
  }
  assert.ok(s.enemies.length > 0);
});

test('no enemy left of the button column, HQ in the middle of the right side', () => {
  const pos = enterPos(S.mapId, S);
  const p = pointOnPath(getMap(S.mapId), pos, { x: 0, y: 0 });
  // the showcase repeats early waves: no boss walks there
  const radius = Math.max(...Object.values(CONFIG.enemies).filter((e) => !e.boss).map((e) => e.radius ?? 0.3)) * T;
  const hq = getMap(S.mapId).hq ?? CONFIG.maps[S.mapId].hq;
  for (const viewW of [1180, 1366]) {
    for (const v of views(viewW)) {
      assert.ok(screenX(p.x * T - radius, v, viewW) >= 480, `${viewW}: enemy at ${screenX(p.x * T - radius, v, viewW)}`);
    }
  }
  const mid = screenX((hq.col + 1) * T, showcaseView(1180, 0), 1180);
  assert.ok(Math.abs(mid - 820) <= 10, `HQ at ${mid}`);
});

test('the menu shade stays opaque to 40 % and ends at 75 %', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.title \{[^}]*var\(--title-shade\) 40%, var\(--title-shade-end\) 75%\)/);
});
