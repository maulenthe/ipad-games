// Schwerer (Gesellschafter 20.12., „zu leicht, zu viel Gold“): the barrier for the match as the game starts it on
// Normal – with the pressure of its map (CONFIG.pressure). The main bot claims its wave orders and spends spare gold
// (tests/hard-try.mjs hardBot); it wins with at most a third of its lives. The passive bot loses before half of the
// waves. Little gold lies unused when the last wave is called. Measured in BALANCE.md (20.12.).
// A change of the simulation can tip a map: find its new factor with `node games/supply-line/tests/hard-try.mjs find <map>`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { migrate } from '../src/sim/migrate.js';
import { levelHp, pressureOf } from '../src/sim/difficulty.js';
import { waveCount, waveValue, waveBonus } from '../src/sim/waves.js';
import { orderReward } from '../src/sim/orders.js';
import { playBot } from './helpers.js';
import { hardBot, passiveBot } from './hard-try.mjs';

const MAPS = Object.keys(CONFIG.maps).filter((id) => CONFIG.maps[id].campaign);
const THIRD = Math.ceil(CONFIG.economy.startLives / 3); // 7 of 20
// Open (BALANCE.md 20.12.): no factor brings these main bots into the band – they win with more lives.
const NO_BAND = ['rostfluss', 'ausgeschoepft'];
// Open: these main bots cannot spend their gold (depot limit of the challenge, tier limit of the Nordlager row).
const HOARDS = ['bergpass', 'nordlager'];

test('pressure: set once at the start of a match, on Normal in the campaign only', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(s.pressure, 1);
  assert.equal(levelHp(s), 1);
  assert.deepEqual(applyAction(s, { type: 'pressure' }), { ok: true, pressure: CONFIG.pressure.maps.kohlental });
  assert.equal(levelHp(s), CONFIG.pressure.maps.kohlental);
  step(s, 0.05);
  assert.equal(applyAction(s, { type: 'pressure' }).ok, false, 'not in a running match');
  for (const [difficulty, rules] of [['easy', 'campaign'], ['iron', 'campaign'], ['normal', 'classic']]) {
    assert.equal(pressureOf(createState(1, 'kohlental', difficulty, rules)), 1, `${difficulty} ${rules}`);
  }
  assert.deepEqual(Object.keys(CONFIG.pressure.maps).sort(), [...MAPS].sort(), 'every campaign map has its factor');
  for (const id of MAPS) assert.ok(CONFIG.pressure.maps[id] >= 1, id);
});

test('a save from before the pressure keeps the enemies it started with', () => {
  const old = createState(3, 'kohlental', 'normal', 'campaign');
  old.saveVersion = 48;
  delete old.pressure;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.pressure, 1);
});

test('Normal: the main bot of every map wins with at most a third of its lives; little gold lies unused', () => {
  for (const map of MAPS) {
    const b = hardBot(map);
    const s = playBot(b.orders, b.opts);
    assert.equal(s.pressure, CONFIG.pressure.maps[map], map);
    assert.equal(s.phase, 'won', `${map}: lost in wave ${s.wave}`);
    if (!NO_BAND.includes(map)) assert.ok(s.lives >= 1 && s.lives <= THIRD, `${map}: ${s.lives} ♥`);
    if (!HOARDS.includes(map)) assert.ok(s.stats.callGold <= 150, `${map}: ${Math.round(s.stats.callGold)} gold unused at the last call`);
  }
});

test('Normal: the passive player (two towers, no chain, no further build) loses before half of the waves', () => {
  for (const map of MAPS) {
    const s = passiveBot(map, { hard: true });
    assert.equal(s.phase, 'lost', map);
    assert.ok(s.wave < CONFIG.maps[map].campaign.waves.length / 2, `${map}: lost in wave ${s.wave}`);
  }
});

test('wave orders stay small: every order met adds at most 12 % to the gold of a match', () => {
  for (const map of MAPS) {
    const s = createState(1, map, 'normal', 'campaign');
    let base = s.gold;
    let orders = 0;
    for (let w = 1; w <= waveCount(s); w++) {
      base += waveValue(w, s) + waveBonus(w, s);
      if (w >= CONFIG.orders.fromWave) orders += orderReward('clean', w).gold;
    }
    assert.ok(orders <= base * 0.12, `${map}: ${orders} on ${Math.round(base)} gold`);
  }
});
