// POLISH 1.1 (CEO 03.12., „Welle 10 auf Kohlental ist eine Wand“): the SOLID bot reaches wave 10 with 11 crossbows,
// no upgrade and 274 Gold idle – the forecast says „Niederlage“. The same gold in upgrades holds the wave. The preview
// now plays the wave with the idle gold spent on upgrades (sim/trial.js goldPlan) and shows that forecast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, SOLID } from './helpers.js';
import { forecastRun } from '../src/sim/forecast.js';
import { goldPlanState, goldPlanBest, goldPlanBetter, goldPlanRun, goldPlanTrim, goldPlanTrimNext, goldPlanTrimTake } from '../src/sim/trial.js';
import { CONFIG } from '../src/config.js';
import { goldPlanView } from '../src/wavebar.js';
import { tr } from '../src/i18n.js';
import { breachGold } from '../src/netplan.js';
import { EN } from '../src/lang/en.js';

const wall = (cut, difficulty = 'normal') => playBot(SOLID.slice(0, cut), { rules: 'campaign', difficulty, untilWave: 9 });

test('Kohlental W10 wall: idle gold as upgrades turns a lost match into a held wave', () => {
  const s = wall(16);
  assert.equal(s.phase, 'build');
  const base = forecastRun(s);
  assert.ok(base.fatal, 'without upgrades the forecast says defeat');
  const g = goldPlanBest(s);
  assert.ok(g && !g.res.fatal && g.res.lives < base.lives, `plan ${g?.res.lives} ♥ vs. ${base.lives} ♥`);
  assert.ok(g.plan.cost <= Math.floor(s.gold), 'the plan spends only the real gold');
  const v = goldPlanView(base, g);
  assert.equal(v.text, g.res.lives === 0 ? 'Dein Gold hält die Welle' : 'Dein Gold verhindert die Niederlage');
  assert.ok(s.buildings.some((b) => b.id === v.id && b.type === 'crossbow'), 'the tap goes to a tower of the plan');
  assert.match(v.note, /^\d+ Ausbauten an \d+ Türmen \([\d.]+ Gold\) · dann /);
});

test('the gold plan is a copy: the real state keeps its gold and towers', () => {
  const s = wall(20);
  const gold = s.gold;
  const ups = JSON.stringify(s.buildings.map((b) => b.ups ?? null));
  const p = goldPlanState(s, 'spread');
  assert.ok(p.ups.length > 1 && p.towers > 1, 'spread puts the gold on several towers');
  assert.equal(s.gold, gold);
  assert.equal(JSON.stringify(s.buildings.map((b) => b.ups ?? null)), ups);
});

test('no idle gold, no plan; a plan that saves too little stays hidden', () => {
  const s = wall(16);
  s.gold = 5;
  assert.equal(goldPlanState(s), null);
  const base = { lives: 10, fatal: false, wave: 10 };
  const plan = { ups: [{ id: 1, path: 0 }], cost: 25, towers: 1 };
  assert.equal(goldPlanView(base, { plan, res: { lives: 8, fatal: false } }), null, '2 of 10 ♥ is below minSaved');
  assert.equal(goldPlanView(base, { plan, res: { lives: 3, fatal: true } }), null, 'a plan that still loses is no advice');
  assert.deepEqual(goldPlanView(base, { plan, res: { lives: 4, fatal: false } }),
    { id: 1, text: 'Dein Gold rettet 6 ♥', note: '1 Ausbau an 1 Turm (25 Gold) · dann −4 ♥' });
  assert.equal(goldPlanView({ lives: 0 }, { plan, res: { lives: 0 } }), null, 'no loss, no plan');
});

test('better plan: held beats lost, then fewer lives', () => {
  const a = { res: { lives: 2, fatal: true } };
  const b = { res: { lives: 9, fatal: false } };
  assert.equal(goldPlanBetter(a, b), true);
  assert.equal(goldPlanBetter(b, a), false);
  assert.equal(goldPlanBetter(null, b), true);
  assert.equal(goldPlanBetter(b, { res: { lives: 4, fatal: false } }), true);
  assert.equal(goldPlanBetter(b, null), false);
});

