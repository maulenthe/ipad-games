// NK-080: troops drill on their yard by day, farms send food carts to the barracks (render-only layout, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf } from '../src/sim/terrain.js';
import { villageProps } from '../src/village-props.js';
import { drillSpots, foodCarts, villagers, villagerPose, homeRun, homeArrivals, startDawn, mendSmoke } from '../src/village-life.js';
import { place } from './helpers.js';
import { THEME } from '../src/theme.js';
import { castleProjectLevel } from '../src/sim/campaign.js';
import { CONFIG } from '../src/config.js';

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

test('NK-109: every house sends its people to the nearest workplaces and back', () => {
  const s = village();
  const T = terrainOf(s);
  const housesAtStart = s.slots.filter((x) => x.building?.type === 'house').length;
  const farm = place(s, 'farm', { x: 220, y: -60 });
  const house = place(s, 'house', { x: 150, y: 40 });
  assert.ok(farm && house);
  const folk = villagers(s, T);
  const houses = s.slots.filter((x) => x.building?.type === 'house' && !x.building.ruined).length;
  assert.equal(houses, housesAtStart + 1);
  assert.equal(folk.length, Math.min(THEME.life.villagers, houses * THEME.life.perHouse), 'perHouse people per house');
  const mine = folk.filter((v) => v.home === house.id);
  assert.ok(mine.length && mine.every((v) => v.work === farm.id && v.job === 'farm'), 'the only workplace is the farm');
  const fields = villageProps(s, T).filter((p) => p.kind === 'field' && p.slot === farm.id);
  const v = mine[0];
  assert.ok(near(v.pts[0], house, THEME.life.doorClear + 20), 'leaves beside the house');
  assert.ok(fields.some((f) => near(v.pts[v.pts.length - 1], f, 12)), 'works on a field of the farm');
});

test('NK-109: a villager walks out, works, walks back with goods, and rests at home', () => {
  const s = village();
  assert.ok(place(s, 'house', { x: -120, y: -40 }) && place(s, 'lumber', { x: -200, y: -80 }));
  const [v] = villagers(s, terrainOf(s));
  assert.ok(v);
  const L = THEME.life;
  const walk = v.len / L.walkSpeed;
  const t0 = (1 - v.offset) * (2 * walk + L.workTime + L.homeTime); // phase 0 of the cycle
  assert.equal(villagerPose(v, t0 + walk / 2).act, 'out');
  const work = villagerPose(v, t0 + walk + L.workTime / 2);
  assert.equal(work.act, 'work');
  assert.deepEqual([work.x, work.y], v.pts[v.pts.length - 1], 'works at the end of the route');
  assert.equal(villagerPose(v, t0 + walk * 1.5 + L.workTime).act, 'back');
  assert.equal(villagerPose(v, t0 + 2 * walk + L.workTime + L.homeTime / 2).act, 'home');
});

test('NK-109: without a workplace the people go to the keep; ruined houses send nobody', () => {
  const s = village();
  assert.ok(place(s, 'house', { x: 150, y: 40 }) && place(s, 'archer', { x: -150, y: 60 }));
  const folk = villagers(s, terrainOf(s));
  assert.ok(folk.length && folk.every((v) => v.job === 'keep' && v.work === -1));
  for (const x of s.slots) if (x.building?.type === 'house') x.building.ruined = true;
  assert.equal(villagers(s, terrainOf(s)).length, 0);
});

test('NK-109: a house right beside the keep still sends its people out', () => {
  const s = village();
  const house = place(s, 'house', { x: 110, y: 60 });
  assert.ok(house);
  const folk = villagers(s, terrainOf(s));
  assert.equal(folk.length, THEME.life.perHouse);
  for (const v of folk) assert.ok(v.pts.length >= 2 && v.len > 0, 'a walk with a length');
});

