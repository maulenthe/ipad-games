import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { cityBlocks } from '../src/drawing.js';
import { THEME } from '../src/theme.js';

const A = THEME.cityArea;

test('town areas: blocks fixed per city, more for bigger cities, inside the area and clear of the symbol', () => {
  for (const { id, size } of CONFIG.cities.list) {
    const blocks = cityBlocks(id, size);
    assert.deepEqual(cityBlocks(id, size), blocks, `${id}: the same plan every time`);
    assert.ok(blocks.length >= 4 && blocks.length <= 8, `${id}: 4–8 blocks`);
    const radius = A.diameter[size] / 2;
    for (const b of blocks) {
      assert.ok(b.w >= A.blockMin && b.w <= A.blockMax && b.h >= A.blockMin && b.h <= A.blockMax, `${id}: block 6–10 px`);
      const corner = Math.hypot(Math.max(Math.abs(b.x), Math.abs(b.x + b.w)), Math.max(Math.abs(b.y), Math.abs(b.y + b.h)));
      assert.ok(corner < radius, `${id}: block inside the area`);
      assert.ok(Math.hypot(b.x + b.w / 2, b.y + b.h / 2) >= radius * A.blockInner, `${id}: symbol stays free`);
    }
    for (const a of blocks) for (const b of blocks) {
      if (a !== b) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${id}: blocks do not overlap`);
    }
  }
  assert.ok(cityBlocks('LON', 3).length > cityBlocks('LON', 1).length, 'a big city shows more blocks');
  assert.notDeepEqual(cityBlocks('LON', 3), cityBlocks('PAR', 3), 'each city has its own plan');
  assert.ok(A.diameter[1] < A.diameter[2] && A.diameter[2] < A.diameter[3]);
});

test('town areas stay quiet: area on land at most 1.15 : 1 contrast', () => {
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = c => c.map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const land of [THEME.color.landLight, THEME.color.landShade]) {
    const area = rgb(THEME.color.cityArea).map((v, i) => A.alpha * v + (1 - A.alpha) * rgb(land)[i]);
    const [dark, light] = [lum(area), lum(rgb(land))].sort((a, b) => a - b);
    assert.ok((light + 0.05) / (dark + 0.05) <= 1.15, `area on ${land}`);
  }
});

test('growth rings: carried travellers per day of all routes of a city give 0–4 rings', async () => {
  const { cityPassengers, cityRings, ringText } = await import('../src/sim/airport.js');
  const steps = CONFIG.ui.cityRings;
  const state = { routes: [
    { a: 'LON', b: 'PAR', lastWeek: { pax: 700 } },
    { a: 'AMS', b: 'LON', lastWeek: { pax: 900 } },
    { a: 'BER', b: 'PAR', lastWeek: null },
  ] };
  assert.equal(cityPassengers(state, 'LON'), 1600, 'both routes of London count');
  assert.equal(cityPassengers(state, 'BER'), 0, 'a new route without a full day counts nothing');
  assert.equal(cityPassengers(state, 'MUC'), 0, 'an unserved city has no travellers');
  assert.equal(cityRings(0), 0, 'an unserved city has no ring');
  for (const [i, min] of steps.entries()) {
    assert.equal(cityRings(min), i + 1, `ring ${i + 1} at ${min}`);
    if (min > 1) assert.equal(cityRings(min - 1), i, `no ring ${i + 1} below ${min}`);
  }
  assert.equal(cityRings(1e9), steps.length, 'never more rings than steps');
  assert.match(ringText(0), /Ring auf der Karte/);
  assert.match(ringText(1600), /1\.600 Fluggäste pro Tag: 3 Ringe.*Ring 4 ab 3\.000/);
  assert.match(ringText(steps.at(-1)), /Maximum/);
});

test('growth rings: an active airline sees its cities grow, the cities it does not serve stay bare', async () => {
  const { playMinutes } = await import('./bots.js');
  const { cityPassengers, cityRings } = await import('../src/sim/airport.js');
  const ringsAt = seconds => {
    const { state } = playMinutes({ seconds, seed: 1 });
    return Object.fromEntries(state.unlocked.map(id => [id, cityRings(cityPassengers(state, id))]));
  };
  const early = ringsAt(120);
  const later = ringsAt(1200);
  const total = rings => Object.values(rings).reduce((a, b) => a + b, 0);
  assert.ok(total(later) >= total(early) + 6, `rings grow: ${total(early)} → ${total(later)}`);
  assert.ok(Object.values(later).some(n => n >= 3), 'a busy city earns 3 or more rings in 20 minutes');
  assert.ok(Object.values(later).some(n => n <= 1), 'small or new cities still have room to grow');
  const { state } = playMinutes({ seconds: 120, seed: 1 });
  for (const id of state.unlocked) {
    if (!state.routes.some(r => r.a === id || r.b === id)) assert.equal(cityRings(cityPassengers(state, id)), 0, `${id}: unserved, no ring`);
  }
});

test('way to the next ring: the suggested new route with one aircraft carries more travellers for the city', async () => {
  const { playBot, runDays, act } = await import('./helpers.js');
  const { cityPassengers } = await import('../src/sim/airport.js');
  const { ringRoute } = await import('../src/sim/route-forecast.js');
  const { routeOpeningCost, routeOpeningReason } = await import('../src/sim/actions.js');
  const base = playBot({ routes: [['LON', 'PAR']], days: 14, expand: false }); // 2 player days
  const offer = ringRoute(base, 'LON');
  assert.ok(offer && offer.gain > 0, 'a city with room to grow gets a route offer');
  assert.ok(!base.routes.some(r => [r.a, r.b].includes(offer.to) && [r.a, r.b].includes('LON')), 'only a route that does not exist yet');
  assert.equal(routeOpeningReason({ ...base, cash: Infinity }, 'LON', offer.to), null, 'the route can open');
  assert.equal(offer.cost, routeOpeningCost(base), 'the offer shows the real opening price');

  const stay = structuredClone(base);
  const grow = structuredClone(base);
  const { routeId } = act(grow, { type: 'openRoute', a: 'LON', b: offer.to });
  act(grow, { type: 'addPlane', routeId, planeType: offer.type });
  runDays(stay, 21); // 3 player days: the new aircraft is in its rhythm
  runDays(grow, 21);
  const more = cityPassengers(grow, 'LON') - cityPassengers(stay, 'LON');
  assert.ok(more >= offer.gain * 0.6, `the forecast holds: +${offer.gain} forecast, +${more} flown`);
});

test('way to the next ring: no offer when no new route can open from the city', async () => {
  const { ringRoute } = await import('../src/sim/route-forecast.js');
  const { createState } = await import('../src/sim/state.js');
  const { act } = await import('./helpers.js');
  const state = createState(1);
  for (const to of state.unlocked) if (to !== 'LON') act(state, { type: 'openRoute', a: 'LON', b: to });
  assert.equal(ringRoute(state, 'LON'), null, 'London already flies everywhere');
});
