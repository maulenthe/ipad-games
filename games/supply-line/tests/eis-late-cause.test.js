// QA-SOFORT 14.12. (Eisgang W23–W26, v0.347.0): one cause, one lever. The preview blames the ammo when full ammo saves
// the lives, names the good, the finale gives way to the wave line when it breaks in the next wave, the defeat names the
// good the preview named, a flak spot covers the flyers' way, and from the QA state the saved gold holds wave 26.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { forecastAmmoCause, breachReport } from '../src/sim/breach.js';
import { livesCause, finaleView } from '../src/wavebar.js';
import { trialSpot, trialState, goldPlanState } from '../src/sim/trial.js';
import { ammoBalance } from '../src/sim/supply.js';
import { getMap } from '../src/sim/map.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';
import { playBot, run, DT } from './helpers.js';
import { BRIDGE_E } from './bots-eis.js';

test('preview: full ammo saves the lives → the ammo is the cause, even with a small dry share', () => {
  const st = { buildings: [] };
  const f = { ok: false, lives: 12, fullLives: 0, lost: 18, list: [], waveTime: 100 };
  assert.equal(forecastAmmoCause(st, f), true);
  assert.equal(forecastAmmoCause(st, { ...f, fullLives: 11 }), false, 'full ammo saves 1 of 12 ♥: towers too weak');
  assert.ok(CONFIG.breach.fullSaves > 0 && CONFIG.breach.fullSaves <= 1);
});

test('preview: the cause line names the missing good, not only the dry share', () => {
  const f = { ok: false, lives: 12, lost: 18, demand: { good: 'bolts', need: 906, made: 300 } };
  assert.match(livesCause(f, undefined), /^Bolzen fehlen – deine Kette macht zu wenig$/);
  assert.match(livesCause({ ...f, demand: { good: 'bolts', need: 200, made: 300 } }, undefined), /zu langsam/);
  assert.match(livesCause({ ok: false, lives: 3, lost: 18 }, undefined), /18 % der Zeit leer/);
});

test('finale: breaks in the next wave → no chip, the wave line speaks alone', () => {
  const base = { won: false, wave: 26, lives: 15, empty: { type: 'crossbow' } };
  assert.equal(finaleView({ at: 25, wave: 27, base, full: null, plan: null, supply: null }), null);
  assert.ok(finaleView({ at: 23, wave: 27, base, full: null, plan: null, supply: null }), 'three waves ahead: the chip stays');
  assert.ok(CONFIG.finale.maps.includes('eisgang'));
});

test('a flak spot covers the flyers’ way, not the road', () => {
  const s = playBot(BRIDGE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, seed: 1, untilWave: 21 });
  const spot = trialSpot(s, 'flak');
  assert.ok(spot);
  const map = getMap('eisgang');
  const r = CONFIG.buildings.flak.tower.range;
  const near = map.air.pts.some(([x, y], i) => {
    const [x2, y2] = map.air.pts[i + 1] ?? [x, y];
    for (let k = 0; k <= 10; k++) if (Math.hypot(x + ((x2 - x) * k) / 10 - spot.col - 0.5, y + ((y2 - y) * k) / 10 - spot.row - 0.5) <= r) return true;
    return false;
  });
  assert.ok(near, `flak at ${spot.col},${spot.row} reaches the air route`);
});

test('Eisgang from the QA state: saved gold in bolts and upgrades holds wave 26; saving it falls', (t) => {
  const s = playBot(BRIDGE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, seed: 1, untilWave: 21 });
  const toBuild = (c, w) => { while (!(c.phase === 'build' && c.wave >= w) && (c.phase === 'build' || c.phase === 'wave')) { if (c.phase === 'build') startWave(c); step(c, DT); } };
  toBuild(s, 23);
  const fix = ammoBalance(s, 'crossbow').fix;
  assert.ok(fix && fix.types.includes('sawmill'), 'the preview names a bolt chain');
  let c = trialState(s, 'supply', fix);
  c.gold = s.gold - fix.cost;
  while (c.phase === 'build' || c.phase === 'wave') {
    if (c.phase === 'build') { const p = goldPlanState(c, 'focus'); if (p) c = p.s; startWave(c); }
    step(c, DT);
  }
  assert.equal(c.phase, 'won', `bolts and upgrades: L${c.wave}`);
  t.diagnostic(`Eisgang W23: +${fix.counts.join('/')} (${fix.cost} Gold) und Ausbau → ${c.lives} ♥`);
});

test('defeat: the good the last preview named leads the title', () => {
  const s = playBot(BRIDGE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, seed: 1, untilWave: 21 });
  run(s, 7200);
  assert.equal(s.phase, 'lost');
  assert.match(breachReport(s, null, 'flak').title, /Schrapnell/);
  assert.match(breachReport(s, null, 'bolts').title, /Bolzen/);
});
