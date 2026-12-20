// NK 3.0: every map is grown terrain with free building. No hex regions, no build slots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { inspectSite } from '../src/sim/placement.js';
import { groundAt, siteBonus, siteExists } from '../src/sim/terrain.js';
import { synergyBonus } from '../src/sim/synergies.js';
import { farmSupport, buildCostOf } from '../src/sim/rules.js';
import { attackEntrance, nightViewBounds, pointOnPath, villageBounds } from '../src/sim/map.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createSaver } from '../src/engine/save.js';
import { advance, buildTarget, campaignUnlocked, guideStep } from '../src/tutorial.js';
import { citadelBot, front, keepBot, noWallBot, openAll, passiveBot, place, playGame, ringBot, runNight, siegeBot, spot, villageBot } from './helpers.js';
import { buildingNight, castleProjectLevel, lessonFor } from '../src/sim/campaign.js';
import { suggestWallLine } from '../src/sim/wall-line.js';
import { freeRow, belowCovers, offscreenAttacks } from '../src/attack-view.js';
import { THEME } from '../src/theme.js';
import { enemyHpFactor } from '../src/sim/waves.js';

const MAPS = Object.keys(CONFIG.campaigns);
const T = CONFIG.campaigns.graupass.terrain;

test('every map starts without regions or slots: only its own starting village and its roads', () => {
  for (const id of MAPS) {
    const state = createState(1, 'normal', id);
    const profile = CONFIG.campaigns[id];
    assert.equal(state.regions, undefined);
    assert.equal(state.slots.length, (profile.start ?? []).length, id);
    assert.ok(state.slots.every(s => s.building && !s.building.ruined));
    assert.equal(state.stats.built, 0, 'the starting village is a gift');
    assert.equal(state.gold, CONFIG.economy.startGold + (profile.startingGoldBonus ?? 0));
    assert.deepEqual(state.paths.map(p => p.name), profile.terrain.roads.map(r => r.name));
    for (const path of state.paths) {
      assert.deepEqual(path.pts.at(-1), { x: 0, y: 0 }, 'roads end at the keep');
      assert.ok(Math.hypot(path.pts[0].x, path.pts[0].y) > profile.terrain.buildRadius * 2, 'enemies appear far outside');
    }
  }
});

test('roads stay clear: no forest, rock or mountain on them and exactly one bridge at most', () => {
  for (const id of MAPS) {
    const state = createState(1, 'normal', id);
    const terrain = CONFIG.campaigns[id].terrain;
    for (const path of state.paths) {
      let crossings = 0; let wet = false;
      for (let d = 0; d <= path.length; d += 5) {
        const { x, y } = pointOnPath(path, d);
        const ground = groundAt(terrain, x, y);
        assert.ok(ground !== 'forest' && ground !== 'rock', `${id} ${path.name} at ${Math.round(x)},${Math.round(y)}: ${ground}`);
        for (const [mx, my, r] of [...terrain.mountains, ...(terrain.ore ?? [])]) assert.ok(Math.hypot(x - mx, y - my) > r);
        if (ground === 'water' && !wet) crossings++;
        wet = ground === 'water';
      }
      assert.ok(crossings <= 1, `${id} ${path.name}`);
    }
  }
});

test('the maps differ: own roads, own village ground, own resources', () => {
  const key = id => { const t = CONFIG.campaigns[id].terrain; return t.roads.map(r => r.name).join() + '|' + t.buildRadius + '|' + JSON.stringify(t.river.pts); };
  assert.equal(new Set(MAPS.map(key)).size, MAPS.length);
  const has = (id, type) => siteExists(CONFIG.campaigns[id].terrain, type);
  assert.deepEqual(['lumber', 'mason', 'mine'].map(t => has('short', t)), [true, true, false], 'Kronland: wood and stone, no gold vein');
  assert.deepEqual(['lumber', 'mason', 'mine'].map(t => has('citadel', t)), [false, true, true], 'Steinkrone: stone and gold, no wood');
  assert.deepEqual(['lumber', 'mason', 'mine'].map(t => has('endless', t)), [true, true, true]);
  assert.equal(createState(1, 'normal', 'short').slots.filter(s => s.building.type === 'house').length, 2);
  assert.equal(createState(1, 'normal', 'citadel').slots[0].building.type, 'archer');
});

