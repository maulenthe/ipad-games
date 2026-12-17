// QA-SOFORT 15.12. (Gletscher W20, v0.358.5): „baue Flak“ led into a dead end – the flak works got no iron, seven new flak
// stood empty. The preview names the works and its input, „Mine ›“ leads to a free tile at the vein, and the build bar
// counts what the works really makes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, DT, spendGold } from './helpers.js';
import { STAY_G } from './bots-glacier.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { applyAction } from '../src/sim/actions.js';
import { step, isOver } from '../src/sim/state.js';
import { forecastRun } from '../src/sim/forecast.js';
import { ammoBalance, starveBalance, rootBalance, balanceLevel, forecastNext } from '../src/sim/supply.js';
import { createSupplyPreview } from '../src/supplypreview.js';
import { EN } from '../src/lang/en.js';
import { airSpot, placementPreview } from '../src/placement.js';

// QA's state: STAY_G to W17, the Kettenplan to the north vein, W18 and W19 played – the build phase before W20.
let s = null;
playBot(STAY_G, { mapId: 'gletscher', rules: 'campaign', spend: true, untilWave: 18, onWave: (st) => { if (st.wave === 17) s = JSON.parse(JSON.stringify(st)); } });
for (const st of chainPlan(s, 'mortar').steps) applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row });
while (!isOver(s) && !(s.phase === 'build' && s.wave === 19)) step(s, DT);
const PRE = JSON.stringify(s);
const FLAK = [[20, 21], [19, 21], [21, 21]]; // under the air route (row 21), in the forefield

function after(builds) {
  const t = JSON.parse(PRE);
  for (const [type, col, row] of builds) assert.ok(applyAction(t, { type: 'build', building: type, col, row }).ok, `${type} ${col},${row}`);
  return t;
}
function playW20(t) {
  const l0 = t.lives;
  while (!isOver(t) && t.wave < 20) step(t, DT);
  while (!isOver(t) && t.phase === 'wave') step(t, DT);
  return l0 - Math.max(0, t.lives);
}
const preview = (f) => createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
  duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined });

test('Gletscher W20: the flak works gets no iron – the preview names it and „Mine ›“ leads to the north vein', () => {
  const pre = JSON.parse(PRE);
  assert.equal(pre.wave, 19);
  const f = forecastRun(pre);
  assert.equal(f.air?.type, 'flyer');
  assert.equal(f.starve?.maker, 'flakworks', JSON.stringify(f.starve));
  assert.equal(f.starve.good, 'iron');
  assert.equal(f.starve.root, 'mine', 'smelters lack ore, the mine is the root');
  const { col, row } = f.starve.spot;
  assert.ok(col >= 19 && col <= 21 && row <= 2, `a free tile at the north vein: ${col},${row}`);
  const out = preview(f)(pre);
  assert.equal(out.cause, 'Flieger brechen durch · Flakwerk braucht Eisen');
  assert.equal(out.go, 'Mine ›');
  assert.equal(out.show, true);
  assert.deepEqual(out.pole, { col, row, tower: 'mine', field: true });
  for (const k of ['{maker} braucht {good}', '{maker} bekommt zu wenig {good}', 'Bauplatz zeigen']) assert.ok(EN.text[k], k);
});

test('Gletscher W20: the old recipe (3 flak) still loses, the mine the preview shows and 3 flak hold', () => {
  const flakOnly = playW20(after(FLAK.map(([c, r]) => ['flak', c, r])));
  assert.ok(flakOnly >= 8, `3 flak without iron: −${flakOnly} ♥`);
  const spot = forecastRun(JSON.parse(PRE)).starve.spot;
  // with the mine alone the iron flows – the preview says „baue Flak“ again
  const mined = after([['mine', spot.col, spot.row]]);
  const f = forecastRun(mined);
  assert.equal(f.starve, null, JSON.stringify(f.starve));
  assert.equal(preview(f)(mined).cause, 'Flieger brechen durch · baue Flak');
  const both = playW20(after([['mine', spot.col, spot.row], ...FLAK.map(([c, r]) => ['flak', c, r])]));
  assert.ok(both <= 2, `mine + 3 flak: −${both} ♥`);
});

