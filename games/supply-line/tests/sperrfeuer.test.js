// Probe „Sperrfeuer“ (09.12., Eisgang): flyers dodge every second bolt; a flak hit makes them tumble for a few seconds,
// then every bolt hits. The flak opens the air for the crossbows instead of competing with them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CHAPTER_3_EN } from '../src/maps-chapter3.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { spawnEnemy, stepTowers, stepEnemies, dodgeOn } from '../src/sim/combat.js';
import { playBot, masterTier } from './helpers.js';
import { BRIDGE_E } from './bots-eis.js';
import { EAST_N, CORNER_N } from './bots-nord.js';
import { ICE_G, CORNER_G } from './bots-glacier.js';

const D = CONFIG.combat.dodge;

/** Eisgang with one loaded tower of `type` at (col,row) and one enemy of `kind` right beside it. */
function scene(type, kind = 'flyer', mapId = 'eisgang', col = 12, row = 11) {
  const s = createState(1, mapId, 'normal', 'campaign');
  s.learned.flak = true;
  s.gold = 999;
  assert.ok(applyAction(s, { type: 'build', building: type, col, row }).ok, type);
  const b = buildingAt(s, col, row);
  const ammo = CONFIG.buildings[type].tower.ammo;
  b.input[ammo] = 8;
  spawnEnemy(s, kind, 50, 0); // much HP: no bolt kills it
  const e = s.enemies[0];
  e.x = col + 1.5;
  e.y = row + 1.5;
  return { s, b, e };
}

function shoot(s, b) {
  b.cooldown = 0;
  stepTowers(s, 0.001);
}

test('Sperrfeuer stands on Eisgang, Nordlager and Gletscher (rollout 12.12.); only the flyer dodges', () => {
  for (const id of ['eisgang', 'nordlager', 'gletscher']) assert.equal(dodgeOn(createState(1, id, 'normal', 'campaign')), true, id);
  for (const id of ['frostsee', 'kohlental', 'polarnacht']) assert.equal(dodgeOn(createState(1, id, 'normal', 'campaign')), false, id);
  assert.equal(CONFIG.enemies.flyer.dodge, true);
  assert.ok(!CONFIG.enemies.airship.dodge, 'the slow air ship does not dodge');
});

test('a steady flyer dodges every second bolt: the bolt flies past and still costs ammo', () => {
  const { s, b, e } = scene('crossbow');
  const hp = [];
  for (let i = 0; i < 4; i++) { shoot(s, b); hp.push(e.hp); }
  assert.equal(b.input.bolts, 4, 'four bolts used');
  assert.ok(hp[0] < e.maxHp, 'first bolt hits');
  assert.equal(hp[1], hp[0], 'second bolt flies past');
  assert.ok(hp[2] < hp[1]);
  assert.equal(hp[3], hp[2]);
  assert.equal(s.stats.dodge.miss, 2);
  assert.equal(s.fx.filter((f) => f.kind === 'shot' && f.miss).length, 2, 'the picture shows the miss');
});

test('a flak hit makes the flyer tumble: then every bolt hits, and the flak counts them', () => {
  const { s, b: flak, e } = scene('flak');
  shoot(s, flak);
  assert.equal(e.shakenT, D.shaken);
  assert.equal(e.shakenBy, flak.id);
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 14, row: 11 }).ok);
  const bow = buildingAt(s, 14, 11);
  bow.input.bolts = 8;
  flak.input.flak = 0; // only the crossbow shoots now
  let hp = e.hp;
  for (let i = 0; i < 4; i++) { shoot(s, bow); assert.ok(e.hp < hp, `bolt ${i + 1} hits the tumbling flyer`); hp = e.hp; }
  assert.equal(flak.assist, 4);
  assert.equal(s.stats.dodge.shaken, 4);
  stepEnemies(s, D.shaken + 0.1);
  assert.equal(e.shakenT, 0, 'the tumble ends');
});

test('air ships and other maps: every bolt hits as before', () => {
  const ship = scene('crossbow', 'airship');
  shoot(ship.s, ship.b); const a = ship.e.hp; shoot(ship.s, ship.b);
  assert.ok(ship.e.hp < a, 'the air ship does not dodge');
  const other = scene('crossbow', 'flyer', 'frostsee', 29, 5);
  shoot(other.s, other.b); const f = other.e.hp; shoot(other.s, other.b);
  assert.ok(other.e.hp < f, 'no dodge on Frostsee');
  assert.equal(other.s.stats.dodge, undefined);
});

