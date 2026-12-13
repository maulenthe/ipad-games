// Kette E im Finale (04.12.): map 10 "Hafenfestung" brings chain E (salt, acid, acid sprayer). Salt only by the water:
// the harbour in the west or the new harbour canal below left of the HQ. ART D3: tower E stands on a hexagon socket.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement, isUnlocked } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { isCoastal } from '../src/sim/corrosion.js';
import { drawBuildingShape } from '../src/render.js';
import { THEME } from '../src/theme.js';
import { playBot } from './helpers.js';
import { ACID_H, stormReact } from './bots-hafen.js';
import { waveGroups } from '../src/sim/waves.js';

const ID = 'hafenfestung';
const ACID = ['saline', 'acidworks', 'acidSprayer'];

test('Hafenfestung brings chain E; the acid buildings open after wave 2 with their own card', () => {
  const s = createState(1, ID, 'normal', 'campaign');
  assert.ok(s.tech.chainE, 'chain E comes with the map');
  for (const type of ACID) {
    assert.ok(isUnlocked(s, type), type);
    assert.equal(learnBlock(s, type)?.id, 'acid', `${type} waits for the card`);
  }
  const card = CONFIG.maps[ID].campaign.learn.find((st) => st.id === 'acid');
  assert.deepEqual(card.when, { after: 2 });
  assert.equal(card.icon, 'acidSprayer');
  // Other maps of chapter I and II keep their build bar.
  for (const id of ['kohlental', 'bergpass', 'vorposten']) assert.equal(isUnlocked(createState(1, id, 'normal', 'campaign'), 'acidSprayer'), false, id);
});

test('harbour canal: salt by the water near the HQ, the canal blocks no path and no bot field', () => {
  const map = getMap(ID);
  for (let c = 2; c <= 13; c++) for (const r of [17, 18]) assert.equal(map.terrainAt(c, r), TERRAIN.water, `${c},${r}`);
  assert.equal(isCoastal(map, 14, 17), true, 'canal end');
  assert.equal(isCoastal(map, 15, 17), false);
  assert.equal(map.terrainAt(10, 16), TERRAIN.path, 'the middle path runs above the canal');
  const s = createState(1, ID, 'normal', 'campaign');
  s.learned.acid = true;
  s.gold = 999;
  for (const [col, row] of [[19, 15], [16, 15]]) assert.ok(applyAction(s, { type: 'build', building: 'depot', col, row }).ok, `depot ${col},${row}`);
  assert.equal(checkPlacement(s, 'saline', 14, 17).ok, true);
  assert.match(checkPlacement(s, 'saline', 15, 18).reason, /Wasser/);
  assert.match(checkPlacement(s, 'acidworks', 13, 17).reason, /Wasser/);
});

