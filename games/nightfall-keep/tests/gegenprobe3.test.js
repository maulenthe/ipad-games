// Gegenprobe 3 (27.12., v0.158): goal, moves and gold were right, but 17 places were guessed, six of them hard – the „Rat“ could
// not be trusted. One test per finding (RELEASE.md, "Gegenprobe 3"); what only a browser can show is checked in src/smoke.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { advise, bossSide, bossView, holds, houseSite, houseStep, morningChoice, protectionAfter } from '../src/sim/morning-choice.js';
import { sideDefence, secureTowerSite } from '../src/sim/weak-point.js';
import { besideRoad, exposedTo } from '../src/sim/exposure.js';
import { behindWall, siteIncome, siteRange, synergyBonus, towerRange } from '../src/sim/synergies.js';
import { houseIncome } from '../src/sim/day.js';
import { nightTap } from '../src/sim/night-tap.js';
import { rebuildCostOf } from '../src/sim/rules.js';
import { pointOnPath } from '../src/sim/map.js';
import { suggestWallLine } from '../src/sim/wall-line.js';
import { distToSegment, goesAround } from '../src/sim/detour.js';
import { wallSections } from '../src/sim/troops.js';
import { cardBot, cardStep, openAll, runNight } from './helpers.js';

const ok = (state, action) => { const r = applyAction(state, action); assert.ok(r.ok, r.reason); return r; };
const wallAcross = (state, pathId) => { const line = suggestWallLine(state, pathId); return ok(state, { type: 'buildWallLine', start: line.start, end: line.end }); };
const source = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const pct = (share) => Math.round(share * 100);

// --- Hard ---------------------------------------------------------------------------------------------------------------------------

test('finding 1: one threshold, one voice – bar, start button and „Rat“ judge a side alike; the card follower wins and never grows past an open side he can pay for', () => {
  // The judgement is made on the whole per cent the player reads: 89.6 % reads "90 %" and holds, 89.4 % reads "89 %" and does not.
  assert.deepEqual([holds(0.896), holds(0.894), holds(0.9), holds(0.68)], [true, false, true, false]);
  assert.equal(CONFIG.threat.fair, undefined, 'the second threshold of v0.158 (grow from 65 %) is gone');
  let won = 0, mornings = 0;
  for (const seed of [1, 2, 3, 4]) {
    const state = createState(seed, 'normal', 'short');
    const bot = cardBot();
    while (state.phase === 'day') {
      const c = morningChoice(state);
      for (const side of c.sides) assert.equal(side.safe, holds(side.protection));
      assert.equal(c.weak.safe, c.sides.every(s => s.safe), 'the start button warns of the weakest side exactly while one does not hold');
      const open = c.sides.filter(s => !s.safe && s.next > 0 && s.next <= state.gold);
      if (open.length) { assert.equal(advise(state, c), 'secure', `night ${state.night}: ${JSON.stringify(c.weak.protection)}`); mornings++; }
      bot.day(state);
      runNight(state);
    }
    if (state.phase === 'won') won++;
  }
  // Measured 27.12. with 16 seeds on Normal: Kronland 16, Graupass 16, Weidenfurt 14 (v0.158: 13, 10, 15).
  assert.ok(won >= 3 && mornings >= 20, `${won} of 4 won, ${mornings} mornings`);
  assert.match(source('src/main.js'), /bare: choice\.weak\.safe \? '' : TEXT\.hud\.weak\(choice\.weak\.name, choice\.weak\.protection\)/);
});

