// QA 14.12.: signs never hide under an open side panel; they move to the free edge of the map (render-only).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSignPainter } from '../src/render-signs.js';
import { TEXT } from '../src/texts.js';

globalThis.Image = class { complete = false; async decode() {} };
globalThis.fetch = async () => ({ ok: false });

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
  drawBadge(390, 100, TEXT.signs.gap, 1, '#000', '#fff');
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
  drawBadge(1100, 300, '✦ ' + TEXT.signs.squad(8, true, 0.41) + ' · ' + TEXT.signs.ringOpen, 1, '#000', '#fff');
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

test('signs: every attacked side gets one sign by day, with its name and a number per kind, inside the screen; none at night', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { planNight } = await import('../src/sim/waves.js');
  const { sideName } = await import('../src/sim/morning-choice.js');
  const state = createState(1, 'normal', 'graupass');
  state.night = 7; state.wave = planNight(state, 7);
  const texts = [];
  const ctx = fakeCtx();
  ctx.fillText = (t) => texts.push(t);
  const { beginSigns, drawAttackSigns } = createSignPainter(ctx);
  const view = { left: -400, right: 400, bottom: 400 };
  beginSigns(Infinity, view);
  drawAttackSigns(state, 1, -300, []);
  assert.equal(ctx.boxes.length, 2);
  for (const b of ctx.boxes) assert.ok(b.x >= view.left && b.x + b.w <= view.right);
  for (const a of state.wave.attacks) {
    assert.ok(texts.includes(sideName(state, a.pathId)));
    for (const n of Object.values(a.counts)) assert.ok(texts.includes(String(n)));
  }
  state.phase = 'night'; ctx.boxes.length = 0;
  beginSigns(Infinity, view);
  drawAttackSigns(state, 1, -300, []);
  assert.equal(ctx.boxes.length, 0);
});
