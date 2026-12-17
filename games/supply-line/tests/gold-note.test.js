// QA-Spaß 17.12. (Nordlager, new match on Normal, only the buttons of the preview): from W5 the preview said „Dein Gold
// kann die Welle halten · Baue aus oder baue neu“ with no button. The player lost W8 with 659 Gold idle, while one
// crossbow upgrade for 20 Gold held W6. On Normal the note of a plan of upgrades now names how many, the price and the
// tower type – not which tower (Ernte 07.12.: the gold names what it can, not where).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot } from './helpers.js';
import { forecastRun } from '../src/sim/forecast.js';
import { goldPlanBest } from '../src/sim/trial.js';
import { goldPlanView } from '../src/wavebar.js';
import { tr } from '../src/i18n.js';

// the network of the button player before W6 (tests/first-steps-try.mjs nordlager): chain + 2 crossbows, flak chain
const NORD = [['boltshop', 10, 10], ['sawmill', 8, 13], ['crossbow', 7, 10], ['crossbow', 13, 11],
  ['flakworks', 29, 9], ['gaswell', 29, 13], ['smelter', 30, 9], ['mine', 28, 13], ['colliery', 31, 13], ['flak', 27, 9]];

test('Nordlager: the crossbows without upgrades lose lives, a few upgrades hold – the note names them', () => {
  const s = playBot(NORD, { mapId: 'nordlager', rules: 'campaign', untilWave: 5 });
  assert.equal(s.phase, 'build');
  const base = forecastRun(s);
  assert.ok(base.lives > 0, `without upgrades W${s.wave + 1} costs lives (${base.lives} ♥)`);
  const g = goldPlanBest(s);
  assert.ok(g && !g.res.fatal && g.res.lives < base.lives, `plan ${g?.res.lives} ♥ vs. ${base.lives} ♥`);
  assert.equal(g.plan.builds.length, 0, 'upgrades alone');
  const v = goldPlanView(base, g, false);
  assert.equal(v.id, null, 'Normal shows no tower');
  assert.match(v.note, /^Armbrust: (1 Ausbau|\d+ Ausbauten) \(\d+ Gold\) – tippe auf einen Turm\. /);
  assert.equal(tr('en', '{tower}: {ups} ({gold}) – tippe auf einen Turm. Die Prognose rechnet jeden Ausbau nach.', { tower: 'Crossbow', ups: '1 upgrade', gold: '20 gold' }),
    'Crossbow: 1 upgrade (20 gold) – tap a tower. The forecast checks every upgrade.');
});

test('a plan over two tower types names the towers, not a type', () => {
  const plan = { ups: [{ id: 1, path: 0 }, { id: 2, path: 1 }], cost: 60, towers: 2,
    s: { buildings: [{ id: 1, type: 'crossbow' }, { id: 2, type: 'mortar' }] } };
  const v = goldPlanView({ lives: 6, fatal: false }, { plan, res: { lives: 0, fatal: false } }, false);
  assert.equal(v.note, '2 Ausbauten an 2 Türmen (60 Gold) – tippe auf einen Turm. Die Prognose rechnet jeden Ausbau nach.');
});