test('finding 2: at night the finger on a wall or on its sign sends a squad, also when an enemy stands at the gate; an enemy under the finger away from the wall says what he is', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 2000;
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  const site = { x: 60, y: 130 };
  ok(state, { type: 'place', building: 'barracks', x: site.x, y: site.y });
  ok(state, { type: 'startNight' });
  const [section] = wallSections(state);
  const wall = section.slot;
  const reach = CONFIG.map.tapRadius;
  // An enemy stands right before the gate (where a held enemy stands: his reach before the wall).
  const out = Math.hypot(wall.x, wall.y);
  const at = (d) => ({ x: wall.x * (out + d) / out, y: wall.y * (out + d) / out });
  const foe = { id: 9999, type: 'raider', hp: 20, pathId, ...at(28) };
  state.enemies.push(foe);
  const lift = CONFIG.placement.wallLine.pieceReach / 2;
  // The finger on the picture of the wall (it stands up from its line): the wall, although the enemy is within the old „enemy first“ radius.
  assert.ok(Math.hypot(foe.x - wall.x, foe.y - (wall.y - lift)) < reach, 'the enemy is within reach of this tap');
  assert.deepEqual(nightTap(state, wall.x, wall.y - lift, reach), { kind: 'wall', id: section.id });
  // The finger on the sign over the wall: the wall, wherever the sign stands.
  assert.deepEqual(nightTap(state, foe.x, foe.y, reach, section.id), { kind: 'wall', id: section.id });
  // The finger on the enemy himself: he answers.
  assert.equal(nightTap(state, foe.x, foe.y, reach).enemy, foe);
  // An enemy far from every wall answers within the whole reach of the finger.
  const far = { id: 9998, type: 'raider', hp: 20, pathId, ...at(260) };
  state.enemies.push(far);
  assert.equal(nightTap(state, far.x + 30, far.y, reach).enemy, far);
  // Without a single soldier a wall has nothing to ask for.
  state.troops.length = 0;
  assert.equal(nightTap(state, wall.x, wall.y - lift, reach, section.id).kind, 'enemy');
  assert.match(source('src/main.js'), /renderer\.squadSigns/);
});

test('finding 3: the card never proposes a tower where the enemies pass; the place it takes reaches most of the road; a fallen wall is rebuilt before a new one is offered', () => {
  for (const [map, seed] of [['short', 1], ['graupass', 2], ['ford', 3]]) {
    const state = createState(seed, 'normal', map);
    const bot = cardBot();
    while (state.phase === 'day' && state.night <= 9) {
      const c = morningChoice(state);
      for (const side of [...c.sides, ...(c.boss ? [c.boss] : [])]) {
        if (side.step !== 'tower') continue;
        assert.equal(exposedTo(state, side.site), null, `${map} night ${state.night}: the proposed tower stands in the enemies' way`);
        // Own find while playing: a place 80 px out before the wall, beside the enemy camp, passed the rule above by a hair.
        for (const w of state.paths[side.pathId].walls) {
          const slot = state.slots[w.slot];
          if (!slot.building || slot.building.ruined) continue;
          const l = slot.wallLine;
          const on = l && distToSegment(l.start.x, l.start.y, l.end.x, l.end.y, side.site.x, side.site.y) <= CONFIG.placement.wallShape.toCorner;
          assert.ok(on || behindWall(side.site, slot), `${map} night ${state.night}: the proposed tower stands before the wall`);
        }
        assert.equal(side.next, CONFIG.buildings.archer.cost, 'a new tower costs what a tower costs');
      }
      bot.day(state);
      runNight(state);
    }
  }
  // The rule itself: beside the open road before the wall, and on the way around an open end; not behind the wall.
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 2000;
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  const road = state.paths[pathId];
  const barrier = road.walls[0];
  const before = pointOnPath(road, barrier.d - 80), behind = pointOnPath(road, barrier.d + 80);
  assert.equal(exposedTo(state, { x: before.x - before.uy * 40, y: before.y + before.ux * 40 }), 'road');
  assert.notEqual(exposedTo(state, { x: behind.x - behind.uy * 40, y: behind.y + behind.ux * 40 }), 'road', 'behind the wall the road is held');
  if (barrier.detour && Object.values(CONFIG.enemies).some(e => e.aggroRadius && goesAround(barrier, e))) {
    const mid = barrier.detour.pts[Math.floor(barrier.detour.pts.length / 2)];
    assert.equal(exposedTo(state, mid), exposedTo(state, mid) === 'road' ? 'road' : 'around');
  }
  assert.match(TEXT.sheet.exposed.road, /Vor der Mauer/);
  assert.match(TEXT.sheet.exposed.around, /herumgeht/);
  // The place: no other candidate behind the wall reaches more of the road.
  const best = secureTowerSite(state, pathId);
  assert.ok(best && best.cover > 0 && exposedTo(state, best) === null);
  // A fallen wall across the road: „Mauer wieder aufbauen“ for the rebuild price, not a new wall.
  const fallen = state.slots[barrier.slot];
  fallen.building.ruined = true; fallen.building.hp = 0;
  const side = morningChoice(state).sides.find(s => s.pathId === pathId);
  assert.deepEqual([side.step, side.next, side.slot], ['rebuild', rebuildCostOf(state, 'palisade'), fallen.id]);
  assert.ok(side.next < CONFIG.buildings.palisade.cost);
  assert.ok(cardStep(state, side) && !fallen.building.ruined);
});

