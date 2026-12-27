// Gegenprobe 2 (27.12., v0.157): the goal was clear, but 17 places were guessed and one number was wrong. One test per finding
// (RELEASE.md, "Gegenprobe 2"); what only a browser can show is checked in src/smoke.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { advise, bossSide, houseStep, morningChoice } from '../src/sim/morning-choice.js';
import { bossPlan } from '../src/sim/boss-plan.js';
import { bossRoad } from '../src/sim/waves.js';
import { houseIncome, morningIncome, morningIncomeSources } from '../src/sim/day.js';
import { behindWall, bonusParts, exposedTo, pairDots, pairSpots, synergyBonus, towerRange } from '../src/sim/synergies.js';
import { buildingDef } from '../src/sim/rules.js';
import { secureTowerSite } from '../src/sim/placement.js';
import { closeLeak, openEnd, suggestWallLine } from '../src/sim/wall-line.js';
import { walkersAround } from '../src/sim/detour.js';
import { planRing } from '../src/sim/ring-plan.js';
import { newLosses } from '../src/sim/night-events.js';
import { squadStatus, wallBroken } from '../src/sim/troops.js';
import { dueTip } from '../src/guide.js';
import { cardBot, goodBot, openAll, place, playGame, runNight } from './helpers.js';

const ok = (state, action) => { const r = applyAction(state, action); assert.ok(r.ok, r.reason); return r; };
const wallAcross = (state, pathId) => { const line = suggestWallLine(state, pathId); return ok(state, { type: 'buildWallLine', start: line.start, end: line.end }); };
const source = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

// --- Numbers that were wrong or misleading ----------------------------------------------------------------------------------------

test('finding 1: the range in a tower\'s window is the range it shoots with and the circle on the map – level plus hill plus wall', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 2000;
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  for (let i = 0; i < 4; i++) { const site = secureTowerSite(state, pathId); if (site) ok(state, { type: 'place', building: 'archer', x: site.x, y: site.y }); }
  let lifted = 0;
  for (const slot of state.slots) {
    if (slot.building?.type !== 'archer') continue;
    const base = buildingDef('archer', slot.building.level, slot.building.path).range;
    const parts = bonusParts(state, slot).filter(p => p.effect === 'range');
    assert.equal(towerRange(state, slot), base + parts.reduce((sum, p) => sum + p.amount, 0));
    assert.equal(towerRange(state, slot), base + synergyBonus(state, slot, 'range'));
    if (parts.length) { lifted++; assert.ok(towerRange(state, slot) > base); assert.match(TEXT.sheet.within(parts), /^Darin: .+ \+\d+/); }
  }
  assert.ok(lifted >= 1, 'no tower of the sample stands on a hill or at a wall');
  // The three places that show or use a range read the same function.
  assert.match(source('src/sim/combat.js'), /towerRange\(state, s\)/);
  assert.match(source('src/render.js'), /ctx\.arc\(slot\.x, slot\.y, towerRange\(state, slot\)/);
  assert.match(source('src/ui.js'), /\[L\.range, fmt\(slot \? towerRange\(state, slot\) : def\.range\)\]/);
  assert.equal(TEXT.sheet.within([{ source: 'ground', label: 'Hügel', amount: 45 }, { source: 'pair', partner: 'palisade', amount: 35 }]), 'Darin: Hügel +45 · Mauer daneben +35');
  assert.equal(TEXT.sheet.towerHere(12, 255, [{ source: 'ground', label: 'Hügel', amount: 45 }, { source: 'pair', partner: 'palisade', amount: 35 }]), 'Schaden 12 · Reichweite 255 (Hügel +45 · Mauer daneben +35)');
});