test('build bar: „Schrapnell reicht“ only for the flak the works really feeds', () => {
  const pre = JSON.parse(PRE);
  const f = forecastRun(pre);
  const raw = ammoBalance(pre, 'flak', f.needs);
  assert.ok(raw.made >= raw.withNew, `the recipe says enough: ${raw.made} ≥ ${raw.withNew}`);
  const bal = starveBalance({ ...raw, next: forecastNext(f) }, f.starve);
  assert.equal(bal.made, f.starve.made);
  assert.equal(balanceLevel(bal), 'short', 'zu wenig');
  assert.equal(bal.starve, 'Flakwerk bekommt zu wenig Eisen');
  // other ammo is not touched
  const bolts = ammoBalance(pre, 'crossbow', f.needs);
  assert.deepEqual(starveBalance({ ...bolts }, f.starve), { ...bolts });
});

// QA-SOFORT 15.12. (v0.359.0): after „Mine ›“ the mine card said „Granaten: zu wenig · kein Zuwachs: Schmelze fehlt“.
test('mine card under „Mine ›“: Schrapnell, what the works made, what the mine brings', () => {
  const pre = JSON.parse(PRE);
  const f = forecastRun(pre);
  assert.equal(f.starve.root, 'mine');
  assert.ok(f.starve.gain > 0, `one more mine brings ${f.starve.gain} Schrapnell/min`);
  const bal = rootBalance({ ...ammoBalance(pre, 'mine', f.needs, 'flak'), next: forecastNext(f) }, f.starve);
  assert.equal(bal.good, 'flak');
  assert.equal(bal.made, f.starve.made);
  assert.equal(bal.newMade, f.starve.made + f.starve.gain);
  assert.equal(bal.missing, undefined, 'no „kein Zuwachs: Schmelze fehlt“');
  assert.equal(balanceLevel(bal), 'ok', 'the mine closes the gap – as the forecast with the mine shows (no starve)');
  assert.equal(bal.starve, 'Flakwerk bekommt zu wenig Eisen');
  // a tower card is not touched
  const bolts = ammoBalance(pre, 'crossbow', f.needs);
  assert.deepEqual(rootBalance({ ...bolts }, f.starve), { ...bolts });
});

// QA-Spaß 15.12. (v0.359.0): „Zeigen ›“ at „baue Flak“ only moved the map to the middle – no flak chosen, no place.
test('„Flak ›“: the preview leads to the flak, airSpot puts it under the air route, three such flak hold W20', () => {
  const spot = forecastRun(JSON.parse(PRE)).starve.spot;
  const t = after([['mine', spot.col, spot.row]]);
  const out = preview(forecastRun(t))(t);
  assert.equal(out.cause, 'Flieger brechen durch · baue Flak');
  assert.equal(out.go, 'Flak ›');
  assert.equal(out.show, true);
  assert.deepEqual(out.pole, { tower: 'flak', air: true, field: true });
  const spots = [];
  for (let i = 0; i < 3; i++) {
    const at = airSpot(t, 'flak');
    assert.ok(at, `flak ${i + 1} has a tile`);
    spots.push({ ...at, label: placementPreview(t, 'flak', at.col, at.row).label });
    assert.ok(applyAction(t, { type: 'build', building: 'flak', col: at.col, row: at.row }).ok, `${at.col},${at.row}`);
  }
  assert.ok(spots.every((p) => Math.abs(p.row + 0.5 - 21.5) < 1), `on the air route (row 21): ${JSON.stringify(spots)}`);
  // the pinned flak never warns „⚠ Trifft keinen neuen Luftweg“ – a second flak on a covered stretch hits every flyer too
  assert.ok(spots.every((p) => /^Luftweg (\+\d+ Felder?|\+1 Feld|doppelt gedeckt)$/.test(p.label)), JSON.stringify(spots));
  assert.equal(EN.text['Luftweg doppelt gedeckt'], 'Air route covered twice');
  const lost = playW20(t);
  assert.ok(lost <= 2, `mine + 3 flak where „Flak ›“ points: −${lost} ♥ (${JSON.stringify(spots)})`);
});

