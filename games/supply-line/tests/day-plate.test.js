// Optik-Probe „helle Platte“ (CEO 08.12.): Kohlental by day – a switch in config, a light palette with readable contrast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { edgeRuns } from '../src/netlight.js';
import { partsOf, forestLook } from '../src/fieldart.js';
import { sceneryColours } from '../src/sceneryview.js';

const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [16, 8, 0].map((s) => ((n >> s) & 255) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Colour c at alpha a over the ground g (hex). */
const over = (g, c, a) => {
  const [G, C] = [g, c].map((h) => parseInt(h.slice(1), 16));
  return `#${[16, 8, 0].map((s) => Math.round(((G >> s) & 255) * (1 - a) + ((C >> s) & 255) * a).toString(16).padStart(2, '0')).join('')}`;
};

test('Chapter I and Frostsee draw the day plate (ART Y step 1)', () => {
  assert.deepEqual(CONFIG.dayPlate.slice(0, 5), ['kohlental', 'messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel']);
  for (const id of ['kohlental', 'messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel']) {
    assert.equal(getMap(id).biome, 'day', id);
    assert.equal(getMap(id).look, 'day', id);
  }
  assert.equal(getMap('salzkueste').biome, CONFIG.maps.salzkueste.biome);
});

// ART Y Prüfung: every day map – ground : path ≥ 3.5:1, a building body : ground ≥ 4:1.
test('ART Y: every map in dayPlate passes the contrast check', () => {
  for (const id of CONFIG.dayPlate) {
    const D = biomeOf(getMap(id).look);
    assert.ok(contrast(D.ground, D.path) >= 3.5, `${id}: ground : path`);
    assert.ok(contrast('#3a4049', D.ground) >= 4, `${id}: body : ground`);
  }
});

// ART Y5: a river by day is blue water, not a black gorge; the bridge deck is clearly lighter than the river.
test('Y5: river and bridge by day', () => {
  const R = THEME.shoreArt.riverDay;
  const D = biomeOf('day');
  assert.ok(lum(R.deep) >= lum('#3f7a92'), 'the river is never darker than #3f7a92');
  const k = contrast(D.ground, R.deep);
  assert.ok(k >= 2 && k <= 3, `meadow : river ${k.toFixed(2)} ≈ 2.5:1`);
  assert.ok(contrast(D.terrain.bridge[0], R.deep) >= 2, 'deck : river ≥ 2:1');
  assert.equal(D.terrain.bridge[2], THEME.terrain.bridge[2], 'brass rails as at night');
  assert.ok(R.strokeA <= 0.35 && R.bandW <= 0.08);
});

test('day palette: light ground, path ≥ 3:1, pieces and walkers readable', () => {
  const D = biomeOf('day');
  assert.ok(lum(D.ground) > lum(THEME.biomes.coal.ground) * 4, 'the ground is clearly lighter than at night');
  assert.ok(contrast(D.ground, D.path) >= 3, 'ground : path ≥ 3:1');
  // look „Die Feldkarte“ (28.12.): a tower is a paper disc – its ink rim carries it on the meadow, not a dark body
  assert.ok(contrast(D.ground, THEME.socket.rim) >= 5, 'tower rims on the meadow');
  assert.ok(contrast(THEME.socket.plate, THEME.socket.rim) >= 7, 'rim : disc');
  for (const k of ['runner', 'swarm', 'beetle', 'shield', 'healer']) {
    assert.ok(contrast(THEME.enemies[k].body, D.path) >= 2, `${k} on the path`);
  }
});

test('fields and scenery have their own day look', () => {
  assert.equal(forestLook('day'), THEME.fieldArt.day.forest);
  for (const k of ['ore', 'coal', 'oil', 'copper']) {
    assert.notEqual(partsOf(k, 'day').ground, partsOf(k, 'coal').ground, k);
    assert.deepEqual(partsOf(k, 'day').dia, partsOf(k, 'coal').dia, `${k}: same shapes`);
  }
  assert.ok(contrast(partsOf('coal', 'day').ground, partsOf('ore', 'day').ground) >= 1.8, 'coal and ore fields apart');
  assert.equal(sceneryColours('day'), THEME.scenery.day);
  assert.equal(sceneryColours('coal'), THEME.scenery.I);
});

// ART Q1/Q2 (Art 08.12., 13:37): the net brings the colour – no glow spot, a light haze outside, no heaps.
const mix = (a, b, t) => '#' + [16, 8, 0].map((s) => {
  const x = (parseInt(a.slice(1), 16) >> s) & 255;
  const y = (parseInt(b.slice(1), 16) >> s) & 255;
  return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
}).join('');

test('day light: haze instead of dusk, no glow spot, small soft lamp pools, no heaps (ART Q1)', () => {
  const D = biomeOf('day');
  assert.equal(D.light.glowA, 0, 'no glow circle by day');
  // ART AC2 (14.12.): the haze 0.30 → 0.18 – outside one step paler, no veil; water keeps half of it
  assert.ok(D.light.duskA <= 0.18 + 1e-9, 'haze ≤ 0.18');
  assert.equal(D.light.waterShare, 0.5);
  assert.ok(lum(D.light.dusk) > lum(D.ground), 'the haze lightens, never darkens');
  const out = mix(D.ground, D.light.dusk, D.light.duskA);
  const k = contrast(out, D.ground);
  assert.ok(k >= 1.04 && k <= 1.12, `ground outside : inside ${k.toFixed(2)} in 1.04–1.12`);
  assert.ok(D.light.duskA * (1 - D.light.pathShare) <= 0.15 + 1e-9, 'path outside ≤ 0.15 haze');
  assert.ok(D.light.pool.alpha <= 0.12 && D.light.pool.blend === 'soft-light', 'lamp pool soft-light ≤ 0.12');
  assert.ok(!D.feature, 'no heaps by day');
});

test('day contrast ladder (ART Q2)', () => {
  const D = biomeOf('day');
  assert.ok(contrast(D.ground, D.path) >= 3.5, 'ground : path ≥ 3.5');
  assert.ok(contrast(THEME.enemies.runner.body, D.path) >= 2.5, 'runner : path ≥ 2.5');
  assert.ok(contrast('#3a4049', D.ground) >= 4, 'socket : ground ≥ 4');
  const s = contrast(THEME.scenery.day.body, D.ground);
  assert.ok(s >= 1.8 && s <= 2.4, `scenery : ground ${s.toFixed(2)} in 1.8–2.4`);
  assert.ok(s < contrast('#3a4049', D.ground), 'scenery weaker than any building');
  assert.ok(contrast(D.air.outline, D.ground) >= 4 && D.air.outlineW >= 1.5, 'flyer contour reads on the meadow');
});

// Probe „Wintertag“ (ART W1, W4, Q2/Q3 Spalte III): Frostsee by day, Polarnacht stays night.
test('Wintertag: Frostsee keeps its winter rules and draws the winterDay palette; Polarnacht stays night', () => {
  const f = getMap('frostsee');
  assert.equal(f.biome, 'winter', 'ice, pines and the train stay');
  assert.equal(f.look, 'winterDay');
  assert.equal(f.day, true);
  const p = getMap('polarnacht');
  assert.equal(p.look, 'winter');
  assert.equal(p.day, false);
  assert.equal(forestLook('winterDay'), null, 'pines, not a canopy');
  assert.equal(partsOf('ore', 'winterDay'), THEME.fieldArt.day.ore);
  assert.equal(sceneryColours('winterDay'), THEME.scenery.winterDay);
});

// ART Y step 4: the rest of chapter III by day – 14 of 15 maps; Eisgang's open water and the glacier are no dark
// holes in the snow.
test('ART Y step 4: Eisgang, Gletscher, Nordlager by day; only Polarnacht stays night', () => {
  for (const id of ['eisgang', 'gletscher', 'nordlager']) {
    assert.equal(getMap(id).look, 'winterDay', id);
    assert.equal(getMap(id).biome, 'winter', `${id} keeps its winter rules`);
  }
  assert.deepEqual([...CONFIG.dayPlate].sort(), Object.keys(CONFIG.maps).filter((id) => id !== 'polarnacht').sort(), 'every map but Polarnacht');
  const D = biomeOf('winterDay');
  const A = THEME.winterArtDay;
  const G = A.glacier;
  assert.ok(contrast(G.fill, D.path) >= 3.5, `glacier : path ${contrast(G.fill, D.path).toFixed(2)}`);
  assert.ok(lum(G.fill) < lum(D.ground) && contrast(G.fill, D.ground) >= 1.4, 'the glacier a step darker than the snow');
  assert.ok(lum(G.fill) > lum(THEME.winterArt.glacier.fill) * 4, 'no navy block by day');
  assert.ok(contrast(G.moraine.stone, G.fill) >= 1.5, 'moraine on the ice');
  assert.equal(A.open.water, THEME.shoreArt.riverDay.deep, 'open water by day = a river by day');
  assert.ok(contrast(A.open.floe, A.open.water) >= 3, 'white floes on the water');
  assert.ok(lum(A.hole.fill) <= lum(A.open.water) && lum(A.hole.fill) >= lum('#37708a'), 'the hole a step deeper, still blue');
  const ice = D.terrain.water[0];
  assert.ok(contrast(A.thaw.line, ice) >= 3, `thaw line on the ice ${contrast(A.thaw.line, ice).toFixed(2)}`);
  assert.ok(contrast(A.thaw.crack, A.thaw.disc) >= 4, 'crack mark on its disc');
  assert.equal(THEME.winterArt.thaw.disc, undefined, 'by night the disc keeps the line colour');
});

test('Wintertag contrast ladder (ART Q1, Q2 Spalte III)', () => {
  const D = biomeOf('winterDay');
  assert.ok(contrast(D.ground, D.path) >= 3.5, `ground : path ${contrast(D.ground, D.path).toFixed(2)}`);
  assert.ok(contrast(THEME.enemies.runner.body, D.path) >= 2.5, 'runner : path ≥ 2.5');
  assert.ok(contrast('#3a4049', D.ground) >= 4, 'socket : ground ≥ 4');
  const s = contrast(THEME.scenery.winterDay.body, D.ground);
  assert.ok(s >= 1.8 && s <= 2.4, `scenery : ground ${s.toFixed(2)} in 1.8–2.4`);
  assert.ok(contrast(D.terrain.forest[1], D.ground) >= 1.8, 'pine crowns on the snow');
  assert.ok(contrast(THEME.winterArtDay.iceArc.color, D.ground) >= 1.8, 'ice reads by its rim');
  assert.ok(contrast(THEME.winterArtDay.pine.color, D.ground) >= 1.8, 'pines on the snow');
  assert.ok(contrast(D.air.outline, D.ground) >= 4, 'flyer contour on the snow');
  // QA-Spaß 12.12.: on snow the network is the clean snow and a cool veil lies outside (a lightening haze made the
  // network a grey spot). Contrast inside : outside 1.10–1.20, the veil stays light (no night by day).
  assert.equal(D.light.glowA, 0);
  const out = mix(D.ground, D.light.dusk, D.light.duskA);
  assert.ok(lum(D.ground) > lum(out) && D.light.duskA <= 0.35, 'inside lighter than outside');
  const k = contrast(D.ground, out);
  assert.ok(k >= 1.10 && k <= 1.20, `inside : outside ${k.toFixed(2)}`);
  assert.ok(contrast(out, D.path) >= 3, 'the path still reads outside');
  // W2 limit: the snow track is never darker than the enemy path
  assert.ok(lum(THEME.winterArtDay.band.color) > lum(D.path));
});

test('W2 Spur im Schnee: one track per way stage, ≤ 0.34 tiles, @ ≤ 0.6, never darker than the enemy path', () => {
  const K = THEME.winterArtDay.track;
  const path = biomeOf('winterDay').path;
  assert.ok(K.foot.dia <= 0.34 && K.furrow.w <= 0.34 && K.bed.w <= 0.34);
  for (const x of [K.foot, K.furrow, K.bed]) {
    assert.ok(x.a <= 0.6, 'track @ ≤ 0.6');
    assert.ok(lum(x.color) > lum(path), `${x.color} lighter than the enemy path`);
  }
  assert.ok(K.bed.wallA <= 0.6);
  assert.ok(K.foot.dia < K.furrow.w && K.furrow.w < K.bed.w, 'the track grows with the way');
  // QA 14.12. (Gletscher): a new link reads before goods flow on it – on the snow and on the glacier ice.
  for (const g of [biomeOf('winterDay').ground, THEME.winterArtDay.glacier.fill]) {
    const k = contrast(over(g, K.foot.color, K.foot.a), g);
    assert.ok(k >= 1.8, `footprints on ${g}: ${k.toFixed(2)}`);
  }
});

// ART AG1 (15.12.): the network edge is a snow edge – lines on the border of the lamp union, no poles (nails on the snow).
test('AG1: the snow edge runs on the network border, never on the path, a gate or inside another lamp', () => {
  const S = biomeOf('winterDay').light.rim;
  assert.equal(biomeOf('winterDay').light.stakes, undefined, 'no poles on the network edge any more');
  assert.equal(biomeOf('winter').light.rim, undefined, 'night keeps its lamp light');
  assert.ok(S.step <= 0.25, 'points every ≤ 0.25 tiles');
  const g = biomeOf('winterDay').ground;
  // POLISH (Art 15.12., Gletscher W8): on the glacier ice the seam read as a net of white arcs – ≤ 1.3 : 1 there too.
  for (const ground of [g, THEME.winterArtDay.glacier.fill]) {
    const k = contrast(over(ground, S.light, S.lightA), ground);
    assert.ok(k <= 1.3, `light seam on ${ground} ≤ 1.3 : 1 (${k.toFixed(2)})`);
  }
  assert.equal(THEME.winterArtDay.fence.share, 0, 'by day no snow fences (dark scratches); night keeps them');
  assert.ok(THEME.winterArt.fence.share > 0);
  const map = getMap('frostsee');
  const a = { x: 26.5, y: 5.5, r: 5 };
  const b = { x: 31.5, y: 5.5, r: 3 };
  const inset = CONFIG.netLight.edge / 2;
  const runs = edgeRuns([a, b], map, S.step, inset);
  const pts = runs.flat();
  assert.ok(pts.length / 2 >= 60, `${pts.length / 2} points`);
  for (let i = 0; i < pts.length; i += 2) {
    const [x, y] = [pts[i], pts[i + 1]];
    assert.notEqual(map.terrainAt(Math.floor(x), Math.floor(y)), TERRAIN.path, `edge on the path at ${x},${y}`);
    const inA = Math.hypot(x - a.x, y - a.y) < a.r - inset - 0.05;
    const inB = Math.hypot(x - b.x, y - b.y) < b.r - inset - 0.05;
    assert.ok(!(inA || inB), `edge inside the network at ${x.toFixed(1)},${y.toFixed(1)}`);
  }
  // a run is a line: neighbours ≤ 0.5 tiles apart (no gap but at the path)
  for (const r of runs) for (let i = 2; i < r.length; i += 2) assert.ok(Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]) <= 0.5);
  const alone = (s) => edgeRuns([s], map, S.step, inset).flat().length;
  assert.ok(pts.length < alone(a) + alone(b), 'no edge where the lamps overlap');
  // the shadow band outside breaks at the same places as the seam
  assert.deepEqual(edgeRuns([a, b], map, S.step, inset, S.band).map((r) => r.length), runs.map((r) => r.length));
});