test('NK-110: at dusk everyone out runs home along the route, within runMax seconds; nobody walks out again', () => {
  const s = village();
  assert.ok(place(s, 'house', { x: -120, y: -40 }) && place(s, 'lumber', { x: -200, y: -80 }));
  const [v] = villagers(s, terrainOf(s));
  const L = THEME.life;
  const walk = v.len / L.walkSpeed;
  const t0 = (1 - v.offset) * (2 * walk + L.workTime + L.homeTime);
  const dusk = t0 + walk + L.workTime / 2; // the night finds him at work
  const first = homeRun(v, dusk + 0.01, dusk);
  assert.equal(first.act, 'run');
  assert.ok(first.d < v.len && first.d > v.len - 5, 'starts from the work spot');
  const later = homeRun(v, dusk + 1, dusk);
  assert.ok(later.act === 'home' || later.d < first.d, 'gets closer to the door');
  assert.equal(homeRun(v, dusk + L.runMax + 0.01, dusk).act, 'home', 'home within runMax');
  assert.equal(homeRun(v, dusk + 500, dusk).act, 'home', 'stays in all night');
  assert.equal(homeRun(v, 5, -Infinity).act, 'home', 'a game loaded at night has everyone in');
  // Somebody already home at dusk stays home.
  assert.equal(homeRun(v, t0 + 2 * walk + L.workTime + L.homeTime / 2 + 1, t0 + 2 * walk + L.workTime + L.homeTime / 2).act, 'home');
});

test('NK-110: a house lights up when its last person is back in', () => {
  const s = village();
  const house = place(s, 'house', { x: -120, y: -40 });
  assert.ok(house && place(s, 'lumber', { x: -200, y: -80 }));
  const folk = villagers(s, terrainOf(s)).filter((v) => v.home === house.id);
  const L = THEME.life;
  const dusk = 1000;
  const at = homeArrivals(folk, dusk).get(house.id);
  assert.ok(at >= dusk && at <= dusk + L.runMax + 1e-9, 'light on within runMax');
  for (const v of folk) {
    assert.equal(homeRun(v, at + 0.01, dusk).act, 'home', 'everyone is in when the light comes on');
  }
});

test('NK-111: a carrier from a paired workplace shows the pair gold at the door when he gets home', () => {
  const s = village();
  const farm = place(s, 'farm', { x: 220, y: -60 });
  const near = place(s, 'house', { x: 150, y: 40 }); // beside the farm: house + farm pair
  assert.ok(farm && near);
  const T = terrainOf(s);
  const mine = villagers(s, T).filter((v) => v.home === near.id);
  assert.ok(mine.length && mine.every((v) => v.work === farm.id));
  const amount = CONFIG.synergies.bonuses.house.amount;
  assert.ok(mine.every((v) => v.pair === amount), 'the house earns the pair gold');
  const v = mine[0];
  const L = THEME.life;
  const walk = v.len / L.walkSpeed;
  const t0 = (1 - v.offset) * (2 * walk + L.workTime + L.homeTime);
  const home = villagerPose(v, t0 + 2 * walk + L.workTime + 0.5);
  assert.equal(home.act, 'home');
  assert.ok(Math.abs(home.since - 0.5) < 1e-6, 'the tag clock starts at the door');
});

test('NK-111: people from a house without a pair partner show no pair gold', () => {
  const s = village();
  const far = place(s, 'house', { x: -200, y: 120 });
  const lumber = place(s, 'lumber', { x: -260, y: -120 });
  assert.ok(far && lumber);
  const folk = villagers(s, terrainOf(s)).filter((v) => v.home === far.id);
  assert.ok(folk.length && folk.every((v) => v.pair === 0));
});

// NK-112: the morning after a night.
const L = THEME.life;
const outAt = (dawn, v) => dawn.at + L.dawnDelay + v.offset * L.dawnStagger; // when he steps out of the door

test('NK-112: without work the people meet at the well on the village green', () => {
  const s = village();
  for (const at of [{ x: 150, y: 40 }, { x: 170, y: 130 }, { x: 60, y: 160 }]) assert.ok(place(s, 'house', at));
  const T = terrainOf(s);
  const well = villageProps(s, T).find((p) => p.kind === 'well');
  assert.ok(well, 'three houses dig a well');
  const folk = villagers(s, T);
  assert.ok(folk.length && folk.every((v) => v.job === 'green'));
  for (const v of folk) assert.ok(near(v.pts[v.pts.length - 1], well, L.greenClear + 2), 'stops beside the well');
});

