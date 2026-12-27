// Gegenprobe 1 (27.12.): what a stranger had to guess. One test per finding, so none of them comes back (RELEASE.md, "Gegenprobe 1").
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT, buildingName } from '../src/texts.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { bossPlan } from '../src/sim/boss-plan.js';
import { advise, growStep, houseStep, morningChoice } from '../src/sim/morning-choice.js';
import { sideDefence } from '../src/sim/weak-point.js';
import { closeLeak, openEnd, secureWallLine, suggestWallLine } from '../src/sim/wall-line.js';
import { anchorEdge, blockedAt, walkersAround } from '../src/sim/detour.js';
import { buildRadius, terrainOf } from '../src/sim/terrain.js';
import { KEEP_POST, keepThreatened, squadStatus } from '../src/sim/troops.js';
import { councilAfter, councilStatus, spendablePoints } from '../src/sim/council.js';
import { defeatCause } from '../src/sim/campaign.js';
import { bonusParts, synergyBonus } from '../src/sim/synergies.js';
import { slotAtPoint } from '../src/sim/placement.js';
import { secureTowerSite } from '../src/sim/weak-point.js';
import { buildingDef } from '../src/sim/rules.js';
import { STEPS, TALK, guideMark, dueTip } from '../src/guide.js';
import { readFileSync } from 'node:fs';
import { cardBot, cardStep, goodBot, openAll, place, playGame, runNight } from './helpers.js';

const ok = (state, action) => { const r = applyAction(state, action); assert.ok(r.ok, r.reason); return r; };
const wallAcross = (state, pathId) => { const line = suggestWallLine(state, pathId); return ok(state, { type: 'buildWallLine', start: line.start, end: line.end }); };

// --- 1. The way to the last night is readable from the first day -------------------------------------------------------------

test('finding 1: the introduction names the boss night and the Festung; the pips under the life bar are its mark', () => {
  assert.ok(STEPS.indexOf('plan') > STEPS.indexOf('lose') && STEPS.indexOf('plan') < STEPS.indexOf('startNight2'));
  assert.ok(TALK.includes('plan'));
  const line = TEXT.guide.steps.plan;
  const boss = TEXT.enemies[CONFIG.campaigns[CONFIG.guide.map].boss].name;
  assert.ok(line.includes(boss) && line.includes(TEXT.stages.at(-1)) && line.includes('zwölf'), line);
  assert.deepEqual(guideMark(createState(1, 'easy', 'short', true), 'plan'), { ui: '.keep-res' });
});

test('finding 1: from four mornings before the boss the plan says what his armour takes and what is missing, in numbers from config', () => {
  const state = createState(1, 'normal', 'graupass');
  const { armor } = CONFIG.enemies.king;
  let plan = bossPlan(state);
  assert.deepEqual([plan.boss, plan.night, plan.nights, plan.warn], ['king', 12, 11, false]);
  assert.equal(plan.weak, Math.max(1, CONFIG.buildings.archer.damage - armor));
  assert.equal(plan.hit, Math.min(...Object.keys(CONFIG.upgrades.archer).map(p => buildingDef('archer', 3, p).damage)) - armor);
  assert.ok(plan.hit >= 5 * plan.weak, 'level 3 is what the text says: several times a level 1 hit');
  assert.equal(plan.stageCost, CONFIG.castle.stages.slice(1).reduce((sum, s) => sum + s.cost, 0));
  state.night = 12 - CONFIG.nights.bossWarn;
  plan = bossPlan(state);
  assert.equal(bossPlan({ ...state, night: 2 }).warn, false);
  assert.deepEqual([plan.nights, plan.warn, plan.stage < plan.stageNeed], [CONFIG.nights.bossWarn, true, true]);
  assert.equal(CONFIG.nights.bossWarn, 8, 'from night 4 of 12 (Gegenprobe 2: night 8 was too late; Gegenprobe 3: not everything at once on the first free morning)');
  state.night = 8; plan = bossPlan(state);
  const row = TEXT.bossPlan.when(TEXT.enemies.king.name, plan.nights) + ' ' + TEXT.bossPlan.armor(plan.armor) + ' ' + TEXT.bossPlan.stage(TEXT.stages[plan.stageNeed], plan.stageCost);
  for (const part of ['Nachtkönig in 4 Nächten', 'Rüstung 10', 'Stufe 3', 'Festung fehlt', '435 Gold']) assert.ok(row.includes(part), `${part} in "${row}"`);
  // With the Festung and a tower on level 3 the row counts them.
  openAll(state);
  const tower = place(state, 'archer', { x: 120, y: 120 });
  tower.building.level = 3; tower.building.path = 'longbow';
  plan = bossPlan(state);
  assert.deepEqual([plan.stage, plan.strong, plan.towers], [plan.stageNeed, 1, 1]);
  assert.deepEqual([TEXT.bossPlan.towers(1), TEXT.bossPlan.towers(3)], ['Du hast davon einen.', 'Du hast davon 3.']);
  assert.match(TEXT.bossPlan.towers(0), /noch keinen/);
  assert.equal(dueTip({ ...state, wave: { ...state.wave, boss: 'king' } }, ['twoSides', 'special', 'newRoad', 'ruin', 'council', 'choice', 'squad', 'upgrade']), null, 'the row says it every morning: no one-time tip');
});

