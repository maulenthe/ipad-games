// QA SOFORT 12.12. (Nordlager): „eine frühe Doppelschicht ist keine Falle ohne Hinweis“ – faster works also empty a
// finite field faster. The research card shows it before the tap (techdelta.js shiftDelta).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { techDelta } from '../src/techdelta.js';
import { tr } from '../src/i18n.js';
import { playBot } from './helpers.js';
import { MAIN_A } from './bots-ausg.js';

test('Doppelschicht shows its cost on finite fields: the field that runs dry first, before → after', () => {
  const s = playBot(MAIN_A, { mapId: 'ausgeschoepft', rules: 'campaign', retire: true, cap: { sawmill: 4 }, spend: 'surplus', untilWave: 4 });
  assert.ok(!s.tech.doubleShift);
  const rows = techDelta(s, 'doubleShift');
  assert.equal(rows[0].label, 'Takt Werkstatt');
  const field = rows.find((r) => /-Feld leer in$/.test(r.label));
  assert.ok(field, rows.map((r) => r.label).join(', '));
  const n = (x) => +x.match(/\d+/)[0];
  assert.ok(n(field.after) < n(field.before), `${field.before} → ${field.after}`);
  assert.equal(tr('en', '{good}-Feld leer in', { good: 'Wood' }), 'Wood field empty in');
  assert.equal(tr('en', '~{w} Wellen', { w: 5 }), '~5 waves');
  assert.equal(tr('en', '~1 Welle'), '~1 wave');
  // fields that never run dry (Kohlental): only the cycle
  assert.deepEqual(techDelta(createState(1, 'kohlental', 'normal', 'campaign'), 'doubleShift').map((r) => r.label), ['Takt Werkstatt']);
});