test('the ground decides: water, rock and forest block, the road stays free', () => {
  const state = createState(1, 'normal', 'graupass');
  assert.equal(groundAt(T, 300, -500), 'water');
  assert.match(inspectSite(state, 'house', 300, -60).reason, /Bach/);
  assert.match(inspectSite(state, 'house', 208, -262).reason, /Felsen/);
  assert.match(inspectSite(state, 'house', -262, -305).reason, /Wald/);
  assert.match(inspectSite(state, 'house', -150, 10).reason, /Straße/);
  assert.match(inspectSite(state, 'house', -10, -400).reason, /Dorf/);
  assert.match(inspectSite(state, 'house', 5, -60).reason, /Burg/);
  assert.ok(inspectSite(state, 'house', -60, -120).site);
  assert.ok(place(state, 'house', { x: -60, y: -120 }));
  assert.match(inspectSite(state, 'house', -40, -110).reason, /Abstand/);
});

test('the site gives the bonus: tower on a hill, farm on open meadow, lumber camp at the forest', () => {
  const state = createState(1, 'normal', 'graupass');
  const tower = place(state, 'archer', { x: -150, y: -165 });
  assert.equal(synergyBonus(state, tower, 'range'), T.hillRange);
  assert.equal(synergyBonus(state, { ...tower, x: -20, y: -120 }, 'range'), 0);

  assert.equal(siteBonus(T, 'farm', -60, 120).active, true);
  assert.equal(siteBonus(T, 'farm', 40, 250).active, false); // forest too close
  assert.ok(place(state, 'farm', { x: -60, y: 120 }));
  assert.equal(farmSupport(state).food, CONFIG.buildings.farm.food + T.meadowFood);

  assert.match(inspectSite(state, 'lumber', -60, -120).reason, /Waldrand/);
  assert.ok(place(state, 'lumber', { x: -160, y: -230 }));
  assert.equal(buildCostOf(state, 'palisade'), Math.ceil(CONFIG.buildings.palisade.cost * CONFIG.buildings.lumber.wallCostFactor));
});

test('a mine stands only beside a gold vein', () => {
  const state = createState(1, 'normal', 'citadel');
  state.gold = 500;
  const [x, y, r] = CONFIG.campaigns.citadel.terrain.ore[0];
  assert.match(inspectSite(state, 'mine', -200, -40).reason, /Goldader/);
  assert.match(inspectSite(state, 'house', x, y).reason, /Goldader/);
  const k = (r + 30) / Math.hypot(x, y);
  assert.ok(place(state, 'mine', { x: x - x * k, y: y - y * k }), 'beside the vein, towards the keep');
});

test('walls, gates and traps snap onto any road inside the village', () => {
  const state = openAll(createState(1, 'normal', 'short'));
  state.gold = 500;
  for (const path of state.paths) {
    const p = front(path);
    const result = applyAction(state, { type: 'place', building: 'gate', x: p.x + 12, y: p.y - 9 });
    assert.ok(result.ok, result.reason);
    const slot = state.slots[result.slot];
    assert.equal(slot.pathId, path.id);
    assert.ok(Math.abs(slot.d - (path.length - 190)) < 16);
    assert.deepEqual(state.paths[path.id].walls.map(w => w.slot), [slot.id]);
  }
  assert.match(inspectSite(state, 'palisade', -100, 200).reason, /Straße/);
});