test('finding 1: on the boss morning „sichern“ asks for what wounds him (raised towers, squads), not for nine new wooden towers', () => {
  const state = createState(2, 'normal', 'short');
  playGame(state, goodBot, 11);
  assert.deepEqual([state.phase, state.night], ['day', 12]);
  const attack = state.wave.attacks.find(a => a.counts.king);
  for (const slot of state.slots) if (slot.building?.type === 'archer') { slot.building.level = 1; slot.building.path = null; }
  for (const slot of state.slots) if (slot.building?.type === 'barracks') slot.building.ruined = true;
  state.troops.length = 0;
  const need = sideDefence(state, attack);
  assert.ok(need.protection < CONFIG.threat.safe);
  assert.ok(need.upgrades + need.barracks > 0, JSON.stringify(need));
  const base = CONFIG.buildings.archer.cost;
  assert.ok(need.towers === 0 || need.cost > need.towers * base, 'a new tower against armour is counted with its upgrades');
  assert.ok(['upgrade', 'barracks'].includes(need.first) && TEXT.choice.steps[need.first], need.first);
  // A stronger village is better protected: level 3 counts more than level 1.
  for (const slot of state.slots) if (slot.building?.type === 'archer') { slot.building.level = 3; slot.building.path = 'longbow'; }
  assert.ok(sideDefence(state, attack).protection > 2 * need.protection);
});

test('finding 1 (check): who only follows the morning card wins the first map on „Leicht“; the card never calls a boss night secured that is lost', () => {
  let won = 0, festung = 0;
  const seeds = [1, 2, 3, 4, 5, 6];
  for (const seed of seeds) {
    const state = createState(seed, 'easy', 'short');
    const bot = cardBot();
    let promised = false;
    while (state.phase === 'day') {
      bot.day(state);
      if (state.night === 12) promised = morningChoice(state).secure === 0;
      runNight(state);
    }
    if (state.phase === 'won') won++;
    if (state.castle.stage === CONFIG.castle.stages.length - 1) festung++;
    assert.ok(!promised || state.phase === 'won', `seed ${seed}: "hält" on the boss morning, then lost`);
  }
  // Measured 27.12. with 16 seeds: 13 wins, Festung in 13 games (before v0.157: no Festung, no win).
  assert.ok(won >= 4, `${won} of ${seeds.length} won`);
  assert.ok(festung >= 3, `the Festung stands in ${festung} of ${seeds.length} games`);
});

test('finding 1: „ausbauen“ offers houses first while the village is short of them, then the stage; never a house that cannot pay back', () => {
  const state = createState(1, 'normal', 'graupass');
  const house = houseStep(state);
  assert.deepEqual([house.kind, house.cost, house.income, house.early], ['house', CONFIG.buildings.house.cost, CONFIG.buildings.house.income, true]);
  const grow = { cost: 45 };
  assert.deepEqual(growStep(100, grow, house), { kind: 'house', cost: house.cost });
  assert.deepEqual(growStep(100, grow, { ...house, early: false }), { kind: 'keep', cost: 45 });
  assert.deepEqual(growStep(30, grow, { ...house, early: false }), { kind: 'house', cost: house.cost });
  assert.deepEqual(growStep(30, grow, null), { kind: 'keep', cost: 45 });
  assert.equal(growStep(30, null, null), null);
  state.night = 10;
  assert.equal(houseStep(state), null, 'two mornings of 7 gold do not pay 18');
  state.night = 9;
  assert.ok(houseStep(state));
  // The card's order: the open side first, then growth, then nothing.
  const fresh = createState(1, 'normal', 'graupass');
  assert.equal(advise(fresh, morningChoice(fresh)), 'secure');
  fresh.gold = 5;
  assert.equal(advise(fresh, morningChoice(fresh)), null);
});