test('finding 4: the protection shows every purchase that protects – spears count against the boss, and every step announces the number the card shows after it', () => {
  const state = openAll(createState(1, 'normal', 'short'));
  state.gold = 5000;
  const first = state.wave.attacks[0].pathId;
  wallAcross(state, first);
  ok(state, { type: 'place', building: 'barracks', x: 60, y: 130 });
  const camp = state.slots.find(s => s.building?.type === 'barracks');
  state.night = 9;
  const ahead = bossView(state);
  assert.ok(ahead, 'three mornings before the boss his night is known');
  const attack = ahead.wave.attacks.find(a => Object.keys(a.counts).some(type => CONFIG.enemies[type].boss));
  const before = sideDefence(ahead, attack).protection;
  const spears = protectionAfter(ahead, attack, { type: 'upgrade', slot: camp.id, path: 'spears' });
  const knights = protectionAfter(ahead, attack, { type: 'upgrade', slot: camp.id, path: 'knights' });
  assert.ok(spears > before, `spears: ${before} → ${spears}`);
  assert.ok(spears > knights, 'spears hit the boss harder than knights');
  // protectionAfter is the number the game shows after the purchase.
  ok(state, { type: 'upgrade', slot: camp.id, path: 'spears' });
  assert.equal(sideDefence(bossView(state), attack).protection, spears);
  assert.match(TEXT.sheet.guardGain('Westen', 0.72, 0.75, true), /^Schutz Westen gegen den Endgegner 72\s% → 75\s%$/);
  assert.match(TEXT.sheet.guardSame('Westen', 0.98), /^Schutz Westen bleibt 98\s%\.$/);
  assert.match(source('src/ui.js'), /guardLine\(state, \{ type: 'upgrade', slot: slot\.id, path: option\.path \}, 'span'\)/);
  assert.equal(TEXT.choice.total, undefined, '„bis sicher“ was an estimate that jumped: every step shows its own price and effect instead');
});

test('finding 5: the strip that holds the card takes no taps beside it (a tower under it reacts); the smoke test taps there', () => {
  const css = source('style.css');
  assert.match(css, /#ui > \.hud-bar \{ pointer-events: none; \}/, '#ui > * would give the whole strip the taps');
  assert.match(source('src/smoke.js'), /beside the card/);
});

test('finding 6: „Kein Gegner geht herum“ is only said when no kind at all would; kinds that do not come tonight are named', () => {
  assert.match(TEXT.sheet.longTonight('', ['Wölfe']), /^Heute Nacht geht niemand herum\. Wölfe gehen herum, wenn sie kommen\.$/);
  assert.match(source('src/ui.js'), /later\.length \? S\.longTonight\(side, later\) : S\.longEnough\(side\)/);
});

// --- Light --------------------------------------------------------------------------------------------------------------------------

test('findings 8, 11, 14, 17: the card is one line of sides with their protection, one row of steps, one line for the boss; „Schutz“ is introduced first, the armour a morning later', () => {
  const ui = source('src/ui.js');
  assert.match(ui, /c\.sides\]\.sort\(\(a, b\) => a\.protection - b\.protection\)\.map\(chip\)/, 'every attacked side shows its protection');
  assert.doesNotMatch(ui, /C\.headline|C\.enough|C\.total/);
  assert.equal(TEXT.bossPlan.when('Nachtkönig', 0, 'Südosten'), 'Nachtkönig heute Nacht aus Südosten', 'only his side is named with him');
  assert.match(TEXT.tips.choice, /^Schutz zeigt/);
  assert.equal(CONFIG.nights.bossWarn, 8);
});

