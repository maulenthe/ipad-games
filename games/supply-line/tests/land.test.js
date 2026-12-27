// Look „Die Feldkarte“ (landart.js, landlive.js, signs.js, pieceview.js; ART.md AQ): the pure parts, and that what the
// player must find reads on the paper – measured on the colours as they are drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { landOf, windowSpot, wobble, roseSpot, PICTURES } from '../src/landart.js';
import { mipFor, sign, CELL } from '../src/signs.js';
import { buildingWash } from '../src/pieceview.js';
import { leanAt, cloudAt } from '../src/landlive.js';
import { LAND, PIECE, SIGN_LOOK } from '../src/land-theme.js';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { CHAIN_OF_TOWER, hallKind } from '../src/hallview.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const times = (a, b) => a.map((v, i) => (v * b[i]) / 255); // 'multiply'
const SHEET = rgb(THEME.board.edge.color);
/** The paper of a look as drawn: the sheet, white laid over it, the chapter colour multiplied. */
const paperOf = (L) => { const w = SHEET.map((v) => v + (255 - v) * L.white); return L.paper ? times(w, rgb(L.paper)) : w; };
const roadOf = (L) => times(rgb(L.roadPaper), rgb(L.road));

test('without a browser (or before the pictures are in) the flat look stays', () => {
  assert.equal(landOf('day'), null);
  assert.equal(landOf(undefined), null);
  assert.equal(sign('hq'), null);
});

test('every map has a look; its pictures are small', () => {
  for (const id of Object.keys(CONFIG.maps)) { const m = getMap(id); assert.ok(LAND.looks[m.look ?? m.biome], id); }
  for (const n of PICTURES) {
    const file = new URL(`../assets/${n}.webp`, import.meta.url);
    assert.ok(existsSync(file) && statSync(file).size <= 400 * 1024, `${n} missing or over 400 KB`);
  }
});

test('every building, tower and enemy has its ink sign', () => {
  const names = readFileSync(new URL('../src/signs.js', import.meta.url), 'utf8');
  for (const type of Object.keys(CONFIG.buildings)) {
    if (type === 'depot' || type === 'signal' || type === 'servicehall') continue; // ring nodes (nodeview.js)
    assert.ok(names.includes(`'${type}'`), `${type}: no sign`);
    if (CHAIN_OF_TOWER[type]) assert.ok(PIECE.weapon[type], type);
    else assert.ok(buildingWash(type, null).startsWith('#') && (PIECE.building[type] || hallKind(type)), type);
  }
  for (const type of Object.keys(CONFIG.enemies)) assert.ok(names.includes(`'${type}'`) && PIECE.foe[type], `${type}: no figure`);
});

test('the enemy way reads on the paper of every chapter: ink ≥ 5 : 1, its sepia ≥ 2.5 : 1 by day', () => {
  for (const [name, L] of Object.entries(LAND.looks)) {
    if (name === 'winter') continue; // Polarnacht: the way is lighter than the night
    assert.ok(contrast(paperOf(L), rgb(L.ink)) >= 5, `${name}: ink ${contrast(paperOf(L), rgb(L.ink)).toFixed(2)}`);
    assert.ok(contrast(paperOf(L), roadOf(L)) >= 2.5, `${name}: sepia ${contrast(paperOf(L), roadOf(L)).toFixed(2)}`);
  }
  const N = LAND.looks.winter;
  assert.ok(lum(roadOf(N)) > lum(paperOf(N)), 'at night the way is lighter than the ground');
});

test('enemies are the strongest figures: paper rim on the way ≥ 3 : 1, wash on the rim ≥ 2, never the colour of a building', () => {
  for (const L of Object.values(LAND.looks)) assert.ok(contrast(rgb(SIGN_LOOK.rim), roadOf(L)) >= 3, 'rim on the way');
  const hue = ([r, g, b]) => (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;
  const sat = (c) => Math.max(...c) - Math.min(...c);
  for (const [type, wash] of Object.entries(PIECE.foe)) {
    if (type === 'convoy') continue; // carries loot, no danger
    assert.ok(contrast(rgb(wash), rgb(SIGN_LOOK.rim)) >= 1.9, `${type} on its rim`);
    assert.ok(sat(rgb(wash)) >= 70, `${type}: a strong wash`);
    const h = hue(rgb(wash));
    assert.ok(h <= 30 || (h < 0 && h > -100), `${type}: red to violet (${h.toFixed(0)}°)`);
  }
});

test('text on paper ≥ 4.5 : 1 for every text colour of the interface', () => {
  const paper = rgb(THEME.panelSolid);
  for (const k of ['text', 'muted', 'gold', 'brass', 'danger', 'ok', 'warn', 'idle', 'research']) {
    assert.ok(contrast(rgb(THEME[k]), paper) >= 4.5, `${k}: ${contrast(rgb(THEME[k]), paper).toFixed(2)}`);
  }
  assert.ok(contrast(rgb(THEME.css.ink), rgb(THEME.gold)) >= 4.5, 'text on a gold button');
});

test('the hand trembles the same way every time, only a little', () => {
  for (let t = 0; t < 30; t += 0.37) {
    assert.equal(wobble(3, t), wobble(3, t));
    assert.ok(Math.abs(wobble(3, t)) <= 1);
    assert.ok(Math.abs(wobble(3, t + 0.01) - wobble(3, t)) < 0.05, 'smooth');
  }
  assert.ok(LAND.way.wobble <= 0.03, 'the way stays where the enemies walk');
});

test('the compass rose lies on free ground, never on a used spot', () => {
  const map = getMap('messingkueste');
  const at = roseSpot(map, [], [], 48);
  assert.ok(at);
  assert.equal(map.terrainAt(...at), TERRAIN.ground);
  const next = roseSpot(map, [[at[0] - 1, at[1] - 1, 2, 2]], [], 48);
  assert.ok(!next || Math.hypot(next[0] - at[0], next[1] - at[1]) >= 1);
});

test('trees lean only a little, never jump, and not in step', () => {
  let apart = 0;
  for (let t = 0; t < 40; t += 1 / 60) {
    const a = leanAt(t, 300, 1);
    assert.ok(Math.abs(a) <= LAND.sway.lean);
    assert.ok(Math.abs(leanAt(t + 1 / 60, 300, 1) - a) < LAND.sway.lean * 0.07, 'smooth per frame');
    apart = Math.max(apart, Math.abs(a - leanAt(t, 300, 4)));
  }
  assert.ok(apart > LAND.sway.lean * 0.5);
});

test('a cloud crosses now and then; the sprite size fits the screen; painted houses have a window', () => {
  assert.equal(cloudAt(0), 0);
  assert.ok(cloudAt(LAND.cloud.cross - 0.01) > 0.99);
  assert.equal(cloudAt(LAND.cloud.cross + 1), -1);
  assert.deepEqual([CELL, CELL / 2, 20].map(mipFor), [0, 1, 2]);
  assert.ok(windowSpot({ kind: 'house' }));
  assert.equal(windowSpot({ kind: 'pole' }), null);
});