test('English: the gold plan texts', () => {
  assert.equal(tr('en', 'Dein Gold hält die Welle'), 'Your gold holds the wave');
  assert.equal(tr('en', '{n} Ausbauten', { n: 8 }), '8 upgrades');
  assert.equal(tr('en', 'an {n} Türmen', { n: 3 }), 'on 3 towers');
  assert.equal(tr('en', 'Turm ›'), 'Tower ›');
});

test('the defeat window names the same gold plan as the preview (power and ammo, not range)', () => {
  const gold = { note: '16 Ausbauten an 4 Türmen (520 Gold) · dann ohne Verlust' };
  const power = { reason: 'power', cause: 'Die Gegner hielten zu viel aus.', text: 'x' };
  assert.equal(breachGold(power, gold).text, 'Die Gegner hielten zu viel aus. Dein Gold hätte die Welle gehalten: 16 Ausbauten an 4 Türmen (520 Gold) · dann ohne Verlust.');
  const ammo = { reason: 'ammo', head: '3 von 9 Türmen waren in Welle 10 zeitweise leer.', text: 'y' };
  // QA-SOFORT 15.12. (Vorposten): after a lack of ammo the plan says it holds with the same ammo (no contradiction)
  assert.match(breachGold(ammo, gold).text, /^3 von 9 Türmen .* Mit deinem Gold hätten stärkere Türme die Welle auch mit dieser Munition gehalten: 16 Ausbauten/);
  assert.ok(EN.text['Mit deinem Gold hätten stärkere Türme die Welle auch mit dieser Munition gehalten: {note}.']);
  const range = { reason: 'range', cause: 'c', text: 'z' };
  assert.equal(breachGold(range, gold), range);
  assert.equal(breachGold(power, null), power);
  assert.equal(tr('en', 'Dein Gold hätte die Welle gehalten: {note}.', { note: 'n' }), 'Your gold would have held the wave: n.');
});

// QA 17.12. (Kohlental W5: „8 Ausbauten (260 Gold)“, after 4 the forecast said „✓ hält“): the plan stops where it holds.
test('the gold plan names the smallest plan that does as well as spending all the gold', () => {
  const s = wall(16);
  let full = null;
  for (const m of CONFIG.goldPlan.modes) { const g = goldPlanRun(s, m); if (goldPlanBetter(full, g)) full = g; }
  const g = goldPlanBest(s);
  assert.ok(!g.res.fatal && g.res.lives <= full.res.lives, `trimmed ${g.res.lives} ♥ vs. full ${full.res.lives} ♥`);
  assert.ok(g.plan.ups.length < full.plan.ups.length && g.plan.cost < full.plan.cost,
    `${g.plan.ups.length} ups (${g.plan.cost} Gold) vs. ${full.plan.ups.length} (${full.plan.cost} Gold)`);
  const less = goldPlanRun(s, g.plan.mode, null, g.plan.ups.length - 1);
  assert.ok(goldPlanBetter(less, g), 'one upgrade less does worse');
  assert.deepEqual(g.plan.ups, full.plan.ups.slice(0, g.plan.ups.length), 'the first upgrades of the same plan');
});

test('trim search: halves the upgrades and keeps the smallest plan that does as well', () => {
  const g = (n, lives, fatal = false) => ({ plan: { mode: 'focus', ups: Array(n).fill({ id: 1, path: 0 }), builds: [] }, res: { lives, fatal } });
  const t = goldPlanTrim(g(8, 0));
  const tried = [];
  for (let n = goldPlanTrimNext(t); n != null; n = goldPlanTrimNext(t)) { tried.push(n); goldPlanTrimTake(t, n, g(n, n >= 3 ? 0 : 4)); }
  assert.deepEqual(tried, [4, 2, 3]);
  assert.equal(t.g.plan.ups.length, 3);
  assert.equal(goldPlanTrim(g(1, 0)), null, 'one upgrade: nothing to trim');
  assert.equal(goldPlanTrim(null), null);
  const b = goldPlanTrim({ plan: { mode: 3, ups: [{ id: 1, path: 0 }], builds: ['crossbow'] }, res: { lives: 0, fatal: false } });
  assert.equal(goldPlanTrimNext(b), 0, 'a plan that builds may drop all upgrades');
});