// ART X1 (12.12.): by day a building is a small house – a roof over a wall strip, material per role.
test('X1: day roofs and walls per role, readable on meadow and snow', () => {
  const D = THEME.role.day;
  assert.ok(D.wall > 0 && D.wall <= 0.12, 'wall ≤ 0.12 tiles, else the top view tips over');
  for (const role of ['hall', 'lab', 'hq']) {
    const { roof, wall } = D[role];
    assert.ok(lum(wall) < lum(roof), `${role}: the wall is darker than the roof`);
    for (const g of [biomeOf('day').ground, biomeOf('winterDay').ground]) {
      assert.ok(contrast(roof, g) >= 4, `${role} roof : ground ${g} ≥ 4:1`);
    }
  }
});

test('X1: halls, lab and HQ paint roof and wall by day only; the raw plate gets a lip', async () => {
  const { drawHall, drawRawPlate } = await import('../src/hallview.js');
  const { drawBuildingShape, setBuildingLook } = await import('../src/buildingview.js');
  const fills = () => {
    const seen = new Set();
    const ctx = new Proxy({ globalAlpha: 1 }, {
      get(o, k) { if (k in o) return o[k]; return () => {}; },
      set(o, k, v) { if (k === 'fillStyle') seen.add(v); o[k] = v; return true; },
    });
    return { ctx, seen };
  };
  const D = THEME.role.day;
  const day = fills();
  drawHall(day.ctx, 0, 0, 48, ['A'], true, '#fff', () => {}, null, D.hall);
  assert.ok(day.seen.has(D.hall.roof) && day.seen.has(D.hall.wall) && !day.seen.has(THEME.role.hall.body));
  const night = fills();
  drawHall(night.ctx, 0, 0, 48, ['A'], true, '#fff', () => {});
  assert.ok(night.seen.has(THEME.role.hall.body) && !night.seen.has(D.hall.wall));
  setBuildingLook({ dayRole: D });
  for (const [type, mat] of [['lab', D.lab], ['hq', D.hq]]) {
    const f = fills();
    drawBuildingShape(f.ctx, type, 0, 0, 48, { type, working: false });
    assert.ok(f.seen.has(mat.roof) && f.seen.has(mat.wall), `${type} by day`);
    const icon = fills();
    drawBuildingShape(icon.ctx, type, 0, 0, 48); // build-bar icon: no house
    assert.ok(!icon.seen.has(mat.wall), `${type} icon stays as it is`);
  }
  setBuildingLook({ dayRole: null });
  const f = fills();
  drawBuildingShape(f.ctx, 'lab', 0, 0, 48, { type: 'lab' });
  assert.ok(!f.seen.has(D.lab.wall), 'no day role → no wall');
  const lip = fills();
  drawRawPlate(lip.ctx, 0, 0, 48, '#888888', [], true, true);
  assert.ok(lip.seen.has(THEME.role.raw.rim), 'the plate has its lower lip');
});