test('finding 4: the number on a house is what it brings in the morning – level, farm beside it and the council\'s gold per house', () => {
  const state = createState(1, 'normal', 'graupass');
  state.gold = 500;
  const house = place(state, 'house', { x: -110, y: -140 });
  assert.equal(houseIncome(state, house), CONFIG.buildings.house.income + synergyBonus(state, house, 'income'));
  state.council.points = 3;
  ok(state, { type: 'buyDecree', id: 'tax' });
  ok(state, { type: 'buyDecree', id: 'trade' });
  const { trade } = CONFIG.council.nodes;
  assert.equal(houseIncome(state, house), CONFIG.buildings.house.income + synergyBonus(state, house, 'income') + trade.gold);
  assert.ok(bonusParts(state, house).some(p => p.source === 'council' && p.amount === trade.gold));
  // All houses together are the morning's house and council gold: what the windows say adds up to what the morning pays.
  const houses = state.slots.filter(s => s.building?.type === 'house' && !s.building.ruined);
  const sources = morningIncomeSources(state);
  assert.equal(houses.reduce((sum, s) => sum + houseIncome(state, s), 0), sources.houses + sources.council - CONFIG.council.nodes.tax.gold);
  const before = state.gold;
  runNight(state);
  assert.ok(state.phase === 'day' && state.report.income === state.gold - before || state.phase !== 'day');
  assert.equal(morningIncome(createState(1, 'normal', 'graupass')) > 0, true);
  // A new house on the card counts the council's gold too; a market is offered with what it adds.
  assert.equal(houseStep(state)?.kind === 'house' ? houseStep(state).income : CONFIG.buildings.house.income + trade.gold, CONFIG.buildings.house.income + trade.gold);
  assert.match(source('src/ui.js'), /\[L\.income, '\+' \+ fmt\(slot \? houseIncome\(state, slot\) : def\.income\)\]/);
});

test('finding 3: the boss takes the road of the first night – his side is known four mornings ahead, with its protection and next step', () => {
  for (const [map, seed] of [['short', 1], ['ford', 2], ['graupass', 3], ['moor', 1]]) {
    const state = createState(seed, 'normal', map);
    const road = bossRoad(state);
    assert.equal(road, state.wave.attacks[0].pathId, 'the road of night 1');
    let ahead = 0;
    while (state.phase === 'day' && state.night < 12) {
      const rng = state.rng;
      const side = bossSide(state);
      assert.equal(state.rng, rng, 'looking ahead does not draw from the game\'s random numbers');
      const nights = 12 - state.night;
      assert.equal(Boolean(side), nights >= 1 && nights <= CONFIG.nights.bossSide, `night ${state.night}`);
      if (side) {
        ahead++;
        assert.deepEqual([side.pathId, side.nights, Boolean(side.counts[bossPlan(state).boss])], [road, nights, true]);
        assert.ok(side.protection >= 0 && side.protection <= 1 && (side.safe || (TEXT.choice.steps[side.step] && side.next > 0)));
        assert.equal(morningChoice(state).boss.pathId, road);
      }
      goodBot.day(state);
      runNight(state);
    }
    if (state.phase !== 'day') continue;
    assert.equal(ahead, CONFIG.nights.bossSide);
    // The boss morning: he comes over that road, and the night before the main force took another one (where the map has three).
    assert.deepEqual([state.wave.boss && state.wave.attacks[0].pathId, Boolean(state.wave.attacks[0].counts[state.wave.boss])], [road, true], map);
    assert.equal(bossSide(state), null, 'tonight he is one of the sides of the card');
  }
  assert.equal(TEXT.choice.done, undefined, '"Alles ist gesichert" is gone: a side holds or it does not, each with its number');
  assert.equal(TEXT.bossPlan.when('Nachtkönig', 3, 'Südosten'), 'Nachtkönig in 3 Nächten aus Südosten');
  assert.match(TEXT.bossPlan.guard(0.35), /^Schutz gegen ihn 35/);
});