test('every flak card on a map with the rule names it with the values from CONFIG (Deutsch and English)', () => {
  assert.equal(D.every, 2, 'the cards say „jeder zweite“ / „every second“');
  for (const id of Object.keys(CONFIG.maps).filter((m) => CONFIG.maps[m].dodge)) {
    const i = CONFIG.maps[id].campaign.learn.findIndex((c) => c.id === 'flak');
    const de = CONFIG.maps[id].campaign.learn[i];
    const en = CHAPTER_3_EN[id].campaign.learn[i];
    // 12.12.: the rule is „Trudeln“ – „Sperrfeuer“ stays the name of the mortar tier 3 (Nordlager has both)
    assert.match(de.title, /Trudeln/, id);
    assert.match(en.title, /tumbling/, id);
    assert.match(de.text, new RegExp(`jeder zweite Bolzen.*trudeln sie ${D.shaken} s`, 'i'), id);
    assert.match(en.text, new RegExp(`every second bolt.*tumble for ${D.shaken} s`), id);
  }
});

test('bots: with the rule the flak pays – the flak bot holds, without flak the bolts fly past and the line falls', (t) => {
  // Measured 09.12. (lateHp 2.55): flak bot 13 ♥ (rule off: 12 ♥), without flak W16 either way – but there 184 bolts miss.
  const opts = { mapId: 'eisgang', rules: 'campaign', spend: true, grow: true }; // QA 14.12.: late waves need the saved gold
  const noAir = new Set(['gaswell', 'flakworks', 'flak']);
  const gone = new Set(BRIDGE_E.filter((o) => o[0] === 'flak').map((o) => `${o[1]},${o[2]}`));
  const bare = BRIDGE_E.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`)));
  const flak = playBot(BRIDGE_E, opts);
  assert.equal(flak.phase, 'won');
  assert.ok(flak.lives >= 10, `${flak.lives} ♥`);
  const opened = flak.buildings.filter((b) => b.type === 'flak').reduce((n, b) => n + (b.assist ?? 0), 0);
  assert.ok(opened >= 200, `bolt hits on tumbling flyers: ${opened}`);
  assert.ok(opened > flak.stats.dodge.miss, `more bolts opened (${opened}) than lost (${flak.stats.dodge.miss})`);
  const without = playBot(bare, opts);
  assert.equal(without.phase, 'lost');
  assert.ok(without.stats.dodge.miss >= 100, `misses without flak: ${without.stats.dodge.miss}`);
  t.diagnostic(`Flak ${flak.lives} ♥, ${opened} Bolzen auf trudelnde Flieger, ${flak.stats.dodge.miss} vorbei · ohne Flak W${without.wave}, ${without.stats.dodge.miss} vorbei`);
});

test('Nordlager (rollout 12.12.): the rule makes the flak at the lane decisive – without it or at the entry the line bleeds', (t) => {
  // Measured 12.12. (tests/dodge-try.mjs): rule off – without flak 10 ♥, entry plan 20 ♥ (the Luftweg lesson had tipped).
  const opts = { mapId: 'nordlager', rules: 'campaign', spend: true, retire: true, tierCap: 2, each: masterTier(0) }; // lateHp 1.5: tier 3
  const noAir = new Set(['gaswell', 'flakworks', 'flak']);
  const gone = new Set(EAST_N.filter((o) => o[0] === 'flak').map((o) => `${o[1]},${o[2]}`));
  const bare = EAST_N.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`)));
  const lane = playBot(EAST_N, opts);
  assert.equal(lane.phase, 'won');
  assert.ok(lane.lives >= 12, `lane ${lane.lives} ♥`);
  const without = playBot(bare, opts);
  assert.equal(without.phase, 'lost', `without flak ${without.lives} ♥`);
  const corner = playBot(CORNER_N, opts);
  assert.ok(corner.phase === 'lost' || corner.lives <= lane.lives - 8, `entry ${corner.phase} ${corner.lives} ♥`);
  t.diagnostic(`Gasse ${lane.lives} ♥ · ohne Flak W${without.wave} · Eingang ${corner.phase} ${corner.lives} ♥`);
});

test('Gletscher (rollout 12.12.): flak in the forefield before W12 holds, without it or by the west road the line falls', (t) => {
  // Measured 12.12. (tests/dodge-try.mjs): rule off – main bot 13 ♥, without flak and by the west road both fall W20.
  const opts = { mapId: 'gletscher', rules: 'campaign', spend: true };
  const noAir = new Set(['gaswell', 'flakworks', 'flak']);
  const field = playBot(ICE_G, opts);
  assert.equal(field.phase, 'won');
  assert.ok(field.lives >= 10, `forefield ${field.lives} ♥`);
  const lives = (w) => field.stats.history.find((h) => h.wave === w).lives;
  assert.equal(lives(12), lives(11), 'the twelve flyers of W12 cost nothing with the flak in place');
  const without = playBot(ICE_G.filter((o) => !noAir.has(o[0])), opts);
  assert.equal(without.phase, 'lost');
  assert.ok(without.wave <= 17, `without flak falls W${without.wave}`);
  const corner = playBot(CORNER_G, opts);
  assert.equal(corner.phase, 'lost', `west road ${corner.lives} ♥`);
  t.diagnostic(`Vorfeld ${field.lives} ♥ · ohne Flak W${without.wave} · Weststraße W${corner.wave}`);
});