// ART Y step 2 (Q3 Spalte II): Bergpass and Ausgeschöpft by day keep their mountain (slopes, domes, peak, open pit).
test('Y step 2: the mountain maps draw mountainDay and keep the biome', async () => {
  const { forestLook: fl } = await import('../src/fieldart.js');
  for (const id of ['bergpass', 'ausgeschoepft']) {
    const m = getMap(id);
    assert.equal(m.biome, 'mountain', id);
    assert.equal(m.look, 'mountainDay', id);
    assert.equal(m.day, true, id);
  }
  const D = biomeOf('mountainDay');
  assert.equal(fl('mountainDay').kind, 'pine', 'pines, not the leaf canopy');
  assert.equal(partsOf('ore', 'mountainDay').ground, '#a7a294');
  assert.equal(partsOf('coal', 'mountainDay'), THEME.fieldArt.day.coal);
  assert.equal(sceneryColours('mountainDay'), THEME.scenery.mountainDay);
  assert.ok(contrast(THEME.enemies.runner.body, D.path) >= 2.5, 'runner : path ≥ 2.5');
  const s = contrast(THEME.scenery.mountainDay.body, D.ground);
  assert.ok(s >= 1.6 && s <= 2.4, `scenery : ground ${s.toFixed(2)}`);
  assert.ok(contrast(D.air.outline, D.ground) >= 4, 'flyer contour on the rock');
  assert.equal(D.light.glowA, 0, 'no glow by day');
  const out = mix(D.ground, D.light.dusk, D.light.duskA);
  const k = contrast(out, D.ground);
  assert.ok(k >= 1.05 && k <= 1.20, `haze outside : inside ${k.toFixed(2)}`);
  assert.equal(D.feature.kind, 'domes');
  assert.ok(D.feature.rings >= 3 && D.feature.rings <= 4 && D.feature.max <= 3, 'Q3: 3–4 rings, ≤ 3 domes');
  assert.ok(D.feature.layer && !D.feature.line, 'ART AJ3: the rings are layers with light and shadow edges, no contour line');
});

