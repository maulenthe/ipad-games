// SL-057 map 10 "Hafenfestung", finale of chapter II: three fronts with three gates, and the challenge
// "no gate loses more than 2 ♥" (challenge kind maxGateLeak).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { getMap, gatesOf, exitRoute } from '../src/sim/map.js';
import { isMapUnlocked } from '../src/campaign.js';
import { challengeOf, challengeText, challengeStatus, challengeProgress, gateLeak, recordGateLeak } from '../src/sim/challenge.js';
import { stepEnemies } from '../src/sim/combat.js';
import { routeLen } from '../src/sim/map.js';
import { playBot } from './helpers.js';
import { PASSIVE_H, MIDDLE_H, ALL_H, FORT_H, THIN_SOUTH_H } from './bots-hafen.js';

const ID = 'hafenfestung';
const camp = () => createState(1, ID, 'normal', 'campaign');

test('Hafenfestung follows Vorposten, ends the campaign, opens after a victory', () => {
  const order = CONFIG.campaign.order;
  assert.equal(order[order.indexOf(ID) - 1], 'vorposten');
  assert.equal(isMapUnlocked({}, {}, ID), false);
  assert.equal(isMapUnlocked({ vorposten: { easy: { win: true } } }, {}, ID), true);
  assert.match(CONFIG.maps[ID].wonTip, /Kapitel II/);
  assert.ok(CONFIG.maps[ID].campaign.learn[0].title);
});

test('three fronts: every route has its own gate, the wave preview names three fronts', () => {
  const map = getMap(ID);
  assert.equal(map.routes.length, 3);
  assert.equal(gatesOf(map).length, 3);
  assert.deepEqual([0, 1, 2].map((r) => exitRoute(map, r)), [0, 1, 2]);
  assert.equal(map.piers.length, 3);
  assert.equal(CONFIG.maps[ID].gateNames.length, 3);
  // 15 waves, three of them with bosses.
  const waves = CONFIG.maps[ID].campaign.waves;
  assert.equal(waves.length, 15);
  assert.equal(waves.filter((w) => w.add?.some(([type]) => CONFIG.enemies[type].boss)).length, 3);
});

test('challenge „no gate loses more than 2 ♥“: counted per gate, broken by the third life at one gate', () => {
  const s = camp();
  assert.equal(challengeText(challengeOf(s)), 'Kein Tor verliert mehr als 2 ♥');
  recordGateLeak(s, 0, 2);
  recordGateLeak(s, 1, 2);
  recordGateLeak(s, 2, 1);
  assert.equal(s.challenge?.broken ?? false, false, '2 + 2 + 1: every gate within its limit');
  assert.equal(challengeProgress(challengeStatus(s)), 'Schwächstes Tor: 2 von 2 ♥ verloren');
  recordGateLeak(s, 2, 2);
  assert.equal(s.challenge.broken, true);
  // A leaking enemy books its lives at its own gate.
  const t = camp();
  t.enemies.push({ id: 99, type: 'beetle', route: 2, pos: routeLen(getMap(ID), 2) - 0.01, hp: 10, maxHp: 10, x: 0, y: 0 });
  stepEnemies(t, 0.1);
  assert.equal(gateLeak(t, 2), CONFIG.enemies.beetle.leak);
  assert.equal(gateLeak(t, 0), 0);
});

test('other maps: leaks are counted, but no challenge breaks from them', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  recordGateLeak(s, 1, 5);
  assert.equal(s.challenge?.broken ?? false, false);
});

test('Hafenfestung balance: passive, one front and a thin south lose; all fronts win in 20–30 min', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  const passive = playBot(PASSIVE_H, { mapId: ID, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  assert.ok(passive.wave <= 4, `passive fell at wave ${passive.wave}`);
  const middle = playBot(MIDDLE_H, opts);
  assert.equal(middle.phase, 'lost', 'the middle front alone does not hold');
  // No front may be given up: without its extra towers the south front breaks the whole map.
  const thin = playBot(THIN_SOUTH_H, opts);
  assert.equal(thin.phase, 'lost', 'a thin south front loses');
  const all = playBot(ALL_H, opts);
  assert.equal(all.phase, 'won', `all fronts: wave ${all.wave}`);
  assert.ok(all.lives >= 15, `${all.lives} lives`);
  const min = all.time / 60;
  assert.ok(min >= 20 && min <= 30, `${min.toFixed(1)} min`);
  const easy = playBot(ALL_H, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won', 'Leicht holds too');
  // The south first, chain B and a mortar on every front: no gate loses more than 2 ♥.
  const fort = playBot(FORT_H, opts);
  assert.equal(fort.phase, 'won');
  assert.equal(fort.challenge.broken, false, JSON.stringify(fort.stats.gateLeak));
  t.diagnostic(`Passiv W${passive.wave} · Mitte W${middle.wave} · Süden dünn W${thin.wave} · Alle ${all.lives} ♥ ${min.toFixed(1)} Min. · Festung ${fort.lives} ♥ · Leicht ${easy.lives} ♥`);
});