test('QA-SOFORT 16.12.: after one „Flak ›“ the flyers stay the cause, not the short grenades', () => {
  const spot = forecastRun(JSON.parse(PRE)).starve.spot;
  const t = after([['mine', spot.col, spot.row]]);
  const at = airSpot(t, 'flak');
  assert.ok(applyAction(t, { type: 'build', building: 'flak', col: at.col, row: at.row }).ok);
  const f = forecastRun(t);
  assert.equal(f.demand?.good, 'grenades', 'the mortars run short too');
  assert.ok(f.air && f.air.lives >= f.lives * 0.5, JSON.stringify(f.air));
  const out = preview(f)(t);
  assert.equal(out.cause, 'Flieger brechen durch · baue Flak');
  assert.equal(out.go, 'Flak ›');
  assert.equal(out.detail, 'Granaten fehlen – deine Kette macht zu wenig', 'the grenades stay behind „Details“');
  // a foundry (the grenade advice) does not save W20; a second flak does most of it
  const fs = JSON.parse(JSON.stringify(t));
  const hq = fs.buildings.find((b) => b.type === 'hq');
  const free = [];
  for (let r = hq.row - 4; r <= hq.row + 6; r++) for (let c = hq.col - 6; c <= hq.col + 6; c++) free.push([c, r]);
  assert.ok(free.some(([c, r]) => applyAction(fs, { type: 'build', building: 'foundry', col: c, row: r }).ok), 'a foundry fits');
  assert.ok(playW20(fs) >= 8, 'a foundry still loses most lives');
  const two = airSpot(t, 'flak');
  assert.ok(applyAction(t, { type: 'build', building: 'flak', col: two.col, row: two.row }).ok);
  assert.ok(playW20(t) <= 3, 'two flak hold W20 nearly');
});

test('airSpot: null without an air route or for a ground tower', () => {
  const pre = JSON.parse(PRE);
  assert.equal(airSpot(pre, 'crossbow'), null);
  assert.equal(airSpot({ ...pre, mapId: 'kohlental' }, 'flak'), null);
});

// Balance 16.12.: more flak is always better at W20 – the gold has no second use. The „Flak-Plan“ probe (from 17.12.)
// may name only the full way here (mine + 4 flak), no sham choice between lives now and gold for the finale.
test('Gletscher W20–W22: mine + 4 flak lose no life, mine + 2 flak end with ≤ 14 ♥ (upgrades after)', () => {
  const run = (k) => {
    const t = JSON.parse(PRE);
    const spot = forecastRun(t).starve.spot;
    assert.ok(applyAction(t, { type: 'build', building: 'mine', col: spot.col, row: spot.row }).ok);
    for (let i = 0; i < k; i++) {
      const at = airSpot(t, 'flak');
      assert.ok(at && applyAction(t, { type: 'build', building: 'flak', col: at.col, row: at.row }).ok, `flak ${i + 1}`);
    }
    const lives = {};
    for (let i = 0; !isOver(t) && t.wave <= 22; i++) {
      if (t.wave >= 20 && i % Math.round(1 / DT) === 0) spendGold(t, 0);
      step(t, DT);
      if (t.phase === 'build') lives[t.wave] = t.lives;
    }
    return lives;
  };
  const four = run(4);
  assert.equal(four[20], 16, JSON.stringify(four));
  assert.equal(four[22], 16, JSON.stringify(four));
  const two = run(2);
  assert.ok(two[22] <= 14, JSON.stringify(two));
});

// POLISH (QA 16.12., Gletscher W20 after „Mine ›“: „Schrapnell reicht“ beside „Flakwerk bekommt zu wenig Eisen“ read as
// a contradiction): the mine card says the mine closes the gap and that the shortage is today's.
test('mine card under „Mine ›“: „reicht mit diesem Bau · heute: Flakwerk bekommt zu wenig Eisen“', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/uiparts.js', import.meta.url), 'utf8');
  assert.match(src, /const fixes = !b\.tower && !!b\.starve && madeTo > b\.made && !short && !idle;/);
  assert.match(src, /fixes \? t\('reicht mit diesem Bau'\) : t\('reicht'\)/);
  assert.match(src, /fixes \? t\('heute: \{text\}', \{ text: b\.starve \}\) : b\.starve/);
  const pre = JSON.parse(PRE);
  const f = forecastRun(pre);
  const bal = rootBalance({ ...ammoBalance(pre, 'mine', f.needs, 'flak'), next: forecastNext(f) }, f.starve);
  assert.ok(!bal.tower && bal.starve && bal.newMade > bal.made && bal.need <= bal.newMade, 'this card takes the new words');
});