test('bot test per map: passive falls in the first half, a walled village that keeps building holds to the end', () => {
  for (const [map, bot, passiveBy] of [['short', siegeBot, 4], ['graupass', siegeBot, 3], ['citadel', citadelBot, 7],
    // QA 09.12.: a vanguard never takes the keep from full HP, so a passive village now lasts until the first full attack.
    ['ford', siegeBot, 2], ['moor', siegeBot, 3], ['frost', siegeBot, 2], ['heath', siegeBot, 3],
    ['cliff', siegeBot, 3], ['deepwood', siegeBot, 4], ['summit', siegeBot, 4]]) {
    let hit = 0; let fallen = 0; // Gesellschafter 20.12. ("zu leicht"): the good village wins, but it pays for it
    for (const difficulty of ['easy', 'normal']) for (const seed of [1, 3, 7]) {
      const idle = playGame(createState(seed, difficulty, map), passiveBot);
      assert.equal(idle.phase, 'lost', `passive ${map} ${difficulty} ${seed}`);
      assert.ok(idle.night <= passiveBy, `passive ${map} falls early, night ${idle.night}`);
      const good = createState(seed, difficulty, map);
      while (good.phase === 'day') {
        bot.day(good);
        const standing = good.slots.filter(s => s.building && !s.building.ruined).length;
        runNight(good, s => { if (difficulty === 'normal' && s.castle.hp < s.castle.maxHp) hit = 1; });
        if (difficulty === 'normal') fallen += Math.max(0, standing - good.slots.filter(s => s.building && !s.building.ruined).length);
      }
      assert.equal(good.phase, 'won', `village ${map} ${difficulty} ${seed} fell in night ${good.night}`);
      assert.deepEqual(deserialize(serialize(good)), good);
    }
    // The barrier against "too easy": on Normal the enemy reaches the keep of the good village in at least one of three games,
    // or the village loses buildings (more than one per game).
    assert.ok(hit || fallen > 3, `${map}: the good village is never in danger (keep untouched, ${fallen} buildings lost in 3 games)`);
    assert.ok(fallen >= (map === 'short' ? 0 : 3), `${map}: only ${fallen} buildings lost in 3 games`);
  }
});

test('Gesellschafter 20.12.: the wall mistake costs – the same village without walls loses games the walled village wins', () => {
  for (const map of ['graupass', 'ford', 'moor', 'summit']) {
    let wins = 0; let low = 1;
    for (const seed of [1, 3, 7]) {
      const state = createState(seed, 'normal', map);
      while (state.phase === 'day') {
        noWallBot.day(state);
        runNight(state, s => { low = Math.min(low, s.castle.hp / s.castle.maxHp); });
      }
      if (state.phase === 'won') wins++;
    }
    assert.ok(wins < 3, `${map}: a village without walls wins every game`);
    assert.ok(low < 0.7, `${map}: without walls the keep is hit hard (lowest ${Math.round(low * 100)} %)`);
  }
  assert.ok(CONFIG.nights.keepDamage > 1 && CONFIG.economy.castleIncome < 30);
});

test('NK-167: the bot keeps the wall place free – on Nebelmoor "Anspruchsvoll" seed 1 the wall stands on night 1 and the village survives it', () => {
  const state = createState(1, 'hard', 'moor');
  siegeBot.day(state);
  for (const { pathId } of state.wave.attacks) {
    assert.ok(state.paths[pathId].walls.length, `wall over ${state.paths[pathId].name}`);
  }
  runNight(state);
  assert.equal(state.phase, 'day', 'survives night 1');
});

test('Balance 15.12.: Weidenfurt on "Anspruchsvoll" is hard but winnable – siegeBot wins 3 of 5 seeds, passive falls in night 1', () => {
  let wins = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const idle = playGame(createState(seed, 'hard', 'ford'), passiveBot);
    assert.deepEqual(idle, { phase: 'lost', night: 1 }, `passive ford hard ${seed}`);
    if (playGame(createState(seed, 'hard', 'ford'), siegeBot).phase === 'won') wins++;
  }
  // 20.12.: Normal is harder now, "Anspruchsvoll" stays above it: at least one seed is won, never all.
  assert.ok(wins >= 1 && wins < 5, `siegeBot wins ${wins} of 5 (hard, not free)`);
});

test('NK-126 "Vom Dorf zur Festung": a village that grows its keep early reaches the Festung on every map and wins most games', () => {
  const falls = []; // 20.12. (harder): gold for the keep is gold not spent on towers – the early keep is a risk, no free win
  for (const map of CONFIG.campaignOrder) {
    for (const seed of [1, 2]) {
      const state = createState(seed, 'normal', map);
      let festung = null;
      while (state.phase === 'day') {
        keepBot.day(state);
        if (festung === null && castleProjectLevel(state) === CONFIG.castle.buildGrowth.length - 1) festung = state.night;
        runNight(state);
      }
      if (state.phase !== 'won') { falls.push(`${map} ${seed}: night ${state.night}`); assert.ok(state.night > 4, `keep village ${map} ${seed} fell in night ${state.night}`); continue; }
      assert.ok(festung !== null && festung <= 9, `${map} ${seed}: Festung by night 9 (night ${festung})`); // 20.12.: less gold, one night later
    }
  }
  assert.ok(falls.length <= 5, `the keep village falls in ${falls.length} of 20 games: ${falls.join(', ')}`);
});

