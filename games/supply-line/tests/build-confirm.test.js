// SL-030: safe building – the ✓ button sits next to the pinned preview and always stays on screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { confirmPlace, buildTap, coversBuildable } from '../src/placement.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { createState } from '../src/sim/state.js';

const C = CONFIG.buildConfirm;
const W = 1180;
const H = 820;
const inside = (p) => p.x >= C.margin && p.x + p.w <= W - C.margin && p.y >= C.top && p.y + p.h <= H - C.bottom;
const overlaps = (p, a, b) => p.x < b.x && p.x + p.w > a.x && p.y < b.y && p.y + p.h > a.y;

test('✓ sits right of the building when there is room', () => {
  const a = { x: 400, y: 300 };
  const b = { x: 448, y: 348 };
  const p = confirmPlace(a, b, W, H, true, 40);
  assert.equal(p.x, b.x + C.gap);
  assert.ok(inside(p));
  assert.ok(!overlaps(p, a, b));
  assert.equal(p.cost, 40);
  assert.equal(p.ok, true);
});

test('✓ moves to the left at the right screen edge and never covers the building', () => {
  const a = { x: 1100, y: 300 };
  const b = { x: 1148, y: 348 };
  const p = confirmPlace(a, b, W, H, true, 50);
  assert.ok(p.x + p.w <= a.x);
  assert.ok(inside(p));
  assert.ok(!overlaps(p, a, b));
});

test('✓ stays clear of the HUD and the build bar', () => {
  for (const y of [0, 40, 700, 800]) {
    const p = confirmPlace({ x: 500, y }, { x: 548, y: y + 48 }, W, H, true, 30);
    assert.ok(inside(p), `inside for y=${y}`);
  }
});

test('the ✓ button is large enough for a finger (≥ 44 px)', () => {
  assert.ok(C.w >= 44 && C.h >= 44);
});

// QA 2026-11-30: in build mode a tap on an own building shows that building instead of „Das Feld ist belegt“.

test('tap on an own building in build mode selects it, a free tile pins the preview', () => {
  const s = createState(7);
  const hq = s.buildings[0];
  const t = buildTap(s, hq.col, hq.row);
  assert.equal(t.select?.id, hq.id);
  let free = null;
  for (let r = 0; r < 30 && !free; r++) for (let c = 0; c < 30 && !free; c++) if (!buildTap(s, c, r).select) free = { c, r };
  assert.ok(free);
  assert.deepEqual(buildTap(s, free.c, free.r), { pin: true });
});

// QA 2026-12-02 (Tutorial 2/10): the ✓ button lay on the next forest tile, and a tap there built on the old tile.
test('✓ never covers a tile where the chosen building may stand (forest next to the HQ)', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const T = CONFIG.world.tile;
  const { cols, rows } = s.world;
  const canBuild = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && checkPlacement(s, 'sawmill', c, r).ok;
  for (const zoom of [0.8, 1, 1.4]) {
    const cam = { x: 11.5 * T, y: 8.5 * T };
    const toScreen = (c, r) => ({ x: (c * T - cam.x) * zoom + W / 2, y: (r * T - cam.y) * zoom + H / 2 });
    const toTile = (sx, sy) => ({ col: ((sx - W / 2) / zoom + cam.x) / T, row: ((sy - H / 2) / zoom + cam.y) / T });
    for (const [col, row] of [[11, 8], [12, 8], [11, 7], [12, 9]]) {
      assert.ok(canBuild(col, row), `forest tile ${col},${row}`);
      const pin = { col, row, size: 1 };
      const covers = (x, y, w, h) => coversBuildable(x, y, w, h, toTile, canBuild, pin);
      const a = toScreen(col, row);
      const b = toScreen(col + 1, row + 1);
      const p = confirmPlace(a, b, W, H, true, 30, false, covers, T * zoom);
      assert.ok(!covers(p.x, p.y, p.w, p.h), `zoom ${zoom}, ${col},${row}: ✓ lies on a free forest tile`);
      assert.ok(!overlaps(p, a, b), 'never on the building');
      assert.ok(inside(p), 'inside the free screen area');
    }
  }
});

test('✓ prefers right, then below: a free side keeps the old place', () => {
  const a = { x: 400, y: 300 };
  const b = { x: 448, y: 348 };
  assert.equal(confirmPlace(a, b, W, H, true, 40, false, () => false, 48).x, b.x + C.gap);
  const rightBlocked = (x) => x >= b.x;
  const p = confirmPlace(a, b, W, H, true, 40, false, (x, y, w) => rightBlocked(x) && x + w > b.x && y < b.y, 48);
  assert.ok(p.y >= b.y + C.gap, 'below the building');
});