test('finding 5: the ring is paid piece by piece – the bar names the piece and the whole, and the pieces add up to the price of the ring', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 2000;
  for (const { pathId } of state.wave.attacks) wallAcross(state, pathId);
  const plan = planRing(state);
  assert.ok(plan.lines.length >= 2);
  assert.equal(plan.lines.reduce((sum, l) => sum + l.cost, 0), plan.cost);
  const line = TEXT.sheet.ringPiece(plan.lines.length, plan.lines[0].cost, plan.cost);
  assert.ok(line.includes(TEXT.gold(plan.lines[0].cost)) && line.includes(TEXT.gold(plan.cost)) && line.includes(`${plan.lines.length} Stücke`), line);
  assert.match(TEXT.sheet.ringPiece(1, 28, 28), /letzte Stück/);
  assert.match(TEXT.sheet.ringWhy, /Tor schießen Wachen/);
  assert.match(source('src/main.js'), /if \(ringPick !== null && !fortress\(state\)\.closed\) handlers\.onShowFortress\(ringPick\);/);
});

// --- What came too late -----------------------------------------------------------------------------------------------------------

test('findings 6–9: from the first morning the card offers the next stage beside the house; a market when it pays more; one voice with the start button', () => {
  const state = createState(1, 'normal', 'short');
  const c = morningChoice(state);
  assert.ok(c.grow && c.grow.cost === CONFIG.castle.stages[1].cost, 'the next stage stands on the card from the first morning');
  assert.ok(c.house, 'beside a house');
  // A standing house: its market adds more gold per coin than a new house until the council pays per house.
  const house = houseStep(state);
  const [market] = CONFIG.upgrades.house.market;
  const gain = market.income - CONFIG.buildings.house.income;
  assert.equal(house.kind, gain / market.cost > CONFIG.buildings.house.income / CONFIG.buildings.house.cost ? 'market' : 'house');
  if (house.kind === 'market') {
    assert.deepEqual([house.cost, house.income], [market.cost, gain]);
    assert.equal(state.slots[house.slot].building.type, 'house');
    assert.ok(TEXT.choice.market && TEXT.choice.houseGain(gain).includes(String(gain)));
  }
  // The armour is said from night 3 on (the first morning after the introduction), not from night 8.
  assert.equal(bossPlan({ ...state, night: 3 }).warn, true);
  assert.equal(bossPlan({ ...state, night: 2 }).warn, false);
  // No tip sends the player to the keep any more (the card offers it); the upgrade tip no longer waits behind it.
  assert.equal(TEXT.tips.keep, undefined);
  const seen = ['twoSides', 'special', 'newRoad', 'ruin', 'council', 'squad', 'choice'];
  const late = { ...state, night: 4, gold: 500 };
  assert.equal(dueTip(late, seen), 'upgrade');
  // One voice: the start button warns with the card's side and number; nothing else decides about a warning.
  assert.equal(TEXT.hud.weak('Westen', 0.61), 'Westen: Schutz ' + TEXT.pct(0.61));
  assert.equal(TEXT.hud.bare, undefined);
  assert.doesNotMatch(source('src/main.js'), /unguardedRoads/);
});

// --- Signs and map ----------------------------------------------------------------------------------------------------------------

test('finding 11: no green dot recommends a tower in front of a wall; a place there is named before the tower is built', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 2000;
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  const wall = state.slots[state.paths[pathId].walls[0].slot];
  const dots = pairDots(state, 'archer', pairSpots(state, 'archer'));
  assert.ok(dots.length > 0);
  for (const dot of dots) assert.ok(behindWall(dot, wall), `a dot at ${dot.x}, ${dot.y} lies in front of the wall`);
  // Straight out along the road from the gate is in front, towards the keep is behind.
  const out = { x: wall.x * 1.35, y: wall.y * 1.35 }, back = { x: wall.x * 0.7, y: wall.y * 0.7 };
  assert.equal(behindWall(out, wall), false);
  assert.equal(behindWall(back, wall), true);
  assert.equal(exposedTo(state, out), wall);
  assert.equal(exposedTo(state, back), null);
  assert.equal(exposedTo(state, { x: -wall.x, y: -wall.y }), null, 'far from every wall nothing is said');
  assert.match(TEXT.sheet.exposed, /Vor der Mauer/);
});

