// Clean-Pass (QA 2026-12-03, Kupferschlucht W9): firepower and range defeats name gold and step once, in the box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeIdle, endTips, idleStep } from '../src/sim/stats.js';
import { CONFIG } from '../src/config.js';

const power = { reason: 'power', cause: 'Deine Türme hatten Munition und erreichen den Pfad. Die Gegner hielten aber zu viel aus.',
  act: 'Baue Türme aus oder baue mehr Türme.', fixed: false, text: 'x' };

test('firepower: one line in the box, no own gold line', () => {
  const m = mergeIdle(power, { gold: 227, towers: 4, limited: false });
  assert.equal(m.idle, null);
  assert.equal(m.text, `${power.cause} Baue 4 Armbrüste direkt am Pfad oder baue Türme aus – du hattest 227 Gold übrig.`);
  assert.equal((m.text.match(/227/g) ?? []).length, 1);
  assert.match(mergeIdle(power, { gold: 80, towers: 1, limited: false }).text, /Baue eine Armbrust direkt/);
  assert.match(mergeIdle(power, { gold: 300, towers: 2, limited: true }).text, /2 Armbrüste bis zur Grenze am Pfad und baue Türme aus/);
  // At the challenge limit the act of the reason stays.
  assert.match(mergeIdle({ ...power, fixed: true, act: 'Die Grenze der Herausforderung ist erreicht: Baue deine Türme aus.' }, { gold: 300, towers: 0, limited: true }).text,
    /Grenze der Herausforderung ist erreicht: Baue deine Türme aus – du hattest 300 Gold übrig\.$/);
  // Without free gold the reason text stays as it is.
  assert.deepEqual(mergeIdle(power, null), { text: 'x', idle: null });
});

test('range: the crossbows go to the red stretch, behind a depot when it lies outside the network', () => {
  const range = { reason: 'range', cause: 'Auf der roten Strecke schießt kein Turm.', act: 'Baue dort Türme.', fixed: false, offNet: false };
  assert.equal(idleStep(range, { gold: 200, towers: 3 }), 'Baue dort 3 Armbrüste');
  assert.equal(idleStep({ ...range, offNet: true }, { gold: 200, towers: 2, depot: true }), 'Baue zuerst ein Depot zur roten Strecke, dann 2 Armbrüste dort');
});

test('the generic counter tip does not repeat the box', () => {
  const runner = CONFIG.stats.counters.runner[0].text;
  const m = { tip: `Du hast 6 von 20 Leben durch Läufer verloren. ${runner}`, tip2: null, tipKind: 'leak' };
  assert.deepEqual(endTips(m, power), []);
  const flyer = { ...m, tip: 'Du hast 6 von 20 Leben durch Flieger verloren. Baue Mörser.' };
  assert.equal(endTips(flyer, power).length, 1, 'a specific counter stays');
});
