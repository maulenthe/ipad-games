// SL-042 (QA 2026-12-03, Kupferschlucht W8–9): with too little ammo the preview said only „Zu wenig Bolzen: …“,
// although more bolts saved no life and more firepower did. Now the trial plays the supply step against a fire step
// (Tesla in waves with shield bearers, else the best upgrade) and the preview names the step that saves more lives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playBot } from './helpers.js';
import { TESLA_K } from './bots-kupfer.js';
import { forecastRun } from '../src/sim/forecast.js';
import { supplyStep } from '../src/netplan.js';
import { duelStep, duelBetter, duelFireSteps, firePrice, trialRun } from '../src/sim/trial.js';
import { fireFirst } from '../src/wavebar.js';
import { tr } from '../src/i18n.js';
import { CONFIG } from '../src/config.js';

// The duel states were measured without ranks and Verbund (CEO 05.12. rollout); this file checks the advice logic.
CONFIG.maps.kupferschlucht.veterans = false;
CONFIG.maps.kupferschlucht.bonds = false;

const OPENING = TESLA_K.slice(0, 9); // 2 sawmills, 2 workshops, 5 crossbows

function kupfer(drop, untilWave) {
  const s = playBot([...OPENING.filter((o, i) => i !== drop), ['crossbow', 22, 6]], { mapId: 'kupferschlucht', rules: 'campaign', untilWave });
  const base = forecastRun(s);
  return { s, base, step: supplyStep(s, base) };
}

test('more bolts save no life, one upgrade does: the preview names the upgrade with its price', () => {
  const { s, base, step } = kupfer(null, 7);
  assert.equal(s.phase, 'build');
  assert.ok(!base.ok && base.lives > 0 && !base.fatal, 'ammo short, the wave costs lives');
  assert.equal(step.kind, 'chain');
  assert.ok(step.fix?.types.length, 'the supply step carries its builds');
  const supply = trialRun(s, 'supply', step.fix);
  const up = trialRun(s, 'upgrade');
  assert.ok(up.lives < supply.lives, `upgrade ${up.lives} ♥ vs. supply ${supply.lives} ♥`);
  assert.equal(duelStep(s, base, step.fix, base.wave), 'upgrade');
  const price = firePrice(s, 'upgrade');
  assert.ok(price.cost > 0 && price.name);
  assert.match(fireFirst('upgrade', price), new RegExp(`^Hilft jetzt am meisten: Ausbau „${price.name}“ \\(Armbrust, ${price.cost} Gold\\)\\. Tippe dazu auf den Turm\\.$`));
});

test('the supply step stays the advice when it saves the lives', () => {
  const { s, base, step } = kupfer(5, 6); // one sawmill: two more save the wave
  assert.ok(!base.ok && base.lives > 0);
  assert.equal(trialRun(s, 'supply', step.fix).lives, 0);
  assert.equal(duelStep(s, base, step.fix, base.wave), null);
});

test('duel rules: Tesla first in waves with shield bearers, a tie keeps the supply step', () => {
  const { s } = kupfer(null, 7);
  assert.deepEqual(duelFireSteps(s, 8), ['tesla', 'upgrade'], 'wave 8 brings shield bearers');
  assert.deepEqual(duelFireSteps(s, 2), ['upgrade']);
  const base = { lives: 10, fatal: false };
  assert.equal(duelBetter(base, { lives: 3, fatal: false }, { lives: 3, fatal: false }), false);
  assert.equal(duelBetter(base, { lives: 8, fatal: false }, { lives: 3, fatal: false }), true);
  assert.equal(duelBetter(base, { lives: 10, fatal: true }, { lives: 9, fatal: false }), true);
  assert.equal(duelBetter(base, null, { lives: 10, fatal: false }), false, 'no better than no build');
  assert.equal(fireFirst('tesla', { type: 'tesla', cost: 100 }), 'Hilft jetzt am meisten: baue eine Tesla-Spule gegen Schilde (100 Gold)');
  assert.equal(tr('en', 'Hilft jetzt am meisten: baue eine Tesla-Spule gegen Schilde ({cost} Gold)', { cost: 100 }),
    'Helps most now: build a tesla coil against shields (100 gold)');
});

test('the preview shows the fire step first and moves the supply step behind „Details“', () => {
  const main = ['main.js', 'supplypreview.js', 'forecastrun.js'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
  assert.match(main, /const hint = f\.ok \? \(waitsOut\(st\) \? [^:]+ : FORECAST_OK_HINT\) : fire \?\? sstep\?\.text \?\? broken \?\? null;/);
  // QA-SOFORT 14.12.: without an advice in front (Normal) the cause stands in front – `front`.
  assert.match(main, /detail: front \? null : fire && !gold \? `\$\{cause\} · \$\{sstep\.text\}` : `\$\{cause\}\$\{step2\}`/); // POLISH 1.1: gold plan first
  assert.match(main, /if \(!fc\.job\) updateDuel\(/);
});