// --- 6. The question fits the purse ---------------------------------------------------------------------------------------------

test('finding 6: no sentence about the purse any more – every step shows its own price, and that price is what the tap takes', () => {
  for (const key of ['one', 'both', 'none', 'ask', 'done', 'secureOnly', 'growOnly']) assert.equal(TEXT.choice[key], undefined, key);
  // Every morning of a whole game: the next step of the open side costs exactly what the card says, and never lowers the protection.
  const state = createState(3, 'easy', 'short');
  const bot = cardBot();
  let steps = 0;
  while (state.phase === 'day') {
    const c = morningChoice(state);
    for (const side of c.sides) {
      assert.equal(side.safe, side.cost === 0);
      assert.ok(side.next <= side.cost && side.after >= side.protection - 1e-9, JSON.stringify(side));
      if (!side.safe) assert.ok(TEXT.choice.steps[side.step], side.step);
    }
    const open = c.sides.find(s => !s.safe && s.next > 0 && s.next <= state.gold);
    if (open) {
      const before = state.gold;
      if (cardStep(state, open)) {
        assert.equal(before - state.gold, open.next, `${open.step} in night ${state.night}`);
        // Gegenprobe 3: the protection a step announces is the protection the card shows after it.
        assert.equal(Math.round(sideDefence(state, open.attack).protection * 100), Math.round(open.after * 100), `${open.step} in night ${state.night}`);
        steps++;
      }
    }
    bot.day(state);
    runNight(state);
  }
  assert.ok(steps >= 6, `${steps} steps checked`);
});

// --- 2. Walls: one language ----------------------------------------------------------------------------------------------------

test('finding 2: green dots mark where a wall ends tight – forest, rock, water inside the village ground; a hill has none', () => {
  for (const map of ['short', 'graupass', 'ford', 'moor']) {
    const state = createState(1, 'normal', map);
    const terrain = terrainOf(state), radius = buildRadius(state);
    const pts = anchorEdge(terrain, radius);
    assert.ok(pts.length >= 20, `${map}: ${pts.length / 2} anchor points`);
    for (let i = 0; i < pts.length; i += 2) {
      assert.ok(Math.hypot(pts[i], pts[i + 1]) <= radius + CONFIG.walls.cell, `${map}: an anchor outside the ground a wall can reach`);
      assert.ok(blockedAt(terrain, [], pts[i], pts[i + 1]), `${map}: ${pts[i]}, ${pts[i + 1]} blocks nobody`);
    }
    // No anchor on open ground: the middle of every hill is free to walk.
    for (const hill of terrain.hills ?? []) {
      const [x, y] = Array.isArray(hill) ? hill : [hill.x, hill.y];
      if (!blockedAt(terrain, [], x, y)) for (let i = 0; i < pts.length; i += 2) assert.ok(Math.hypot(pts[i] - x, pts[i + 1] - y) > 1);
    }
  }
  assert.match(TEXT.sheet.walkAround('', ['Wölfe']), /Hügel hält niemanden auf/);
  assert.match(TEXT.sheet.placeWall, /Kästchen \(Wald, Fels, Wasser\)/);
});