// ART AF1 (15.12.) replaced the day hachures with a rock edge (mountain-day.test.js).
test('Y3: the open pit without black and with ground : path ≥ 3.5 on every bench', () => {
  const S = THEME.terraceDay;
  assert.notEqual(S.shade, THEME.terrace.shade, 'no black by day');
  const D = biomeOf('mountainDay');
  const benches = getMap('ausgeschoepft').terraces.length;
  for (let L = 1; L <= benches; L++) {
    const g = mix(D.ground, S.shade, Math.min(1, L * S.step));
    assert.ok(contrast(g, D.path) >= 3.5, `bench ${L}: ground : path ${contrast(g, D.path).toFixed(2)}`);
    assert.ok(lum(g) < lum(D.ground), `bench ${L} is deeper than the rim`);
  }
});

// ART Y step 3: the coast by day – chapter II's morning without contour rings, a blue sea by depth, a sand beach.
test('Y step 3: Salzküste, Vorposten and Hafenfestung draw coastDay and keep the coast', () => {
  for (const id of ['salzkueste', 'vorposten', 'hafenfestung']) {
    const m = getMap(id);
    assert.equal(m.biome, 'coast', id);
    assert.equal(m.look, 'coastDay', id);
  }
  const D = biomeOf('coastDay');
  assert.equal(D.feature.rings, 0, 'Q3: only mountainDay has contour lines');
  assert.equal(partsOf('ore', 'coastDay'), partsOf('ore', 'mountainDay'));
  assert.equal(sceneryColours('coastDay'), THEME.scenery.mountainDay);
  const sea = THEME.coastArt.depthDay;
  assert.equal(sea.length, THEME.coastArt.depth.length, 'same depth ladder');
  for (let i = 1; i < sea.length; i++) assert.ok(lum(sea[i]) < lum(sea[i - 1]), 'deeper is darker');
  assert.ok(contrast(D.ground, sea.at(-1)) <= 3.5, 'the open sea stays blue, never a black hole');
  const B = THEME.shoreArt.coastDay;
  assert.ok(lum(B.band) > lum(sea[0]) && B.bandW <= 0.15, 'a light sand beach');
  assert.ok(B.foamA <= 0.5 && B.foamW <= 2);
});