test('NK-097: on Frostmark a new road no longer ends a good village in night 3 (two ogre groups on a road never attacked before)', () => {
  for (const seed of [5, 10, 11]) {
    const state = createState(seed, 'normal', 'frost');
    playGame(state, siegeBot);
    assert.equal(state.phase, 'won', `seed ${seed} fell in night ${state.night}`);
  }
});

test('QA 09.12.: Frostmark seeds 11 and 6 – a village that rests on day 3 survives the vanguard of night 3, and it can hurt (seed 6)', () => {
  // NK-167: the bot keeps the wall place free since 15.12., so seed 11 now holds the vanguard at the wall (low point 212 of 260).
  for (const [seed, hurt] of [[11, false], [6, true]]) {
    const state = createState(seed, 'normal', 'frost');
    playGame(state, villageBot, 2);
    assert.ok(state.wave.attacks.some(a => state.firstAttack[a.pathId] === 3), `seed ${seed}: night 3 brings a vanguard`);
    let low = state.castle.hp;
    runNight(state, (s) => { low = Math.min(low, s.castle.hp); });
    assert.equal(state.phase, 'day', `seed ${seed} fell: ${JSON.stringify(state.result)}`);
    assert.ok(low > 0 && (!hurt || low < state.castle.maxHp * 0.75), `seed ${seed}: keep low point ${low}`);
  }
});

test('NK-099/NK-101: Rabenhöhe – the start house stands off the roads, and night 5 no longer ends the siege village (seeds 5, 10, 11, 14)', () => {
  const state = createState(1, 'normal', 'heath');
  const house = state.slots.find(s => s.building?.type === 'house');
  for (const path of state.paths) for (let d = 0; d < path.length; d += 10) {
    const p = pointOnPath(path, d);
    assert.ok(Math.hypot(p.x - house.x, p.y - house.y) > 100, `house next to ${path.name}`);
  }
  // 20.12. (harder): night 5 still ends no village; three of the four win, a fall comes late.
  let wins = 0;
  for (const seed of [5, 10, 11, 14]) {
    const village = createState(seed, 'normal', 'heath');
    playGame(village, siegeBot);
    assert.ok(village.phase === 'won' || village.night > 9, `seed ${seed} fell in night ${village.night}`);
    if (village.phase === 'won') wins++;
  }
  assert.ok(wins >= 3, `siegeBot wins ${wins} of 4`);
});

test('NK-088 ring bot: on Frostmark a few ring walls stop most walk-arounds (more than half), and the village holds', () => {
  for (const seed of [1, 3]) {
    const walks = {};
    for (const [name, bot] of [['wall', siegeBot], ['ring', ringBot]]) {
      const state = createState(seed, 'normal', 'frost');
      walks[name] = 0;
      while (state.phase === 'day') {
        bot.day(state);
        runNight(state);
        walks[name] += state.nightReport.detours ?? 0;
      }
      // 20.12. (harder): gold for ring walls is gold not spent on towers – the ring village may fall late, the wall village wins.
      assert.ok(state.phase === 'won' || (name === 'ring' && state.night > 9), `${name} ${seed} fell in night ${state.night}`);
      if (name === 'ring') {
        const rings = state.slots.filter(s => s.kind === 'wall' && s.pathId == null && s.building);
        assert.ok(rings.length >= 2 && rings.length <= 8, `${rings.length} ring walls`);
      }
    }
    assert.ok(walks.ring * 2 < walks.wall, `seed ${seed}: walk-arounds ${walks.wall} -> ${walks.ring}`);
  }
});

test('Steinkrone needs the keep on level 3: a village without the mason holds but misses the goal', () => {
  const state = createState(3, 'normal', 'citadel');
  playGame(state, villageBot);
  assert.equal(state.phase, 'lost');
  assert.equal(state.result.objectiveMissed, true);
});

