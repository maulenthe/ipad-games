// Luftweg-Abdeckung (QA-Spaß 05.12.): the air route glows where a supplied flak reaches it, and the build preview of a
// flak names the stretch it adds. The glow must tell the lesson of each winter map: the flak of the winning bot covers
// more of the air route than the flak of the old corner plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { getMap } from '../src/sim/map.js';
import { airSamples, airCover, airShare, airGain, flakRings } from '../src/airview.js';
import { placementPreview } from '../src/placement.js';
import { tr } from '../src/i18n.js';
import { learnStages } from '../src/sim/learn.js';

const ring = ([c, r]) => ({ x: c + 0.5, y: r + 0.5, r: CONFIG.buildings.flak.tower.range });

test('air samples run along the whole air route, every step tiles, and only on maps with one', () => {
  assert.equal(airSamples(getMap('messingkueste')), null);
  const map = getMap('frostsee');
  const s = airSamples(map);
  const n = s.length / 2;
  assert.ok(Math.abs((n - 1) * CONFIG.airCover.step - map.air.len) < 1, `${n} samples for ${map.air.len.toFixed(1)} tiles`);
  assert.deepEqual([s[0], s[1]], map.air.pts[0], 'starts at the first point');
  assert.deepEqual([s[s.length - 2], s[s.length - 1]], map.air.pts.at(-1), 'ends at the gate');
  assert.equal(airSamples(map), s, 'cached per map');
});

test('cover: supplied flak (2) beats dry flak (1); nothing far away', () => {
  const map = getMap('polarnacht');
  const [x, y] = map.air.pts[1];
  const near = { x, y: y + 1, r: 4.5 };
  const c1 = airCover(map, [{ ...near, ready: false }]);
  assert.ok(c1.includes(1) && !c1.includes(2), 'dry flak marks its stretch red');
  const c2 = airCover(map, [{ ...near, ready: false }, { ...near, ready: true }]);
  assert.ok(c2.includes(2) && !c2.includes(1), 'the same stretch with a supplied flak glows');
  assert.ok(!airCover(map, [{ x: -50, y: -50, r: 4.5, ready: true }]).some((v) => v), 'a flak far away covers nothing');
});

test('the glow tells the lesson: the winning flak covers more air route than the old corner plan', () => {
  const plans = {
    polarnacht: [[[18, 8], [21, 10]], [[13, 4], [24, 21]]], // BRIDGE_P (shore strips) vs CORNER_P (by the camps)
    nordlager: [[[27, 10], [24, 15]], [[33, 6], [30, 6]]], // EAST_N (lane by the outpost) vs CORNER_N (entry)
    eisgang: [[[17, 10], [12, 10]], [[6, 7], [9, 8]]], // BRIDGE_E (bank of the west arm) vs CORNER_E (far from the river)
    gletscher: [[[18, 20], [20, 20]], [[15, 14], [16, 15]]], // ICE_G (forefield) vs CORNER_G (by the west road)
  };
  for (const [id, [good, bad]] of Object.entries(plans)) {
    const map = getMap(id);
    const g = airShare(map, good.map(ring));
    const b = airShare(map, bad.map(ring));
    assert.ok(g >= 0.15, `${id}: the lesson flak covers ${(g * 100).toFixed(0)} %`);
    assert.ok(g > b + 0.05, `${id}: lesson ${(g * 100).toFixed(0)} % vs corner ${(b * 100).toFixed(0)} %`);
  }
});

test('build preview: a flak names the air route it adds; covered stretches count only once', () => {
  const s = createState(1, 'polarnacht', 'normal', 'campaign');
  s.gold = 9999;
  for (const st of learnStages(s)) (s.learned ??= {})[st.id] = true;
  const p = placementPreview(s, 'flak', 18, 6);
  assert.equal(p.airRange, p.range);
  assert.ok(p.air >= 4, `shore flak adds ${p.air} tiles`);
  assert.ok(p.ok, p.reason);
  assert.equal(p.label, `Luftweg +${p.air} Felder`);
  const far = placementPreview(s, 'flak', 13, 4);
  assert.equal(far.air, 0, 'a flak beside the HQ does not reach the fjord');
  assert.equal(far.label, 'Trifft keinen neuen Luftweg');
  // With a flak already there, the same spot adds nothing.
  s.buildings.push({ id: 999, type: 'flak', col: 18, row: 6, tier: 0, input: { flak: 8 }, upgrades: [] });
  assert.equal(flakRings(s).length, 1);
  assert.equal(airGain(s, getMap('polarnacht'), p.cx, p.cy, p.range), 0);
  // Crossbows and maps without air: no air data.
  assert.equal(placementPreview(s, 'crossbow', 18, 6).air, 0);
  assert.equal(placementPreview(createState(1, 'kohlental', 'normal', 'campaign'), 'crossbow', 20, 5).airRange, 0);
  assert.equal(tr('en', 'Luftweg +{n} Felder', { n: 6 }), 'Air route +6 tiles');
  assert.equal(tr('en', 'Trifft keinen neuen Luftweg'), 'Covers no new air route');
  assert.equal(tr('en', 'Luftweg +1 Feld'), 'Air route +1 tile');
});

// ART X2 (12.12.): by day the flak cover is a red line with dark crosses, never gold (gold reads as the player's brass).
test('ART X2: by day the cover draws a cross every 0.6 tiles on covered runs only, and no gold colour', async () => {
  const { strokeCrosses } = await import('../src/airview.js');
  const { THEME } = await import('../src/theme.js');
  const D = THEME.airway.cover.day;
  const moves = [];
  const ctx = { beginPath() {}, stroke() {}, lineTo() {}, moveTo(x, y) { moves.push([x, y]); } };
  const s = Float32Array.from(Array.from({ length: 21 }, (_, i) => [i * 0.5, 0]).flat()); // 10 tiles, step 0.5
  const all = strokeCrosses(ctx, s, 21, 1, () => true, D.every, D.size);
  assert.equal(all, Math.floor(10 / D.every) + 1, 'a cross at 0, 0.6, 1.2 … tiles');
  assert.ok(Math.abs(moves[2][0] - moves[0][0] - D.every) < 1e-6, 'spacing: every tiles, between the samples too');
  assert.equal(moves.length, all * 2, 'two strokes per cross');
  assert.equal(strokeCrosses(ctx, s, 21, 1, (i) => i >= 4 && i <= 5, D.every, D.size), 1, 'a short run still shows one cross');
  assert.equal(strokeCrosses(ctx, s, 21, 1, () => false, D.every, D.size), 0);
  // hue 35–50° with saturation > 40 % is gold (ART X check): none of the day colours
  for (const c of [D.line, D.cross]) {
    const [r, g, b] = c.match(/\d+/g).slice(0, 3).map((x) => +x / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const hue = d === 0 ? 0 : max === r ? (60 * ((g - b) / d) + 360) % 360 : max === g ? 60 * ((b - r) / d) + 120 : 60 * ((r - g) / d) + 240;
    const sat = max === 0 ? 0 : d / max;
    assert.ok(!(hue >= 35 && hue <= 50 && sat > 0.4), `${c}: hue ${hue.toFixed(0)}, sat ${sat.toFixed(2)}`);
  }
  assert.deepEqual(CONFIG.dayPlate.includes('frostsee'), true, 'Frostsee has an air route and draws by day');
});