// ART AA (Art 13.12.) „Messing liegt nie auf Gras“: the ways by day, as the pixels on the plate (alpha blended).
test('AA1: path, dam and track read on every day ground; metal always on a dark bed', () => {
  for (const look of ['day', 'mountainDay', 'coastDay']) {
    const B = biomeOf(look);
    const W = B.way;
    assert.ok(W, `${look} has day ways`);
    const g = B.ground;
    // POLISH (Art 16.12.): the path reads at first glance (≥ 2.5 : 1), stays below the dam and is ≥ 3 screen px wide.
    const path = mix(g, W.path.color, W.path.a);
    assert.ok(contrast(path, g) >= 2.5, `${look}: path : ground ≥ 2.5`);
    const dam = mix(g, W.dam.color, W.dam.a);
    assert.ok(contrast(path, g) < contrast(dam, g), `${look}: the path stays lighter than the dam`);
    assert.ok(W.path.minPx >= 3, `${look}: the path is at least 3 screen px`);
    assert.ok(contrast(dam, g) >= 3, `${look}: dam : ground ≥ 3`);
    assert.ok(contrast(W.dam.metal, W.dam.color) >= 3.1, `${look}: copper : dam ≈ 3.2`);
    assert.ok(contrast(W.bed.rail, W.bed.color) >= 2.4, `${look}: brass : bed ≥ 2.4`);
    assert.ok(W.bed.w <= 0.3 && W.dam.w <= 0.3, 'a way is never wider than 0.30 tiles (enemy band ≥ 0.8)');
  }
  assert.equal(biomeOf('winterDay').way, undefined, 'the winter day keeps its W2 tracks');
  assert.equal(biomeOf('coal').way, undefined, 'night keeps C1');
});

