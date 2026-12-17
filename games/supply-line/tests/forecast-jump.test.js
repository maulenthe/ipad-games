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
import { readFileSync } from 'node:fs';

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
  // QA-Spaß 17.12. (Nordlager W8, lost with 659 Gold idle): the note names how many upgrades and their price, never
  // which tower (gold-note.test.js) – the player still picks the tower.
  assert.equal(v.note, '1 Ausbau an 1 Turm (25 Gold) – tippe auf einen Turm. Die Prognose rechnet jeden Ausbau nach.');
  assert.equal(goldPlanView(base, { plan, res: { lives: 0, fatal: false } }, false).text, 'Dein Gold kann die Welle halten');
  assert.equal(goldPlanView({ ...base, fatal: true }, { plan, res: { lives: 3, fatal: false } }, false).text, 'Dein Gold kann die Niederlage verhindern');
  // Leicht keeps the plan with the tower to tap.
  assert.equal(goldPlanView(base, { plan, res: { lives: 4, fatal: false } }).id, 1);
});

// POLISH 1 „Was fehlt?“ (QA 03.12., Kohlental W10): preview and defeat name the same cause (sim/breach.js ammoIsCause).
test('Kohlental W10: little dry time – the forecast blames the firepower, like the defeat window', async () => {
  const { forecastAmmoCause, breachReport, ammoIsCause } = await import('../src/sim/breach.js');
  const { step } = await import('../src/sim/state.js');
  const s = playBot(SOLID.slice(0, 16), { rules: 'campaign', difficulty: 'normal', untilWave: 9 });
  const f = forecastRun(s);
  assert.ok(!f.ok && f.lost < 30, `dry ${f.lost} %`);
  assert.equal(forecastAmmoCause(s, f), false, 'the preview says „Türme zu schwach“');
  applyAction(s, { type: 'startWave' });
  for (let n = 0; s.phase === 'wave' && s.lives > 0 && n < 30000; n++) step(s, 1 / 30);
  assert.equal(breachReport(s, f.needs).reason, 'power', 'the defeat says the same');
  assert.equal(ammoIsCause(0.5, 1, 10), true, 'half the fire time dry');
  assert.equal(ammoIsCause(0.9, 4, 10), true, '4 of 10 towers dry');
  assert.equal(ammoIsCause(0.9, 1, 10), false);
  assert.equal(ammoIsCause(0.2, 0, 10), false, 'no dry tower, no supply cause');
});

test('POLISH 5: after a tower upgrade the pop rises over „Stufe II“, not on it', () => {
  const J = CONFIG.forecastJump;
  const p = makeJumpPop(forecastJump({ wave: 3, lives: 5 }, { wave: 3, lives: 3 }), { x: 4.5, y: 6.5, stage: true }, 0);
  assert.equal(p.stage, true);
  // render.js: the stage word centre rises to 0.75 + 0.45 tiles over the tower, its font is 0.36 tiles high.
  const wordTop = 0.75 + 0.45 + 0.36 / 2;
  assert.ok(J.lift + J.stageLift >= wordTop, 'the pop baseline starts above the word');
  assert.equal(makeJumpPop(forecastJump({ wave: 3, lives: 5 }, { wave: 3, lives: 3 }), { x: 1, y: 1 }, 0).stage, false);
});

// QA 07.12. (Salzküste vor W10): an upgrade showed „−2 ♥“, then „+3 ♥“, then „−3 ♥“ – the noise of one simulated wave.
test('noise: a build that only adds never shows a red loss unless the supply gets worse', async () => {
  const { jumpNoise, supplyWorse, quietJump } = await import('../src/forecastjump.js');
  const a = { wave: 10, lives: 8, fatal: false, ok: true };
  const b = { wave: 10, lives: 10, fatal: false, ok: true };
  assert.ok(jumpNoise(a, b), 'more lost lives with the same full supply = noise');
  assert.equal(quietJump(a, b), null, 'nothing measurable: no red pop');
  assert.ok(!jumpNoise(b, a), 'a gain is no noise');
  const dry = { wave: 10, lives: 11, fatal: false, ok: false, lost: 14, ammo: 'bolts' };
  assert.ok(supplyWorse(a, dry));
  assert.ok(!jumpNoise(a, dry), 'empty towers are a real loss');
  const j = forecastJump(a, dry);
  assert.equal(j.text, '−3 ♥');
  assert.match(j.sub, /mehr/, 'the real loss says why');
  assert.ok(!jumpNoise({ ...a, fatal: false }, { ...b, fatal: true }), 'a lost match is never noise');
  const main = ['main.js', 'forecastrun.js'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
  assert.match(main, /fc\.ref = noise \? fc\.base : null/, 'the next change is measured from the better forecast');
});
