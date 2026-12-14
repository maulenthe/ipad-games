// QA 07.12. (Kohlental Normal W14 Boss): the preview said „+2 Sägewerke, +1 Werkstatt“, the player built them, the
// forecast stayed „Niederlage“ and the defeat named „Netz zu langsam“. Now the trial decides: a production step that
// saves no life gives way to the next step, and the defeat window names that same step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, SOLID } from './helpers.js';
import { forecastRun } from '../src/sim/forecast.js';
import { trialRun, trialBetter } from '../src/sim/trial.js';
import { supplyStep, breachSlow } from '../src/netplan.js';

const s = playBot(SOLID, { rules: 'campaign', difficulty: 'normal', untilWave: 13 });
const f = forecastRun(s);

test('Kohlental W14: more sawmills save no life, the step without production is another one', () => {
  assert.ok(f.fatal, 'the boss wave is lost with this network');
  const st = supplyStep(s, f);
  assert.equal(st.kind, 'chain');
  assert.ok(!trialBetter(f, trialRun(s, 'supply', st.fix)), 'the factories of the advice change nothing');
  const next = supplyStep(s, f, { chain: false });
  assert.ok(next && next.kind !== 'chain', `next step: ${next?.kind}`);
});

test('breachSlow: the defeat names the step of the preview, not the factories', () => {
  const hq = s.buildings.find((b) => b.type === 'hq');
  const report = { reason: 'ammo', good: 'bolts', title: 'Durchbruch: Bolzen fehlen', text: 'x', head: '9 von 23 Türmen waren in Welle 14 zeitweise leer.', fix: { types: ['sawmill'], counts: [2], cost: 60 } };
  const node = breachSlow(s, report, { kind: 'node', node: hq, text: 'HQ liefert zu langsam' });
  assert.equal(node.title, 'Durchbruch: Bolzen fehlen', 'POLISH (QA 12.12.): the cause of the preview');
  assert.match(node.text, /liefert zu langsam/);
  assert.equal(node.node, hq.id);
  assert.equal(node.fix, undefined, 'no gold line for the factories');
  assert.match(node.text, /^9 von 23 Türmen .* HQ/);
  const depot = breachSlow(s, report, { kind: 'depot', text: '+1 Depot nahe den Türmen' });
  assert.equal(depot.title, 'Durchbruch: Bolzen fehlen');
  assert.match(depot.text, /\+1 Depot nahe den Türmen\.$/);
  // weak towers, other reports and a defeat without a fix stay as they are
  assert.equal(breachSlow(s, report, { kind: 'power', text: 'Türme zu schwach' }), report);
  const power = { reason: 'power', title: 'Durchbruch: Türme zu schwach' };
  assert.equal(breachSlow(s, power, { kind: 'depot', text: 'x' }), power);
  const link = { reason: 'ammo', head: 'h' };
  assert.equal(breachSlow(s, link, { kind: 'depot', text: 'x' }), link);
});
