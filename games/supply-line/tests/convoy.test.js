// Probe „Feindlicher Tross“ (map 10): a supply wagon costs no lives. Through: the next wave +10 % HP. Fallen: loot
// (gold and 15 bolts into the HQ) and the next wave −10 % HP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { migrate } from '../src/sim/migrate.js';
import { getMap, routeLen } from '../src/sim/map.js';
import { stepEnemies, damageEnemy } from '../src/sim/combat.js';
import { startWave, waveGroups, routeOf } from '../src/sim/waves.js';
import { convoyOf, convoyPct, convoyCount, isConvoy } from '../src/sim/convoy.js';
import { wavePreview } from '../src/sim/waves.js';
import { enemyTraits } from '../src/hints.js';
import { playBot } from './helpers.js';
import { ALL_H, stormReact } from './bots-hafen.js';
import { applyAction } from '../src/sim/actions.js';

const ID = 'hafenfestung';
const C = CONFIG.enemies.convoy;
const camp = () => createState(1, ID, 'normal', 'campaign');
const wagon = (s, pos, route = 0) => {
  const e = { id: s.nextId++, type: 'convoy', hp: 50, maxHp: 50, pos, route, x: 0, y: 0 };
  s.enemies.push(e);
  return e;
};

test('a wagon that gets through costs no lives and makes the next wave stronger', () => {
  const s = camp();
  const lives = s.lives;
  wagon(s, routeLen(getMap(ID), 0) - 0.01);
  stepEnemies(s, 0.1);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.lives, lives, 'no lives');
  assert.equal(s.stats.leaked, 0, 'not a leak');
  assert.equal(convoyOf(s).next, C.convoy.shift);
  // The next wave takes it over: HP × 1.1, then the record is clear for the wave after.
  const t = camp();
  startWave(t);
  const base = t.waveHp;
  s.phase = 'build';
  startWave(s);
  assert.ok(Math.abs(s.waveHp / base - (1 + C.convoy.shift)) < 1e-9, `${s.waveHp} vs ${base}`);
  assert.deepEqual(convoyOf(s), { next: 0, now: C.convoy.shift });
});

test('a wagon that falls pays gold, brings its load to the HQ and makes the next wave weaker', () => {
  const s = camp();
  const hq = s.buildings.find((b) => b.type === 'hq');
  const bolts = hq.store.bolts ?? 0;
  const gold = s.gold;
  const e = wagon(s, 5);
  damageEnemy(s, e, 1000);
  assert.equal(s.gold, gold + C.gold);
  assert.equal(hq.store.bolts, bolts + C.convoy.loot.n);
  assert.equal(convoyOf(s).next, -C.convoy.shift);
  assert.ok(s.fx.some((f) => f.kind === 'convoy' && f.ok && f.n === C.convoy.loot.n));
  // Two wagons in one wave add up; a full HQ store takes only what fits.
  hq.store.bolts = 1e9;
  damageEnemy(s, wagon(s, 6), 1000);
  assert.equal(convoyOf(s).next, -2 * C.convoy.shift);
  assert.equal(hq.store.bolts, 1e9);
  // Never below minMul.
  convoyOf(s).next = -5;
  s.phase = 'build';
  startWave(s);
  const t = camp();
  startWave(t);
  assert.ok(Math.abs(s.waveHp / t.waveHp - C.convoy.minMul) < 1e-9);
});

test('Hafenfestung: wagons in waves 4 (north), 8 (south) and two in 12; besides Eisenkessel (16.12.) no other map has one', () => {
  const ctx = { mapId: ID, rules: 'campaign' };
  const routes = getMap(ID).routes.length;
  const at = (n) => {
    const gs = waveGroups(n, ctx);
    const out = [];
    gs.forEach((g, gi) => { if (isConvoy(g.type)) for (let i = 0; i < g.count; i++) out.push(routeOf(gi, i, routes)); });
    return out;
  };
  const waves = [];
  for (let n = 1; n <= CONFIG.maps[ID].campaign.waves.length; n++) if (at(n).length) waves.push(n);
  assert.deepEqual(waves, [4, 8, 12]);
  assert.deepEqual(at(4), [0]);
  assert.deepEqual(at(8), [2]);
  assert.deepEqual(at(12), [0, 1]);
  assert.equal(convoyCount(wavePreview(12, routes, ctx)), 2);
  for (const id of CONFIG.campaign.order) {
    if (id === ID || id === 'eisenkessel') continue; // Eisenkessel: tests/eisenkessel.test.js
    const c = { mapId: id, rules: 'campaign' };
    for (let n = 1; n <= (CONFIG.maps[id].campaign?.waves.length ?? 0); n++) {
      assert.equal(waveGroups(n, c).some((g) => isConvoy(g.type)), false, `${id} wave ${n}`);
    }
  }
  // The card comes before the first wagon; the preview line names the trait.
  assert.equal(CONFIG.maps[ID].campaign.learn.find((l) => l.id === 'convoy').when.after, 3);
  assert.ok(enemyTraits('convoy').includes(CONFIG.preview.trait.convoy));
  assert.equal(convoyPct(0.1), '+10 %');
  assert.equal(convoyPct(-0.2), '−20 %');
});

test('save v25 → v26: an old match gets an empty convoy record', () => {
  const s = JSON.parse(JSON.stringify(camp()));
  delete s.convoy;
  s.saveVersion = 25;
  assert.deepEqual(migrate(s).convoy, { next: 0, now: 0 });
});

test('Tross decides a close match: the main bot without spare gold wins if it stops every wagon, loses if all get through', (t) => {
  // Ernte 08.12. („Keine Welle ohne Wahl“: beetles W12, shields W14): a bot that never spends spare gold now falls at
  // W14 either way – the bot spends half of it (spend 'mixed'): stops all 16 ♥, all through loses W14.
  // Probe „Sturm auf ein Tor“ (08.12.): the main bot reads the storms in the preview (stormReact).
  const opts = { mapId: ID, rules: 'campaign', spend: 'mixed', each: stormReact(waveGroups, applyAction) };
  const hp = C.hp;
  try {
    C.hp = 1; // every wagon falls to the first shot
    const caught = playBot(ALL_H, opts);
    C.hp = 1e9; // no wagon falls
    const through = playBot(ALL_H, opts);
    C.hp = hp;
    const real = playBot(ALL_H, opts);
    assert.equal(caught.phase, 'won', `stops all: wave ${caught.wave}`);
    assert.equal(caught.stats.convoyCaught, 4);
    assert.equal(through.phase, 'lost', `lets all through: ${through.lives} ♥`);
    assert.ok(through.wave >= 14, `close: lost only at wave ${through.wave}`);
    t.diagnostic(`alle gefangen ${caught.lives} ♥ · alle durch W${through.wave} · echt ${real.phase} ${real.lives} ♥ (gefangen ${real.stats.convoyCaught ?? 0}, durch ${real.stats.convoyPassed ?? 0})`);
  } finally {
    C.hp = hp;
  }
});
