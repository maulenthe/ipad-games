// QA 14.12.: signs never hide under an open side panel; they move to the free edge of the map (render-only).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSignPainter } from '../src/render-signs.js';

function fakeCtx() {
  const boxes = [];
  const ctx = new Proxy({ boxes, measureText: (t) => ({ width: t.length * 8 }), roundRect: (x, y, w, h) => boxes.push({ x, y, w, h }) },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return ctx;
}

test('signs: an open side panel pushes every sign to its left, without a panel it stays put', () => {
  const ctx = fakeCtx();
  const { beginSigns, drawBadge } = createSignPainter(ctx);
  beginSigns(400);
  drawBadge(390, 100, 'Neuer Weg ab Nacht 10', 1, '#000', '#fff', { x: 390, y: 100, ux: 0, uy: 1 }, -Infinity);
  drawBadge(500, 300, '▲ +45', 1, '#000', '#fff');
  for (const b of ctx.boxes) assert.ok(b.x + b.w <= 400, `sign ends at ${b.x + b.w}`);
  beginSigns();
  drawBadge(500, 300, '▲ +45', 1, '#000', '#fff');
  const last = ctx.boxes.at(-1);
  assert.equal(last.x + last.w / 2, 500);
});

test('signs: a sign at the screen corner stays right of the left edge and above the bottom buttons', () => {
  const ctx = fakeCtx();
  const { beginSigns, drawBadge } = createSignPainter(ctx);
  beginSigns(Infinity, { left: 0, bottom: 700 });
  drawBadge(10, 760, '▲ Reichweite +45', 1, '#000', '#fff');
  const [box] = ctx.boxes;
  assert.ok(box.x >= 0, `sign starts at ${box.x}`);
  assert.ok(box.y + box.h <= 700 + 1e-6, `sign ends at ${box.y + box.h}`);
});

test('signs: a sign at the right screen edge stays inside the screen', () => {
  const ctx = fakeCtx();
  const { beginSigns, drawBadge } = createSignPainter(ctx);
  beginSigns(Infinity, { left: 0, right: 1180, bottom: 700 });
  drawBadge(1100, 300, '✦ Schwächste Stelle · 868 LP gegen 41 Schaden/s', 1, '#000', '#fff');
  const [box] = ctx.boxes;
  assert.ok(box.x + box.w <= 1180, `sign ends at ${box.x + box.w}`);
});

test('signs: QA 15.12. – a sign under the goal box or the scout card moves just below it; two such signs do not overlap', () => {
  const ctx = fakeCtx();
  const { beginSigns, drawBadge } = createSignPainter(ctx);
  const goalBox = { left: 600, top: 0, right: 870, bottom: 225 };
  beginSigns(Infinity, { left: 0, right: 1180, bottom: 700 }, [goalBox]);
  drawBadge(840, 178, '↷ Umweg +232', 1, '#000', '#fff');
  drawBadge(830, 190, '↷ Umweg +120', 1, '#000', '#fff');
  drawBadge(300, 178, '▲ +45', 1, '#000', '#fff');
  const [a, b, free] = ctx.boxes;
  assert.ok(a.y >= goalBox.bottom, `first sign starts at ${a.y}`);
  assert.ok(b.y >= a.y + a.h, 'the second steps further down');
  assert.equal(free.y + free.h / 2, 178, 'a sign beside the box stays');
});

test('signs: QA 15.12. – "▲ 🪙 price" stands beside a building whose next stage fits the gold, away from its lane, outside the red ring', async () => {
  const { CONFIG } = await import('../src/config.js');
  const { THEME } = await import('../src/theme.js');
  const { createState } = await import('../src/sim/state.js');
  const { upgradePrice } = await import('../src/sim/upgrade-tree.js');
  const { villageLanes } = await import('../src/landscape.js');
  const { place } = await import('./helpers.js');
  const state = createState(42, 'normal', 'graupass');
  state.gold = 1000;
  const tower = place(state, 'archer', { x: -60, y: -120 });
  const ctx = fakeCtx();
  const { beginSigns, drawReadyTags } = createSignPainter(ctx);
  beginSigns();
  drawReadyTags(state, 1);
  assert.equal(ctx.boxes.length, 2, 'one tag: dark edge and gold pill');
  const pill = ctx.boxes[1];
  const cx = pill.x + pill.w / 2;
  const lane = villageLanes(state).find(l => l.seed === tower.id);
  assert.ok(Math.sign(cx - tower.x) !== Math.sign(lane.cx - tower.x), 'the tag looks away from the lane');
  assert.ok(Math.abs(cx - tower.x) - pill.w / 2 >= CONFIG.map.slotRadius * THEME.readyTag.ring, 'outside the plunder ring');
  assert.equal(pill.y + pill.h / 2, tower.y, 'level with the building');
  const fontAt = (z) => { ctx.boxes.length = 0; beginSigns(); drawReadyTags(state, z); return ctx.boxes[1].h / 1.6 * z; };
  for (const z of [0.5, 1, 1.6, 2.6]) {
    const px = fontAt(z);
    assert.ok(px >= THEME.readyTag.minScreen - 1e-9 && px <= THEME.readyTag.maxScreen + 1e-9, `tag text ${px} px on screen at zoom ${z}`);
  }
  state.gold = upgradePrice(state, tower) - 1;
  ctx.boxes.length = 0; beginSigns(); drawReadyTags(state, 1);
  assert.equal(ctx.boxes.length, 0, 'no tag when the gold is short');
  state.gold = 1000; state.phase = 'night';
  beginSigns(); drawReadyTags(state, 1);
  assert.equal(ctx.boxes.length, 0, 'no tag at night');
});

test('signs: NK-183 – of equal buildings at one price only the one nearest the keep names the price, the others show "▲"', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { place } = await import('./helpers.js');
  const state = createState(42, 'normal', 'graupass');
  state.gold = 1000;
  const houses = [[-130, 70], [120, 100], [-60, 160]].map(([x, y]) => place(state, 'house', { x, y }));
  const tower = place(state, 'archer', { x: -60, y: -120 });
  assert.ok(houses.every(Boolean) && tower);
  const texts = [];
  const ctx = fakeCtx();
  ctx.fillText = (t) => texts.push(t);
  const { beginSigns, drawReadyTags } = createSignPainter(ctx);
  beginSigns();
  drawReadyTags(state, 1);
  const priced = texts.filter((t) => t.startsWith('▲ 🪙'));
  assert.equal(priced.length, 2, 'one price for the houses, one for the tower');
  assert.equal(texts.filter((t) => t === '▲').length, 2, 'the two other houses carry the small mark');
  const pips = ctx.boxes.filter((b, i) => i % 2 === 1 && b.w === b.h);
  assert.equal(pips.length, 2, 'the small mark is round');
  const nearest = houses.reduce((a, b) => (Math.hypot(a.x, a.y) < Math.hypot(b.x, b.y) ? a : b));
  const pricedAt = texts.map((t, i) => [t, ctx.boxes[i * 2 + 1]]).filter(([t]) => t.startsWith('▲ 🪙'))
    .map(([, b]) => [b.x + b.w / 2, b.y + b.h / 2]);
  const beside = (s) => pricedAt.some(([x, y]) => y === s.y && Math.abs(x - s.x) < 80);
  assert.ok(beside(nearest), 'the house nearest the keep names the price');
  assert.equal(houses.filter(beside).length, 1);
});