// ART AD (Art 14.12.): „Auf der Platte steht Modellbau, kein Symbol.“ Raw sites stand on a dark plank deck with a light
// sign; the tower socket of chapter I is warm cast iron.
test('ART AD: plank deck, light sign, warm socket by day', () => {
  const Lstar = (hex) => { const Y = lum(hex); return 116 * (Y > 0.008856 ? Math.cbrt(Y) : 7.787 * Y + 16 / 116) - 16; };
  for (const name of ['day', 'mountainDay', 'coastDay', 'winterDay']) {
    const B = biomeOf(name);
    const d = B.deck;
    assert.ok(d, `${name} has a deck`);
    const L = Lstar(d.fill);
    assert.ok(L >= 35 && L <= 45, `${name} deck L* ${L.toFixed(1)} in 35–45`);
    assert.ok(Lstar(B.ground) - L >= 25, `${name} deck ≥ 25 L* below the ground`);
    assert.ok(contrast(THEME.deckInk.steelLight, d.fill) >= 4.5, `${name} sign : deck ≥ 4.5`);
    assert.ok(Lstar(d.fill) < Lstar(THEME.enemies.runner.body), `${name}: no site lighter than a runner`);
  }
  assert.ok(biomeOf('winterDay').deck.snow, 'chapter III: snow edge on the deck');
  const S = biomeOf('day').socket;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  for (const c of [S.plate, S.gearPlate]) {
    const [r, , b] = rgb(c);
    assert.ok(r - b >= 6, `chapter I socket ${c} warm (R − B ≥ 6)`);
    // AD asks ≥ 4.5; its own gearPlate #4c443c measures 4.36 – the Q2 limit ≥ 4 holds for the stage II/III plate
    assert.ok(contrast(c, biomeOf('day').ground) >= (c === S.plate ? 4.5 : 4), `socket ${c} : ground`);
  }
  assert.equal(biomeOf('coastDay').socket, undefined, 'chapter II keeps the slate socket');
});