test('NK-112: at dawn everyone is at home and steps out of the door, one after another', () => {
  const s = village();
  assert.ok(place(s, 'house', { x: -120, y: -40 }) && place(s, 'house', { x: 120, y: 60 }) && place(s, 'lumber', { x: -200, y: -80 }));
  s.report = { damagedBuildings: [] };
  const folk = villagers(s, terrainOf(s));
  const dawn = startDawn(s, folk, 100);
  for (const v of folk) {
    assert.equal(villagerPose(v, 100, dawn).act, 'home', 'nobody is out at first light');
    assert.equal(villagerPose(v, 500, { ...dawn, at: Infinity }).act, 'home', 'all stay in while the morning report is open');
    const first = villagerPose(v, outAt(dawn, v) + 0.2, dawn);
    assert.equal(first.act, 'out');
    assert.ok(first.d < 10, 'starts at the door, not halfway');
  }
  assert.ok(new Set(folk.map((v) => outAt(dawn, v).toFixed(2))).size > 1, 'they do not all step out at once');
});

test('NK-112: the nearest villager mends a building hit in the night, its smoke thins, then he goes to work', () => {
  const s = village();
  const house = place(s, 'house', { x: -120, y: -40 });
  assert.ok(house && place(s, 'lumber', { x: -200, y: -80 }));
  const tower = place(s, 'archer', { x: 140, y: 60 });
  assert.ok(tower);
  s.report = { damagedBuildings: [{ slot: tower.id }] };
  const folk = villagers(s, terrainOf(s));
  const dawn = startDawn(s, folk, 50);
  assert.equal(dawn.mends.size, 1, 'one mender for one building');
  const v = folk.find((f) => dawn.mends.has(f.key));
  const m = dawn.mends.get(v.key);
  assert.equal(m.slot, tower.id);
  const walk = m.len / L.walkSpeed;
  const t0 = outAt(dawn, v);
  const going = villagerPose(v, t0 + walk / 2, dawn);
  assert.equal(going.act, 'out'); assert.equal(going.job, 'mend');
  const work = villagerPose(v, t0 + walk + L.mendTime / 2, dawn);
  assert.equal(work.act, 'work'); assert.equal(work.job, 'mend');
  assert.ok(near([work.x, work.y], tower, L.mendReach + L.doorClear), 'hammers at the tower');
  assert.equal(mendSmoke(dawn, tower.id, t0), 1, 'smoke until he arrives');
  assert.ok(Math.abs(mendSmoke(dawn, tower.id, t0 + walk + L.mendTime / 2) - 0.5) < 0.01, 'thins while he works');
  assert.equal(mendSmoke(dawn, tower.id, t0 + walk + L.mendTime + 0.1), 0, 'gone when he is done');
  assert.equal(mendSmoke(dawn, house.id, t0 + walk), 0, 'buildings not hit do not smoke');
  const after = villagerPose(v, t0 + 2 * walk + L.mendTime + 0.5, dawn);
  assert.equal(after.act, 'out'); assert.equal(after.job, undefined, 'then off to his own work');
  // Dusk on the way to the tower: he runs home along that way, not along his way to work.
  const dusk = t0 + walk / 2;
  const run = homeRun(v, dusk + 0.05, dusk, dawn);
  assert.equal(run.act, 'run');
  assert.ok(Math.hypot(run.x - going.x, run.y - going.y) < 10, 'runs from where the night found him');
});

test('NK-112: no mender for ruins; a hit house is mended by its own people at the door', () => {
  const s = village();
  const house = place(s, 'house', { x: -120, y: -40 });
  const tower = place(s, 'archer', { x: 140, y: 60 });
  assert.ok(house && tower);
  tower.building.ruined = true;
  s.report = { damagedBuildings: [{ slot: tower.id }, { slot: house.id }] };
  const dawn = startDawn(s, villagers(s, terrainOf(s)), 0);
  assert.equal(dawn.mends.size, 1);
  const [m] = dawn.mends.values();
  assert.equal(m.slot, house.id);
  assert.ok(near(m.pts[m.pts.length - 1], house, L.doorClear * 2), 'stays at his own door');
  assert.ok(m.len > 0);
});
