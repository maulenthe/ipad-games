import test from 'node:test';
import assert from 'node:assert/strict';
import { drawSprite, setSpriteNight, setSpriteScale } from '../src/sprites.js';
import { drawPool, lightPool, warmPool } from '../src/drawing.js';
import { torchBearers } from '../src/render-battle.js';
import { THEME } from '../src/theme.js';

// A canvas stand-in that records what is drawn and keeps the drawing state like a real 2D context.
function recorder() {
  const calls = [];
  const ctx = {
    globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: null,
    drawImage(image, x, y, w, h) { calls.push({ image, x, y, w, h, alpha: this.globalAlpha, op: this.globalCompositeOperation }); },
    fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  };
  return { ctx, calls };
}

function withCanvas(fn) {
  const made = [];
  const original = globalThis.document;
  globalThis.document = { createElement: () => { const c = { getContext: () => recorder().ctx }; made.push(c); return c; } };
  try { return fn(made); } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}

test('NK-113: by night a building sprite gets a moonlit copy on top; by day it is drawn once, from a small copy', () => {
  withCanvas(made => {
    const image = { complete: true, naturalWidth: 1024 };
    const { ctx, calls } = recorder();
    drawSprite(ctx, image, 0, 0, 64);
    assert.equal(calls.length, 1, 'by day only the picture');
    assert.equal(calls[0].image, made[0], 'the small copy, not the 1024 px file (Gesellschafter 20.12.)');
    assert.equal(made[0].width, THEME.nightSprite.size);
    setSpriteNight(0.6);
    try {
      drawSprite(ctx, image, 0, 0, 64);
      drawSprite(ctx, image, 10, 0, 64);
    } finally { setSpriteNight(0); }
    assert.equal(calls.length, 5);
    assert.notEqual(calls[2].image, calls[1].image, 'the second picture is the moonlit copy');
    assert.equal(calls[2].image, calls[4].image, 'the copy is made once and reused');
    assert.equal(made.length, 2, 'one small day copy, one moonlit copy');
    assert.equal(made[1].width, THEME.nightSprite.size, 'the copy is small (not the full 1024 px)');
    assert.equal(calls[2].alpha, 0.6);
    assert.equal(ctx.globalAlpha, 1, 'the opacity is restored');
    drawSprite(ctx, image, 0, 0, 64);
    assert.equal(calls.length, 6, 'enemies and troops drawn after the buildings stay in full colour');
    // Deep night: the moonlit copy alone (it covers the day picture).
    setSpriteNight(1);
    try { drawSprite(ctx, image, 0, 0, 64); } finally { setSpriteNight(0); }
    assert.equal(calls.length, 7);
    assert.equal(calls[6].image, made[1]);
    assert.equal(calls[6].alpha, 1);
    // Zoomed in close, the small copy would blur: the full file is drawn.
    setSpriteScale(8);
    try { drawSprite(ctx, image, 0, 0, 64); } finally { setSpriteScale(2); }
    assert.equal(calls[7].image, image);
  });
});

test('NK-113: the warm pool is a soft screen-blended ellipse and leaves the drawing state as it was', () => {
  withCanvas(() => {
    const { ctx, calls } = recorder();
    ctx.globalAlpha = 0.7;
    drawPool(ctx, 100, 50, 74, 44, 0.5);
    assert.deepEqual([calls[0].x, calls[0].y, calls[0].w, calls[0].h], [26, 6, 148, 88]);
    assert.equal(calls[0].op, 'screen');
    assert.equal(calls[0].alpha, 0.5);
    assert.equal(ctx.globalCompositeOperation, 'source-over');
    assert.equal(ctx.globalAlpha, 0.7);
    const stops = THEME.nightLight.stops;
    for (let i = 1; i < stops.length; i++) assert.ok(stops[i][1] < stops[i - 1][1], 'the light fades without a hard edge');
    assert.equal(stops.at(-1)[1], 0);
  });
});

test('NK-113: every house look has lit windows inside its picture', async () => {
  const { houseSpriteName } = await import('../src/sprites.js');
  for (const name of new Set([0, 1, 2].map(houseSpriteName))) {
    const windows = THEME.nightLight.windows[name];
    assert.ok(windows?.length, name + ' has windows');
    for (const [u, v, rx, ry] of windows) {
      assert.ok(Math.abs(u) + rx < 0.5 && Math.abs(v) + ry < 0.5, name + ': the window lies inside the picture');
    }
  }
});