test('finding 2: the wall of „sichern“ is tight where the ground allows it; a wall the attackers walk around never counts as holding them', () => {
  let tighter = 0, checked = 0;
  for (const map of ['short', 'graupass', 'ford', 'moor', 'frost', 'heath', 'cliff', 'deepwood']) {
    for (const seed of [1, 2]) {
      const state = createState(seed, 'normal', map);
      const rich = { ...state, gold: Infinity };
      for (const { pathId } of state.wave.attacks) {
        const plain = suggestWallLine(rich, pathId), card = secureWallLine(rich, pathId);
        if (plain.reason) continue;
        checked++;
        const leaks = (plan) => plan.detours.some(d => walkersAround(state, d.pathId, d.detour).length > 0);
        assert.ok(!leaks(card) || leaks(plain), `${map}: the card's wall leaks where the short one does not`);
        if (leaks(plain) && !leaks(card)) tighter++;
        assert.ok(Math.hypot(card.end.x - card.start.x, card.end.y - card.start.y) <= CONFIG.placement.wallLine.maxLength + 1);
      }
    }
  }
  assert.ok(checked >= 12);
  // A leak costs protection: the same wall, once tight and once with a way round that wolves take.
  const state = createState(1, 'normal', 'graupass');
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  const wall = state.paths[pathId].walls[0];
  const attack = { pathId, counts: { wolf: 12 } };
  state.wave.attacks = [attack];
  wall.detour = null;
  const tight = sideDefence(state, attack);
  wall.detour = { pts: [{ x: 0, y: 0 }, { x: 10, y: 0 }], cum: [0, 10], length: 10, extra: 40 };
  const open = sideDefence(state, attack);
  assert.deepEqual([tight.leak, open.leak], [[], ['wolf']]);
  assert.ok(open.protection < tight.protection, `${open.protection} against ${tight.protection}`);
  assert.equal(TEXT.signs.around(['Wölfe'], false), 'Offen: Wölfe gehen herum');
  assert.match(TEXT.signs.around(['Wölfe'], true), /Türme reichen/);
  assert.ok(tighter >= 0);
});

test('finding 2: an open wall end the attackers pass is closed by one wall to the next obstacle; the card names it with its price', () => {
  let closed = 0;
  for (const [map, seed, nights] of [['short', 2, 5], ['graupass', 3, 9], ['short', 1, 6], ['ford', 2, 6]]) {
    const state = createState(seed, 'normal', map);
    playGame(state, goodBot, nights);
    if (state.phase !== 'day') continue;
    for (const { pathId } of state.wave.attacks) {
      const end = openEnd(state, pathId);
      const plan = closeLeak(state, pathId);
      assert.ok(!plan || end, 'a closing wall needs an open end');
      if (!plan) continue;
      assert.ok(plan.ring && plan.cost > 0);
      state.gold = 500;
      ok(state, { type: 'buildWallLine', start: plan.start, end: plan.end });
      assert.equal(openEnd(state, pathId), null, `${map}: they still walk around`);
      closed++;
    }
  }
  assert.ok(closed >= 1, 'no map of the sample has an end to close');
});

// --- 3. Squads ---------------------------------------------------------------------------------------------------------------------

test('finding 3: without a barracks no sign asks for a squad; "frei" only means without a post; a tap on the keep sends the free squads there', () => {
  assert.equal(TEXT.signs.squad(0, 0, 0.56, false), 'Mauer ' + TEXT.pct(0.56));
  assert.equal(TEXT.signs.squad(0, 0, 1, false), '');
  assert.equal(TEXT.signs.squad(0, 0, 0.56, true), 'Kein Trupp hier · Mauer ' + TEXT.pct(0.56));
  assert.equal(TEXT.signs.squad(3, 3, 1, true), '3 Soldaten');
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 1000;
  assert.equal(applyAction(state, { type: 'defendKeep' }).reason, TEXT.no.noSquad);
  const pathId = state.wave.attacks[0].pathId;
  const wall = wallAcross(state, pathId);
  const a = place(state, 'barracks', { x: 60, y: 130 }), b = place(state, 'barracks', { x: -60, y: 130 });
  assert.ok(a && b);
  assert.deepEqual(squadStatus(state), { idle: 2, atKeep: 0, movable: 2, alarm: false, broken: false });
  assert.match(TEXT.hud.squads(squadStatus(state)), /^2 Trupps frei · Tippe auf eine Mauer$/);
  const section = state.paths[pathId].walls[0].slot;
  ok(state, { type: 'sendSquad', slot: section });
  ok(state, { type: 'sendSquad', slot: section });
  assert.ok(wall);
  // Both stand at a quiet wall: none is "frei", but a tap can still move them.
  assert.deepEqual(squadStatus(state), { idle: 0, atKeep: 0, movable: 2, alarm: false, broken: false });
  assert.equal(TEXT.hud.squads(squadStatus(state)), 'Alle Trupps stehen an Mauern · Tippe auf eine andere Mauer');
  assert.ok(!TEXT.hud.squads(squadStatus(state)).includes('frei'));
  // The keep as the last stand.
  const sent = ok(state, { type: 'defendKeep' });
  assert.equal(sent.squads, 2);
  assert.ok([a, b].every(s => s.post === KEEP_POST));
  const reach = CONFIG.map.castle.radius + CONFIG.troops.keepPost + 2 * CONFIG.troops.spread + 1;
  for (const t of state.troops) assert.ok(Math.hypot(t.postX, t.postY) <= reach && Math.hypot(t.postX, t.postY) >= CONFIG.map.castle.radius, 'a soldier stands in front of the keep');
  assert.equal(applyAction(state, { type: 'defendKeep' }).reason, TEXT.no.squadsAtKeep);
  assert.deepEqual(squadStatus(state), { idle: 0, atKeep: 2, movable: 2, alarm: false, broken: false });
  assert.match(TEXT.hud.squads(squadStatus(state)), /an der Burg/);
  // An enemy at the keep raises the alarm, and the hint points at the keep while squads are elsewhere.
  state.enemies.push({ id: 999, type: 'raider', x: 30, y: 60, hp: 10, maxHp: 10, pathId });
  assert.equal(keepThreatened(state), true);
  assert.equal(TEXT.hud.squads({ idle: 1, atKeep: 0, movable: 1, alarm: true }), 'Gegner an der Burg · Tippe auf die Burg');
  assert.equal(TEXT.hud.squads(squadStatus(state)), 'Deine Trupps verteidigen die Burg');
  state.enemies.length = 0;
  // They can go back to a wall, and the morning clears every post.
  ok(state, { type: 'sendSquad', slot: section });
  assert.equal(state.slots.filter(s => s.post === KEEP_POST).length, 1);
  runNight(state);
  assert.ok(state.slots.every(s => s.post === undefined));
});