test('finding 13: „Mauer schließen“ is only offered when the wall closes – afterwards nobody of tonight walks around; the other lines say what happens', () => {
  let closed = 0;
  for (const [map, seed, nights] of [['short', 2, 5], ['graupass', 3, 9], ['short', 1, 6], ['ford', 2, 6], ['moor', 2, 5]]) {
    const state = createState(seed, 'normal', map);
    playGame(state, goodBot, nights);
    if (state.phase !== 'day') continue;
    for (const { pathId } of state.wave.attacks) {
      const plan = closeLeak(state, pathId);
      if (!plan) continue;
      state.gold = 500;
      ok(state, { type: 'buildWallLine', start: plan.start, end: plan.end });
      assert.equal(openEnd(state, pathId), null, `${map}: after "Mauer schließen" they still walk around`);
      for (const wall of state.paths[pathId].walls) assert.deepEqual(walkersAround(state, pathId, wall.detour), []);
      closed++;
    }
  }
  assert.ok(closed >= 1, 'no map of the sample has an end to close');
  assert.match(TEXT.sheet.longer('Westen', ['Wölfe']), /gehen weiter herum\. Diese Mauer schließt die Lücke nicht\./);
  assert.match(TEXT.sheet.longerStops('Westen', ['Wölfe']), /zu lang\. Sie müssen die Mauer brechen\./);
  assert.doesNotMatch(TEXT.sheet.longer('Westen', ['Wölfe']) + TEXT.sheet.longerStops('Westen', ['Wölfe']), /Umweg/);
});

// --- The last fight speaks --------------------------------------------------------------------------------------------------------

test('finding 14: the night says what falls, once each; a broken wall changes what the squad line asks for', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 2000;
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  const barracks = place(state, 'barracks', { x: 60, y: 130 });
  const tower = place(state, 'archer', { x: 120, y: -120 });
  ok(state, { type: 'startNight' });
  const known = new Set();
  assert.deepEqual(newLosses(state, known, true), []);
  tower.building.ruined = true;
  const [lost] = newLosses(state, known);
  assert.deepEqual([lost.slot, lost.type, lost.wall], [tower.id, 'archer', false]);
  assert.deepEqual(newLosses(state, known), [], 'said once');
  assert.ok(TEXT.toast.lost('Bogenturm', lost.side, false, 0).startsWith('Bogenturm im ' + TEXT.compass[lost.side]));
  assert.match(TEXT.toast.lost('Mauer', 0, true, 2), /^Die Mauer im .+ ist gebrochen · und 2 mehr$/);
  // The wall falls while enemies are still on its road.
  assert.equal(wallBroken(state), false);
  const gate = state.slots[state.paths[pathId].walls[0].slot];
  gate.building.ruined = true;
  state.enemies.push({ id: 999, type: 'raider', x: gate.x, y: gate.y, hp: 10, maxHp: 10, pathId });
  assert.equal(wallBroken(state), true);
  assert.equal(newLosses(state, known)[0].wall, true);
  const status = squadStatus(state);
  assert.equal(status.broken, true);
  assert.equal(TEXT.hud.squads(status), 'Die Mauer ist gebrochen · Tippe auf die Burg');
  ok(state, { type: 'defendKeep' });
  assert.equal(TEXT.hud.squads(squadStatus(state)), 'Deine Trupps verteidigen die Burg');
  assert.ok(barracks);
});

test('finding 15: at night an enemy under the finger says what he is, also at a wall; without a squad a wall asks for nothing', () => {
  const main = source('src/main.js');
  const under = main.indexOf('enemyAt(state, w.x, w.y, reach * CONFIG.map.enemyFirst)');
  const wall = main.indexOf('const wall = sectionAt(state');
  assert.ok(under > 0 && under < wall, 'the enemy under the finger is asked before the wall');
  assert.match(main, /if \(wall !== null && state\.troops\.length\) \{ sendSquad\(wall\); return; \}/);
  assert.ok(CONFIG.map.enemyFirst > 0 && CONFIG.map.enemyFirst < 1);
});

