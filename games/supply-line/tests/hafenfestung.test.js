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
import { applyAction } from '../src/sim/actions.js';
import { playBot } from './helpers.js';
import { PASSIVE_H, MIDDLE_H, ALL_H, FORT_H, THIN_SOUTH_H, stormReact } from './bots-hafen.js';
import { waveGroups, wavePreview } from '../src/sim/waves.js';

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
  // 22 waves, three of them with bosses.
  const waves = CONFIG.maps[ID].campaign.waves;
  assert.equal(waves.length, 22);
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

test('Hafenfestung balance: passive, one front and a thin south lose; all fronts win in 30–46 min', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  const passive = playBot(PASSIVE_H, { mapId: ID, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  assert.ok(passive.wave <= 4, `passive fell at wave ${passive.wave}`);
  const middle = playBot(MIDDLE_H, opts);
  assert.equal(middle.phase, 'lost', 'the middle front alone does not hold');
  // No front may be given up: without its extra towers the south front breaks the whole map.
  const thin = playBot(THIN_SOUTH_H, opts);
  assert.equal(thin.phase, 'lost', 'a thin south front loses');
  // Probe „Sturm auf ein Tor“ (QA-Spaß 08.12.): the main bot reads the preview and builds at the stormed front.
  const all = playBot(ALL_H, { ...opts, each: stormReact(waveGroups, applyAction) });
  assert.equal(all.phase, 'won', `all fronts: wave ${all.wave}`);
  assert.ok(all.lives >= 15, `${all.lives} lives`);
  const min = all.time / 60;
  assert.ok(min >= 30 && min <= 46, `${min.toFixed(1)} min`);
  // The same build list without a look at the preview: the storms of W18 and W21 break through (the gold piles up).
  const blind = playBot(ALL_H, opts);
  assert.ok(blind.phase === 'lost' || blind.lives <= all.lives - 6, `blind ${blind.phase} ${blind.lives} ♥, reading ${all.lives} ♥`);
  const easy = playBot(ALL_H, { ...opts, difficulty: 'easy', each: stormReact(waveGroups, applyAction) });
  assert.equal(easy.phase, 'won', 'Leicht holds too');
  // The south first, chain B and a mortar on every front: no gate loses more than 2 ♥.
  const fort = playBot(FORT_H, opts);
  assert.equal(fort.phase, 'won');
  assert.equal(fort.challenge.broken, false, JSON.stringify(fort.stats.gateLeak));
  t.diagnostic(`Passiv W${passive.wave} · Mitte W${middle.wave} · Süden dünn W${thin.wave} · Alle ${all.lives} ♥ ${min.toFixed(1)} Min. · Ohne Blick auf die Vorschau ${blind.lives} ♥ · Festung ${fort.lives} ♥ · Leicht ${easy.lives} ♥`);
});

// Probe „Sturm auf ein Tor“ (QA-Spaß 08.12.: „W16–W21 fragen nichts“): late storm groups take one front only, and
// the preview counts them there (0 | 0 | 30) – which gate do I build up?
test('Hafenfestung late waves: a storm group takes one front, the preview counts it there', () => {
  const s = createState(1, ID, 'normal', 'campaign');
  const storms = [];
  for (let n = 15; n <= 21; n++) for (const g of waveGroups(n, s)) if (g.front != null) storms.push({ n, ...g });
  assert.ok(storms.length >= 4, 'at least four storm groups before the finale');
  assert.deepEqual([...new Set(storms.map((g) => g.front))].sort(), [0, 1, 2], 'every front gets a storm');
  const w16 = wavePreview(16, 3, s).find((e) => e.type === 'beetle');
  const storm = storms.find((g) => g.n === 16);
  const rest = w16.count - storm.count; // the skeleton beetles still take turns
  assert.ok(w16.byRoute[storm.front] >= storm.count, JSON.stringify(w16.byRoute));
  w16.byRoute.forEach((n, r) => { if (r !== storm.front) assert.ok(n <= rest, JSON.stringify(w16.byRoute)); });
  assert.ok(waveGroups(14, s).every((g) => g.front == null), 'the waves before the late part keep the old split');
});