test('Endlos bot test: passive falls by night 3, the village holds past night 15 and falls before night 45', () => {
  const idle = playGame(createState(7, 'normal', 'endless'), passiveBot);
  assert.ok(idle.phase === 'lost' && idle.night <= 3);
  const endings = [3, 7, 13].map(seed => {
    const state = createState(seed, 'normal', 'endless');
    playGame(state, villageBot, 60);
    assert.equal(state.phase, 'lost', `seed ${seed}, night ${state.night}`);
    return state.night;
  }).sort((a, b) => a - b);
  // 20.12. (harder): one of three villages may fall early (never before night 4); the usual one holds past night 15.
  assert.ok(endings[0] >= 4 && endings[1] > 15 && endings[2] < 45, `nights ${endings.join(', ')}`);
});

test('NK-092 Endlos: enemies get tougher from night 20, so even a full siege village falls before night 60', () => {
  const { hpFromNight, hpPerNight } = CONFIG.nights.endless;
  assert.equal(enemyHpFactor('endless', hpFromNight - 1), 1);
  assert.equal(enemyHpFactor('endless', hpFromNight), 1 + hpPerNight);
  assert.equal(enemyHpFactor('summit', 80), 1, 'campaign maps keep their own numbers');
  const { waves, siege } = CONFIG.campaigns.graupass;
  assert.equal(enemyHpFactor('graupass', waves.length), 1, 'hand-made nights keep their HP');
  assert.equal(enemyHpFactor('graupass', waves.length + 2), 1 + 2 * siege.hp);
  // Spawned enemies carry the factor in hp and maxHp.
  const state = createState(7, 'normal', 'endless');
  state.night = hpFromNight + 9;
  assert.equal(applyAction(state, { type: 'startNight' }).ok, true);
  for (let i = 0; i < 40 && !state.enemies.length; i++) step(state, 0.1);
  const [e] = state.enemies;
  assert.equal(e.maxHp, Math.round(CONFIG.enemies[e.type].hp * (1 + 10 * hpPerNight)));
  // Eight longbow towers per road held over 80 nights before (09.12.); now the village falls, but late.
  const strong = createState(7, 'normal', 'endless');
  playGame(strong, siegeBot, 60);
  assert.equal(strong.phase, 'lost');
  assert.ok(strong.night > 30, `fell in night ${strong.night}`);
});

test('clean start: a save from before NK 3.0 is refused as outdated and the game starts fresh', () => {
  const old = { saveVersion: 20, campaign: 'short', regions: [], slots: [] };
  assert.throws(() => deserialize(JSON.stringify(old)), err => err.outdated === true && /neues Dorf/.test(err.message));
  const store = new Map([['nightfall-keep:save', JSON.stringify(old)]]);
  globalThis.window = { localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) } };
  try {
    const saver = createSaver('nightfall-keep');
    assert.equal(saver.load(), null);
    assert.equal(saver.outdated, true);
    const fresh = createState(5, 'normal', 'short');
    assert.ok(saver.save(fresh));
    const again = createSaver('nightfall-keep');
    assert.deepEqual(again.load(), fresh);
    assert.equal(again.outdated, false);
  } finally { delete globalThis.window; }
});

test('save v21 -> v22: the roads learn the way around every wall', () => {
  const state = createState(4, 'normal', 'graupass');
  state.gold = 500;
  assert.equal(applyAction(state, { type: 'place', building: 'palisade', x: 200, y: 0 }).ok, true);
  const old = JSON.parse(serialize(state));
  old.saveVersion = 21;
  for (const path of old.paths) for (const wall of path.walls) delete wall.detour;
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual(loaded.paths, state.paths);
  assert.ok(loaded.paths[0].walls[0].detour.extra > 0);
});

test('save v23 -> v24: the roads look again, now that buildings block the way around', () => {
  const state = createState(4, 'normal', 'graupass');
  state.gold = 500;
  for (const [building, x, y] of [['palisade', 200, 0], ['house', 200, -70], ['house', 200, 70]]) {
    assert.equal(applyAction(state, { type: 'place', building, x, y }).ok, true);
  }
  const old = JSON.parse(serialize(state));
  old.saveVersion = 23;
  old.paths[0].walls[0].detour = { pts: [], cum: [0], length: 0, extra: 1 }; // the old, short way through the houses
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual(loaded.paths, state.paths);
});