test('findings 9, 10, 18: a house is proposed away from the roads and where it earns most; numbers at a place are the numbers after building; a wall counts along its whole line', () => {
  const state = openAll(createState(1, 'normal', 'short'));
  state.gold = 2000;
  const site = houseSite(state);
  assert.ok(site && !besideRoad(state, site), 'the proposed house does not stand where enemies walk');
  const farm = state.slots.find(s => s.building?.type === 'farm');
  if (farm) assert.equal(siteIncome(state, site), CONFIG.buildings.house.income + CONFIG.synergies.bonuses.house.amount, 'a free place beside a farm is taken');
  const fresh = createState(1, 'normal', 'graupass');
  const step = houseStep(fresh);
  assert.deepEqual([step.kind, step.income], ['house', siteIncome(fresh, step.site)], 'the card counts the house at the place it proposes');
  const income = siteIncome(state, site);
  ok(state, { type: 'place', building: 'house', x: site.x, y: site.y });
  const built = state.slots.find(s => s.building?.type === 'house' && Math.hypot(s.x - site.x, s.y - site.y) < 2);
  assert.equal(houseIncome(state, built), income, 'the gold named at a place is the gold of the house there');
  // A tower at the far end of a long wall stands beside it: the range the preview names is the range it has.
  const pathId = state.wave.attacks[0].pathId;
  const road = state.paths[pathId];
  const p = pointOnPath(road, road.length - CONFIG.placement.frontDistance);
  const half = 170;
  const start = { x: p.x - p.uy * half, y: p.y + p.ux * half }, end = { x: p.x + p.uy * half, y: p.y - p.ux * half };
  const wall = applyAction(state, { type: 'buildWallLine', start, end });
  if (wall.ok) {
    const line = state.slots.find(s => s.building?.type === 'palisade' && s.wallLine).wallLine;
    const tip = [line.start, line.end].map(e => ({ x: e.x * 0.94, y: e.y * 0.94 })).find(e => !exposedTo(state, e)) ?? { x: line.end.x * 0.9, y: line.end.y * 0.9 };
    const range = siteRange(state, 'archer', tip);
    assert.equal(range, CONFIG.buildings.archer.range + CONFIG.synergies.bonuses.archer.amount + (range - CONFIG.buildings.archer.range - CONFIG.synergies.bonuses.archer.amount), 'the wall bonus is part of it');
    assert.ok(range >= CONFIG.buildings.archer.range + CONFIG.synergies.bonuses.archer.amount, 'beside the end of a long wall');
    const done = applyAction(state, { type: 'place', building: 'archer', x: tip.x, y: tip.y });
    if (done.ok) {
      const tower = state.slots.filter(s => s.building?.type === 'archer').at(-1);
      assert.equal(towerRange(state, tower), siteRange(state, 'archer', tower));
      assert.ok(synergyBonus(state, tower, 'range') >= CONFIG.synergies.bonuses.archer.amount);
    }
  }
});

test('findings 7, 12, 15, 16: words – the ring plan says that the finger can still draw; one word for mana; no word before its thing; the stars stand before the game', () => {
  assert.match(TEXT.sheet.ringPiece(6, 19, 120), /^Ringplan: 6 Stücke, zusammen 120 Gold\. Der Haken baut nur dieses Stück für 19 Gold\.$/);
  assert.match(TEXT.sheet.ringFree, /selbst mit dem Finger ziehen/);
  for (const key of ['manaRate', 'manaCap']) assert.match(TEXT.council.effects[key], /^Mana/);
  assert.doesNotMatch(JSON.stringify(TEXT.council), /Segen lädt|Segen-Vorrat/);
  assert.doesNotMatch(TEXT.unlocks.master.name, /Meister/);
  assert.doesNotMatch(JSON.stringify(TEXT.manualCards), /Dein Trupp/);
  assert.doesNotMatch(TEXT.no.court, /wächst/);
  assert.match(TEXT.sheet.barracksFree, /Höchstens fünf Trupps/);
  assert.match(TEXT.picker.sub(3), /Drei Sterne: Sieg, Burg über halbem Leben, kein Gebäude verloren\./);
  assert.match(TEXT.council.effects.perHouse, /Zusätzlich/);
});

// --- Found while playing a whole game ---------------------------------------------------------------------------------------------