test('acid is a real alternative in the finale: the acid bot wins like the main bot and the sprayers work', (t) => {
  // Probe „Sturm auf ein Tor“: the main bots read the preview and build at the stormed front (stormReact).
  const opts = { mapId: ID, rules: 'campaign', spend: true, each: stormReact(waveGroups, applyAction) };
  const acid = playBot(ACID_H, opts);
  assert.equal(acid.phase, 'won', `acid: wave ${acid.wave}`);
  assert.ok(acid.lives >= 15, `${acid.lives} lives`);
  const sprayers = acid.buildings.filter((b) => b.type === 'acidSprayer');
  assert.equal(sprayers.length, 3);
  const dealt = sprayers.reduce((n, b) => n + (b.dealt ?? 0), 0);
  assert.ok(dealt >= 1500, `acid damage ${Math.round(dealt)}`);
  assert.ok((acid.stats.killsBy.acidSprayer ?? 0) > 0);
  const easy = playBot(ACID_H, { ...opts, difficulty: 'easy', each: stormReact(waveGroups, applyAction) });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Säure ${acid.lives} ♥ ${(acid.time / 60).toFixed(1)} Min., Ätzschaden ${Math.round(dealt)} · Leicht ${easy.lives} ♥`);
});

/** Records fills and strokes with the path that was drawn: { kind, style, arcs, lines }. */
function record(type, ups, extra = {}) {
  const ops = [];
  let path = { arcs: 0, lines: 0 };
  const o = { globalAlpha: 1, lineWidth: 1, strokeStyle: '', fillStyle: '', lineCap: 'butt' };
  const ctx = new Proxy(o, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'beginPath') return () => { path = { arcs: 0, lines: 0 }; };
      if (k === 'arc') return () => { path.arcs++; };
      if (k === 'lineTo') return () => { path.lines++; };
      if (k === 'fill' || k === 'stroke') return () => ops.push({ kind: k, style: k === 'fill' ? t.fillStyle : t.strokeStyle, ...path });
      if (k === 'fillRect') return () => ops.push({ kind: 'fill', style: t.fillStyle, arcs: 0, lines: 0 });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  drawBuildingShape(ctx, type, 0, 0, 48, { ups, aim: 0.3, shots: 0, working: true, input: { acid: 12 }, output: { salt: 4, acid: 6 }, ...extra });
  return ops;
}

test('ART D3: tower E stands on a hexagon socket with the stage rule of D1; the acid colour is the weapon accent', () => {
  const S = THEME.socket;
  const plate = (ops, style) => ops.find((p) => p.kind === 'fill' && p.style === style);
  const hex = plate(record('acidSprayer', [0, 0]), S.plate);
  assert.deepEqual([hex.arcs, hex.lines], [0, 5], 'hexagon: moveTo + 5 lineTo, no arc');
  const round = plate(record('flamer', [0, 0]), S.plate);
  assert.equal(round.arcs, 1, 'the four towers of chapter I stay round');
  assert.ok(record('acidSprayer', [1, 0]).some((p) => p.kind === 'stroke' && p.style === THEME.brass && p.lines === 5), 'I: brass hexagon ring');
  assert.ok(plate(record('acidSprayer', [0, 2]), S.gearPlate), 'II: gear plate');
  assert.ok(plate(record('acidSprayer', [3, 0]), THEME.biomes.coal.light.glow), 'III: signal lamp');
  assert.ok(plate(record('acidSprayer', [0, 0]), THEME.goods.acid), 'acid accent');
  // Path B: one fan head, two at III (Küstennebel). Path A: brass bands from II.
  const heads = (ups) => record('acidSprayer', ups).filter((p) => p.kind === 'fill' && p.style === THEME.brass && p.lines === 3).length;
  assert.equal(heads([0, 0]), 1);
  assert.equal(heads([0, 3]), 2);
  const bands = (ups) => record('acidSprayer', ups).filter((p) => p.kind === 'stroke' && p.style === THEME.brass && p.lines === 2).length;
  assert.equal(bands([1, 0]), 0);
  assert.equal(bands([2, 0]), 1);
});

test('chain E buildings have their own look: salt heaps on the pans, acid in the vat', () => {
  const pans = record('saline', [0, 0]).filter((p) => p.style === THEME.buildings.brine).length;
  assert.equal(pans, 4);
  assert.equal(record('saline', [0, 0]).filter((p) => p.style === THEME.goods.salt).length, 2, '4 salt in stock → 2 heaps');
  assert.equal(record('saline', [0, 0], { output: { salt: 0 } }).filter((p) => p.style === THEME.goods.salt).length, 0);
  assert.ok(record('acidworks', [0, 0]).some((p) => p.style === THEME.goods.acid));
  assert.ok(THEME.goods.salt && THEME.goods.acid, 'carriers and ammo bars have a colour for salt and acid');
});

// „Säure zersetzt“ rolled out (CEO-Ja 13.12.): the rule helps the acid line that does not read every storm.
test('Hafenfestung: with „Säure zersetzt“ the acid line without a look at the preview loses fewer lives', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  const on = playBot(ACID_H, opts);
  assert.equal(on.phase, 'won');
  assert.ok(on.stats.etch.dmg > 5000, `extra damage ${Math.round(on.stats.etch.dmg)}`);
  CONFIG.maps[ID].acidVuln = false;
  let off;
  try { off = playBot(ACID_H, opts); } finally { CONFIG.maps[ID].acidVuln = true; }
  assert.ok(off.phase === 'lost' || on.lives >= off.lives + 2, `with ${on.lives} ♥, without ${off.phase} ${off.lives} ♥`);
  t.diagnostic(`Säure ohne Blick auf die Vorschau: mit Regel ${on.lives} ♥ · ohne ${off.phase === 'lost' ? `L${off.wave}` : `${off.lives} ♥`} · Zusatzschaden ${Math.round(on.stats.etch.dmg)}`);
});