// --- 4. Council ---------------------------------------------------------------------------------------------------------------------

test('finding 4: the council says where points come from; after a decree the card stays on something payable; one point nothing buys is not "left"', () => {
  assert.equal(TEXT.council.source(CONFIG.council.pointsPerNight, CONFIG.council.pointsPerBoss), 'Jede Nacht bringt 1 Kronpunkt, ein Endgegner 3.');
  const state = createState(1, 'normal', 'graupass');
  state.council.points = 2;
  ok(state, { type: 'buyDecree', id: 'tax' });
  assert.equal(councilStatus(state, councilAfter(state, 'tax')), 'open', 'one point left: another first decree is in reach');
  state.council.points = 0;
  assert.equal(councilAfter(state, 'tax'), 'tax', 'nothing in reach: the card stays on the decree just decided');
  // All first decrees decided, one point left: every next one costs two.
  for (const id of ['armory', 'blessing']) { state.council.points = 1; ok(state, { type: 'buyDecree', id }); }
  state.council.points = 1;
  assert.equal(spendablePoints(state), 0);
  assert.equal(councilAfter(state, 'blessing'), 'blessing');
  state.phase = 'lost'; state.result = { side: 0, enemy: 'king' };
  assert.equal(defeatCause(state).points, 0);
  state.council.points = 2;
  assert.equal(defeatCause(state).points, 2);
});

// --- 5., 7., 9. Words and numbers ---------------------------------------------------------------------------------------------------

test('finding 5: the night is "vorspulen"; longbow and ballista say what they are good against; a pair bonus says whom it helps', () => {
  assert.equal(TEXT.hud.skipNight, 'Nacht vorspulen');
  const { longbow, ballista } = TEXT.upgrades.archer;
  assert.match(longbow.desc, /Flieger/);
  assert.match(ballista.desc, /Gruppen/);
  assert.equal(TEXT.synergy({ effect: 'armor', amount: 0.2 }), `Mauer nimmt ${TEXT.pct(0.2)} weniger Schaden`);
  assert.match(TEXT.sheet.woundsBoss, /Endgegner/);
  // The line stands at every upgrade that hits through the armour at least as hard as it is thick.
  const armor = bossPlan(createState(1, 'normal', 'short')).armor;
  const strong = (path, level) => buildingDef('archer', level, path).damage >= 2 * armor;
  assert.deepEqual([strong('longbow', 2), strong('longbow', 3), strong('ballista', 2), strong('ballista', 3)], [false, true, false, true]);
});

