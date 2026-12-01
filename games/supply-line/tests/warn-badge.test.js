// Art 2026-12-01: the ammo warning of a tower is a badge on the corner, the tower symbol stays visible.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { warnBadgeSize } from '../src/marks.js';
import { CONFIG } from '../src/config.js';

const G = CONFIG.anim.ammoGauge;
const s = CONFIG.world.tile; // a tower is one tile

test('warn badge: at least 16 px, at most 60 % of the tower on screen, covers at most a quarter', () => {
  for (const zoom of [0.45, 0.48, 1, 2.5]) {
    const w = warnBadgeSize(s, zoom, G);
    const screen = w * zoom;
    assert.ok(screen >= G.badgeMin - 1e-9, `zoom ${zoom}: ${screen} px`);
    assert.ok(screen <= Math.max(G.badgeMin, G.badgeMax * s * zoom) + 1e-9, `zoom ${zoom}: ${screen} px`);
    // Centre on the corner: the part over the tower is (w / 2)², a quarter of the tower at most.
    assert.ok((w / 2) ** 2 <= (s * s) / 4, `zoom ${zoom}`);
  }
});

test('warn badge: about the target size at zoom 1, readable when zoomed in', () => {
  assert.equal(warnBadgeSize(s, 1, G) * 1, G.warn);
  assert.ok(warnBadgeSize(s, 2.5, G) * 2.5 >= G.warn);
});