test('an attack outside the view gets its label on the edge where its road comes in', () => {
  const state = createState(4, 'normal', 'graupass');
  const top = 70;
  const { x, y } = attackEntrance(state.paths[state.wave.attacks[0].pathId]);
  // Look far to the left of the entrance: the road comes in from the right edge.
  const camera = { x: x - 2000, y, zoom: 1, viewW: 1180, viewH: 820 };
  const [edge] = offscreenAttacks(state, camera, top, 0);
  assert.equal(edge.arrow, '→');
  assert.equal(edge.alignX, 1);
  assert.equal(edge.left, camera.viewW - THEME.attackEdge.margin);
  assert.ok(Math.abs(edge.top - camera.viewH / 2) < 1, 'level with the road');
  // With the build sheet open, the label stays left of it.
  assert.equal(offscreenAttacks(state, camera, top, 380)[0].left, camera.viewW - 380 - THEME.attackEdge.margin);
  // Below the view: the label sits on the bottom edge, above the buttons.
  const below = offscreenAttacks(state, { ...camera, x, y: y - 2000 }, top, 0)[0];
  assert.equal(below.arrow, '↓');
  assert.equal(below.top, camera.viewH - THEME.attackEdge.bottomPadding);
  assert.equal(below.alignY, 1);
});

test('map signs never cover each other: the first keeps its place, the next steps to the nearest free row', () => {
  const taken = [];
  assert.equal(freeRow(taken, 0, 0, 200, 30, 6), 0, 'the first sign stays');
  assert.equal(freeRow(taken, 40, 10, 200, 30, 6), 46, 'an overlapping sign steps down one row');
  assert.equal(freeRow(taken, 300, 0, 80, 30, 6), 0, 'a sign beside them stays');
  assert.equal(freeRow(taken, 0, 0, 200, 30, 6), -36, 'the third steps up when down is taken');
  assert.equal(freeRow(taken, 0, 30, 200, 30, 6, 20), 102, 'never above the HUD edge, past the taken rows');
  assert.equal(taken.length, 5 * 4);
});

test('QA 15.12.: a map sign under a HUD box (goal box, scout card) moves just below it; a free sign stays', () => {
  const box = [100, 0, 400, 200];
  assert.equal(belowCovers(box, 250, 150, 120, 30, 6), 200 + 6 + 15, 'under the box: just below its bottom edge');
  assert.equal(belowCovers(box, 600, 150, 120, 30, 6), 150, 'beside the box: stays');
  assert.equal(belowCovers(box, 250, 300, 120, 30, 6), 300, 'below the box: stays');
  assert.equal(belowCovers([...box, 0, 210, 500, 300], 250, 150, 120, 30, 6), 300 + 6 + 15, 'a second box below the first: below both');
});

test('the day view frames the village, the night view adds every attack entrance', () => {
  const state = createState(1, 'normal', 'endless');
  const terrain = CONFIG.campaigns.endless.terrain;
  const day = villageBounds(terrain);
  assert.ok(day.maxX < terrain.buildRadius && day.maxX > terrain.buildRadius * 0.7);
  const night = nightViewBounds(state, terrain);
  for (const { pathId } of state.wave.attacks) {
    const { x, y } = attackEntrance(state.paths[pathId]);
    assert.ok(x >= night.minX && x <= night.maxX && y >= night.minY && y <= night.maxY);
  }
});

test('the guide leads through house, tower, night and the first council decree', () => {
  const state = createState(1, 'normal', 'short');
  const meta = { step: 0, seen: [], records: {} };
  assert.equal(campaignUnlocked(meta, 'citadel'), false);
  for (const type of ['house', 'archer']) {
    assert.equal(guideStep(meta).building, type);
    const site = buildTarget(state, type);
    assert.ok(site && applyAction(state, { type: 'place', building: type, x: site.x, y: site.y }).ok);
    assert.equal(advance(meta, 'startNight'), false, 'other actions do not advance');
    assert.ok(advance(meta, type));
  }
  const tower = state.slots.at(-1);
  const road = state.paths[state.wave.attacks[0].pathId];
  assert.ok(Math.hypot(tower.x - front(road).x, tower.y - front(road).y) < CONFIG.buildings.archer.range, 'the tower covers the attacked road');
  for (const event of ['startNight', 'watchNight', 'buyDecree']) assert.ok(advance(meta, event));
  assert.equal(guideStep(meta), undefined);
  assert.equal(campaignUnlocked(meta, 'citadel'), true);
});