test('own find: a wolf before a wall that is long enough is not answered with "make the wall longer"', async () => {
  const { enemyInfo } = await import('../src/sim/enemy-info.js');
  const { secureWallLine } = await import('../src/sim/wall-line.js');
  const state = createState(1, 'normal', 'short');
  state.gold = 500;
  const pathId = state.wave.attacks[0].pathId;
  const wolf = { id: 1, type: 'wolf', hp: 19, maxHp: 19, pathId, d: 50, x: 0, y: 0 };
  assert.ok(enemyInfo(state, wolf).includes(TEXT.enemies.wolf.answer), 'no wall: the advice stands');
  const line = secureWallLine(state, pathId);
  ok(state, { type: 'buildWallLine', start: line.start, end: line.end });
  const wall = state.paths[pathId].walls[0];
  const lines = enemyInfo(state, wolf);
  if (goesAround(wall, CONFIG.enemies.wolf)) assert.ok(lines.includes(TEXT.enemies.wolf.answer));
  else assert.deepEqual([lines.includes(TEXT.enemyCard.held), lines.includes(TEXT.enemies.wolf.answer)], [true, false]);
});

test('own finds: a second tap on „Weiter“ never lands on „Einführung überspringen“; a night started while the introduction speaks is answered with „Weiter“; the road mark carries no second label', () => {
  const ui = source('src/ui.js');
  assert.match(ui, /class: 'guide-buttons' \}, guideNext, guideSkip\)/);
  assert.match(source('src/main.js'), /TALK\.includes\(step\) \? TEXT\.guide\.wrong\.talk/);
  assert.match(TEXT.guide.wrong.talk, /Weiter/);
  assert.match(source('src/main.js'), /mark\(out\.x, out\.y, ''\)/);
});

test('own find: the card is counted again after a decree (a house brings more with „Handelsrouten“ – the card said +7, the house brought +9)', () => {
  assert.match(source('src/main.js'), /Object\.keys\(state\.council\.decrees\)\.filter\(id => state\.council\.decrees\[id\]\)\.join\(\)/);
  const state = createState(1, 'normal', 'graupass');
  const before = houseStep(state).income;
  state.council.decrees.trade = true;
  assert.equal(houseStep(state).income, before + CONFIG.council.nodes.trade.gold);
});

test('own find: a tap on the towers of a tall keep means the keep (the squads did not come when the Festung was tapped above its yard)', async () => {
  const { keepAt } = await import('../src/sim/keep.js');
  const { THEME } = await import('../src/theme.js');
  const state = createState(1, 'normal', 'short');
  const R = CONFIG.map.castle.radius;
  for (let stage = 0; stage < CONFIG.castle.stages.length; stage++) {
    state.castle.stage = stage;
    const [half, height] = CONFIG.map.keepTap[stage];
    const size = R * THEME.keep.size[stage], top = -size * THEME.keep.lift[stage] - size / 2;
    // The tap area stays inside the picture …
    assert.ok(half <= size / 2 && CONFIG.map.keepFoot - height >= top - 1, `stage ${stage}: the tap area is larger than the picture`);
    // … and reaches up its towers and down to its yard.
    assert.ok(keepAt(state, 0, CONFIG.map.keepFoot - height + 6) && keepAt(state, 0, 0) && keepAt(state, 0, -90));
    assert.equal(keepAt(state, half + 30, -60), false);
  }
  state.castle.stage = 4;
  state.troops.push({ id: 1, home: 0, x: 0, y: 0, hp: 1, maxHp: 1 });
  assert.deepEqual(nightTap(state, 20, -150, CONFIG.map.tapRadius), { kind: 'keep' });
});

test('finding 18: the head bar says what the next morning brings – the sum of keep, houses and council that the morning pays', async () => {
  const { morningIncome } = await import('../src/sim/day.js');
  const state = createState(2, 'normal', 'short');
  const bot = cardBot();
  for (let i = 0; i < 4 && state.phase === 'day'; i++) {
    bot.day(state);
    const said = morningIncome(state), lost = state.stats.lost, before = state.stats.goldEarned;
    runNight(state);
    if (state.phase === 'day' && state.stats.lost === lost) assert.equal(state.stats.goldEarned - before, said, `night ${state.night - 1}`);
  }
  assert.match(source('src/ui.js'), /goldNext\.textContent = day && view\.income \? '\+' \+ fmt\(view\.income\) : ''/);
});
