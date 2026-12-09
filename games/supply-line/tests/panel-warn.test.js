// Art 2026-11-30: a warning in the tower panel only means the selected tower. QA 2026-11-30: clear loss line, one tower name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { warnMeans } from '../src/hints.js';
import { CONFIG } from '../src/config.js';

const dry = { kind: 'warn', id: 'dry:crossbow', text: 'Eine Armbrust hat keine Bolzen.', focus: 7 };

test('a dry warning means only an empty tower of its type', () => {
  assert.equal(warnMeans(dry, { id: 7, type: 'crossbow', status: 'noAmmo' }), true);
  assert.equal(warnMeans(dry, { id: 8, type: 'crossbow', status: 'ok' }), false); // 8 / 20 Bolzen, „Feuerbereit“
  assert.equal(warnMeans({ ...dry, id: 'dry:crossbow:net' }, { id: 9, type: 'crossbow', status: 'noAmmo' }), true);
  assert.equal(warnMeans(dry, { id: 10, type: 'mortar', status: 'noAmmo' }), false);
});

test('a front warning means only the dry towers of the breach', () => {
  const w = { kind: 'danger', id: 'front:crossbow', focus: 3 };
  assert.equal(warnMeans(w, { id: 3, type: 'crossbow', status: 'noAmmo' }, { towers: [3, 4] }), true);
  assert.equal(warnMeans(w, { id: 5, type: 'crossbow', status: 'noAmmo' }, { towers: [3, 4] }), false);
  assert.equal(warnMeans(null, { id: 3 }), false);
});

test('UX-Pass U3: the panel shows no warning box, only „Ursache zeigen ›“; the front line keeps „Zeigen“', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/infomodel.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /warnMeans/);
  assert.match(main, /show: tower \? showsCause\(b\)( \|\| feed\?\.kind === 'radio')? : false/); // QA 04.12.: radio hole too
  assert.match(ui, /t\('Ursache zeigen ›'\)/);
  assert.match(ui, /'Zeigen ›'/);
});

test('the loss line says who cost the lives; the crossbow has one name', () => {
  assert.equal(CONFIG.stats.tips.leak.replace('{name}', 'Läufer').replace('{n}', '20').replace('{of}', '20').replace(' {counter}', ''),
    'Du hast 20 von 20 Leben durch Läufer verloren.');
  assert.equal(CONFIG.buildings.crossbow.name, CONFIG.buildings.crossbow.short);
});