test('NK-114: the keep in every stage, every barracks, market, guild and mage tower have lit windows; each names a picture in the game', async () => {
  const { buildingSpriteName } = await import('../src/sprites.js');
  const { readFileSync } = await import('node:fs');
  const listed = readFileSync(new URL('../assets/ASSETS.md', import.meta.url), 'utf8');
  const lit = ['keep-wood', 'keep-castle', 'keep-castle-2-v2', 'keep-castle-3', buildingSpriteName('barracks'),
    buildingSpriteName('barracks', 'knights'), buildingSpriteName('barracks', 'spears'), buildingSpriteName('house', 'market'),
    buildingSpriteName('house', 'guild'), buildingSpriteName('mage')];
  for (const name of lit) assert.ok(THEME.nightLight.windows[name]?.length, name + ' has windows');
  for (const [name, windows] of Object.entries(THEME.nightLight.windows)) {
    assert.ok(listed.includes('`' + name + '.png`'), name + ' is a picture the game loads');
    for (const [u, v, rx, ry] of windows) assert.ok(Math.abs(u) + rx < 0.5 && Math.abs(v) + ry < 0.5, name + ': inside the picture');
  }
});

test('NK-122: the moonlit copy multiplies the picture with moon blue and is cut back to the picture outline', () => {
  const ops = [];
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({
    globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: null,
    drawImage() { ops.push(['image', this.globalCompositeOperation]); },
    fillRect() { ops.push(['fill', this.globalCompositeOperation]); },
    createLinearGradient: () => ({ addColorStop() {} }),
  }) }) };
  try {
    const { ctx } = recorder();
    setSpriteNight(1);
    drawSprite(ctx, { complete: true, naturalWidth: 512 }, 0, 0, 64);
  } finally {
    setSpriteNight(0);
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
  assert.deepEqual(ops, [['image', 'source-over'], ['image', 'source-over'], ['fill', 'multiply'], ['image', 'destination-in']], // small day copy first
    'no flat blue veil and no blue square around the picture');
  for (const key of ['top', 'foot']) assert.match(THEME.nightSprite[key], /^#[0-9a-f]{6}$/, 'moon blue as a colour, not an opacity');
});

test('NK-131: every third walker and every boss carries a torch; wolves, bats and flying bosses do not; at most max', () => {
  const T = THEME.enemyTorch;
  const types = ['raider', 'wolf', 'shieldbearer', 'bat', 'ogre', 'raider', 'king', 'darkness', 'hydra'];
  const enemies = Array.from({ length: 36 }, (_, i) => ({ id: i + 1, type: types[i % types.length] }));
  const out = torchBearers(enemies, T, []);
  assert.ok(out.length > 0);
  for (const e of out) {
    assert.ok(T.carry.includes(e.type), e.type + ' carries no torch');
    assert.ok(e.id % T.every === 0 || e.type === 'king');
  }
  assert.ok(enemies.filter(e => e.type === 'king').every(e => out.includes(e)), 'the king always carries a torch');
  const crowd = Array.from({ length: 200 }, (_, i) => ({ id: i, type: 'raider' }));
  assert.equal(torchBearers(crowd, T, out).length, T.max, 'a big night stays cheap');
  assert.deepEqual(torchBearers(crowd, T, []), torchBearers(crowd, T, []), 'the same enemies carry the torch every frame');
});

test('NK-131: the enemy light is its own violet pool, made once; the village keeps its amber pool', () => {
  withCanvas((made) => {
    const cold = lightPool(THEME.enemyTorch.color);
    assert.equal(lightPool(THEME.enemyTorch.color), cold);
    assert.notEqual(cold, warmPool());
    assert.notEqual(THEME.enemyTorch.color, THEME.nightLight.color);
    const { ctx, calls } = recorder();
    drawPool(ctx, 0, 0, 10, 10, 0.5, cold);
    assert.equal(calls[0].image, cold);
    assert.equal(calls[0].op, 'screen');
    assert.ok(made.length <= 2);
  });
});