test('finding 7: one source for a place bonus – its parts add up to what the tower gets, and sheet and map say the same lines', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 1000;
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  let seen = 0;
  // A tower on every free wall end and on every hill: with one bonus, the other, or both.
  for (const _ of [0, 1, 2, 3]) { const site = secureTowerSite(state, pathId); if (site) ok(state, { type: 'place', building: 'archer', x: site.x, y: site.y }); }
  for (const slot of state.slots) {
    if (slot.building?.type !== 'archer') continue;
    const parts = bonusParts(state, slot);
    assert.equal(parts.filter(p => p.effect === 'range').reduce((sum, p) => sum + p.amount, 0), synergyBonus(state, slot, 'range'));
    for (const part of parts) {
      const line = TEXT.sheet.bonus(part);
      assert.ok(line.includes(TEXT.num(part.amount)), line);
      assert.ok(part.source === 'ground' ? line.startsWith(part.label + ':') : line.startsWith(TEXT.buildings[part.partner].name + ' daneben:'), line);
      seen++;
    }
  }
  assert.ok(seen >= 1, 'no tower of the sample has a bonus');
  assert.equal(TEXT.sheet.bonus({ source: 'pair', partner: 'palisade', effect: 'range', amount: 35 }), 'Mauer daneben: +35 Reichweite');
  assert.equal(TEXT.sheet.bonus({ source: 'ground', label: 'Hügel', unit: 'Reichweite', effect: 'range', amount: 45 }), 'Hügel: +45 Reichweite');
});

test('finding 9: a tap on a tower at a wall end takes the tower; a wall is called "Mauer" at every stage', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 1000;
  const pathId = state.wave.attacks[0].pathId;
  wallAcross(state, pathId);
  const wall = state.slots[state.paths[pathId].walls[0].slot];
  const site = wall.wallLine.end; // the end of the wall: a tower there is its corner tower
  const { slot } = ok(state, { type: 'place', building: 'archer', x: site.x, y: site.y });
  const tower = state.slots[slot];
  assert.ok(Math.hypot(tower.x - wall.x, tower.y - wall.y) < 140, 'the tower stands on the wall');
  for (const up of [0, 20, 45, 58]) assert.equal(slotAtPoint(state, tower.x, tower.y - up), tower, `a tap ${up} px up the tower`);
  assert.equal(slotAtPoint(state, wall.x, wall.y), wall, 'the gate itself is still the wall');
  assert.equal(slotAtPoint(state, tower.x + 300, tower.y + 300), null);
  for (let level = 1; level <= CONFIG.castle.walls.length; level++) assert.equal(buildingName('palisade', level), TEXT.buildings.palisade.name);
  assert.ok(TEXT.walls.every(Boolean));
  assert.equal(TEXT.unlocks.stone.name, 'Mauern aus Stein');
});

test('finding 1: after a defeat against the boss the advice fits the keep, and unused gold is counted in what would have helped', () => {
  const state = createState(1, 'normal', 'short');
  state.phase = 'lost'; state.night = 12; state.result = { side: 0, enemy: 'king' };
  state.gold = 402;
  assert.deepEqual([defeatCause(state).cause, defeatCause(state).towers], ['boss', 0], 'without the Festung no gold buys level 3');
  assert.match(TEXT.end.advice.boss, /Festung/);
  openAll(state);
  const [second, third] = CONFIG.upgrades.archer.longbow;
  const cause = defeatCause(state);
  assert.deepEqual([cause.cause, cause.towers], ['bossTowers', Math.floor(402 / (second.cost + third.cost))]);
  assert.match(TEXT.end.advice.bossTowers, /Stufe 3/);
  assert.doesNotMatch(TEXT.end.advice.bossTowers, /Festung/);
  assert.ok(TEXT.end.unusedStrong(402, cause.towers).includes(`${cause.towers} Türme auf Stufe 3`));
  assert.equal(TEXT.end.why.bossTowers('Nachtkönig', 'Osten'), TEXT.end.why.boss('Nachtkönig', 'Osten'));
});

// --- Found while playing the fixes by touch ---------------------------------------------------------------------------------------

test('a tap beside a window or on a message closes it on the click: it never falls through to the button underneath', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /modal\.addEventListener\('click'/);
  assert.match(ui, /toast\.addEventListener\('click'/);
  assert.doesNotMatch(ui, /(modal|toast)\.addEventListener\('pointerdown'/, 'the finger going down closed the report, the finger going up started the night');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css.match(/\.toast\.tip \{[^}]*\}/)[0], /pointer-events/, 'a faded hint lay invisibly over the keep and swallowed the tap');
  assert.match(css, /#ui > \.toast:not\(\.show\) \{ pointer-events: none; \}/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /ui\.clearToast\(\); \/\/ a hint of the day does not stay over the night/);
});