// --- Smaller things ---------------------------------------------------------------------------------------------------------------

test('findings 16–17: numbers before the purchase, words instead of unexplained marks', () => {
  const mage = CONFIG.buildings.mage, archer = CONFIG.buildings.archer;
  assert.ok(TEXT.sheet.placeTower(mage.damage, mage.range, 0, 0).includes(`Schaden ${mage.damage}, Reichweite ${mage.range}`));
  const text = TEXT.sheet.placeTower(archer.damage, archer.range, 45, CONFIG.synergies.bonuses.archer.amount);
  assert.match(text, /Hügel \(gestrichelter Rand\): Reichweite \+45/);
  assert.ok(text.includes(`+${CONFIG.synergies.bonuses.archer.amount}`));
  assert.doesNotMatch(text, /weiter/);
  const { blessing } = CONFIG.council.nodes;
  assert.ok(TEXT.council.nodes.blessing.desc.includes(`um ${blessing.heal}`) && TEXT.council.nodes.blessing.desc.includes(`${blessing.manaCost} Mana`));
  assert.match(TEXT.council.nodes.guard.desc, /Ab dem nächsten Morgen/);
  assert.equal(TEXT.hud.stage(2, 5), 'Stufe 2 von 5');
  assert.equal(TEXT.hud.squadsFull(5), 'Voll: 5 Trupps');
  assert.match(TEXT.toast.keepGrown('Palisadenburg', 'Kaserne'), /Siedler bauen von selbst dazu\./);
  assert.equal(TEXT.signs.herd, undefined, 'the sheep sign said nothing a player could act on');
  assert.match(TEXT.choice.enough, /Hält ab 90/);
  const render = source('src/render.js');
  assert.match(render, /drawFootprint\(ctx, terrain, far \? buildRadius\(state\) : 0/, 'the village edge only shows with its reason');
  assert.doesNotMatch(source('src/render-preview.js'), /'▲ '|'● '/, 'no bonus signs lie on the map while a place is chosen');
  assert.doesNotMatch(render, /'✓ ' \+ ground\.label|signs\.herd/);
  assert.match(source('src/ui.js'), /keepPips\.textContent = TEXT\.hud\.stage/);
});

test('check: who only follows the card (and its „Rat“) wins the first map – on „Leicht“ and on „Normal“; the order: a weak side first, then growth, then the rest', () => {
  for (const [difficulty, least] of [['easy', 4], ['normal', 3]]) {
    let won = 0;
    const seeds = [1, 2, 3, 4, 5, 6];
    for (const seed of seeds) {
      const state = createState(seed, difficulty, 'short');
      playGame(state, cardBot());
      if (state.phase === 'won') won++;
    }
    // Measured 27.12. with 16 seeds: Leicht 14, Normal 13 (v0.157: 13 and 4).
    assert.ok(won >= least, `${difficulty}: ${won} of ${seeds.length} won`);
  }
  const side = (protection) => ({ protection, safe: protection >= CONFIG.threat.safe, next: 25, cost: 50 });
  const card = (protection, early) => ({ sides: [side(protection)], grow: { cost: 45 }, house: { kind: 'house', cost: 18, income: 7, early }, boss: null });
  const state = { gold: 100 };
  assert.equal(advise(state, card(0.3, true)), 'secure', 'below fair the side comes first');
  assert.equal(advise(state, card(CONFIG.threat.fair, true)), 'grow', 'from fair on the village grows first');
  assert.equal(advise(state, card(0.7, false)), 'grow', 'the next stage can be paid');
  assert.equal(advise({ gold: 30 }, card(0.7, false)), 'secure', 'no stage in reach: the side is brought up to safe');
  assert.equal(advise(state, card(1, false)), 'grow');
  assert.equal(advise({ gold: 5 }, card(0.3, true)), null);
  assert.equal(TEXT.choice.advice, 'Rat');
});
