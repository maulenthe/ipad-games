// QA 14.12. (Frostsee W18, v0.338.0): with ★ at the flak works the foundry got no iron and W18 fell (19 → 0 ♥).
// The warning asked for „Zeche + Schmelze + Gießerei“ (all three stood) and the defeat for „+5 Sägewerke“.
// Both now name the ★ at the foundry – a ★ there holds W18 without loss.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { dryStep, breachStep } from '../src/netplan.js';
import { breachReport } from '../src/sim/breach.js';
import { playBot, steerIron } from './helpers.js';
import { FLAK_F } from './bots-frost.js';

function w18(want) {
  const s = playBot(FLAK_F, { mapId: 'frostsee', rules: 'campaign', spend: true, grow: false, untilWave: 17 });
  steerIron(s, want);
  applyAction(s, { type: 'startWave' });
  const dt = 1 / CONFIG.sim.tickRate;
  const steps = [];
  for (let i = 0; i < 400 * CONFIG.sim.tickRate && s.phase === 'wave'; i++) {
    step(s, dt);
    if (i % CONFIG.sim.tickRate) continue;
    const dry = s.buildings.filter((b) => b.type === 'mortar' && b.status === 'noAmmo').map((b) => b.id);
    if (dry.length) steps.push(dryStep(s, 'mortar', dry));
  }
  return { s, steps };
}

test('Frostsee W18 mit ★ am Flakwerk: Warnung und Endfenster nennen den ★ an der Gießerei', () => {
  const { s, steps } = w18('flakworks');
  assert.equal(s.phase, 'lost');
  const st = steps.find((x) => x?.kind === 'steer');
  assert.ok(st, 'die Warnung nennt den Vorrang');
  assert.equal(st.act, '★ Vorrang an die Gießerei');
  assert.ok(st.act.length <= 32);
  assert.equal(s.buildings.find((b) => b.id === st.maker)?.type, 'foundry', 'ein Tipp öffnet die Gießerei');
  assert.ok(!steps.some((x) => /Zeche|Gießerei \+|Sägewerk/.test(x?.act ?? '')), 'kein Neubau einer stehenden Kette');
  const r = breachStep(s, breachReport(s));
  assert.equal(r.steer?.maker, 'foundry', r.text);
  assert.match(r.text, /Gießerei an und gib ihr ★ Vorrang/);
  assert.doesNotMatch(r.text, /Sägewerk/);
});

test('Frostsee W18 mit ★ an der Gießerei: die Welle hält', () => {
  const { s } = w18('foundry');
  assert.equal(s.phase, 'build');
  assert.equal(s.wave, 18);
});