test('the campaign is a path: each map opens after the one before it is won', () => {
  const order = CONFIG.campaignOrder;
  assert.deepEqual([...order].sort(), MAPS.filter(id => id !== 'endless').sort(), 'every campaign map is on the path');
  const meta = { step: 0, seen: [], records: {} };
  assert.deepEqual(order.map(id => campaignUnlocked(meta, id)), [true, true, ...Array(order.length - 2).fill(false)]);
  assert.equal(campaignUnlocked(meta, 'endless'), true);
  meta.records['graupass:easy'] = 1;
  assert.deepEqual(order.map(id => campaignUnlocked(meta, id)), [true, true, true, ...Array(order.length - 3).fill(false)], 'Graupass opens Steinkrone');
  meta.records['citadel:hard'] = 2;
  meta.records['ford:normal'] = 3;
  assert.deepEqual(order.map(id => campaignUnlocked(meta, id)), [true, true, true, true, true, ...Array(order.length - 5).fill(false)]);
  assert.equal(order.length, 10, 'ten maps on the campaign path');
});

test('every map has its own face: a story, and the later maps their own season and enemy', () => {
  for (const id of CONFIG.campaignOrder) assert.ok(CONFIG.campaigns[id].story?.length > 20, id);
  const later = ['citadel', 'ford', 'moor', 'frost', 'heath', 'cliff', 'deepwood', 'summit'];
  assert.deepEqual(later.map(id => CONFIG.campaigns[id].terrain.look), ['autumn', 'ford', 'moor', 'winter', 'heath', 'coast', 'deepwood', 'alpine']);
  // The first new enemy of each new map comes in the first two nights.
  const early = (id) => new Set(CONFIG.campaigns[id].waves.slice(0, 2).flatMap(w => w.groups.map(g => g.type)));
  assert.ok(early('ford').has('ram'));
  assert.ok(early('moor').has('bat'));
  assert.ok(early('frost').has('wolf'));
  assert.ok(early('heath').has('shaman'));
  assert.ok(early('cliff').has('ogre'));
  assert.ok(early('deepwood').has('wolf') && early('deepwood').has('bat'));
  // The finale: four roads, two bosses, and an epilogue after the last map.
  const summit = CONFIG.campaigns.summit;
  assert.equal(summit.terrain.roads.length, 4);
  assert.deepEqual(Object.values(summit.siege.bosses), ['hydra', 'king', 'darkness']);
  assert.equal(CONFIG.campaignOrder.at(-1), 'summit');
  assert.ok(summit.epilogue.length > 20);
  assert.equal(CONFIG.campaigns.frost.siege.bosses[CONFIG.campaigns.frost.nights], 'king');
});

test('Kronland is the learning map: each lesson opens its buildings on the day before its night', () => {
  const state = createState(1, 'normal', 'short');
  state.gold = 500;
  const at = (type) => spot(state, type, front(state.paths[0]), 220);
  const barracks = applyAction(state, { type: 'place', building: 'barracks', ...at('barracks') });
  assert.equal(barracks.ok, false);
  assert.match(barracks.reason, /Kaserne öffnet sich vor Nacht 3/);
  const p = front(state.paths[0]);
  const wall = applyAction(state, { type: 'buildWallLine', start: { x: p.x - p.uy * 90, y: p.y + p.ux * 90 }, end: { x: p.x + p.uy * 90, y: p.y - p.ux * 90 } });
  assert.match(wall.reason, /Palisade öffnet sich vor Nacht 2/);
  assert.equal(state.gold, 500, 'a refused wall costs nothing');
  assert.equal(lessonFor(state), null);
  assert.ok(place(state, 'archer', front(state.paths[1])), 'house and tower are open from the start');
  state.night = 2;
  assert.deepEqual(lessonFor(state).buildings, ['palisade']);
  assert.ok(applyAction(state, { type: 'buildWallLine', start: { x: p.x - p.uy * 90, y: p.y + p.ux * 90 }, end: { x: p.x + p.uy * 90, y: p.y - p.ux * 90 } }).ok);
  const opened = CONFIG.campaigns.short.lessons.flatMap(l => l.buildings);
  assert.equal(new Set(opened).size, opened.length, 'every building opens once');
  for (const id of MAPS.filter(id => id !== 'short')) {
    for (const type of Object.keys(CONFIG.buildings)) assert.equal(buildingNight(createState(1, 'normal', id), type), 1, id);
  }
});

