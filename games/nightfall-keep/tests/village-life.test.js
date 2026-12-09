// NK-080: troops drill on their yard by day, farms send food carts to the barracks (render-only layout, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf } from '../src/sim/terrain.js';
import { villageProps } from '../src/village-props.js';
import { drillSpots, foodCarts } from '../src/village-life.js';
import { place } from './helpers.js';
import { THEME } from '../src/theme.js';
import { castleProjectLevel } from '../src/sim/campaign.js';

const village = () => { const s = createState(7, 'normal', 'graupass'); s.gold = 9999; return s; };
const near = (a, b, r) => Math.hypot(a[0] - b.x, a[1] - b.y) < r;

test('troops of a barracks stand in rows on its training yard by day', () => {
  const s = village();
  const barracks = place(s, 'barracks', { x: -150, y: 90 });
  assert.ok(barracks);
  const T = terrainOf(s);
  const yard = villageProps(s, T).find((p) => p.kind === 'yard' && p.slot === barracks.id);
  assert.ok(yard, 'barracks has a yard');
  const spots = drillSpots(s, T);
  const mine = s.troops.filter((t) => t.home === barracks.id);
  assert.ok(mine.length >= 3);
  const seen = new Set();
  for (const t of mine) {
    const spot = spots.get(t.id);
    assert.ok(spot && near(spot, yard, 40), 'troop stands on the yard');
    seen.add(spot.join(','));
  }
  assert.equal(seen.size, mine.length, 'every troop has its own place');
});

test('a farm sends a cart along the lanes to the nearest barracks', () => {
  const s = village();
  const farm = place(s, 'farm', { x: 220, y: -60 });
  assert.ok(farm);
  assert.equal(foodCarts(s).length, 0, 'no barracks, no cart');
  const barracks = place(s, 'barracks', { x: -150, y: 90 });
  const [cart] = foodCarts(s);
  assert.ok(cart, 'one cart');
  assert.equal(cart.farm, farm.id);
  assert.equal(cart.barracks, barracks.id);
  const door = THEME.life.doorClear + 20;
  assert.ok(near(cart.pts[0], farm, door), 'starts beside the farm');
  assert.ok(near(cart.pts[cart.pts.length - 1], barracks, door), 'stops beside the barracks');
  const ring = THEME.keep.yard[castleProjectLevel(s)] + THEME.life.keepClear;
  for (const [x, y] of cart.pts) assert.ok(Math.hypot(x, y / THEME.life.ringFlat) >= ring - 1, 'drives round the keep, not through it');
  assert.ok(cart.len >= Math.hypot(farm.x - barracks.x, farm.y - barracks.y) * 0.9, 'follows the lanes');
  farm.building.ruined = true;
  assert.equal(foodCarts(s).length, 0, 'a ruined farm sends nothing');
});
