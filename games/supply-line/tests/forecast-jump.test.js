// Ernte 07.12. (CEO-Review: „Die Vorschau nimmt dem Spieler die Entscheidung ab“): the player builds, the forecast
// answers with the change in lives („+5 ♥ · Welle hält“). On Normal the gold chip names only what the gold can do.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, SOLID } from './helpers.js';
import { forecastRun } from '../src/sim/forecast.js';
import { goldPlanBest } from '../src/sim/trial.js';
import { applyAction } from '../src/sim/actions.js';
import { goldPlanView } from '../src/wavebar.js';
import { forecastJump, makeJumpPop, jumpBadgeOn } from '../src/forecastjump.js';
import { CONFIG } from '../src/config.js';

test('jump: lives saved, lost, the wave holds, the match is saved; no change no jump', () => {
  assert.deepEqual(forecastJump({ wave: 9, lives: 8, fatal: false }, { wave: 9, lives: 3, fatal: false }),
    { saved: 5, text: '+5 ♥', sub: null, level: 'up' });
  assert.deepEqual(forecastJump({ wave: 9, lives: 3, fatal: false }, { wave: 9, lives: 0, fatal: false }),
    { saved: 3, text: '+3 ♥', sub: 'Welle hält', level: 'up' });
  assert.deepEqual(forecastJump({ wave: 9, lives: 2, fatal: false }, { wave: 9, lives: 6, fatal: false }),
    { saved: -4, text: '−4 ♥', sub: null, level: 'down' });
  assert.equal(forecastJump({ wave: 9, lives: 20, fatal: true }, { wave: 9, lives: 12, fatal: false }).sub, 'Partie gerettet');
  assert.equal(forecastJump({ wave: 9, lives: 4, fatal: false }, { wave: 9, lives: 4, fatal: false }), null);
  assert.equal(forecastJump({ wave: 9, lives: 4 }, { wave: 10, lives: 0 }), null, 'another wave is no answer to the build');
  assert.equal(forecastJump(null, { wave: 9, lives: 0 }), null);
});

test('pop: at the building, the badge for badgeSeconds', () => {
  const p = makeJumpPop(forecastJump({ wave: 3, lives: 5 }, { wave: 3, lives: 1 }), { x: 4.5, y: 6.5 }, 100);
  assert.equal(p.x, 4.5);
  assert.equal(p.text, '+4 ♥');
  assert.ok(jumpBadgeOn(p, 100 + CONFIG.forecastJump.badgeSeconds - 0.1));
  assert.ok(!jumpBadgeOn(p, 100 + CONFIG.forecastJump.badgeSeconds));
  assert.equal(makeJumpPop(null, null, 0), null);
});

test('Kohlental W10: an upgrade of the player changes the forecast – the jump says how much', () => {
  const s = playBot(SOLID.slice(0, 16), { rules: 'campaign', difficulty: 'normal', untilWave: 9 });
  const before = forecastRun(s);
  assert.ok(before.lives > 0, 'the wall costs lives');
  const g = goldPlanBest(s);
  for (const up of g.plan.ups) assert.ok(applyAction(s, { type: 'upgradeTower', id: up.id, path: up.path }).ok);
  const after = forecastRun(s);
  const j = forecastJump(before, after);
  assert.ok(j && j.level === 'up' && j.saved > 0, `jump ${j?.text}`);
});

test('gold chip on Normal: what the gold can do, no plan and no tower', () => {
  const base = { lives: 10, fatal: false, wave: 10 };
  const plan = { ups: [{ id: 1, path: 0 }], cost: 25, towers: 1 };
  const v = goldPlanView(base, { plan, res: { lives: 4, fatal: false } }, false);
  assert.equal(v.id, null);
  assert.equal(v.text, 'Dein Gold kann 6 ♥ retten');
  assert.doesNotMatch(v.note, /Ausbau|Turm\b/, 'no build step on Normal');
  assert.equal(goldPlanView(base, { plan, res: { lives: 0, fatal: false } }, false).text, 'Dein Gold kann die Welle halten');
  assert.equal(goldPlanView({ ...base, fatal: true }, { plan, res: { lives: 3, fatal: false } }, false).text, 'Dein Gold kann die Niederlage verhindern');
  // Leicht keeps the plan with the tower to tap.
  assert.equal(goldPlanView(base, { plan, res: { lives: 4, fatal: false } }).id, 1);
});