test('Graupass night 1: the lesson shows a ready wall line across tonight\'s road that closes it', () => {
  const state = createState(1, 'normal', 'graupass');
  const lesson = lessonFor(state);
  assert.equal(lesson.title, 'Neu: Mauerzug');
  assert.equal(buildingNight(state, 'palisade'), 1, 'the lesson opens nothing: the wall is free from the start');
  const pathId = state.wave.attacks[0].pathId;
  const plan = suggestWallLine(state, pathId);
  assert.equal(plan.reason, undefined);
  assert.equal(plan.sites.length, 1, 'one road, one gate in the wall');
  const gold = state.gold;
  assert.ok(applyAction(state, { type: 'buildWallLine', start: plan.start, end: plan.end }).ok);
  assert.equal(state.gold, gold - plan.cost);
  assert.ok(state.paths[pathId].walls.length, 'tonight\'s road now has a wall');
  state.night = 2;
  assert.equal(lessonFor(state), null, 'the card shows on the first day only');
});

test('the suggested wall line moves along the road when the front is taken, and names why when it cannot be built', () => {
  const state = createState(1, 'normal', 'graupass');
  const pathId = state.wave.attacks[0].pathId;
  const first = suggestWallLine(state, pathId);
  assert.ok(place(state, 'archer', first.sites[0]), 'a tower on the front spot');
  const moved = suggestWallLine(state, pathId);
  assert.equal(moved.reason, undefined);
  assert.notDeepEqual(moved.sites[0], first.sites[0]);
  state.gold = 0;
  assert.match(suggestWallLine(state, pathId).reason, /Gold/);
});

test('save v22 -> v23: a bought Schatzkammer becomes the Bauhütte', () => {
  const state = createState(4, 'normal', 'graupass');
  const old = JSON.parse(serialize(state));
  old.saveVersion = 22;
  old.council.decrees = { tax: true, trade: true, treasury: true };
  const loaded = deserialize(JSON.stringify(old));
  assert.deepEqual(loaded.council.decrees, { tax: true, trade: true, builders: true });
});

test('Klippenwacht: the sea blocks building and names itself', () => {
  const state = openAll(createState(1, 'normal', 'cliff'));
  const terrain = CONFIG.campaigns.cliff.terrain;
  assert.equal(groundAt(terrain, 700, 0), 'water');
  assert.match(inspectSite(state, 'house', 700, 0).reason, /Meer/);
  assert.equal(inspectSite(state, 'house', -120, -230).reason ?? null, null, 'the cliff top is free ground');
});

test('Balance 10.12.: on Graupass the second act asks something – the siege village wins, but loses buildings in nights 6–12', () => {
  const firstSiege = CONFIG.campaigns.graupass.waves.length + 1;
  for (const seed of [1, 3, 7]) {
    const state = createState(seed, 'normal', 'graupass');
    playGame(state, siegeBot, firstSiege - 1);
    const before = state.stats.lost;
    playGame(state, siegeBot);
    assert.equal(state.phase, 'won', `seed ${seed} fell in night ${state.night}`);
    assert.ok(state.stats.lost - before >= 1, `seed ${seed}: no building lost in the siege`);
  }
});

test('Balance 14.12.: on Dornwald the pressure lasts – siegeBot wins, but the keep is hit after night 9 (below 85 % HP in two of three games)', () => {
  let deep = 0;
  for (const seed of [1, 3, 7]) {
    const state = createState(seed, 'normal', 'deepwood');
    playGame(state, siegeBot, 9);
    let low = 1;
    while (state.phase === 'day') {
      siegeBot.day(state);
      runNight(state, s => { low = Math.min(low, s.castle.hp / s.castle.maxHp); });
    }
    assert.equal(state.phase, 'won', `seed ${seed} fell in night ${state.night}`);
    assert.ok(low < 1, `seed ${seed}: keep never hit after night 9`);
    if (low < 0.85) deep++;
  }
  assert.ok(deep >= 2, `keep below 85 % in ${deep} of 3 games`);
});
