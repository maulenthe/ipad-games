// ART I1 „Werkhalle“ and I2 „Kettenfarbe“ (Art 05.12.): every processing hall carries the colour of the chains it
// serves on its saw-tooth roof, towers a chain dot. Only chains the map offers count; at most 3 parts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { chainsOf, toothChains, HALLS, CHAIN_OF_TOWER, TOWER_OF_CHAIN, stripCss, HALL_SPOTS } from '../src/hallview.js';

function lab(hex) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const dE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

test('Jede Kettenfarbe hat ΔE ≥ 20 zu jeder anderen und zu Messing', () => {
  const list = Object.entries(THEME.chain);
  assert.equal(list.length, 7); // A–F and G (powder, 20.12.)
  for (let i = 0; i < list.length; i++) {
    assert.ok(dE(list[i][1], THEME.brass) >= 20, `${list[i][0]}–Messing ${dE(list[i][1], THEME.brass).toFixed(1)}`);
    for (let j = i + 1; j < list.length; j++) {
      assert.ok(dE(list[i][1], list[j][1]) >= 20, `${list[i][0]}–${list[j][0]} ${dE(list[i][1], list[j][1]).toFixed(1)}`);
    }
  }
});

test('Jeder Turm hat einen Kettenbuchstaben, jede Halle mindestens eine Kette', () => {
  for (const tower of Object.keys(CHAIN_OF_TOWER)) assert.ok(CONFIG.buildings[tower]?.tower?.ammo, tower);
  for (const [l, tower] of Object.entries(TOWER_OF_CHAIN)) assert.equal(CHAIN_OF_TOWER[tower], l);
  for (const type of HALLS) {
    assert.ok(CONFIG.buildings[type].recipe, type);
    assert.ok(chainsOf(null, type).length >= 1, type);
  }
});

test('Ketten folgen den Gütern bis zum Turm', () => {
  assert.deepEqual(chainsOf(null, 'boltshop'), ['A']);
  assert.deepEqual(chainsOf(null, 'sawmill'), ['A', 'G'], 'wood feeds bolts and powder');
  assert.deepEqual(chainsOf(null, 'smelter'), ['B', 'F']);
  assert.deepEqual(chainsOf(null, 'refinery'), ['C']);
  assert.deepEqual(chainsOf(null, 'winder'), ['D']);
  assert.deepEqual(chainsOf(null, 'acidworks'), ['E']);
  assert.deepEqual(chainsOf(null, 'flakworks'), ['F']);
  assert.equal(chainsOf(null, 'colliery').length, 3, 'höchstens 3 Teile');
  assert.deepEqual(chainsOf(null, 'depot'), [], 'Netz-Knoten tragen keine Kettenfarbe');
  assert.deepEqual(chainsOf(null, 'hq'), []);
});

test('Es zählen nur Ketten, die die Karte anbietet', () => {
  assert.deepEqual(chainsOf('kohlental', 'smelter'), ['B'], 'Kapitel I: keine Flak');
  assert.deepEqual(chainsOf('polarnacht', 'smelter'), ['B', 'F']);
  assert.ok(!chainsOf('kohlental', 'colliery').includes('E'), 'Kohlental: keine Säure');
  assert.ok(chainsOf('salzkueste', 'saline').includes('E'));
  assert.ok(!chainsOf('salzkueste', 'colliery').includes('E'), '08.12.: acid needs no coal');
});

test('Sheddach: eine Kette füllt alle Zähne, zwei teilen 2 + 1, drei je einen', () => {
  assert.deepEqual(toothChains(['A']), ['A', 'A', 'A']);
  assert.deepEqual(toothChains(['B', 'F']), ['B', 'B', 'F']);
  assert.deepEqual(toothChains(['B', 'D', 'E']), ['B', 'D', 'E']);
  assert.deepEqual(toothChains([]), [null, null, null]);
});

test('Werkhalle: höchstens 0,76 hoch, Kettenfarbe höchstens 15 % der Fläche', () => {
  const H = THEME.role.hall;
  assert.ok(H.h + H.tooth <= 0.76 + 1e-9);
  assert.ok(Math.abs(H.w - 3 * 0.28) < 1e-9, '3 Zähne je 0,28');
  const teeth = 3 * (H.w / 3) * H.tooth / 2;
  assert.ok(teeth / (H.w * (H.h + H.tooth)) <= 0.15);
  assert.ok(H.feature <= 0.34);
  assert.ok(HALL_SPOTS.smoke[1] >= 1 - 0.76 - 1e-9, 'Rauch kommt aus dem Schornstein, nicht darüber');
  assert.ok(H.idleA < H.chainA, 'eine ruhende Fabrik zeigt ihre Farbe matt');
});

test('Bauleiste: Strich in Kettenfarbe, geteilt in gleiche Teile', () => {
  assert.equal(stripCss([]), '');
  assert.equal(stripCss(['A']), 'var(--chain-a)');
  assert.equal(stripCss(['B', 'F']), 'linear-gradient(90deg, var(--chain-b) 0.0% 50.0%, var(--chain-f) 50.0% 100.0%)');
});

test('Rohstoff-Platte: Biom-Boden + 8 L*, Band in Kettenfarbe', async () => {
  const { liftL, rawKind, chainsOf: ch } = await import('../src/hallview.js');
  for (const [name, b] of Object.entries(THEME.biomes)) {
    const L0 = lab(b.ground)[0];
    const L1 = lab(liftL(b.ground, THEME.role.raw.lift))[0];
    assert.ok(Math.abs(L1 - L0 - 8) < 1, `${name}: ${L0.toFixed(1)} → ${L1.toFixed(1)}`);
  }
  for (const t of ['sawmill', 'mine', 'colliery', 'pump', 'saline', 'gaswell', 'coppermine']) {
    assert.ok(rawKind(t), t);
    assert.ok(ch(null, t).length >= 1, t);
  }
  assert.ok(!rawKind('boltshop') && !rawKind('depot'));
  assert.deepEqual(ch('polarnacht', 'gaswell'), ['F']);
});
